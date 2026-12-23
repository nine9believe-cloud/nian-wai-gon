import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type ButtonHTMLAttributes } from 'react';
import { setMusic, setSfx, sfx, useSound } from '../lib/audio';
import type { GameState, Place, Player } from '../lib/types';
import { Avatar } from './Avatar';

export interface Game {
  s: GameState;
  places: Place[];
  online: boolean;
  act(fn: string, args?: Record<string, unknown>): Promise<boolean>;
  leave(): void;
  link: string;
}
export const GameContext = createContext<Game | null>(null);
export const useGame = () => {
  const g = useContext(GameContext)!;
  const { s } = g;
  return {
    ...g,
    isHost: s.room.host_id === s.me.id,
    who: (id: string | null | undefined) => s.players.find((p) => p.id === id),
    inRound: s.players.filter((p) => p.playing),
    roomPlaces: g.places.filter((p) => s.room.place_ids.includes(p.id)),
  };
};

/** ปุ่ม: ระหว่างรอเซิร์ฟเวอร์จะกดซ้ำไม่ได้ */
export function Button({ kind = 'primary', quiet, onClick, children, disabled, className = '', ...rest }:
  { kind?: 'primary' | 'plain' | 'quiet' | 'alert'; /** ไม่มีเสียงกด ใช้กับปุ่มที่เกี่ยวกับความลับ */ quiet?: boolean; onClick?: () => unknown } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'>) {
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  return (
    <button type="button" className={`btn btn-${kind} ${className}`} disabled={disabled || busy} aria-busy={busy || undefined}
      onClick={async () => {
        if (!quiet) sfx('tap');
        const r = onClick?.();
        if (r instanceof Promise) { setBusy(true); try { await r; } finally { if (alive.current) setBusy(false); } }
      }} {...rest}>
      {children}{busy && <span className="dots" aria-hidden="true"><i /><i /><i /></span>}
    </button>
  );
}

export function Screen({ children, foot, center }: { children: ReactNode; foot?: ReactNode; center?: boolean }) {
  return (
    <div className="screen">
      <main className={`screen-body${center ? ' is-center' : ''}`}>{children}</main>
      {foot && <footer className="screen-foot">{foot}</footer>}
    </div>
  );
}

/** ปุ่มลำโพง: แยกปิดดนตรีกับเสียงเอฟเฟกต์ จำค่าไว้ในเครื่อง */
export function SoundButton() {
  const on = useSound();
  const [open, setOpen] = useState(false);
  const any = on.sfx || on.music;
  return (
    <>
      <button type="button" className="icon-btn" aria-label={any ? 'ตั้งค่าเสียง' : 'ตั้งค่าเสียง ตอนนี้ปิดอยู่'} onClick={() => setOpen(true)}>
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path className="pic-tint" stroke="none" d="M4 9.500h3.500L12 5.500v13l-4.5-4H4z" /><path d="M4 9.500h3.500L12 5.500v13l-4.5-4H4z" />
          {any ? <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.500a7.8 7.8 0 0 1 0 11" /> : <path d="m16 9.5 5 5M21 9.500l-5 5" />}
        </svg>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="เสียง">
        <label className="switch"><span><b>ดนตรีประกอบ</b><small>ถ้าเล่นห้องเดียวกัน เปิดเครื่องเดียวพอ เพลงจะได้ไม่ตีกัน</small></span>
          <input type="checkbox" role="switch" checked={on.music} onChange={(e) => setMusic(e.target.checked)} /></label>
        <label className="switch"><span><b>เสียงเอฟเฟกต์</b><small>เสียงกดปุ่ม ถึงตา หมดเวลา และเฉลย</small></span>
          <input type="checkbox" role="switch" checked={on.sfx} onChange={(e) => setSfx(e.target.checked)} /></label>
      </Sheet>
    </>
  );
}

/** แถบบนในห้อง: รหัสห้อง + ออก และแถบเตือนเมื่อเน็ตหลุด */
export function RoomBar() {
  const { s, leave, online } = useGame();
  const [ask, setAsk] = useState(false);
  const mid = s.me.playing && !['lobby', 'result'].includes(s.room.phase);
  return (
    <>
      <header className="roombar">
        <span>ห้อง <b>{s.room.code}</b>{s.room.round_no > 0 && s.room.phase !== 'lobby' && <> รอบที่ {s.room.round_no}</>}</span>
        <SoundButton />
        <button type="button" className="link" onClick={() => setAsk(true)}>ออกจากห้อง</button>
      </header>
      {!online && <p className="offline" role="status"><span className="dots" aria-hidden="true"><i /><i /><i /></span>กำลังเชื่อมต่อใหม่ บทของคุณยังอยู่ครบ</p>}
      <Sheet open={ask} onClose={() => setAsk(false)} title="ออกจากห้องเลยไหม">
        <p>{mid ? 'รอบนี้ยังไม่จบ ถ้าออกตอนนี้จะกลับมาเล่นรอบเดิมไม่ได้ ต้องรอรอบหน้า' : 'กลับเข้ามาใหม่ได้ด้วยรหัสเดิม'}</p>
        <div className="stack">
          <Button kind="alert" onClick={() => { setAsk(false); leave(); }}>ออกจากห้อง</Button>
          <Button kind="plain" onClick={() => setAsk(false)}>อยู่ต่อ</Button>
        </div>
      </Sheet>
    </>
  );
}

/** แผ่นเลื่อนขึ้นจากขอบล่าง ใช้ <dialog> ของเบราว์เซอร์ จัดการโฟกัสและปุ่ม Esc ให้เอง */
export const InlineSheets = createContext(false);
export function Sheet({ open, onClose, title, children, foot }:
  { open: boolean; onClose: () => void; title: string; children: ReactNode; foot?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const inline = useContext(InlineSheets);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) inline ? d.show() : d.showModal();
    if (!open && d.open) d.close();
  }, [open, inline]);
  return (
    <dialog ref={ref} className="sheet" aria-label={title} onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      {open && (
        <div className="sheet-in">
          <div className="sheet-head"><h2>{title}</h2><button type="button" className="link" onClick={onClose}>ปิด</button></div>
          <div className="sheet-body">{children}</div>
          {foot && <div className="sheet-foot">{foot}</div>}
        </div>
      )}
    </dialog>
  );
}

export function PlayerRow({ p, children, note }: { p: Player; children?: ReactNode; note?: ReactNode }) {
  const { s } = useGame();
  return (
    <li className="row">
      <Avatar key={String(p.ready && s.room.phase === 'lobby')} n={p.avatar} off={!p.online} hop={p.ready && s.room.phase === 'lobby'} />
      <span className="row-name">
        <b>{p.name}</b>
        <small>{[p.id === s.me.id && 'คุณ', p.id === s.room.host_id && 'เจ้าของห้อง', !p.online && 'กำลังเชื่อมต่อใหม่'].filter(Boolean).join(', ')}{note}</small>
      </span>
      {children}
    </li>
  );
}
