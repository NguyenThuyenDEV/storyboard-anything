// The whole path: needs ffmpeg, Chrome and "npm install" in the skill folder. Skipped when one is missing.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromePath, ffmpeg, hasFfmpeg, SKILL } from '../skills/storyboard-anything/scripts/tools.mjs';

const cli = fileURLToPath(new URL('../skills/storyboard-anything/scripts/storyboard.mjs', import.meta.url));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'storyboard-'));
after(() => fs.rmSync(dir, { recursive: true, force: true }));
const at = (name) => path.join(dir, name);
const run = (...args) => {
  const r = spawnSync(process.execPath, [cli, ...args, '--json'], { encoding: 'utf8' });
  return { code: r.status, stderr: r.stderr, ...(r.stdout ? JSON.parse(r.stdout) : {}) };
};
const build = (name, board) => {
  fs.writeFileSync(at(`${name}.json`), JSON.stringify(board));
  return run('build', at(`${name}.json`), '--out', at(name), '--renderer', 'chrome');
};
const messages = (r) => (r.problems ?? []).map((p) => p.message).join(' | ');
const noFfmpeg = !hasFfmpeg() && 'ffmpeg not found';
const noBrowser = noFfmpeg || (!chromePath() && 'Chrome not found') || (!fs.existsSync(path.join(SKILL, 'node_modules/puppeteer-core')) && 'run npm install in the skill folder');

test('build makes a video with a voice at normal loudness, and leaves local paths out', { skip: noBrowser }, async () => {
  await ffmpeg(['-y', '-f', 'lavfi', '-i', 'sine=frequency=300:duration=2,volume=0.05', at('voice.wav')]);
  const r = build('good', { preset: 'square', scenes: [{ type: 'hook', text: 'It *works*', voice: 'voice.wav', say: 'It works.' }, { type: 'list', items: ['One', 'Two'], seconds: 1.5 }], credits: ['test tone'] });
  assert.equal(r.code, 0, messages(r) + r.stderr);
  assert.deepEqual([r.facts.width, r.facts.height, r.facts.sound], [1080, 1080, true]);
  assert.ok(Math.abs(r.facts.lufs + 14) < 3, `loudness ${r.facts.lufs}`);
  for (const f of ['video.mp4', 'cover.png', 'sheet.jpg', 'captions.srt', 'credits.txt', 'report.json']) assert.ok(fs.statSync(path.join(at('good'), f)).size > 0, f);
  assert.ok(!fs.readFileSync(path.join(at('good'), 'page.html'), 'utf8').includes(path.basename(dir)));
});

test('text that does not fit stops the build, and no video is left behind', { skip: noBrowser }, () => {
  fs.mkdirSync(at('bad'));
  fs.writeFileSync(path.join(at('bad'), 'video.mp4'), 'an older video');
  const r = build('bad', { preset: 'square', scenes: [{ type: 'hook', text: 'Hi' }, { type: 'list', items: Array(6).fill('a sentence that is much too long to share one screen with five others like it, whatever the size of the letters may be') }] });
  assert.equal(r.code, 1);
  assert.match(messages(r), /too much text/);
  assert.ok(!fs.existsSync(path.join(at('bad'), 'video.mp4')));
});

test('a word or number wider than the screen is caught in every kind of scene', { skip: noBrowser }, () => {
  const long = 'pneumonoultramicroscopicsilicovolcanoconiosis';
  const scenes = [{ type: 'word', word: long, sounds: 'x' }, { type: 'hook', text: long }, { type: 'stat', value: 123456789012345, label: 'x', source: 'x' }, { type: 'list', items: [long + long] }, { type: 'chat', messages: [{ from: 'me', text: long + long }] }];
  const r = build('wide', { scenes });
  assert.equal(r.code, 1, messages(r));
  scenes.forEach((_, i) => assert.ok(r.problems.some((p) => p.level === 'error' && p.scene === i + 1), `scene ${i + 1}: ${messages(r)}`));
});

test('text in the storyboard is shown, not run', { skip: noBrowser }, () => {
  const r = build('inject', { preset: 'square', scenes: [{ type: 'hook', text: '</script> <b>hi</b> <img src=x>', seconds: 1.5 }] });
  assert.equal(r.code, 0, messages(r) + r.stderr);
});

test('check finds a flash, black frames and a missing sound track in any video', { skip: noFfmpeg }, async () => {
  const flash = "geq=lum='if(between(N,20,22),230,60+60*X/W)':cb=128:cr=128";
  await ffmpeg(['-y', '-f', 'lavfi', '-i', `color=gray:s=320x568:r=30:d=2,${flash}`, '-pix_fmt', 'yuv420p', at('flash.mp4')]);
  const a = run('check', at('flash.mp4'));
  assert.equal(a.code, 1);
  assert.match(messages(a), /flash at 0\.67 s/);
  assert.match(messages(a), /no sound track/);
  await ffmpeg(['-y', '-f', 'lavfi', '-i', 'color=black:s=320x568:r=30:d=1', '-pix_fmt', 'yuv420p', at('black.mp4')]);
  assert.match(messages(run('check', at('black.mp4'))), /first frame is empty.*black frames/);
});

test('a wrong command or file explains itself with exit code 2', () => {
  assert.equal(run('build', at('nothing.json')).code, 2);
  assert.match(run('build', at('nothing.json')).stderr, /file not found/);
  assert.match(run('fly').stderr, /unknown command/);
});
