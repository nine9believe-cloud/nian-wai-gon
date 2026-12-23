// รวมทุกหน้าจอและทุกสถานะไว้ในหน้าเดียวด้วยข้อมูลจำลอง ไม่ต้องต่อ Supabase
// เปิดตอนพัฒนา: npm run dev แล้วไปที่ /gallery.html (ไม่ถูกรวมใน npm run build)
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Loading, RoomScreen } from './App';
import { PlacePic, RolePic } from './components/Pic';
import { GameContext, InlineSheets } from './components/ui';
import { setMusic, setTune, sfx, unlockAudio, useSound } from './lib/audio';
import { PLACE_ICONS } from './lib/icons.data';
import type { SfxName, TuneName } from './lib/sounds';
import type { GameState, Phase, Player } from './lib/types';
import { Home } from './screens/Home';
import './styles.css';

const NOW = Date.now();
Date.now = () => NOW;                                   // หยุดเวลาไว้ให้ดูแต่ละหน้าได้สบาย

const PLACES = Object.keys(PLACE_ICONS).map((name, i) => ({ id: i + 1, name }));
const NAMES = ['มะลิ', 'ต้นกล้า', 'พี่แป้งร่ำ', 'โอ๊ต', 'น้ำผึ้ง', 'บอส', 'ฝ้าย', 'ลุงหนวดใจดี', 'ป๊อปปี้', 'เจ๊หมวย'];
const PICS = [0, 5, 7, 4, 2, 9, 8, 6, 1, 3];
const people = (n: number, over: (i: number) => Partial<Player> = () => ({})): Player[] =>
  NAMES.slice(0, n).map((name, i) => ({ id: `p${i}`, name, avatar: PICS[i], ready: true, online: true, score: 0, playing: true, ...over(i) }));

const make = (phase: Phase, secs: number | null, extra: Partial<GameState> = {}, room: Partial<GameState['room']> = {}): GameState => ({
  version: 1, server_now: NOW,
  room: { id: 'demo', code: 'K7MX', phase, seq: 1, cause: null, deadline: secs === null ? null : NOW + secs * 1000, paused_ms: null, minutes: 8, place_ids: PLACES.map((p) => p.id), round_no: 2, notice: null, host_id: 'p0', ...room },
  me: { id: 'p1', playing: true }, players: people(6), hand: { spy: false, place: 'งานวัด', role: 'คนปาโป่งแพ้รัว' }, ...extra,
});
const host = { me: { id: 'p0', playing: true } };
const spy = { hand: { spy: true, place: null, role: null } };
const q = (asker: string, calls: string[] = [], blocked: string | null = null) => ({ question: { asker, calls, blocked, need: 4 } });
const roles = ['คนขายสายไหม', 'คนปาโป่งแพ้รัว', 'หมอดู', null, 'นักร้องบนเวที', 'มัคนายก'];
const result = (over: Partial<NonNullable<GameState['result']>>) => ({
  result: {
    winner: 'spy' as const, reason: 'caught', spy_id: 'p3', accused_id: 'p3', place: 'งานวัด', guess: 'งานวัด', gains: { p3: 3 },
    hands: [3, 0, 1, 2, 4, 5].map((i) => ({ id: `p${i}`, name: NAMES[i], avatar: PICS[i], spy: i === 3, role: roles[i] })),
    votes: [[0, 3], [1, 3], [2, 0], [3, 0], [4, 3], [5, 3]].map(([a, b]) => ({ attempt: 1, from: `p${a}`, to: `p${b}` })), ...over,
  },
});

