import AsyncStorage from '@react-native-async-storage/async-storage'
import { randomUUID } from 'expo-crypto'
import { ApiError, type Api, type School, type SchoolSession } from './types'

const KEY = 'demo-schools'
const owner: Omit<SchoolSession, 'school'> = { userId: 'demo', fullName: 'Demo owner', roles: ['Proprietor'] }

/** Runs the whole flow on the phone, with no backend. */
export function createDemoApi(): Api {
  const load = async (): Promise<School[]> => JSON.parse((await AsyncStorage.getItem(KEY)) ?? '[]')
  const save = (schools: School[]) => AsyncStorage.setItem(KEY, JSON.stringify(schools))

  const find = async (match: (school: School) => boolean) => {
    const school = (await load()).find(match)
    if (!school) throw new ApiError('We could not find that school. Check the code and try again.', 404)
    return school
  }
  const change = async (id: string, part: Partial<School>) => {
    const next = { ...(await find((s) => s.id === id)), ...part }
    await save((await load()).map((s) => (s.id === id ? next : s)))
    return next
  }
  const byCode = (code: string) => find((s) => s.joinCode === code.trim().toUpperCase())

  return {
    listMySchools: load,
    async createSchool(school) {
      const schools = await load()
      const start = school.name.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4).padEnd(4, 'X')
      let joinCode: string
      do joinCode = start + Math.floor(100 + Math.random() * 900)
      while (schools.some((s) => s.joinCode === joinCode))
      const created: School = { ...school, id: randomUUID(), joinCode, logoUrl: null }
      await save([...schools, created])
      return created
    },
    updateTheme: (id, theme) => change(id, { theme }),
    uploadLogo: (id, logo) => change(id, { logoUrl: `data:image/png;base64,${logo.base64}` }),
    async getBranding(code) {
      const { id, name, joinCode, logoUrl, theme } = await byCode(code)
      return { id, name, joinCode, logoUrl, theme }
    },
    enterSchool: async (id) => ({ school: await find((s) => s.id === id), ...owner }),
    signIn: async ({ id }) => ({ school: await find((s) => s.id === id), ...owner }),
  }
}
