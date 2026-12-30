import AsyncStorage from '@react-native-async-storage/async-storage'
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { api, isDemo } from '../src/api'
import { useSession } from '../src/session'
import { Branded } from '../src/theme/Branded'
import { BarTitle, Button, ErrorText, Field, H1, P, Screen, Soft } from '../src/ui'

export const LAST_SCHOOL = 'last-school'

/** First page. The phone remembers the school, so people type the code only once. */
export default function FindSchool() {
  const { change } = useLocalSearchParams<{ change?: string }>()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  const { session } = useSession()
  const signedIn = session !== null && !isDemo

  useEffect(() => {
    if (change || signedIn) return
    AsyncStorage.getItem(LAST_SCHOOL).then((last) => last && router.replace(`/s/${last}`), () => {})
  }, [change, signedIn, router])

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

  if (signedIn && !change) return <Redirect href="/school" />

  return (
    <Branded>
      <Screen bar={<BarTitle>School portal</BarTitle>}>
        <H1>Find your school</H1>
        <P>Type the school code. It is in the message the school sent you.</P>
        <Field label="School code" value={code} onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} maxLength={12} returnKeyType="go" onSubmitEditing={() => void find()} />
        <ErrorText>{error}</ErrorText>
        <Button label={busy ? 'Looking…' : 'Continue'} disabled={busy} onPress={() => void find()} />
        {isDemo ? <Button quiet label="I own a school" onPress={() => router.push('/owner')} /> : <Button quiet label="I have an invite code" onPress={() => router.push('/invite')} />}
        {isDemo ? <Soft>Demo: everything is saved on this phone only. Add a school first, then use its code here.</Soft> : null}
      </Screen>
    </Branded>
  )
}
