import { useEffect, useMemo, useState } from 'react'
import {
  bestSet,
  isNewPR,
  personalRecords,
  platesPerSide,
  sampleSessions,
  sessionVolume,
  weeklyVolume,
  type LiftSet,
  type Plate,
  type Session,
} from './lib/lift'

const STORAGE_KEY = 'ironfit.sessions.v1'
const LIFTS = ['Squat', 'Bench press', 'Deadlift', 'Overhead press', 'Barbell row']
const today = () => new Date().toISOString().slice(0, 10)
const kg = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(n * 10 === Math.round(n * 10) ? 1 : 2)} kg`

function loadSessions(): Session[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
  } catch {
    return []
  }
}

export default function App() {
  const [sessions, setSessions] = useState<Session[]>(loadSessions)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions)), [sessions])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(t)
  }, [toast])

  const save = (s: Session) => {
    const pr = isNewPR(sessions, s)
    setSessions((prev) => [...prev, s])
    setToast(pr ? `New record on ${s.exercise.toLowerCase()}: ${kg(bestSet(s)!.e1rm)} estimated max` : `Saved ${s.exercise.toLowerCase()}`)
  }

  return (
    <>
      <header className="top">
        <span className="wordmark">ironFIT</span>
        <span className="top-note">Training log · works offline, stored on this device</span>
      </header>
      <main>
        <BarLoader />
        <div className="grid">
          <LogForm onSave={save} />
          <Records sessions={sessions} />
        </div>
        <VolumeChart sessions={sessions} />
        <History sessions={sessions} onDelete={(id) => setSessions((p) => p.filter((s) => s.id !== id))} onSample={() => setSessions(sampleSessions(today()))} />
      </main>
      <footer className="foot">
        Built with React, TypeScript and Vite. Estimated max uses the Epley formula.{' '}
        <a href="https://github.com/xassoma/ironFIT-gym-APP">Source on GitHub</a>
      </footer>
      <div className={`toast ${toast ? 'show' : ''}`} role="status" aria-live="polite">
        {toast}
      </div>
    </>
  )
}

/* ---------- Plate loader: the hero ---------- */

const PLATE_LOOK: Record<Plate, { h: number; w: number; cls: string }> = {
  25: { h: 220, w: 30, cls: 'p25' },
  20: { h: 220, w: 26, cls: 'p20' },
  15: { h: 196, w: 22, cls: 'p15' },
  10: { h: 172, w: 18, cls: 'p10' },
  5: { h: 128, w: 16, cls: 'p5' },
  2.5: { h: 104, w: 13, cls: 'p2' },
  1.25: { h: 88, w: 10, cls: 'p1' },
}

function BarLoader() {
  const [target, setTarget] = useState(142.5)
  const { plates, leftover } = platesPerSide(target)

  const side = (dir: 1 | -1) => {
    let x = 0
    return plates.map((p, i) => {
      const { h, w, cls } = PLATE_LOOK[p]
      const px = dir === 1 ? 604 + x : 196 - x - w
      x += w + 2
      return <rect key={`${dir}-${i}`} className={`plate ${cls}`} x={px} y={130 - h / 2} width={w} height={h} rx={3} style={{ animationDelay: `${i * 40}ms` }} />
    })
  }

  return (
    <section className="loader" aria-labelledby="loader-title">
      <div className="loader-copy">
        <h1 id="loader-title" className="sr-only">
          Plate calculator
        </h1>
        <label className="target">
          <input
            type="number"
            inputMode="decimal"
            min={20}
            max={500}
            step={2.5}
            value={target}
            onChange={(e) => setTarget(Number(e.target.value))}
            aria-label="Weight on the bar in kilograms"
          />
          <span>kg on the bar</span>
        </label>
        <p className="loader-read">
          {plates.length === 0 ? 'Empty 20 kg bar.' : `Per side: ${plates.join(' + ')}.`}
          {leftover > 0 && ` ${kg(leftover)} can't be loaded with standard plates.`}
        </p>
        <div className="nudge">
          {[-5, -2.5, 2.5, 5].map((d) => (
            <button key={d} type="button" onClick={() => setTarget((t) => Math.max(20, t + d))}>
              {d > 0 ? `+${d}` : d}
            </button>
          ))}
        </div>
      </div>
      <svg className="bar" viewBox="0 0 800 260" role="img" aria-label={`Barbell loaded to ${target} kilograms`}>
        <rect className="shaft" x="200" y="125" width="400" height="10" rx="5" />
        <rect className="sleeve" x="30" y="120" width="172" height="20" rx="4" />
        <rect className="sleeve" x="598" y="120" width="172" height="20" rx="4" />
        <rect className="collar" x="190" y="110" width="12" height="40" rx="2" />
        <rect className="collar" x="598" y="110" width="12" height="40" rx="2" />
        <g key={target}>
          {side(-1)}
          {side(1)}
        </g>
      </svg>
    </section>
  )
}

