import { createContext, useContext, type ReactNode } from 'react'
import { Image, StyleSheet, View } from 'react-native'
import type { SchoolTheme } from '../api/types'
import { themeVariables } from './colour'

function toPalette(theme: SchoolTheme) {
  const v = themeVariables(theme)
  return {
    brand: v['--brand']!, onBrand: v['--on-brand']!, tint: v['--brand-tint']!, line: v['--brand-line']!,
    brandText: v['--brand-text']!, accent: v['--accent']!, onAccent: v['--on-accent']!,
  }
}

// The portal's own colours, for pages where no school is chosen yet.
export const PORTAL: SchoolTheme = { primary: '#123a30', accent: '#f6bd33' }
const Context = createContext(toPalette(PORTAL))
export const useColours = () => useContext(Context)

/** Everything inside uses this school's colours, with its logo faint in the background, or a photo that fills it. */
export function Branded({ school, photo, children }: { photo?: string; school?: { logoUrl: string | null; theme: SchoolTheme | null }; children: ReactNode }) {
  const colours = toPalette(school?.theme ?? PORTAL)
  return (
    <Context value={colours}>
      <View style={[styles.fill, { backgroundColor: school ? colours.tint : '#ffffff' }]}>
        {photo ? <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="cover" accessible={false} alt="" />
          : school?.logoUrl ? <Image source={{ uri: school.logoUrl }} style={styles.watermark} resizeMode="contain" accessible={false} alt="" /> : null}
        {children}
      </View>
    </Context>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden' },
  watermark: { position: 'absolute', right: -50, bottom: -40, width: 330, height: 330, opacity: 0.09 },
})
