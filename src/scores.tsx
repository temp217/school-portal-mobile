import type { ReactNode } from 'react'
import { StyleSheet, TextInput, View } from 'react-native'
import type { Student, TermResult } from './api/models'
import { Card } from './kit'
import { H2, P, Soft } from './ui'

export interface Entry { score: string; comment: string }
export const fullName = (s: Pick<Student, 'firstName' | 'lastName'>) => `${s.firstName} ${s.lastName}`
export const toNumber = (text: string) => (text.trim() ? Number(text.trim().replace(',', '.')) : null)

/** The first score that cannot be saved, in words. Empty boxes are left out and are not a mistake. */
export function scoreProblem(entries: Record<string, Entry>, pupils: Student[], max: number) {
  const wrong = pupils.find((pupil) => {
    const score = toNumber(entries[pupil.id]?.score ?? '')
    return score !== null && !(score >= 0 && score <= max)
  })
  return wrong ? `The score of ${fullName(wrong)} must be a number from 0 to ${max}.` : ''
}

/** One box for each pupil. */
export function ScoreList({ pupils, entries, onChange, comments }: {
  pupils: Student[]; entries: Record<string, Entry>; onChange: (entries: Record<string, Entry>) => void; comments?: boolean
}) {
  return (
    <View style={{ gap: 10 }}>
      {pupils.map((pupil) => {
        const entry = entries[pupil.id] ?? { score: '', comment: '' }
        const set = (part: Partial<Entry>) => onChange({ ...entries, [pupil.id]: { ...entry, ...part } })
        return (
          <View key={pupil.id} style={s.row}>
            <View style={s.top}>
              <P style={{ flex: 1, fontWeight: '700' }}>{fullName(pupil)}</P>
              <TextInput accessibilityLabel={`Score for ${fullName(pupil)}`} value={entry.score} onChangeText={(score) => set({ score })} inputMode="decimal" maxLength={7} style={[s.input, { width: 90, textAlign: 'right' }]} />
            </View>
            {comments ? <TextInput accessibilityLabel={`Comment for ${fullName(pupil)}`} placeholder="Comment (optional)" placeholderTextColor="#8a9892" value={entry.comment} onChangeText={(comment) => set({ comment })} maxLength={500} style={s.input} /> : null}
          </View>
        )
      })}
    </View>
  )
}

/** One child's result for one term. */
export function ResultCard({ result, title, children }: { result: TermResult; title: string; children?: ReactNode }) {
  return (
    <Card>
      <H2>{title}</H2>
      <Soft>Average {result.average}{result.state === 'Draft' ? ' · Draft' : ''}</Soft>
      <View>
        <View style={s.line}><Soft style={s.subject}>Subject</Soft><Soft style={s.number}>Tests</Soft><Soft style={s.number}>Exam</Soft><Soft style={s.number}>Total</Soft><Soft style={s.grade}>Grade</Soft></View>
        {result.lines.map((line) => (
          <View key={line.subject} style={s.line}>
            <P style={s.subject}>{line.subject}</P><P style={s.number}>{line.testTotal}</P><P style={s.number}>{line.examScore ?? '–'}</P>
            <P style={s.number}>{line.total ?? '–'}</P><P style={[s.grade, { fontWeight: '700' }]}>{line.grade || '–'}</P>
          </View>
        ))}
      </View>
      {result.teacherComment ? <P><P style={{ fontWeight: '700' }}>Class teacher: </P>{result.teacherComment}</P> : null}
      {result.headComment ? <P><P style={{ fontWeight: '700' }}>Head: </P>{result.headComment}</P> : null}
      {children}
    </Card>
  )
}

const s = StyleSheet.create({
  row: { gap: 8, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#d5ddd9', backgroundColor: '#ffffffee' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  input: { minHeight: 44, borderWidth: 1, borderColor: '#7d8c85', borderRadius: 10, paddingHorizontal: 12, fontSize: 16, color: '#17211d', backgroundColor: '#fff' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#d5ddd9' },
  subject: { flex: 1 },
  number: { width: 52, textAlign: 'right' },
  grade: { width: 48, textAlign: 'center' },
})
