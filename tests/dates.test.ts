import { dayText, momentText, timeText, today, weeksOf } from '../src/dates'

afterEach(() => { jest.useRealTimers() })

test('a school day is a date in Lagos, one hour ahead of UTC', () => {
  jest.useFakeTimers({ now: new Date('2026-12-31T23:30:00Z') })
  expect(today()).toBe('2027-01-01')
  expect(momentText('2026-12-31T23:05:00Z')).toBe('Today, 12:05 am')
  expect(momentText('2026-12-31T11:00:00Z')).toBe('Thu 31 Dec 2026, 12:00 pm')
})

test('days and times are written for people', () => {
  expect(dayText('2017-01-05')).toBe('Thu 5 Jan 2017')
  expect(timeText('2026-10-05T06:45:00Z')).toBe('7:45 am')
})

test('a month starts on Monday and has every day once', () => {
  const weeks = weeksOf(2028, 1)
  expect(weeks.every((week) => week.length === 7)).toBe(true)
  expect(weeks[0]).toEqual([null, '2028-02-01', '2028-02-02', '2028-02-03', '2028-02-04', '2028-02-05', '2028-02-06'])
  expect(weeks.flat().filter(Boolean)).toHaveLength(29)
})
