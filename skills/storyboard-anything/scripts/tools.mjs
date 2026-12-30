// Finds ffmpeg, Chrome and the optional seek2mp4 renderer. Installs nothing.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = process.env;

export const ffmpegPath = () => env.FFMPEG_PATH || 'ffmpeg';
export const hasFfmpeg = () => spawnSync(ffmpegPath(), ['-version']).status === 0;

export function chromePath() {
  const local = env.LOCALAPPDATA ?? '', files = env.PROGRAMFILES ?? 'C:/Program Files', x86 = env['PROGRAMFILES(X86)'] ?? 'C:/Program Files (x86)';
  return [
    env.CHROME_PATH,
    `${files}/Google/Chrome/Application/chrome.exe`, `${local}/Google/Chrome/Application/chrome.exe`, `${x86}/Microsoft/Edge/Application/msedge.exe`,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium',
  ].find((p) => p && fs.existsSync(p));
}

/** Path of the seek2mp4 command line script, or undefined. */
export function seek2mp4Path() {
  if (env.SEEK2MP4_CLI) return env.SEEK2MP4_CLI;
  try {
    const main = createRequire(path.join(SKILL, 'package.json')).resolve('seek2mp4');
    return path.join(path.dirname(main), 'cli.js');
  } catch {
    return undefined;
  }
}

/** Run a program. `input` is an async function that writes to stdin. */
export function run(cmd, args, { input, binary } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: [input ? 'pipe' : 'ignore', 'pipe', 'pipe'], windowsHide: true });
    const out = [], err = [];
    p.stdout.on('data', (d) => out.push(d));
    p.stderr.on('data', (d) => err.push(d));
    p.on('error', (e) => reject(new Error(e.code === 'ENOENT' ? `cannot run ${cmd}: not found. Run "storyboard.mjs doctor" to see how to install it` : e.message)));
    p.on('close', (code) => {
      const stderr = Buffer.concat(err).toString();
      if (code) return reject(new Error(`${path.basename(cmd)} failed (${code}): ${stderr.trim().split('\n').slice(-4).join('\n')}`));
      const stdout = Buffer.concat(out);
      resolve({ stdout: binary ? stdout : stdout.toString(), stderr });
    });
    if (input) {
      p.stdin.on('error', () => {}); // the close handler reports why ffmpeg stopped
      input(p.stdin).then(() => p.stdin.end(), (e) => { p.kill(); reject(e); });
    }
  });
}
export const ffmpeg = (args, options) => run(ffmpegPath(), ['-hide_banner', '-nostdin', ...args].filter((a) => !(options?.input && a === '-nostdin')), options);

export async function mediaSeconds(file) {
  // decoding to nothing gives the real length even when the header is wrong
  const { stderr } = await ffmpeg(['-i', file, '-vn', '-f', 'null', '-']);
  const m = [...stderr.matchAll(/time=(\d+):(\d+):([\d.]+)/g)].at(-1);
  if (!m) throw new Error(`${file}: no audio found`);
  return +m[1] * 3600 + +m[2] * 60 + +m[3];
}
