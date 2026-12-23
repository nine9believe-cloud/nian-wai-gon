import { useState } from 'react';
import { Avatar } from '../components/Avatar';
import { Confetti, Mask, Roulette } from '../components/Fun';
import { PlacePic } from '../components/Pic';
import { Button, RoomBar, Screen, useGame } from '../components/ui';
import { useSecondsLeft } from '../lib/clock';
import { useCrossed } from './Question';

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

export function LastGuess() {
  const { s, who, act, roomPlaces } = useGame();
  const left = useSecondsLeft(s.room.deadline);
  const [pick, setPick] = useState<number | null>(null);
  const [crossed] = useCrossed(`crossed:${s.room.id}:${s.room.round_no}`);
  const spy = who(s.spy_id);
  const name = roomPlaces.find((p) => p.id === pick)?.name;
  const clock = <p className={left <= 10 ? 'left is-last' : 'left'}>เหลือ <b className="num">{left}</b> วินาที</p>;

  if (s.spy_id === s.me.id) return (
    <>
      <RoomBar />
      <Screen foot={<Button disabled={pick === null} onClick={() => act('guess_place', { p_place: pick })}>{name ? `ทาย “${name}”` : 'เลือกสถานที่ก่อน'}</Button>}>
        <div className="heading"><h1>โดนจับได้แล้ว!</h1><p>ยังพลิกชนะได้ ทายสถานที่ให้ถูกในครั้งเดียว</p>{clock}</div>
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
      <Screen center>
        <div className="unmask" role="status">
          {spy && <div className="caught"><Avatar n={spy.avatar} size={136} /><Mask className="is-falling" /></div>}
          <h1>{spy?.name ?? 'คนนี้'} คือสายลับ!</h1>
          <p>แต่ยังมีสิทธิ์ทายสถานที่หนึ่งครั้ง ทำหน้านิ่ง ๆ อย่าเผลอใบ้</p>
          {clock}
        </div>
      </Screen>
    </>
  );
}
