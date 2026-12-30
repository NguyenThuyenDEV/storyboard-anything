#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { lint, load, srt, timeline } from './board.mjs';
import { checkVideo, contactSheet } from './check.mjs';
import { addSound, renderVideo, withPage, writePage } from './render.mjs';
import { chromePath, ffmpegPath, hasFfmpeg, mediaSeconds, seek2mp4Path, SKILL } from './tools.mjs';

const HELP = `storyboard-anything: a storyboard in, a checked video out

  storyboard.mjs doctor                      what is installed, what is missing
  storyboard.mjs lint <board.json>           check the text; no browser needed
  storyboard.mjs preview <board.json>        measure the layout and write a page you can play, no video
  storyboard.mjs build <board.json>          video, cover, subtitles, contact sheet, report
  storyboard.mjs check <video.mp4>           check any finished video
  storyboard.mjs --version

  --out <folder>          default: out/<name of the board>
  --renderer <name>       auto (default), chrome or seek2mp4
  --json                  machine-readable result

Exit code 0: fine. 1: errors were found. 2: wrong usage or a missing program.`;

const INSTALL = { win32: 'run "winget install Gyan.FFmpeg" and open a new terminal', darwin: 'run "brew install ffmpeg"' }[process.platform] ?? 'run "sudo apt install ffmpeg"';
const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? fallback : args.splice(i, 2)[1];
};
const flag = (name) => args.includes(`--${name}`) && !!args.splice(args.indexOf(`--${name}`), 1);

async function main() {
  if (flag('version')) return console.log(JSON.parse(fs.readFileSync(path.join(SKILL, 'package.json'), 'utf8')).version);
  const json = flag('json'), renderer = option('renderer', 'auto'), outOption = option('out');
  const stray = args.find((a) => a.startsWith('--'));
  if (stray) throw new Error(`unknown option "${stray}"\n\n${HELP}`);
  const [command, file] = args;
  if (!command || command === 'help') return console.log(HELP);
  if (!['auto', 'chrome', 'seek2mp4'].includes(renderer)) throw new Error(`unknown renderer "${renderer}"`);

  const say = (text) => json || console.log(text);
  const finish = (problems, extra = {}) => {
    const errors = problems.filter((p) => p.level === 'error').length;
    if (json) console.log(JSON.stringify({ ok: !errors, problems, ...extra }, null, 2));
    else {
      for (const p of problems) console.log(`  ${p.level === 'error' ? 'ERROR  ' : 'warning'} ${p.scene ? `scene ${p.scene}: ` : ''}${p.message}`);
      console.log(errors ? `${errors} error(s). Fix them and run again.` : 'No errors.');
    }
    process.exitCode = errors ? 1 : 0;
    return !errors;
  };

  if (command === 'doctor') {
    const found = { node: process.version, ffmpeg: hasFfmpeg() ? ffmpegPath() : null, chrome: chromePath() ?? null, seek2mp4: seek2mp4Path() ?? null };
    if (json) console.log(JSON.stringify(found, null, 2));
    else {
      console.log(`node      ${found.node}\nffmpeg    ${found.ffmpeg ?? `MISSING: ${INSTALL}, or set FFMPEG_PATH`}\nchrome    ${found.chrome ?? 'MISSING: install Chrome, Edge or Chromium, or set CHROME_PATH'}\nseek2mp4  ${found.seek2mp4 ?? 'not installed (optional, a faster renderer)'}`);
    }
    process.exitCode = found.ffmpeg && found.chrome ? 0 : 2;
    return;
  }
  if (!['lint', 'preview', 'build', 'check'].includes(command)) throw new Error(`unknown command "${command}"\n\n${HELP}`);
  if (!file) throw new Error(`${command} needs a file`);

  if (command === 'check') {
    const { facts, problems } = await checkVideo(file);
    say(Object.entries(facts).map(([k, v]) => `${k} ${v}`).join(', '));
    return finish(problems, { facts });
  }

  const board = load(file);
  const problems = lint(board);
  if (command === 'lint' || problems.some((p) => p.level === 'error')) return finish(problems);

  const out = path.resolve(outOption ?? path.join('out', board.name));
  fs.mkdirSync(out, { recursive: true });
  const at = (name) => path.join(out, name);
  const voiceSeconds = await Promise.all(board.scenes.map((s) => (s.voice ? mediaSeconds(path.resolve(board.dir, s.voice)) : 0)));
  const timed = timeline(board, voiceSeconds);
  writePage(timed, at('page.html'));
  if (command === 'preview') {
    if (chromePath()) {
      await withPage(at('page.html'), timed.format, async (page) => {
        problems.push(...(await page.evaluate(() => window.audit())));
        await page.screenshot({ path: at('cover.png') });
      });
    } else problems.push({ level: 'warning', scene: null, message: 'layout not measured: Chrome, Edge or Chromium not found' });
    say(`Open ${at('page.html')}?play in a browser (${timed.duration.toFixed(1)} s).`);
    return finish(problems, { page: at('page.html') });
  }

  const silent = at('silent.mp4'), video = at('video.mp4');
  fs.rmSync(video, { force: true }); // a failed build must not leave an old video that looks new
  const used = await withPage(at('page.html'), timed.format, async (page) => {
    problems.push(...(await page.evaluate(() => window.audit())));
    await page.screenshot({ path: at('cover.png') });
    if (problems.some((p) => p.level === 'error')) return null; // no point rendering text nobody can read
    return renderVideo(page, at('page.html'), timed, silent, renderer);
  });
  if (!used) return finish(problems);
  const sound = await addSound(timed, silent, video);
  if (sound) fs.rmSync(silent);
  else fs.renameSync(silent, video);
  const { facts, problems: found } = await checkVideo(video, { ...timed.format, seconds: timed.duration, sound });
  problems.push(...found);
  await contactSheet(video, at('sheet.jpg'), timed.duration);
  if (timed.scenes.some((s) => s.captions.length)) fs.writeFileSync(at('captions.srt'), srt(timed));
  const sources = timed.scenes.flatMap((s) => [s.source, s.credit]).concat(timed.credits ?? []).filter(Boolean);
  if (sources.length) fs.writeFileSync(at('credits.txt'), [...new Set(sources)].join('\n') + '\n');
  fs.writeFileSync(at('report.json'), JSON.stringify({ facts, problems, renderer: used }, null, 2));
  say(`${video}\n${facts.width}x${facts.height}, ${facts.seconds} s, ${used}${sound ? '' : '\nSilent: add a "voice" file to each scene, or "music", for sound.'}`);
  finish(problems, { video, facts, renderer: used });
}

main().catch((e) => {
  console.error(e.message);
  process.exitCode = 2;
});
