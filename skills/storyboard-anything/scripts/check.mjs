// Looks at a finished video file the way a careful editor would. Works on any video, not only ours.
import fs from 'node:fs';
import { ffmpeg } from './tools.mjs';

const W = 72, H = 128;

/** Measure every frame at low resolution. */
export function studyFrames(gray, fps) {
  const size = W * H, count = Math.floor(gray.length / size);
  const mean = [], spread = [], change = [];
  for (let f = 0; f < count; f++) {
    let sum = 0, square = 0, biggest = 0;
    for (let i = f * size; i < (f + 1) * size; i++) {
      const v = gray[i];
      sum += v;
      square += v * v;
      if (f) biggest = Math.max(biggest, Math.abs(v - gray[i - size]));
    }
    mean.push(sum / size);
    spread.push(Math.sqrt(Math.max(0, square / size - (sum / size) ** 2)));
    change.push(biggest);
  }
  // flash: brightness jumps and comes back within a fifth of a second
  const flashes = [], window = Math.max(1, Math.round(fps / 5));
  for (let f = 1; f < count; f++) {
    const jump = mean[f] - mean[f - 1];
    if (Math.abs(jump) <= 25) continue;
    for (let k = f + 1; k <= Math.min(count - 1, f + window); k++) {
      const back = mean[k] - mean[k - 1];
      if (Math.abs(back) > 25 && Math.sign(back) !== Math.sign(jump)) { flashes.push(f / fps); f = k; break; }
    }
  }
  const still = [];
  for (let f = 1, from = 0; f <= count; f++) {
    if (f < count && change[f] <= 6) continue;
    if ((f - from) / fps > 4) still.push([from / fps, f / fps]);
    from = f;
  }
  const dark = mean.map((m, f) => (m < 20 && spread[f] < 6 ? f / fps : -1)).filter((t) => t >= 0);
  return { frames: count, firstSpread: spread[0] ?? 0, flashes, still, dark };
}

/** Returns { facts, problems }. expect: { width, height, seconds, maxSeconds, sound } are all optional. */
export async function checkVideo(file, expect = {}) {
  const problems = [];
  const add = (level, message) => problems.push({ level, scene: null, message });
  if (!fs.existsSync(file)) throw new Error(`${file}: file not found`);
  const probe = await ffmpeg(['-i', file, '-map', '0:v:0', '-c', 'copy', '-f', 'null', '-']).catch((e) => {
    throw new Error(/cannot run/.test(e.message) ? e.message : `${file}: no video in this file, or it is damaged`);
  });
  const video = probe.stderr.split('\n').find((l) => /Stream #0.*Video:/.test(l)) ?? '';
  const [, width, height] = (video.match(/ (\d{2,5})x(\d{2,5})/) ?? []).map(Number);
  const fps = +(video.match(/([\d.]+) fps/)?.[1] ?? 30);
  const hasSound = /Stream #0.*Audio:/.test(probe.stderr);
  const { stdout } = await ffmpeg(['-v', 'error', '-i', file, '-map', '0:v:0', '-vf', `scale=${W}:${H}:flags=area,format=gray`, '-f', 'rawvideo', '-'], { binary: true });
  const seen = studyFrames(stdout, fps);
  const seconds = seen.frames / fps;
  const facts = { width, height, fps, seconds: +seconds.toFixed(2), codec: video.match(/Video: (\w+)/)?.[1], pixels: video.match(/yuv\w+/)?.[0], sound: hasSound };

  if (!seen.frames) add('error', 'the file has no pictures');
  if (expect.width && (width !== expect.width || height !== expect.height)) add('error', `size is ${width}x${height}, expected ${expect.width}x${expect.height}`);
  if (expect.seconds && Math.abs(seconds - expect.seconds) > 0.2) add('error', `length is ${seconds.toFixed(1)} s, expected ${expect.seconds.toFixed(1)} s`);
  if (expect.maxSeconds && seconds > expect.maxSeconds) add('error', `length is ${seconds.toFixed(1)} s, the limit is ${expect.maxSeconds} s`);
  if (facts.codec !== 'h264' || facts.pixels !== 'yuv420p') add('warning', `${facts.codec} ${facts.pixels}: h264 yuv420p plays in the most places`);
  if (seen.frames && seen.firstSpread < 5) add('error', 'the first frame is empty; it is the first thing people see');
  for (const t of seen.flashes) add('error', `flash at ${t.toFixed(2)} s`);
  if (seen.dark.length) add('error', `black frames from ${seen.dark[0].toFixed(2)} s`);
  for (const [a, b] of seen.still) add('warning', `nothing moves from ${a.toFixed(1)} s to ${b.toFixed(1)} s`);

  if (hasSound) {
    const { stderr } = await ffmpeg(['-i', file, '-map', '0:a:0', '-af', 'ebur128=peak=true,silencedetect=n=-45dB:d=2', '-f', 'null', '-']);
    const tail = stderr.slice(stderr.lastIndexOf('Summary:'));
    facts.lufs = +(tail.match(/I:\s+(-?[\d.]+|-inf) LUFS/)?.[1] ?? NaN);
    facts.peak = +(tail.match(/Peak:\s+(-?[\d.]+|-inf) dBFS/)?.[1] ?? NaN);
    if (!(facts.lufs > -60)) add('error', 'the sound track is silent');
    else {
      if (Math.abs(facts.lufs + 14) > 2) add('warning', `loudness is ${facts.lufs} LUFS; around -14 is a common target`);
      if (facts.peak > -0.5) add('error', `sound peaks at ${facts.peak} dBFS and may crackle`);
      for (const m of stderr.matchAll(/silence_start: ([\d.]+)/g)) add('warning', `silence from ${(+m[1]).toFixed(1)} s`);
    }
  } else if (expect.sound !== false) add('warning', 'no sound track');
  return { facts, problems };
}

/** One picture with a frame every `every` seconds, to look at before publishing. */
export async function contactSheet(file, out, seconds) {
  const every = Math.max(1, Math.ceil(seconds / 24)), columns = 6, rows = Math.ceil(Math.max(1, Math.floor(seconds / every)) / columns);
  await ffmpeg(['-y', '-i', file, '-vf', `fps=1/${every}:round=up,scale=240:-2,tile=${columns}x${rows}:padding=8:margin=8:color=white`, '-frames:v', '1', '-update', '1', '-q:v', '3', out]);
}
