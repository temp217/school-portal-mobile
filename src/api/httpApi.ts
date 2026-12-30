import { Platform } from 'react-native'
import { PORTAL } from '../theme/Branded'
import type { Me, Membership } from './models'
import { readLogin, saveLogin, type SavedLogin } from './saved-login'
import { ApiError, type Api, type NewPasswordRequest, type School, type SchoolBranding, type SchoolSession, type Server } from './types'

/** The backend keeps five colours. This app uses two of them, and works out the rest. */
interface BackendTheme { primary: string; secondary: string; accent: string; background: string; text: string }
type WithTheme<T> = Omit<T, 'theme'> & { theme: BackendTheme | null }
type BackendSchool = Omit<WithTheme<School>, 'address'> & { address: string | null }

interface Login extends SavedLogin { schools: Membership[]; mustChangePassword: boolean }
interface Answer<T> { message?: string; data: T; errors?: Record<string, string[]> }

/** Talks to the .NET backend. Every answer is { status, message, data }. */
export function createHttpApi(baseUrl: string): Api & Server {
  let login: SavedLogin | null = null
  let refreshing: Promise<void> | null = null
  const listeners = new Set<() => void>()
  let showNewPassword: (request: NewPasswordRequest | null) => void = () => {}

  /** Every change of login goes through here, so the saved one is never an old one. */
  function keep(next: SavedLogin | null) {
    login = next
    return saveLogin(next)
  }

  async function call(method: string, path: string, body?: unknown, token?: string): Promise<Response> {
    const isForm = body instanceof FormData
    let response: Response
    try {
      response = await fetch(baseUrl + path, {
        method,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
        },
        body: isForm ? body : body ? JSON.stringify(body) : undefined,
      })
    } catch {
      throw new ApiError('Could not reach the server. Check your internet and try again.', 0)
    }
    if (response.ok) return response
    const problem: Answer<null> | null = await response.json().catch(() => null)
    const field = Object.values(problem?.errors ?? {})[0]?.[0]
    throw new ApiError(field ?? problem?.message ?? 'Something went wrong. Try again.', response.status)
  }

  async function read<T>(response: Response): Promise<T> {
    const answer: Answer<T> | null = await response.json().catch(() => null)
    if (!answer) throw new ApiError('Something went wrong. Try again.', response.status)
    return answer.data
  }
  const request = async <T,>(method: string, path: string, body?: unknown, token?: string) =>
    read<T>(await call(method, path, body, token))

  /** A refresh token works once, and using it twice ends the login. So everybody waits for the same refresh. */
  function refresh(old: SavedLogin) {
    refreshing ??= request<Login>('POST', '/auth/refresh', { refreshToken: old.refreshToken })
      .then(
        async (next) => { if (login === old) await keep(next) },
        (problem: ApiError) => {
          if (problem.status === 401 && login === old) {
            void keep(null)
            listeners.forEach((tell) => tell())
          }
          throw problem
        },
      )
      .finally(() => { refreshing = null })
    return refreshing
  }

  /** A request that needs a login. The access token lasts 15 minutes, so it is renewed when it ends. */
  async function callSignedIn(method: string, path: string, body?: unknown): Promise<Response> {
    const used = login
    if (!used) throw new ApiError('Sign in first.', 401)
    try {
      return await call(method, path, body, used.accessToken)
    } catch (problem) {
      if (!(problem instanceof ApiError) || problem.status !== 401) throw problem
      // Another request may have renewed it already.
      if (login === used) await refresh(used)
      if (!login) throw new ApiError('Sign in again.', 401)
      return call(method, path, body, login.accessToken)
    }
  }
  const send = async <T,>(method: string, path: string, body?: unknown) => read<T>(await callSignedIn(method, path, body))

  /** Keeps the login. After a password from the school, it first waits until the person has chosen their own. */
  async function begin(found: Login, password: string): Promise<Login> {
    if (!found.mustChangePassword) {
      await keep(found)
      return found
    }
    // This login is not saved: it opens nothing, and after a reload people sign in again.
    try {
      const changed = await new Promise<Login>((resolve, reject) => showNewPassword({
        async save(newPassword) {
          try {
            resolve(await request<Login>('POST', '/auth/change-password', { currentPassword: password, newPassword }, found.accessToken))
          } catch (problem) {
            // The time to choose one has passed. Other problems are shown there, to try again.
            if (problem instanceof ApiError && problem.status === 401) reject(new ApiError('Sign in again.', 401))
            else throw problem
          }
        },
        cancel: () => reject(new ApiError('Choose your own password to go on.', 0)),
      }))
      await keep(changed)
      return changed
    } finally {
      showNewPassword(null)
    }
  }

  async function enterSchool(schoolId: string): Promise<SchoolSession> {
    if (login?.currentSchoolId !== schoolId) await keep(await send<Login>('POST', '/auth/choose-school', { schoolId }))
    const [school, me] = await Promise.all([send<BackendSchool>('GET', '/school'), send<Me>('GET', '/auth/me')])
    const roles = me.schools.find((s) => s.schoolId === schoolId)?.roles ?? []
    return { school: toSchool(school), userId: me.userId, fullName: me.fullName, roles }
  }

  return {
    async listMySchools() {
      const me = await send<Me>('GET', '/auth/me')
      return me.schools.map((s) => ({ id: s.schoolId, name: s.name, joinCode: null, logoUrl: null, theme: null }))
    },
    createSchool: () => Promise.reject(new ApiError('Schools are added by the people who run School Portal.', 0)),
    // The backend takes the school from the login, so these two do not send its id.
    async updateTheme(_schoolId, { primary, accent }) {
      const { theme } = await send<BackendSchool>('GET', '/school')
      const others = theme ?? { secondary: accent, background: '#ffffff', text: '#17211d' }
      return toSchool(await send<BackendSchool>('PUT', '/school/theme', { ...others, primary, accent }))
    },
    async uploadLogo(_schoolId, logo) {
      const form = new FormData()
      form.append('file', fromBase64(logo.base64, 'logo.png', 'image/png'), 'logo.png')
      return toSchool(await send<BackendSchool>('PUT', '/school/logo', form))
    },
    async getBranding(joinCode) {
      return withTheme(await request<WithTheme<SchoolBranding>>('GET', `/branding/${encodeURIComponent(joinCode.trim())}`))
    },
    enterSchool,
    async signIn(school, phone, password) {
      const found = await request<Login>('POST', '/auth/login', { phone: cleanPhone(phone), password })
      if (!found.schools.some((s) => s.schoolId === school.id)) {
        // End the login that was just made. If that fails, it still ends by itself.
        request('POST', '/auth/logout', undefined, found.accessToken).catch(() => {})
        throw new ApiError(`This phone number has no account at ${school.name}.`, 403)
      }
      await begin(found, password)
      return enterSchool(school.id)
    },

    get: (path) => send('GET', path),
    post: (path, body) => send('POST', path, body),
    put: (path, body) => send('PUT', path, body),
    del: (path) => send('DELETE', path),
    download: async (path) => new Uint8Array(await (await callSignedIn('GET', path)).arrayBuffer()),
    link: (path) => baseUrl + path,
    async restore() {
      login = await readLogin()
      if (!login) return null
      try {
        if (login.currentSchoolId) return await enterSchool(login.currentSchoolId)
      } catch (problem) {
        // Only a clear no ends the login. With no network, it is kept for the next try.
        if (!(problem instanceof ApiError) || (problem.status !== 401 && problem.status !== 403)) throw problem
      }
      await keep(null)
      return null
    },
    async signInAnywhere(phone, password) {
      const found = await request<Login>('POST', '/auth/login', { phone: cleanPhone(phone), password })
      return (await begin(found, password)).schools
    },
    async acceptInvite(code, phone, password) {
      const found = await request<Login>('POST', '/auth/accept-invite', { code: code.trim().toUpperCase(), phone: cleanPhone(phone), password })
      const { currentSchoolId, schools } = await begin(found, password)
      const schoolId = currentSchoolId ?? schools[0]?.schoolId
      if (!schoolId) throw new ApiError('Your invite is accepted. Sign in now.', 0)
      return enterSchool(schoolId)
    },
    async changePassword(currentPassword, newPassword) {
      await keep(await send<Login>('POST', '/auth/change-password', { currentPassword, newPassword }))
    },
    async signOut() {
      // Leave this phone even with no network. The login then ends by itself.
      await send('POST', '/auth/logout').catch(() => {})
      await keep(null)
    },
    onNewPassword(show) {
      showNewPassword = show
      return () => { showNewPassword = () => {} }
    },
    onSignedOut(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  }
}

export const cleanPhone = (phone: string) => phone.replace(/[\s()-]/g, '')

function withTheme<T>(found: WithTheme<T>) {
  const { primary, accent } = found.theme ?? PORTAL
  return { ...found, theme: { primary, accent } } as T
}
const toSchool = (found: BackendSchool) => withTheme<School>({ ...found, address: found.address ?? '' })

export function fromBase64(base64: string, name: string, type: string): Blob {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
  return Platform.OS === 'web' ? new Blob([bytes], { type }) : toUpload(name, type, async () => bytes)
}

/** On a phone, Expo's fetch cannot send a file by its uri. It reads anything that has bytes(). */
export const toUpload = (name: string, type: string, bytes: () => Promise<Uint8Array>) => ({ name, type, bytes }) as unknown as Blob
