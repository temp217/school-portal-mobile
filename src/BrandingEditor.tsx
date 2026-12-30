import { useState } from 'react'
import { Image, Pressable, StyleSheet, Text, View } from 'react-native'
import type { SchoolTheme } from './api/types'
import { ColourPicker } from './ColourPicker'
import { PRESETS } from './theme/colour'
import { pickLogo, type ReadyLogo } from './theme/logo'
import { Button, ErrorText, P, Soft } from './ui'

export function LogoPicker({ url, onReady }: { url: string | null; onReady: (logo: ReadyLogo) => void }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const choose = async () => {
    setError('')
    setBusy(true)
    try {
      const logo = await pickLogo()
      if (logo) onReady(logo)
    } catch (problem) {
      setError((problem as Error).message)
    }
    setBusy(false)
  }
  return (
    <View style={s.logo}>
      {url ? <Image source={{ uri: url }} style={s.picture} resizeMode="contain" alt="The logo you chose" /> : null}
      <Soft style={{ textAlign: 'center' }}>A square picture up to 5 MB works best.</Soft>
      <Button quiet label={busy ? 'Opening…' : url ? 'Change logo' : 'Choose a logo'} disabled={busy} onPress={() => void choose()} />
      <ErrorText>{error}</ErrorText>
    </View>
  )
}

export function ThemePicker({ value, fromLogo, onChange }: {
  value: SchoolTheme; fromLogo: SchoolTheme | null; onChange: (theme: SchoolTheme) => void
}) {
  const choices = fromLogo ? [{ name: 'From your logo', theme: fromLogo }, ...PRESETS] : PRESETS
  return (
    <View style={{ gap: 18 }}>
      <View style={s.swatches}>
        {choices.map(({ name, theme }) => {
          const chosen = theme.primary === value.primary && theme.accent === value.accent
          return (
            <Pressable key={name} accessibilityRole="radio" accessibilityState={{ checked: chosen }} onPress={() => onChange(theme)}
              style={[s.swatch, chosen && s.chosen]}>
              <View style={[s.chip, { backgroundColor: theme.primary }]} />
              <View style={[s.chip, { backgroundColor: theme.accent, marginLeft: -16 }]} />
              <Text style={[s.swatchText, chosen && { fontWeight: '700' }]}>{name}</Text>
            </Pressable>
          )
        })}
      </View>
      <P>Or choose your own colours:</P>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <ColourPicker label="Main colour" value={value.primary} onChange={(primary) => onChange({ ...value, primary })} />
        <ColourPicker label="Second colour" value={value.accent} onChange={(accent) => onChange({ ...value, accent })} />
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  logo: { gap: 14, padding: 20, borderWidth: 2, borderStyle: 'dashed', borderColor: '#7d8c85', borderRadius: 14, backgroundColor: '#fff' },
  picture: { width: 130, height: 130, alignSelf: 'center' },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatch: { flexGrow: 1, flexBasis: '46%', flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 50, paddingHorizontal: 11, borderWidth: 2, borderColor: '#d5ddd9', borderRadius: 10, backgroundColor: '#fff' },
  chosen: { borderColor: '#17211d' },
  chip: { width: 22, height: 22, borderRadius: 11, borderWidth: 1, borderColor: '#0003' },
  swatchText: { flex: 1, fontSize: 14, color: '#17211d' },
})
