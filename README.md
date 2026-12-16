# A Very Fusion Christmas

I built *A Very Fusion Christmas* because I wanted to play with 3D generation using GPT-6.3 Astra. Could I turn a PowerPoint presentation into a world you could step inside?

**[Play the story on GitHub Pages](https://jfhelin.github.io/a-very-fusion-christmas/)** · [Watch the opening with sound (8 seconds, MP4)](https://jfhelin.github.io/a-very-fusion-christmas/media/opening.mp4) · [Run it locally](#run-it-locally)

What impressed me most was the 3D world Astra built. In the clip, the camera takes you inside the snow globe. In the story, you can drag to look around, scroll or pinch to zoom, and choose which workshop gets the next parcel.

[![Play the interactive story: the camera moves through a snow globe to Santa and his train at the North Pole Railway](docs/opening.webp)](https://jfhelin.github.io/a-very-fusion-christmas/)

It's Christmas Eve. Santa has one parcel left. Should he give it to his fastest elf? His most experienced? Should a second elf check the work?

**Sorry. Did I say one?**

The camera pulls back. The queue stretches up the hill. Every parcel is a software task, and every elf is a different AI model. Choosing who should handle a single rename is one thing. Now imagine doing it for every task, for thousands of developers.

## From speaker notes to a railway

Earlier in my career, I worked on **pptPlex** at Office Labs. We wanted to give presenters a way out of the usual slide-by-slide sequence. You could zoom out, see the whole deck laid out in front of you, then zoom in on whichever slide made sense for the conversation.

Lately, I’ve been wondering what happens if we take that idea one step further. What if, instead of zooming in on a slide, you could step inside a world generated just for the idea you’re trying to explain?

Could this little snow globe be a glimpse of PowerPoint in ~~2030~~ 2028? 🙂

This time, I started with a PowerPoint deck about GitHub Copilot Fusion. I rewrote the speaker notes to get clear on what I wanted people to take away. Then Astra and I went through the slides, the notes and the animations together. We looked at what each reveal was trying to explain and turned that sequence into a story.

I used a **Project in the GitHub Copilot app** as my production desk. I kept feeding it ideas and feedback as I watched each cut: pull the camera back a little further, give the joke another beat, let me look around inside the desk. The Project routed the work to separate sessions when it could and kept related changes together so they didn’t get in each other’s way.

The railway gave us a way to show the idea: **you choose the effort; Fusion chooses the workflow and the models for each step.** You can look inside the dispatch desk, change the task or the effort, and watch the route change. Later you can try two working football simulators and vote before you find out which model built which.

Follow the turquoise ribbon from the queue to the stadium. When the train comes home, try the dial yourself: **Standard** lights the village, **High** adds the hillside, and **Max** spells out FUSION. Tap a label, drag the handle or press **1**, **2** or **3**. Leave it alone and the dial turns for you.

![The ribboned parcel crosses the village as the lights spell FUSION](docs/lights.jpg)

## Finding the voice

We auditioned Heart and George from Kokoro on the same opening lines. I picked Heart. We generated the narration locally, tuned tricky pronunciations, and gave the camera time to land before the next sentence. The pause in “Sorry. Did I say one?” became a cue for the camera.

The music box, silver bell, train wheels and stadium crowd are all made in code. The tune keeps going while you choose a train, explore the desk or replay a scene. The bell waits for a gap in the narration and picks a note that fits the chord playing just then.

The globe plays soft music if your browser allows it. Choose **Play muted** to start with captions and skip the musical intro, or **Play with sound** for the narrated story. Music you’ve already heard counts toward the 2½-second intro. The story never starts on its own.

## What I'd do differently

Fusion is the subject of the film. I chose **GPT-6.3 Astra** myself to help make it. I started with Medium reasoning effort and switched to Extra High when the 3D scenes weren't turning out the way I'd hoped. Those are settings for Astra's reasoning. Three.js draws the world live in your browser.

I switched too early. We spent tokens polishing shots that we later changed or cut altogether. Next time I'd stay on Medium for a rough, narrated version of the whole film. Once the story and timing worked, I'd switch to Extra High for the final camera moves, lighting and sound.

With pptPlex, we zoomed out to find the next slide. This time, I zoomed into a snow globe and found a working railway. It makes me smile to see how far software development has come since then. :)

## Run it locally

With Node.js 24, npm and Python 3 installed, run these commands from the repository root:

```sh
npm ci
npm start
```

Open [the local railway](http://127.0.0.1:8250/a-very-fusion-christmas/) in a WebGL 2 browser. The film runs about five and a half minutes, plus four stops for you to choose or explore. Press **M** to mute and show captions, **P** to pause, or **?** for chapters and controls.

Tap **?** to choose a player command, a scene action or a chapter. Tap outside the menu or press **Esc** to go back without changing playback. **Full screen** (F) toggles full screen where supported. **Black** (B) hides the film and pauses playback until you tap the screen or press **B** or **Esc**.

On supported phones, tilt left, right, up or down to look around. **Tilt** is on by default unless you prefer reduced motion. Some browsers ask for motion access when you press **Play**. Tap **Tilt** before Play to skip the request, or turn it off at any time. Motion stays on your device. You can always drag and pinch instead.

The approved soundtrack and both simulator projects are here. After installation, playback needs no account, model download or external service.

[Edit the story and narration](docs/EDITING.md) · [Build, test and package the site](AGENTS.md) · [Sources and notices](NOTICES.md)
