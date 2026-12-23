import { useEffect, useState, type CSSProperties } from 'react';
import { sfx } from '../lib/audio';
import { Avatar } from './Avatar';

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const Mask = ({ className = '', style }: { className?: string; style?: CSSProperties }) => (
  <svg className={`mask ${className}`} style={style} viewBox="0 0 48 22" aria-hidden="true">
    <path fillRule="evenodd" d="M2 5C10 0 18 3 24 5c6-2 14-5 22 0 1 8-4 16-12 16-5 0-7-5-10-5s-5 5-10 5C6 21 1 13 2 5zm8 6c2 3 6 4 9 2-1-4-6-5-9-2zm28 0c-3-3-8-2-9 2 3 2 7 1 9-2z" />
  </svg>
);

/** หน้าแรก: หน้ากากกระโดดเปลี่ยนเจ้าของไปเรื่อย ๆ ใครก็เป็นสายลับได้ */
export function Lineup({ who }: { who: number[] }) {
  const [at, setAt] = useState(2);
  useEffect(() => {
    if (calm()) return;
    const id = setInterval(() => setAt((old) => (old + 1 + Math.floor(Math.random() * (who.length - 1))) % who.length), 2200);
    return () => clearInterval(id);
  }, [who.length]);
  return (
    <div className="lineup" aria-hidden="true">
      {who.map((n, i) => <Avatar key={n} n={n} size={54} hop={i === at} />)}
      <span className="lineup-mask" style={{ transform: `translateX(${at * 60}px)` }}><Mask key={at} className="is-leaping" /></span>
    </div>
  );
}

/** ช่วงลุ้น: ไฟส่องวนทุกคนแบบสุ่ม แต่ละเครื่องสุ่มเอง จึงไม่บอกใบ้อะไร */
export function Roulette({ who }: { who: number[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (calm() || who.length < 2) return;
    const id = setInterval(() => setI((old) => (old + 1 + Math.floor(Math.random() * (who.length - 1))) % who.length), 170);
    return () => clearInterval(id);
  }, [who.length]);
  return <div className="roulette" aria-hidden="true"><Avatar key={i} n={who[i] ?? 0} size={132} /><Mask /></div>;
}

const COLORS = ['#FFC145', '#FFF1D0', '#FF9EAF', '#8FDCC4', '#A5DBF2', '#CDBBF7'];
const PIECES = Array.from({ length: 44 }, (_, i) => ({
  left: `${(i * 37 + 11) % 100}%`, background: COLORS[i % COLORS.length],
  width: 6 + (i % 3) * 3, height: i % 4 ? 12 : 7, borderRadius: i % 4 ? 2 : 9,
  animationDelay: `${(i * 53) % 700}ms`, animationDuration: `${1700 + ((i * 131) % 1100)}ms`,
  ['--drift' as string]: `${((i * 71) % 120) - 60}px`, ['--spin' as string]: `${360 + ((i * 97) % 720)}deg`,
}) as CSSProperties);
export const Confetti = () => <div className="confetti" aria-hidden="true">{PIECES.map((style, i) => <i key={i} style={style} />)}</div>;

/** คะแนนวิ่งขึ้นจากของเดิม */
export function CountUp({ to, from }: { to: number; from: number }) {
  const [n, setN] = useState(() => (calm() ? to : from));
  useEffect(() => {
    if (n >= to) return;
    const id = setTimeout(() => { setN(n + 1); sfx('score'); }, n === from ? 1700 : 260);
    return () => clearTimeout(id);
  }, [n, to, from]);
  return <>{n}</>;
}
