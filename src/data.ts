import { useFocusEffect } from 'expo-router'
import { useCallback, useRef, useState } from 'react'
import { isDemo, server } from './api'
import { useSession } from './session'

export interface Loaded<T> { data: T | undefined; error: string; reload: () => Promise<void> }

/** Reads from the backend, and again each time the page comes back into view. Null waits. */
export function useLoad<T>(path: string | null): Loaded<T> {
  const { session } = useSession()
  // The school is part of the key, so one school's data can never show under another.
  const key = path !== null && session && !isDemo ? `${session.school.id} ${path}` : null
  const [state, setState] = useState<{ key: string | null; data?: T; error: string }>({ key: null, error: '' })
  const newest = useRef(0)

  const reload = useCallback(async () => {
    if (key === null || path === null) return
    const mine = ++newest.current
    try {
      const data = await server.get<T>(path)
      if (mine === newest.current) setState({ key, data, error: '' })
    } catch (problem) {
      if (mine === newest.current)
        setState((old) => ({ key, data: old.key === key ? old.data : undefined, error: (problem as Error).message }))
    }
  }, [key, path])
  useFocusEffect(useCallback(() => { void reload() }, [reload]))

  const isMine = key !== null && state.key === key
  return { data: isMine ? state.data : undefined, error: isMine ? state.error : '', reload }
}

/** Runs one change at a time, and keeps what to tell the person about it. */
export function useAction() {
  const [state, setState] = useState({ busy: false, error: '', done: '' })
  const running = useRef(false)
  const run = async (work: () => Promise<unknown>, done = '') => {
    if (running.current) return false
    running.current = true
    setState({ busy: true, error: '', done: '' })
    let error = ''
    try {
      await work()
    } catch (problem) {
      error = (problem as Error).message
    }
    running.current = false
    setState({ busy: false, error, done: error ? '' : done })
    return !error
  }
  const fail = (error: string) => setState({ busy: false, error, done: '' })
  return { ...state, run, fail }
}
export type Action = ReturnType<typeof useAction>
