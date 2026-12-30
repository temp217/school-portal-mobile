import { useRouter } from 'expo-router'
import { useState } from 'react'
import { server } from '../src/api'
import type { Me } from '../src/api/models'
import { useAction, useLoad } from '../src/data'
import { Line, Note, Opener, Page, Show } from '../src/kit'
import { turnOffPush } from '../src/push'
import { useSession } from '../src/session'
import { Button, Field, Soft } from '../src/ui'

export default function Account() {
  const me = useLoad<Me>('/auth/me')
  const { start } = useSession()
  const router = useRouter()
  const act = useAction()
  const signOut = () => act.run(async () => {
    await turnOffPush()
    await server.signOut()
    start(null)
  })
  return (
    <Page title="My account">
      <Show from={me}>{(person) => (
        <>
          <Line title={person.fullName} detail={person.phone} />
          {person.schools.map((school) => <Line key={school.schoolId} title={school.name} detail={school.roles.join(', ')} />)}
          {person.schools.length > 1 ? <Button quiet label="Change to another school" onPress={() => router.push('/owner')} /> : null}
        </>
      )}</Show>
      <Opener label="Change password">{(close) => <PasswordForm onClose={close} />}</Opener>
      <Note of={act} />
      <Button label={act.busy ? 'Signing out…' : 'Sign out'} disabled={act.busy} onPress={() => void signOut()} />
    </Page>
  )
}

function PasswordForm({ onClose }: { onClose: () => void }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const act = useAction()
  const save = async () => {
    if (!current) return act.fail('Enter your current password.')
    if (next.length < 8) return act.fail('Use a new password of at least 8 letters or numbers.')
    if (await act.run(() => server.changePassword(current, next))) onClose()
  }
  return (
    <>
      <Field label="Current password" value={current} onChangeText={setCurrent} secureTextEntry autoComplete="current-password" maxLength={100} />
      <Field label="New password" value={next} onChangeText={setNext} secureTextEntry autoComplete="new-password" maxLength={100} />
      <Soft>You will be signed out everywhere else.</Soft>
      <Note of={act} />
      <Button label={act.busy ? 'Saving…' : 'Save password'} disabled={act.busy} onPress={() => void save()} />
    </>
  )
}
