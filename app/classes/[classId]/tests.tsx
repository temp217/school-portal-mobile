import { useRouter } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { server } from '../../../src/api'
import type { Student, Test } from '../../../src/api/models'
import { useAction, useLoad } from '../../../src/data'
import { momentText } from '../../../src/dates'
import { Card, Confirm, Line, Note, Opener, Page, Show } from '../../../src/kit'
import { TemplateButton } from '../../../src/ScoreFile'
import { useClass } from '../../../src/school-class'
import { fullName, toNumber } from '../../../src/scores'
import { Button, Field, H2, P, Soft } from '../../../src/ui'

export default function Tests() {
  const { classId, leads, marks, name } = useClass()
  const router = useRouter()
  const tests = useLoad<Test[]>(`/classes/${classId}/tests`)
  const pupils = useLoad<Student[]>(`/classes/${classId}/students`).data ?? []
  return (
    <Page title={`Test scores: ${name}`} roles={['Proprietor', 'Head', 'Office', 'Teacher']}>
      {marks ? <Button label="Type in scores" onPress={() => router.push(`/classes/${classId}/new-test`)} /> : null}
      {marks ? <Button quiet label="Upload the filled Excel file" onPress={() => router.push(`/classes/${classId}/upload`)} /> : null}
      {marks ? <TemplateButton classId={classId} name={name} kind="test" /> : null}
      <Show from={tests}>{(list) => (
        <>
          {list.length === 0 ? <P>No tests this term yet.</P> : null}
          {[...new Set(list.map((test) => test.title))].map((title) => {
            const same = list.filter((test) => test.title === title)
            return (
              <View key={title} style={{ gap: 12 }}>
                <ForParents title={title} tests={same} mayOpen={leads} onSaved={tests.reload} />
                {same.map((test) => (
                  <Card key={test.id}>
                    <H2>{test.subject}: {test.title}</H2>
                    <Soft>{test.scores.length} scores, out of {test.maxScore} · {momentText(test.addedAt)}</Soft>
                    <Opener label="See the scores" title="Scores">{() => <Scores test={test} pupils={pupils} canChange={marks} onSaved={tests.reload} />}</Opener>
                  </Card>
                ))}
              </View>
            )
          })}
        </>
      )}</Show>
    </Page>
  )
}

/** One test in all its subjects. Parents see nothing of it until the class teacher shows it. */
function ForParents({ title, tests, mayOpen, onSaved }: { title: string; tests: Test[]; mayOpen: boolean; onSaved: () => Promise<void> }) {
  const { classId } = useClass()
  const act = useAction()
  const hidden = tests.filter((test) => !test.parentsCanSee)
  const subjects = (some: Test[]) => some.map((test) => test.subject).join(', ')
  const send = (step: 'show' | 'hide', done: string) => act.run(async () => {
    await server.post(`/classes/${classId}/tests/${step}`, { title })
    await onSaved()
  }, done)
  return (
    <Card>
      <H2>{title}</H2>
      <P>{!hidden.length ? 'Parents can see these scores.' : hidden.length === tests.length ? 'Hidden from parents.' : `Parents cannot see these subjects yet: ${subjects(hidden)}.`}</P>
      {mayOpen && hidden.length ? <Confirm label={`Show ${title} to parents`} yes="Yes, show it" question={`Parents will see the scores and get an alert. Subjects: ${subjects(hidden)}.`} disabled={act.busy} onYes={() => void send('show', 'Parents can now see it.')} /> : null}
      {mayOpen && hidden.length < tests.length ? <Confirm label={`Hide ${title} from parents`} yes="Yes, hide it" question="Parents will stop seeing these scores. An alert they already got does not go away." disabled={act.busy} onYes={() => void send('hide', 'Hidden from parents.')} /> : null}
      <Note of={act} />
    </Card>
  )
}

function Scores({ test, pupils, canChange, onSaved }: { test: Test; pupils: Student[]; canChange: boolean; onSaved: () => Promise<void> }) {
  const { classId } = useClass()
  const [editing, setEditing] = useState<string | null>(null)
  const [score, setScore] = useState('')
  const [comment, setComment] = useState('')
  const act = useAction()
  // Pupils who have no score yet are listed too, so the teacher can add one.
  const missing = pupils.filter((p) => !test.scores.some((row) => row.studentId === p.id))
  const rows = [...test.scores, ...missing.map((p) => ({ studentId: p.id, studentName: fullName(p), score: null, comment: null }))]
  const open = (row: (typeof rows)[number]) => { setEditing(row.studentId); setScore(row.score === null ? '' : String(row.score)); setComment(row.comment ?? '') }
  const save = async () => {
    const value = toNumber(score)
    if (value === null || !(value >= 0 && value <= test.maxScore)) return act.fail(`Enter a number from 0 to ${test.maxScore}.`)
    const saved = await act.run(async () => {
      await server.put(`/classes/${classId}/tests/${test.id}/scores/${editing}`, { score: value, comment: comment.trim() || null })
      await onSaved()
    }, 'The score was saved.')
    if (saved) setEditing(null)
  }
  return (
    <>
      {canChange ? <Soft>Press a pupil to correct the score.</Soft> : null}
      <Note of={act} />
      {rows.map((row) => row.studentId === editing ? (
        <Card key={row.studentId}>
          <Field label={`Score for ${row.studentName}`} value={score} onChangeText={setScore} inputMode="decimal" maxLength={7} />
          <Field label="Comment (optional)" value={comment} onChangeText={setComment} maxLength={500} />
          <Button label={act.busy ? 'Saving…' : 'Save score'} disabled={act.busy} onPress={() => void save()} />
          <Button quiet label="Cancel" onPress={() => setEditing(null)} />
        </Card>
      ) : <Line key={row.studentId} title={row.studentName} detail={row.comment} side={row.score === null ? 'No score' : String(row.score)} onPress={canChange && pupils.some((p) => p.id === row.studentId) ? () => open(row) : undefined} />)}
    </>
  )
}
