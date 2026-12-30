# Contributing

English and Vietnamese are both fine. Ideas that are ready to pick up are in [ROADMAP.md](ROADMAP.md).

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

The build tests are skipped when ffmpeg or Chrome is missing; say so if that happened. Add a line under "Unreleased" in `CHANGELOG.md`.

Only add fonts, sounds or pictures you may redistribute, with their licence. Not accepted: slow zoom or drift effects, code that signs in to or uploads through a platform's website.

## Releasing (maintainers)

1. Move the "Unreleased" entries in `CHANGELOG.md` under the new version with today's date, and update the links at the bottom.
2. `node tools/version.mjs set X.Y.Z`, then `node tools/version.mjs check vX.Y.Z`.
3. Commit, push, wait for a green `test` run.
4. `git tag vX.Y.Z` and `git push origin vX.Y.Z`. The release workflow runs the tests again, packs the tool, builds the example with that package, and publishes the changelog entry.

A published tag never moves. A mistake gets a new patch version.
