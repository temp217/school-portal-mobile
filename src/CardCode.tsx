import qrcode from 'qrcode-generator'
import { useMemo } from 'react'
import { View } from 'react-native'

/** The code on a pupil's ID card, for the camera at the gate. Drawn with plain boxes. */
export function CardCode({ code }: { code: string }) {
  const rows = useMemo(() => {
    const qr = qrcode(0, 'M')
    qr.addData(code)
    qr.make()
    const size = Array.from({ length: qr.getModuleCount() }, (_, i) => i)
    return size.map((row) => size.map((column) => qr.isDark(row, column)))
  }, [code])
  return (
    // A camera needs the empty white edge.
    <View accessibilityLabel="QR code for the ID card" accessible role="img" style={{ alignSelf: 'center', padding: 24, backgroundColor: '#fff' }}>
      {rows.map((row, i) => <View key={i} style={{ flexDirection: 'row' }}>{row.map((dark, j) => <View key={j} style={{ width: 7, height: 7, backgroundColor: dark ? '#000' : '#fff' }} />)}</View>)}
    </View>
  )
}
