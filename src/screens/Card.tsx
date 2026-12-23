import { useState } from 'react';
import { BulbString } from '../components/Bulbs';
import { SecretCard } from '../components/SecretCard';
import { Button, RoomBar, Screen, useGame } from '../components/ui';
import { useSecondsLeft } from '../lib/clock';

export function Card() {
  const { s, act, inRound } = useGame();
  const left = useSecondsLeft(s.room.deadline);
  const acked = s.acked ?? [];
  const mine = acked.includes(s.me.id);
  const rest = inRound.length - acked.length;
  const [open, setOpen] = useState(!mine);
  return (
    <>
      <RoomBar />
      <Screen foot={
        <>
          <p className="foot-status" role="status">{mine ? `รอเพื่อนอีก ${rest} คน` : 'ดูซ้ำระหว่างเกมได้ตลอด'}</p>
          <Button quiet disabled={mine} onClick={async () => { if (await act('ack_role')) setOpen(false); }}>จำได้แล้ว</Button>
        </>
      }>
        <BulbString total={inRound.length} lit={acked.length} label={`จำบทแล้ว ${acked.length} จาก ${inRound.length} คน`} />
        <div className="heading">
          <h1>บทลับของคุณ</h1>
          <p>อย่าให้เพื่อนเห็นจอ เริ่มในอีก <b className="num">{left}</b> วินาที</p>
        </div>
        <SecretCard hand={s.hand!} open={open} onToggle={() => setOpen(!open)} />
      </Screen>
    </>
  );
}
