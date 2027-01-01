import { useState } from 'react'
import { server } from '../../../src/api'
import type { PupilPreview, PupilsSaved } from '../../../src/api/models'
import { useAction } from '../../../src/data'
import { dayText } from '../../../src/dates'
import { pickExcel, saveExcel, type Upload } from '../../../src/files'
import { Card, Confirm, Line, Note, Page, Show } from '../../../src/kit'
import { useClass } from '../../../src/school-class'
import { fullName } from '../../../src/scores'
import { Button, H2, P, Soft } from '../../../src/ui'

const PROBLEMS: Record<string, string> = {
  MissingAdmissionNo: 'no admission number', AdmissionNoTooLong: 'the admission number is over 40 letters',
  MissingFirstName: 'no first name', MissingLastName: 'no last name', NameTooLong: 'the name is too long',
  WrongGender: 'the gender must be Female or Male', WrongDateOfBirth: 'the date of birth must be a real day, such as 15/01/2017',
  RepeatedAdmissionNo: 'this admission number is in the file twice',
  AdmissionNoUsedByAnother: 'another pupil in the school has this admission number',
}
const count = (n: number) => `${n} ${n === 1 ? 'pupil' : 'pupils'}`

/** Adds many pupils to the teacher's own class. Nothing is saved before the teacher sees what is in the file. */
export default function UploadPupils() {
  const { classId, classes, leads, name } = useClass()
  return (
    <Page title={`Add pupils from Excel: ${name}`} roles={['Teacher']}>
      <Show from={classes}>{() => (leads ? <Steps classId={classId} name={name} /> : <P>Only the class teacher can add pupils.</P>)}</Show>
    </Page>
  )
}

function Steps({ classId, name }: { classId: string; name: string }) {
  const [file, setFile] = useState<Upload | null>(null)
  const [preview, setPreview] = useState<PupilPreview | null>(null)
  const act = useAction()
  const [done, setDone] = useState('')
  const url = `/classes/${classId}/student-uploads`

  const form = (confirmCode?: string) => {
    const body = new FormData()
    body.append('file', file!.file, file!.name)
    if (confirmCode) body.append('confirmCode', confirmCode)
    return body
  }
  const choose = () => act.run(async () => {
    const next = await pickExcel()
    if (!next) return
    setFile(next)
    setPreview(null)
    setDone('')
  })
  const check = async () => {
    if (!file) return act.fail('Choose the Excel file.')
    await act.run(async () => setPreview(await server.post<PupilPreview>(`${url}/preview`, form())))
  }
  const save = () => act.run(async () => {
    const saved = await server.post<PupilsSaved>(url, form(preview!.confirmCode))
    setDone(`${count(saved.pupilsAdded)} added to ${name}.`)
    setFile(null)
    setPreview(null)
  })

  return (
    <>
      <Card>
        <H2>1. Get the template</H2>
        <P>Write one pupil on each row. The admission number, first name and last name are needed. The gender and date of birth can stay empty.</P>
        <Button quiet label="Download the Excel template" disabled={act.busy}
          onPress={() => void act.run(async () => saveExcel(await server.download(`/classes/${classId}/student-template`), 'pupils.xlsx'))} />
      </Card>
      <Card>
        <H2>2. Choose the filled file</H2>
        <Button quiet label={file ? `Chosen: ${file.name}` : 'Choose the Excel file'} disabled={act.busy} onPress={() => void choose()} />
        <Button label={act.busy ? 'Working…' : 'Check the file'} disabled={act.busy} onPress={() => void check()} />
      </Card>
      <Note of={{ ...act, done }} />
      {preview ? <Found preview={preview} name={name} busy={act.busy} onSave={() => void save()} /> : null}
    </>
  )
}

function Found({ preview, name, busy, onSave }: { preview: PupilPreview; name: string; busy: boolean; onSave: () => void }) {
  const wrong = preview.rows.filter((row) => row.problems.length)
  const ready = preview.rows.filter((row) => !row.problems.length && !row.alreadyAdded)
  return (
    <Card>
      <H2>3. Save them</H2>
      {wrong.length ? (
        <>
          <P>Nothing can be saved yet. Correct these rows in Excel, then choose the file again.</P>
          {wrong.map((row) => <Line key={row.row} title={`Row ${row.row}: ${fullName(row).trim() || 'no name'}`} detail={row.problems.map((p) => PROBLEMS[p] ?? p).join(', ')} />)}
        </>
      ) : null}
      {preview.alreadyAdded ? <Soft>{count(preview.alreadyAdded)} in the school already. They are skipped and not changed.</Soft> : null}
      {!wrong.length && !ready.length ? <P>There are no new pupils in this file.</P> : null}
      {preview.canSave ? (
        <>
          {ready.map((row) => <Line key={row.row} title={fullName(row)} detail={[row.admissionNo, row.gender, row.dateOfBirth && dayText(row.dateOfBirth)].filter(Boolean).join(' · ')} />)}
          <Confirm label={`Add ${count(ready.length)}`} yes="Yes, add them" question={`They will be in ${name} this term. Check the names and dates of birth first.`} disabled={busy} onYes={onSave} />
        </>
      ) : null}
    </Card>
  )
}
