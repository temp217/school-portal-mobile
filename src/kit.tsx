import { Redirect, useRouter } from 'expo-router'
import { useState, type ReactNode } from 'react'
import { Modal, Platform, Pressable, Share, StyleSheet, Text, useWindowDimensions, View, type TextInputProps } from 'react-native'
import { isDemo } from './api'
import type { InviteCode, Role, TemporaryPassword } from './api/models'
import { useBack } from './back'
import type { Action, Loaded } from './data'
import { dayText, momentText, MONTHS, today, weeksOf } from './dates'
import { useSession } from './session'
import { Branded, useColours } from './theme/Branded'
import { BarButton, BarTitle, Button, ErrorText, Field, H1, H2, P, Screen, Soft } from './ui'

/** A page for people who are signed in, in their school's colours. roles only hides it: the backend decides.
 * With a photo as the background, the page is a sheet that scrolls over it, so the words can always be read. */
export function Page({ title, roles, photo, children }: { title: string; roles?: Role[]; photo?: string; children: ReactNode }) {
  const { session } = useSession()
  const router = useRouter()
  const back = useBack('/school')
  const { height } = useWindowDimensions()
  if (isDemo) return <Redirect href="/school" />
  if (!session) return <Redirect href="/" />
  const allowed = !roles || roles.some((role) => session.roles.includes(role))
  return (
    <Branded school={session.school} photo={photo}>
      <Screen bar={<><BarButton label="Back" sign="‹" onPress={back} /><BarTitle centre>{session.school.name}</BarTitle><BarButton label="Home" onPress={() => router.dismissTo('/school')} /></>}>
        <View style={photo ? [s.sheet, { marginTop: height * 0.36 }] : s.plain}>
          <H1>{title}</H1>
          {allowed ? children : <P>This page is not for your role in the school.</P>}
        </View>
      </Screen>
    </Branded>
  )
}

/** Shows what was loaded, or why it is not there yet. */
export function Show<T>({ from, children }: { from: Loaded<T>; children: (data: T) => ReactNode }) {
  return (
    <>
      {from.error ? <><ErrorText>{from.error}</ErrorText><Button quiet label="Try again" onPress={() => void from.reload()} /></> : null}
      {from.data !== undefined ? children(from.data) : from.error ? null : <P>Loading…</P>}
    </>
  )
}

export function Note({ of }: { of: Action }) {
  return of.error ? <ErrorText>{of.error}</ErrorText> : of.done ? <Text accessibilityLiveRegion="polite" style={s.done}>{of.done}</Text> : null
}

export const Card = ({ children }: { children: ReactNode }) => <View style={s.card}>{children}</View>

/** One line in a list. With onPress it opens something. */
export function Line({ title, detail, side, onPress }: { title: string; detail?: string | null; side?: ReactNode; onPress?: () => void }) {
  const c = useColours()
  const inside = (
    <>
      <View style={{ flex: 1, gap: 2 }}>
        <P style={{ fontWeight: '700' }}>{title}</P>
        {detail ? <Soft>{detail}</Soft> : null}
      </View>
      {typeof side === 'string' ? <P style={{ fontWeight: '700' }}>{side}</P> : side}
      {onPress ? <Text aria-hidden style={{ fontSize: 24, color: c.brandText }}>›</Text> : null}
    </>
  )
  return onPress
    ? <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.line, pressed && { opacity: 0.7 }]}>{inside}</Pressable>
    : <View style={s.line}>{inside}</View>
}

export interface Option<T> { value: T; label: string }
export const options = <T extends string>(...values: T[]): Option<T>[] => values.map((value) => ({ value, label: value }))

