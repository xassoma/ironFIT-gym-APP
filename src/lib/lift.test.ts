import { describe, expect, it } from 'vitest'
import { estimate1RM, isNewPR, personalRecords, platesPerSide, sampleSessions, weekStart, weeklyVolume, type Session } from './lift'

const s = (date: string, exercise: string, sets: [number, number][]): Session => ({
  id: date + exercise,
  date,
  exercise,
  sets: sets.map(([weight, reps]) => ({ weight, reps })),
})

describe('estimate1RM', () => {
  it('returns the weight itself for a single', () => expect(estimate1RM(140, 1)).toBe(140))
  it('applies Epley for multiple reps', () => expect(estimate1RM(100, 5)).toBe(116.7))
  it('ignores empty sets', () => expect(estimate1RM(0, 5)).toBe(0))
})

describe('platesPerSide', () => {
  it('loads 100 kg as 25 + 15 per side', () => expect(platesPerSide(100).plates).toEqual([25, 15]))
  it('handles fractional plates', () => expect(platesPerSide(62.5).plates).toEqual([20, 1.25]))
  it('reports weight that cannot be made', () => expect(platesPerSide(21).leftover).toBe(1))
  it('returns an empty bar at bar weight', () => expect(platesPerSide(20).plates).toEqual([]))
})

describe('records', () => {
  const history = [s('2026-11-02', 'Squat', [[100, 5]]), s('2026-11-09', 'Squat', [[110, 3]])]
  it('keeps the best estimated max per lift', () => {
    expect(personalRecords(history).get('Squat')?.date).toBe('2026-11-09')
  })
  it('flags a new PR only when it beats history', () => {
    expect(isNewPR(history, s('2026-11-16', 'Squat', [[125, 1]]))).toBe(true)
    expect(isNewPR(history, s('2026-11-16', 'Squat', [[100, 3]]))).toBe(false)
  })
})

describe('weekly volume', () => {
  it('starts weeks on Monday', () => expect(weekStart('2026-12-04')).toBe('2026-11-30'))
  it('buckets sessions by week', () => {
    const v = weeklyVolume([s('2026-12-01', 'Bench', [[80, 5]]), s('2026-11-24', 'Bench', [[80, 5]])], '2026-12-04', 2)
    expect(v).toEqual([
      { week: '2026-11-23', volume: 400 },
      { week: '2026-11-30', volume: 400 },
    ])
  })
  it('sample data lands inside the chart window', () => {
    const v = weeklyVolume(sampleSessions('2026-12-04'), '2026-12-04', 6)
    expect(v.every((w) => w.volume > 0)).toBe(true)
  })
})
