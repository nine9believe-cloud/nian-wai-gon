import { BulbString } from '../components/Bulbs';
import { PlayerRow, RoomBar, Screen, useGame } from '../components/ui';
import { MAX_PLAYERS } from '../lib/types';
import { mmss, useSecondsLeft } from '../lib/clock';

const NOW: Partial<Record<string, string>> = {
  card: 'เพื่อนกำลังดูบทลับ', question: 'เพื่อนกำลังถามตอบกันอยู่', vote: 'เพื่อนกำลังโหวต',
  revote: 'คะแนนเสมอ เพื่อนกำลังโหวตใหม่', last_guess: 'สายลับกำลังทายสถานที่',
};

/** คนที่เข้ามาระหว่างรอบ */
export function Waiting() {
  const { s } = useGame();
  const left = useSecondsLeft(s.room.deadline, s.room.paused_ms);
  return (
    <>
      <RoomBar />
      <Screen foot={<p className="foot-status" role="status">เข้าเล่นให้เองเมื่อเริ่มรอบหน้า</p>}>
        <BulbString total={MAX_PLAYERS} lit={s.players.length} label={`อยู่ในห้อง ${s.players.length} จาก ${MAX_PLAYERS} คน`} />
        <div className="heading">
          <h1>รอรอบหน้านะ</h1>
          <p>{NOW[s.room.phase]} {s.room.paused_ms !== null ? 'ตอนนี้หยุดเวลาอยู่' : <>เหลือ <b className="num">{mmss(left)}</b></>}</p>
        </div>
        <ul className="rows">
          {s.players.map((p) => <PlayerRow key={p.id} p={p}><span className={p.playing ? 'tag is-on' : 'tag'}>{p.playing ? 'กำลังเล่น' : 'รอรอบหน้า'}</span></PlayerRow>)}
        </ul>
      </Screen>
    </>
  );
}
