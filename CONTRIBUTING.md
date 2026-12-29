# Contributing

- **A video passed the checks and still looked broken.** The most valuable report. Attach the storyboard and a screenshot.
- **Measured margins.** Upload a test video, take a screenshot on a phone, and give the platform, device, date and the covered area in pixels of a 1080x1920 frame.
- **A new scene type.** Add it to `SCENES` in `scripts/board.mjs`, draw it in `assets/runtime.js`, list it in `references/storyboard-format.md`, and show it in an example. The picture at time `t` must depend on `t` alone.

Before a pull request:

```bash
cd skills/storyboard-anything
npm install
cd ../..
node --test tests/*.test.mjs
```

The build tests are skipped when ffmpeg or Chrome is missing; say so if that happened.

Only add fonts, sounds or pictures you may redistribute, with their licence. Not accepted: slow zoom or drift effects, code that signs in to or uploads through a platform's website.
