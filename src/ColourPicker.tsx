import { useRef, useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, type GestureResponderEvent, type ViewProps } from 'react-native'
import { isHex, textOn, toHex } from './theme/colour'
import { Button, Field, H2, Soft } from './ui'

/** Hue is 0 to 360. Strength and brightness are 0 to 100. */
interface Hsv { hue: number; strength: number; brightness: number }

function fromHsv({ hue, strength, brightness }: Hsv) {
  const v = brightness / 100
  const part = (n: number) => {
    const k = (n + hue / 60) % 6
    return 255 * (v - (v * strength / 100) * Math.max(0, Math.min(k, 4 - k, 1)))
  }
  return toHex([part(5), part(3), part(1)])
}

function toHsv(hex: string): Hsv {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number]
  const max = Math.max(r, g, b)
  const spread = max - Math.min(r, g, b)
  const raw = !spread ? 0 : max === r ? (g - b) / spread : max === g ? 2 + (b - r) / spread : 4 + (r - g) / spread
  return { hue: (raw * 60 + 360) % 360, strength: max ? (spread / max) * 100 : 0, brightness: (max / 255) * 100 }
}

/** Shows a colour. Pressing it opens a pop-up with sliders, so nobody needs to know a colour code. */
export function ColourPicker({ label, value, onChange }: { label: string; value: string; onChange: (hex: string) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}, ${value}. Change`} onPress={() => setOpen(true)} style={s.box}>
        <View style={[s.swatch, { backgroundColor: value }]} />
        <Text style={s.code}>{value}</Text>
      </Pressable>
      {open ? <Popup label={label} start={value} onClose={() => setOpen(false)} onDone={(hex) => { onChange(hex); setOpen(false) }} /> : null}
    </View>
  )
}

function Popup({ label, start, onClose, onDone }: { label: string; start: string; onClose: () => void; onDone: (hex: string) => void }) {
  // Kept apart from the code, because grey and black have no hue and the slider would jump to red.
  const [hsv, setHsv] = useState(() => toHsv(start))
  const [hex, setHex] = useState(start)
  // While someone types, keep their unfinished text. Otherwise show the real colour.
  const [draft, setDraft] = useState<string | null>(null)

  const slide = (part: Partial<Hsv>) => {
    const next = { ...hsv, ...part }
    setHsv(next)
    setHex(fromHsv(next))
    setDraft(null)
  }
  const type = (text: string) => {
    setDraft(text)
    const typed = (text.startsWith('#') ? text : `#${text}`).toLowerCase()
    if (!isHex(typed)) return
    setHsv(toHsv(typed))
    setHex(typed)
  }

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.page}>
        <Pressable accessible={false} tabIndex={-1} style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={s.card}>
          <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
            <H2>{label}</H2>
            <View style={[s.preview, { backgroundColor: hex }]}><Text style={{ color: textOn(hex), fontSize: 17, fontWeight: '700' }}>Sample text</Text></View>
            <Slider label="Colour" value={hsv.hue} max={359} colourAt={(hue) => fromHsv({ hue, strength: 100, brightness: 100 })} onChange={(hue) => slide({ hue })} />
            <Slider label="Strength" value={hsv.strength} max={100} colourAt={(strength) => fromHsv({ ...hsv, strength })} onChange={(strength) => slide({ strength })} />
            <Slider label="Brightness" value={hsv.brightness} max={100} colourAt={(brightness) => fromHsv({ ...hsv, brightness })} onChange={(brightness) => slide({ brightness })} />
            <Field label="Colour code" value={draft ?? hex} maxLength={7} autoCapitalize="none" autoCorrect={false} onChangeText={type} onBlur={() => setDraft(null)} />
            <Soft>Slide to choose. You only need the code if you already know it.</Soft>
            <Button label="Use this colour" onPress={() => onDone(hex)} />
            <Button quiet label="Cancel" onPress={onClose} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}

const THUMB = 30
const STRIPS = 48

function Slider({ label, value, max, colourAt, onChange }: {
  label: string; value: number; max: number; colourAt: (value: number) => string; onChange: (value: number) => void
}) {
  const [width, setWidth] = useState(0)
  const left = useRef(0)
  const travel = Math.max(1, width - THUMB)
  const set = (next: number) => onChange(Math.round(Math.max(0, Math.min(max, next))))
  const moveTo = (pageX: number) => set(((pageX - left.current - THUMB / 2) / travel) * max)
  const step = max / 50

  // Only browsers send these. On phones, screen readers use the accessibility actions.
  const keys = {
    onKeyDown: (event: { key: string; preventDefault: () => void }) => {
      const by = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step }[event.key]
      if (!by) return
      event.preventDefault()
      set(value + by)
    },
  } as unknown as ViewProps

  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <View
        {...keys}
        accessible tabIndex={0} role="slider" accessibilityLabel={label}
        aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.round(value)}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) => set(value + (event.nativeEvent.actionName === 'increment' ? step : -step))}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        // Keep the slide when the finger drifts up or down, so the page does not scroll instead.
        onResponderTerminationRequest={() => false}
        onResponderGrant={({ nativeEvent }: GestureResponderEvent) => {
          left.current = nativeEvent.pageX - nativeEvent.locationX
          moveTo(nativeEvent.pageX)
        }}
        onResponderMove={(event) => moveTo(event.nativeEvent.pageX)}
        style={s.slider}
      >
        <View style={s.track}>
          {Array.from({ length: STRIPS }, (_, i) => <View key={i} style={{ flex: 1, backgroundColor: colourAt((i / (STRIPS - 1)) * max) }} />)}
        </View>
        <View style={[s.thumb, { left: (Math.min(value, max) / max) * travel, backgroundColor: colourAt(value) }]} />
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  label: { fontSize: 16, fontWeight: '700', color: '#17211d' },
  box: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingHorizontal: 10, borderWidth: 1, borderColor: '#7d8c85', borderRadius: 10, backgroundColor: '#fff' },
  swatch: { width: 32, height: 32, borderRadius: 8, borderWidth: 1, borderColor: '#0003' },
  code: { fontSize: 17, color: '#17211d' },
  page: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16, backgroundColor: '#0008' },
  card: { width: '100%', maxWidth: 420, maxHeight: '100%', borderRadius: 16, overflow: 'hidden', backgroundColor: '#fff' },
  content: { padding: 20, gap: 14 },
  preview: { height: 64, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#0003' },
  // The children ignore touches, so a touch is always measured from the slider itself.
  slider: { height: 44, justifyContent: 'center', userSelect: 'none', cursor: 'pointer' },
  track: { height: 20, borderRadius: 10, overflow: 'hidden', flexDirection: 'row', pointerEvents: 'none' },
  thumb: { position: 'absolute', top: 7, width: THUMB, height: THUMB, borderRadius: THUMB / 2, borderWidth: 3, borderColor: '#fff', boxShadow: '0 1px 4px #0009', pointerEvents: 'none' },
})
