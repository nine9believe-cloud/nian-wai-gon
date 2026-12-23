// เสียงทั้งหมดสังเคราะห์สด ไม่มีไฟล์เสียง ทำนองแต่งเองสำหรับเกมนี้
// ทุกฟังก์ชันรับ context ใดก็ได้ จึงเรนเดอร์ออฟไลน์เพื่อตรวจระดับเสียงได้
type Ctx = BaseAudioContext;
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

function env(c: Ctx, out: AudioNode, t: number, peak: number, dur: number, attack = 0.004) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(out);
  return g;
}
function osc(c: Ctx, out: AudioNode, t: number, f: number, dur: number, peak: number, type: OscillatorType = 'sine', to?: number, attack?: number) {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  o.connect(env(c, out, t, peak, dur, attack));
  o.start(t); o.stop(t + dur + 0.02);
}
const noises = new WeakMap<Ctx, AudioBuffer>();
function noise(c: Ctx, out: AudioNode, t: number, dur: number, peak: number, freq: number, q = 1, type: BiquadFilterType = 'bandpass', to?: number, attack?: number) {
  let b = noises.get(c);
  if (!b) {
    b = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noises.set(c, b);
  }
  const s = c.createBufferSource(); s.buffer = b; s.loop = true;
  const f = c.createBiquadFilter(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  s.connect(f).connect(env(c, out, t, peak, dur, attack));
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}

// ------------------------------------------------------------- เครื่องดนตรี
/** ไม้ตีแบบระนาด */
function mallet(c: Ctx, o: AudioNode, t: number, midi: number, v = 0.2, dur = 0.5) {
  const f = hz(midi);
  osc(c, o, t, f, dur, v);
  osc(c, o, t, f * 3.93, dur * 0.22, v * 0.35);
  osc(c, o, t, f * 2, dur * 0.4, v * 0.12, 'triangle');
}
const bass = (c: Ctx, o: AudioNode, t: number, midi: number, v = 0.2, dur = 0.32) => osc(c, o, t, hz(midi), dur, v, 'triangle');
/** กลองหนัง */
const drum = (c: Ctx, o: AudioNode, t: number, v = 0.3, f = 150) => { osc(c, o, t, f, 0.2, v, 'sine', f * 0.45); noise(c, o, t, 0.03, v * 0.25, 1800); };
/** ฉิ่ง (เปิด) ฉับ (ปิด) */
function ching(c: Ctx, o: AudioNode, t: number, open: boolean, v = 0.05) {
  [3150, 4720, 6890].forEach((f, i) => osc(c, o, t, f, open ? 0.5 : 0.06, v / (i + 1), 'sine'));
}
const shaker = (c: Ctx, o: AudioNode, t: number, v = 0.03) => noise(c, o, t, 0.05, v, 7000, 0.8, 'highpass');

// ----------------------------------------------------------------- เอฟเฟกต์
type Fx = (c: Ctx, o: AudioNode, t: number) => void;
export const SFX = {
  tap: (c, o, t) => { osc(c, o, t, 520, 0.07, 0.16, 'sine', 330); },
  join: (c, o, t) => { [72, 76, 79].forEach((m, i) => mallet(c, o, t + i * 0.07, m, 0.22, 0.4)); },
  leave: (c, o, t) => { [76, 71].forEach((m, i) => mallet(c, o, t + i * 0.11, m, 0.18, 0.4)); },
  ready: (c, o, t) => { mallet(c, o, t, 79, 0.24, 0.35); mallet(c, o, t + 0.08, 84, 0.24, 0.5); },
  deal: (c, o, t) => { noise(c, o, t, 0.28, 0.3, 900, 0.8, 'bandpass', 4200, 0.12); drum(c, o, t + 0.27, 0.3, 190); },
  pop: (c, o, t) => { osc(c, o, t, 380, 0.1, 0.26, 'sine', 920); },
  start: (c, o, t) => { [0, 0.16, 0.32].forEach((d) => drum(c, o, t + d, 0.42, 170)); [110, 164.8, 221, 277].forEach((f, i) => osc(c, o, t + 0.48, f, 1.6, 0.22 / (i + 1), 'sine', undefined, 0.01)); },
  myturn: (c, o, t) => { [76, 81, 88].forEach((m, i) => mallet(c, o, t + i * 0.09, m, 0.28, 0.6)); },
  pass: (c, o, t) => { noise(c, o, t, 0.2, 0.18, 600, 1, 'bandpass', 2600, 0.08); mallet(c, o, t + 0.12, 74, 0.13, 0.3); },
  call: (c, o, t) => { [0, 0.12].forEach((d) => { osc(c, o, t + d, 660, 0.1, 0.15, 'square', 700); osc(c, o, t + d, 990, 0.1, 0.07, 'square', 1040); }); },
  pause: (c, o, t) => { osc(c, o, t, 520, 0.3, 0.22, 'triangle', 200); },
  resume: (c, o, t) => { osc(c, o, t, 220, 0.25, 0.22, 'triangle', 540); },
  tick: (c, o, t) => { osc(c, o, t, 1500, 0.035, 0.16, 'square'); },
  bell: (c, o, t) => { [0, 0.28, 0.56].forEach((d) => [880, 1320, 2217].forEach((f, i) => osc(c, o, t + d, f, 0.7, 0.24 / (i + 1)))); },
  stamp: (c, o, t) => { drum(c, o, t, 0.42, 130); noise(c, o, t, 0.07, 0.18, 2400); },
  tie: (c, o, t) => { [70, 69, 68, 67].forEach((m, i) => mallet(c, o, t + i * 0.16, m, 0.25, 0.4)); },
  /** รัวกลอง 3 วินาที ดังขึ้นเรื่อย ๆ */
  drumroll: (c, o, t) => { for (let x = 0, i = 0; x < 2.85; i++) { const k = x / 2.85; drum(c, o, t + x, 0.07 + k * 0.26, i % 2 ? 165 : 185); x += 0.085 - k * 0.035; } noise(c, o, t + 1.6, 1.3, 0.07, 3000, 0.7, 'highpass', 7000, 1.1); },
  reveal: (c, o, t) => { drum(c, o, t, 0.5, 120); noise(c, o, t, 1.1, 0.16, 5200, 0.5, 'highpass'); [57, 60, 63, 66].forEach((m, i) => osc(c, o, t, hz(m + 12), 1.1, 0.13 / (i * 0.4 + 1), 'sawtooth', undefined, 0.02)); },
  villagers: (c, o, t) => { ([[72, 0], [76, .14], [79, .28], [84, .42], [79, .62], [84, .76], [88, .9]] as const).forEach(([m, d]) => { mallet(c, o, t + d, m, 0.28, 0.6); mallet(c, o, t + d, m - 12, 0.14, 0.4); }); [0, .28, .42, .9].forEach((d) => drum(c, o, t + d, 0.32, 160)); ching(c, o, t + 0.9, true, 0.1); },
  spywin: (c, o, t) => { ([[69, 0], [72, .16], [71, .32], [68, .48], [69, .72], [76, .88], [81, 1.12]] as const).forEach(([m, d]) => { mallet(c, o, t + d, m, 0.26, 0.55); bass(c, o, t + d, m - 24, 0.2, 0.3); }); noise(c, o, t + 1.12, 0.6, 0.08, 5000, 0.5, 'highpass'); },
  score: (c, o, t) => { mallet(c, o, t, 91, 0.16, 0.25); },
  error: (c, o, t) => { osc(c, o, t, 196, 0.16, 0.2, 'triangle', 165); osc(c, o, t + 0.12, 165, 0.2, 0.2, 'triangle', 139); },
} satisfies Record<string, Fx>;
export type SfxName = keyof typeof SFX;

// ------------------------------------------------------------------- ดนตรี
// หนึ่งตัวอักษร = เขบ็ตหนึ่งชั้น   0-9 a-e = ลำดับเสียงในบันไดเสียงห้าเสียง   . = เว้น
interface Tune { bpm: number; scale: number[]; root: number; lead: string; bass: string; drum: string; ching: boolean; level: number; short?: boolean }
const MAJOR = [0, 2, 4, 7, 9];
const MINOR = [0, 3, 5, 7, 10];
const SNEAK_LEAD =
  '5..7.5..' + '8..7....' + '5..7.9..' + '8.......' + 'a..9.8..' + '7..8....' + '5.5.7.8.' + '5.......' +
  '....a.9.' + '....8.7.' + '....9.8.' + '7.......' + '5..6.7..' + '8..9....' + '8.7.6.7.' + '5.......';
const SNEAK_BASS =
  '0...3...' + '0...2...' + '0...3...' + '2...1...' + '0...3...' + '2...4...' + '1...2...' + '0.....2.' +
  '0...3...' + '0...2...' + '1...4...' + '2...1...' + '0...3...' + '2...4...' + '1...2...' + '0.....2.';
export const TUNES = {
  /** หน้าแรก ล็อบบี้ สรุปผล: งานวัดคึกคัก */
  fair: {
    bpm: 112, scale: MAJOR, root: 60, ching: true, level: 0.8,
    lead: '5.7.8.97' + '8.7.5...' + '5.7.8.a9' + '8.......' + 'a.9.8.97' + '8.7.6.5.' + '3.5.6.75' + '5.......' +
          '8.8.9.a.' + 'c.a.9.8.' + '7.7.8.9.' + 'a.......' + 'c.b.a.9.' + '8.9.7...' + '6.7.8.76' + '5.......',
    bass: '0...3...' + '0...3...' + '0...3...' + '3...1...' + '0...4...' + '3...1...' + '1...3...' + '0...3...' +
          '0...4...' + '0...3...' + '2...4...' + '0...4...' + '0...4...' + '3...2...' + '1...3...' + '0.....3.',
    drum: 'x..x..x.',
  },
  /** ถามตอบ: ย่องเงียบ ๆ เบากว่าเสียงคุย */
  sneak: { bpm: 92, scale: MINOR, root: 57, lead: SNEAK_LEAD, bass: SNEAK_BASS, drum: '....x...', ching: false, level: 0.5, short: true },
  /** 30 วินาทีสุดท้าย: ทำนองเดิมแต่เร่ง */
  hurry: { bpm: 138, scale: MINOR, root: 57, lead: SNEAK_LEAD, bass: SNEAK_BASS, drum: 'x.x.x.xx', ching: true, level: 0.7, short: true },
  /** โหวตและทายครั้งสุดท้าย: หัวใจเต้น */
  tense: {
    bpm: 84, scale: MINOR, root: 57, ching: false, level: 0.75,
    lead: '5.......' + '....7...' + '6.......' + '....5...' + '5.......' + '....8...' + '7.......' + '....6...',
    bass: '0.......' + '0.......' + '1.......' + '1.......' + '0.......' + '0.......' + '2.......' + '1.......',
    drum: 'xx..xx..',
  },
} satisfies Record<string, Tune>;
export type TuneName = keyof typeof TUNES;

export const stepSeconds = (n: TuneName) => 30 / TUNES[n].bpm;

/** เล่นหนึ่งจังหวะของเพลงที่เวลา t */
export function playStep(c: Ctx, out: AudioNode, name: TuneName, step: number, t: number) {
  const u: Tune = TUNES[name];
  const v = u.level;
  const note = (s: string) => { const ch = s[step % s.length]; return ch === '.' ? null : parseInt(ch, 16); };
  const pitch = (d: number, base: number) => base + u.scale[d % 5] + 12 * Math.floor(d / 5);
  const lead = note(u.lead);
  const low = note(u.bass);
  const pass = Math.floor(step / u.lead.length);
  if (lead !== null) {
    mallet(c, out, t, pitch(lead, u.root), 0.17 * v, u.short ? 0.28 : 0.5);
    if (pass % 2 && lead >= 2) mallet(c, out, t, pitch(lead - 2, u.root), 0.07 * v, 0.35);   // รอบสองมีเสียงประสาน
  }
  if (low !== null) bass(c, out, t, pitch(low, u.root - 12), 0.26 * v, u.short ? 0.22 : 0.4);
  if (u.drum[step % u.drum.length] === 'x') drum(c, out, t, 0.16 * v, name === 'tense' ? 110 : 140);
  if (u.ching && step % 4 === 0) ching(c, out, t, step % 8 === 0, 0.028 * v);
  if (u.ching && step % 2 === 1) shaker(c, out, t, 0.022 * v);
}
