import { useEffect, useState } from 'react'
import { Modal } from 'react-native'
import { isDemo, server } from './api'
import type { NewPasswordRequest } from './api/types'
import { useAction } from './data'
import { Note } from './kit'
import { Branded } from './theme/Branded'
import { BarTitle, Button, Field, H1, P, Screen } from './ui'

/** Covers the page after signing in with a password from the school. Nothing else opens before it is changed. */
export function ChooseOwnPassword() {
  const [request, setRequest] = useState<NewPasswordRequest | null>(null)
  useEffect(() => (isDemo ? undefined : server.onNewPassword(setRequest)), [])
  return request ? <PasswordPage request={request} /> : null
}

function PasswordPage({ request }: { request: NewPasswordRequest }) {
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const act = useAction()
  const save = () => {
    if (next.length < 8) return act.fail('Use a password of at least 8 letters or numbers.')
    if (next !== again) return act.fail('The two passwords are not the same. Type them again.')
    void act.run(() => request.save(next))
  }
  return (
    <Modal animationType="fade" onRequestClose={request.cancel}>
      <Branded>
        <Screen bar={<BarTitle>School portal</BarTitle>}>
          <H1>Choose your own password</H1>
          <P>You signed in with a password the school gave you. Choose a new one that only you know.</P>
          <Field label="New password" value={next} onChangeText={setNext} secureTextEntry autoComplete="new-password" maxLength={100} />
          <Field label="New password again" value={again} onChangeText={setAgain} secureTextEntry autoComplete="new-password" maxLength={100} returnKeyType="go" onSubmitEditing={save} />
          <Note of={act} />
          <Button label={act.busy ? 'Saving…' : 'Save and continue'} disabled={act.busy} onPress={save} />
          <Button quiet label="Cancel" disabled={act.busy} onPress={request.cancel} />
        </Screen>
      </Branded>
    </Modal>
  )
}
