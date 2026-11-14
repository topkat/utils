import { dateFormatted, getDateAsInt, dateArray, getDateAsObject, getDateAsInt12, isDateIntOrStringValid, addDays, getDuration, getMonthAsInt, getTimeAsInt } from './date-utils'

describe('dateFormatted', () => {
  it('should format a YYYY-MM-DD string with default separator', () => {
    expect(dateFormatted('2023-05-15')).toBe('15/05/2023')
  })

  it('should format a YYYY-MM-DD string with custom separator', () => {
    expect(dateFormatted('2023-05-15', '-')).toBe('15-05-2023')
    expect(dateFormatted('2023-05-15', '.')).toBe('15.05.2023')
  })

  it('should format a dateInt8 string', () => {
    expect(dateFormatted('20230515')).toBe('15/05/2023')
  })

  it('should format a dateInt8 number', () => {
    expect(dateFormatted(20230515)).toBe('15/05/2023')
  })

  it('should format an ISO date string', () => {
    expect(dateFormatted('2023-05-15T10:30:00.000Z')).toBe('15/05/2023')
  })

  it('should format a Date object', () => {
    const date = new Date(Date.UTC(2023, 4, 15)) // May 15 2023
    expect(dateFormatted(date)).toBe('15/05/2023')
  })

  it('should format a DD/MM/YYYY string', () => {
    expect(dateFormatted('15/05/2023')).toBe('15/05/2023')
  })

  it('should handle single-digit day and month in YYYY-MM-DD', () => {
    expect(dateFormatted('2023-01-05')).toBe('05/01/2023')
  })

  it('should handle end-of-year dates', () => {
    expect(dateFormatted('2023-12-31')).toBe('31/12/2023')
  })

  it('should handle start-of-year dates', () => {
    expect(dateFormatted('2023-01-01')).toBe('01/01/2023')
  })
})

describe('getDateAsInt', () => {
  it('should convert YYYY-MM-DD string to dateInt8', () => {
    expect(getDateAsInt('2023-05-15')).toBe('20230515')
  })

  it('should convert YYYY-MM-DD with single digits', () => {
    expect(getDateAsInt('2023-01-05')).toBe('20230105')
  })

  it('should convert dateInt8 number', () => {
    expect(getDateAsInt(20230515)).toBe('20230515')
  })

  it('should convert dateInt8 string', () => {
    expect(getDateAsInt('20230515')).toBe('20230515')
  })

  it('should convert DD/MM/YYYY format', () => {
    expect(getDateAsInt('15/05/2023')).toBe('20230515')
  })

  it('should convert a Date object', () => {
    const date = new Date(Date.UTC(2023, 4, 15, 10, 30))
    expect(getDateAsInt(date)).toBe('20230515')
  })

  it('should convert an ISO string', () => {
    expect(getDateAsInt('2023-05-15T10:30:00.000Z')).toBe('20230515')
  })

  it('should include hours and minutes when requested', () => {
    const date = new Date(Date.UTC(2023, 4, 15, 10, 30))
    expect(getDateAsInt(date, false, true)).toBe('202305151030')
  })
})

describe('dateArray', () => {
  it('should return [DD, MM, YYYY] from YYYY-MM-DD string', () => {
    expect(dateArray('2023-05-15')).toEqual(['15', '05', '2023'])
  })

  it('should return [DD, MM, YYYY] from dateInt8', () => {
    expect(dateArray(20230515)).toEqual(['15', '05', '2023'])
  })
})

describe('getDateAsInt12', () => {
  it('should return 12-digit int string from YYYY-MM-DD', () => {
    const result = getDateAsInt12('2023-05-15')
    expect(result).toHaveLength(12)
    expect(result.substring(0, 8)).toBe('20230515')
  })
})

describe('isDateIntOrStringValid', () => {
  it('should accept valid date ints of every length', () => {
    expect(isDateIntOrStringValid(2024)).toBe(true)
    expect(isDateIntOrStringValid('202405')).toBe(true)
    expect(isDateIntOrStringValid(20240515)).toBe(true)
    expect(isDateIntOrStringValid('202405151030')).toBe(true)
    expect(isDateIntOrStringValid('20240515103045123')).toBe(true)
  })

  it('should reject out of range values without outputAnError (issue #4)', () => {
    expect(isDateIntOrStringValid(20241399)).toBe(false) // day 99
    expect(isDateIntOrStringValid(20240000)).toBe(false) // month 00
    expect(isDateIntOrStringValid('202405152460')).toBe(false) // 24:60
  })

  it('should reject strings that only have the length of a date int (issue #4)', () => {
    expect(isDateIntOrStringValid('2023-05-15')).toBe(false)
    expect(isDateIntOrStringValid('20235-15')).toBe(false)
    expect(isDateIntOrStringValid('2023-05-15T10:00Z')).toBe(false)
  })

  it('should throw when outputAnError is set', () => {
    expect(() => isDateIntOrStringValid(20241399, true)).toThrow()
    expect(() => isDateIntOrStringValid('2023-05-15', true)).toThrow()
    expect(isDateIntOrStringValid(20240515, true)).toBe(true)
  })
})

describe('YYYY-MM-DD strings in date helpers (issue #4)', () => {
  it('getDateAsObject should parse YYYY-MM-DD', () => {
    expect(getDateAsObject('2023-05-15').toISOString()).toBe('2023-05-15T00:00:00.000Z')
  })

  it('addDays should accept YYYY-MM-DD', () => {
    expect(addDays('2023-05-15', 1).toISOString()).toBe('2023-05-16T00:00:00.000Z')
  })

  it('getDuration should accept YYYY-MM-DD', () => {
    expect(getDuration('2023-05-15', '2023-05-16')).toEqual([1, 0, 0])
  })

  it('getMonthAsInt should accept YYYY-MM-DD', () => {
    expect(getMonthAsInt('2023-05-15')).toBe(202305)
  })

  it('getDateAsInt should parse a 17 characters ISO string', () => {
    expect(getDateAsInt('2023-05-15T10:00Z')).toBe('20230515')
  })
})

describe('out of range date ints', () => {
  it('getDateAsObject should return an invalid date, not crash on a number', () => {
    expect(isNaN(getDateAsObject(20241399).getTime())).toBe(true)
  })

  it('getDateAsInt should keep throwing when asked to', () => {
    expect(() => getDateAsInt(20241399, true)).toThrow()
  })

  it('getTimeAsInt should still read a bare time', () => {
    expect(getTimeAsInt('0930')).toBe(930)
    expect(getTimeAsInt(202405151030)).toBe(1030)
  })
})
