# Fieldwork

A React + TypeScript / Vite soccer analysis workspace. No backend or account required.

Install dependencies once with `npm ci` at the repository root, then run these commands from `apps/b`:

```sh
npm run dev
npm test
npm run build
```

## Using the analyzer

The match starts automatically unless reduced motion is enabled. Change either team's shared formation with the formation selector. Enter a seed and press **New match** (or Enter) to restart reproducibly. Players retain their squad numbers across formations.

Use the playback buttons, 0.5x–4x speed controls, or the keyboard-accessible replay slider. The slider covers every recorded tick, not only the recent past. Seeking pauses; Play replays the original future before continuing live. Go Live returns to the furthest recorded tick. The match finishes at 90 minutes.

Spatial analysis provides team, individual-player and in-possession heatmaps for either side. Sigma controls Gaussian smoothing in meters. Export Heatmap downloads a 1680 x 1160 PNG of the current selection and replay time, including seed, sigma and units. Player spotlight includes the full squad selector. Settings toggles player numbers and offside lines. The help dialog explains the rules.

## Requirement-to-code guide

| Requirement | Implementation / evidence |
| --- | --- |
| React + TypeScript, Vite, dark UI | `src/main.tsx`, `src/App.tsx`, `src/styles.css`, `vite.config.ts`. Canvas pitch, custom team crests, responsive dashboard, live statistics and event feed. |
| 22 players, ball, three formations | `createMatch()` and `anchors()` in `src/simulation.ts`. Each side has one goalkeeper plus ten outfield players in 4-3-3, 4-4-2 or 3-5-2. |
| Role / ball / possession reactions | `planMovement()` selects role-specific home positions, possession-dependent advancement, the two nearest defensive pressers and goalkeeper ball tracking. |
| Fixed 60 Hz simulation, separate smooth rendering | `DT`, `step()` and `FixedClock` in `src/simulation.ts`. The animation effect in `src/App.tsx` advances fixed ticks and sends the accumulator fraction to `drawPitch()` in `src/Pitch.ts` for interpolation. Rendering never changes simulation decisions. |
| Seeded determinism | `hash()` and `random()` in `src/simulation.ts`. The entire RNG state is part of `State`; no simulation decisions use wall time or `Math.random()`. Same seed **and formation** produce identical matches. |
| Real pitch, speed, acceleration and distance | `PITCH`, `MAX_SPEED`, `MAX_ACCELERATION`, `planMovement()`, `bounds()` and `step()` in `src/simulation.ts`. All coordinates are meters, velocity is m/s, acceleration is m/s², and distance accumulates actual movement each fixed tick. |
| No overlaps, no out-of-bounds players | `pathSeparation()` reserves collision-free synchronized trajectories with a 1.001 m safety margin. `bounds()` restricts endpoints to the pitch or goalkeeper's penalty area. The whole trajectory stays inside the same convex rectangle. |
| Passes and possession changes | `playPass()`, `restart()` and `step()` simulate ball flight, intended recipients, interceptions, challenges and simplified shots/restarts. `possessionPercent()` rounds one side and obtains the other as its complement: always exactly 100, including at kickoff. |
| Correct live offside lines | `offsideLine()` includes every opponent, including the goalkeeper, and selects the ball or second-to-last opponent nearest the goal. The visual line is clamped at halfway, never inside the attacking team's own half. `drawPitch()` renders both teams' lines. |
| Strict Law 11 position conditions | `isOffsidePosition()` uses strict inequalities for the opponents' half, ball and second-to-last opponent in both attack directions. Being level is onside. |
| Position versus offence | `playPass()` snapshots **all** offside-position teammates when the ball is played. `offsideOffence()` separately checks intended receiver or next touch; uninvolved attackers do not cause an offence. Amber pitch rings and Offside Watch display positions separately from the offence event. |
| Gaussian heatmap in meters | `occupancy()` and `gaussian()` in `src/heatmap.ts`. A 53 x 34 spatial grid, 10 Hz simulation-time samples, a separable Gaussian with sigma in meters, and edge-renormalized truncated kernels. Team, player and possession filters feed the same calculation. |
| Frame-rate / playback-independent normalization | Occupancy weights each sample by its actual covered simulation duration and divides by eligible time, selected player count and cell area. Nonempty smoothed density integrates to one over pitch area. Zero elapsed or eligible time gives an explicitly empty heatmap. Color intensity uses a fixed density scale, not a changing frame maximum. |
| PNG export | `exportHeatmap()` in `src/App.tsx` recomputes the selected replay-time density and renders pitch markings plus metadata into a downloadable PNG. |
| Full-history scrub / deterministic continuation | `Replay` stores complete engine keyframes every 300 ticks, including RNG, trajectories, statistics and pass/offside state. Seeking restores a keyframe and advances at most 299 ticks. The live head remains intact, and no heat samples are duplicated during replay. |
| Pause, hidden tabs, 4x, bounded work | `FixedClock.frame()` discards real-time stalls over 100 ms and performs at most 24 ticks per frame. Pause, speed change and `visibilitychange` reset the accumulator, so hidden time never creates a catch-up backlog. Every simulated tick is still processed in order. |
| Heatmap-on rendering performance | `src/heat.worker.ts` computes occupancy and kernels off the main thread. Incremental samples are sent every 500 ms and results transferred back. `drawPitch()` draws a cached texture once per frame. Position-only previous frames avoid cloning full replay state at 240 ticks/s. Device pixel ratio is capped at 2; React statistics refresh at approximately 7 Hz, not every animation frame. The pitch displays measured FPS. |
| Keyboard, focus, reduced motion | Native buttons, selects and sliders; named icon controls; switch states and pressed states; visible `:focus-visible` outlines; a labelled native modal with Escape handling. Reduced-motion preferences disable autoplay and decorative transitions/animations and replace smooth scrolling with instant scrolling. Users can explicitly choose to play. |
| 375–1920 px responsive layout | `src/styles.css` has 650, 920, 1150 and 1500 px breakpoints. The pitch scales without changing meter coordinates. Insight panels and statistics stack on mobile; wider screens use the side-by-side analysis layout. |
| Required unit tests | `src/simulation.test.ts`: deterministic matches and replay, all three formations' speed / acceleration / separation / bounds / goalkeeper invariants, real distance, possession sums, Gaussian normalization, frame-rate / speed independence and bounded scheduling. Both attack directions cover own-half, halfway, level defender, behind/level ball, ahead of both, uninvolved offside position, intended and actual next-touch offences, and all-player pass-time snapshots. `src/heat.worker.test.ts` checks incremental history, replay queries and restart resets. |

