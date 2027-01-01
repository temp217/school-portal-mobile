import { Redirect, useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { api, isDemo } from '../src/api'
import type { SchoolClass, StaffMember, Subject, Term } from '../src/api/models'
import type { School } from '../src/api/types'
import { LogoPicker, ThemePicker } from '../src/BrandingEditor'
import { useLoad } from '../src/data'
import { Line } from '../src/kit'
import { useSession, useWho } from '../src/session'
import { Branded, useColours } from '../src/theme/Branded'
import type { ReadyLogo } from '../src/theme/logo'
import { BarLink, BarTitle, Button, Crest, ErrorText, H1, H2, P, Screen, Soft } from '../src/ui'

export default function SchoolHome() {
  const { session, start } = useSession()
  const { logoFailed } = useLocalSearchParams<{ logoFailed?: string }>()
  const [editing, setEditing] = useState(false)
  const router = useRouter()
  const who = useWho()
  if (!session) return <Redirect href="/" />
  const { school } = session

  return (
    <Branded school={school}>
      <Screen bar={<><Crest {...school} size={40} /><BarTitle>{school.name}</BarTitle>{isDemo ? <BarLink label="My schools" onPress={() => router.replace('/owner')} /> : <BarLink label="My account" onPress={() => router.push('/account')} />}</>}>
        <H1>{isDemo ? 'Welcome' : `Welcome, ${session.fullName}`}</H1>
        {logoFailed ? <ErrorText>The school was created, but its logo did not upload. Add it again below.</ErrorText> : null}
        {editing ? (
          <BrandingForm school={school} onChange={(next) => start({ ...session, school: next })} onClose={() => setEditing(false)} />
        ) : (
          <>
            {who.manager ? <CodeCard code={school.joinCode} /> : null}
            {isDemo ? <Soft>The demo shows only the logo and colours. The other pages need the School Portal server.</Soft> : <>{who.manager ? <NextSteps /> : null}<Menu /></>}
            {who.proprietor ? <Button quiet label="Change logo and colours" onPress={() => setEditing(true)} /> : null}
          </>
        )}
      </Screen>
    </Branded>
  )
}

/** Only the pages this person can use. */
function Menu() {
  const who = useWho()
  const router = useRouter()
  const items: [boolean, string, string, string][] = [
    [who.parent, '/children', 'My children', 'Attendance, scores, results and photos'],
    [who.parent, '/consent', 'Consent', "Agree to the school using your child's data"],
    [who.parent, '/alerts', 'Alerts', 'Arrivals, absences, scores and results'],
    [who.teacher || who.office, '/classes', who.office ? 'Classes' : 'My classes', 'Pupils, register, scores and results'],
    [who.office, '/students', 'Pupils', 'Find a pupil by name or admission number'],
    [who.staff, '/gate', 'Gate', who.gate ? 'Scan pupils in and out' : 'Who came in and went out'],
    [true, '/notices', 'Notices', who.desk || who.teacher ? 'Read and send notices' : 'From the school'],
    [who.teacher || who.proprietor, '/invites', 'Invites', who.proprietor ? 'Invite staff, and see every invite' : 'The parents you invited'],
    [who.manager, '/staff', 'Staff', 'Everyone who works here'],
    [who.manager, '/terms', 'Terms', 'Add a term, and choose the current one'],
    [who.head, '/subjects', 'Subjects', 'Add and rename subjects'],
    [who.manager, '/grades', 'Grades', who.head ? 'The grades, and what tests and exams count for' : 'What tests and exams count for'],
    [who.manager, '/history', 'History', 'Who changed scores, results and parent links'],
    [who.proprietor, '/report-card', 'Report card', 'The template that the app fills in for each pupil'],
    [who.proprietor, '/details', 'School details', 'Name and address'],
  ]
  return (
    <View style={{ gap: 10 }}>
      {items.filter(([show]) => show).map(([, path, title, detail]) => <Line key={path} title={title} detail={detail} onPress={() => router.push(path)} />)}
    </View>
  )
}

/** What a new school still needs. It goes away when everything is there. */
function NextSteps() {
  const router = useRouter()
  const who = useWho()
  const terms = useLoad<Term[]>('/terms').data
  const subjects = useLoad<Subject[]>('/subjects').data
  const classes = useLoad<SchoolClass[]>('/classes').data
  const staff = useLoad<StaffMember[]>('/staff').data
  if (!terms || !subjects || !classes || !staff) return null
  const steps: [boolean, string, string][] = [
    [terms.some((t) => t.isCurrent), '/terms', 'Set the current term'],
    // Only the head adds subjects, and only the proprietor invites staff.
    [!who.head || subjects.length > 0, '/subjects', 'Add subjects'],
    [classes.length > 0, '/classes', 'Add classes'],
    [!who.proprietor || staff.some((p) => p.role === 'Head'), '/invites', 'Invite the head, who adds the subjects'],
    [!who.proprietor || staff.some((p) => p.role === 'Teacher'), '/invites', 'Invite teachers'],
    [classes.length > 0 && classes.every((c) => c.teachers.some((t) => !t.subjectId)), '/classes', 'Give every class a class teacher for this term'],
  ]
  const left = steps.filter(([done]) => !done)
  if (!left.length) return null
  return (
    <View style={{ gap: 10 }}>
      <H2>Next steps</H2>
      {left.map(([, path, title]) => <Line key={title} title={title} onPress={() => router.push(path)} />)}
      <H2>Everything else</H2>
    </View>
  )
}

function CodeCard({ code }: { code: string }) {
  const c = useColours()
  return (
    <View style={[s.code, { backgroundColor: c.accent }]}>
      <P style={{ color: c.onAccent }}>School code</P>
      <H1 selectable style={{ color: c.onAccent, fontSize: 36, lineHeight: 42 }}>{code}</H1>
      <P style={{ color: c.onAccent }}>Nobody needs it to sign in. It opens your school's own sign-in page.</P>
    </View>
  )
}

function BrandingForm({ school, onChange, onClose }: { school: School; onChange: (s: School) => void; onClose: () => void }) {
  const [saved] = useState(school)
  const [logo, setLogo] = useState<ReadyLogo | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const save = async () => {
    setBusy(true)
    setError('')
    try {
      let next = await api.updateTheme(school.id, school.theme)
      if (logo) next = await api.uploadLogo(school.id, logo)
      onChange(next)
      onClose()
    } catch (problem) {
      setError((problem as Error).message)
      setBusy(false)
    }
  }

  return (
    <>
      <H2>Logo and colours</H2>
      <LogoPicker url={school.logoUrl} onReady={(ready) => { setLogo(ready); onChange({ ...school, logoUrl: ready.uri }) }} />
      <ThemePicker value={school.theme} fromLogo={logo?.colours ?? null} onChange={(theme) => onChange({ ...school, theme })} />
      <ErrorText>{error}</ErrorText>
      <Button label={busy ? 'Saving…' : 'Save changes'} disabled={busy} onPress={() => void save()} />
      <Button quiet label="Cancel" disabled={busy} onPress={() => { onChange(saved); onClose() }} />
    </>
  )
}

const s = StyleSheet.create({
  code: { borderRadius: 16, padding: 18, gap: 2 },
})
