import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Image, Platform } from 'react-native'
import { server } from '../../src/api'
import { cleanPhone } from '../../src/api/httpApi'
import type { AttendanceDay, ChildScore, InviteCode, Parent, Photo, Relationship, SchoolClass, Student, TemporaryPassword, TermResult } from '../../src/api/models'
import { CardCode } from '../../src/CardCode'
import { useAction, useLoad, type Loaded } from '../../src/data'
import { dayText, momentText } from '../../src/dates'
import { pickPhoto } from '../../src/files'
import { Card, Check, Choice, CodeToGive, Confirm, Line, Note, Opener, options, Page, PasswordToGive, PhoneField, Show, type Option } from '../../src/kit'
import { PupilForm } from '../../src/PupilForm'
import { fullName, ResultCard } from '../../src/scores'
import { useWho } from '../../src/session'
import { Button, Field, H2, P, Soft } from '../../src/ui'

type Tab = 'details' | 'attendance' | 'scores' | 'results' | 'photos' | 'parents'

/** One pupil, for their parents, their teachers and the office. Each sees only what the backend gives them. */
export default function StudentPage() {
  const { studentId } = useLocalSearchParams<{ studentId: string }>()
  const who = useWho()
  const [chosen, setTab] = useState<Tab>('details')
  const student = useLoad<Student>(`/students/${studentId}`)
  const classes = useLoad<SchoolClass[]>(who.teacher ? '/classes' : null).data ?? []
  const pupil = student.data
  const teaching = who.teacher ? (classes.find((c) => c.id === pupil?.classId)?.teachers.filter((t) => t.teacherId === who.userId) ?? []) : []
  const leads = teaching.some((t) => !t.subjectId)
  const isStaff = who.office || teaching.length > 0
  const scores = useLoad<ChildScore[]>(`/students/${studentId}/scores`)
  const results = useLoad<TermResult[]>(`/students/${studentId}/results`)
  // Parents see these buttons only when the class teacher has opened something for them.
  const isOpen = (loaded: Loaded<unknown[]>) => isStaff || !!loaded.data?.length || !!loaded.error
  // Parents see their child behind the page: the main photo, or else the newest.
  const photos = useLoad<Photo[]>(who.parent && !isStaff ? `/students/${studentId}/photos` : null).data
  const photo = useSteady(photos?.find((p) => p.isMain) ?? photos?.[0])
  const tabs: Option<Tab>[] = [
    { value: 'details', label: 'Details' }, { value: 'attendance', label: 'Attendance' },
    ...(isOpen(scores) ? [{ value: 'scores' as const, label: 'Test scores' }] : []),
    ...(isOpen(results) ? [{ value: 'results' as const, label: 'Results' }] : []),
    { value: 'photos', label: 'Photos' },
    ...(isStaff ? [{ value: 'parents' as const, label: 'Parents' }] : []),
  ]
  // The teacher may close a page while a parent is on it.
  const tab = tabs.some((t) => t.value === chosen) ? chosen : 'details'
  return (
    <Page title={pupil ? fullName(pupil) : 'Pupil'} photo={photo}>
      <Show from={student}>{(found) => (
        <>
          <Choice label="Show" value={tab} from={tabs} onChange={setTab} />
          {tab === 'details' ? <Details student={found} leads={leads} isStaff={isStaff} mayChange={who.desk || teaching.length > 0} reload={student.reload} /> : null}
          {tab === 'attendance' ? <Attendance id={studentId} /> : null}
          {tab === 'scores' ? <Scores scores={scores} /> : null}
          {tab === 'results' ? <Results results={results} /> : null}
          {tab === 'photos' ? <Photos id={studentId} leads={leads} /> : null}
          {tab === 'parents' ? <Parents id={studentId} leads={leads} /> : null}
        </>
      )}</Show>
    </Page>
  )
}

/** Each load gives a new link to the same photo. Keeping the first one stops the background from blinking. */
function useSteady(photo: Photo | undefined) {
  const [kept, setKept] = useState<Photo>()
  if (photo && photo.id !== kept?.id) setKept(photo)
  return photo && kept ? server.link(kept.link) : undefined
}

