import { Redirect, useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { api, isDemo } from '../../src/api'
import type { MySchool } from '../../src/api/types'
import { useSession } from '../../src/session'
import { Branded, useColours } from '../../src/theme/Branded'
import { BarLink, BarTitle, Button, Crest, ErrorText, H1, H2, P, Screen, Soft } from '../../src/ui'

export default function MySchools() {
  const [schools, setSchools] = useState<MySchool[] | null>(null)
  const [error, setError] = useState('')
  const { session, start } = useSession()
  const router = useRouter()

  useFocusEffect(useCallback(() => {
    if (isDemo || session) api.listMySchools().then(setSchools, (e: Error) => setError(e.message))
  }, [session]))

  const open = async (school: MySchool) => {
    try {
      start(await api.enterSchool(school.id))
      router.push('/school')
    } catch (problem) {
      setError((problem as Error).message)
    }
  }

  // With the backend, an owner signs in with the school code like everybody else.
  if (!isDemo && !session) return <Redirect href="/?change=1" />

  return (
    <Branded>
      <Screen bar={<><BarTitle>School portal</BarTitle><BarLink label="School code" onPress={() => router.replace('/?change=1')} /></>}>
        <H1>My schools</H1>
        <Soft>Each school has its own logo, colours, people and records.</Soft>
        <ErrorText>{error}</ErrorText>
        {!schools && !error ? <P>Loading your schools…</P> : null}
        {schools?.length === 0 ? <P>Add your first school. You need its name, its address and a picture of its logo.</P> : null}
        {schools?.map((school) => (
          <View key={school.id} style={s.card}>
            <Branded school={school}><SchoolCard school={school} onOpen={() => void open(school)} /></Branded>
          </View>
        ))}
        {isDemo ? <Button label="Add a school" onPress={() => router.push('/owner/new')} /> : null}
      </Screen>
    </Branded>
  )
}

function SchoolCard({ school, onOpen }: { school: MySchool; onOpen: () => void }) {
  const c = useColours()
  return (
    <>
      <View style={[s.top, { backgroundColor: c.brand }]}>
        <Crest {...school} /><H2 style={{ flex: 1, color: c.onBrand }}>{school.name}</H2>
      </View>
      <View style={s.bottom}>{school.joinCode ? <P>School code {school.joinCode}</P> : null}<Button label="Open school" onPress={onOpen} /></View>
    </>
  )
}

const s = StyleSheet.create({
  card: { minHeight: 190, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#d5ddd9' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  bottom: { padding: 16, gap: 12 },
})
