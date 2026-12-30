import { useState } from 'react'
import { server } from '../../../src/api'
import type { AttendanceStatus, Register } from '../../../src/api/models'
import { useAction, useLoad } from '../../../src/data'
import { momentText, timeText, today } from '../../../src/dates'
import { Card, Choice, Confirm, DateField, Line, Note, options, Page, Show } from '../../../src/kit'
import { useClass } from '../../../src/school-class'
import { Button, Field, P, Soft } from '../../../src/ui'

type Mark = { status: AttendanceStatus | null; reason: string }

export default function RegisterPage() {
  const { classId, leads, name } = useClass()
  const [date, setDate] = useState(today())
  const register = useLoad<Register>(`/classes/${classId}/register?date=${date}`)
  // Only what was changed here. The rest comes from the backend.
  const [changes, setChanges] = useState<Record<string, Mark>>({})
  const act = useAction()

  return (
    <Page title={`Register: ${name}`} roles={['Proprietor', 'Head', 'Office', 'Teacher']}>
      <DateField label="Day" value={date} last={today()} onChange={(day) => { setDate(day); setChanges({}) }} />
      <Show from={register}>{(day) => {
        const markOf = (id: string): Mark => {
          const saved = day.pupils.find((p) => p.studentId === id)
          return changes[id] ?? { status: saved?.status ?? null, reason: saved?.reason ?? '' }
        }
        const set = (id: string, part: Partial<Mark>) => setChanges({ ...changes, [id]: { ...markOf(id), ...part } })
        const marks = day.pupils.map((p) => ({ studentId: p.studentId, ...markOf(p.studentId) }))
        const count = (status: AttendanceStatus | null) => marks.filter((m) => m.status === status).length
        const dirty = Object.keys(changes).length > 0
        const save = async () => {
          const ready = marks.filter((m) => m.status).map((m) => ({ ...m, reason: m.reason.trim() || null }))
          await server.put(`/classes/${classId}/register`, { date, marks: ready })
        }
        const refresh = async () => { await register.reload(); setChanges({}) }

        if (!day.pupils.length) return <P>No pupils in this class this term.</P>
        return (
          <>
            <Soft>{count('Present')} present, {count('Late')} late, {count('Absent')} absent, {count(null)} not marked</Soft>
            {day.confirmedAt ? <P>Confirmed: {momentText(day.confirmedAt)}</P> : <P>Not confirmed yet. Parents are told only after it is confirmed.</P>}
            {leads && count(null) > 0 ? (
              <Button quiet label="Mark everyone else present" onPress={() => setChanges({ ...changes, ...Object.fromEntries(marks.filter((m) => !m.status).map((m) => [m.studentId, { status: 'Present' as const, reason: m.reason }])) })} />
            ) : null}
            {day.pupils.map((pupil) => {
              const mark = markOf(pupil.studentId)
              const gate = pupil.firstScanIn ? `Came through the gate at ${timeText(pupil.firstScanIn)}` : 'Not seen at the gate'
              return leads ? (
                <Card key={pupil.studentId}>
                  <Choice label={pupil.studentName} value={mark.status} from={options<AttendanceStatus>('Present', 'Late', 'Absent')} onChange={(status) => set(pupil.studentId, { status })} />
                  <Soft>{gate}</Soft>
                  {mark.status && mark.status !== 'Present' ? <Field label="Reason (optional)" value={mark.reason} onChangeText={(reason) => set(pupil.studentId, { reason })} maxLength={200} /> : null}
                </Card>
              ) : <Line key={pupil.studentId} title={pupil.studentName} detail={mark.reason || gate} side={mark.status ?? 'Not marked'} />
            })}
            <Note of={act} />
            {leads ? (
              <>
                <Button label={act.busy ? 'Saving…' : 'Save register'} disabled={act.busy || !dirty || count(null) === marks.length}
                  onPress={() => void act.run(async () => { await save(); await refresh() }, day.confirmedAt ? 'Saved. Parents of a child you changed to absent were told.' : 'Saved. Confirm it when it is right.')} />
                {day.confirmedAt ? null : (
                  <Confirm label="Confirm register" yes="Yes, confirm it" disabled={act.busy || count(null) > 0}
                    question={count('Absent') ? `The parents of ${count('Absent')} absent ${count('Absent') === 1 ? 'child' : 'children'} will be told.` : 'Nobody is absent. No alerts go out.'}
                    onYes={() => void act.run(async () => {
                      if (dirty) await save()
                      await server.post(`/classes/${classId}/register/confirm`, { date })
                      await refresh()
                    }, 'The register is confirmed.')} />
                )}
                {!day.confirmedAt && count(null) > 0 ? <Soft>Mark every pupil before you confirm.</Soft> : null}
              </>
            ) : null}
          </>
        )
      }}</Show>
    </Page>
  )
}