function Details({ student, leads, isStaff, mayChange, reload }: { student: Student; leads: boolean; isStaff: boolean; mayChange: boolean; reload: () => Promise<void> }) {
  const who = useWho()
  const act = useAction()
  const facts: [string, string | null][] = [
    ['Admission number', student.admissionNo],
    ['Class', student.status === 'Left' ? 'Left the school' : student.status === 'Finished' ? 'Finished school' : student.className ?? 'No class this term'],
    ['Date of birth', student.dateOfBirth ? dayText(student.dateOfBirth) : null],
    ['Gender', student.gender],
  ]
  const change = (work: () => Promise<unknown>, done: string) => act.run(async () => { await work(); await reload() }, done)
  return (
    <>
      <Card>{facts.map(([label, value]) => (value ? <P key={label}><Soft>{label}: </Soft>{value}</P> : null))}</Card>
      <Note of={act} />
      {leads ? <Opener label="Correct the details">{(close) => <PupilForm start={student} onSaved={() => { close(); void reload() }} />}</Opener> : null}
      {isStaff && student.status === 'Active' ? (
        <Opener label="ID card">{() => (
          <>
            {student.cardCode ? <><CardCode code={student.cardCode} /><P selectable style={{ textAlign: 'center' }}>{student.cardCode}</P></> : <P>This pupil has no card code.</P>}
            <Soft>Put this code on the ID card. Anybody who has it can sign the child in or out at the gate.</Soft>
            {mayChange ? <Confirm label="Make a new code" yes="Yes, make a new code" question="The old card stops working at once." disabled={act.busy} onYes={() => void change(() => server.post(`/students/${student.id}/card-code`), 'The old card no longer works. Print a new one.')} /> : null}
          </>
        )}</Opener>
      ) : null}
      {who.head && student.status === 'Active' ? (
        <Confirm label="This pupil has left" yes="Yes, they left" question={`${fullName(student)} will be marked as left and the card stops working. Nothing is deleted.`} disabled={act.busy}
          onYes={() => void change(() => server.post(`/students/${student.id}/leave`), 'Marked as left.')} />
      ) : null}
      {who.head && student.status !== 'Active' ? (
        <Confirm label="Take this pupil back" yes="Yes, take back" question={`${fullName(student)} will be a pupil again, with a new card code. Then put them in a class.`} disabled={act.busy}
          onYes={() => void change(() => server.post(`/students/${student.id}/return`), 'The pupil is back. Now put them in a class.')} />
      ) : null}
    </>
  )
}

function Attendance({ id }: { id: string }) {
  const days = useLoad<AttendanceDay[]>(`/students/${id}/attendance`)
  return (
    <Show from={days}>{(list) => {
      const count = (status: string) => list.filter((d) => d.status === status).length
      return (
        <>
          <Soft>The last 30 days: {count('Present')} present, {count('Late')} late, {count('Absent')} absent</Soft>
          {list.length === 0 ? <P>No confirmed registers yet.</P> : null}
          {list.map((day) => <Line key={day.date} title={dayText(day.date)} detail={day.reason} side={day.status} />)}
        </>
      )
    }}</Show>
  )
}

function Scores({ scores }: { scores: Loaded<ChildScore[]> }) {
  return (
    <Show from={scores}>{(list) => (
      <>
        {list.length === 0 ? <P>No test scores this term yet.</P> : null}
        {list.map((row) => <Line key={row.testId} title={`${row.subject}: ${row.title}`} detail={[momentText(row.addedAt), row.comment].filter(Boolean).join(' · ')} side={`${row.score}/${row.maxScore}`} />)}
      </>
    )}</Show>
  )
}

/** The newest term first, with a button for each earlier term and the class the pupil was in. */
function Results({ results }: { results: Loaded<TermResult[]> }) {
  const [termId, setTerm] = useState<string | null>(null)
  const nameOf = (result: TermResult) => [result.className, result.term].filter(Boolean).join(', ')
  return (
    <Show from={results}>{(list) => {
      const shown = list.find((result) => result.termId === termId) ?? list[0]
      return (
        <>
          {list.length > 1 ? <Choice label="Class and term" value={shown?.termId} from={list.map((result) => ({ value: result.termId, label: nameOf(result) }))} onChange={setTerm} /> : null}
          {shown ? <ResultCard key={shown.termId} result={shown} title={nameOf(shown)} /> : <P>No results yet.</P>}
        </>
      )
    }}</Show>
  )
}

function Photos({ id, leads }: { id: string; leads: boolean }) {
  const photos = useLoad<Photo[]>(`/students/${id}/photos`)
  const [caption, setCaption] = useState('')
  const act = useAction()
  const add = (from: 'camera' | 'library') => act.run(async () => {
    const photo = await pickPhoto(from)
    if (!photo) return
    const form = new FormData()
    form.append('file', photo.file, photo.name)
    if (caption.trim()) form.append('caption', caption.trim())
    await server.post(`/students/${id}/photos`, form)
    setCaption('')
    await photos.reload()
  })
  const update = (photo: Photo, part: Partial<Photo>) => act.run(async () => {
    const { isHidden, isMain, caption: words } = { ...photo, ...part }
    await server.put(`/students/${id}/photos/${photo.id}`, { isHidden, isMain, caption: words })
    await photos.reload()
  })
  return (
    <>
      {leads ? (
        <Card>
          <H2>Add a photo</H2>
          <Field label="Caption (optional)" value={caption} onChangeText={setCaption} maxLength={200} />
          {Platform.OS === 'web' ? null : <Button label="Take a photo" disabled={act.busy} onPress={() => void add('camera')} />}
          <Button quiet label={act.busy ? 'Working…' : 'Choose a photo'} disabled={act.busy} onPress={() => void add('library')} />
        </Card>
      ) : null}
      <Note of={act} />
      <Show from={photos}>{(list) => (
        <>
          {list.length === 0 ? <P>No photos yet.</P> : null}
          {list.map((photo) => (
            <Card key={photo.id}>
              <Image source={{ uri: server.link(photo.link) }} style={{ width: '100%', aspectRatio: 1, borderRadius: 10 }} resizeMode="contain" alt={photo.caption ?? 'Photo of the pupil'} />
              {photo.caption ? <P>{photo.caption}</P> : null}
              {photo.isMain ? <Soft>Main photo</Soft> : null}
              {photo.isHidden ? <Soft>Hidden from parents</Soft> : null}
              {leads ? (
                <>
                  <Button quiet label={photo.isMain ? 'Stop using as main photo' : 'Use as main photo'} disabled={act.busy} onPress={() => void update(photo, { isMain: !photo.isMain })} />
                  <Button quiet label={photo.isHidden ? 'Show to parents' : 'Hide from parents'} disabled={act.busy} onPress={() => void update(photo, { isHidden: !photo.isHidden })} />
                </>
              ) : null}
            </Card>
          ))}
        </>
      )}</Show>
    </>
  )
}

