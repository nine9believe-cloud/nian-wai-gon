import { useRef } from 'react';
import type { Hand } from '../lib/types';
import { PlacePic, RolePic } from './Pic';

/**
 * ใบทำนาย: สายลับกับชาวบ้านใช้โครง สี ขนาด และจำนวนแถวเดียวกันทุกอย่าง
 * ต่างกันแค่ภาพกับตัวหนังสือ มองจากไกลแยกไม่ออก
 */
export function Slip({ hand }: { hand: Hand }) {
  return (
    <span className="slip">
      <span className="slip-row">
        <PlacePic name={hand.spy ? null : hand.place} size={96} />
        <span><small>สถานที่</small><strong className="slip-place">{hand.spy ? 'ยังไม่รู้เลย' : hand.place}</strong></span>
      </span>
      <span className="slip-row">
        <RolePic place={hand.place} role={hand.spy ? null : hand.role} size={96} />
        <span><small>บทของคุณ</small><strong className="slip-role">{hand.spy ? 'สายลับ' : hand.role}</strong></span>
      </span>
      <em>{hand.spy ? 'ฟังเพื่อนให้ดี แล้วตอบให้เนียน' : 'ตอบให้รู้ว่ารู้ แต่อย่าพูดชื่อที่นี่'}</em>
    </span>
  );
}

/** แตะเพื่อพลิกปิดหรือเปิด */
export function SecretCard({ hand, open, onToggle }: { hand: Hand; open: boolean; onToggle: () => void }) {
  const first = useRef(open);      // ครั้งแรกการ์ดบินเข้ามา ครั้งต่อไปพลิก (เหมือนกันทั้งสายลับและชาวบ้าน)
  const motion = first.current ? 'is-dealt' : 'is-flipped';
  return (
    <button type="button" className={`secret ${motion}`} key={String(open)} aria-expanded={open} onClick={() => { first.current = false; onToggle(); }}>
      {open ? <Slip hand={hand} /> : <span className="shutter"><span><b>ปิดการ์ดไว้แล้ว</b><small>แตะเพื่อดูอีกครั้ง</small></span></span>}
    </button>
  );
}
