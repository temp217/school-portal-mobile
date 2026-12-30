import type { SchoolTheme } from '../api/types'

type Rgb = [number, number, number]

export const isHex = (value: string) => /^#[0-9a-f]{6}$/i.test(value)

const toRgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb
export const toHex = (rgb: number[]) => '#' + rgb.map((n) => Math.round(n).toString(16).padStart(2, '0')).join('')

/** amount 0 gives a, 1 gives b. */
export function mix(a: string, b: string, amount: number) {
  const end = toRgb(b)
  return toHex(toRgb(a).map((n, i) => n + (end[i]! - n) * amount))
}

function brightness(hex: string) {
  const [r, g, b] = toRgb(hex).map((n) => {
    const c = n / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as Rgb
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast, from 1 (same colour) to 21. Body text needs 4.5. */
export function contrast(a: string, b: string) {
  const [dark, light] = [brightness(a), brightness(b)].sort((x, y) => x - y) as [number, number]
  return (light + 0.05) / (dark + 0.05)
}

// Pure black, not a softer ink: with it, one of the two always reaches 4.5 on any background.
const INK = '#000000'
export const textOn = (background: string) =>
  contrast(background, '#ffffff') >= contrast(background, INK) ? '#ffffff' : INK

/** The same colour, darkened only as far as needed to be read on a light background. */
export function readableOn(colour: string, background: string) {
  let result = colour
  for (let step = 1; contrast(result, background) < 4.5 && step <= 20; step++) result = mix(colour, '#000000', step / 20)
  return result
}

/**
 * Every colour a school's pages use, worked out from its two colours.
 * The school can pick any colour, even pale yellow, and text stays readable.
 */
export function themeVariables({ primary, accent }: SchoolTheme) {
  const tint = mix(primary, '#ffffff', 0.92)
  return {
    '--brand': primary,
    '--on-brand': textOn(primary),
    '--brand-tint': tint,
    '--brand-line': mix(primary, '#ffffff', 0.75),
    '--brand-text': readableOn(primary, tint),
    '--accent': accent,
    '--on-accent': textOn(accent),
  } as Record<string, string>
}

export const PRESETS: { name: string; theme: SchoolTheme }[] = [
  { name: 'Green and gold', theme: { primary: '#14532d', accent: '#f6bd33' } },
  { name: 'Navy and sky', theme: { primary: '#1e3a6e', accent: '#7cc4ee' } },
  { name: 'Wine and cream', theme: { primary: '#7a1f3d', accent: '#f0d9a8' } },
  { name: 'Purple and lilac', theme: { primary: '#4c2a85', accent: '#c9b2f0' } },
  { name: 'Red and white', theme: { primary: '#b3261e', accent: '#fbe3e0' } },
  { name: 'Sky and navy', theme: { primary: '#5cb6e8', accent: '#1e3a6e' } },
  { name: 'Orange and black', theme: { primary: '#d9610f', accent: '#25211e' } },
  { name: 'Brown and yellow', theme: { primary: '#5b3a22', accent: '#ffd84d' } },
]

/** Finds a logo's two main colours. Skips white, black, grey and see-through parts. */
export function coloursFromPixels(pixels: ArrayLike<number>): SchoolTheme | null {
  const groups = new Map<number, { score: number; sum: Rgb; hue: number }>()
  for (let i = 0; i < pixels.length; i += 4) {
    const [r, g, b, alpha] = [pixels[i]!, pixels[i + 1]!, pixels[i + 2]!, pixels[i + 3]!]
    const max = Math.max(r, g, b)
    const spread = max - Math.min(r, g, b)
    if (alpha < 128 || max < 40 || spread < 40) continue
    const raw = max === r ? (g - b) / spread : max === g ? 2 + (b - r) / spread : 4 + (r - g) / spread
    const key = Math.floor((((raw * 60) + 360) % 360) / 30)
    const group = groups.get(key) ?? { score: 0, sum: [0, 0, 0], hue: key }
    group.score++
    group.sum = [group.sum[0] + r, group.sum[1] + g, group.sum[2] + b]
    groups.set(key, group)
  }
  const [first, ...rest] = [...groups.values()].sort((a, b) => b.score - a.score)
  if (!first) return null
  const average = (g: { score: number; sum: Rgb }) => toHex(g.sum.map((n) => n / g.score))
  const apart = (a: number, b: number) => Math.min(Math.abs(a - b), 12 - Math.abs(a - b))
  const second = rest.find((g) => apart(g.hue, first.hue) > 1 && g.score > first.score * 0.05)
  const primary = average(first)
  return { primary, accent: second ? average(second) : mix(primary, '#ffffff', 0.7) }
}
