import { useState } from 'react'
import { server } from '../src/api'
import type { Subject } from '../src/api/models'
import { useAction, useLoad } from '../src/data'
import { Card, Line, Note, Page, Show } from '../src/kit'
import { Button, Field, P, Soft } from '../src/ui'

export default function Subjects() {
  const subjects = useLoad<Subject[]>('/subjects')
  const [editing, setEditing] = useState<string | null>(null)
  const [name, setName] = useState('')
  const add = useAction()
  const save = async () => {
    if (!name.trim()) return add.fail('Enter the name of the subject.')
    if (await add.run(async () => { await server.post('/subjects', { name: name.trim() }); await subjects.reload() }, `${name.trim()} was added.`)) setName('')
  }
  return (
    <Page title="Subjects" roles={['Proprietor', 'Head']}>
      <Card>
        <Field label="New subject" value={name} onChangeText={setName} maxLength={31} returnKeyType="done" onSubmitEditing={() => void save()} />
        <Note of={add} />
        <Button label={add.busy ? 'Adding…' : 'Add subject'} disabled={add.busy} onPress={() => void save()} />
      </Card>
      <Show from={subjects}>{(list) => (
        <>
          {list.length === 0 ? <P>No subjects yet.</P> : <Soft>Press a subject to rename it.</Soft>}
          {list.map((subject) => subject.id === editing
            ? <Rename key={subject.id} subject={subject} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); void subjects.reload() }} />
            : <Line key={subject.id} title={subject.name} onPress={() => setEditing(subject.id)} />)}
        </>
      )}</Show>
    </Page>
  )
}

function Rename({ subject, onSaved, onClose }: { subject: Subject; onSaved: () => void; onClose: () => void }) {
  const [name, setName] = useState(subject.name)
  const act = useAction()
  const save = async () => {
    if (!name.trim()) return act.fail('Enter the name of the subject.')
    if (await act.run(() => server.put(`/subjects/${subject.id}`, { name: name.trim() }))) onSaved()
  }
  return (
    <Card>
      <Field label="Subject name" value={name} onChangeText={setName} maxLength={31} />
      <Note of={act} />
      <Button label={act.busy ? 'Saving…' : 'Save name'} disabled={act.busy} onPress={() => void save()} />
      <Button quiet label="Cancel" onPress={onClose} />
    </Card>
  )
}