### Why the movement constraints hold between ticks

Each three-second plan is a straight segment parameterized by the same smooth quintic ease for all players. The easing has zero velocity and acceleration at both endpoints. Its maximum normalized speed is 1.875 and maximum absolute normalized acceleration is 10 / sqrt(3). Segment length is limited by both the speed and acceleration bounds. This conservative implementation currently reaches approximately 3.90 m/s at maximum displacement, below the requested 9 m/s ceiling.

For every pair, the relative position is also a straight segment under the shared easing. `pathSeparation()` computes its exact closest point over the entire interval, not merely the endpoints. Each new reservation is checked against every already reserved path and every not-yet-planned stationary player. A stationary candidate is therefore always feasible. This avoids post-collision teleportation or velocity clamping that would violate acceleration limits.

### Validation and limitations

Production build and all 24 unit tests pass. A separate complete 90-minute run with the default seed recorded maximum speed 3.8972 m/s, maximum tick-to-tick acceleration 3.9994 m/s² and minimum separation 1.0025 m. The entire run, including checking all player pairs on every tick, took approximately 1.2 seconds on the development machine. A full-match heatmap calculation took approximately 7.6 ms and runs in a worker in the app. These are development-machine measurements, not universal hardware guarantees.

#### Measured browser frame rate (heatmap on)

Measured in headed Google Chrome (macOS, 60 Hz display) against the production build (`npm run build && npx vite preview`), driven by Playwright. Each run enables the heatmap, lets the match run 4 s, then records 6 s of `requestAnimationFrame` intervals plus `longtask` entries.

| Viewport | Speed | Heatmap view | CPU throttle | Mean FPS | p95 frame | Max frame | Long tasks |
|---|---|---|---|---|---|---|---|
| 1920×1080 | 1× / 4× | Whole team | none | 60 | 17.7 ms | 17.8 ms | 0 |
| 375×812 | 1× / 4× | Whole team | none | 60 | 17.7 ms | 17.8 ms | 0 |
| 1920×1080 | 4× | In possession / Player | none | 60 | 17.7 ms | 17.8 ms | 0 |
| All of the above | 1× / 4× | All views | **4× slowdown** | 60 | 17.6 ms | 17.8 ms | 0 |

The in-app FPS readout reported 60 in every run. A trace showed the heat worker using about 3 ms/s and main-thread script outside `requestAnimationFrame` using about 38 ms/s. With the heatmap off, results were the same. The Vite dev server uses React's development build and is much slower, so measure the production build. The same Playwright pass confirmed there is no horizontal overflow at 375, 768, 1280, or 1920 px, and that focused controls show a 2 px solid outline. These results are for one machine; the FPS readout lets you check other devices. Clicking **Export heatmap** downloaded a valid 1680×1160 RGBA PNG.

This is deliberately a simplified tactical simulation, not a full football-rules engine. Teams retain fixed attack directions (no halftime end switch). Players are modeled as points. Possession during ball flight belongs to the passing team until an opponent gains control. Possession heatmaps describe the selected team's players while that team controls possession. Gaussian kernels are truncated at three sigma and edge-renormalized. Replay history is in memory for the current page; the same seed and formation regenerate it after a reload.
