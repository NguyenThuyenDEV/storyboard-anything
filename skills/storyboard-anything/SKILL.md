---
name: storyboard-anything
description: Writes storyboards and turns them into short explainer videos - vertical 9:16 for YouTube Shorts, TikTok and Reels, or square, portrait and landscape - with hooks, bar charts, lists, comparisons, chat bubbles, code windows, word cards and timed captions, and refuses text people cannot read and statistics without a source. Also checks any finished video file for flashes, black frames, an empty first frame and loudness. Use when someone asks to "make a short video about", "write a storyboard for a Short", "turn this article or README into a Short", "create a language lesson video", "animate these numbers", "HTML to video", "check my video before I upload", "is my text in the safe area", or "làm video ngắn từ kịch bản".
license: MIT
compatibility: Node 22.12+, ffmpeg, and Chrome, Edge or Chromium. One npm package (puppeteer-core). Optional faster renderer seek2mp4.
metadata:
  version: "1.0.0"
---

# Storyboard to video

You write a JSON storyboard. The tool draws it, refuses to render text people cannot read, renders the rest, and checks the file.

## Set up once

In this skill's folder, run `npm install`. Then, from the person's own project folder, call the script by its full path so that storyboards and videos stay in the project:

```bash
node <path to this skill>/scripts/storyboard.mjs doctor
```

The commands below shorten that path to `storyboard.mjs`. If `doctor` reports something missing, tell the person what to install or which path to set: `FFMPEG_PATH` or `CHROME_PATH` (`export FFMPEG_PATH=/path/ffmpeg` in bash, `$env:FFMPEG_PATH = 'C:\path\ffmpeg.exe'` in PowerShell). Do not install system software without asking.

## Make a video

1. **Agree on one point.** One video, one thing the viewer can repeat afterwards. Ask for the platform and language if unclear.
2. **Collect facts.** Every number about the world needs who published it. Any scene can carry a `source`, which is shown on screen. The lint finds charts, percentages and "3 in 10"; other numbers, such as a temperature, are yours to check.
   - The person gave a number without a source: ask who published it. Meanwhile build a draft without the number, and say so.
   - The person's own numbers: name them and the date, for example "our own count, December 2026".
   - Never write a source you have not seen, and do not invent statistics for the opening.
3. **Write the storyboard** using [references/storyboard-format.md](references/storyboard-format.md) and [references/writing.md](references/writing.md). Four to seven scenes suit 15-40 seconds. Start from [assets/example.json](assets/example.json). The video is silent unless you add a `voice` file: `say` only makes captions.
4. **Lint** until clean:

   ```bash
   node storyboard.mjs lint board.json
   ```
5. **Build:**

   ```bash
   node storyboard.mjs build board.json --out out/my-video
   ```

   Exit code 1 means errors were found. When the layout is the problem no video is written. Fix the storyboard: no check has an off switch. `preview` instead of `build` measures the layout in about two seconds, without a video.
6. **Look at `sheet.jpg` yourself.** The checks catch unreadable frames, not dull or wrong ones. Ask: would someone with the sound off understand this? Is any claim missing its source?
7. **Show the person** the video, `sheet.jpg` and any warnings. They decide and publish it themselves.

## Check an existing video

```bash
node storyboard.mjs check video.mp4
```

Works on files from any editor. It cannot see text position in a finished file, so compare it with the margins in [references/platform-presets.md](references/platform-presets.md) by eye.

## Files written

`video.mp4`, `cover.png` (the first frame), `sheet.jpg`, `captions.srt` when there is a `say`, `credits.txt` when there are sources or credits, `report.json`, `page.html` (open with `?play` to watch in a browser).

## Read when needed

- [references/storyboard-format.md](references/storyboard-format.md): every scene type and field
- [references/writing.md](references/writing.md): openings, pacing, motion
- [references/sound.md](references/sound.md): adding a voice or music, and licences
- [references/checks.md](references/checks.md): what each error means and how to fix it
- [references/platform-presets.md](references/platform-presets.md): sizes and margins, and how sure we are of them
