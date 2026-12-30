import { Platform } from 'react-native'
import { PORTAL } from '../theme/Branded'
import { ApiError, type Api, type LogoFile, type School, type SchoolBranding, type SchoolSession } from './types'

/** The backend keeps five colours. This app uses two of them, and works out the rest. */
interface BackendTheme { primary: string; secondary: string; accent: string; background: string; text: string }
type WithTheme<T> = Omit<T, 'theme'> & { theme: BackendTheme | null }
type BackendSchool = Omit<WithTheme<School>, 'address'> & { address: string | null }

interface Membership { schoolId: string; name: string; roles: string[] }
interface Login { accessToken: string; refreshToken: string; currentSchoolId: string | null; schools: Membership[] }
interface Answer<T> { message?: string; data: T; errors?: Record<string, string[]> }

/** Talks to the .NET backend. Every answer is { status, message, data }. */
export function createHttpApi(baseUrl: string): Api {
  // Kept in memory only. The refresh token will go in the phone's secure storage.
  let login: Login | null = null
  let refreshing: Promise<void> | null = null

  async function request<T>(method: string, path: string, body?: unknown, token?: string): Promise<T> {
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
    const answer: Answer<T> | null = await response.json().catch(() => null)
    if (!response.ok || !answer) {
      const field = Object.values(answer?.errors ?? {})[0]?.[0]
      throw new ApiError(field ?? answer?.message ?? 'Something went wrong. Try again.', response.status)
    }
    return answer.data
  }

  /** A refresh token works once, and using it twice ends the login. So everybody waits for the same refresh. */
  function refresh(old: Login) {
    refreshing ??= request<Login>('POST', '/auth/refresh', { refreshToken: old.refreshToken })
      .then(
        (next) => { if (login === old) login = next },
        (problem: ApiError) => {
          if (problem.status === 401 && login === old) login = null
          throw problem
        },
      )
      .finally(() => { refreshing = null })
    return refreshing
  }

  /** A request that needs a login. The access token lasts 15 minutes, so it is renewed when it ends. */
  async function send<T>(method: string, path: string, body?: unknown): Promise<T> {
    const used = login
    if (!used) throw new ApiError('Sign in first.', 401)
    try {
      return await request<T>(method, path, body, used.accessToken)
    } catch (problem) {
      if (!(problem instanceof ApiError) || problem.status !== 401) throw problem
      // Another request may have renewed it already.
      if (login === used) await refresh(used)
      if (!login) throw new ApiError('Sign in again.', 401)
      return request<T>(method, path, body, login.accessToken)
    }
  }

  async function enterSchool(schoolId: string): Promise<SchoolSession> {
    if (login?.currentSchoolId !== schoolId) login = await send<Login>('POST', '/auth/choose-school', { schoolId })
    const school = toSchool(await send<BackendSchool>('GET', '/school'))
    const roles = login?.schools.find((s) => s.schoolId === schoolId)?.roles ?? []
    return { school, canEditBranding: roles.includes('Proprietor') }
  }

  return {
    async listMySchools() {
      const me = await send<{ schools: Membership[] }>('GET', '/auth/me')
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
      form.append('file', toUpload(logo), 'logo.png')
      return toSchool(await send<BackendSchool>('PUT', '/school/logo', form))
    },
    async getBranding(joinCode) {
      return withTheme(await request<WithTheme<SchoolBranding>>('GET', `/branding/${encodeURIComponent(joinCode.trim())}`))
    },
    enterSchool,
    async signIn(school, phone, password) {
      const found = await request<Login>('POST', '/auth/login', { phone: phone.replace(/[\s()-]/g, ''), password })
      if (!found.schools.some((s) => s.schoolId === school.id)) {
        // End the login that was just made. If that fails, it still ends by itself.
        request('POST', '/auth/logout', undefined, found.accessToken).catch(() => {})
        throw new ApiError(`This phone number has no account at ${school.name}.`, 403)
      }
      login = found
      return enterSchool(school.id)
    },
  }
}

function withTheme<T>(found: WithTheme<T>) {
  const { primary, accent } = found.theme ?? PORTAL
  return { ...found, theme: { primary, accent } } as T
}
const toSchool = (found: BackendSchool) => withTheme<School>({ ...found, address: found.address ?? '' })

function toUpload({ base64 }: LogoFile): Blob {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
  if (Platform.OS === 'web') return new Blob([bytes], { type: 'image/png' })
  // On a phone, Expo's fetch cannot send a file by its uri. It reads anything that has bytes().
  return { name: 'logo.png', type: 'image/png', bytes: async () => bytes } as unknown as Blob
}
