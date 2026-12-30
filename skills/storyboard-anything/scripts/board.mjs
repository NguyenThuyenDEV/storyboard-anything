// Storyboard rules: read, lint, time. No browser and no ffmpeg in here.
import fs from 'node:fs';
import path from 'node:path';

// Safe insets in pixels. `side` is the wider right/left inset used for captions, which sit
// where phone apps draw their buttons. See references/platform-presets.md for where these come from.
const VERTICAL = { width: 1080, height: 1920, safe: { top: 150, bottom: 480, x: 84, side: 150 }, captionHeight: 250 };
export const PRESETS = {
  tiktok: { ...VERTICAL },
  reels: { ...VERTICAL },
  shorts: { ...VERTICAL, maxSeconds: 180 },
  portrait: { width: 1080, height: 1350, safe: { top: 80, bottom: 80, x: 84, side: 100 }, captionHeight: 220 },
  square: { width: 1080, height: 1080, safe: { top: 70, bottom: 70, x: 84, side: 100 }, captionHeight: 200 },
  landscape: { width: 1920, height: 1080, safe: { top: 70, bottom: 80, x: 160, side: 300 }, captionHeight: 160 },
};
export const THEMES = ['paper', 'night', 'mint', 'grape'];

// type: [required fields, how many things appear one after another]
export const SCENES = {
  hook: [['text'], () => 1],
  stat: [['value', 'label', 'source'], () => 2],
  list: [['items'], (s) => s.items.length],
  steps: [['items'], (s) => s.items.length],
  compare: [['wrong', 'right'], () => 3],
  word: [['word', 'sounds'], () => 3],
  bars: [['bars', 'source'], (s) => s.bars.length],
  chat: [['messages'], (s) => s.messages.length],
  code: [['lines'], (s) => s.lines.length],
  image: [['src', 'credit'], () => 2],
  end: [['text'], () => 2],
};
// Every field a scene can have, so that a misspelled one is noticed. The first list is for any scene.
const ANY = ['type', 'say', 'voice', 'seconds', 'pop', 'source'];
const EXTRA = { hook: ['kicker'], stat: ['prefix', 'suffix', 'decimals'], list: ['title'], steps: ['title'], compare: ['title', 'note'], word: ['silent', 'note', 'kicker'], bars: ['title', 'suffix', 'prefix', 'decimals'], chat: ['title'], code: ['title'], image: ['title', 'text', 'box'], end: ['action'] };
const TOP = ['preset', 'theme', 'font', 'lang', 'fps', 'music', 'musicVolume', 'credits', 'scenes', 'dir', 'name'];
const TEXTS = ['text', 'kicker', 'title', 'label', 'wrong', 'right', 'note', 'action', 'word', 'sounds', 'source', 'credit', 'say', 'src', 'voice', 'prefix', 'suffix'];
// "87%", "90 percent", "9 out of 10", "1 in 3": claims about the world, not counts of things on screen
const COUNT = '(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten)';
const STATISTIC = new RegExp(`\\d[\\d.,]*\\s?%|\\S+\\s+(?:percent|per cent|pct|phần trăm|por ciento|pour cent|por cento|prozent|persen)|\\b${COUNT} (?:out of|trên) ${COUNT}\\b|\\bcứ ${COUNT} người|\\b\\d+ of 10{1,3}\\b|\\b${COUNT} in (?!one\\b|1\\b)${COUNT}\\b`, 'i');
const LIMITS = { items: 6, bars: 6, messages: 5, lines: 8 };
const words = (s) => (s || '').replaceAll('*', '').split(/\s+/).filter(Boolean);
const MAX_RATE = 3.4; // spoken words per second a caption can still be read at
const MAX_READ = 5; // words on screen per second; most adults read silently at about 4
const onScreen = (s) => ['kicker', 'title', 'text', 'label', 'wrong', 'right', 'note', 'action'].flatMap((f) => words(s[f]))
  .concat(...[s.items ?? s.lines, s.messages, s.bars].map((list) => [].concat(list ?? []).flatMap((x) => words(String(x?.text ?? x?.label ?? x)))));

