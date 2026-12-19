# Building and reviewing the film

Run commands from this repository's root. Node.js 24 with npm 11, Python 3 and a WebGL 2 browser are sufficient for the website. No service credentials, source deck, other checkout, prebuilt app bundle or voice model is needed. [Story editing guide](docs/EDITING.md) · [Sources and notices](NOTICES.md)

## Static site

```sh
npm ci
npm run build
npm run preview
```

`npm start` combines the last two commands. Open <http://127.0.0.1:8250/a-very-fusion-christmas/>. Use HTTP, not `file://`. This is a loopback server, not a public host. To test another port, serve `dist/` there and set `PREVIEW_URL` for the review process to the complete project URL, including the trailing slash.

The root npm workspace installs Three.js and both simulators. Each app keeps its own Vite/TypeScript version; both use a relative Vite base. App B bundles its heatmap worker and Latin WOFF2 fonts locally. `npm run dev -w apps/a` or `npm run dev -w apps/b` runs one app in isolation. To update locks without baking in a machine-specific registry, use `npm install --package-lock-only --omit-lockfile-registry-resolved` at the root or in `tools/`, as appropriate.

[The packager](tools/build.js) stages only browser modules, HTML, CSS, approved audio, simulator builds, Three.js runtime files, licences and the README's opening MP4. The **contents** of `dist/a-very-fusion-christmas/` are the Pages artifact; `index.html` must be at its root. Do not deploy `dist/` as a whole, the source branch, or `node_modules/`. No rewrite, server API, special response headers or build-time site URL is required. Keep asset URLs relative, including the worker, iframes and import map. External references in the results dialog are ordinary links, never dependencies.

