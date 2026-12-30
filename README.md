# storyboard-anything

[![test](https://github.com/NguyenThuyenDEV/storyboard-anything/actions/workflows/test.yml/badge.svg)](https://github.com/NguyenThuyenDEV/storyboard-anything/actions/workflows/test.yml)
[![daily](https://github.com/NguyenThuyenDEV/storyboard-anything/actions/workflows/daily.yml/badge.svg)](https://github.com/NguyenThuyenDEV/storyboard-anything/actions/workflows/daily.yml)
[![release](https://img.shields.io/github/v/release/NguyenThuyenDEV/storyboard-anything)](https://github.com/NguyenThuyenDEV/storyboard-anything/releases/latest)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**English** | [Tiếng Việt](README.vi.md)

**Write a storyboard, get a finished short video. If people could not read it, you get an error instead.**

For developers, teachers and small channels who want explainer Shorts without an editor. An agent skill and a small command line tool: you or your coding agent write a JSON file, it draws hooks, charts, lists, comparisons, chat bubbles, code windows and timed captions. Then it does the part most generators leave to you. It checks for text that is cut off, overlapping, too small or gone too fast, for flashes and black frames, for loudness, and for statistics without a source.

![Three videos made from the files in examples: an English lesson, a planet chart and a how-it-works explainer](assets/demo.gif)

*First 15 seconds of the three files in [`examples/`](examples). No stock footage, no video model, no editing.*

## Install

You need Node 22.12+, Chrome, Edge or Chromium, and ffmpeg:

| Windows | macOS | Debian, Ubuntu |
|---|---|---|
| `winget install Gyan.FFmpeg` | `brew install ffmpeg` | `sudo apt install ffmpeg` |

Then give the skill to your agent:

```bash
npx skills add NguyenThuyenDEV/storyboard-anything
```

or, inside Claude Code:

```text
/plugin marketplace add NguyenThuyenDEV/storyboard-anything
/plugin install storyboard-anything@storyboard-anything
```

The first time, the agent runs `npm install` in the skill folder. That adds about 25 small packages and no browser.

## Then ask

```text
Make a 25 second Short that explains why the K in "knock" is silent.
Turn this README into a square video for LinkedIn.
Check final.mp4 before I upload it.
```

## Without an agent

Download `storyboard-anything-X.Y.Z.tgz` from the [latest release](https://github.com/NguyenThuyenDEV/storyboard-anything/releases/latest), then:

```bash
npm install -g ./storyboard-anything-1.0.0.tgz
storyboard doctor
storyboard build my-board.json
```

Or from a clone:

```bash
git clone https://github.com/NguyenThuyenDEV/storyboard-anything
cd storyboard-anything/skills/storyboard-anything
npm install
cd ../..
node skills/storyboard-anything/scripts/storyboard.mjs build examples/silent-k.json
```

The video is in `out/silent-k`. The [finished example](https://github.com/NguyenThuyenDEV/storyboard-anything/releases/latest) is attached to each release.

## What you write

```json
{
  "preset": "shorts",
  "theme": "paper",
  "scenes": [
    { "type": "hook", "text": "You read this letter. *Nobody says it.*", "say": "One letter you never say." },
    { "type": "word", "word": "knock", "silent": [0], "sounds": "nok", "say": "Knock. The K is silent." },
    { "type": "end", "text": "Now say: *knit*", "action": "K or no K?" }
  ]
}
```

| | |
|---|---|
| **Scenes** | `hook` `stat` `bars` `list` `steps` `compare` `word` `chat` `code` `image` `end` |
| **Sizes** | `shorts` `tiktok` `reels` (9:16), `portrait` (4:5), `square`, `landscape` |
| **Looks** | `paper` `night` `mint` `grape` |

Every field: [storyboard format](skills/storyboard-anything/references/storyboard-format.md).

## What you get

| File | |
|---|---|
| `video.mp4` | H.264, ready to upload |
| `cover.png` | the first frame |
| `sheet.jpg` | a frame every second or so, to review at a glance |
| `captions.srt`, `credits.txt` | when the storyboard has lines to say, or sources |
| `report.json`, `page.html` | the measurements, and a page that plays in a browser with `?play` |

## It says no

An invented statistic, [`examples/broken/no-source.json`](examples/broken/no-source.json):

```text
ERROR   scene 2: a number needs a "source": who published it
1 error(s). Fix them and run again.
```

Six long tips on screen for four seconds, [`examples/broken/too-much-text.json`](examples/broken/too-much-text.json):

```text
ERROR   scene 2: 90 words on screen for 4.0 s. People need about 23 s to read them. Cut words or raise "seconds"
1 error(s). Fix them and run again.
```

Errors return exit code 1, so an agent or a CI job stops too. There is no switch to turn a check off.

## Commands

| | |
|---|---|
| `doctor` | what is installed, and how to install what is missing |
| `lint board.json` | text, sources, reading speed. No browser needed |
| `preview board.json` | also measures the layout in your browser, in about two seconds. No video |
| `build board.json` | everything |
| `check video.mp4` | flashes, black frames, first frame and loudness of a video from any editor |

## How it works

1. **Lint.** Missing fields, sources, credits, reading speed.
2. **Draw.** One HTML page where `window.seek(t)` draws any moment. Things arrive in a quarter of a second and then hold still.
3. **Measure.** The page is opened in your browser with your fonts. Every text is checked for fit, size, margins and overlap, also while it moves. Errors stop here, before any rendering.
4. **Render.** Chrome screenshots into ffmpeg. Because scenes hold still, only the frames that differ are captured: 156 of 696 in the `silent-k` example.
5. **Check the file.** Size, length, first frame, flashes, black frames, frozen stretches, loudness.

What each message means: [checks](skills/storyboard-anything/references/checks.md).

## What is where

```text
storyboard-anything/
├── skills/storyboard-anything/   the skill, works when copied on its own
│   ├── SKILL.md                  instructions for the agent
│   ├── scripts/                  storyboard.mjs and its parts
│   ├── assets/                   drawing code, style, an example board
│   └── references/               format, checks, writing, sound, margins
├── examples/                     three boards that work, two that are refused
├── evals/                        questions people ask, and how fresh agents did
├── tests/                        rules, full builds, and boards in tests/boards
└── tools/                        version check
```

## Limits

- **No voice included.** Add your own recordings or text-to-speech files per scene ([how](skills/storyboard-anything/references/sound.md)). The examples are silent.
- Captions are timed by word length, not aligned to the audio.
- Flat motion graphics only. No 3D, no footage editing, no lip sync.
- The safe margins come from one measurement on Facebook and cautious choices for the rest ([details](skills/storyboard-anything/references/platform-presets.md)). Look at your first upload on a phone.
- Text uses the fonts on your machine, so line breaks can differ between computers. The checks run on what your machine really draws.
- It cannot tell whether your facts are right, whether a source is real, or whether your video is interesting.

## Questions

**How long does a build take?** The 23 second example took about 12 seconds on a 16-thread Windows desktop that was doing other work.

**Does it use an AI video model or an API key?** No. Your agent writes the storyboard; the drawing is ordinary HTML in your own browser. Nothing is uploaded.

**Other languages?** Vietnamese with all its accents is tested. Latin scripts should work. Arabic, Hebrew, Chinese and Japanese are untested.

**Can I use the videos commercially?** The code is MIT and adds no fonts, music or pictures. You are responsible for what you put in.

**Is it on npm?** No. Use the package from the release, or the commands above.

## Other ways to install

- **Zip:** `storyboard-anything-skill-X.Y.Z.zip` from the [latest release](https://github.com/NguyenThuyenDEV/storyboard-anything/releases/latest), unzipped into `~/.claude/skills` or a project's `.claude/skills`. Run `npm install` inside the folder.
- **Plugin from a clone:** `claude plugin marketplace add ./storyboard-anything`, then `claude plugin install storyboard-anything@storyboard-anything`.
- **Another agent:** the skill follows the open [Agent Skills](https://agentskills.io/specification) format. We have tried it only with Claude.

## Built with

| | Licence | |
|---|---|---|
| [puppeteer-core](https://github.com/puppeteer/puppeteer) | Apache-2.0 | installed by npm |
| [ffmpeg](https://ffmpeg.org/legal.html) | LGPL or GPL, depending on the build | you install it |
| [seek2mp4](https://github.com/TongDucThanhNam/seek2mp4) | Apache-2.0 | optional, faster: `npm install seek2mp4 && npx seek2mp4 setup`, then it is used automatically |

None of them is copied into this repository. No fonts, music, voices or photos are included either.

## How it is checked

`node --test tests/*.test.mjs` runs on Linux, Windows and macOS for every change. Once a day two videos are built and kept for a look. [`evals/`](evals) holds questions people ask, with [what happened when fresh agents tried them](evals/RESULTS.md), including what failed.

Next steps: [ROADMAP.md](ROADMAP.md). Changes: [CHANGELOG.md](CHANGELOG.md).

## Support and contributing

If this kept a broken video off your channel, a star helps other people find it. The most useful report is a video that passed the checks and still looked broken: [CONTRIBUTING.md](CONTRIBUTING.md).

MIT licensed. YouTube, TikTok, Facebook, Instagram and LinkedIn are trademarks of their owners. This project is not affiliated with them.
