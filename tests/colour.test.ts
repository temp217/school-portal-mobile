import { coloursFromPixels, contrast, isHex, PRESETS, themeVariables } from '../src/theme/colour'

test.each([...PRESETS.map((p) => p.theme), { primary: '#fffbe0', accent: '#ffffff' }, { primary: '#808080', accent: '#777777' }])(
  'words can be read on every colour of $primary and $accent', (theme) => {
    const v = themeVariables(theme)
    expect(contrast(v['--brand']!, v['--on-brand']!)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(v['--accent']!, v['--on-accent']!)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(v['--brand-tint']!, v['--brand-text']!)).toBeGreaterThanOrEqual(4.5)
  })

test('the colours of a logo are found, without its white and see-through parts', () => {
  const green = [20, 130, 40, 255], red = [200, 30, 30, 255], white = [255, 255, 255, 255], clear = [0, 0, 255, 0]
  expect(coloursFromPixels([...green, ...green, ...red, ...white, ...white, ...white, ...clear])).toEqual({ primary: '#148228', accent: '#c81e1e' })
  expect(coloursFromPixels([...white, ...clear])).toBeNull()
})

test('only full colour codes are accepted', () => {
  expect(['#14532d', '#ABCDEF', '#fff', '14532d', '#14532g'].map(isHex)).toEqual([true, true, false, false, false])
})
