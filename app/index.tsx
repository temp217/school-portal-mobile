import AsyncStorage from '@react-native-async-storage/async-storage'
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { api, isDemo, server } from '../src/api'
import type { Membership } from '../src/api/models'
import type { SchoolBranding } from '../src/api/types'
import { useAction } from '../src/data'
import { ForgotPassword, Line, Note, PhoneField } from '../src/kit'
import { useSession } from '../src/session'
import { Branded } from '../src/theme/Branded'
import { BarTitle, Button, Crest, ErrorText, Field, H1, P, Screen, Soft } from '../src/ui'

export const LAST_SCHOOL = 'last-school'

/** First page. Everybody signs in here, and the phone number says which school they belong to. */
export default function Start() {
  const { session } = useSession()
  const { change } = useLocalSearchParams<{ change?: string }>()
  if (isDemo) return <FindSchool />
  return session ? <Redirect href="/school" /> : <SignIn plain={!!change} />
}

/** plain leaves out the logo and colours of the school that was used last on this phone. */
function SignIn({ plain }: { plain: boolean }) {
  const [last, setLast] = useState<SchoolBranding | null>(null)
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [schools, setSchools] = useState<Membership[]>([])
  const act = useAction()
  const router = useRouter()
  const { start } = useSession()

  useEffect(() => {
    if (plain) return
    // Only for the looks. Without it, people can still sign in.
    AsyncStorage.getItem(LAST_SCHOOL).then((code) => (code ? api.getBranding(code) : null)).then(setLast, () => {})
  }, [plain])

  const enter = async (schoolId: string) => {
    const session = await api.enterSchool(schoolId)
    AsyncStorage.setItem(LAST_SCHOOL, session.school.joinCode).catch(() => {})
    start(session)
    router.replace('/school')
  }
  const signIn = () => {
    if (!phone.trim() || !password) return act.fail('Enter your phone number and password.')
    void act.run(async () => {
      const mine = await server.signInAnywhere(phone, password)
      if (mine.length === 1) return enter(mine[0]!.schoolId)
      if (!mine.length) {
        await server.signOut()
        throw new Error('This phone number does not belong to a school now. Ask your school.')
      }
      setPassword('')
      setSchools(mine)
    })
  }
  const useAnother = () => act.run(async () => { await server.signOut(); setSchools([]) })

  return (
    <Branded school={last ?? undefined}>
      <Screen bar={<BarTitle>{last?.name ?? 'School portal'}</BarTitle>}>
        {last ? <View style={{ alignItems: 'center' }}><Crest {...last} size={96} /></View> : null}
        {schools.length ? (
          <>
            <H1>Choose a school</H1>
            {schools.map((school) => <Line key={school.schoolId} title={school.name} detail={school.roles.join(', ')} onPress={() => void act.run(() => enter(school.schoolId))} />)}
            <Note of={act} />
            <Button quiet label="Use another phone number" disabled={act.busy} onPress={() => void useAnother()} />
          </>
        ) : (
          <>
            <H1>Sign in</H1>
            <PhoneField value={phone} onChangeText={setPhone} autoComplete="tel" textContentType="username" />
            <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" maxLength={100} returnKeyType="go" onSubmitEditing={signIn} />
            <Note of={act} />
            <Button label={act.busy ? 'Signing in…' : 'Sign in'} disabled={act.busy} onPress={signIn} />
            <ForgotPassword />
            <Soft>New here? Use the invite code your school gave you.</Soft>
            <Button quiet label="I have an invite code" onPress={() => router.push('/invite')} />
          </>
        )}
      </Screen>
    </Branded>
  )
}

/** The demo has no logins, so it starts from the school code. */
function FindSchool() {
  const { change } = useLocalSearchParams<{ change?: string }>()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  useEffect(() => {
    if (change) return
    AsyncStorage.getItem(LAST_SCHOOL).then((last) => last && router.replace(`/s/${last}`), () => {})
  }, [change, router])

  const find = async () => {
    if (!code.trim()) return setError('Enter the code the school gave you.')
    setBusy(true)
    setError('')
    try {
      const { joinCode } = await api.getBranding(code)
      router.push(`/s/${joinCode}`)
    } catch (problem) {
      setError((problem as Error).message)
    }
    setBusy(false)
  }

  return (
    <Branded>
      <Screen bar={<BarTitle>School portal</BarTitle>}>
        <H1>Find your school</H1>
        <P>Type the school code. It is in the message the school sent you.</P>
        <Field label="School code" value={code} onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} maxLength={12} returnKeyType="go" onSubmitEditing={() => void find()} />
        <ErrorText>{error}</ErrorText>
        <Button label={busy ? 'Looking…' : 'Continue'} disabled={busy} onPress={() => void find()} />
        <Button quiet label="I own a school" onPress={() => router.push('/owner')} />
        <Soft>Demo: everything is saved on this phone only. Add a school first, then use its code here.</Soft>
      </Screen>
    </Branded>
  )
}
