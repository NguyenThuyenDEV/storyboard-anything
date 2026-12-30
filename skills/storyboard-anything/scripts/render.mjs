// Storyboard -> self-contained page -> silent video -> video with sound.
import { once } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { SKILL, chromePath, ffmpeg, ffmpegPath, run, seek2mp4Path } from './tools.mjs';

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' };

/** Write one HTML file with styles, script and images inside. Open it with ?play to watch it in a browser. */
export function writePage(timed, file) {
  const scenes = timed.scenes.map((s) => {
    if (s.type !== 'image') return s;
    const mime = MIME[path.extname(s.src).toLowerCase()];
    if (!mime) throw new Error(`${s.src}: use png, jpg, webp or gif`);
    return { ...s, data: `data:${mime};base64,${fs.readFileSync(path.resolve(timed.dir, s.src)).toString('base64')}` };
  });
  const { dir, ...rest } = timed; // the local folder stays out of the page
  const data = JSON.stringify({ ...rest, scenes }).replaceAll('<', '\\u003c');
  const read = (f) => fs.readFileSync(path.join(SKILL, 'assets', f), 'utf8');
  fs.writeFileSync(file, `<!doctype html><html lang="${String(timed.lang ?? 'en').replace(/[^\w-]/g, '')}"><meta charset="utf-8"><title>storyboard</title><style>${read('style.css')}</style><body><script>window.BOARD=${data}</script><script>${read('runtime.js')}</script></body></html>`);
}

/** Open the page in headless Chrome and hand it to `use`. */
export async function withPage(file, format, use) {
  const executablePath = chromePath();
  if (!executablePath) throw new Error('Chrome, Edge or Chromium not found. Set CHROME_PATH.');
  const { default: puppeteer } = await import('puppeteer-core').catch(() => { throw new Error(`puppeteer-core is missing. Run "npm install" in ${SKILL}`); });
  // software drawing: a busy GPU made every screenshot wait about a second
  const browser = await puppeteer.launch({ executablePath, headless: true, args: ['--hide-scrollbars', '--force-color-profile=srgb', '--disable-gpu'] });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewport({ width: format.width, height: format.height });
    await page.goto(pathToFileURL(file).href);
    if (errors.length) throw new Error(`page error: ${errors[0]}`);
    await page.evaluate(() => window.ready);
    return await use(page);
  } finally {
    await close(browser);
  }
}

/** Let Chrome quit by itself. puppeteer kills it after 5 seconds, and on a busy Windows machine that prints "ERROR: The process ... could not be terminated". */
async function close(browser) {
  const chrome = browser.process();
  if (chrome && chrome.exitCode === null && chrome.signalCode === null) {
    const gone = once(chrome, 'exit', { signal: AbortSignal.timeout(30_000) }).catch(() => {});
    await browser.target().createCDPSession().then((cdp) => cdp.send('Browser.close')).catch(() => {});
    await gone;
  }
  await browser.close();
}

const BT709 = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];

async function renderInChrome(page, timed, out) {
  const frames = Math.round(timed.duration * timed.fps);
  let shots = 0;
  await ffmpeg(['-y', '-f', 'image2pipe', '-c:v', 'png', '-framerate', String(timed.fps), '-i', '-', '-frames:v', String(frames),
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', ...BT709, '-movflags', '+faststart', out], {
    input: async (stdin) => {
      let last, png;
      for (let i = 0; i < frames; i++) {
        const state = await page.evaluate((t) => window.seek(t), i / timed.fps);
        if (state !== last) { // things arrive and hold still, so most frames repeat the one before
          png = await page.screenshot({ type: 'png', optimizeForSpeed: true });
          last = state;
          shots++;
        }
        if (stdin.destroyed) return; // ffmpeg stopped; run() reports why
        if (!stdin.write(png)) await once(stdin, 'drain').catch(() => {});
      }
    },
  });
  return `chrome, ${shots} pictures for ${frames} frames`;
}

/** Silent video. renderer: 'auto' uses seek2mp4 when it is installed. */
export async function renderVideo(page, pageFile, timed, out, renderer = 'auto') {
  const cli = renderer === 'chrome' ? undefined : seek2mp4Path();
  if (renderer === 'seek2mp4' && !cli) throw new Error('seek2mp4 is not installed. Run "npm install seek2mp4" and "npx seek2mp4 setup", or use --renderer chrome.');
  if (!cli) return renderInChrome(page, timed, out);
  const { width, height } = timed.format;
  const args = [cli, 'render', pageFile, '-o', out, '--width', width, '--height', height, '--fps', timed.fps, '--duration', timed.duration, '--seek', 'custom', '--preset', 'quality'];
  if (process.env.FFMPEG_PATH) args.push('--ffmpeg', ffmpegPath());
  await run(process.execPath, args.map(String));
  return 'seek2mp4';
}

/** Add voices and music. Returns false when the storyboard has no sound. */
export async function addSound(timed, silent, out) {
  const voices = timed.scenes.filter((s) => s.voice);
  if (!voices.length && !timed.music) return false;
  const file = (f) => path.resolve(timed.dir, f);
  const inputs = ['-i', silent, ...voices.flatMap((s) => ['-i', file(s.voice)])];
  if (timed.music) inputs.push('-stream_loop', '-1', '-i', file(timed.music));
  const stereo = 'aresample=48000,aformat=channel_layouts=stereo';
  const chain = voices.map((s, i) => `[${i + 1}:a]${stereo},adelay=${Math.round(s.start * 1000)}:all=1[v${i}]`);
  const names = voices.map((_, i) => `[v${i}]`);
  if (timed.music) {
    chain.push(`[${voices.length + 1}:a]${stereo},volume=${timed.musicVolume ?? (voices.length ? 0.12 : 0.6)},afade=t=out:st=${Math.max(0, timed.duration - 1)}:d=1[m]`);
    names.push('[m]');
  }
  chain.push(`${names.join('')}amix=inputs=${names.length}:duration=longest:normalize=0,apad,atrim=0:${timed.duration},loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]`);
  await ffmpeg(['-y', ...inputs, '-filter_complex', chain.join(';'), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', String(timed.duration), '-movflags', '+faststart', out]);
  return true;
}
