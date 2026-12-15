# Soccer Match Analyzer

React + TypeScript (Vite) match simulator with live offside lines, a Gaussian heatmap and a scrubbable replay.

Install dependencies once with `npm ci` at the repository root, then run these commands from `apps/a`:

```sh
npm run dev        # http://localhost:5173
npm test           # Vitest (47 tests, ~30 s)
npm run build
```

## Layout

| Path | Purpose |
| --- | --- |
| `src/sim/constants.ts` | 105×68 m pitch, 60 Hz, 9 m/s, 4 m/s², 1 m separation |
| `src/sim/simulation.ts` | Deterministic engine (players, ball, passes, possession, offside events) |
| `src/sim/offside.ts` | Pure Law 11 functions (position, line, offence) |
| `src/sim/match.ts` | Recorded history, keyframes, `seek`, `advance` |
| `src/sim/clock.ts` | Fixed-step clock with anti-spiral protection |
| `src/sim/heatmap.ts` | Gaussian heatmap, normalization, timeline checkpoints |
| `src/ui/*`, `src/App.tsx` | Controller, canvas renderer, React panels |

## Design notes

- All sim state is in one `Float64Array`, so snapshot/restore/hash are exact. All randomness comes from a seeded PRNG.
- Position is integrated from velocity and velocity is limited by an acceleration disc and a speed cap. Speed and acceleration can be checked from positions alone.
- A per-step safety projection (walls, pair separation, goalkeeper box) keeps a `corrections === 0` invariant: the constraints are met by the movement limits, not by teleporting.
- Offences are called when the pass is played if the intended receiver is in an offside position. Otherwise they are called on the first touch. The restart is an indirect free kick where the offender stood at pass time.
- Possession percentages are integers: `home = round(100·h/(h+a))`, `away = 100 − home`.
- Heat is normalized by dwell time, so its integral over the pitch is 1 regardless of frame rate or playback speed.
- The clock clamps the frame delta to 0.1 s, caps steps per frame and drops the backlog, does not accumulate while paused, and resets on `visibilitychange`.
- Replay restores a keyframe (every 60 steps) and re-steps without recording, so scrubbing back and resuming equals never scrubbing.
