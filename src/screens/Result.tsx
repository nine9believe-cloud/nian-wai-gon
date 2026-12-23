import { Avatar } from '../components/Avatar';
import { Confetti, CountUp, Mask } from '../components/Fun';
import { PlacePic, RolePic } from '../components/Pic';
import { Button, RoomBar, Screen, useGame } from '../components/ui';
import type { Result as R } from '../lib/types';

/** เล่าว่าทำไมฝ่ายนี้ชนะ โดยไม่เอ่ยถึงสถานที่ (ใช้ก่อนเฉลยด้วย) */
export function story(reason: string, spy: string, accused: string) {
  switch (reason) {
    case 'wrong_person': return `ทุกคนชี้ไปที่ ${accused} แต่ ${spy} ต่างหากที่เนียนอยู่`;
    case 'tie_twice': return `คะแนนเสมอสองครั้ง ${spy} เลยรอดตัวไป`;
    case 'no_votes': return `ไม่มีใครโหวตเลย ${spy} เลยรอดตัวไป`;
    case 'guess_right': return `${spy} ขอทายกลางเกม และทายถูกเป๊ะ`;
    case 'guess_wrong': return `${spy} ขอทายกลางเกม แต่ทายผิด`;
    default: return `โหวตจับ ${spy} ได้ถูกตัว`;
  }
}

/** ผลการทายสถานที่ของสายลับ */
function guessLine(r: R) {
  const right = r.guess === r.place;
  if (r.reason.startsWith('guess_')) return right ? null : <>สายลับทาย “{r.guess}”</>;
  if (!r.guess) return <>สายลับไม่ได้ทายสถานที่</>;
  return right ? <>สายลับทายสถานที่ถูก <b className="num">+1</b></> : <>สายลับทาย “{r.guess}” ผิด ไม่ได้คะแนนเพิ่ม</>;
}

export function Result() {
  const { s, act, isHost, who } = useGame();
  const r = s.result!;
  const hand = (id: string | null) => r.hands.find((h) => h.id === id);
  const name = (id: string | null) => hand(id)?.name ?? '';
  const spy = hand(r.spy_id)!;
  const line = guessLine(r);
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
          <p>{story(r.reason, spy.name, name(r.accused_id))}</p>
          <dl><div><RolePic place={null} role={null} size={64} /><dt>สายลับ</dt><dd>{spy.name}</dd></div><div><PlacePic name={r.place} size={64} /><dt>สถานที่</dt><dd>{r.place}</dd></div></dl>
          {line && <p className={`guess${r.guess === r.place ? ' is-right' : ''}`}>{line}</p>}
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
