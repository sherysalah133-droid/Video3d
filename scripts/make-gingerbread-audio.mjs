// Generates public/gingerbread-sfx.mp3 from the same timeline the animation uses.
// Everything is synthesized (no samples): footstep taps, grab whooshes, a hop
// "boing", a landing thump, a giggle-ish taunt trill and an original sleigh-bell
// melody. Deterministic: same input -> same file.
//
//   node --experimental-strip-types scripts/make-gingerbread-audio.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import {
  GB_SECONDS, GRAB_A, GRAB_B, HOP, TAUNT, footSteps,
} from "../src/gingerbread/timeline.ts";

const SR = 44100;
const N = Math.round(GB_SECONDS * SR);
const out = new Float32Array(N);

// Seeded random so the file is reproducible
let seed = 12345;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

const add = (t0, dur, fn) => {
  const start = Math.round(t0 * SR);
  const len = Math.round(dur * SR);
  for (let i = 0; i < len && start + i < N; i++) {
    if (start + i < 0) continue;
    out[start + i] += fn(i / SR);
  }
};

// --- footstep: a short, soft woody tap (pitch varies a little per step)
for (const step of footSteps()) {
  const f = 520 + rnd() * 180;
  const isLanding = Math.abs(step.t - HOP.end) < 0.02;
  add(step.t, 0.08, (t) =>
    (isLanding ? 0.5 : 0.28) * Math.sin(2 * Math.PI * f * t * (1 - t * 2)) * Math.exp(-t * 70) +
    0.08 * (rnd() * 2 - 1) * Math.exp(-t * 120));
}

// --- landing thump after the hop
add(HOP.end, 0.25, (t) => 0.5 * Math.sin(2 * Math.PI * (90 * t + 60 / 10 * (1 - Math.exp(-10 * t)))) * Math.exp(-t * 14));

// --- hop "boing": a rising-then-wobbling sine
add(HOP.start, HOP.end - HOP.start, (t) => {
  const k = t / (HOP.end - HOP.start);
  const f = 300 + 500 * Math.sin(Math.PI * k) + 30 * Math.sin(2 * Math.PI * 18 * t);
  return 0.18 * Math.sin(2 * Math.PI * f * t) * Math.sin(Math.PI * k);
});

// --- whoosh for each grab: filtered noise swelling into the moment the hand arrives
for (const g of [GRAB_A, GRAB_B]) {
  const dur = g.arrive - g.reach + 0.15;
  let lp = 0;
  add(g.reach, dur, (t) => {
    const k = t / dur;
    const cutoff = 0.02 + 0.25 * k * k; // one-pole low-pass opening up
    lp += cutoff * ((rnd() * 2 - 1) - lp);
    return 0.5 * lp * Math.pow(k, 2) * (k < 0.92 ? 1 : (1 - k) / 0.08);
  });
  // soft "thud" of the hand on the tablecloth
  add(g.arrive, 0.18, (t) => 0.35 * Math.sin(2 * Math.PI * 120 * t) * Math.exp(-t * 25) + 0.15 * (rnd() * 2 - 1) * Math.exp(-t * 60));
}

// --- taunt trill: a cheeky "nyah-nyah" up-down warble
const taunt = [784, 659, 784, 659, 880];
taunt.forEach((f, i) => {
  add(TAUNT.start + 0.05 + i * 0.16, 0.14, (t) =>
    0.13 * Math.sin(2 * Math.PI * f * t) * Math.min(1, t * 80) * Math.exp(-t * 14));
});

// --- music: original bouncy bell melody (C major pentatonic), 150 BPM eighths
const BPM = 150;
const eighth = 60 / BPM / 2;
const melody = [
  "E5","G5","A5","G5", "E5","D5","C5","D5",
  "E5","G5","C6","A5", "G5",null,"E5",null,
  "D5","E5","G5","E5", "D5","C5","D5","E5",
  "G5","A5","G5","E5", "C5",null,null,null,
];
const freq = (n) => {
  const names = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const semis = names[n[0]] + 12 * (Number(n[1]) - 4) - 9; // relative to A4
  return 440 * Math.pow(2, semis / 12);
};
const bell = (f) => (t) =>
  0.11 * Math.exp(-t * 4) * (
    Math.sin(2 * Math.PI * f * t) +
    0.45 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t * 6) +
    0.2 * Math.sin(2 * Math.PI * f * 5.4 * t) * Math.exp(-t * 10));
for (let t0 = 0.3, i = 0; t0 < GB_SECONDS - 0.3; t0 += eighth, i++) {
  const n = melody[i % melody.length];
  if (n) add(t0, 1.2, bell(freq(n)));
  // sleigh bells on every eighth (accent on beats)
  let hp = 0, prev = 0;
  add(t0, 0.12, (t) => {
    const x = rnd() * 2 - 1;
    hp = 0.9 * (hp + x - prev); prev = x; // high-pass
    return (i % 2 === 0 ? 0.09 : 0.05) * hp * Math.exp(-t * 35) * (1 + Math.sin(2 * Math.PI * 30 * t));
  });
  // soft bass on beats
  if (i % 2 === 0) {
    const root = [130.81, 130.81, 174.61, 196.0][Math.floor(i / 8) % 4];
    add(t0, eighth * 2, (t) => 0.12 * Math.sin(2 * Math.PI * root * t) * Math.exp(-t * 3));
  }
}

// --- master: fades and soft clip
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const fade = Math.min(1, t / 0.3) * Math.min(1, (GB_SECONDS - t) / 0.5);
  out[i] = Math.tanh(out[i] * 1.2 * fade);
}

// write a 16-bit WAV, then encode to MP3 with ffmpeg
const wav = Buffer.alloc(44 + N * 2);
wav.write("RIFF", 0); wav.writeUInt32LE(36 + N * 2, 4); wav.write("WAVE", 8);
wav.write("fmt ", 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
wav.write("data", 36); wav.writeUInt32LE(N * 2, 40);
for (let i = 0; i < N; i++) wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, out[i])) * 32767), 44 + i * 2);
mkdirSync("public", { recursive: true });
const tmp = "public/.gingerbread-sfx.wav";
writeFileSync(tmp, wav);
execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", tmp, "-ac", "2", "-b:a", "192k", "public/gingerbread-sfx.mp3"]);
execFileSync("rm", [tmp]);
console.log(`wrote public/gingerbread-sfx.mp3 (${GB_SECONDS}s, ${footSteps().length} footsteps)`);
