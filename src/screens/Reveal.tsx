import { useState } from 'react';
import { Avatar } from '../components/Avatar';
import { Confetti, Mask, Roulette } from '../components/Fun';
import { PlacePic, RolePic } from '../components/Pic';
import { Button, RoomBar, Screen, useGame } from '../components/ui';
import { useSecondsLeft } from '../lib/clock';
import { useCrossed } from './Question';
import { story } from './Result';

const SUSPENSE: Record<string, [string, string]> = {
  votes: ['นับคะแนนครบแล้ว', 'ใครกันนะที่เนียนอยู่'],
  guess: ['สายลับขอทายสถานที่!', 'ใครกันนะที่กล้าทาย'],
  last_guess: ['สายลับทายแล้ว', 'ถูกหรือผิดกันนะ'],
};

export function Suspense() {
  const { s, inRound } = useGame();
  const left = Math.min(3, useSecondsLeft(s.room.deadline));
  const [title, sub] = SUSPENSE[s.room.cause ?? 'votes'] ?? SUSPENSE.votes;
  return (
    <Screen center>
      <div className="suspense" role="status">
        <Roulette who={inRound.map((p) => p.avatar)} />
        <h1>{title}</h1>
        <p>{sub}</p>
        <strong key={left} className="count num" aria-hidden="true">{left || '…'}</strong>
      </div>
    </Screen>
  );
}

/** รู้ผลโหวตแล้ว แต่ยังไม่เฉลยสถานที่ จนกว่าสายลับจะทาย */
export function LastGuess() {
  const { s, who, act, roomPlaces } = useGame();
  const left = useSecondsLeft(s.room.deadline);
  const [pick, setPick] = useState<number | null>(null);
  const [crossed] = useCrossed(`crossed:${s.room.id}:${s.room.round_no}`);
  const spy = who(s.spy_id);
  const { winner = 'villagers', reason = 'caught', accused_id = null } = s.outcome ?? {};
  const name = roomPlaces.find((p) => p.id === pick)?.name;
  const clock = <p className={left <= 10 ? 'left is-last' : 'left'}>เหลือ <b className="num">{left}</b> วินาที</p>;

  if (s.spy_id === s.me.id) return (
    <>
      <RoomBar />
      <Screen foot={<Button disabled={pick === null} onClick={() => act('guess_place', { p_place: pick })}>{name ? `ทาย “${name}”` : 'เลือกสถานที่ก่อน'}</Button>}>
        <div className="heading">
          <h1>{winner === 'spy' ? 'รอดแล้ว คุณชนะ!' : 'โดนจับได้แล้ว!'}</h1>
          <p>{winner === 'spy' ? 'เก็บเพิ่มอีก 1 คะแนน' : 'ยังเก็บได้ 1 คะแนน'} ถ้าทายสถานที่ถูก</p>
          {clock}
        </div>
        <div className="grid2">
          {roomPlaces.map((p) => <label key={p.id} className={`check${crossed.has(p.id) ? ' is-crossed' : ''}`}><input type="radio" name="last" checked={pick === p.id} onChange={() => setPick(p.id)} /><span><PlacePic name={p.name} />{p.name}</span></label>)}
        </div>
      </Screen>
    </>
  );
  return (
    <>
      <RoomBar />
      <Confetti />
      <Screen foot={<p className="foot-status" role="status">อย่าเพิ่งพูดชื่อสถานที่ ทายถูก {spy?.name ?? 'สายลับ'} ได้ +1</p>}>
        <section className={`verdict is-${winner}`} role="status">
          {spy && <div className="caught"><Avatar n={spy.avatar} size={112} /><Mask className={winner === 'spy' ? '' : 'is-falling'} /></div>}
          <h1>{winner === 'spy' ? 'สายลับชนะ' : 'ชาวบ้านชนะ'}</h1>
          <p>{story(reason, spy?.name ?? 'สายลับ', who(accused_id)?.name ?? 'คนอื่น')}</p>
          <dl>
            <div><RolePic place={null} role={null} size={64} /><dt>สายลับ</dt><dd>{spy?.name}</dd></div>
            <div><PlacePic name={null} size={64} /><dt>สถานที่</dt><dd>ยังไม่เฉลย</dd></div>
          </dl>
          <p>รอ {spy?.name} ทายสถานที่</p>
          {clock}
        </section>
      </Screen>
    </>
  );
}
