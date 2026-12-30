import { useRouter } from 'expo-router'
import { useState } from 'react'
import { server } from '../../../src/api'
import type { Student, TermResult } from '../../../src/api/models'
import { useAction, useLoad } from '../../../src/data'
import { useGrading } from '../../../src/grading'
import { Choice, Note, Page, Show } from '../../../src/kit'
import { TemplateButton } from '../../../src/ScoreFile'
import { useClass } from '../../../src/school-class'
import { ScoreList, scoreProblem, toNumber, type Entry } from '../../../src/scores'
import { Button, P, Soft } from '../../../src/ui'

export default function ExamScores() {
  const { classId, name, subjects } = useClass()
  const pupils = useLoad<Student[]>(`/classes/${classId}/students`)
  const results = useLoad<TermResult[]>(`/classes/${classId}/results`)
  const grading = useGrading()
  const [subjectId, setSubject] = useState<string | null>(null)
  const [changes, setChanges] = useState<Record<string, Entry>>({})
  const act = useAction()
  const router = useRouter()
  const subject = subjects.find((x) => x.id === subjectId)

  return (
    <Page title={`Exam scores: ${name}`} roles={['Teacher']}>
      <TemplateButton classId={classId} name={name} kind="exam" />
      <Button quiet label="Upload the filled Excel file" onPress={() => router.push(`/classes/${classId}/exam-upload`)} />
      <P>Or type the scores here, one subject at a time.</P>
      <Show from={grading}>{({ examPart }) => <Show from={pupils}>{(list) => (
        <Show from={results}>{(saved) => {
          const entries = Object.fromEntries(list.map((p) => {
            const score = saved.find((r) => r.studentId === p.id)?.lines.find((line) => line.subject === subject?.name)?.examScore
            return [p.id, changes[p.id] ?? { score: score === null || score === undefined ? '' : String(score), comment: '' }]
          }))
          const save = async () => {
            const problem = scoreProblem(entries, list, examPart)
            if (problem) return act.fail(problem)
            const scores = list.flatMap((p) => {
              const score = toNumber(entries[p.id]!.score)
              return score === null ? [] : [{ studentId: p.id, score }]
            })
            if (!scores.length) return act.fail('Type at least one score.')
            await act.run(async () => {
              await server.put(`/classes/${classId}/results/exam-scores`, { subjectId, scores })
              await results.reload()
              setChanges({})
            }, `The ${subject?.name} exam scores were saved.`)
          }
          return (
            <>
              <Choice label="Subject" value={subjectId} from={subjects.map((x) => ({ value: x.id, label: x.name }))} onChange={(id) => { setSubject(id); setChanges({}) }} />
              {!subject ? <P>Choose a subject first.</P> : list.length === 0 ? <P>No pupils in this class this term.</P> : (
                <>
                  <Soft>Out of {examPart}. A box left empty is not saved. A saved score can be changed, but not emptied.</Soft>
                  <ScoreList pupils={list} entries={entries} onChange={setChanges} />
                  <Note of={act} />
                  <Button label={act.busy ? 'Saving…' : 'Save exam scores'} disabled={act.busy} onPress={() => void save()} />
                </>
              )}
            </>
          )
        }}</Show>
      )}</Show>}</Show>
    </Page>
  )
}
