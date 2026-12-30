import { Redirect, useRouter } from 'expo-router'
import { useState } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { isDemo, server } from '../src/api'
import { useAction } from '../src/data'
import { Note, PhoneField } from '../src/kit'
import { useSession } from '../src/session'
import { Branded } from '../src/theme/Branded'
import { BarLink, BarTitle, Button, Field, H1, P, Screen, Soft } from '../src/ui'
import { LAST_SCHOOL } from './index'

/** Where new staff and parents start. The code is tied to their phone number. */
export default function AcceptInvite() {
  const [code, setCode] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const act = useAction()
  const { start } = useSession()
  const router = useRouter()
  if (isDemo) return <Redirect href="/" />

  const accept = async () => {
    if (!code.trim() || !phone.trim()) return act.fail('Enter the invite code and your phone number.')
    if (password.length < 8) return act.fail('Use a password of at least 8 letters or numbers.')
    await act.run(async () => {
      const session = await server.acceptInvite(code, phone, password)
      AsyncStorage.setItem(LAST_SCHOOL, session.school.joinCode).catch(() => {})
      start(session)
      router.replace('/school')
    })
  }

  return (
    <Branded>
      <Screen bar={<><BarTitle>School portal</BarTitle><BarLink label="Cancel" onPress={() => router.replace('/?change=1')} /></>}>
        <H1>Accept your invite</H1>
        <P>Use the code the school gave you, and the phone number they have for you.</P>
        <Field label="Invite code" value={code} onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} maxLength={20} />
        <PhoneField value={phone} onChangeText={setPhone} autoComplete="tel" />
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" maxLength={100} />
        <Soft>Choose a new password. If this phone number already has a login, use its current password.</Soft>
        <Note of={act} />
        <Button label={act.busy ? 'Checking…' : 'Accept invite'} disabled={act.busy} onPress={() => void accept()} />
      </Screen>
    </Branded>
  )
}