export function load(file) {
  let board;
  try {
    board = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch (e) {
    throw new Error(`${file}: ${e.code === 'ENOENT' ? 'file not found' : 'not valid JSON. ' + e.message}`);
  }
  return { ...board, dir: path.dirname(path.resolve(file)), name: path.basename(file).replace(/(\.storyboard)?\.json$/, '') };
}

/** The language code if this machine knows it, otherwise undefined. */
function language(code) {
  try {
    return Intl.NumberFormat.supportedLocalesOf(code)[0];
  } catch {
    return undefined;
  }
}

/** Are the values of a scene of the kind the drawing code expects? */
function shape(s, add) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return add('error', 'a scene must look like { "type": "hook", "text": "..." }');
  if (!SCENES[s.type]) return add('error', `unknown type "${s.type}". Use one of: ${Object.keys(SCENES).join(', ')}`);
  for (const f of TEXTS) if (s[f] !== undefined && typeof s[f] !== 'string') add('error', `"${f}" must be text in quotes`);
  for (const f of ['items', 'lines']) if (Array.isArray(s[f]) && s[f].some((x) => typeof x !== 'string' || !x.trim())) add('error', `every entry of "${f}" must be text in quotes`);
  if (Array.isArray(s.messages) && s.messages.some((m) => typeof m?.text !== 'string' || !['me', 'them'].includes(m.from))) add('error', 'every message must look like { "from": "me" or "them", "text": "..." }');
  if (s.seconds !== undefined && !(typeof s.seconds === 'number' && s.seconds >= 0.5 && s.seconds <= 60)) add('error', '"seconds" must be a number between 0.5 and 60, without quotes');
  if (s.silent !== undefined && !(Array.isArray(s.silent) && s.silent.every((n) => Number.isInteger(n) && n >= 0 && n < [...String(s.word ?? '')].length))) add('error', '"silent" must be a list of letter positions in "word", counted from 0');
  if (s.box !== undefined && !(Array.isArray(s.box) && s.box.length === 4 && s.box.every((n) => typeof n === 'number' && n >= 0 && n <= 100))) add('error', '"box" must be [left, top, width, height] in percent');
  const known = [...ANY, ...SCENES[s.type][0], ...EXTRA[s.type]];
  for (const f of Object.keys(s).filter((k) => !known.includes(k))) add('warning', `"${f}" does nothing in "${s.type}". Known: ${known.slice(1).join(', ')}`);
}

/** Problems that can be seen without rendering. level is 'error' (stops the build) or 'warning'. */
export function lint(board) {
  const out = [];
  const add = (level, scene, message) => out.push({ level, scene, message });
  const preset = PRESETS[board.preset ?? 'shorts'];
  if (!preset) add('error', null, `unknown preset "${board.preset}". Use one of: ${Object.keys(PRESETS).join(', ')}`);
  if (board.theme && !THEMES.includes(board.theme)) add('error', null, `unknown theme "${board.theme}". Use one of: ${THEMES.join(', ')}`);
  if (!Array.isArray(board.scenes) || !board.scenes.length) {
    add('error', null, 'no scenes: the file needs { "scenes": [ ... ] } with at least one scene');
    return out;
  }
  if (board.lang !== undefined && !language(board.lang)) add('error', null, `unknown "lang" ${JSON.stringify(board.lang)}. Use a code such as "en", "vi" or "pt-BR"`);
  if (board.fps !== undefined && !(board.fps >= 10 && board.fps <= 60)) add('error', null, '"fps" must be a number from 10 to 60');
  for (const f of Object.keys(board).filter((k) => !TOP.includes(k))) add('warning', null, `"${f}" is not a field of a storyboard and does nothing. Known: ${TOP.slice(0, -2).join(', ')}`);
  board.scenes.forEach((s, i) => shape(s, (level, message) => add(level, i + 1, message)));
  if (out.some((p) => p.level === 'error')) return out; // the rules below need the right kinds of values
  const exists = (f) => fs.existsSync(path.resolve(board.dir ?? '.', f));
  if (board.scenes[0].type !== 'hook') add('warning', 1, 'the first scene is not a hook; the opening frame decides whether people stay');
  board.scenes.forEach((s, i) => {
    const n = i + 1;
    const missing = SCENES[s.type][0].filter((f) => s[f] === undefined || s[f] === '' || s[f]?.length === 0);
    for (const f of missing) {
      add('error', n, f === 'source' ? 'a number needs a "source": who published it' : f === 'credit' ? 'an image needs a "credit": where it is from and its licence' : `"${s.type}" needs "${f}"`);
    }
    for (const [f, max] of Object.entries(LIMITS)) {
      if (s[f] !== undefined && !Array.isArray(s[f])) add('error', n, `"${f}" must be a list`);
      else if (s[f]?.length > max) add('error', n, `${s[f].length} ${f}, the most that stays readable is ${max}. Split the scene`);
    }
    if (s.type === 'stat' && typeof s.value !== 'number' && !missing.includes('value')) add('error', n, '"value" must be a number, put text in "prefix" or "suffix"');
    if (s.type === 'bars' && Array.isArray(s.bars) && s.bars.some((b) => !b.label || !(b.value >= 0))) add('error', n, 'every bar needs a "label" and a "value" of 0 or more');
    const claim = [...onScreen(s), '|', ...words(s.say)].join(' ');
    if (!s.source && !missing.includes('source') && STATISTIC.test(claim)) add('error', n, `"${claim.match(STATISTIC)[0]}" is a statistic and needs a "source": who published it. Without one, leave the number out`);
    if (s.type === 'hook' && words(s.text).length > 12) add('warning', n, `hook has ${words(s.text).length} words; aim for 12 or fewer`);
    if (s.type === 'image' && s.src && !exists(s.src)) add('error', n, `image not found: ${s.src}`);
    if (s.voice && !exists(s.voice)) add('error', n, `voice file not found: ${s.voice}`);
  });
  if (board.music) {
    if (!exists(board.music)) add('error', null, `music file not found: ${board.music}`);
    if (!board.credits?.length) add('error', null, 'music needs an entry in "credits": title, author and licence');
  }
  if (out.some((p) => p.level === 'error')) return out;
  const timed = timeline(board);
  timed.scenes.forEach((s, i) => {
    const rate = words(s.say).length / s.duration;
    if (rate > MAX_RATE) add('error', i + 1, `${rate.toFixed(1)} words per second in "say"; ${MAX_RATE} is the most people can follow. Cut words or raise "seconds"`);
    const read = onScreen(s).length;
    if (read / s.duration > MAX_READ) add('error', i + 1, `${read} words on screen for ${s.duration.toFixed(1)} s. People need about ${(read / 4).toFixed(0)} s to read them. Cut words or raise "seconds"`);
  });
  if (preset.maxSeconds && timed.duration > preset.maxSeconds) add('error', null, `${timed.duration.toFixed(0)} s is longer than the ${preset.maxSeconds} s this preset allows`);
  return out;
}

