import { Redirect, useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { api } from '../src/api'
import type { School } from '../src/api/types'
import { LogoPicker, ThemePicker } from '../src/BrandingEditor'
import { useSession } from '../src/session'
import { Branded, useColours } from '../src/theme/Branded'
import type { ReadyLogo } from '../src/theme/logo'
import { BarLink, BarTitle, Button, Crest, ErrorText, H1, H2, P, Screen, Soft } from '../src/ui'

const TODO = ['Set the current term', 'Add classes and subjects', 'Add teachers']

export default function SchoolHome() {
  const { session, start } = useSession()
  const { logoFailed } = useLocalSearchParams<{ logoFailed?: string }>()
  const [editing, setEditing] = useState(false)
  const router = useRouter()
  if (!session) return <Redirect href="/" />
  const { school } = session

  return (
    <Branded school={school}>
      <Screen bar={<><Crest {...school} size={40} /><BarTitle>{school.name}</BarTitle><BarLink label="My schools" onPress={() => router.replace('/owner')} /></>}>
        <H1>Welcome</H1>
        {logoFailed ? <ErrorText>The school was created, but its logo did not upload. Add it again below.</ErrorText> : null}
        <CodeCard code={school.joinCode} />
        {editing ? (
          <BrandingForm school={school} onChange={(next) => start({ ...session, school: next })} onClose={() => setEditing(false)} />
        ) : (
          <>
            <H2>Next steps</H2>
            {TODO.map((title) => <View key={title} style={s.todo}><P style={{ flex: 1, fontWeight: '700' }}>{title}</P><Soft>Not built yet</Soft></View>)}
            {session.canEditBranding ? <Button quiet label="Change logo and colours" onPress={() => setEditing(true)} /> : null}
          </>
        )}
      </Screen>
    </Branded>
  )
}

function CodeCard({ code }: { code: string }) {
  const c = useColours()
  return (
    <View style={[s.code, { backgroundColor: c.accent }]}>
      <P style={{ color: c.onAccent }}>School code</P>
      <H1 selectable style={{ color: c.onAccent, fontSize: 36, lineHeight: 42 }}>{code}</H1>
      <P style={{ color: c.onAccent }}>Teachers and parents type this once to find the school.</P>
    </View>
  )
}

function BrandingForm({ school, onChange, onClose }: { school: School; onChange: (s: School) => void; onClose: () => void }) {
  const [saved] = useState(school)
  const [logo, setLogo] = useState<ReadyLogo | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const save = async () => {
    setBusy(true)
    setError('')
    try {
      let next = await api.updateTheme(school.id, school.theme)
      if (logo) next = await api.uploadLogo(school.id, logo)
      onChange(next)
      onClose()
    } catch (problem) {
      setError((problem as Error).message)
      setBusy(false)
    }
  }

  return (
    <>
      <H2>Logo and colours</H2>
      <LogoPicker url={school.logoUrl} onReady={(ready) => { setLogo(ready); onChange({ ...school, logoUrl: ready.uri }) }} />
      <ThemePicker value={school.theme} fromLogo={logo?.colours ?? null} onChange={(theme) => onChange({ ...school, theme })} />
      <ErrorText>{error}</ErrorText>
      <Button label={busy ? 'Saving…' : 'Save changes'} disabled={busy} onPress={() => void save()} />
      <Button quiet label="Cancel" disabled={busy} onPress={() => { onChange(saved); onClose() }} />
    </>
  )
}

const s = StyleSheet.create({
  code: { borderRadius: 16, padding: 18, gap: 2 },
  todo: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 12, backgroundColor: '#ffffffee' },
})
