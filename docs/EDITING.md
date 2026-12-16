# Editing the story

The film runs in the browser, not in a video file. Start at the [chapter list](../src/book.js). A **landing** is a playable beat with an ID, title and time range. Eight chapters contain 24 automatic landings and two optional ones (`pass` and `goal`). Use **?** to jump to the chapter you are working on and **V** to check the Presenter copy.

## Find the right source

| Chapter | Story and picture |
| --- | --- |
| 01 · The last parcel | [Opening reading](../tools/lines.js), [final pickups](../tools/heart.js), [station and queue](../src/opening.js). Keep the pullback on “one?” and check every parcel label. |
| 02 · Dispatch | [Spoken cues](../tools/reading.mjs) from `rename` to `release`; [workshops](../src/opening.js). `send` is the Fast reading; `alternate` in `heart.js` is the Advanced one. Both must fit the same shot. |
| 03 · Inside the desk | `question` through `steps` in `reading.mjs`; [gauges, effort dial and decision diagram](../src/routing.js). Only Football simulator + High shows the observed Cascade run. Other `examples` are illustrations, not live classifications. Keep model names off the desk. |
| 04 · Three routes | `single` through `tunnel` in `reading.mjs`; `routeRide` in `routing.js`. The [junction](../src/junction.js) throws the points on the clunk in `foley.mjs`, before the two possible outcomes are named. The cheer in [tunnel.js](../tools/tunnel.js) interrupts Santa; `heartA` is the final question before the stadium. |
| 05 · Boxing Day | From here on, the readings are in `ending` in `book.js`. [The match](../src/stadium.js) includes a separate optional first-contact replay. The stadium voice is mixed onto the end of `story.wav`. |
| 06 · Blind trial | [Comparison](../src/comparison.js), [App A](../apps/a), [App B](../apps/b), and [reactions, names and prices](../src/takes.js). The vote selects `credits.wav` or `credits-b.wav` and its own cue sheet, not another landing. The same junction prints the tickets and turns the badges for B's actual run, even if the viewer tried Accept earlier. |
| 07 · A season | [Snapshot data and tabs](../src/season.js), [boards](../src/finale.js) and [source links](../index.html). Update dates, spoken claims, costs, labels and review expectations together. Don't mix credits, per-task API cost and full-run cost. |
| 08 · The lights | [Village and confession](../src/finale.js). `illuminate` in `player.js` drives the desk dial and the three circuits together. A manual choice holds until the train clears; Replay restores the timed sweep. `sipTail` in [sound.js](../src/sound.js) reserves the close-up in `opening.js`. Keep `production` in `book.js` and the silent `signTurn` between “yours” and the greeting. |

## Change a line

1. For example, edit the text of `sim` in `tools/reading.mjs` but keep its ID. Each row contains an ID, words and a gap in seconds **after** the line. The matching `first` cue and `lead` in `src/book.js` place the camera cut **before** the line. `rests` in `tools/heart.js` adds selected pauses **before** cues, without slowing speech.
2. Check what's actually heard. The first six lines of `tools/lines.js` supply the opening. The last two are from the audition, not the film. `experienced`, `check` and `elves` are replaced in `tools/heart.js`. `src/takes.js` maps final text to pronunciation overrides; change the written line and its phonemes together. The tunnel pickup uses its own phonemes, start and caption range. When changing its length, adjust the matching `timings.tunnel` boundaries.
3. For chapters 05–08, a plain string in `ending` gets a 0.36-second gap; `[text, gap]` overrides it. The last number on a landing is its extra visual tail. Keep the finale's `signTurn.greeting` gap. `src/player.js` formats spoken numbers for captions and Presenter. Edit displayed labels in the scene too; they aren't read automatically from the script.
4. Run `npm run tools` once, then `npm run voice` from the root. This rebuilds the reading, timed effects, alternate route and timings and replaces the tracked masters **after** the mix finishes. Never hand-edit `audio/times.json`. Run `npm run build`, reload the [preview](http://127.0.0.1:8250/a-very-fusion-christmas/) with `npm run preview` running, and inspect the line and its neighbors, with sound and muted. Commit the edited source, affected WAVs and timing file together.

For a picture-only edit, skip voice generation. Run `npm run build` after changes: the preview serves a static copy, not your working files.

The violet box with the turquoise ribbon is `simulatorParcel` in [world.js](../src/world.js). Check its open and closed poses in the queue, courier’s hands, desk, junction, tunnel, stadium and homecoming. The lid and ball move separately. Keep the reverse of the name badges and both tickets hidden before the vote, even from behind the set.

## Retiming or adding a shot

- `tools/reading.mjs` creates the base narration. `tools/heart.js` applies pickups, moves cues and renders the [timed effects](../tools/foley.mjs) for chapters 01–05. Keep the background music out of both `story.wav` and `detour.wav`. Later effects play live.
- [The score](../src/sound.js) starts on the globe. `soundtrack` keeps one beat count through the stops, detours and replays; `cue` changes the arrangement and lowers the volume under speech. Music-only edits need a site build, not voice regeneration. Check `npm test -- --score-check` and listen to `output/music.mp4` from `npm test -- --music`. Review clips render one performance over the whole edit; the exact notes under a line depend on how long the viewer waits.
- **Silver Cling** is synthesized once in stereo at 48 kHz. Its high D opens the globe. `answers` lists the few places that can answer it; `bellOpening` looks for a compatible beat in the speech gap, preferring D and requiring a shared tone for late strikes. It can leave the gap empty. Keep the bell out of `stageSound` and the WAVs. `npm test -- --silver` renders the full no-wait score before cutting a stereo listening reel, so the excerpts retain their original harmony.
- Use `entry.marks` (named seconds) or `entry.cues` (start/end pairs) to align movements with words. Check the named references in the effects and the scene before renaming a cue. Leave enough room for the previous sentence to finish. Five 1.2-second breaths are in the continuous mix, including the one **before** the tunnel. Later breaths use the player clock. `goal` is an alternative path, not an extra automatic chapter.
- For a new landing, add its unique ID to `book.js`, give it a spoken cue or clip, and update [stage dispatch](../src/stage.js), the relevant scene, [navigation and actions](../src/player.js), sound and [review shots](../tools/review.js). Check `nextIndex`, Back, chapter jumps and optional branches. Keep the checkpoint contracts in the [build guide](../AGENTS.md).
- Check both the wide and portrait camera paths. Play through cuts at normal speed as well as inspecting stills. A label can fit on a keyframe and still cross the buttons in motion.
