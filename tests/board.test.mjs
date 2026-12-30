// Rules only: no browser, no ffmpeg.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { captions, lint, load, PRESETS, SCENES, srt, THEMES, timeline } from '../skills/storyboard-anything/scripts/board.mjs';
import { notes, problems } from '../tools/version.mjs';
import { studyFrames } from '../skills/storyboard-anything/scripts/check.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skill = path.join(root, 'skills/storyboard-anything');
const hook = { type: 'hook', text: 'Hello there' };
const errors = (scenes, rest = {}) => lint({ scenes, ...rest }).filter((p) => p.level === 'error').map((p) => p.message).join(' | ');

test('every example passes lint', () => {
  assert.deepEqual(lint(load(path.join(skill, 'assets/example.json'))), []);
  for (const f of fs.readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json'))) {
    assert.deepEqual(lint(load(path.join(root, 'examples', f))), [], f);
  }
});

test('the examples in broken/ are refused', () => {
  const dir = path.join(root, 'examples/broken');
  for (const f of fs.readdirSync(dir)) assert.ok(lint(load(path.join(dir, f))).some((p) => p.level === 'error'), f);
});

test('a number without a source is refused', () => {
  assert.match(errors([hook, { type: 'stat', value: 90, suffix: '%', label: 'of people' }]), /needs a "source"/);
  assert.match(errors([hook, { type: 'bars', bars: [{ label: 'a', value: 1 }] }]), /needs a "source"/);
});

test('a statistic in any text is refused without a source', () => {
  for (const text of ['87% of people brush wrong', '9 out of 10 dentists', 'About 90 percent fail', 'Eighty-seven percent brush wrong', '87 phần trăm người đánh răng sai', 'Nine out of ten people', '1 in 3 people', '9 trên 10 người nói sai', 'Cứ 10 người thì 9 người sai', '90 Prozent', '7 of 10 people', 'Three in four workers', '73 pct of workers']) {
    assert.match(errors([{ type: 'hook', text }]), /is a statistic and needs a "source"/, text);
    assert.equal(errors([{ type: 'hook', text, source: 'A real publisher' }]), '', text);
  }
  assert.match(errors([{ ...hook, say: 'Eighty is 80% of a hundred.' }]), /"80%" is a statistic/);
  assert.equal(errors([{ type: 'hook', text: '3 words you read wrong in 2026, step 2 of 3, a two in one pan' }]), '');
});

test('pictures and music need credit', () => {
  assert.match(errors([hook, { type: 'image', src: 'x.png' }]), /needs a "credit"/);
  assert.match(errors([hook], { music: 'song.mp3' }), /"credits"/);
});

test('mistakes are named with the scene and the fix', () => {
  assert.match(errors([{ type: 'hok', text: 'x' }]), /unknown type "hok"/);
  assert.match(errors([hook, { type: 'list', items: Array(9).fill('x') }]), /most that stays readable is 6/);
  assert.match(errors([hook, { type: 'list', items: 'x' }]), /must be a list/);
  assert.match(errors([hook, { type: 'stat', value: '90%', label: 'x', source: 'y' }]), /must be a number/);
  assert.match(errors([hook], { preset: 'vine' }), /unknown preset/);
  assert.match(errors([]), /no scenes/);
  assert.equal(lint({ scenes: [{ type: 'end', text: 'x' }] })[0].level, 'warning');
});

test('values of the wrong kind are explained, never a JavaScript error', () => {
  const cases = [
    [[null], /a scene must look like/], [['x'], /a scene must look like/],
    [[{ type: 'hook', text: 2026 }], /"text" must be text in quotes/],
    [[{ ...hook, say: 5 }], /"say" must be text in quotes/],
    [[{ ...hook, seconds: '3' }], /without quotes/],
    [[hook, { type: 'list', items: [1, 2] }], /every entry of "items"/],
    [[hook, { type: 'code', lines: [{}] }], /every entry of "lines"/],
    [[hook, { type: 'chat', messages: ['hi'] }], /every message must look like/],
    [[hook, { type: 'word', word: 'knock', sounds: 'nok', silent: [9] }], /"silent" must be/],
  ];
  for (const [scenes, wanted] of cases) assert.match(errors(scenes), wanted, JSON.stringify(scenes));
  assert.match(errors([hook], { fps: 0 }), /"fps" must be/);
  assert.match(errors([hook], { lang: 'not a language' }), /unknown "lang"/);
  assert.match(errors({ type: 'hook' }), /no scenes/);
});

test('a misspelled field is pointed out', () => {
  const found = lint({ presets: 'square', scenes: [{ ...hook, duration: 9 }] });
  assert.ok(found.every((p) => p.level === 'warning'));
  assert.match(found.map((p) => p.message).join(' | '), /"presets" is not a field.*"duration" does nothing in "hook"/);
});

test('Vietnamese is recognised, and lang wins when it is given', () => {
  assert.equal(timeline({ scenes: [{ type: 'hook', text: 'Đừng nói thế' }] }).lang, 'vi');
  assert.equal(timeline({ scenes: [{ type: 'hook', text: 'Café crème' }] }).lang, 'en');
  assert.equal(timeline({ lang: 'fr', scenes: [hook] }).lang, 'fr');
});

test('speech that is too fast is refused', () => {
  const say = 'one two three four five six seven eight nine ten';
  assert.match(errors([{ ...hook, say, seconds: 2 }]), /words per second/);
  assert.equal(errors([{ ...hook, say }]), '');
  assert.match(errors([hook, { type: 'list', items: Array(5).fill('six words in every single item'), seconds: 4 }]), /30 words on screen for 4.0 s/);
});

