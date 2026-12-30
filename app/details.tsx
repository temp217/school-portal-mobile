import { useState } from 'react'
import { server } from '../src/api'
import { useAction } from '../src/data'
import { Note, Page } from '../src/kit'
import { useSession } from '../src/session'
import { Button, Field } from '../src/ui'

export default function SchoolDetails() {
  const { session, start } = useSession()
  const [name, setName] = useState(session?.school.name ?? '')
  const [address, setAddress] = useState(session?.school.address ?? '')
  const act = useAction()
  const save = async () => {
    if (!session) return
    const next = { name: name.trim(), address: address.trim() }
    if (!next.name) return act.fail('Enter the name of the school.')
    if (await act.run(() => server.put('/school', next), 'Saved.')) start({ ...session, school: { ...session.school, ...next } })
  }
  return (
    <Page title="School details" roles={['Proprietor']}>
      <Field label="School name" value={name} onChangeText={setName} maxLength={200} autoCapitalize="words" />
      <Field label="Address (optional)" value={address} onChangeText={setAddress} maxLength={200} />
      <Note of={act} />
      <Button label={act.busy ? 'Saving…' : 'Save changes'} disabled={act.busy} onPress={() => void save()} />
    </Page>
  )
}