/* ---------- Logging ---------- */

function LogForm({ onSave }: { onSave: (s: Session) => void }) {
  const [exercise, setExercise] = useState(LIFTS[0])
  const [date, setDate] = useState(today())
  const [weight, setWeight] = useState(60)
  const [reps, setReps] = useState(5)
  const [sets, setSets] = useState<LiftSet[]>([])

  const addSet = () => weight > 0 && reps > 0 && setSets((s) => [...s, { weight, reps }])
  const finish = () => {
    if (!sets.length) return
    onSave({ id: crypto.randomUUID(), date, exercise, sets })
    setSets([])
  }

  return (
    <section className="panel" aria-labelledby="log-title">
      <h2 id="log-title">Log a session</h2>
      <div className="row">
        <label>
          Lift
          <input list="lifts" value={exercise} onChange={(e) => setExercise(e.target.value)} />
          <datalist id="lifts">
            {LIFTS.map((l) => (
              <option key={l} value={l} />
            ))}
          </datalist>
        </label>
        <label>
          Date
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      <div className="row">
        <label>
          Weight (kg)
          <input type="number" step={2.5} min={0} value={weight} onChange={(e) => setWeight(Number(e.target.value))} />
        </label>
        <label>
          Reps
          <input type="number" min={1} value={reps} onChange={(e) => setReps(Number(e.target.value))} />
        </label>
        <button type="button" className="ghost" onClick={addSet}>
          Add set
        </button>
      </div>
      {sets.length > 0 ? (
        <ol className="sets">
          {sets.map((s, i) => (
            <li key={i}>
              {kg(s.weight)} × {s.reps}
              <button type="button" aria-label={`Remove set ${i + 1}`} onClick={() => setSets((all) => all.filter((_, j) => j !== i))}>
                ×
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <p className="hint">Add each set as you finish it, then save the session.</p>
      )}
      <button type="button" className="primary" disabled={!sets.length} onClick={finish}>
        Save session
      </button>
    </section>
  )
}

/* ---------- Records ---------- */

function Records({ sessions }: { sessions: Session[] }) {
  const prs = useMemo(() => [...personalRecords(sessions)].sort((a, b) => b[1].e1rm - a[1].e1rm), [sessions])
  return (
    <section className="panel records" aria-labelledby="pr-title">
      <h2 id="pr-title">Personal records</h2>
      {prs.length === 0 ? (
        <p className="hint">Your best estimated max for each lift shows up here after the first session.</p>
      ) : (
        <ul>
          {prs.map(([lift, r]) => (
            <li key={lift}>
              <span className="lift">{lift}</span>
              <span className="e1rm">{kg(r.e1rm)}</span>
              <span className="from">
                from {kg(r.set.weight)} × {r.set.reps} on {r.date}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/* ---------- Weekly volume ---------- */

function VolumeChart({ sessions }: { sessions: Session[] }) {
  const weeks = useMemo(() => weeklyVolume(sessions, today(), 8), [sessions])
  const max = Math.max(1, ...weeks.map((w) => w.volume))
  return (
    <section className="panel chart" aria-labelledby="vol-title">
      <h2 id="vol-title">Weekly volume</h2>
      <p className="hint">Total kilograms moved (weight × reps) per week, last eight weeks.</p>
      <div className="bars">
        {weeks.map((w) => (
          <div key={w.week} className="bar-col" title={`Week of ${w.week}: ${w.volume.toLocaleString()} kg`}>
            <span className="bar-val">{w.volume ? `${(w.volume / 1000).toFixed(1)}t` : ''}</span>
            <span className="bar-fill" style={{ height: `${(w.volume / max) * 100}%` }} />
            <span className="bar-lbl">{w.week.slice(5).replace('-', '/')}</span>
          </div>
        ))}
      </div>
    </section>
  )
}

/* ---------- History ---------- */

function History({ sessions, onDelete, onSample }: { sessions: Session[]; onDelete: (id: string) => void; onSample: () => void }) {
  const sorted = [...sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12)
  return (
    <section className="panel" aria-labelledby="hist-title">
      <h2 id="hist-title">Recent sessions</h2>
      {sorted.length === 0 ? (
        <div className="empty">
          <p>No sessions yet. Log your first one above, or load six weeks of sample training to look around.</p>
          <button type="button" className="ghost" onClick={onSample}>
            Load sample training
          </button>
        </div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Lift</th>
              <th>Sets</th>
              <th className="num">Volume</th>
              <th>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((s) => (
              <tr key={s.id}>
                <td>{s.date}</td>
                <td>{s.exercise}</td>
                <td>{s.sets.map((x) => `${x.weight}×${x.reps}`).join(', ')}</td>
                <td className="num">{kg(sessionVolume(s))}</td>
                <td>
                  <button type="button" className="link" onClick={() => onDelete(s.id)} aria-label={`Delete ${s.exercise} on ${s.date}`}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