type Item = { title: string; s?: GameState; node?: ReactNode; offline?: boolean; press?: string; scroll?: number };
const none = async () => null;
const ITEMS: Item[] = [
  { title: 'หน้าแรก', node: <Home room="" error={null} onEnter={none} /> },
  { title: 'เปิดจากลิงก์ แต่ชื่อซ้ำ', node: <Home room="K7MX" error="มีคนใช้ชื่อนี้ในห้องแล้ว ลองชื่ออื่น" onEnter={none} /> },
  { title: 'กำลังโหลด', node: <Loading /> },
  { title: 'ล็อบบี้ ยังไม่มีเพื่อน', s: make('lobby', null, { ...host, players: people(1) }, { round_no: 0 }) },
  { title: 'ล็อบบี้ เจ้าของห้อง', s: make('lobby', null, { ...host, players: people(5, (i) => ({ ready: i !== 2 && i !== 4, online: i !== 4, score: i % 3 })) }) },
  { title: 'ล็อบบี้ ครบ 10 คน พร้อมเริ่ม', s: make('lobby', null, { ...host, players: people(10) }), scroll: 270 },
  { title: 'ล็อบบี้ เลือกสถานที่', s: make('lobby', null, { ...host, players: people(5) }), press: '.screen-body section:last-of-type .btn' },
  { title: 'ล็อบบี้ หลังยกเลิกรอบ', s: make('lobby', null, { players: people(4, () => ({ ready: false })) }, { notice: 'cancelled_spy' }) },
  { title: 'รับบทลับ: ชาวบ้าน', s: make('card', 24, { acked: ['p2', 'p4'] }) },
  { title: 'รับบทลับ: สายลับ', s: make('card', 24, { ...spy, acked: ['p2', 'p4'] }) },
  { title: 'จำแล้ว รอเพื่อน', s: make('card', 15, { acked: ['p1', 'p2', 'p4', 'p5'] }) },
  { title: 'ถามตอบ ตาคุณถาม', s: make('question', 402, q('p1', [], 'p2')) },
  { title: 'ถามตอบ สายลับ', s: make('question', 402, { ...spy, ...q('p1') }) },
  { title: 'ถามตอบ 10 คน', s: make('question', 330, { ...q('p1'), players: people(10), question: { asker: 'p1', calls: [], blocked: null, need: 6 } }) },
  { title: 'ถามตอบ มีคนเรียกโหวต', s: make('question', 236, { ...q('p4', ['p2', 'p5']), players: people(6, (i) => ({ online: i !== 0 })) }) },
  { title: '30 วินาทีสุดท้าย', s: make('question', 17, { ...host, ...q('p3') }) },
  { title: 'หยุดเวลา', s: make('question', null, { ...host, ...q('p3') }, { paused_ms: 201000 }) },
  { title: 'เน็ตหลุด', s: make('question', 180, q('p3')), offline: true },
  { title: 'ดูบทซ้ำ', s: make('question', 180, q('p3')), press: '.actions .btn-primary' },
  { title: 'ทายสถานที่', s: make('question', 180, { ...spy, ...q('p3') }), press: '.actions .btn:last-child' },
  { title: 'หมดเวลา โหวตลับ', s: make('vote', 41, { vote: { attempt: 1, candidates: null, voted: ['p2'], mine: null } }, { cause: 'time' }) },
  { title: 'โหวตแล้ว รอเพื่อน', s: make('vote', 20, { vote: { attempt: 1, candidates: null, voted: ['p0', 'p1', 'p2', 'p5'], mine: 'p3' } }, { cause: 'call' }) },
  { title: 'เสมอ โหวตใหม่', s: make('revote', 44, { vote: { attempt: 2, candidates: ['p0', 'p3'], voted: [], mine: null } }) },
  { title: 'ลุ้น 3 วินาที', s: make('suspense', 2, {}, { cause: 'votes' }) },
  { title: 'ชาวบ้านชนะ รอสายลับทาย', s: make('last_guess', 26, { spy_id: 'p3', outcome: { winner: 'villagers', reason: 'caught', accused_id: 'p3' } }) },
  { title: 'สายลับชนะ รอสายลับทาย', s: make('last_guess', 26, { spy_id: 'p3', outcome: { winner: 'spy', reason: 'wrong_person', accused_id: 'p0' } }) },
  { title: 'สายลับโดนจับ ทายเก็บคะแนน', s: make('last_guess', 26, { ...spy, me: { id: 'p3', playing: true }, spy_id: 'p3', outcome: { winner: 'villagers', reason: 'caught', accused_id: 'p3' } }) },
  { title: 'สายลับรอด ทายเก็บคะแนน', s: make('last_guess', 26, { ...spy, me: { id: 'p3', playing: true }, spy_id: 'p3', outcome: { winner: 'spy', reason: 'wrong_person', accused_id: 'p0' } }) },
  { title: 'สรุปผล สายลับชนะ และทายถูก', s: make('result', null, { ...host, ...result({ reason: 'wrong_person', accused_id: 'p0' }), players: people(6, (i) => ({ score: i === 3 ? 4 : i % 3 })) }) },
  { title: 'สรุปผล ชาวบ้านชนะ', s: make('result', null, { ...result({ winner: 'villagers', reason: 'caught', guess: 'ตลาดน้ำ', gains: { p0: 2, p1: 2, p2: 1, p4: 2, p5: 2 } }) }) },
  { title: 'เข้ามาระหว่างรอบ', s: make('question', 236, { me: { id: 'p5', playing: false }, hand: undefined, ...q('p1'), players: people(6, (i) => ({ playing: i !== 5 })) }) },
];