const RELATIONS = options<Relationship>('Mother', 'Father', 'Guardian')

function Parents({ id, leads }: { id: string; leads: boolean }) {
  const parents = useLoad<Parent[]>(`/students/${id}/parents`)
  const [given, setGiven] = useState<{ name: string; phone: string; code: InviteCode } | null>(null)
  const act = useAction()
  const [reset, setReset] = useState<{ parentId: string; password: TemporaryPassword } | null>(null)
  const change = (work: () => Promise<unknown>, done: string) => act.run(async () => { await work(); await parents.reload() }, done)
  return (
    <>
      {given ? <CodeToGive {...given} /> : null}
      <Note of={act} />
      <Show from={parents}>{(list) => (
        <>
          {list.length === 0 ? <P>No parents yet. A parent shows here after accepting the invite.</P> : null}
          {list.map((p) => {
            const path = `/students/${id}/parents/${p.parentId}`
            return (
              <Card key={p.parentId}>
                <P style={{ fontWeight: '700' }}>{p.fullName}</P>
                <Soft>{p.relationship} · {p.phone}</Soft>
                <Soft>{p.consentAt ? `Agreed to the use of the child's data: ${momentText(p.consentAt)}` : "Has not agreed to the use of the child's data yet"}</Soft>
                <Soft>{p.canPickUp ? 'May pick up the child' : 'May not pick up the child'}</Soft>
                {reset?.parentId === p.parentId ? <PasswordToGive name={p.fullName} given={reset.password} /> : null}
                {leads ? (
                  <Confirm label={`Reset the password of ${p.fullName}`} yes="Yes, reset it" disabled={act.busy}
                    question={`Do this only when ${p.fullName} asks you. The old password stops working, and they are signed out everywhere.`}
                    onYes={() => void act.run(async () => setReset({ parentId: p.parentId, password: await server.post<TemporaryPassword>(`${path}/reset-password`) }))} />
                ) : null}
                {leads ? (
                  <Opener label={`Change ${p.fullName}`}>{() => (
                    <>
                      <Choice label="Relationship" value={p.relationship} from={RELATIONS} disabled={act.busy} onChange={(relationship) => void change(() => server.put(path, { relationship, canPickUp: p.canPickUp }), 'Saved.')} />
                      <Check label="May pick up the child" value={p.canPickUp} onChange={(canPickUp) => void change(() => server.put(path, { relationship: p.relationship, canPickUp }), 'Saved.')} />
                      <Confirm label="Unlink from this child" yes="Yes, unlink" question={`${p.fullName} will stop seeing this child at once.`} disabled={act.busy} onYes={() => void change(() => server.del(path), `${p.fullName} was unlinked.`)} />
                    </>
                  )}</Opener>
                ) : null}
              </Card>
            )
          })}
        </>
      )}</Show>
      {leads ? <Opener label="Invite a parent">{(close) => <InviteParent id={id} onDone={(next) => { setGiven(next); close() }} />}</Opener> : null}
    </>
  )
}

function InviteParent({ id, onDone }: { id: string; onDone: (given: { name: string; phone: string; code: InviteCode }) => void }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [relationship, setRelationship] = useState<Relationship | null>(null)
  const [canPickUp, setPickUp] = useState(false)
  const act = useAction()
  const send = async () => {
    const person = { fullName: name.trim(), phone: cleanPhone(phone) }
    if (!person.fullName || !person.phone || !relationship) return act.fail('Enter the name and phone number, and choose the relationship.')
    await act.run(async () => {
      const code = await server.post<InviteCode>('/parents', { studentId: id, ...person, relationship, canPickUp })
      onDone({ name: person.fullName, phone: person.phone, code })
    })
  }
  return (
    <>
      <Field label="Full name" value={name} onChangeText={setName} maxLength={200} autoCapitalize="words" autoComplete="off" />
      <PhoneField value={phone} onChangeText={setPhone} />
      <Choice label="Relationship" value={relationship} from={RELATIONS} onChange={setRelationship} />
      <Check label="May pick up the child" value={canPickUp} onChange={setPickUp} />
      <Note of={act} />
      <Button label={act.busy ? 'Making the code…' : 'Make invite code'} disabled={act.busy} onPress={() => void send()} />
    </>
  )
}
