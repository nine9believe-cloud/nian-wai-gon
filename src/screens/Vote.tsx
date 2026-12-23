import { useEffect, useState } from 'react';
import { Avatar } from '../components/Avatar';
import { BulbString } from '../components/Bulbs';
import { Button, RoomBar, Screen, useGame } from '../components/ui';
import { useSecondsLeft } from '../lib/clock';

export function Vote() {
  const { s, act, who, inRound } = useGame();
  const v = s.vote!;
  const [pick, setPick] = useState<string | null>(null);
  useEffect(() => setPick(null), [v.attempt]);
  const left = useSecondsLeft(s.room.deadline);
  const rest = inRound.length - v.voted.length;
  const mine = who(v.mine);
  const list = inRound.filter((p) => !v.candidates || v.candidates.includes(p.id));
  const target = who(pick);
  const title = v.attempt === 2 ? 'คะแนนเสมอ โหวตใหม่' : s.room.cause === 'time' ? 'หมดเวลาเนียนแล้ว!' : 'ได้เวลาโหวต';

  return (
    <>
      <RoomBar />
      <Screen foot={mine ? (
        <p className="foot-status" role="status">โหวต {mine.name} แล้ว {rest > 0 ? `รอเพื่อนอีก ${rest} คน` : ''}</p>
      ) : (
        <Button disabled={!target} onClick={() => act('cast_vote', { p_target: pick, p_attempt: v.attempt })}>{target ? `โหวต ${target.name}` : 'เลือกคนที่น่าสงสัย'}</Button>
      )}>
        <BulbString total={inRound.length} lit={v.voted.length} label={`โหวตแล้ว ${v.voted.length} จาก ${inRound.length} คน`} />
        <div className="heading">
          <h1>{title}</h1>
          <p>{v.attempt === 2 ? 'เลือกได้เฉพาะคนที่เสมอกัน ถ้ายังเสมออีก สายลับชนะ' : 'เลือกแล้วเปลี่ยนไม่ได้ เพื่อนจะรู้ว่าคุณเลือกใครตอนเฉลย'}</p>
          <p className={left <= 10 ? 'left is-last' : 'left'}>เหลือ <b className="num">{left}</b> วินาที</p>
        </div>
        <fieldset className="ballot" disabled={!!mine}><legend className="sr">เลือกคนที่คิดว่าเป็นสายลับ</legend>
          {list.map((p) => {
            const self = p.id === s.me.id;
            return (
              <label key={p.id} className="candidate">
                <input type="radio" name="vote" disabled={self} checked={(v.mine ?? pick) === p.id} onChange={() => setPick(p.id)} />
                <Avatar n={p.avatar} size={48} off={!p.online} />
                <span className="row-name"><b>{p.name}</b>{self && <small>โหวตตัวเองไม่ได้</small>}</span>
                <span className={v.voted.includes(p.id) ? 'tag is-on' : 'tag'}>{v.voted.includes(p.id) ? 'โหวตแล้ว' : 'กำลังคิด'}</span>
              </label>
            );
          })}
        </fieldset>
        {v.candidates && <p className="hint">โหวตแล้ว {v.voted.length} จาก {inRound.length} คน</p>}
      </Screen>
    </>
  );
}
