import { fireEvent, screen, waitFor } from '@testing-library/react-native'
import UploadPupils from '../app/classes/[classId]/pupil-upload'
import { server } from '../src/api'
import { pickExcel, saveExcel } from '../src/files'
import { params } from './mock-router'
import { open, teacherOf } from './school'

jest.mock('../src/api', () => jest.requireActual('./mock-api'))
jest.mock('expo-router', () => jest.requireActual('./mock-router'))
jest.mock('../src/files', () => ({ pickExcel: jest.fn(), saveExcel: jest.fn() }))

const row = (number: number, more: object = {}) => ({
  row: number, admissionNo: `00${number}`, firstName: 'Amaka', lastName: `Nwosu ${number}`, gender: 'Female', dateOfBirth: '2017-01-05', alreadyAdded: false, problems: [], ...more,
})
const sent = () => jest.mocked(server.post).mock.calls.map(([path, body]) => [path, (body as FormData).get('confirmCode')])

beforeEach(() => {
  jest.clearAllMocks()
  params.classId = 'c1'
  jest.mocked(pickExcel).mockResolvedValue({ name: 'pupils.xlsx', file: new Blob(['x']) })
})

async function check(preview: object) {
  await open(<UploadPupils />, ['Teacher'], { '/classes': teacherOf() })
  jest.mocked(server.post).mockResolvedValueOnce(preview)
  await fireEvent.press(await screen.findByText('Choose the Excel file'))
  await screen.findByText('Chosen: pupils.xlsx')
  await fireEvent.press(screen.getByText('Check the file'))
  await screen.findByText('3. Save them')
}

test('the teacher sees the pupils, confirms, and only then are they saved', async () => {
  await check({ confirmCode: 'CODE', canSave: true, pupilsToAdd: 2, alreadyAdded: 1, rowsWithProblems: 0, rows: [row(2), row(3), row(4, { alreadyAdded: true })] })

  expect(screen.getByText('Amaka Nwosu 2')).toBeTruthy()
  expect(screen.getAllByText(/Female · Thu 5 Jan 2017/)).toHaveLength(2)
  expect(screen.getByText(/1 pupil in the school already/)).toBeTruthy()
  await fireEvent.press(screen.getByText('Add 2 pupils'))
  expect(sent()).toEqual([['/classes/c1/student-uploads/preview', null]])

  jest.mocked(server.post).mockResolvedValueOnce({ pupilsAdded: 2, alreadyAdded: 1 })
  await fireEvent.press(screen.getByText('Yes, add them'))
  await screen.findByText('2 pupils added to Primary 4.')
  expect(sent()[1]).toEqual(['/classes/c1/student-uploads', 'CODE'])
  expect(screen.queryByText('3. Save them')).toBeNull()
})

test('wrong rows are explained and nothing can be saved', async () => {
  await check({ confirmCode: 'CODE', canSave: false, pupilsToAdd: 1, alreadyAdded: 0, rowsWithProblems: 2, rows: [row(2),
    row(3, { firstName: '', lastName: '', problems: ['MissingFirstName', 'WrongDateOfBirth'] }), row(4, { problems: ['AdmissionNoUsedByAnother'] })] })

  expect(screen.getByText('Row 3: no name')).toBeTruthy()
  expect(screen.getByText(/no first name, the date of birth must be a real day/)).toBeTruthy()
  expect(screen.getByText('another pupil in the school has this admission number')).toBeTruthy()
  expect(screen.queryByText(/^Add \d/)).toBeNull()
})

test('a refusal from the backend is shown, and the file can be tried again', async () => {
  await check({ confirmCode: 'CODE', canSave: true, pupilsToAdd: 1, alreadyAdded: 0, rowsWithProblems: 0, rows: [row(2)] })
  jest.mocked(server.post).mockRejectedValueOnce(new Error('There are no new pupils in this file.'))
  await fireEvent.press(screen.getByText('Add 1 pupil'))
  await fireEvent.press(screen.getByText('Yes, add them'))
  await screen.findByText('There are no new pupils in this file.')
  expect(screen.getByText('Add 1 pupil')).toBeTruthy()
})

test('the template comes from the backend, and a file must be chosen first', async () => {
  await open(<UploadPupils />, ['Teacher'], { '/classes': teacherOf() })
  const bytes = new Uint8Array([1])
  jest.mocked(server.download).mockResolvedValue(bytes)
  await fireEvent.press(await screen.findByText('Download the Excel template'))
  await waitFor(() => expect(saveExcel).toHaveBeenCalledWith(bytes, 'pupils.xlsx'))
  expect(server.download).toHaveBeenCalledWith('/classes/c1/student-template')
  await fireEvent.press(screen.getByText('Check the file'))
  await screen.findByText('Choose the Excel file.')
  expect(server.post).not.toHaveBeenCalled()
})

test('a subject teacher and a parent cannot use it', async () => {
  const page = await open(<UploadPupils />, ['Teacher'], { '/classes': teacherOf('m'), '/subjects': [] })
  await screen.findByText('Only the class teacher can add pupils.')
  await page.unmount()
  await open(<UploadPupils />, ['Parent'], {})
  await screen.findByText('This page is not for your role in the school.')
})
