import AsyncStorage from '@react-native-async-storage/async-storage'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { api, isDemo } from '../../src/api'
import { ApiError, type SchoolBranding } from '../../src/api/types'
import { ForgotPassword } from '../../src/kit'
import { useSession } from '../../src/session'
import { Branded } from '../../src/theme/Branded'
import { BarLink, BarTitle, Button, Crest, ErrorText, Field, H1, P, Screen, Soft } from '../../src/ui'
import { LAST_SCHOOL } from '../index'

/** The code only chooses the logo and colours. The backend decides who gets in. */
export default function SignIn() {
  const { joinCode } = useLocalSearchParams<{ joinCode: string }>()
  const [school, setSchool] = useState<SchoolBranding | null>(null)
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const { start } = useSession()
  const router = useRouter()
  const changeSchool = () => router.replace('/?change=1')

  useEffect(() => {
    let stale = false
    setError('')
    api.getBranding(joinCode).then(
      (found) => {
        if (stale) return
        setSchool(found)
        AsyncStorage.setItem(LAST_SCHOOL, found.joinCode).catch(() => {})
      },
      (problem: Error) => {
        if (stale) return
        setError(problem.message)
        // Forget a school that is gone, but not because of bad network.
        if (problem instanceof ApiError && problem.status === 404) AsyncStorage.removeItem(LAST_SCHOOL).catch(() => {})
      },
    )
    return () => { stale = true }
  }, [joinCode, attempt])

  if (!school)
    return (
      <Branded>
        <Screen bar={<BarTitle>School portal</BarTitle>}>
          {error ? <><ErrorText>{error}</ErrorText><Button label="Try again" onPress={() => setAttempt(attempt + 1)} /><Button quiet label="Use another school code" onPress={changeSchool} /></> : <P>Loading…</P>}
        </Screen>
      </Branded>
    )

  const submit = async () => {
    if (!phone.trim() || !password) return setError('Enter your phone number and password.')
    setBusy(true)
    setError('')
    try {
      start(await api.signIn(school, phone.trim(), password))
      setPassword('')
      router.replace('/school')
    } catch (problem) {
      setError((problem as Error).message)
    }
    setBusy(false)
  }

  return (
    <Branded school={school}>
      <Screen bar={<><BarTitle>{school.name}</BarTitle><BarLink label="Change school" onPress={changeSchool} /></>}>
        <View style={{ alignItems: 'center', gap: 14, paddingVertical: 12 }}>
          <Crest {...school} size={112} />
          <H1 style={{ textAlign: 'center' }}>{school.name}</H1>
        </View>
        <Field label="Phone number" value={phone} onChangeText={setPhone} placeholder="+2348012345678" keyboardType="phone-pad" autoComplete="tel" textContentType="username" />
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" onSubmitEditing={() => void submit()} />
        <ErrorText>{error}</ErrorText>
        <Button label={busy ? 'Signing in…' : 'Sign in'} disabled={busy} onPress={() => void submit()} />
        {isDemo ? null : <><ForgotPassword /><Button quiet label="I have an invite code" onPress={() => router.push('/invite')} /></>}
        {isDemo ? <Soft>Demo: any phone and made-up password will work. Do not use a real one.</Soft> : null}
      </Screen>
    </Branded>
  )
}