/** Pick one from a short list. */
export function Choice<T>({ label, value, from, onChange, disabled }: {
  label: string; value: T | null | undefined; from: Option<T>[]; onChange: (value: T) => void; disabled?: boolean
}) {
  const c = useColours()
  return (
    <View role="radiogroup" accessibilityLabel={label} style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <View style={s.wrap}>
        {from.map((option) => {
          const chosen = option.value === value
          return (
            <Pressable key={String(option.value)} role="radio" aria-checked={chosen} accessibilityLabel={option.label} disabled={disabled} onPress={() => onChange(option.value)}
              style={[s.pill, chosen && { backgroundColor: c.brand, borderColor: c.brand }, disabled && { opacity: 0.6 }]}>
              <Text style={[s.pillText, chosen && { color: c.onBrand, fontWeight: '700' }]}>{option.label}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

export function Check({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  const c = useColours()
  return (
    <Pressable role="checkbox" aria-checked={value} accessibilityLabel={label} onPress={() => onChange(!value)} style={s.check}>
      <View style={[s.box, value && { backgroundColor: c.brand, borderColor: c.brand }]}>
        {value ? <Text style={{ color: c.onBrand, fontWeight: '700' }}>✓</Text> : null}
      </View>
      <P style={{ flex: 1 }}>{label}</P>
    </Pressable>
  )
}

/** Asks once more before something that is hard to undo. ready says whether there is anything missing first. */
export function Confirm({ label, question, yes, onYes, disabled, ready }: { label: string; question: string; yes: string; onYes: () => void; disabled?: boolean; ready?: () => boolean }) {
  const [asking, setAsking] = useState(false)
  if (!asking) return <Button quiet label={label} disabled={disabled} onPress={() => { if (!ready || ready()) setAsking(true) }} />
  return (
    <View style={s.confirm}>
      <P>{question}</P>
      <Button label={yes} disabled={disabled} onPress={() => { setAsking(false); onYes() }} />
      <Button quiet label="No, go back" onPress={() => setAsking(false)} />
    </View>
  )
}

/** Opens a small form in place, so a list stays short until somebody wants to add to it. */
export function Opener({ label, title, children }: { label: string; title?: string; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  if (!open) return <Button quiet label={label} onPress={() => setOpen(true)} />
  return <Card><H2>{title ?? label}</H2>{children(close)}<Button quiet label="Close" onPress={close} /></Card>
}

export const PhoneField = (props: Omit<TextInputProps, 'style'>) => (
  <Field label="Phone number" placeholder="+2348012345678" keyboardType="phone-pad" autoComplete="off" {...props} />
)

/** Shows a day and opens a calendar. Pressing the year arrows moves a whole year, for birthdays. */
export function DateField({ label, value, onChange, last }: { label: string; value: string | null; onChange: (day: string) => void; last?: string }) {
  const [view, setView] = useState<{ year: number; month: number } | null>(null)
  const c = useColours()
  const open = () => {
    const [year, month] = (value ?? today()).split('-').map(Number) as [number, number]
    setView({ year, month: month - 1 })
  }
  const move = (months: number) => setView((v) => {
    if (!v) return v
    const at = v.year * 12 + v.month + months
    return { year: Math.floor(at / 12), month: at % 12 }
  })
  const arrow = (name: string, sign: string, months: number) => (
    <Pressable accessibilityRole="button" accessibilityLabel={name} onPress={() => move(months)} style={s.arrow}><Text style={{ fontSize: 22, color: c.brandText }}>{sign}</Text></Pressable>
  )
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}, ${value ? dayText(value) : 'not set'}. Change`} onPress={open} style={s.dateBox}>
        <P>{value ? dayText(value) : 'Choose a date'}</P>
      </Pressable>
      {view ? (
        <Modal transparent animationType="fade" onRequestClose={() => setView(null)}>
          <View style={s.page}>
            <Pressable accessible={false} tabIndex={-1} style={StyleSheet.absoluteFill} onPress={() => setView(null)} />
            <View style={s.calendar}>
              <View style={s.months}>
                {arrow('Year before', '«', -12)}{arrow('Month before', '‹', -1)}
                <P style={{ flex: 1, textAlign: 'center', fontWeight: '700' }}>{MONTHS[view.month]} {view.year}</P>
                {arrow('Month after', '›', 1)}{arrow('Year after', '»', 12)}
              </View>
              <View style={s.week}>{['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => <Soft key={d} style={s.dayName}>{d}</Soft>)}</View>
              {weeksOf(view.year, view.month).map((week, i) => (
                <View key={i} style={s.week}>
                  {week.map((day, j) => {
                    const off = !day || (last !== undefined && day > last)
                    return (
                      <Pressable key={j} disabled={off} accessibilityRole="button" accessibilityLabel={day ? dayText(day) : undefined} accessible={!!day}
                        onPress={() => { onChange(day!); setView(null) }} style={[s.day, day !== null && day === value && { backgroundColor: c.brand }]}>
                        <Text style={{ fontSize: 16, color: off ? '#9aa5a0' : day === value ? c.onBrand : '#17211d' }}>{day ? Number(day.slice(8)) : ''}</Text>
                      </Pressable>
                    )
                  })}
                </View>
              ))}
              <Button quiet label="Close" onPress={() => setView(null)} />
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  )
}

/** The backend shows an invite code once and cannot show it again, so this stays until the page closes. */
export function CodeToGive({ name, phone, code }: { name: string; phone: string; code: InviteCode }) {
  const { session } = useSession()
  const c = useColours()
  const message = `${session?.school.name} invites you to School Portal. Choose "I have an invite code".\nInvite code: ${code.code}\nPhone number: ${phone}`
  return (
    <View style={[s.code, { backgroundColor: c.accent }]}>
      <P style={{ color: c.onAccent }}>Give this to {name} now. It is shown only once, and works until {momentText(code.expiresAt)}.</P>
      <H1 selectable style={{ color: c.onAccent }}>{code.code}</H1>
      <P selectable style={{ color: c.onAccent }}>{message}</P>
      {Platform.OS === 'web' ? null : <Button quiet label="Send it" onPress={() => { Share.share({ message }).catch(() => {}) }} />}
    </View>
  )
}

/** The person types this once, and then has to choose their own. */
export function PasswordToGive({ name, given }: { name: string; given: TemporaryPassword }) {
  const c = useColours()
  const message = `Your School Portal password was reset. Sign in with your phone number and this password, then choose your own.\nPassword: ${given.password}`
  return (
    <View style={[s.code, { backgroundColor: c.accent }]}>
      <P style={{ color: c.onAccent }}>Give this to {name} only, and soon. It works until {momentText(given.expiresAt)}. They must choose their own password when they sign in.</P>
      <H2 selectable style={{ color: c.onAccent }}>{given.password}</H2>
      {Platform.OS === 'web' ? null : <Button quiet label="Send it" onPress={() => { Share.share({ message }).catch(() => {}) }} />}
    </View>
  )
}

/** The backend does not send messages yet, so a person resets the password for you. */
export function ForgotPassword() {
  return (
    <Opener label="Forgot password?">{() => (
      <>
        <P><P style={{ fontWeight: '700' }}>Parents: </P>ask your child's class teacher to reset it.</P>
        <P><P style={{ fontWeight: '700' }}>Teachers and other staff: </P>ask the proprietor of the school.</P>
        <P><P style={{ fontWeight: '700' }}>Proprietors: </P>ask the people who run School Portal.</P>
        <P>They give you a password for one day. Sign in with it, then choose your own.</P>
      </>
    )}</Opener>
  )
}

export function Pages({ page, full, onChange }: { page: number; full: boolean; onChange: (page: number) => void }) {
  if (page === 1 && !full) return null
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      {page > 1 ? <View style={{ flex: 1 }}><Button quiet label="Newer" onPress={() => onChange(page - 1)} /></View> : null}
      {full ? <View style={{ flex: 1 }}><Button quiet label="Older" onPress={() => onChange(page + 1)} /></View> : null}
    </View>
  )
}

const s = StyleSheet.create({
  plain: { gap: 18 },
  sheet: { gap: 18, padding: 18, borderRadius: 20, backgroundColor: '#ffffffe0' },
  done: { fontSize: 15, lineHeight: 21, color: '#14532d', fontWeight: '700' },
  card: { gap: 14, padding: 16, borderRadius: 14, borderWidth: 1, borderColor: '#d5ddd9', backgroundColor: '#ffffffee' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: '#d5ddd9', backgroundColor: '#ffffffee' },
  label: { fontSize: 16, fontWeight: '700', color: '#17211d' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: '#7d8c85', backgroundColor: '#fff' },
  pillText: { fontSize: 15, color: '#17211d' },
  check: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  box: { width: 26, height: 26, borderRadius: 6, borderWidth: 2, borderColor: '#7d8c85', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  confirm: { gap: 12, padding: 16, borderRadius: 14, borderWidth: 2, borderColor: '#a92a18', backgroundColor: '#fff' },
  dateBox: { minHeight: 50, justifyContent: 'center', paddingHorizontal: 14, borderWidth: 1, borderColor: '#7d8c85', borderRadius: 10, backgroundColor: '#fff' },
  page: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16, backgroundColor: '#0008' },
  calendar: { width: '100%', maxWidth: 380, padding: 16, gap: 6, borderRadius: 16, backgroundColor: '#fff' },
  months: { flexDirection: 'row', alignItems: 'center' },
  arrow: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row' },
  dayName: { flex: 1, textAlign: 'center' },
  day: { flex: 1, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
  code: { borderRadius: 16, padding: 18, gap: 10 },
})
