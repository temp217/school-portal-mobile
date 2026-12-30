import { useRouter } from 'expo-router'
import { useState } from 'react'
import { server } from '../../../src/api'
import type { ScorePreview } from '../../../src/api/models'
import { useAction } from '../../../src/data'
import { pickExcel, saveExcel, type Upload } from '../../../src/files'
import { Card, Confirm, Line, Note, Page } from '../../../src/kit'
import { useClass } from '../../../src/school-class'
import { toNumber } from '../../../src/scores'
import { Button, Field, H2, P, Soft } from '../../../src/ui'

const PROBLEMS: Record<string, string> = {
  UnknownSubject: 'The school has no subject with this name', NotYourSubject: 'You do not teach this subject here',
  AlreadySaved: 'This test was already saved for this subject', RepeatedSubject: 'This subject is in the file twice',
  WrongColumns: 'The columns must be Name, Score and Comment',
  UnknownName: 'No pupil with this name in the class', RepeatedName: 'This pupil is there twice', MissingScore: 'No score',
  NotANumber: 'The score is not a number', BelowZero: 'The score is below zero', AboveMaximum: 'The score is above the highest possible',
  CommentTooLong: 'The comment is too long',
}

export default function UploadScores() {
  const { classId, name } = useClass()
  const [title, setTitle] = useState('')
  const [max, setMax] = useState('20')
  const [file, setFile] = useState<Upload | null>(null)
  const [preview, setPreview] = useState<ScorePreview | null>(null)
  const act = useAction()
  const router = useRouter()

  const form = (confirmCode?: string) => {
    const body = new FormData()
    body.append('file', file!.file, file!.name)
    body.append('title', title.trim())
    body.append('maxScore', String(toNumber(max)))
    if (confirmCode) body.append('confirmCode', confirmCode)
    return body
  }
  const check = async () => {
    const highest = toNumber(max)
    if (!file || !title.trim()) return act.fail('Give the test a title and choose the file.')
    if (highest === null || !(highest >= 1 && highest <= 1000)) return act.fail('The highest score must be a number from 1 to 1000.')
    await act.run(async () => setPreview(await server.post<ScorePreview>(`/classes/${classId}/score-uploads/preview`, form())))
  }
  const save = async () => {
    if (await act.run(() => server.post(`/classes/${classId}/score-uploads`, form(preview!.confirmCode)))) router.back()
  }

  return (
    <Page title={`Upload scores: ${name}`} roles={['Teacher']}>
      <Card>
        <H2>1. Get the file</H2>
        <P>It has one sheet for each subject, with the pupils' names filled in. Type the scores in it.</P>
        <Button quiet label="Download the Excel file" disabled={act.busy} onPress={() => void act.run(async () => saveExcel(await server.download(`/classes/${classId}/score-template`), 'scores.xlsx'))} />
      </Card>
      <Card>
        <H2>2. Check it</H2>
        <Field label="Title" value={title} onChangeText={(text) => { setTitle(text); setPreview(null) }} placeholder="First test" maxLength={200} />
        <Field label="Highest possible score" value={max} onChangeText={(text) => { setMax(text); setPreview(null) }} inputMode="decimal" maxLength={7} />
        <Button quiet label={file ? `Chosen: ${file.name}` : 'Choose the Excel file'} disabled={act.busy} onPress={() => void act.run(async () => {
          const next = await pickExcel()
          if (next) { setFile(next); setPreview(null) }
        })} />
        <Button label={act.busy ? 'Working…' : 'Check the file'} disabled={act.busy} onPress={() => void check()} />
      </Card>
      <Note of={act} />
      {preview ? (
        <Card>
          <H2>3. Save it</H2>
          <P>{preview.rowsToSave} scores are ready. {preview.rowsToSkip} rows have a problem and will be skipped.</P>
          {preview.sheets.map((sheet, i) => sheet.problem
            ? <Line key={i} title={sheet.sheetName} detail={`Skipped: ${PROBLEMS[sheet.problem] ?? sheet.problem}`} />
            : <Line key={i} title={sheet.sheetName} detail={`${sheet.rows.filter((r) => !r.problem).length} scores ready`} />)}
          {preview.sheets.flatMap((sheet, i) => sheet.rows.filter((r) => r.problem).map((r) => (
            <Soft key={`${i}-${r.row}`}>{sheet.sheetName}, row {r.row}, {r.name || 'no name'}: {PROBLEMS[r.problem!] ?? r.problem}</Soft>
          )))}
          {preview.missingPupils.length ? <Soft>Not in the file: {preview.missingPupils.map((p) => `${p.studentName} (${p.sheetName})`).join(', ')}</Soft> : null}
          {preview.rowsToSave > 0
            ? <Confirm label="Save these scores" yes="Yes, save them" question="The parents of these pupils will be told the scores." disabled={act.busy} onYes={() => void save()} />
            : <P>There is nothing to save. Correct the file and choose it again.</P>}
        </Card>
      ) : null}
    </Page>
  )
}
