import { describe, expect, it } from 'vitest'
import { parseCron } from '../utils/cronEngine'
import { replaceCronField } from '../utils/cronFields'

// A fixed "now" and time zone give identical results on every computer
const options = { now: new Date('2026-12-14T00:00:00Z'), timeZone: 'UTC' }

function detailsOf(expression: string, extra = {}) {
  const result = parseCron(expression, { ...options, ...extra })
  if (!result.ok) throw new Error(result.error)
  return result.value
}

describe('parseCron: valid schedules', () => {
  it.each([
    ['* * * * *', 'Every minute.'],
    ['*/15 * * * *', 'Every 15 minutes.'],
    ['30 * * * *', 'At minute 30 of every hour.'],
    ['0 9,17 * * *', 'At 09:00 and 17:00.'],
    ['0 9 * * MON-FRI', 'At 09:00, on Monday through Friday.'],
    ['0 0 1 JAN *', 'At 00:00, on day 1 of the month, in January.'],
    ['0 0 * * 7', 'At 00:00, on Sunday.'],
  ])('describes %s', (expression, sentence) => {
    expect(detailsOf(expression).sentence).toBe(sentence)
  })

  it('returns ten runs in increasing order', () => {
    const runs = detailsOf('*/15 * * * *').runs.map((r) => r.iso)
    expect(runs).toHaveLength(10)
    expect(runs).toEqual([...runs].sort())
    expect(runs[0]).toBe('2026-12-14T00:15:00.000Z')
  })

  it('applies the schedule time zone', () => {
    const { runs } = detailsOf('0 9 * * *', { timeZone: 'Asia/Colombo' })
    expect(runs[0].iso).toBe('2026-12-14T03:30:00.000Z')
  })

  it('finds leap days', () => {
    expect(detailsOf('0 0 29 2 *', { count: 1 }).runs[0].iso).toBe('2028-02-29T00:00:00.000Z')
  })

  it('warns when both day fields are set', () => {
    expect(detailsOf('0 0 13 * 5').warning).toContain('EITHER')
    expect(detailsOf('0 0 13 * *').warning).toBeNull()
  })

  it('breaks the expression into five fields', () => {
    expect(detailsOf('0 9 * * 1-5').fields.map((f) => f.value)).toEqual(['0', '9', '*', '*', '1-5'])
  })
})

describe('parseCron: invalid input', () => {
  it.each([
    '', '* * * *', '* * * * * *', '60 * * * *', '* 24 * * *', '*/0 * * * *',
    '*/90 * * * *', '5-1 * * * *', '0 0 30 2 *', '0 0 * * L', 'hello world a b c',
  ])('rejects "%s" without throwing', (expression) => {
    expect(parseCron(expression, options).ok).toBe(false)
  })
})

describe('replaceCronField', () => {
  it('changes one field and fills missing ones', () => {
    expect(replaceCronField('0 9', 4, '1')).toBe('0 9 * * 1')
  })
})