/** Give every scene a start and duration. voiceSeconds[i] is the measured length of that scene's voice file. */
export function timeline(board, voiceSeconds = []) {
  let start = 0;
  const fps = board.fps ?? 30;
  const scenes = board.scenes.map((s, i) => {
    const count = SCENES[s.type][1](s);
    const natural = voiceSeconds[i] ? voiceSeconds[i] + 0.35 : Math.max(2.2, words(s.say).length / 2.6 + 0.6, count * 0.9 + 1.2, onScreen(s).length / 4);
    // a voice is never cut off, even when "seconds" is shorter
    const wanted = voiceSeconds[i] ? Math.max(s.seconds ?? 0, natural) : s.seconds ?? natural;
    const duration = Math.round(wanted * fps) / fps;
    const step = count > 1 ? Math.min(1.5, (duration * 0.7) / count) : 0;
    const scene = { ...s, start, duration, step, captions: captions(s.say, duration) };
    start = Math.round((start + duration) * fps) / fps;
    return scene;
  });
  // letters only Vietnamese uses: its numbers and labels differ from English
  const lang = board.lang ?? (/[đơưạ-ỹ]/i.test(JSON.stringify(scenes)) ? 'vi' : 'en');
  return { ...board, lang, fps, preset: board.preset ?? 'shorts', theme: board.theme ?? 'paper', format: PRESETS[board.preset ?? 'shorts'], scenes, duration: start };
}

const MAX_CAPTION = 34; // letters shown at once
/** Cut one sentence into groups of similar length, so that no word is left alone. */
function split(list) {
  const width = (i, j) => list.slice(i, j).join(' ').length;
  const total = width(0, list.length), aim = total / Math.ceil(total / MAX_CAPTION);
  const best = [{ cost: 0 }];
  for (let j = 1; j <= list.length; j++) {
    for (let i = j - 1; i >= 0; i--) {
      const w = width(i, j);
      if (w > MAX_CAPTION && i < j - 1) break;
      const cost = best[i].cost + (w - aim) ** 2;
      if (!best[j] || cost < best[j].cost) best[j] = { cost, from: i };
    }
  }
  const cuts = [];
  for (let j = list.length; j > 0; j = best[j].from) cuts.unshift(list.slice(best[j].from, j));
  return cuts;
}

/** Split "say" into short groups that end with the sentence, each word timed by its length. */
export function captions(say, duration) {
  const list = words(say);
  if (!list.length) return [];
  const sentences = [[]];
  for (const w of list) {
    sentences.at(-1).push(w);
    if (/[.!?…]$/.test(w)) sentences.push([]);
  }
  const weight = (w) => w.length + 2 + (/[.,!?;:]$/.test(w) ? 4 : 0);
  const total = list.reduce((sum, w) => sum + weight(w), 0), span = duration - 0.25;
  let t = 0.05;
  return sentences.filter((s) => s.length).flatMap(split).map((group) => {
    const start = t;
    const timed = group.map((text) => {
      const at = t;
      t += (weight(text) / total) * span;
      return { text, at };
    });
    return { start, end: t, words: timed };
  });
}

export function srt(timed) {
  const stamp = (t) => new Date(Math.round(t * 1000)).toISOString().slice(11, 23).replace('.', ',');
  return timed.scenes.flatMap((s) => s.captions.map((g) => [s.start + g.start, s.start + g.end, g.words.map((w) => w.text).join(' ')]))
    .map(([a, b, text], i) => `${i + 1}\n${stamp(a)} --> ${stamp(b)}\n${text}\n`).join('\n');
}
