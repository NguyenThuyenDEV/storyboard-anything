# storyboard-anything

**Write a storyboard, get a finished short video. If people could not read it, you get an error instead.**

An agent skill and a small command line tool. You (or your coding agent) write a JSON file. It draws hooks, charts, lists, comparisons, chat bubbles, code windows and timed captions, and then does the part most generators leave to you: it checks for text that is cut off, overlapping, too small or gone too fast, for flashes and black frames, for sound level, and for numbers without a source.

![Three videos made from the files in examples: an English lesson, a planet chart and a how-it-works explainer](assets/demo.gif)

*First 15 seconds of the three files in [`examples/`](examples). No stock footage, no video model, no editing.*

## Quick start

You need Node 22.12+, [ffmpeg](https://ffmpeg.org/download.html), and Chrome, Edge or Chromium.

**1. Get it**

```bash
git clone https://github.com/NguyenThuyenDEV/storyboard-anything
cd storyboard-anything/skills/storyboard-anything
npm install
cd ../..
```

**2. Build an example**, from the repository's main folder

```bash
node skills/storyboard-anything/scripts/storyboard.mjs doctor
node skills/storyboard-anything/scripts/storyboard.mjs build examples/silent-k.json
```

The video is in `out/silent-k`. If `doctor` cannot find ffmpeg or Chrome, set `FFMPEG_PATH` or `CHROME_PATH`.

**3. Let your agent write the next one**

In Claude Code:

```text
/plugin marketplace add NguyenThuyenDEV/storyboard-anything
/plugin install storyboard-anything@storyboard-anything
```

```text
Make a 25 second Short that explains why the K in "knock" is silent.
Turn this README into a square video for LinkedIn.
Check final.mp4 before I upload it.
```

### Other ways to install

There is no npm package called storyboard-anything yet. Everything runs from this repository.

- **Plugin from the folder you cloned:** `claude plugin marketplace add ./storyboard-anything`, then `claude plugin install storyboard-anything@storyboard-anything`.
- **By hand:** copy `skills/storyboard-anything` into `.claude/skills/` of a project, or `~/.claude/skills/` for all projects, and run `npm install` inside the copy.
- **Other agents** that read [Agent Skills](https://agentskills.io/specification): copy the same folder into their skills folder. We have tried it only with Claude.

The agent runs `npm install` in the skill folder the first time. It adds about 25 small packages and downloads no browser.

## It says no

This storyboard has an invented statistic. [`examples/broken/no-source.json`](examples/broken/no-source.json):

```text
ERROR   scene 2: a number needs a "source": who published it
1 error(s). Fix them and run again.
```

This one has six long tips on screen for four seconds. [`examples/broken/too-much-text.json`](examples/broken/too-much-text.json):

```text
ERROR   scene 2: 90 words on screen for 4.0 s. People need about 23 s to read them. Cut words or raise "seconds"
1 error(s). Fix them and run again.
```

Errors return exit code 1, so an agent or a CI job stops too. You can also check a video from any other editor: `storyboard.mjs check final.mp4`.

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

`video.mp4`, `cover.png`, `captions.srt`, `credits.txt`, `sheet.jpg` (a frame every second or so, to review at a glance), `report.json`, and `page.html`, which plays in a browser when you add `?play`.

## How it works

1. **Lint.** Missing fields, sources, credits, reading speed. No browser needed.
2. **Draw.** One HTML page where `window.seek(t)` draws any moment. Things arrive in a quarter of a second and then hold still.
3. **Measure.** The page is opened in your browser with your fonts. Every text is checked for fit, size, margins and overlap, also while it moves. Errors stop here, before any rendering.
4. **Render.** Chrome screenshots into ffmpeg. Because scenes hold still, only the frames that differ are captured: 156 of 696 in the `silent-k` example.
5. **Check the file.** Size, length, first frame, flashes, black frames, frozen stretches, loudness.

Details: [what the checks mean](skills/storyboard-anything/references/checks.md).

## Tests

```bash
node --test tests/*.test.mjs
```

[`evals/`](evals) has six questions people ask, with the expected answer. [What happened when fresh agents tried them](evals/RESULTS.md), including what failed first.

## Limits

- **No voice included.** Add your own recordings or text-to-speech files per scene ([how](skills/storyboard-anything/references/sound.md)). The examples are silent.
- Captions are timed by word length, not aligned to the audio.
- Flat motion graphics only. No 3D, no footage editing, no lip sync.
- The safe margins come from one measurement on Facebook and cautious choices for the rest ([details](skills/storyboard-anything/references/platform-presets.md)). Look at your first upload on a phone.
- `reels` is an export size. Nothing here uploads to Instagram or any other platform.
- Text uses the fonts on your machine, so line breaks can differ between computers. The checks run on what your machine really draws.
- Built on Windows. The automated tests also pass on Linux with Node 22 and 24; macOS is untested.
- It cannot tell whether your facts are right or your video is interesting.

## Built with

| | Licence | |
|---|---|---|
| [puppeteer-core](https://github.com/puppeteer/puppeteer) | Apache-2.0 | installed by npm |
| [ffmpeg](https://ffmpeg.org/legal.html) | LGPL or GPL, depending on the build | you install it |
| [seek2mp4](https://github.com/TongDucThanhNam/seek2mp4) | Apache-2.0 | optional, faster: `npm install seek2mp4 && npx seek2mp4 setup`, then it is used automatically |

None of them is copied into this repository. No fonts, music, voices or photos are included either.

## Support

If this kept a broken video off your channel, a star helps other people find it.

## Contributing and license

New scene types, themes and measured margins are welcome: [CONTRIBUTING.md](CONTRIBUTING.md). MIT licensed.

YouTube, TikTok, Facebook, Instagram and LinkedIn are trademarks of their owners. This project is not affiliated with them.