[The Pages workflow](.github/workflows/pages.yml) builds from `main` on Ubuntu with Node.js 24, `npm ci` and `npm run build`. It uploads only `dist/a-very-fusion-christmas/` and deploys it to [the film's project site](https://jfhelin.github.io/a-very-fusion-christmas/) through the `github-pages` environment. The approved audio is included; the runner doesn't download models or generate speech. Documentation-only pushes skip deployment. To rebuild manually, run **Actions → Publish the film → Run workflow** on `main`. The Pages source must be **GitHub Actions**.

After deployment, check the workflow's environment link and run `PREVIEW_URL=https://jfhelin.github.io/a-very-fusion-christmas/ npm test` with the review tools installed. A different deployment or fork needs its own project URL.

### Window into the globe (opt-in trial)

Open the [local trial](http://127.0.0.1:8250/a-very-fusion-christmas/?window=1). Before Play, drag to orbit, pinch or scroll to zoom, and try the three sliders. **Twist** simulates turning the phone clockwise for positive angles. The scene turns the other way; buttons and captions stay aligned with the screen. **Recenter** restores the camera and resets the tilt reference without treating a crooked hold as level.

On a supported phone, hold it upright and tap **Motion** to opt in. Only that tap can ask for permission. The camera uses device orientation for parallax, not a camera feed or physical position tracking. A full turn keeps the same framing and tilt reference, even as the browser switches layouts. Near flat, the last reliable roll is held. Tap Motion again or move a slider to return to manual control. Reduced motion keeps automatic movement off. The trial sends no audience counts. A phone needs its own secure browser context (normally HTTPS); the Mac’s loopback address is not a phone link.

The sliders only appear before Play. On phones they fade after three seconds; tap the globe without dragging to bring them back. On desktop, look in the lower left. The sliders brighten when you hover, drag or focus one with the keyboard.

## Audience counts

In the shared [GoatCounter dashboard](https://copilot-ledger.goatcounter.com/), select a date range, filter for `a-very-fusion-christmas` and read the **total hits** for the page and events, not the site's visitor total.

| Page or event | What counts |
| --- | --- |
| `/a-very-fusion-christmas` | The official story page opens, even if the player fails to load. |
| `a-very-fusion-christmas/started` | Audio preparation succeeds and playback starts, including muted playback. |
| `a-very-fusion-christmas/chapter-01-finished` | The last parcel plays through its closing pause. |
| `a-very-fusion-christmas/chapter-02-finished` | Dispatch plays through its closing pause, on either train. |
| `a-very-fusion-christmas/finished` | The final scene ends after all 24 main scenes have played through. The optional replay’s goal can replace the stadium finish. |

Each count is attempted once per page load, not once per person. Reloads count again. Chapters are independent: jumping to Dispatch and watching it all can count for chapter 02, not chapter 01. Each required scene must reach its timed end, including at the four stops. Skips don’t count; you can replay missed scenes and finish again. Playback measures progress, not attention. Blockers, offline use or disabled JavaScript can cause undercounts.

Only the top-level [published story](https://jfhelin.github.io/a-very-fusion-christmas/) sends [cookieless counts](https://www.goatcounter.com/help/pixel). Local builds, forks, embedded apps, Presenter notes and automated reviews are excluded. No third-party script, storage or identifier is used for counting. The requests send fixed paths and an event flag, never the referring URL, page parameters, votes, route, camera movement or simulator activity. Like any web request, they expose network metadata such as IP address and browser headers to [GoatCounter](https://www.goatcounter.com/help/privacy). Playback never waits for a response.

## Production and tests

Install the separate toolchain once with `npm run tools`. This installs the locked review/audio dependencies and Playwright Chromium. `npm run voice` also needs Bash, curl and `shasum`; its first run downloads the pinned Kokoro model (about 310 MiB) from Hugging Face and checks SHA-256 hashes. Inference uses the CPU, Chromium renders the timed effects, and FFmpeg masters the WAVs. These dependencies never ship in the site. The player generates the music live, separately from the voice and effects.

`npm run voice -- --check` regenerates into ignored `output/` without modifying `audio/`. It checks timings and the eleven standalone WAVs exactly, including both vote responses. For `story.wav` and `detour.wav`, it reports one-step 16-bit rounding differences in synthesized samples and fails on larger changes. Different CPU, browser or FFmpeg builds can produce different results. Keep the committed masters for exact playback. `npm run voice` **without** `--check` replaces them.

With the built site running in another terminal, use the narrowest applicable review:

```sh
npm run test:apps             # independent of the server; both Vitest suites
npm test -- --audience        # built site, intercepted counts; no server or live analytics traffic
npm test                      # desktop and touch portrait, full-size apps, results and Presenter
npm test -- --stops           # all four decisions, including narrow phones
npm test -- --menu            # player commands, dismissal and shortcuts on desktop and touch
npm test -- --sound-check     # autoplay allowed/blocked, muted and audible
npm test -- --score-check     # rendered continuity, Silver Cling on both routes, skips and the ending
npm test -- --music           # output/music.mp4: desk stop, tunnel, stadium, blind trial and bill
npm test -- --silver          # output/silver.mp4: stereo excerpts from one no-wait performance
npm test -- --cc-layout       # stable buttons and captions across sizes
npm test -- --transport       # pause, camera input, reduced motion
npm test -- --tilt            # phone permissions, opt-out and two-axis camera frames in both orientations
npm test -- --window          # trial: full turns, screen event order, rotation lock, sliders and motion opt-in
npm test -- --dial            # effort lever travel, hero and decision views at all three stops
npm test -- --sweep           # automatic and manual village lighting, replay and the final sip
npm test -- --cut             # output/directors-cut.mp4: stereo excerpts, including both vote responses
npm test -- --sheets          # desktop/portrait review plus contact sheets in output/
npm test -- --watch           # real-time run through all 24 automatic landings
```

For short narrated review clips use `npm test -- --opening`, `--desk`, `--spacing`, `--trial`, `--lights` or `--finale`, one at a time. After voice generation and the desktop review, `node tools/audition.js` compares pronunciations and `node tools/tunnel-audition.js` compares readings (add `--george` for George). Review outputs are disposable. Don't commit models, generated apps, browser captures, temporary audio, private reference material or downloaded packages.

To refresh the README preview, run `npm test -- --readme` against the current local build. Review the loop and the narrated cut in `output/readme/` through the first question at the station. Copy `opening.webp` to `docs/` and `opening.mp4` to `media/`, then rebuild. Only the MP4 goes to Pages, and the player loads neither file.

## Playback invariants

- The Web Audio clock drives both picture and speech. Pause stops both. Mute shows captions and unmute rejoins the current line. Blocked autoplay must never block Play. Dragging or exploring must not change the playback mode.
- Never seek or restart the music when changing the narration. Keep the globe's musical position on Play, the sign turns clear of music and the final chord free to decay.
- `task` waits for Fast, Advanced or Next (Fast). `effort` waits for Next on the live diagram. `blind` requires a vote even via keyboard and Presenter; testing an app never votes. `benchmark` waits for Next even after the details dialog closes. Keep music alive at all four stops.
- Don't split the tunnel-to-stadium passage or the names-to-bill transition. Keep the blind reveal, dated leaderboard snapshot and production-cost gag separate. Use the existing review shots as evidence, not a substitute for looking at the rendered frames.
