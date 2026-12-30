import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { server } from '../src/api'
import type { Grading } from '../src/api/models'
import { useAction } from '../src/data'
import { useGrading } from '../src/grading'
import { Card, Confirm, Line, Note, Page, Show } from '../src/kit'
import { toNumber } from '../src/scores'
import { useWho } from '../src/session'
import { Button, Field, H2, P, Soft } from '../src/ui'

export default function Grades() {
  const grading = useGrading()
  const who = useWho()
  const [saved, setSaved] = useState(0)
  return (
    <Page title="Grades" roles={['Proprietor', 'Head']}>
      <Show from={grading}>{(now) => (who.head
        ? <GradesForm key={saved} now={now} onSaved={async () => { await grading.reload(); setSaved((n) => n + 1) }} done={saved > 0} />
        : (
          <>
            <Line title="Tests" side={`${now.testPart}`} /><Line title="Exam" side={`${now.examPart}`} />
            {now.grades.map((row) => <Line key={row.grade} title={row.grade} side={`from ${row.from}`} />)}
            <Soft>Only the head changes these.</Soft>
          </>
        ))}</Show>
    </Page>
  )
}

function GradesForm({ now, onSaved, done }: { now: Grading; onSaved: () => Promise<void>; done: boolean }) {
  const [testPart, setTestPart] = useState(String(now.testPart))
  const [rows, setRows] = useState(() => now.grades.map((row, id) => ({ id, grade: row.grade, from: String(row.from) })))
  const act = useAction()
  const tests = toNumber(testPart)
  const set = (id: number, part: { grade?: string; from?: string }) => setRows(rows.map((row) => (row.id === id ? { ...row, ...part } : row)))
  const isWhole = (n: number | null, min: number, max: number) => n !== null && Number.isInteger(n) && n >= min && n <= max

  const problem = () => {
    if (!isWhole(tests, 10, 90)) return 'The tests must count for a whole number from 10 to 90.'
    if (rows.some((row) => !row.grade.trim())) return 'Every line needs a grade, such as A.'
    if (rows.some((row) => !isWhole(toNumber(row.from), 0, 100))) return 'Every grade must start from a whole number from 0 to 100.'
    if (!rows.some((row) => toNumber(row.from) === 0)) return 'The lowest grade must start from 0, or a low total would have no grade.'
    return ''
  }
  const ready = () => {
    const wrong = problem()
    act.fail(wrong)
    return !wrong
  }
  const save = () => act.run(async () => {
    await server.put('/school/grading', { testPart: tests, grades: rows.map((row) => ({ grade: row.grade.trim(), from: toNumber(row.from) })) })
    await onSaved()
  })

  return (
    <>
      <Card>
        <H2>Tests and exam</H2>
        {now.canChangeSplit ? (
          <>
            <Field label="The tests count for" value={testPart} onChangeText={setTestPart} inputMode="numeric" maxLength={2} />
            <P>The exam counts for {isWhole(tests, 10, 90) ? 100 - tests! : '…'}. Together they make 100.</P>
          </>
        ) : (
          <>
            <P>The tests count for {now.testPart} and the exam for {now.examPart}.</P>
            <Soft>This term already has exam scores, so this cannot change now. Change it next term, before the first exam scores.</Soft>
          </>
        )}
      </Card>
      <Card>
        <H2>Grades</H2>
        <Soft>Next to each grade is the lowest total that gets it. The last one starts from 0.</Soft>
        {rows.map((row, i) => (
          <View key={row.id} style={s.row}>
            <View style={s.cell}><Field label="Grade" accessibilityLabel={`Grade ${i + 1}`} value={row.grade} onChangeText={(grade) => set(row.id, { grade })} maxLength={5} autoCorrect={false} autoCapitalize="characters" /></View>
            <View style={s.cell}><Field label="From" accessibilityLabel={`Grade ${i + 1} starts from`} value={row.from} onChangeText={(from) => set(row.id, { from })} inputMode="numeric" maxLength={3} /></View>
            {rows.length > 2 ? <Button quiet label="Remove" onPress={() => setRows(rows.filter((other) => other.id !== row.id))} /> : null}
          </View>
        ))}
        {rows.length < 15 ? <Button quiet label="Add a grade" onPress={() => setRows([...rows, { id: Math.max(...rows.map((row) => row.id)) + 1, grade: '', from: '' }])} /> : null}
      </Card>
      <Note of={done && !act.error ? { ...act, done: 'The grades were saved.' } : act} />
      <Confirm label={act.busy ? 'Saving…' : 'Save'} yes="Yes, save" disabled={act.busy} ready={ready} onYes={() => void save()}
        question="This is for the whole school. Results that are not approved are worked out again. Approved results do not change." />
    </>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  cell: { flex: 1 },
})
