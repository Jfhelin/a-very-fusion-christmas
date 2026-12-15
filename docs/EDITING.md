# Editing the story

The film runs in the browser, not in a video file. Start at the [chapter list](../src/book.js). A **landing** is a playable beat with an ID, title and time range. Eight chapters contain 24 automatic landings and two optional ones (`pass` and `goal`). Use **?** to jump to the chapter you are working on and **V** to check the Presenter copy.

## Find the right source

| Chapter | Story and picture |
| --- | --- |
| 01 · The last parcel | [Opening reading](../tools/lines.js), [final pickups](../tools/heart.js), [station and queue](../src/opening.js). Keep the pullback on “one?” and check every parcel label. |
| 02 · Dispatch | [Spoken cues](../tools/reading.mjs) from `rename` to `release`; [workshops](../src/opening.js). `send` is the Fast reading; `alternate` in `heart.js` is the Advanced one. Both must fit the same shot. |
| 03 · Inside the desk | `question` through `steps` in `reading.mjs`; [gauges, effort dial and decision diagram](../src/routing.js). `examples` maps task and effort to a workflow and models. This is an illustration, not a live classifier. |
| 04 · Three routes | `single` through `tunnel` in `reading.mjs`; `routeRide` in `routing.js`. The final question before the stadium is `heartA` in [tunnel.js](../tools/tunnel.js), not the earlier scratch line. |
| 05 · Boxing Day | From here on, the readings are in `ending` in `book.js`. [The match](../src/stadium.js) includes a separate optional first-contact replay. The stadium voice is mixed onto the end of `story.wav`. |
| 06 · Blind trial | [Comparison](../src/comparison.js), [App A](../apps/a), [App B](../apps/b), and [names, prices and phonetics](../src/takes.js). Preserve anonymity until a vote. The demo's credits and the observed Cascade sequence describe one run. |
| 07 · A season | [Snapshot data and tabs](../src/season.js), [boards](../src/finale.js) and [source links](../index.html). Update dates, spoken claims, costs, labels and review expectations together. Don't mix credits, per-task API cost and full-run cost. |
| 08 · The lights | [Village arc and confession](../src/finale.js), `production` in `book.js`, `signTurn` in [sound.js](../src/sound.js), and the two sign faces in `opening.js`. Keep the silent sign turns between “yours” and the greeting. |

## Change a line

1. For example, edit the text of `sim` in `tools/reading.mjs` but keep its ID. Each row contains an ID, words and a gap in seconds **after** the line. The matching `first` cue and `lead` in `src/book.js` place the camera cut **before** the line. `rests` in `tools/heart.js` adds selected pauses **before** cues, without slowing speech.
2. Check what's actually heard. The first six lines of `tools/lines.js` supply the opening. The last two are from the audition, not the film. `experienced`, `check` and `elves` are replaced in `tools/heart.js`. `src/takes.js` maps final text to pronunciation overrides; change the written line and its phonemes together. The tunnel pickup uses its own phonemes, start and caption range. When changing its length, adjust the matching `timings.tunnel` boundaries.
3. For chapters 05–08, a plain string in `ending` gets a 0.36-second gap; `[text, gap]` overrides it. The last number on a landing is its extra visual tail. Keep the finale's `signTurn.greeting` gap. `src/player.js` formats spoken numbers for captions and Presenter. Edit displayed labels in the scene too; they aren't read automatically from the script.
4. Run `npm run tools` once, then `npm run voice` from the root. This rebuilds the entire reading, score, alternate route and timings and replaces the tracked masters **after** the mix finishes. Never hand-edit `audio/times.json`. Run `npm run build`, reload the [preview](http://127.0.0.1:8250/a-very-fusion-christmas/) with `npm run preview` running, and inspect the line and its neighbors, with sound and muted. Commit the edited source, affected WAVs and timing file together.

For a picture-only edit, skip voice generation. Run `npm run build` after changes: the preview serves a static copy, not your working files.

## Retiming or adding a shot

- `tools/reading.mjs` creates the base narration. `tools/heart.js` applies pickups, moves cues, renders [the score](../tools/score.mjs) in an offline audio context and stitches the score into chapters 01–05. `src/sound.js` also synthesizes the prelude, waiting music and later effects live. Changes to a shared motif need an audio rebuild.
- Use `entry.marks` (named seconds) or `entry.cues` (start/end pairs) to align movements with words. Check the named references in the score and the scene before renaming a cue. Leave enough room for the previous sentence to finish. Five 1.2-second breaths are in the continuous mix, including the one **before** the tunnel. Later breaths use the player clock. `goal` is an alternative path, not an extra automatic chapter.
- For a new landing, add its unique ID to `book.js`, give it a spoken cue or clip, and update [stage dispatch](../src/stage.js), the relevant scene, [navigation and actions](../src/player.js), sound and [review shots](../tools/review.js). Check `nextIndex`, Back, chapter jumps and optional branches. Keep the checkpoint contracts in the [build guide](../AGENTS.md).
- Check both the wide and portrait camera paths. Play through cuts at normal speed as well as inspecting stills. A label can fit on a keyframe and still cross the buttons in motion.