function Phone({ it }: { it: Item }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (it.press) el.querySelector<HTMLElement>(it.press)?.click();
    if (it.scroll) el.querySelector('.screen-body')?.scrollTo(0, it.scroll);
  }, []);
  return (
    <div className="app" ref={ref}>
      {it.node ?? (
        <GameContext.Provider value={{ s: it.s!, places: PLACES, online: !it.offline, act: async () => true, leave() {}, link: 'https://example.com/?room=K7MX' }}>
          <RoomScreen s={it.s!} />
        </GameContext.Provider>
      )}
    </div>
  );
}
function Frame({ it }: { it: Item }) {
  const [take, setTake] = useState(0);
  return (
    <figure>
      <figcaption><span>{it.title}</span><button type="button" className="link" onClick={() => setTake(take + 1)}>เล่นแอนิเมชันซ้ำ</button></figcaption>
      <Phone key={take} it={it} />
    </figure>
  );
}

const TUNE_LIST: [TuneName, string][] = [['fair', 'ล็อบบี้และสรุปผล'], ['sneak', 'ถามตอบ'], ['hurry', '30 วินาทีสุดท้าย'], ['tense', 'โหวตและทายครั้งสุดท้าย']];
const SFX_LIST: [SfxName, string][] = [
  ['tap', 'กดปุ่ม'], ['join', 'เพื่อนเข้าห้อง'], ['leave', 'เพื่อนออก'], ['ready', 'พร้อม'], ['deal', 'แจกการ์ด'], ['pop', 'จำได้แล้ว'], ['start', 'เริ่มถามตอบ'],
  ['myturn', 'ถึงตาคุณ'], ['pass', 'ส่งตา'], ['call', 'เรียกโหวต'], ['pause', 'หยุดเวลา'], ['resume', 'เล่นต่อ'], ['tick', 'นับถอยหลัง'], ['bell', 'หมดเวลา'],
  ['stamp', 'มีคนโหวต'], ['tie', 'คะแนนเสมอ'], ['drumroll', 'รัวกลองลุ้น'], ['reveal', 'เฉลยสถานที่'], ['villagers', 'ชาวบ้านชนะ'], ['spywin', 'สายลับชนะ'], ['score', 'คะแนนขึ้น'], ['error', 'กดไม่ได้'],
];
function SoundBoard() {
  const [now, setNow] = useState<TuneName | null>(null);
  const on = useSound();
  const play = (n: TuneName) => { const next = now === n ? null : n; setNow(next); if (!on.music) setMusic(true); setTune(next); };
  return (
    <section className="soundboard">
      <h1>ลองฟังเสียง</h1>
      <h2>ดนตรีประกอบ</h2>
      <div>{TUNE_LIST.map(([n, t]) => <button type="button" key={n} className={`btn ${now === n ? 'btn-primary' : 'btn-plain'}`} aria-pressed={now === n} onClick={() => play(n)}>{now === n ? 'หยุด: ' : ''}{t}</button>)}</div>
      <h2>เสียงเอฟเฟกต์</h2>
      <div>{SFX_LIST.map(([n, t]) => <button type="button" key={n} className="btn btn-quiet" onClick={() => sfx(n)}>{t}</button>)}</div>
    </section>
  );
}

