import { useRouter } from 'expo-router'
import type { Student } from '../../../src/api/models'
import { useLoad } from '../../../src/data'
import { Line, Opener, Page, Show } from '../../../src/kit'
import { useClass } from '../../../src/school-class'
import { fullName } from '../../../src/scores'
import { useWho } from '../../../src/session'
import { PupilForm } from '../../../src/PupilForm'
import { Button, H2, P } from '../../../src/ui'

export default function ClassHome() {
  const { classId, classes, found, leads, marks, name } = useClass()
  const who = useWho()
  const router = useRouter()
  const pupils = useLoad<Student[]>(`/classes/${classId}/students`)
  const go = (page: string) => () => router.push(`/classes/${classId}/${page}`)
  return (
    <Page title={name} roles={['Proprietor', 'Head', 'Office', 'Teacher']}>
      <Show from={classes}>{() => (found ? (
        <>
          <Line title="Register" detail={leads ? 'Mark who is here today' : 'Who was here'} onPress={go('register')} />
          <Line title="Test scores" detail={marks ? 'Type or upload scores' : 'Tests this term'} onPress={go('tests')} />
          <Line title="Term results" detail={marks || who.head ? 'Exam scores, comments and results' : 'Results this term'} onPress={go('results')} />
          {who.manager ? <Line title="Teachers and class name" detail={`${found.teachers.length} teaching here this term`} onPress={go('manage')} /> : null}
          {who.head ? <Line title="Subjects of this class" detail={found.subjects.length ? found.subjects.map((x) => x.name).join(', ') : 'Every subject of the school'} onPress={go('subjects')} /> : null}
          {who.head ? <Line title="Move up to the next class" detail="At the start of a new school year" onPress={go('move-up')} /> : null}
          {who.head || leads ? <Line title="Put pupils in this class" detail={who.head ? 'For this term, or move them here' : 'Pupils who have no class this term'} onPress={go('enrol')} /> : null}
        </>
      ) : <P>This class was not found.</P>)}</Show>
      <H2>Pupils</H2>
      {leads ? <Opener label="Add a new pupil">{(close) => <PupilForm classId={classId} onSaved={() => { close(); void pupils.reload() }} />}</Opener> : null}
      {leads ? <Button quiet label="Add many from Excel" onPress={go('pupil-upload')} /> : null}
      <Show from={pupils}>{(list) => (
        <>
          {list.length === 0 ? <P>No pupils in this class this term.{leads ? '' : ' The class teacher adds them.'}</P> : <P>{list.length} {list.length === 1 ? 'pupil' : 'pupils'}</P>}
          {list.map((pupil) => <Line key={pupil.id} title={fullName(pupil)} detail={pupil.admissionNo} onPress={() => router.push(`/students/${pupil.id}`)} />)}
        </>
      )}</Show>
    </Page>
  )
}