test('shorts over three minutes are refused', () => {
  const scenes = Array.from({ length: 4 }, () => ({ ...hook, seconds: 50 }));
  assert.match(errors(scenes, { preset: 'shorts' }), /longer than the 180 s/);
  assert.equal(errors(scenes, { preset: 'reels' }), '');
});

test('scenes follow each other on whole frames, and a voice is never cut', () => {
  const t = timeline({ scenes: [{ ...hook, seconds: 2.01 }, hook, { ...hook, seconds: 1 }] }, [0, 0, 5]);
  t.scenes.slice(1).forEach((s, i) => assert.ok(Math.abs(s.start - (t.scenes[i].start + t.scenes[i].duration)) < 1e-9));
  for (const s of t.scenes) assert.ok(Math.abs(s.duration * 30 - Math.round(s.duration * 30)) < 1e-9);
  assert.ok(t.scenes[2].duration >= 5);
});

test('captions keep every word, in order, inside the scene', () => {
  const say = 'Knock. The K is silent, so you say it like this: nok.';
  const groups = captions(say, 5);
  assert.equal(groups.flatMap((g) => g.words.map((w) => w.text)).join(' '), say);
  assert.ok(groups.at(-1).end <= 5);
  assert.ok(groups.every((g) => g.words.map((w) => w.text).join(' ').length <= 34));
  const last = captions('By about 1700, most speakers had dropped it.', 5).at(-1);
  assert.ok(last.words.length > 2, 'no lonely last word');
  assert.match(srt(timeline({ scenes: [{ ...hook, say }] })), /^1\n00:00:00,050 --> /);
});

test('frame study finds flashes, black and frozen stretches, and ignores a normal cut', () => {
  const size = 72 * 128;
  // half dark, half light, so that a frame is never "empty"
  const film = (levels) => Buffer.concat(levels.map((v, f) => { const b = Buffer.alloc(size, v); b.fill(v ? Math.min(255, v + 40) : 0, 0, size / 2); b[size - 1] = (f % 2) * 90; return b; }));
  const calm = Array(30).fill(100);
  assert.deepEqual(studyFrames(film([...calm, ...Array(30).fill(180)]), 30).flashes, []);
  assert.equal(studyFrames(film([...calm, 200, 200, ...calm]), 30).flashes.length, 1);
  assert.equal(studyFrames(film([...calm, ...Array(5).fill(0)]), 30).dark.length, 5);
  assert.equal(studyFrames(Buffer.alloc(size * 30 * 5, 120), 30).still.length, 1);
  assert.ok(studyFrames(Buffer.alloc(size, 120), 30).firstSpread < 1);
});

test('theme colours are readable (WCAG 4.5:1)', () => {
  const css = fs.readFileSync(path.join(skill, 'assets/style.css'), 'utf8');
  const light = (hex) => {
    const full = hex.length === 4 ? hex.replace(/[\da-f]/gi, '$&$&') : hex;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(full.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const theme of THEMES) {
    const c = Object.fromEntries([...css.match(new RegExp(`data-theme=${theme}\\]\\{([^}]+)`))[1].matchAll(/--(\w+):(#[\da-f]+)/gi)].map((m) => [m[1], m[2]]));
    for (const [a, b] of [['ink', 'bg'], ['ink', 'card'], ['ink', 'soft'], ['on', 'accent'], ['good', 'card'], ['bad', 'card']]) {
      assert.ok(ratio(c[a], c[b]) >= 4.5, `${theme}: ${a} on ${b} is ${ratio(c[a], c[b]).toFixed(2)}`);
    }
  }
});

test('the documentation lists what the code supports', () => {
  const doc = fs.readFileSync(path.join(skill, 'references/storyboard-format.md'), 'utf8');
  for (const name of [...Object.keys(SCENES), ...Object.keys(PRESETS), ...THEMES]) assert.ok(doc.includes(`\`${name}\``), name);
});

test('SKILL.md follows the Agent Skills format', () => {
  const text = fs.readFileSync(path.join(skill, 'SKILL.md'), 'utf8');
  const [, head] = text.split('---');
  const description = head.match(/^description: (.+)$/m)[1];
  assert.equal(head.match(/^name: (.+)$/m)[1], path.basename(skill));
  assert.ok(description.length <= 1024);
  assert.ok(!description.includes(': '), 'an unquoted colon breaks YAML');
  assert.ok(text.split('\n').length < 500);
  assert.equal(fs.readFileSync(path.join(skill, 'LICENSE'), 'utf8'), fs.readFileSync(path.join(root, 'LICENSE'), 'utf8'));
  for (const file of ['SKILL.md', ...fs.readdirSync(path.join(skill, 'references')).map((f) => `references/${f}`)]) {
    const body = fs.readFileSync(path.join(skill, file), 'utf8');
    for (const [, target] of body.matchAll(/\]\((?!https?:|#)([^)]+)\)/g)) assert.ok(fs.existsSync(path.join(skill, path.dirname(file), target)), `${file}: ${target}`);
  }
});

test('one version number everywhere, with a changelog entry', () => {
  const { version, out } = problems();
  assert.deepEqual(out, []);
  assert.match(problems('v0.0.1').out.join(), /does not match/);
  assert.ok(!notes(version).includes('## ['));
});

test('links between documents exist', () => {
  for (const doc of fs.readdirSync(root).filter((f) => f.endsWith('.md'))) {
    for (const [, target] of fs.readFileSync(path.join(root, doc), 'utf8').matchAll(/\]\((?!https?:|#)([^)#]+)/g)) assert.ok(fs.existsSync(path.join(root, target)), `${doc}: ${target}`);
  }
});
