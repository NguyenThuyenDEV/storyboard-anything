# For agents

To make or check a video, follow `skills/storyboard-anything/SKILL.md`.

Working on the repository:

| File in `skills/storyboard-anything` | Job |
|---|---|
| `scripts/board.mjs` | presets, scene list, lint, timing, captions. No browser, no ffmpeg |
| `assets/runtime.js`, `assets/style.css` | drawing, `window.seek(t)`, `window.audit()` |
| `scripts/render.mjs` | page file, frames, sound |
| `scripts/check.mjs` | checks on a finished video |
| `scripts/tools.mjs` | finding ffmpeg, Chrome, seek2mp4 |
| `scripts/storyboard.mjs` | command line |

- Tests: `node --test tests/*.test.mjs` from the root. Set `FFMPEG_PATH` and `CHROME_PATH` if they are not found.
- `seek(t)` must give the same picture for the same `t`, in any order.
- The string `seek` returns must change whenever the picture changes; the renderer skips frames with an equal string.
- After a visual change, build the three examples and look at each `sheet.jpg`.
- The skill folder must work when copied on its own.
- After changing the `description` or a workflow step, try the prompts in `evals/` with an agent that has not seen the repository, and update `evals/RESULTS.md`.
- Never weaken a check to make an example pass.
- A new kind of storyboard goes into `tests/boards` with its expected result in `tests/boards.test.mjs`.
- `node tools/version.mjs check` must pass: one version number in every file, with a `CHANGELOG.md` entry. Release steps are in `CONTRIBUTING.md`; a published tag never moves.
- Pick work from `ROADMAP.md`.
