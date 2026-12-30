// Draws the storyboard and exposes window.seek(t). The picture at time t depends on t alone,
// so frames can be rendered in any order. Nothing drifts: things arrive, then hold still.
(() => {
  const B = window.BOARD, F = B.format, S = F.safe, root = document.documentElement;
  const unit = Math.min(F.width, F.height) / 1080, spoken = B.scenes.some((s) => s.captions.length);
  const stageBottom = S.bottom + (spoken ? F.captionHeight + 20 : 0);
  root.dataset.theme = B.theme;
  const vars = { w: F.width, h: F.height, u: unit, x: S.x, side: S.side, top: S.top, bottom: S.bottom, 'stage-bottom': stageBottom, cap: F.captionHeight, 'stage-h': F.height - S.top - stageBottom };
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(`--${k}`, `${v}px`);
  root.style.setProperty('--font', `${B.font ? `"${B.font}",` : ''}Inter,"Segoe UI","Helvetica Neue",Arial,"Noto Sans",sans-serif`);

  const LABELS = { en: ['Source', 'say'], vi: ['Nguồn', 'đọc là'], es: ['Fuente', 'se dice'], fr: ['Source', 'se dit'], de: ['Quelle', 'sprich'], pt: ['Fonte', 'diga'], id: ['Sumber', 'baca'] };
  const [SOURCE, SAY] = LABELS[B.lang.split('-')[0]] ?? LABELS.en;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const rich = (s) => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');
  // text block. `at` is when it arrives (seconds into the scene), `kind` how
  const T = (cls, text, at, kind = 'rise') => `<div class="${cls}" data-t data-at="${at}" data-kind="${kind}">${rich(text)}</div>`;
  const icon = { bad: 'M5 5 19 19M19 5 5 19', good: 'M4 13 10 19 20 6' };
  const mark = (k) => `<svg class="verdict" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="${icon[k]}"/></svg>`;
  const number = (v, s) => `${s.prefix ?? ''}${v.toLocaleString(B.lang, { minimumFractionDigits: s.decimals ?? 0, maximumFractionDigits: s.decimals ?? 0 })}${s.suffix ?? ''}`;
  const title = (s) => (s.title ? T('f2', s.title, 0) : '');
  const source = (s, at) => T('src', `${SOURCE}: ${s.source}`, at, 'show');

  const draw = {
    hook: (s) => (s.kicker ? T('kicker f4', s.kicker, 0) : '') + T('f1', s.text, 0),
    stat: (s) => `<div class="big" data-t data-at="0" data-kind="count">${esc(number(s.value, s))}</div>` + T('f2', s.label, s.step * 0.6) + source(s, s.step),
    list: (s) => title(s) + s.items.map((x, i) => `<div class="card f3" data-at="${i * s.step}" data-kind="rise"><i class="dot"></i><span data-t>${rich(x)}</span></div>`).join(''),
    steps: (s) => title(s) + `<div class="body steps">${s.items.map((x, i) => `<div class="card f3" data-at="${i * s.step}" data-kind="rise"><span class="num">${i + 1}</span><span data-t>${rich(x)}</span></div>`).join('')}</div>`,
    compare: (s) => title(s)
      + `<div class="card f2 bad" data-at="0" data-kind="rise">${mark('bad')}<span data-t><span class="struck" data-at="${s.step * 0.6}" data-kind="mark">${rich(s.wrong)}</span></span></div>`
      + `<div class="card f2 good" data-at="${s.step}" data-kind="rise">${mark('good')}<span data-t>${rich(s.right)}</span></div>`
      + (s.note ? T('f3', s.note, s.step * 2) : ''),
    word: (s) => (s.kicker ? T('kicker f4', s.kicker, 0) : '')
      + `<div class="letters" data-t data-at="0" data-kind="rise">${[...s.word].map((c, i) => ((s.silent ?? []).includes(i) ? `<span class="mute">${esc(c)}<i data-at="${s.step * 0.5}" data-kind="show"></i></span>` : `<span>${esc(c)}</span>`)).join('')}</div>`
      + T('f2', `${SAY} *${s.sounds}*`, s.step) + (s.note ? T('f3', s.note, s.step * 2) : ''),
    bars: (s) => {
      const top = Math.max(...s.bars.map((b) => b.value)) || 1;
      return title(s) + s.bars.map((b, i) => `<div class="bar" data-at="${i * s.step}" data-kind="rise"><header class="f3"><span data-t>${rich(b.label)}</span><span data-t>${esc(b.show ?? number(b.value, s))}</span></header><div class="track"><i style="width:${(100 * b.value) / top}%" data-at="${i * s.step}" data-kind="wipe"></i></div></div>`).join('') + source(s, 0);
    },
    chat: (s) => title(s) + s.messages.map((m, i) => T(`bubble f3 ${m.from === 'me' ? 'me' : ''}`, m.text, i * s.step)).join(''),
    code: (s) => title(s) + `<div class="term f4" data-at="0" data-kind="rise"><div class="dots"><i></i><i></i><i></i></div>${s.lines.map((l, i) => `<div class="${l.startsWith('$ ') ? 'cmd' : l.startsWith('ok ') ? 'ok' : ''}" data-t data-at="${i * s.step}" data-kind="show">${esc(l.replace(/^(\$|ok) /, ''))}</div>`).join('')}</div>`,
    image: (s) => title(s) + `<div class="pic" data-at="0" data-kind="rise"><img src="${s.data}" alt="">${s.box ? `<u style="left:${s.box[0]}%;top:${s.box[1]}%;width:${s.box[2]}%;height:${s.box[3]}%" data-at="${s.step}" data-kind="show"></u>` : ''}</div>` + T('src', s.credit, 0) + (s.text ? T('f3', s.text, s.step) : ''),
    end: (s) => T('f1', s.text, 0) + (s.action ? T('cta f3', s.action, s.step) : ''),
  };
  // large still shapes, a different one per scene, mostly in the area apps cover with their own buttons
  const art = (i) => {
    const w = F.width, h = F.height, m = Math.min(w, h), c = 'currentColor';
    return `<svg class="art" style="inset:0" width="${w}" height="${h}">${[
      `<circle cx="${w * 0.86}" cy="${h * 0.93}" r="${m * 0.42}" fill="${c}"/>`,
      Array.from({ length: 5 }, (_, k) => `<circle cx="${w * 0.08}" cy="${h}" r="${m * (0.14 + k * 0.11)}" fill="none" stroke="${c}" stroke-width="${m * 0.045}"/>`).join(''),
      Array.from({ length: 9 }, (_, k) => `<path d="M${w * (k / 6 - 0.35)} ${h}l${m * 0.42} ${-m * 0.42}" stroke="${c}" stroke-width="${m * 0.07}"/>`).join(''),
      `<path d="M0 ${h}V${h * 0.84}L${w * 0.3} ${h * 0.77}L${w * 0.62} ${h * 0.86}L${w} ${h * 0.75}V${h}Z" fill="${c}"/>`,
    ][i % 4]}</svg>`;
  };

  document.body.innerHTML = `<div id="frame">${B.scenes.map((s, i) => `<section class="scene${s.pop ? ' pop' : ''}">${art(i)}<div class="stage"><div class="body">${draw[s.type](s)}${s.source && !['stat', 'bars'].includes(s.type) ? source(s, i ? s.duration * 0.72 : 0) : ''}</div></div><div class="caption">${s.captions.map((g) => `<p data-t>${g.words.map((w) => `<b>${esc(w.text)}</b>`).join(' ')}</p>`).join('')}</div></section>`).join('')}</div>`;
  const frame = document.getElementById('frame');
  const views = [...document.querySelectorAll('.scene')].map((el, i) => ({
    el, scene: B.scenes[i], stage: el.querySelector('.stage'), body: el.querySelector('.body'),
    parts: [...el.querySelectorAll('[data-at]')].map((p) => ({ el: p, at: +p.dataset.at, kind: p.dataset.kind })),
    groups: [...el.querySelectorAll('.caption p')].map((p) => ({ el: p, words: [...p.children] })),
  }));

  const TIME = { rise: 0.24, wipe: 0.3, show: 0, count: 0.7 };
  const ease = (p) => 1 - (1 - p) ** 3;
  /** Draw time t. Returns a string that is equal for equal pictures, so a renderer can skip repeats. */
  window.seek = (t) => {
    t = Math.min(Math.max(t, 0), B.duration - 1e-6) + 1e-6;
    let n = views.findIndex((v) => t < v.scene.start + v.scene.duration);
    if (n < 0) n = views.length - 1;
    const v = views[n], local = t - v.scene.start, state = [n];
    views.forEach((x, i) => x.el.classList.toggle('on', i === n));
    for (const p of v.parts) {
      // the opening frame is complete at t = 0: it is also the thumbnail
      const early = n === 0 && p.at === 0;
      const q = early ? 1 : local < p.at ? -1 : TIME[p.kind] ? Math.min(1, (local - p.at) / TIME[p.kind]) : 1;
      const e = q < 0 ? 0 : ease(q);
      state.push(q);
      if (p.kind === 'mark') { p.el.classList.toggle('done', q >= 0); continue; }
      p.el.style.visibility = q < 0 ? 'hidden' : 'visible';
      if (p.kind === 'rise') p.el.style.transform = q === 1 ? 'none' : `translateY(${(p.at > 0 && p.el.className === 'bar' ? 16 : 70) * unit * (1 - e)}px)`;
      if (p.kind === 'wipe') p.el.style.transform = `scaleX(${e})`;
      if (p.kind === 'count') p.el.textContent = number(q === 1 ? v.scene.value : v.scene.value * e, v.scene);
    }
    let g = -1;
    v.scene.captions.forEach((c, i) => { if (i === 0 || local >= c.start) g = i; });
    v.groups.forEach((x, i) => x.el.classList.toggle('on', i === g));
    if (g >= 0) {
      const spokenWords = v.scene.captions[g].words;
      let w = 0;
      spokenWords.forEach((x, i) => { if (local >= x.at) w = i; });
      v.groups[g].words.forEach((b, i) => b.classList.toggle('now', i === w));
      state.push(g, w);
    }
    return state.join();
  };

  // where the letters really are: a word that is too wide sticks out of its box without changing the box
  const ink = (e) => {
    const range = document.createRange(), box = e.getBoundingClientRect();
    range.selectNodeContents(e);
    const { left, right, width } = range.getBoundingClientRect();
    return { left, right, width, top: box.top, bottom: box.bottom, height: box.height };
  };
  const fits = (v) => {
    if (v.body.scrollHeight > v.stage.clientHeight + 1) return false;
    return [...v.body.querySelectorAll('[data-t]')].every((e) => {
      const card = e.closest('.card,.bubble,.term,.cta') ?? v.stage;
      return ink(e).right <= card.getBoundingClientRect().right + 1;
    });
  };
  /** Look for text a viewer could not read. Runs on the finished layout, with the fonts this machine really has. */
  window.audit = () => {
    const out = [], events = [0];
    views.forEach((v, i) => {
      const add = (level, message) => out.push({ level, scene: i + 1, message });
      const marks = [...v.parts.map((p) => p.at), ...v.scene.captions.map((c) => c.start)].map((x) => x + v.scene.start);
      events.push(v.scene.start, ...marks);
      for (let g = 0; g < Math.max(1, v.groups.length); g++) {
        window.seek(v.scene.start + v.scene.duration - 0.01);
        v.groups.forEach((x, k) => x.el.classList.toggle('on', k === g));
        if (g === 0 && !fits(v)) add('error', 'too much text for the scene. Cut words or split it');
        const boxes = [...v.el.querySelectorAll('[data-t]')].filter((e) => e.offsetParent && e.textContent.trim()).map((e) => ({ e, r: ink(e), size: parseFloat(getComputedStyle(e).fontSize) }));
        const small = boxes.filter((x) => !x.e.closest('.caption')).sort((p, q) => p.size - q.size)[0];
        if (g === 0 && small?.size < 36 * unit) add('error', `text had to shrink to ${Math.round(small.size / unit)} px (of 1080 across); 36 is the least people can read. Cut words or split the scene`);
        for (const { e, r } of boxes) {
          const name = `"${e.textContent.trim().slice(0, 32)}"`, inCaption = !!e.closest('.caption');
          if (inCaption ? false : g > 0) continue;
          if (r.left < S.x - 1 || r.right > F.width - S.x + 1 || r.top < S.top - 1 || r.bottom > F.height - S.bottom + 1) add('error', `${name} is outside the safe area`);
          if (inCaption && (r.height > F.captionHeight + 1 || r.width > e.parentElement.clientWidth + 1)) add('error', `caption ${name} does not fit`);
        }
      }
      // also look while things arrive, when moving text can cross text that is already there
      const times = new Set([v.scene.duration - 0.01, ...v.parts.flatMap((p) => [p.at + 0.02, p.at + 0.08])]);
      const crossed = new Set();
      for (const time of times) {
        window.seek(v.scene.start + Math.min(time, v.scene.duration - 0.01));
        const boxes = [...v.el.querySelectorAll('[data-t],.track')].filter((e) => e.offsetParent && getComputedStyle(e).visibility === 'visible' && (e.className === 'track' || e.textContent.trim())).map((e) => (e.className === 'track' ? { e, r: e.getBoundingClientRect(), name: 'a bar' } : { e, r: ink(e), name: e.textContent.trim().slice(0, 24) }));
        boxes.forEach((p, a) => boxes.slice(a + 1).forEach((q) => {
          if (p.e.contains(q.e) || q.e.contains(p.e)) return;
          const w = Math.min(p.r.right, q.r.right) - Math.max(p.r.left, q.r.left), h = Math.min(p.r.bottom, q.r.bottom) - Math.max(p.r.top, q.r.top);
          if (w > 4 && h > 6) crossed.add(`"${p.name}" overlaps "${q.name}"`);
        }));
      }
      crossed.forEach((m) => add('error', m));
      if (v.scene.captions.length && !v.scene.captions.every((c) => c.end <= v.scene.duration + 0.01)) add('error', 'the caption runs past the scene');
    });
    events.sort((a, b) => a - b).push(B.duration);
    for (let i = 1; i < events.length; i++) if (events[i] - events[i - 1] > 4) out.push({ level: 'warning', scene: null, message: `nothing changes on screen from ${events[i - 1].toFixed(1)} s to ${events[i].toFixed(1)} s` });
    window.seek(0);
    return out;
  };

  // Marker bands and line spacing follow the letters of this text in this font: tails of g and y stay inside
  // the band, and stacked accents (Vietnamese) do not run into the line above.
  const pen = document.createElement('canvas').getContext('2d');
  const letters = () => {
    for (const e of document.querySelectorAll('[data-t]')) {
      const css = getComputedStyle(e), size = parseFloat(css.fontSize), marked = e.querySelector('em,b');
      pen.font = `${css.fontWeight} ${size}px ${css.fontFamily}`;
      const m = pen.measureText(e.textContent), box = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent, pad = 0.05 * size;
      const up = m.actualBoundingBoxAscent + pad, down = Math.max(m.actualBoundingBoxDescent, 0.08 * size) + pad;
      e.style.setProperty('--from', `${Math.max(0, 100 * (m.fontBoundingBoxAscent - up) / box)}%`);
      e.style.setProperty('--to', `${Math.min(100, 100 * (m.fontBoundingBoxAscent + down) / box)}%`);
      const needed = (up + down - (marked ? 0 : 2 * pad)) / size + 0.02;
      if (!e.closest('.big,.letters') && needed > parseFloat(css.lineHeight) / size) e.style.lineHeight = needed.toFixed(3);
    }
  };

  window.ready = (async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((im) => im.decode()));
    // grow scenes with few words, shrink full ones; audit() complains if this makes text too small
    views.forEach((v) => v.el.classList.add('on'));
    letters();
    views.forEach((v) => v.el.classList.remove('on'));
    const most = { hook: 1.5, end: 1.4, stat: 1.45, compare: 1.35, word: 1.7, chat: 1.4, steps: 1.4, list: 1.5 };
    for (const v of views) {
      v.el.classList.add('on');
      const largest = most[v.scene.type] ?? 1;
      const shrink = (least, good) => {
        for (let k = largest; k >= least; k -= 0.04) {
          v.el.style.setProperty('--k', k.toFixed(2));
          if (good()) return true;
        }
        return false;
      };
      // two phrases to compare read best on one line each, so try that before letting them wrap
      const oneLine = () => [...v.body.querySelectorAll('.bad [data-t],.good [data-t]')].every((e) => e.clientHeight < 1.7 * parseFloat(getComputedStyle(e).lineHeight));
      if (v.scene.type !== 'compare' || !shrink(0.8, () => fits(v) && oneLine())) shrink(0.6, () => fits(v));
      v.el.classList.remove('on');
    }
    window.seek(0);
    if (new URLSearchParams(location.search).has('play')) {
      frame.style.transform = `scale(${Math.min(innerWidth / F.width, innerHeight / F.height)})`;
      const t0 = performance.now();
      const tick = (now) => { window.seek(((now - t0) / 1000) % B.duration); requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }
  })();
})();
