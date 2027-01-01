import { useState } from 'react'
import { server } from '../../../src/api'
import type { Student } from '../../../src/api/models'
import { useBack } from '../../../src/back'
import { useAction, useLoad } from '../../../src/data'
import { Choice, Confirm, Note, Page, Show } from '../../../src/kit'
import { useClass } from '../../../src/school-class'
import { ScoreList, scoreProblem, toNumber, type Entry } from '../../../src/scores'
import { Field, P, Soft } from '../../../src/ui'

export default function NewTest() {
  const { classId, name, subjects } = useClass()
  const pupils = useLoad<Student[]>(`/classes/${classId}/students`)
  const [subjectId, setSubject] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [max, setMax] = useState('20')
  const [entries, setEntries] = useState<Record<string, Entry>>({})
  const act = useAction()
  const back = useBack(`/classes/${classId}/tests`)

  const save = async (list: Student[]) => {
    const maxScore = toNumber(max)
    if (!subjectId || !title.trim()) return act.fail('Choose the subject and give the test a title.')
    if (maxScore === null || !(maxScore >= 1 && maxScore <= 1000)) return act.fail('The highest score must be a number from 1 to 1000.')
    const problem = scoreProblem(entries, list, maxScore)
    if (problem) return act.fail(problem)
    const scores = list.flatMap((p) => {
      const score = toNumber(entries[p.id]?.score ?? '')
      return score === null ? [] : [{ studentId: p.id, score, comment: entries[p.id]!.comment.trim() || null }]
    })
    if (!scores.length) return act.fail('Type at least one score.')
    if (await act.run(() => server.post(`/classes/${classId}/tests`, { subjectId, title: title.trim(), maxScore, scores }))) back()
  }

  return (
    <Page title={`New test: ${name}`} roles={['Teacher']}>
      <Show from={pupils}>{(list) => (list.length === 0 ? <P>No pupils in this class this term.</P> : (
        <>
          <Choice label="Subject" value={subjectId} from={subjects.map((x) => ({ value: x.id, label: x.name }))} onChange={setSubject} />
          <Field label="Title" value={title} onChangeText={setTitle} placeholder="First test" maxLength={200} />
          <Field label="Highest possible score" value={max} onChangeText={setMax} inputMode="decimal" maxLength={7} />
          <Soft>Leave a box empty for a pupil who did not take the test.</Soft>
          <ScoreList pupils={list} entries={entries} onChange={setEntries} comments />
          <Note of={act} />
          <Confirm label={act.busy ? 'Saving…' : 'Save scores'} yes="Yes, save them" disabled={act.busy} question="Parents cannot see them until the class teacher shows them the test." onYes={() => void save(list)} />
        </>
      ))}</Show>
    </Page>
  )
}
