import { render } from '@testing-library/react-native'
import type { ReactElement } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { server } from '../src/api'
import type { Role } from '../src/api/models'
import type { SchoolSession } from '../src/api/types'
import { SessionProvider } from '../src/session'

/** What the pretend backend answers, by address. An address that is not here answers with an error. */
export type Answers = Record<string, unknown>
export const ME = 'me'

/** Opens a page as somebody with these roles. Each test file mocks '../src/api' and 'expo-router' first. */
export async function open(page: ReactElement, roles: Role[], answers: Answers) {
  const session: SchoolSession = {
    school: { id: 's1', name: 'Hope School', address: '', joinCode: 'ABC123', logoUrl: null, theme: { primary: '#14532d', accent: '#f6bd33' } },
    userId: ME, fullName: 'Ada Obi', roles,
  }
  jest.mocked(server.restore).mockResolvedValue(session)
  jest.mocked(server.get).mockImplementation(async (path: string) => {
    if (!(path in answers)) throw new Error(`No answer for ${path}`)
    return answers[path] as never
  })
  // In the app, the router gives the safe area.
  const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }
  return render(<SafeAreaProvider initialMetrics={metrics}><SessionProvider>{page}</SessionProvider></SafeAreaProvider>)
}

export const teacherOf = (subjectId: string | null = null) => [{
  id: 'c1', name: 'Primary 4', arm: '', subjects: [{ id: 'm', name: 'Maths' }],
  teachers: [{ id: 't1', teacherId: ME, teacherName: 'Ada Obi', subjectId, subjectName: subjectId && 'Maths' }],
}]
export const pupil = {
  id: 'p1', admissionNo: '001', firstName: 'Amaka', lastName: 'Nwosu', dateOfBirth: null, gender: null,
  status: 'Active', classId: 'c1', className: 'Primary 4', cardCode: null,
}
