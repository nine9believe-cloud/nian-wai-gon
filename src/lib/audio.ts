import { useSyncExternalStore } from 'react';
import { SFX, playStep, stepSeconds, type SfxName, type TuneName } from './sounds';
import { load, save } from './storage';

/** music: null = อัตโนมัติ (เล่นเฉพาะเครื่องเจ้าของห้อง ไม่ให้หลายเครื่องในวงตีกัน) */
interface Prefs { sfx: boolean; music: boolean | null }
let prefs: Prefs = { sfx: load('sfx') !== '0', music: load('music') === null ? null : load('music') === '1' };
let lead = false;                       // เครื่องนี้เป็นเครื่องหลักของวงไหม
let snap = { sfx: prefs.sfx, music: prefs.music ?? lead };
const listeners = new Set<() => void>();
function refresh() {
  snap = { sfx: prefs.sfx, music: prefs.music ?? lead };
  listeners.forEach((l) => l());
  sync();
}
export const useSound = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => snap);
export function setSfx(on: boolean) { prefs = { ...prefs, sfx: on }; save('sfx', on ? '1' : '0'); refresh(); if (on) sfx('ready'); }
export function setMusic(on: boolean) { prefs = { ...prefs, music: on }; save('music', on ? '1' : '0'); refresh(); }
export function setLead(on: boolean) { if (lead !== on) { lead = on; refresh(); } }

let ctx: AudioContext | null = null;
let fxBus: GainNode;
let musicBus: GainNode;

/** เบราว์เซอร์ให้เล่นเสียงได้หลังผู้ใช้แตะจอครั้งแรกเท่านั้น */
export function unlockAudio() {
  const make = () => {
    try {
      if (!ctx) {
        ctx = new AudioContext();
        const limit = ctx.createDynamicsCompressor();
        limit.threshold.value = -12; limit.ratio.value = 8;
        limit.connect(ctx.destination);
        fxBus = ctx.createGain(); fxBus.gain.value = 0.9; fxBus.connect(limit);
        musicBus = ctx.createGain(); musicBus.gain.value = 0; musicBus.connect(limit);
      }
      if (ctx.state !== 'running' && !document.hidden) ctx.resume().then(sync).catch(() => {});
      else sync();
    } catch { /* เครื่องไม่รองรับ */ }
  };
  addEventListener('pointerdown', make);
  addEventListener('pointerup', make);           // iOS บางรุ่นยอมเฉพาะตอนยกนิ้ว
  addEventListener('keydown', make);
  // สลับแอปหรือล็อกจอ: เงียบ
  document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend(); else if (ctx) make(); });
}

export function sfx(name: SfxName) {
  performance.mark(`sfx:${name}`);               // ดูใน DevTools ได้ และใช้ตรวจในชุดทดสอบ
  if (!prefs.sfx || !ctx || ctx.state !== 'running') return;
  SFX[name](ctx, fxBus, ctx.currentTime + 0.01);
}

// ------------------------------------------------------------------- ดนตรี
let wanted: TuneName | null = null;
let playing: TuneName | null = null;
let step = 0;
let next = 0;
let timer: ReturnType<typeof setInterval> | undefined;
let holdUntil = 0;

/** เลือกเพลงตามช่วงเกม null = เงียบ  wait = เว้นให้เสียงเอฟเฟกต์จบก่อน (วินาที) */
export function setTune(name: TuneName | null, wait = 0) {
  if (name === wanted) return;
  wanted = name;
  performance.mark(`tune:${name ?? 'off'}`);
  holdUntil = (ctx?.currentTime ?? 0) + wait;
  sync();
}

function sync() {
  if (!ctx || ctx.state !== 'running') return;
  const target = snap.music ? wanted : null;
  if (target === playing) return;
  const now = ctx.currentTime;
  musicBus.gain.cancelScheduledValues(now);
  musicBus.gain.setTargetAtTime(0, now, 0.06);
  clearInterval(timer);
  playing = target;
  if (!target) return;
  step = 0;
  next = Math.max(now + 0.3, holdUntil);
  musicBus.gain.setTargetAtTime(0.85, next - 0.05, 0.05);
  timer = setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    if (next < ctx.currentTime - 0.5) next = ctx.currentTime + 0.05;       // เพิ่งกลับจากพื้นหลัง
    while (next < ctx.currentTime + 0.3) { playStep(ctx, musicBus, target, step++, next); next += stepSeconds(target); }
  }, 80);
}
