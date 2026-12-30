import { useRouter } from 'expo-router'
import { useState } from 'react'
import { server } from '../../src/api'
import { classLabel, type SchoolClass } from '../../src/api/models'
import { useAction, useLoad } from '../../src/data'
import { Line, Note, Opener, Page, Show } from '../../src/kit'
import { useWho } from '../../src/session'
import { Button, Field, P } from '../../src/ui'

export default function Classes() {
  const who = useWho()
  const router = useRouter()
  const classes = useLoad<SchoolClass[]>('/classes')
  return (
    <Page title={who.office ? 'Classes' : 'My classes'} roles={['Proprietor', 'Head', 'Office', 'Teacher']}>
      <Show from={classes}>{(list) => (
        <>
          {list.length === 0 ? <P>{who.manager ? 'Add your first class.' : 'No classes yet. The head or proprietor puts teachers in classes.'}</P> : null}
          {list.map((c) => (
            <Line key={c.id} title={classLabel(c)} detail={c.teachers.find((t) => !t.subjectId)?.teacherName ?? 'No class teacher yet'} onPress={() => router.push(`/classes/${c.id}`)} />
          ))}
        </>
      )}</Show>
      {who.manager ? <Opener label="Add a class">{(close) => <ClassForm onSaved={() => { close(); void classes.reload() }} />}</Opener> : null}
    </Page>
  )
}

export function ClassForm({ start, onSaved }: { start?: SchoolClass; onSaved: () => void }) {
  const [name, setName] = useState(start?.name ?? '')
  const [arm, setArm] = useState(start?.arm ?? '')
  const act = useAction()
  const save = async () => {
    if (!name.trim()) return act.fail('Enter the name of the class.')
    const body = { name: name.trim(), arm: arm.trim() }
    if (await act.run(() => (start ? server.put(`/classes/${start.id}`, body) : server.post('/classes', body)))) onSaved()
  }
  return (
    <>
      <Field label="Class name" value={name} onChangeText={setName} placeholder="Primary 5" maxLength={200} />
      <Field label="Arm (optional)" value={arm} onChangeText={setArm} placeholder="A" maxLength={20} />
      <Note of={act} />
      <Button label={act.busy ? 'Saving…' : 'Save class'} disabled={act.busy} onPress={() => void save()} />
    </>
  )
}
