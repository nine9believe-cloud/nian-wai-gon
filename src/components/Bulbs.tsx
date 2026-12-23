import { useId } from 'react';

/** แสงฟุ้งรอบหลอด ประกาศครั้งเดียวต่อ svg (id ไม่ซ้ำกัน สีจึงตามของแต่ละราว) */
const useGlow = () => 'glow' + useId().replace(/[^a-zA-Z0-9]/g, '');
const Glow = ({ id }: { id: string }) => (
  <defs><radialGradient id={id}><stop offset="0.3" stopColor="currentColor" stopOpacity="0.55" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></radialGradient></defs>
);

const Bulb = ({ x, y, r, lit, delay, glow }: { glow: string; x: number; y: number; r: number; lit: boolean; delay?: number }) => (
  <g className={lit ? 'bulb is-lit' : 'bulb'} style={delay === undefined ? undefined : { animationDelay: `${delay}s` }}>
    <circle className="bulb-halo" cx={x} cy={y} r={r * 2.8} fill={`url(#${glow})`} />
    <circle className="bulb-glass" cx={x} cy={y} r={r} />
  </g>
);

/** ราวหลอดไฟ: หลอดละหนึ่งคน ติดเมื่อคนนั้นมาถึงหรือทำเสร็จแล้ว */
export function BulbString({ total, lit, label }: { total: number; lit: number; label: string }) {
  const glow = useGlow();
  const W = 343;
  const y = (x: number) => 8 + 26 * (1 - ((x - W / 2) / (W / 2)) ** 2);
  const wire = Array.from({ length: 25 }, (_, i) => { const x = (W / 24) * i; return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y(x).toFixed(1)}`; }).join('');
  return (
    <svg className="bulbs" viewBox={`0 0 ${W} 66`} role="img" aria-label={label}>
      <Glow id={glow} />
      <path className="wire" d={wire} />
      {Array.from({ length: total }, (_, i) => {
        const x = (W / total) * (i + 0.5);
        return <g key={i}><path className="wire" d={`M${x} ${y(x)}v6`} /><Bulb glow={glow} x={x} y={y(x) + 12} r={6} lit={i < lit} /></g>;
      })}
    </svg>
  );
}

/** ซุ้มไฟ 30 หลอด: ดับทีละหลอดตามเวลา ช่วง 30 วินาทีสุดท้ายหลอดละหนึ่งวินาที */
export function BulbArch({ lit }: { lit: number }) {
  const glow = useGlow();
  return (
    <svg className="arch" viewBox="0 0 343 138" aria-hidden="true">
      <Glow id={glow} />
      <path className="wire" d="M18 130C18 -20 325 -20 325 130" />
      {Array.from({ length: 30 }, (_, i) => {
        const t = (i + 0.5) / 30;
        const u = 1 - t;
        const x = u ** 3 * 18 + 3 * u * u * t * 18 + 3 * u * t * t * 325 + t ** 3 * 325;
        const y = u ** 3 * 130 - 60 * u * u * t - 60 * u * t * t + t ** 3 * 130;
        return <Bulb key={i} glow={glow} x={x} y={y} r={4.6} lit={i < lit} />;
      })}
    </svg>
  );
}

export function BulbRow({ total, lit, blink }: { total: number; lit: number; blink?: boolean }) {
  const glow = useGlow();
  return (
  <svg className={`bulb-row${blink ? ' is-blinking' : ''}`} viewBox={`0 0 ${total * 44} 48`} aria-hidden="true">
    <Glow id={glow} />
    {Array.from({ length: total }, (_, i) => <Bulb key={i} glow={glow} x={22 + i * 44} y={24} r={9} lit={i < lit} delay={i * 0.18} />)}
  </svg>

  );
}
