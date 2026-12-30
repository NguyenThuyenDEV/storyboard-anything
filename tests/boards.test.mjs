// Storyboards as people write them, in tests/boards. Each one must be accepted, or refused with a useful sentence.
// Accepted ones are measured in a real browser; a full video is built in build.test.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromePath, SKILL } from '../skills/storyboard-anything/scripts/tools.mjs';

const boards = fileURLToPath(new URL('./boards/', import.meta.url));
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'boards-'));
after(() => fs.rmSync(out, { recursive: true, force: true }));

const EXPECT = {
  'quiz.json': { code: 0 },
  'compare.json': { code: 0 },
  'chart.json': { code: 0 },
  'chat.json': { code: 0 },
  'code.json': { code: 0 },
  'vietnamese.json': { code: 0, page: /"lang":"vi"/ },
  'too-long.json': { code: 1, says: /too much text for the scene.*outside the safe area/ },
  'no-source.json': { code: 1, says: /a number needs a "source"/ },
  'broken-json.json': { code: 2, says: /not valid JSON/ },
};
const run = (file) => new Promise((resolve) => {
  const p = spawn(process.execPath, [path.join(SKILL, 'scripts/storyboard.mjs'), 'preview', path.join(boards, file), '--out', path.join(out, file)]);
  let text = '';
  for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { text += d; });
  p.on('close', (code) => resolve({ code, text: text.replaceAll('\n', ' ') }));
});
const noBrowser = (!chromePath() && 'Chrome not found') || (!fs.existsSync(path.join(SKILL, 'node_modules/puppeteer-core')) && 'run npm install in the skill folder');

test('every board in tests/boards has an expected result', () => {
  assert.deepEqual(fs.readdirSync(boards).filter((f) => f.endsWith('.json')).sort(), Object.keys(EXPECT).sort());
});

test('boards', { skip: noBrowser, concurrency: 3 }, async (t) => {
  await Promise.all(Object.entries(EXPECT).map(([file, want]) => t.test(file, async () => {
    const r = await run(file);
    assert.equal(r.code, want.code, r.text);
    if (want.code === 0) assert.doesNotMatch(r.text, /ERROR|warning/);
    if (want.says) assert.match(r.text, want.says);
    if (want.page) assert.match(fs.readFileSync(path.join(out, file, 'page.html'), 'utf8'), want.page);
  })));
});
