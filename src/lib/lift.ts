export type LiftSet = { reps: number; weight: number }
export type Session = { id: string; date: string; exercise: string; sets: LiftSet[] }

/** Competition plate sizes in kg, heaviest first. */
export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25] as const
export type Plate = (typeof PLATES)[number]

/** Estimated one-rep max with the Epley formula. A single is its own max. */
export function estimate1RM(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0
  if (reps === 1) return weight
  return Math.round(weight * (1 + reps / 30) * 10) / 10
}

/**
 * Plates to load on EACH side of the bar to reach `target`.
 * Greedy is optimal here because competition plate sizes form a canonical system.
 */
export function platesPerSide(target: number, bar = 20): { plates: Plate[]; leftover: number } {
  let perSide = (target - bar) / 2
  if (perSide <= 0) return { plates: [], leftover: 0 }
  const plates: Plate[] = []
  for (const p of PLATES) {
    while (perSide >= p - 1e-9) {
      plates.push(p)
      perSide -= p
    }
  }
  return { plates, leftover: Math.round(perSide * 2 * 100) / 100 }
}

export function sessionVolume(s: Session): number {
  return s.sets.reduce((sum, x) => sum + x.reps * x.weight, 0)
}

export function bestSet(s: Session): { set: LiftSet; e1rm: number } | null {
  let best: { set: LiftSet; e1rm: number } | null = null
  for (const set of s.sets) {
    const e1rm = estimate1RM(set.weight, set.reps)
    if (!best || e1rm > best.e1rm) best = { set, e1rm }
  }
  return best
}

export type Record = { e1rm: number; date: string; set: LiftSet }

/** Best estimated 1RM per exercise, across every session. */
export function personalRecords(sessions: Session[]): Map<string, Record> {
  const prs = new Map<string, Record>()
  for (const s of sessions) {
    const b = bestSet(s)
    if (!b) continue
    const cur = prs.get(s.exercise)
    if (!cur || b.e1rm > cur.e1rm) prs.set(s.exercise, { e1rm: b.e1rm, date: s.date, set: b.set })
  }
  return prs
}

/** True when `candidate` beats every earlier session of the same exercise. */
export function isNewPR(history: Session[], candidate: Session): boolean {
  const b = bestSet(candidate)
  if (!b) return false
  const prev = personalRecords(history.filter((s) => s.exercise === candidate.exercise)).get(candidate.exercise)
  return !prev || b.e1rm > prev.e1rm
}

/** Monday of the week containing `iso` (YYYY-MM-DD), as YYYY-MM-DD. */
export function weekStart(iso: string): string {
  const d = new Date(iso + 'T00:00:00Z')
  const day = (d.getUTCDay() + 6) % 7
  d.setUTCDate(d.getUTCDate() - day)
  return d.toISOString().slice(0, 10)
}

/** Total volume for each of the last `weeks` weeks ending at `today`, oldest first. */
export function weeklyVolume(sessions: Session[], today: string, weeks = 8): { week: string; volume: number }[] {
  const end = new Date(weekStart(today) + 'T00:00:00Z')
  const out: { week: string; volume: number }[] = []
  for (let i = weeks - 1; i >= 0; i--) {
    const d = new Date(end)
    d.setUTCDate(d.getUTCDate() - i * 7)
    out.push({ week: d.toISOString().slice(0, 10), volume: 0 })
  }
  const index = new Map(out.map((w, i) => [w.week, i]))
  for (const s of sessions) {
    const i = index.get(weekStart(s.date))
    if (i !== undefined) out[i].volume += sessionVolume(s)
  }
  return out
}

/** Four weeks of believable training, so a first-time visitor sees the app working. */
export function sampleSessions(today: string): Session[] {
  const base = new Date(weekStart(today) + 'T00:00:00Z')
  const day = (weeksAgo: number, offset: number) => {
    const d = new Date(base)
    d.setUTCDate(d.getUTCDate() - weeksAgo * 7 + offset)
    return d.toISOString().slice(0, 10)
  }
  const out: Session[] = []
  for (let w = 5; w >= 0; w--) {
    const k = 5 - w
    const add = (offset: number, exercise: string, weight: number, reps: number, n: number) =>
      out.push({
        id: `${exercise}-${w}-${offset}`,
        date: day(w, offset),
        exercise,
        sets: Array.from({ length: n }, () => ({ weight, reps })),
      })
    add(0, 'Squat', 100 + k * 2.5, 5, 3)
    add(0, 'Bench press', 72.5 + k * 1.25, 5, 3)
    add(2, 'Deadlift', 130 + k * 5, 3, 2)
    add(4, 'Overhead press', 45 + k * 1.25, 6, 3)
  }
  return out
}
