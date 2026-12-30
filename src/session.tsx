import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { isDemo, server } from './api'
import type { Role } from './api/models'
import type { SchoolSession } from './api/types'
import { Branded } from './theme/Branded'
import { BarTitle, Button, ErrorText, P, Screen } from './ui'

interface SessionState {
  session: SchoolSession | null
  start: (session: SchoolSession | null) => void
}
const Context = createContext<SessionState | null>(null)

/** Holds one school at a time. Entering another school replaces it, so two never mix. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, start] = useState<SchoolSession | null>(null)
  useEffect(() => (isDemo ? undefined : server.onSignedOut(() => start(null))), [])
  // The pages wait for the saved login. Without this, a reload would send people to the first page.
  const [ready, setReady] = useState(isDemo)
  const [error, setError] = useState('')
  const restore = useCallback(async () => {
    setError('')
    try {
      start(await server.restore())
      setReady(true)
    } catch (problem) {
      setError((problem as Error).message)
    }
  }, [])
  useEffect(() => { if (!isDemo) void restore() }, [restore])
  const value = useMemo(() => ({ session, start }), [session])

  if (!ready)
    return (
      <Branded>
        <Screen bar={<BarTitle>School portal</BarTitle>}>
          {error ? <><ErrorText>{error}</ErrorText><Button label="Try again" onPress={() => void restore()} /><Button quiet label="Sign in again" onPress={() => setReady(true)} /></> : <P>Loading…</P>}
        </Screen>
      </Branded>
    )
  return <Context value={value}>{children}</Context>
}

export function useSession() {
  const value = useContext(Context)
  if (!value) throw new Error('useSession must be used inside SessionProvider')
  return value
}

/** What this person is in the school, to decide what to show. The groups are the same as in the backend. */
export function useWho() {
  const { session } = useSession()
  const is = (...roles: Role[]) => roles.some((role) => session?.roles.includes(role))
  return {
    userId: session?.userId,
    proprietor: is('Proprietor'), head: is('Head'), teacher: is('Teacher'), parent: is('Parent'),
    manager: is('Proprietor', 'Head'),
    office: is('Proprietor', 'Head', 'Office'),
    // The proprietor sees everything the office sees, but does not change pupils or write notices.
    desk: is('Head', 'Office'),
    gate: is('Gate', 'Office'),
    staff: is('Proprietor', 'Head', 'Office', 'Teacher', 'Gate'),
  }
}
