// สร้างจาก tools/places.txt: src/lib/icons.data.ts, SQL รายชื่อสถานที่ และ supabase/update.sql
// (ไม่ต้องรันถ้าไม่ได้แก้สถานที่ บท หรือไอคอน)
//   npm i -D react-icons && node tools/build-icons.mjs
//   P: Phosphor duotone (MIT)   T: Tabler (MIT)   L: Lucide (ISC)   C: วาดเองในไฟล์นี้
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(process.env.ICONS_FROM ?? import.meta.url);

const o = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const ringOf = (n, cx, cy, rx, ry, r) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI - Math.PI / 2; return o(+(cx + rx * Math.cos(a)).toFixed(2), +(cy + ry * Math.sin(a)).toFixed(2), r); });
const burst = (n, cx, cy, R, r) => Array.from({ length: n * 2 }, (_, i) => { const a = (i / n) * Math.PI - Math.PI / 2, q = i % 2 ? r : R; return `${i ? 'L' : 'M'}${(cx + q * Math.cos(a)).toFixed(2)} ${(cy + q * Math.sin(a)).toFixed(2)}`; }).join('') + 'z';
const WAVE = 'M2.500 21.500c1.600 0 1.600-1 3.200-1s1.600 1 3.100 1 1.600-1 3.200-1 1.600 1 3.200 1 1.500-1 3.100-1 1.600 1 3.200 1';

