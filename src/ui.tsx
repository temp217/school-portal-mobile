import { StatusBar } from 'expo-status-bar'
import type { ReactNode } from 'react'
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type TextProps } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { SchoolBranding } from './api/types'
import { useColours } from './theme/Branded'

const INK = '#17211d'
const SOFT = '#51605a'

/** A page with a coloured top bar that scrolls and stays clear of the notch and keyboard. */
export function Screen({ bar, children }: { bar: ReactNode; children: ReactNode }) {
  const c = useColours()
  const safe = useSafeAreaInsets()
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style={c.onBrand === '#ffffff' ? 'light' : 'dark'} />
      <View style={[s.bar, { backgroundColor: c.brand, borderBottomColor: c.accent, paddingTop: safe.top + 12 }]}>{bar}</View>
      <ScrollView contentContainerStyle={[s.body, { paddingBottom: safe.bottom + 40 }]} keyboardShouldPersistTaps="handled">{children}</ScrollView>
    </KeyboardAvoidingView>
  )
}

export function BarTitle({ children, centre }: { children: ReactNode; centre?: boolean }) {
  return <Text numberOfLines={2} style={[s.barTitle, centre && { textAlign: 'center', fontSize: 16 }, { color: useColours().onBrand }]}>{children}</Text>
}
export function BarLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={s.barLink}>
      <Text style={{ color: useColours().onBrand, textDecorationLine: 'underline', fontSize: 15 }}>{label}</Text>
    </Pressable>
  )
}

/** A button with an edge around it, so that people see it on a phone. */
export function BarButton({ label, sign, onPress }: { label: string; sign?: string; onPress: () => void }) {
  const colour = useColours().onBrand
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6}
      style={({ pressed }) => [s.barButton, { borderColor: colour, opacity: pressed ? 0.6 : 1 }]}>
      <Text style={{ color: colour, fontSize: 16, fontWeight: '700' }}>{sign ? `${sign} ${label}` : label}</Text>
    </Pressable>
  )
}

export const H1 = (p: TextProps) => <Text accessibilityRole="header" {...p} style={[s.h1, p.style]} />
export const H2 = (p: TextProps) => <Text accessibilityRole="header" {...p} style={[s.h2, p.style]} />
export const P = (p: TextProps) => <Text {...p} style={[s.p, p.style]} />
export const Soft = (p: TextProps) => <Text {...p} style={[s.soft, p.style]} />
export const ErrorText = ({ children }: { children: string }) =>
  children ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={s.error}>{children}</Text> : null

export function Button({ label, onPress, quiet, disabled }: { label: string; onPress: () => void; quiet?: boolean; disabled?: boolean }) {
  const c = useColours()
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.button, { backgroundColor: quiet ? '#fff' : c.brand, borderColor: quiet ? c.brandText : c.brand, opacity: disabled ? 0.6 : pressed ? 0.85 : 1 }]}>
      <Text style={[s.buttonText, { color: quiet ? c.brandText : c.onBrand }]}>{label}</Text>
    </Pressable>
  )
}

export function Field({ label, ...input }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor="#8a9892" {...input} style={[s.input, input.style]} />
    </View>
  )
}

export function Crest({ name, logoUrl, size = 48 }: Pick<SchoolBranding, 'name' | 'logoUrl'> & { size?: number }) {
  const c = useColours()
  const box = { width: size, height: size, borderRadius: size / 5 }
  if (logoUrl) return <Image source={{ uri: logoUrl }} style={[box, { backgroundColor: '#fff' }]} resizeMode="contain" alt={`${name || 'School'} logo`} />
  const letters = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('')
  return (
    <View style={[box, s.centre, { backgroundColor: c.accent }]}>
      <Text style={{ color: c.onAccent, fontWeight: '700', fontSize: size / 2.6 }}>{letters || '?'}</Text>
    </View>
  )
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingBottom: 12, borderBottomWidth: 5 },
  barTitle: { flex: 1, fontSize: 18, fontWeight: '700' },
  barLink: { minHeight: 44, justifyContent: 'center' },
  barButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderWidth: 1, borderRadius: 10 },
  body: { padding: 20, gap: 18, width: '100%', maxWidth: 620, alignSelf: 'center' },
  h1: { fontSize: 28, lineHeight: 34, fontWeight: '700', color: INK },
  h2: { fontSize: 20, lineHeight: 26, fontWeight: '700', color: INK },
  p: { fontSize: 16, lineHeight: 23, color: INK },
  soft: { fontSize: 15, lineHeight: 21, color: SOFT },
  error: { fontSize: 15, lineHeight: 21, color: '#a92a18', fontWeight: '700' },
  label: { fontSize: 16, fontWeight: '700', color: INK },
  input: { minHeight: 50, borderWidth: 1, borderColor: '#7d8c85', borderRadius: 10, paddingHorizontal: 14, fontSize: 17, color: INK, backgroundColor: '#fff' },
  button: { minHeight: 50, borderRadius: 10, borderWidth: 1, paddingHorizontal: 20, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  centre: { alignItems: 'center', justifyContent: 'center' },
})
