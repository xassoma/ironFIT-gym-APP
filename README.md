# ironFIT

**A strength training log that works offline.** Type the weight you want on the bar and see exactly which plates go on each side, log your sets, and get told the moment you hit a new personal record.

**[Open the live demo →](https://xassoma.github.io/ironFIT-gym-APP/)**

![ironFIT showing a barbell loaded to 142.5 kg](docs/screenshot.png)

## What it does

- **Plate calculator.** Draws the loaded barbell in competition plate colours and lists the plates per side. Warns when a weight can't be made with standard plates.
- **Session log.** Add sets as you finish them, then save the session.
- **Personal records.** Estimated one-rep max per lift (Epley formula), with a notification when a session beats your previous best.
- **Weekly volume.** Kilograms moved per week over the last eight weeks.
- **Private by default.** Everything is stored in your browser (`localStorage`); there is no account and no server.

## Stack

React 19 · TypeScript · Vite · Vitest · plain CSS · hand-drawn SVG · GitHub Actions + GitHub Pages

## How it is built

All training maths lives in [`src/lib/lift.ts`](src/lib/lift.ts) as pure functions, separate from the UI, and is covered by unit tests in [`src/lib/lift.test.ts`](src/lib/lift.test.ts):

| Function | What it does |
| --- | --- |
| `platesPerSide` | Greedy plate loading (optimal for the canonical competition plate set), returning any leftover that can't be loaded |
| `estimate1RM` | Epley estimate, `w × (1 + reps / 30)`; a single is its own max |
| `isNewPR` | Compares a new session to every earlier one for the same lift |
| `weeklyVolume` | Buckets sessions into Monday-based weeks |

Every push to `main` runs the tests, builds, and deploys to GitHub Pages ([workflow](.github/workflows/deploy.yml)).

## Run it locally

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # unit tests
```

## Roadmap

- Export and import history as JSON
- Per-lift progress chart
- Installable PWA with an app icon
