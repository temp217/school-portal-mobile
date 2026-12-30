import { Redirect, useRouter } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useBack } from '../../src/back'
import { api, isDemo } from '../../src/api'
import type { SchoolTheme } from '../../src/api/types'
import { LogoPicker, ThemePicker } from '../../src/BrandingEditor'
import { useSession } from '../../src/session'
import { Branded, useColours } from '../../src/theme/Branded'
import { PRESETS } from '../../src/theme/colour'
import type { ReadyLogo } from '../../src/theme/logo'
import { BarLink, BarTitle, Button, Crest, ErrorText, Field, H1, P, Screen, Soft } from '../../src/ui'

const STEPS = ['School details', 'Logo', 'Colours']

export default function AddSchool() {
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [logo, setLogo] = useState<ReadyLogo | null>(null)
  const [theme, setTheme] = useState<SchoolTheme>(PRESETS[0]!.theme)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const { start } = useSession()
  const router = useRouter()
  const back = useBack('/owner')

  const next = async () => {
    setError('')
    if (step === 0 && name.trim().length < 3) return setError('Enter the full name of the school.')
    if (step < 2) return setStep(step + 1)

    setSaving(true)
    try {
      const created = await api.createSchool({ name: name.trim(), address: address.trim(), theme })
      // The school now exists. If only the logo fails, carry on, so that trying again
      // does not create the school twice.
      const logoFailed = logo ? await api.uploadLogo(created.id, logo).then(() => false, () => true) : false
      start(await api.enterSchool(created.id))
      router.replace(logoFailed ? '/school?logoFailed=1' : '/school')
    } catch (problem) {
      setError((problem as Error).message)
      setSaving(false)
    }
  }

  // With the backend, a school is made by a command on the server.
  if (!isDemo) return <Redirect href="/" />

  return (
    // The last step wears the school's own colours, so the owner sees them on the real page.
    <Branded school={step === 2 ? { logoUrl: logo?.uri ?? null, theme } : undefined}>
      <Screen bar={<>{step === 2 ? <Crest name={name} logoUrl={logo?.uri ?? null} size={40} /> : null}<BarTitle>{step === 2 ? name : 'Add a school'}</BarTitle><BarLink label="Cancel" onPress={back} /></>}>
        <Soft>Step {step + 1} of 3</Soft>
        <H1>{STEPS[step]}</H1>
        {step === 0 ? (
          <>
            <Field label="School name" value={name} onChangeText={setName} maxLength={200} autoCapitalize="words" />
            <Field label="Address (optional)" value={address} onChangeText={setAddress} maxLength={200} />
          </>
        ) : null}
        {step === 1 ? (
          <>
            <P>The logo shows at the top of every page, and faintly in the background.</P>
            <LogoPicker url={logo?.uri ?? null} onReady={(ready) => { setLogo(ready); if (ready.colours) setTheme(ready.colours) }} />
          </>
        ) : null}
        {step === 2 ? (
          <>
            <P>{logo?.colours ? 'We picked these colours from your logo. Keep them or choose others.' : 'Choose the colours for this school.'}</P>
            <SampleAlert />
            <ThemePicker value={theme} fromLogo={logo?.colours ?? null} onChange={setTheme} />
          </>
        ) : null}
        <ErrorText>{error}</ErrorText>
        <Button label={saving ? 'Creating school…' : step === 2 ? 'Create school' : step === 1 && !logo ? 'Skip for now' : 'Continue'} disabled={saving} onPress={() => void next()} />
        {step > 0 ? <Button quiet label="Back" disabled={saving} onPress={() => { setError(''); setStep(step - 1) }} /> : null}
      </Screen>
    </Branded>
  )
}

function SampleAlert() {
  const c = useColours()
  return (
    <View style={[s.alert, { backgroundColor: c.accent }]}>
      <Soft style={{ color: c.onAccent }}>Sample alert</Soft>
      <P style={{ color: c.onAccent, fontWeight: '700' }}>Amina has arrived at 7:42 am</P>
    </View>
  )
}

const s = StyleSheet.create({ alert: { borderRadius: 14, padding: 14 } })
