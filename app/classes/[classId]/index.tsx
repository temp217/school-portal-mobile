import { useRouter } from 'expo-router'
import type { Student } from '../../../src/api/models'
import { useLoad } from '../../../src/data'
import { Line, Opener, Page, Show } from '../../../src/kit'
import { useClass } from '../../../src/school-class'
import { fullName } from '../../../src/scores'
import { useWho } from '../../../src/session'
import { PupilForm } from '../../../src/PupilForm'
import { H2, P } from '../../../src/ui'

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
          {who.manager ? <Line title="Teachers and class name" detail={`${found.teachers.length} teaching here`} onPress={go('manage')} /> : null}
          {who.manager ? <Line title="Put pupils in this class" detail="For the current term" onPress={go('enrol')} /> : null}
        </>
      ) : <P>This class was not found.</P>)}</Show>
      <H2>Pupils</H2>
      {leads ? <Opener label="Add a new pupil">{(close) => <PupilForm classId={classId} onSaved={() => { close(); void pupils.reload() }} />}</Opener> : null}
      <Show from={pupils}>{(list) => (
        <>
          {list.length === 0 ? <P>No pupils in this class this term.{leads ? '' : ' The class teacher adds new pupils.'}</P> : <P>{list.length} {list.length === 1 ? 'pupil' : 'pupils'}</P>}
          {list.map((pupil) => <Line key={pupil.id} title={fullName(pupil)} detail={pupil.admissionNo} onPress={() => router.push(`/students/${pupil.id}`)} />)}
        </>
      )}</Show>
    </Page>
  )
}
