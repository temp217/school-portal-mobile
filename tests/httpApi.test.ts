import { cleanPhone, createHttpApi } from '../src/api/httpApi'
import { readLogin, saveLogin } from '../src/api/saved-login'

jest.mock('../src/api/saved-login', () => ({ readLogin: jest.fn(), saveLogin: jest.fn(async () => {}) }))

const OLD = { accessToken: 'old', refreshToken: 'r1', currentSchoolId: 's1' }
const NEW = { accessToken: 'new', refreshToken: 'r2', currentSchoolId: 's1', schools: [], mustChangePassword: false }
const school = { id: 's1', name: 'Hope School', address: null, joinCode: 'ABC123', logoUrl: null, theme: null }
const me = { userId: 'u1', fullName: 'Ada Obi', phone: '', schools: [{ schoolId: 's1', name: 'Hope School', roles: ['Teacher'] }, { schoolId: 's2', name: 'Other', roles: ['Head'] }] }

const answer = (status: number, data: unknown, message = '', errors?: object) =>
  new Response(JSON.stringify({ status: status < 400, message, data, errors }), { status })
const calls: { path: string; token?: string }[] = []
let reply: (path: string, token?: string) => Response

beforeEach(() => {
  calls.length = 0
  jest.mocked(saveLogin).mockClear()
  jest.mocked(readLogin).mockResolvedValue(OLD)
  reply = (path) => answer(200, path === '/school' ? school : path === '/auth/me' ? me : path)
  globalThis.fetch = jest.fn(async (url: string, options: RequestInit) => {
    const path = url.replace('http://api', '')
    const token = (options.headers as Record<string, string>).Authorization?.replace('Bearer ', '')
    calls.push({ path, token })
    return reply(path, token)
  }) as unknown as typeof fetch
})

async function signedIn() {
  const api = createHttpApi('http://api')
  const session = await api.restore()
  calls.length = 0
  return { api, session }
}

test('a saved login opens the school again, with the roles of that school only', async () => {
  const { session } = await signedIn()
  expect(session).toMatchObject({ userId: 'u1', roles: ['Teacher'], school: { name: 'Hope School', address: '' } })
})

test('many requests share one refresh when the login needs renewing', async () => {
  const { api } = await signedIn()
  const plain = reply
  reply = (path, token) => path === '/auth/refresh' ? answer(200, NEW) : token === 'old' ? answer(401, null) : plain(path)

  expect(await Promise.all([api.get('/a'), api.get('/b'), api.get('/c')])).toEqual(['/a', '/b', '/c'])
  expect(calls.filter((call) => call.path === '/auth/refresh')).toHaveLength(1)
  expect(saveLogin).toHaveBeenLastCalledWith(NEW)
})

test('a login that cannot be renewed signs the person out', async () => {
  const { api } = await signedIn()
  const out = jest.fn()
  api.onSignedOut(out)
  reply = () => answer(401, null, 'Log in first.')

  await expect(api.get('/a')).rejects.toMatchObject({ status: 401 })
  expect(out).toHaveBeenCalledTimes(1)
  expect(saveLogin).toHaveBeenLastCalledWith(null)
})

test('no network keeps the login and says so', async () => {
  const { api } = await signedIn()
  reply = () => { throw new TypeError('offline') }

  await expect(api.get('/a')).rejects.toThrow('Could not reach the server')
  expect(saveLogin).not.toHaveBeenCalledWith(null)
})

test("the backend's own words are shown, and the first wrong field before them", async () => {
  const { api } = await signedIn()
  reply = () => answer(409, null, 'This admission number is already used.')
  await expect(api.post('/a', {})).rejects.toThrow('This admission number is already used.')
  reply = () => answer(400, null, 'Some fields are wrong.', { Phone: ['Use a real phone number.'] })
  await expect(api.post('/a', {})).rejects.toThrow('Use a real phone number.')
  reply = () => new Response('<html>', { status: 502 })
  await expect(api.get('/a')).rejects.toThrow('Something went wrong')
})

test('a phone number can be typed with spaces', () => {
  expect(cleanPhone('+234 (801) 234-5678')).toBe('+2348012345678')
})
