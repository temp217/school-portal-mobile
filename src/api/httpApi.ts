import { ApiError, type Api, type SchoolSession } from './types'

/** Talks to the .NET backend. The routes are listed in the web app's README.md. */
export function createHttpApi(baseUrl: string): Api {
  // Kept in memory only. The refresh token will go in the phone's secure storage.
  let token: string | null = null

  async function send<T>(method: string, path: string, body?: unknown): Promise<T> {
    const isForm = body instanceof FormData
    let response: Response
    try {
      response = await fetch(baseUrl + path, {
        method,
        credentials: 'include',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
        },
        body: isForm ? body : body ? JSON.stringify(body) : undefined,
      })
    } catch {
      throw new ApiError('Could not reach the server. Check your internet and try again.', 0)
    }
    if (!response.ok) {
      const problem = await response.json().catch(() => null)
      throw new ApiError(problem?.detail ?? problem?.title ?? 'Something went wrong. Try again.', response.status)
    }
    return response.status === 204 ? (undefined as T) : response.json()
  }

  async function startSession(path: string, body: unknown): Promise<SchoolSession> {
    const { accessToken, school } = await send<SchoolSession & { accessToken: string }>('POST', path, body)
    token = accessToken
    return { school }
  }

  const id = encodeURIComponent
  return {
    listMySchools: () => send('GET', '/owner/schools'),
    createSchool: (school) => send('POST', '/owner/schools', school),
    updateTheme: (schoolId, theme) => send('PUT', `/owner/schools/${id(schoolId)}/theme`, theme),
    uploadLogo(schoolId, logo) {
      const form = new FormData()
      // React Native reads the file from its uri. TypeScript only knows the browser's FormData.
      form.append('logo', { uri: logo.uri, name: 'logo.png', type: 'image/png' } as unknown as Blob)
      return send('PUT', `/owner/schools/${id(schoolId)}/logo`, form)
    },
    getBranding: (joinCode) => send('GET', `/branding/${id(joinCode)}`),
    enterSchool: (schoolId) => startSession('/auth/enter-school', { schoolId }),
    signIn: (joinCode, phone, password) => startSession('/auth/sign-in', { joinCode, phone, password }),
  }
}
