import { useEffect, useRef, useSyncExternalStore } from 'react';
import { BulbRow } from './components/Bulbs';
import { GameContext, Screen } from './components/ui';
import { setLead, setTune, sfx } from './lib/audio';
import { useSecondsLeft } from './lib/clock';
import { useWakeLock, vibrate } from './lib/feedback';
import { act, enter, getSnapshot, leave, roomInUrl, shareLink, subscribe } from './lib/store';
import type { GameState } from './lib/types';
import { Card } from './screens/Card';
import { Home } from './screens/Home';
import { Lobby } from './screens/Lobby';
import { Question } from './screens/Question';
import { Result } from './screens/Result';
import { LastGuess, Suspense } from './screens/Reveal';
import { Vote } from './screens/Vote';
import { Waiting } from './screens/Waiting';

export function RoomScreen({ s }: { s: GameState }) {
  const { phase } = s.room;
  if (phase === 'lobby') return <Lobby />;
  if (phase === 'result' && s.result) return <Result />;
  if (phase === 'suspense') return <Suspense />;
  if (!s.me.playing) return <Waiting />;
  switch (phase) {
    case 'card': return <Card key={s.room.round_no} />;
    case 'question': return <Question key={s.room.round_no} />;
    case 'vote':
    case 'revote': return <Vote />;
    default: return <LastGuess />;
  }
}

/**
 * เสียงและการสั่น เกิดเฉพาะตอนสถานะเปลี่ยนจริง ไม่เล่นซ้ำตอนรีเฟรช
 * ใช้เฉพาะเหตุการณ์ที่ทุกคนรู้อยู่แล้ว เสียงจากเครื่องข้าง ๆ จึงไม่เฉลยว่าใครเป็นสายลับ
 */
function useCues(s: GameState | null) {
  const prev = useRef<GameState | null>(null);
  useEffect(() => {
    const old = prev.current;
    prev.current = s;
    if (!s || !old || s.room.id !== old.room.id) return;
    const phase = s.room.phase;
    if (phase !== old.room.phase) {
      switch (phase) {
        case 'lobby': if (s.room.notice) sfx('error'); break;
        case 'card': sfx('deal'); break;
        case 'question': sfx('start'); if (s.me.playing) vibrate(60); break;
        case 'vote':
          if (s.room.cause === 'time') { sfx('bell'); if (s.me.playing) vibrate([200, 100, 200, 100, 400]); } else sfx('call');
          break;
        case 'revote': sfx('tie'); break;
        case 'suspense': sfx('drumroll'); break;
        case 'last_guess': sfx(s.outcome?.winner === 'spy' ? 'spywin' : 'villagers'); vibrate([80, 60, 160]); break;
        case 'result':           // ถ้ารู้ผลแพ้ชนะไปตั้งแต่หลังโหวตแล้ว ช่วงนี้คือเฉลยสถานที่
          sfx(old.room.cause === 'guess' ? (s.result?.winner === 'spy' ? 'spywin' : 'villagers') : 'reveal'); break;
      }
      return;
    }
    if (s.players.length > old.players.length) sfx('join');
    else if (s.players.length < old.players.length) sfx('leave');
    else if (phase === 'lobby') {
      const ready = (g: GameState) => g.players.filter((p) => p.ready).length;
      if (ready(s) > ready(old)) sfx('ready');
    } else if (phase === 'card') {
      if ((s.acked?.length ?? 0) > (old.acked?.length ?? 0)) sfx('pop');
    } else if (phase === 'question') {
      if ((s.room.paused_ms === null) !== (old.room.paused_ms === null)) sfx(s.room.paused_ms === null ? 'resume' : 'pause');
      else if (s.question?.asker !== old.question?.asker) {
        if (s.question?.asker === s.me.id) { sfx('myturn'); vibrate(60); } else sfx('pass');
      } else if ((s.question?.calls.length ?? 0) > (old.question?.calls.length ?? 0)) sfx('call');
    } else if ((s.vote?.voted.length ?? 0) > (old.vote?.voted.length ?? 0)) sfx('stamp');
  }, [s]);
}

/** เลือกเพลงตามช่วงเกม และเสียงนาฬิกาในช่วงท้าย (เฉพาะเครื่องที่เปิดเพลง) */
function useSoundtrack(view: string, s: GameState | null) {
  const phase = view === 'room' ? s?.room.phase : undefined;
  const paused = s?.room.paused_ms ?? null;
  const left = useSecondsLeft(s?.room.deadline ?? null, paused);
  const isLead = view === 'room' ? s?.room.host_id === s?.me.id : view === 'home' && !roomInUrl();
  const last = phase === 'question' && left <= 30;
  useEffect(() => setLead(isLead), [isLead]);
  useEffect(() => {
    if (view === 'home' || phase === 'lobby') setTune('fair', phase ? 0.8 : 0);
    else if (phase === 'result') setTune('fair', 2.6);
    else if (phase === 'card') setTune('sneak', 0.6);
    else if (phase === 'question') setTune(paused !== null ? null : last ? 'hurry' : 'sneak', last ? 0 : 1.6);
    else if (phase === 'vote' || phase === 'revote' || phase === 'last_guess') setTune('tense', 1.3);
    else setTune(null);
  }, [view, phase, paused !== null, last]);
  const ticking = paused === null && left > 0 && ((phase === 'question' && left <= 10) || ((phase === 'vote' || phase === 'revote' || phase === 'last_guess') && left <= 5));
  useEffect(() => { if (ticking && isLead) sfx('tick'); }, [ticking, left]);
}

export function Loading() {
  return <Screen center><div className="suspense" role="status"><BulbRow total={3} lit={3} blink /><p>กำลังเปิดไฟงาน</p></div></Screen>;
}
export function Setup() {
  return (
    <Screen center><div className="heading"><h1>ยังไม่ได้ต่อ Supabase</h1>
      <p>คัดลอก .env.example เป็น .env.local แล้วใส่ VITE_SUPABASE_URL กับ VITE_SUPABASE_PUBLISHABLE_KEY จากนั้นรันใหม่ (ถ้า deploy แล้ว ให้ใส่ใน Environment Variables ของโฮสต์แล้ว build ใหม่)</p></div></Screen>
  );
}

export function App() {
  const g = useSyncExternalStore(subscribe, getSnapshot);
  useWakeLock(g.view === 'room');
  useCues(g.state);
  useSoundtrack(g.view, g.state);
  return (
    <div className="app">
      {g.view === 'boot' && <Loading />}
      {g.view === 'setup' && <Setup />}
      {g.view === 'home' && <Home key={g.homeError} room={roomInUrl()} error={g.homeError} onEnter={enter} />}
      {g.view === 'room' && g.state && (
        <GameContext.Provider value={{ s: g.state, places: g.places, online: g.online, act, leave, link: shareLink(g.state.room.code) }}>
          <RoomScreen s={g.state} />
        </GameContext.Provider>
      )}
      <div className="toast-area" role="status">{g.toast && <p key={g.toast.id} className="toast">{g.toast.text}</p>}</div>
    </div>
  );
}
