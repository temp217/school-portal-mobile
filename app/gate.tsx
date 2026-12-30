import { CameraView, useCameraPermissions } from 'expo-camera'
import { useEffect, useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { server } from '../src/api'
import type { Scan, ScanDirection } from '../src/api/models'
import { useAction, useLoad } from '../src/data'
import { timeText, today } from '../src/dates'
import { Card, Choice, DateField, Line, Note, Page, Show } from '../src/kit'
import { useWho } from '../src/session'
import { Button, Field, H1, H2, P, Soft } from '../src/ui'

export default function Gate() {
  const who = useWho()
  const [date, setDate] = useState(today())
  const scans = useLoad<Scan[]>(`/gate/scans?date=${date}`)
  return (
    <Page title="Gate" roles={['Proprietor', 'Head', 'Office', 'Teacher', 'Gate']}>
      {who.gate ? <Scanner onScan={() => void scans.reload()} /> : null}
      <DateField label="Day" value={date} last={today()} onChange={setDate} />
      <Show from={scans}>{(list) => (
        <>
          {list.length === 0 ? <P>No scans on this day.</P> : <Soft>{list.filter((s) => s.direction === 'In').length} in, {list.filter((s) => s.direction === 'Out').length} out</Soft>}
          {list.map((scan) => <Line key={scan.scanId} title={scan.studentName} detail={scan.className} side={`${scan.direction} ${timeText(scan.scannedAt)}`} />)}
        </>
      )}</Show>
    </Page>
  )
}

function Scanner({ onScan }: { onScan: () => void }) {
  const [direction, setDirection] = useState<ScanDirection>('In')
  const [camera, setCamera] = useState(false)
  const [code, setCode] = useState('')
  const [last, setLast] = useState<Scan | null>(null)
  const [permission, ask] = useCameraPermissions()
  const act = useAction()
  // The camera reads the same card many times a second. Wait before sending the same one again.
  const seen = useRef({ code: '', at: 0 })

  const send = async (cardCode: string) => {
    setLast(null)
    const saved = await act.run(async () => setLast(await server.post<Scan>('/gate/scans', { cardCode, direction })))
    if (saved) onScan()
    return saved
  }
  const read = (cardCode: string) => {
    const again = seen.current.code === cardCode && Date.now() - seen.current.at < 5000
    if (again || act.busy || !cardCode) return
    seen.current = { code: cardCode, at: Date.now() }
    void send(cardCode.slice(0, 64))
  }
  // In a browser the camera keeps the first function it was given. This way it still finds the newest
  // one, so a scan is never saved with the direction that was chosen before.
  const newest = useRef(read)
  useEffect(() => { newest.current = read })
  const typed = async () => {
    if (!code.trim()) return act.fail('Type the code on the card.')
    if (await send(code.trim().toUpperCase())) setCode('')
  }
  const open = async () => {
    const allowed = permission?.granted || (await ask()).granted
    if (allowed) setCamera(true)
    else act.fail('The camera is not allowed. Turn it on in the settings, or type the code.')
  }
  const turn = (next: ScanDirection) => { setDirection(next); seen.current = { code: '', at: 0 } }

  return (
    <Card>
      <Choice label="Pupils are" value={direction} from={[{ value: 'In', label: 'Coming in' }, { value: 'Out', label: 'Going out' }]} onChange={turn} />
      {camera ? (
        <>
          <CameraView style={s.camera} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={({ data }) => newest.current(data)} />
          <Button quiet label="Close camera" onPress={() => setCamera(false)} />
        </>
      ) : <Button label="Scan with the camera" onPress={() => void open()} />}
      <Note of={act} />
      {last ? (
        <View accessibilityLiveRegion="assertive" style={[s.result, last.direction === 'Out' && { backgroundColor: '#1e3a6e' }]}>
          <H1 style={{ color: '#fff' }}>{last.studentName}</H1>
          <H2 style={{ color: '#fff' }}>{last.direction === 'In' ? 'Came in' : 'Went out'} at {timeText(last.scannedAt)}</H2>
          <P style={{ color: '#fff' }}>{last.className ?? 'No class this term'}{last.isRepeat ? '. Already scanned, so nothing new was saved.' : ''}</P>
        </View>
      ) : null}
      <Field label="Or type the card code" value={code} onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} maxLength={64} returnKeyType="go" onSubmitEditing={() => void typed()} />
      <Button quiet label={act.busy ? 'Saving…' : 'Save typed code'} disabled={act.busy} onPress={() => void typed()} />
    </Card>
  )
}

const s = StyleSheet.create({
  camera: { width: '100%', aspectRatio: 1, borderRadius: 12, overflow: 'hidden' },
  result: { padding: 18, gap: 4, borderRadius: 14, backgroundColor: '#14532d' },
})
