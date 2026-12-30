import { useState } from 'react'
import { ClassForm } from '../index'
import { server } from '../../../src/api'
import type { StaffMember, Subject } from '../../../src/api/models'
import { useAction, useLoad } from '../../../src/data'
import { Card, Choice, Confirm, Note, Opener, Page, Show } from '../../../src/kit'
import { useClass } from '../../../src/school-class'
import { Button, H2, P, Soft } from '../../../src/ui'

const EVERY = 'every'

export default function ManageClass() {
  const { classId, classes, found, name } = useClass()
  const act = useAction()
  const [saved, setSaved] = useState(0)
  const remove = (id: string, teacher: string) => act.run(async () => {
    await server.del(`/classes/${classId}/teachers/${id}`)
    await classes.reload()
  }, `${teacher} was taken off this class.`)
  return (
    <Page title={name} roles={['Proprietor', 'Head']}>
      <Show from={classes}>{() => (found ? (
        <>
          <H2>Teachers this term</H2>
          <Note of={act} />
          {found.teachers.length === 0 ? <P>No teachers yet.</P> : null}
          {found.teachers.map((t) => (
            <Card key={t.id}>
              <P style={{ fontWeight: '700' }}>{t.teacherName}</P>
              <Soft>{t.subjectName ?? 'Class teacher, for every subject'}</Soft>
              <Confirm label={`Take ${t.teacherName} off`} yes="Yes, take off" question={`${t.teacherName} will no longer see this class for ${t.subjectName ?? 'every subject'}.`} disabled={act.busy} onYes={() => void remove(t.id, t.teacherName)} />
            </Card>
          ))}
          <Opener label="Add a teacher">{(close) => <AddTeacher classId={classId} classSubjects={found.subjects} hasClassTeacher={found.teachers.some((t) => !t.subjectId)} onSaved={() => { close(); void classes.reload() }} />}</Opener>
          <H2>Class name</H2>
          <Card><ClassForm key={saved} start={found} onSaved={() => { void classes.reload().then(() => setSaved(saved + 1)) }} /></Card>
        </>
      ) : <P>This class was not found.</P>)}</Show>
    </Page>
  )
}

function AddTeacher({ classId, classSubjects, hasClassTeacher, onSaved }: { classId: string; classSubjects: Subject[]; hasClassTeacher: boolean; onSaved: () => void }) {
  const staff = useLoad<StaffMember[]>('/staff')
  const subjects = useLoad<Subject[]>('/subjects')
  const [teacherId, setTeacher] = useState<string | null>(null)
  const [subjectId, setSubject] = useState<string>(hasClassTeacher ? '' : EVERY)
  const act = useAction()
  const save = async () => {
    if (!teacherId || !subjectId) return act.fail('Choose a teacher and what they teach.')
    if (await act.run(() => server.post(`/classes/${classId}/teachers`, { teacherId, subjectId: subjectId === EVERY ? null : subjectId }))) onSaved()
  }
  return (
    <Show from={staff}>{(people) => {
      const teachers = people.filter((p) => p.role === 'Teacher')
      if (!teachers.length) return <P>No teachers yet. The proprietor invites them on the Invites page.</P>
      return (
        <>
          <Choice label="Teacher" value={teacherId} from={teachers.map((t) => ({ value: t.userId, label: t.fullName }))} onChange={setTeacher} />
          <Choice label="Teaches" value={subjectId} onChange={setSubject}
            from={[...(hasClassTeacher ? [] : [{ value: EVERY, label: 'Every subject (class teacher)' }]), ...(classSubjects.length ? classSubjects : subjects.data ?? []).map((x) => ({ value: x.id, label: x.name }))]} />
          <Note of={act} />
          <Button label={act.busy ? 'Saving…' : 'Save teacher'} disabled={act.busy} onPress={() => void save()} />
        </>
      )
    }}</Show>
  )
}
