import { useRouter } from 'expo-router'
import { useState } from 'react'
import { server } from '../../../src/api'
import type { Calculated, TermResult } from '../../../src/api/models'
import { useAction, useLoad } from '../../../src/data'
import { Card, Confirm, Note, Page, Show } from '../../../src/kit'
import { useGrading } from '../../../src/grading'
import { useClass } from '../../../src/school-class'
import { ResultCard } from '../../../src/scores'
import { useWho } from '../../../src/session'
import { Button, Field, P, Soft } from '../../../src/ui'

export default function Results() {
  const { classId, leads, marks, name } = useClass()
  const who = useWho()
  const router = useRouter()
  const results = useLoad<TermResult[]>(`/classes/${classId}/results`)
  const [missing, setMissing] = useState<Calculated['missing']>([])
  const grading = useGrading().data
  const act = useAction()
  const step = (action: string, done: string) => act.run(async () => {
    await server.post(`/classes/${classId}/results/${action}`)
    await results.reload()
  }, done)
  const calculate = () => act.run(async () => {
    const found = await server.post<Calculated>(`/classes/${classId}/results/calculate`)
    setMissing(found.missing)
    await results.reload()
  }, 'The totals, averages and grades are up to date.')

  return (
    <Page title={`Term results: ${name}`} roles={['Proprietor', 'Head', 'Office', 'Teacher']}>
      <Show from={results}>{(list) => {
        const approved = list.some((r) => r.state !== 'Draft')
        const waiting = list.some((r) => r.state === 'Approved')
        const state = waiting ? 'Approved by the head. Parents cannot see them yet.' : approved ? 'Parents can see them.' : 'Draft. Only staff can see them.'
        return (
          <>
            <P>{list.length ? state : 'No results yet. Teachers enter exam scores first.'}</P>
            {grading ? <Soft>Tests count for {grading.testPart} and the exam for {grading.examPart}. {grading.grades.map((g) => `${g.grade} from ${g.from}`).join(', ')}.</Soft> : null}
            {marks && !approved ? <Button label="Enter exam scores" onPress={() => router.push(`/classes/${classId}/exams`)} /> : null}
            {leads && !approved ? <Button quiet label={act.busy ? 'Working…' : 'Work out the results'} disabled={act.busy} onPress={() => void calculate()} /> : null}
            {missing.length && !approved ? <Card><P style={{ fontWeight: '700' }}>Exam scores still missing</P>{missing.map((m, i) => <Soft key={i}>{m.studentName}: {m.subject}</Soft>)}</Card> : null}
            <Note of={act} />
            {who.head && list.length > 0 && !approved ? <Confirm label="Approve the results" yes="Yes, approve" question="Scores and comments will be locked. Parents still cannot see the results." disabled={act.busy} onYes={() => void step('approve', 'Approved. You or the class teacher can now show them to parents.')} /> : null}
            {(leads || who.head) && waiting ? <Confirm label="Show to parents" yes="Yes, show them" question="Parents will see the results and get an alert." disabled={act.busy} onYes={() => void step('release', 'Parents can now see the results.')} /> : null}
            {who.head && approved ? <Confirm label="Reopen to correct them" yes="Yes, reopen" question="Parents will not see the results until you approve them and they are shown again." disabled={act.busy} onYes={() => void step('reopen', 'Reopened. Scores and comments can be changed.')} /> : null}
            {list.map((result) => (
              <ResultCard key={result.studentId} result={result} title={result.studentName}>
                {leads && !approved ? <Comment label="Class teacher's comment" path={`/classes/${classId}/results/${result.studentId}/teacher-comment`} start={result.teacherComment} onSaved={results.reload} /> : null}
                {who.head && !approved ? <Comment label="Head's comment" path={`/classes/${classId}/results/${result.studentId}/head-comment`} start={result.headComment} onSaved={results.reload} /> : null}
              </ResultCard>
            ))}
          </>
        )
      }}</Show>
    </Page>
  )
}

function Comment({ label, path, start, onSaved }: { label: string; path: string; start: string | null; onSaved: () => Promise<void> }) {
  const [open, setOpen] = useState(false)
  const [comment, setComment] = useState(start ?? '')
  const act = useAction()
  const save = async () => {
    if (!comment.trim()) return act.fail('Write a comment first.')
    if (await act.run(async () => { await server.put(path, { comment: comment.trim() }); await onSaved() })) setOpen(false)
  }
  if (!open) return <Button quiet label={`${start ? 'Change' : 'Add'} the ${label[0]!.toLowerCase()}${label.slice(1)}`} onPress={() => setOpen(true)} />
  return (
    <>
      <Field label={label} value={comment} onChangeText={setComment} maxLength={1000} multiline style={{ minHeight: 90, paddingTop: 12, textAlignVertical: 'top' }} />
      <Note of={act} />
      <Button label={act.busy ? 'Saving…' : 'Save comment'} disabled={act.busy} onPress={() => void save()} />
      <Button quiet label="Cancel" onPress={() => setOpen(false)} />
    </>
  )
}
