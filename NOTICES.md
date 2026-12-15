# Sources and redistribution

The scenery, lettering, lighting, camera paths, score and sound effects are generated in code. The two README images are frames from the player. The presentation, original notes, art references, audition recordings and model weights are not distributed. Georgia, Arial and system fallback fonts are resolved on the viewer's device.

## Materials to clear before public release

The two editable projects, **Soccer Match Analyzer** and **Fieldwork**, were supplied for this comparison. Neither supplied project included a redistribution licence. Confirm the right to publish **both source and compiled apps** with the owner. The dependency licences below do not grant rights to the apps themselves. This repository does not assign a new licence to the original work.

The comparison records a particular same-prompt run: Claude Sonnet 5.5 for A and Copilot Fusion High for B. The latter used Cascade, with GPT-6.1 Sol drafting, GPT-6 Luna reviewing and Claude Opus 5.5 finishing. Neither that route nor the illustrated desk examples are guarantees about future requests. The silent production sign records a separate, rounded credit value as of 14 December 2026, not an invoice or a savings estimate.

The [Fusion concepts](https://docs.github.com/en/copilot/concepts/models/copilot-fusion) inform the explanation. The [14 December 2026 snapshot](src/season.js) credits [Artificial Analysis](https://artificialanalysis.ai/agents/coding-agents), its [methodology](https://artificialanalysis.ai/methodology/coding-agents-benchmarking) and [Terminal-Bench](https://www.tbench.ai/). The snapshot is not live. Confirm publication rights for the supplied figures and any applicable attribution terms before release. The index's USD/task and active minutes/task are not the separate official full-run costs or the simulator credits.

## Browser dependencies

The build copies the installed licence texts to `licenses/` beside the site. Keep them with the artifact.

| Material | Source | Licence |
| --- | --- | --- |
| Three.js and RoundedBoxGeometry | [Three.js](https://github.com/mrdoob/three.js) | MIT |
| React, React DOM and Scheduler | [React](https://github.com/facebook/react) | MIT |
| Lucide React icons | [Lucide](https://github.com/lucide-icons/lucide) | ISC, including the package's Feather attribution |
| DM Sans and Manrope, Latin variable WOFF2 | [DM Sans](https://fontsource.org/fonts/dm-sans), [Manrope](https://fontsource.org/fonts/manrope) | SIL Open Font License 1.1 |

## Production tools

Heart (`af_heart`) narrates the film. George (`bm_george`) is used only for auditions. [Kokoro.js](https://github.com/hexgrad/kokoro) and the [pinned ONNX checkpoint](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/tree/1939ad2a8e416c0acfeecc08a694d14ef25f2231) are Apache-2.0. The site includes rendered sound, not a speech service or a copy of the model.

The [production lockfile](tools/package-lock.json) pins the local tools, including Transformers.js, Playwright, sharp and the platform-specific [FFmpeg installer](https://github.com/kribblo/node-ffmpeg-installer). Do not bundle the installed tools or binaries with the site; [FFmpeg licensing](https://ffmpeg.org/legal.html) depends on the build.
