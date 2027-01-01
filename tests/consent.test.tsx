import { fireEvent, screen } from '@testing-library/react-native'
import ConsentPage from '../app/consent'
import { server } from '../src/api'
import { open, pupil } from './school'

jest.mock('../src/api', () => jest.requireActual('./mock-api'))
jest.mock('expo-router', () => jest.requireActual('./mock-router'))

beforeEach(() => { jest.clearAllMocks() })

test('a parent agrees for one child, and the other stays as it was', async () => {
  const answers: Record<string, unknown> = {
    '/my-children': [pupil, { ...pupil, id: 'p2', firstName: 'Bayo' }],
    '/students/p1/consent': { consentAt: null }, '/students/p2/consent': { consentAt: null },
  }
  await open(<ConsentPage />, ['Parent'], answers)
  await screen.findByText('What Hope School keeps')
  await screen.findByText('I agree, for Bayo')
  jest.mocked(server.post).mockImplementation(async () => {
    answers['/students/p1/consent'] = { consentAt: '2026-10-05T06:45:00Z' }
    return null as never
  })

  await fireEvent.press(await screen.findByText('I agree, for Amaka'))

  await screen.findByText('You agreed: Mon 5 Oct 2026, 7:45 am.')
  expect(jest.mocked(server.post).mock.calls).toEqual([['/students/p1/consent']])
  expect(screen.queryByText('I agree, for Amaka')).toBeNull()
  expect(screen.getByText('I agree, for Bayo')).toBeTruthy()
})

test('when it cannot be saved, the parent is told and can try again', async () => {
  await open(<ConsentPage />, ['Parent'], { '/my-children': [pupil], '/students/p1/consent': { consentAt: null } })
  jest.mocked(server.post).mockRejectedValueOnce(new Error('Could not reach the server.'))
  await fireEvent.press(await screen.findByText('I agree, for Amaka'))
  await screen.findByText('Could not reach the server.')
  expect(screen.getByText('I agree, for Amaka')).toBeTruthy()
})

test('it is for parents only', async () => {
  await open(<ConsentPage />, ['Teacher'], { '/my-children': [] })
  await screen.findByText('This page is not for your role in the school.')
})
