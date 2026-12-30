import { useState } from 'react'
import { server } from './api'
import type { Gender, Student } from './api/models'
import { useAction } from './data'
import { today } from './dates'
import { Choice, DateField, Note, options } from './kit'
import { Button, Field } from './ui'

/** Adds a pupil to a class, or corrects one. */
export function PupilForm({ classId, start, onSaved }: { classId?: string; start?: Student; onSaved: () => void }) {
  const [admissionNo, setAdmissionNo] = useState(start?.admissionNo ?? '')
  const [firstName, setFirst] = useState(start?.firstName ?? '')
  const [lastName, setLast] = useState(start?.lastName ?? '')
  const [dateOfBirth, setBirth] = useState(start?.dateOfBirth ?? null)
  const [gender, setGender] = useState<Gender | null>(start?.gender ?? null)
  const act = useAction()
  const save = async () => {
    const body = { admissionNo: admissionNo.trim(), firstName: firstName.trim(), lastName: lastName.trim(), dateOfBirth, gender }
    if (!body.admissionNo || !body.firstName || !body.lastName) return act.fail('Enter the first name, last name and admission number.')
    if (await act.run(() => (start ? server.put(`/students/${start.id}`, body) : server.post(`/classes/${classId}/students`, body)))) onSaved()
  }
  return (
    <>
      <Field label="First name" value={firstName} onChangeText={setFirst} maxLength={200} autoCapitalize="words" autoComplete="off" />
      <Field label="Last name" value={lastName} onChangeText={setLast} maxLength={200} autoCapitalize="words" autoComplete="off" />
      <Field label="Admission number" value={admissionNo} onChangeText={setAdmissionNo} maxLength={40} autoComplete="off" />
      <DateField label="Date of birth (optional)" value={dateOfBirth} last={today()} onChange={setBirth} />
      <Choice label="Gender (optional)" value={gender} from={options<Gender>('Female', 'Male')} onChange={setGender} />
      <Note of={act} />
      <Button label={act.busy ? 'Saving…' : 'Save pupil'} disabled={act.busy} onPress={() => void save()} />
    </>
  )
}
