import { Avatar } from '../components/Avatar';
import { Confetti, CountUp, Mask } from '../components/Fun';
import { PlacePic, RolePic } from '../components/Pic';
import { Button, RoomBar, Screen, useGame } from '../components/ui';
import type { Result as R } from '../lib/types';

function story(r: R, name: (id: string | null) => string) {
  const spy = name(r.spy_id);
  switch (r.reason) {
    case 'wrong_person': return `ทุกคนชี้ไปที่ ${name(r.accused_id)} แต่ ${spy} ต่างหากที่เนียนอยู่`;
    case 'tie_twice': return `คะแนนเสมอสองครั้ง ${spy} เลยรอดตัวไป`;
    case 'no_votes': return `ไม่มีใครโหวตเลย ${spy} เลยรอดตัวไป`;
    case 'guess_right': return `${spy} ขอทายกลางเกม และทายถูกเป๊ะ`;
    case 'guess_wrong': return `${spy} ขอทาย “${r.guess}” กลางเกม แต่ผิด`;
    case 'last_guess_right': return `จับ ${spy} ได้แล้ว แต่ยังทายสถานที่ถูกจนพลิกชนะ`;
    case 'last_guess_wrong': return `จับ ${spy} ได้ แถมทาย “${r.guess}” ก็ยังผิด`;
    case 'last_guess_timeout': return `จับ ${spy} ได้ และทายสถานที่ไม่ทัน`;
    default: return `จับ ${spy} ได้แล้ว แต่เจ้าตัวออกจากห้องไปก่อน`;
  }
}

export function Result() {
  const { s, act, isHost, who } = useGame();
  const r = s.result!;
  const hand = (id: string | null) => r.hands.find((h) => h.id === id);
  const name = (id: string | null) => hand(id)?.name ?? '';
  const spy = hand(r.spy_id)!;
  const online = s.players.filter((p) => p.online).length;
  const board = [...s.players].sort((a, b) => b.score - a.score);
  const attempts = [...new Set(r.votes.map((v) => v.attempt))];

  return (
    <>
      <RoomBar />
      <Confetti />
      <Screen foot={isHost ? (
        <>
          {online < 3 && <p className="foot-status" role="status">รอเพื่อนอีก {3 - online} คนถึงจะเล่นต่อได้</p>}
          <Button disabled={online < 3} onClick={() => act('start_game')}>เล่นอีกรอบ</Button>
          <Button kind="plain" onClick={() => act('back_to_lobby')}>กลับล็อบบี้</Button>
        </>
      ) : <p className="foot-status" role="status">รอ {who(s.room.host_id)?.name ?? 'เจ้าของห้อง'} เริ่มรอบใหม่</p>}>
        <section className={`verdict is-${r.winner}`}>
          <div className="caught"><Avatar n={spy.avatar} size={112} />{r.winner === 'spy' && <Mask />}</div>
          <h1>{r.winner === 'spy' ? 'สายลับชนะ' : 'ชาวบ้านชนะ'}</h1>
          <p>{story(r, name)}</p>
          <dl><div><RolePic place={null} role={null} size={64} /><dt>สายลับ</dt><dd>{spy.name}</dd></div><div><PlacePic name={r.place} size={64} /><dt>สถานที่</dt><dd>{r.place}</dd></div></dl>
        </section>

        <section>
          <h2>ใครเป็นใคร</h2>
          <ul className="rows">
            {r.hands.map((h) => (
              <li key={h.id} className="row">
                <Avatar n={h.avatar} />
                <span className="row-name"><b>{h.name}</b><small>{h.spy ? 'สายลับ' : h.role}</small></span>
                <RolePic place={r.place} role={h.spy ? null : h.role} size={40} />
                {r.gains[h.id] ? <span className="gain num">+{r.gains[h.id]}</span> : <span className="gain" />}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2>ใครโหวตใคร</h2>
          {!r.votes.length && <p className="empty">รอบนี้ไม่มีการโหวต</p>}
          {attempts.map((a) => (
            <div key={a}>
              {attempts.length > 1 && <h3>{a === 1 ? 'โหวตครั้งแรก' : 'โหวตใหม่หลังเสมอ'}</h3>}
              <ul className="votes">
                {r.votes.filter((v) => v.attempt === a).map((v) => (
                  <li key={v.from}><span>{name(v.from)}</span><span className="to">โหวต</span><span className={v.to === r.spy_id ? 'is-right' : ''}>{name(v.to)}{v.to === r.spy_id && ' (ถูกตัว)'}</span></li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section>
          <h2>คะแนนสะสมของห้อง</h2>
          <ol className="rows">
            {board.map((p) => (
              <li key={p.id} className="row"><Avatar n={p.avatar} off={!p.online} /><span className="row-name"><b>{p.name}</b>{p.id === s.me.id && <small>คุณ</small>}</span><span className="score num"><CountUp key={s.room.round_no} to={p.score} from={p.score - (r.gains[p.id] ?? 0)} /></span></li>
            ))}
          </ol>
        </section>
      </Screen>
    </>
  );
}
