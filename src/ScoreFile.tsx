import { useState } from 'react'
import { server } from './api'
import type { ScorePreview } from './api/models'
import { useBack } from './back'
import { useAction } from './data'
import { pickExcel, saveExcel, type Upload } from './files'
import { useGrading } from './grading'
import { Card, Confirm, Line, Note, Page } from './kit'
import { useClass } from './school-class'
import { toNumber } from './scores'
import { Button, Field, H2, P, Soft } from './ui'

const PROBLEMS: Record<string, string> = {
  UnknownSubject: 'The school has no subject with this name', NotYourSubject: 'You do not teach this subject here',
  AlreadySaved: 'This test was already saved for this subject', RepeatedSubject: 'This subject is in the file twice',
  WrongColumns: 'This is not the right template. Download it from this page',
  UnknownName: 'No pupil with this name in the class', RepeatedName: 'This pupil is there twice', MissingScore: 'No score',
  NotANumber: 'The score is not a number', BelowZero: 'The score is below zero', AboveMaximum: 'The score is above the highest possible',
  CommentTooLong: 'The comment is too long', WrongRating: 'A behaviour rating must be 1, 2, 3, 4 or 5',
}

type Kind = 'test' | 'exam'

/** The template of one class: a sheet for each of its subjects, with its pupils down the first column. */
export function TemplateButton({ classId, name, kind }: { classId: string; name: string; kind: Kind }) {
  const act = useAction()
  const file = `${name} ${kind === 'exam' ? 'exam' : 'test'} scores.xlsx`.replace(/[^\w .-]/g, '-')
  const page = kind === 'exam' ? 'exam-template' : 'score-template'
  return (
    <>
      <Button quiet label={act.busy ? 'Getting the template…' : 'Download the Excel template'} disabled={act.busy}
        onPress={() => void act.run(async () => saveExcel(await server.download(`/classes/${classId}/${page}`), file))} />
      <Note of={act} />
    </>
  )
}

/** Uploads a filled template, for a test or for the exam. Nothing is saved before the teacher sees what is in it. */
export function ScoreFile({ kind }: { kind: Kind }) {
  const { classId, name, leads } = useClass()
  const examMax = useGrading().data?.examPart
  const [title, setTitle] = useState('')
  const [max, setMax] = useState('20')
  const [file, setFile] = useState<Upload | null>(null)
  const [preview, setPreview] = useState<ScorePreview | null>(null)
  const act = useAction()
  const back = useBack(`/classes/${classId}/${kind === 'exam' ? 'exams' : 'tests'}`)

  const isExam = kind === 'exam'
  const notes = preview?.notes
  const notesReady = notes?.rows.filter((r) => !r.problem).length ?? 0
  const url = `/classes/${classId}/${isExam ? 'exam' : 'score'}-uploads`

  const form = (confirmCode?: string) => {
    const body = new FormData()
    body.append('file', file!.file, file!.name)
    if (!isExam) {
      body.append('title', title.trim())
      body.append('maxScore', String(toNumber(max)))
    }
    if (confirmCode) body.append('confirmCode', confirmCode)
    return body
  }
  const check = async () => {
    const highest = toNumber(max)
    if (!isExam && !title.trim()) return act.fail('Give the test a title.')
    if (!file) return act.fail('Choose the Excel file.')
    if (!isExam && (highest === null || !(highest >= 1 && highest <= 1000))) return act.fail('The highest score must be a number from 1 to 1000.')
    await act.run(async () => setPreview(await server.post<ScorePreview>(`${url}/preview`, form())))
  }
  const save = async () => {
    if (await act.run(() => server.post(url, form(preview!.confirmCode)))) back()
  }

  return (
    <Page title={`Upload ${isExam ? 'exam' : 'test'} scores: ${name}`} roles={['Teacher']}>
      <Card>
        <H2>1. Get the template</H2>
        <P>It is made for {name}: one sheet for each subject, with the names of the pupils already in column A.</P>
        <P>{isExam ? `The test scores so far are filled in, in grey. Type the exam scores${examMax ? `, out of ${examMax},` : ''} in the column "Exam score" and save the file.` : 'Type the scores in column B and save the file.'}</P>
        {isExam ? <Soft>Changing a test score in this file does nothing. Correct it on the Test scores page.</Soft> : null}
        {isExam && leads ? <P>On the last sheet, "Comments and behaviour", write your comment for each pupil and rate their behaviour from 1 to 5. The report card is then complete, except for the head's comment.</P> : null}
        <TemplateButton classId={classId} name={name} kind={kind} />
      </Card>
      <Card>
        <H2>2. Choose the filled file</H2>
        {isExam ? null : <>
        <Field label="Title" value={title} onChangeText={(text) => { setTitle(text); setPreview(null) }} placeholder="First test" maxLength={200} />
        <Field label="Highest possible score" value={max} onChangeText={(text) => { setMax(text); setPreview(null) }} inputMode="decimal" maxLength={7} />
        </>}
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
          {notes ? <Line title="Comments and behaviour" detail={notes.problem ? `Skipped: ${notes.problem === 'NotYourSubject' ? 'Only the class teacher fills this in' : PROBLEMS[notes.problem] ?? notes.problem}` : `${notesReady} ${notesReady === 1 ? 'pupil' : 'pupils'} ready`} /> : null}
          {notes?.rows.filter((r) => r.problem).map((r) => <Soft key={`n${r.row}`}>Comments and behaviour, row {r.row}, {r.name || 'no name'}: {PROBLEMS[r.problem!] ?? r.problem}</Soft>)}
          {preview.missingPupils.length ? <Soft>Not in the file: {preview.missingPupils.map((p) => `${p.studentName} (${p.sheetName})`).join(', ')}</Soft> : null}
          {preview.rowsToSave + notesReady > 0
            ? <Confirm label={isExam && notesReady ? 'Save scores and comments' : 'Save these scores'} yes="Yes, save them" question={isExam ? 'Exam scores and comments that are there already are changed. Parents see them only when the approved results are shown to them.' : 'Parents cannot see them until the class teacher shows them the test.'} disabled={act.busy} onYes={() => void save()} />
            : <P>There is nothing to save. Correct the file and choose it again.</P>}
        </Card>
      ) : null}
    </Page>
  )
}
