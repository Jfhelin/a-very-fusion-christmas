# A Very Fusion Christmas

I built *A Very Fusion Christmas* because I wanted to play with 3D generation using GPT-6.3 Astra. Could I turn a PowerPoint presentation into a world you could step inside?

**[Play the story on GitHub Pages](https://jfhelin.github.io/a-very-fusion-christmas/)** · [Watch the opening with sound (8 seconds, MP4)](https://jfhelin.github.io/a-very-fusion-christmas/media/opening.mp4) · [Run it locally](#run-it-locally)

What impressed me most was the 3D world Astra built. In the clip, the camera takes you inside the snow globe. In the story, you can drag to look around, scroll or pinch to zoom, and choose which workshop gets the next parcel.

[![Play the interactive story: the camera moves through a snow globe to Santa and his train at the North Pole Railway](docs/opening.webp)](https://jfhelin.github.io/a-very-fusion-christmas/)

It's Christmas Eve. Santa has one parcel left. Should he give it to his fastest elf? His most experienced? Should a second elf check the work?

**Sorry. Did I say one?**

The camera pulls back. The queue stretches up the hill. Every parcel is a software task, and every elf is a different AI model. Choosing who should handle a single rename is one thing. Now imagine doing it for every task, for thousands of developers.

## From speaker notes to a railway

I started with a PowerPoint deck about GitHub Copilot Fusion. I spent time rewriting the speaker notes to get clear on what I wanted people to take away. Then, in the GitHub Copilot app, Astra and I went through the slides, the notes and the animations together. We looked at what each reveal was trying to explain and turned that sequence into a story.

The railway gave us a way to show the idea: **you choose the effort; Fusion chooses the workflow and the models for each step.** You can look inside the dispatch desk, change the task or the effort, and watch the route change. Later you can try two working football simulators and vote before you find out which model built which.

![The train crosses the village as GitHub Copilot Fusion lights up the hillside](docs/lights.jpg)

## Finding the voice

We auditioned Heart and George from Kokoro on the same opening lines. I picked Heart. We generated the narration locally, tuned tricky pronunciations, and gave the camera time to land before the next sentence. The pause in “Sorry. Did I say one?” became a cue for the camera.

The music box, sleigh bells, train wheels and stadium crowd are all made in code. The globe plays about 2½ seconds of soft music before the story so you can mute. If your browser blocks autoplay, one tap on **Play** starts the music and then the story. Music you’ve already heard counts toward the intro; muting skips the wait and turns on captions. The story never starts on its own.

## What I'd do differently

Fusion is the subject of the film. I chose **GPT-6.3 Astra** myself to help make it. I started with Medium reasoning effort and switched to Extra High when the 3D scenes weren't turning out the way I'd hoped. Those are settings for Astra's reasoning. Three.js draws the world live in your browser.

I switched too early. We spent tokens polishing shots that we later changed or cut altogether. Next time I'd stay on Medium for a rough, narrated version of the whole film. Once the story and timing worked, I'd switch to Extra High for the final camera moves, lighting and sound.

## Run it locally

With Node.js 24, npm and Python 3 installed, run these commands from the repository root:

```sh
npm ci
npm start
```

Open [the local railway](http://127.0.0.1:8250/a-very-fusion-christmas/) in a WebGL 2 browser. The film runs about five and a half minutes, plus four stops for you to choose or explore. Press **M** to mute and show captions, **P** to pause, or **?** for chapters and controls.

Tap **?** to choose a player command, a scene action or a chapter. Tap outside the menu or press **Esc** to go back without changing playback. **Full screen** (F) toggles full screen where supported. **Black** (B) hides the film and pauses playback until you tap the screen or press **B** or **Esc**.

The approved soundtrack and both simulator projects are here. After installation, playback needs no account, model download or external service.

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

[Edit the story and narration](docs/EDITING.md) · [Build, test and package the site](AGENTS.md) · [Sources and notices](NOTICES.md)
