import { screen } from '@testing-library/react-native'
import ClassHome from '../app/classes/[classId]/index'
import SchoolHome from '../app/school'
import StudentPage from '../app/students/[studentId]'
import type { Role } from '../src/api/models'
import { params } from './mock-router'
import { open, pupil, teacherOf } from './school'

jest.mock('../src/api', () => jest.requireActual('./mock-api'))
jest.mock('expo-router', () => jest.requireActual('./mock-router'))

beforeEach(() => { Object.assign(params, { classId: 'c1', studentId: 'p1' }) })

const ALL = ['My children', 'Consent', 'Alerts', 'My classes', 'Classes', 'Pupils', 'Gate', 'Notices', 'Invites', 'Staff', 'Terms', 'Subjects', 'Grades', 'History', 'Report card', 'School details']
test.each<[Role, string[]]>([
  ['Parent', ['My children', 'Consent', 'Alerts', 'Notices']],
  ['Teacher', ['My classes', 'Gate', 'Notices', 'Invites']],
  ['Gate', ['Gate', 'Notices']],
  ['Office', ['Classes', 'Pupils', 'Gate', 'Notices']],
  ['Head', ['Classes', 'Pupils', 'Gate', 'Notices', 'Staff', 'Terms', 'Subjects', 'Grades', 'History']],
  ['Proprietor', ['Classes', 'Pupils', 'Gate', 'Notices', 'Invites', 'Staff', 'Terms', 'Grades', 'History', 'Report card', 'School details']],
])('the menu of the %s has only their pages', async (role, expected) => {
  await open(<SchoolHome />, [role], {})
  await screen.findByText('Welcome, Ada Obi')
  expect(ALL.filter((title) => screen.queryByText(title))).toEqual(expected)
})

test('only the class teacher sees the button to add pupils from Excel', async () => {
  const answers = { '/classes/c1/students': [pupil], '/subjects': [] }
  let page = await open(<ClassHome />, ['Teacher'], { ...answers, '/classes': teacherOf() })
  await screen.findByText('Add many from Excel')
  await page.unmount()
  for (const [role, subject] of [['Teacher', 'm'], ['Head', null]] as const) {
    const classes = role === 'Head' ? [{ ...teacherOf()[0], teachers: [] }] : teacherOf(subject)
    page = await open(<ClassHome />, [role], { ...answers, '/classes': classes })
    await screen.findByText('Amaka Nwosu')
    expect(screen.queryByText('Add many from Excel')).toBeNull()
    await page.unmount()
  }
})

test('a parent sees the scores and results only when there is something open', async () => {
  const answers = { '/students/p1': pupil, '/students/p1/photos': [], '/students/p1/results': [], '/students/p1/scores': [] as object[] }
  const page = await open(<StudentPage />, ['Parent'], answers)
  await screen.findByText('Attendance')
  expect(screen.queryByText('Test scores')).toBeNull()
  expect(screen.queryByText('Results')).toBeNull()
  expect(screen.queryByText('Parents')).toBeNull()
  await page.unmount()

  await open(<StudentPage />, ['Parent'], { ...answers, '/students/p1/scores': [{ testId: 't', subject: 'Maths', title: 'Test 1', score: 9, maxScore: 10, comment: null, addedAt: '2026-10-05T06:45:00Z' }] })
  await screen.findByText('Test scores')
  expect(screen.queryByText('Results')).toBeNull()
})
