import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import type { SchoolSession } from './api/types'

interface SessionState {
  session: SchoolSession | null
  start: (session: SchoolSession | null) => void
}
const Context = createContext<SessionState | null>(null)

/** Holds one school at a time. Entering another school replaces it, so two never mix. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, start] = useState<SchoolSession | null>(null)
  const value = useMemo(() => ({ session, start }), [session])
  return <Context value={value}>{children}</Context>
}

export function useSession() {
  const value = useContext(Context)
  if (!value) throw new Error('useSession must be used inside SessionProvider')
  return value
}