const css = `body{background:#1C191C}.gallery{padding:32px 24px 64px;display:grid;grid-template-columns:repeat(auto-fill,375px);justify-content:center;gap:40px 32px}
.gallery-head{padding:40px 24px 0;text-align:center}.gallery-head p{color:var(--mist);max-width:36em;margin:8px auto 0}
figure{margin:0}figcaption{font-weight:700;margin-bottom:4px;display:flex;justify-content:space-between;align-items:center}
.soundboard{max-width:860px;margin:28px auto 0;padding:24px;background:var(--night);border-radius:12px}.soundboard h2{margin:16px 0 8px}.soundboard>div{display:flex;flex-wrap:wrap;gap:8px}.soundboard .btn{width:auto;font-size:16px;min-height:48px;padding:6px 16px}
.gallery .app{--vh:740px;width:375px;margin:0;overflow:hidden;border-radius:20px;background:var(--night)}
.iconbook{max-width:1220px;margin:0 auto;padding:0 24px 80px}.iconbook>h1{text-align:center;margin-bottom:24px}
.iconbook article{display:grid;grid-template-columns:200px minmax(0,1fr);background:var(--night);border-radius:12px;margin-bottom:12px}
.iconbook header{background:var(--paper);color:var(--night);border-radius:12px 0 0 12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;padding:16px 10px}.iconbook header .pic-tint{opacity:1}
.iconbook ul{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:18px 10px;padding:20px 14px}.iconbook li{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;font-size:14px;line-height:1.5}
@media(max-width:700px){.iconbook ul{grid-template-columns:repeat(auto-fill,minmax(118px,1fr))}.iconbook{padding:0 0 60px}.iconbook article{grid-template-columns:minmax(0,1fr);border-radius:0}.iconbook header{border-radius:0}}
@media(max-width:423px){.gallery{padding:24px 0;grid-template-columns:100%}.gallery .app{width:100%;border-radius:0}figcaption{padding:0 16px}}`;
unlockAudio();
createRoot(document.getElementById('root')!).render(
  <InlineSheets.Provider value={true}>
    <style>{css}</style>
    <header className="gallery-head"><h1>เนียนไว้ก่อน รวมทุกหน้าจอ</h1><p>ข้อมูลจำลองและหยุดเวลาไว้ แตะการ์ดหรือเลือกตัวเลือกในแต่ละจอได้ แต่เกมจะไม่เดินต่อ</p></header>
    <SoundBoard />
    <div className="gallery">{ITEMS.map((it) => <Frame key={it.title} it={it} />)}</div>
    <section className="iconbook">
      <h1>ไอคอน {PLACES.length} สถานที่ {PLACES.length * 10} บท</h1>
      {Object.entries(PLACE_ICONS).map(([place, { roles }]) => (
        <article key={place}>
          <header><PlacePic name={place} size={88} /><h2>{place}</h2></header>
          <ul>{Object.keys(roles).map((role) => <li key={role}><RolePic place={place} role={role} size={56} /><span>{role}</span></li>)}</ul>
        </article>
      ))}
    </section>
  </InlineSheets.Provider>,
);
// แผ่นที่เปิดค้างไว้จะดึงโฟกัสและเลื่อนหน้า พากลับมาบนสุด
setTimeout(() => { (document.activeElement as HTMLElement | null)?.blur(); scrollTo(0, 0); }, 150);