// [แผ่นสี + เส้นขอบ], [เส้นอย่างเดียว] บนกริด 24
const custom = {
  wat: [['M12 4.500 19.500 12h-15z', 'M6.500 12 3 15.500h18L17.500 12z'], ['M12 1.500v3M6 15.500V21M10 15.500V21M14 15.500V21M18 15.500V21M3 21.500h18']],
  cottoncandy: [['M8 13.500a4.200 4.200 0 0 1-1.500-8A5.500 5.500 0 0 1 17 5a4.300 4.300 0 0 1-.5 8.400c-1.200 1.500-7.200 1.600-8.500.1z'], ['M12 14.500V22M9 9c1.500-2 5-1.500 5.500.5']],
  dartballoon: [['M9 3c3.300 0 5.500 2.600 5.500 5.800S12 15.500 9 15.500 3.500 12 3.500 8.800 5.700 3 9 3z', 'M9 15.500 7.700 18h2.600z'], ['M12 9.500 20 4M17.300 3.300 17.700 5.600 20 6.300M9 18c-1.500 1.500 1 2.500-.5 4']],
  nightmarket: [['M2.500 12 4.500 7h11l2 5z', 'M22 6.200A3 3 0 1 1 18.700 2 2.500 2.500 0 0 0 22 6.200z'], ['M2.500 12a2.500 2.500 0 0 0 5 0 2.500 2.500 0 0 0 5 0 2.500 2.500 0 0 0 5 0M4.500 14.300V21M15.500 14.300V21M4.500 17.500h11M3 21.500h14']],
  squid: [['M12 2c3 2.500 4.500 5.500 4.500 10h-9C7.500 7.500 9 4.500 12 2z', 'M8.300 6 4.500 8.500l3.200 1.500z', 'M15.700 6l3.800 2.500-3.200 1.500z'], ['M8.500 12v4.500c0 2-2.500 1.500-2.500 4M11 12v9.500M13 12v9.500M15.500 12v4.500c0 2 2.500 1.500 2.500 4M10.500 9.200v.1M13.500 9.200v.1']],
  whistle: [[o(9, 14.5, 6)], ['M9 8.500h12.500v4.200h-6.700M5 9.800 3 5.500M9 5V3M13 5.500l1-2', o(9, 14.5, 2)]],
  mookata: [['M6 13a6 6 0 0 1 12 0z', 'M2.500 13h19l-1.300 2.700a2.500 2.500 0 0 1-2.200 1.300H6a2.500 2.500 0 0 1-2.200-1.300z'], ['M9.500 9.500V11M12 9v2M14.500 9.500V11M7.500 17l-1 4.500M16.500 17l1 4.500M8 4.500c0-1.200 1.200-1.200 1.200-2.500M11.700 4.500c0-1.200 1.200-1.200 1.200-2.500M15.400 4.500c0-1.200 1.200-1.200 1.200-2.500']],
  tongs: [['M8.500 19.500c0-2.500 7-2.500 7 0s-7 3-7 0z'], ['M12 3.500C8.500 7 6.500 11.500 6.500 16l2 2.500M12 3.500c3.500 3.500 5.500 8 5.500 12.500l-2 2.500', o(12, 2.8, 1)]],
  stainshirt: [['M8.500 3 3 6l2 4.700 2-1V21h10V9.700l2 1L21 6l-5.500-3a3.500 3.500 0 0 1-7 0z'], [o(11, 13.2, 1.5), o(14.2, 16.6, 1), 'M14 11.200v.1M10.500 17.500v.1']],
  floatmarket: [['M2.500 13.500h19c-1 3.500-3 4.500-5.500 4.500H8c-2.500 0-4.500-1-5.500-4.500z', 'M5.500 8c1.500-4 11.500-4 13 0z'], ['M8 8v5.500M16 8v5.500M10 13.500a2 2 0 0 1 4 0', WAVE]],
  noodles: [['M3 12h18a9 9 0 0 1-5.500 8.500h-7A9 9 0 0 1 3 12z'], ['M8 12V6.300M10.500 12V5.700M13 12V5.200M5 7 20.500 3.300M5 9.300 20.500 6.300']],
  strawhat: [['M2 15.500c0-1.700 2.500-2.500 5-2.700V9.500C7 7 9 6 12 6s5 1 5 3.500v3.300c2.500.2 5 1 5 2.700 0 2-4.500 3.500-10 3.500S2 17.500 2 15.500z'], ['M7 12.800c2 1.400 8 1.400 10 0M3 4.500h5M5.500 2h6']],
  khanomkrok: [[o(10.5, 13.5, 8)], [o(7.4, 10.4, 1.9), o(13.6, 10.4, 1.9), o(7.4, 16.6, 1.9), o(13.6, 16.6, 1.9), 'M16.300 7.900 22 2.500']],
  makeup: [['M8 13h8v8.500H8z', 'M9.500 9V5l5-2.500V9z'], ['M9.500 13V9h5v4M8 16.500h8']],
  boom: [['M12 9.700l4.800-5.900c1.600-1.800 5.400 1.400 3.900 3.300l-4.900 5.800c-1.500 1.700-5.400-1.500-3.800-3.200z'], ['M2.500 21.500 12.800 11.800M14.500 9.500l3 2.500M17 6.500l3 2.500M4.500 8.500a6 6 0 0 1 3.500-4.500M7.700 9.800a3 3 0 0 1 1.700-2.300']],
  bento: [['M3 8.500h18V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 'M2.500 8.500 4.200 5h15.600l1.700 3.500z'], ['M13 8.500V20M13 14.200h8', o(8, 14.3, 2.5), 'M8 14.300v.1']],
  hooddryer: [['M6 10.500a6 6 0 0 1 12 0V13H6z'], ['M9 13v.8a3 3 0 0 0 6 0V13M6 21.500c0-2.300 2.500-3.700 6-3.700s6 1.400 6 3.700M18 8.500h3.500v13M9.700 8v1.500M12 7.500V9M14.300 8v1.500']],
  nailpolish: [['M8 11h8l2 2.700V19.500a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-5.800z'], ['M9.700 2.500h4.600l.8 8.500H8.900zM9.200 15.500v3']],
  comb: [['M4 5h16a1.500 1.500 0 0 1 1.500 1.500V10h-19V6.500A1.500 1.500 0 0 1 4 5z'], ['M4 10v9M7.200 10v7M10.400 10v7M13.600 10v7M16.800 10v7M20 10v9']],
  fingerbottle: [['M9.500 9.500h5V12l2.500 2.500V20a1.500 1.500 0 0 1-1.500 1.500h-7A1.500 1.500 0 0 1 7 20v-5.500L9.500 12z'], ['M10.700 9.500V13.300a1.300 1.300 0 0 0 2.600 0V9.500M10.700 7V6H8.500a1.500 1.500 0 0 1-1.500-1.500v-2M13.300 7V6h2.200A1.500 1.500 0 0 0 17 4.500v-2M7 18h10M5 9 3 8M19 9l2-1']],
  ring: [['M2 17h20v4.500H2z'], ['M3.500 17V5M20.500 17V5M3.500 7.500h17M3.500 10.700h17M3.500 13.900h17', o(3.5, 3.8, 1.2), o(20.5, 3.8, 1.2)]],
  bowtie: [['M10 10 2.500 6v12L10 14z', 'M14 10l7.500-4v12L14 14z', 'M10 9h4v6h-4z'], ['M5.500 10.500v3M18.500 10.500v3']],
  pi: [['M5.200 16.300 15 6.500l2.500 2.500-9.800 9.800z', 'M2.500 18l2.700-1.700 2.500 2.500L6 21.500z'], ['M16.300 7.700l4.200-4.200M9.300 14.800v.1M11.300 12.800v.1M13.300 10.800v.1M18.500 20v-5l3.500-.8V19', o(17.3, 20, 1.2), o(20.800, 19.2, 1.2)]],
  peanut: [['M15.500 2.800a5 5 0 0 1 4.800 7.200c-1 2-3 2.200-4 3.700-1 1.400-.8 3.400-2.800 5.500a5.400 5.400 0 1 1-8-7.700c2-1.700 4-1.200 5.300-2.600C12 7.400 11.500 5 13 3.800a5 5 0 0 1 2.500-1z'], ['M7.500 14.500l2.500 2.500M15 6.500 17 8.300M11.500 11.800l1.500 1.200M7.500 18.300v.1']],
  tambourine: [[o(12, 12, 6)], [o(12, 12, 9.8), ...ringOf(6, 12, 12, 7.9, 7.9, 1.1)]],
  fries: [['M4.500 10c2.500 2.200 12.500 2.200 15 0l-1.700 11.500H6.200z'], ['M7 11V4.500h2.500v7M9.500 5.500V2.500H12v9M12 4.500h2.500v7M14.500 5.500V3H17v8']],
  feathertoy: [['M19.300 10.500c-3 1-4 4.500-3 8 2.500-.5 4.500-4 3-8z', 'M19.300 10.500c2.300 1.200 3.200 4 2.200 6.500-1.800-1-3-3.500-2.200-6.500z'], ['M2.500 21.500 12.500 6.500M12.500 6.500c2.500-5.500 8.500-3 6.800 4M18 13.500l-1.300 4']],
  catloaf: [['M10.500 12.200C15 9.500 21 12 21 17c0 2-1.300 3-3.500 3H7', 'M3 16.500v-5l2.200 1.700h3.600l2.200-1.700v5a4 4 0 0 1-8 0z'], ['M5.300 16.300h.9M7.900 16.300h.9M21 17.500c1.800-1.500 1-4.500-1.200-4.700M13.500 3h3L13.500 6.500h3M19 5.500h2l-2 2.400h2']],
  treadmill: [['M2.500 18.500h15.700l1.300 3h-17z'], [o(9.8, 3.8, 1.6), 'M17.300 18.500 20 7h-4M10 7.500 8 12l3 2.200-.8 4.300M10 7.500l2.700 2.300 2.300-.3M8 12 6.500 15 4 15.500M10 7.500 6.700 8.300 6 10.500']],
  pilotcap: [['M2.500 9.500C4.500 5.800 8 4 12 4s7.500 1.800 9.500 5.500L17.500 13h-11z', 'M6.500 16c-1.500 1.800 1.300 4.500 5.500 4.500s7-2.700 5.500-4.500z'], ['M6.500 13v3h11v-3zM9 8.300l3 1.700 3-1.700M12 7v3']],
  coconut: [['M3.500 12.500h17a8.500 8.500 0 0 1-17 0z', 'M3 7c.8-3.500 4.500-5 7.500-3.300z'], ['M3.500 12.500c.8-2 4-3 8.500-3s7.700 1 8.500 3M14 9.500l2-7h3M6.800 5.300l2.700 4.400']],
  banana: [['M4 4.500C4.200 12 9.500 17.500 19.500 17.300c1.500 0 1.700-1.800.5-2.200C13.500 13 9 9 7.700 4 7.300 2.300 4 2.500 4 4.500z'], ['M5.800 4c1 6 5.500 10.800 14 12.300', WAVE]],
  mortar: [['M4.500 10.500h15l-1.700 6.700a3.500 3.500 0 0 1-3.400 2.600H9.600a3.500 3.500 0 0 1-3.400-2.600z'], ['M8.700 19.800 8 22h8l-.7-2.200M11 10.500 16.500 2.500l2.700 1.800-4.200 6.200M5.500 7.500c.8-2.500 3-2.500 4-.5M5 14h14']],
  rings: [[o(8.500, 15, 5.8), 'M5.800 5.500 8.500 9.200l2.700-3.700-1.200-2H7z'], [o(15.500, 15, 5.8)]],
  bouquet: [[o(7.500, 7.500, 2.900), o(16.500, 7.500, 2.900), o(12, 5, 2.900), 'M5.500 11.500 12 22l6.500-10.500c-3 1.600-10 1.600-13 0z'], ['M7.500 7.500v.1M16.500 7.500v.1M12 5v.1M9 17h6M12 8v4.500']],
  stage: [['M3 3h7.500C10.500 8 8 12 3 13z', 'M21 3h-7.500c0 5 2.500 9 7.500 10z', 'M2 18h20v3.500H2z'], ['M3 13v5M21 13v5M2 3h20M12 18v-5.500M10.500 15.500h3', o(12, 11, 1.4)]],
  garland: [[...ringOf(10, 12, 9.3, 6.200, 6.700, 1.900), o(12, 20.800, 1.500)], ['M12 18v1.300']],
  mat: [['M2.500 20.500 6 9.500h13.500L16 20.500z', 'M6.500 9.500a2.300 2.300 0 0 1 0-4.600h13a2.300 2.300 0 0 1 0 4.600z'], ['M4.900 13h13.500M3.700 16.700h13.500M10.500 9.500 7 20.500M15 9.500l-3.500 11']],
  skewer: [[7, 17].flatMap((x) => [6, 11.200, 16.400].map((y) => o(x, y, 2.600))), ['M7 1.200v2.200M7 19v3.500M17 1.200v2.200M17 19v3.500']],
  yoke: [['M1.500 14.500h7.500l-1.200 5.500H2.700z', 'M15 14.500h7.500l-1.200 5.500h-5.100z'], ['M2 7c5-3.500 15-3.500 20 0M5.200 5.300 2.300 14.500M5.200 5.300l3 9.200M18.800 5.300l-3 9.200M18.800 5.300l2.900 9.200M3.500 14.500a1.700 1.700 0 0 1 3.500 0M17 14.500a1.700 1.700 0 0 1 3.500 0']],
  coffeemaker: [['M4 2.500h16V7H4z', 'M10.500 11h7.300l1 3a3 3 0 0 1-2.900 4.500h-3.500a3 3 0 0 1-2.900-4.500z'], ['M4 7v14.500h16.500V18.500H7.500V7M14 7v2M10 14.500h8.500']],
  durian: [[burst(15, 12, 13.500, 9.200, 7)], ['M12 4.300V1.800h2.500M9 10.500l1 1.500 1-1.500M13.500 10.500l1 1.500 1-1.500M11 14.500l1 1.500 1-1.500M7 14.500 8 16l1-1.500M15 14.500l1 1.500 1-1.500']],
  sack: [['M8 7.500c-4 3-5.700 7-5.200 11 .2 2 1.500 3 3.500 3h11.400c2 0 3.300-1 3.500-3 .5-4-1.200-8-5.200-11z'], ['M8 7.500 6.500 3.500c2 1 3.500-.7 5.500.3s3.500-1.300 5.500-.3L16 7.500M7 7.500h10M8.500 12.500v4.500M12 11.500v6.500M15.500 12.500v4.500']],
  cupnoodle: [['M5.300 9.500h13.400L17 21.500H7z', 'M4.300 9.500h15.400L17.500 6h-11z'], ['M6 14h12M9.500 4c0-1.200 1.200-1.200 1.200-2.500M13.500 4c0-1.200 1.200-1.200 1.200-2.500M9.500 17.500h5']],
  shell: [['M12 3.5c5.200 0 9.500 4 9.500 8.700 0 2.300-3 4.300-6 5.600l1 3.200h-9l1-3.200c-3-1.300-6-3.300-6-5.600C2.500 7.500 6.800 3.500 12 3.500z'], ['M12 3.500v14.300M8 4.500l2 13.300M16 4.500l-2 13.300M4.300 7.800 8.700 17.500M19.700 7.800 15.300 17.500M8.500 17.800h7']],
  mask: [['M2 7c6-4 8-1.500 10-.5 2-1 4-3.500 10 .5.500 6-2 10.500-5.500 10.500-2.500 0-3-2.800-4.500-2.800s-2 2.800-4.500 2.800C4 17.500 1.500 13 2 7zM5.800 9.800c.4 2 2.600 2.500 4.200 1.500-.3-1.900-2.600-2.700-4.200-1.500zM18.200 9.800c-.4 2-2.600 2.500-4.200 1.500.3-1.900 2.600-2.700 4.200-1.500z'], []],
};

// อ่านรายชื่อจาก tools/places.txt
const PLACES = [];
for (const raw of readFileSync(join(root, 'tools/places.txt'), 'utf8').split('\n')) {
  const row = raw.trim();
  if (!row || row.startsWith('#')) continue;
  const [name, icon] = row.replace(/^=\s*/, '').split('|').map((x) => x.trim().replace(/ ๆ/g, '\u00a0ๆ'));   // ไม่ให้ ๆ ตกไปขึ้นต้นบรรทัด
  if (!icon || name.includes("'")) throw new Error('รูปแบบผิด: ' + raw);
  if (row.startsWith('=')) PLACES.push({ name, icon, roles: [] }); else PLACES.at(-1).roles.push({ name, icon });
}
for (const p of PLACES) if (p.roles.length !== 10 || new Set(p.roles.map((r) => r.name)).size !== 10) throw new Error(`${p.name} ต้องมี 10 บทไม่ซ้ำกัน (มี ${p.roles.length})`);
const LIST = PLACES.map((p) => [p.icon, ...p.roles.map((r) => r.icon)]);
const EXTRA = { spy: 'C:mask', unknown: 'P:SealQuestion', place: 'P:MapPin', role: 'P:User' };

const num = (s) => s.replace(/(\d*\.\d+)/g, (m) => String(+(+m).toFixed(2)).replace(/^0\./, '.')).replace(/ -/g, '-');
const toPath = ({ tag, attr: a }) => {
  const n = (k) => +(a[k] ?? 0);
  if (tag === 'path') return a.d;
  if (tag === 'circle') return o(n('cx'), n('cy'), n('r'));
  if (tag === 'line') return `M${a.x1} ${a.y1}L${a.x2} ${a.y2}`;
  if (tag === 'polyline' || tag === 'polygon') return 'M' + a.points.trim().replace(/\s+/g, ' ') + (tag === 'polygon' ? 'z' : '');
  if (tag === 'rect') { const [x, y, w, h, r] = ['x', 'y', 'width', 'height', 'rx'].map(n); return `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1${-r}${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r}${-r}z`; }
  throw new Error('ไม่รู้จัก ' + tag);
};
// เส้นเปิดที่ระบายแล้วเพี้ยน
const NO_TINT = new Set(['Zzz', 'EyeClosed', 'FishBone', 'EmergencyBed']);
const libs = { P: ['pi', (n) => `Pi${n}Duotone`], T: ['tb', (n) => `Tb${n}`], L: ['lu', (n) => `Lu${n}`] };
function resolve(ref) {
  const [src, name] = ref.split(':');
  if (src === 'C') { const [t, l] = custom[name]; return { g: 24, tint: t.map(num), line: [...t, ...l].map(num) }; }
  const [pack, key] = libs[src];
  const Comp = require('react-icons/' + pack)[key(name)];
  if (!Comp) throw new Error('ไม่มีไอคอน ' + ref);
  const tree = []; // react-icons เก็บต้นไม้ไว้ใน closure ดึงออกด้วยการเรียก component แล้วเดินตาม children
  const walk = (c) => [c].flat(9).forEach((e) => { if (!e?.props) return; if (typeof e.type === 'string' && e.type !== 'svg' && e.type !== 'g') tree.push({ tag: e.type, attr: e.props }); walk(e.props.children); });
  walk(Comp({}).props.children ?? Comp({}));
  const els = tree.filter((e) => e.attr.d !== 'M0 0h24v24H0z' && e.attr.stroke !== 'none');
  if (src === 'P') return { g: 256, tint: els.filter((e) => e.attr.opacity).map((e) => num(toPath(e))), line: els.filter((e) => !e.attr.opacity).map((e) => num(toPath(e))) };
  const d = els.map(toPath).map(num);
  const closed = d.filter((x) => /z\s*$/i.test(x));
  return { g: 24, tint: NO_TINT.has(name) ? [] : closed.length ? closed : [d[0]], line: d };
}

const used = new Map(); const icons = {};
const id = (ref) => { if (!used.has(ref)) { used.set(ref, ref.replace(':', '')); const r = resolve(ref); icons[used.get(ref)] = [r.g === 256 ? 1 : 0, r.tint.join('|'), r.line.join('|')]; } return used.get(ref); };
const map = Object.fromEntries(PLACES.map((p) => [p.name, { icon: id(p.icon), roles: Object.fromEntries(p.roles.map((r) => [r.name, id(r.icon)])) }]));
const extra = Object.fromEntries(Object.entries(EXTRA).map(([k, v]) => [k, id(v)]));
const refs = LIST.flat(); const dup = refs.filter((r, i) => refs.indexOf(r) !== i);
if (dup.length) console.warn('ใช้ซ้ำ:', dup.join(' '));
writeFileSync(join(root, 'src/lib/icons.data.ts'), `// สร้างอัตโนมัติจาก tools/build-icons.mjs อย่าแก้ตรงนี้
// Phosphor Icons (MIT), Tabler Icons (MIT), Lucide (ISC) และที่วาดเอง
/** [กริด 0=24 เส้น / 1=256 แบบทึบ, แผ่นสี, เส้น] */
export const ICONS: Record<string, [number, string, string]> = ${JSON.stringify(icons, null, 0).replace(/\],"/g, '],\n"')};
export const PLACE_ICONS: Record<string, { icon: string; roles: Record<string, string> }> = ${JSON.stringify(map, null, 1)};
export const EXTRA_ICONS = ${JSON.stringify(extra)};
`);
console.log(Object.keys(icons).length, 'ไอคอน', refs.filter((r) => r[0] === 'C').length, 'วาดเอง');

const values = `insert into public.places (id, name) values
${PLACES.map((p, i) => `  (${i + 1}, '${p.name}')`).join(',\n')};

insert into private.place_roles (place_id, slot, name) values
${PLACES.flatMap((p, i) => p.roles.map((r, k) => `  (${i + 1}, ${k + 1}, '${r.name}')`)).join(',\n')};
`;
const line = '-- =====================================================================';
writeFileSync(join(root, 'supabase/migrations/20261223000003_places.sql'), `${line}
-- สถานที่ ${PLACES.length} แห่ง แห่งละ 10 บท (สร้างจาก tools/places.txt)
-- แต่ละรอบใช้ไม่เกิน 9 บท เพราะเล่นได้สูงสุด 10 คน เซิร์ฟเวอร์สุ่มหยิบจาก 10 บท
${line}

${values}`);
const game = readFileSync(join(root, 'supabase/migrations/20261223000002_game.sql'), 'utf8').replace(/^create function /gm, 'create or replace function ');
writeFileSync(join(root, 'supabase/update.sql'), `${line}
-- อัปเดตฐานข้อมูลที่ติดตั้งไปแล้วให้เป็นเวอร์ชันล่าสุด (สร้างอัตโนมัติจาก migrations + tools/places.txt)
-- ติดตั้งใหม่ไม่ต้องใช้ไฟล์นี้   รันซ้ำได้   ห้องที่เปิดค้างอยู่จะถูกปิดทั้งหมด
${line}
begin;

with gone as (delete from public.rooms returning code)
insert into private.expired_codes (code) select code from gone on conflict (code) do update set expired_at = now();

alter table public.room_players drop constraint if exists room_players_avatar_check;
alter table public.room_players add constraint room_players_avatar_check check (avatar between 0 and 9);
alter table private.place_roles drop constraint if exists place_roles_slot_check;
delete from public.places;
alter table private.place_roles add constraint place_roles_slot_check check (slot between 1 and 10);

${values}
${game}
commit;
`);
console.log(PLACES.length, 'สถานที่', PLACES.length * 10, 'บท');
