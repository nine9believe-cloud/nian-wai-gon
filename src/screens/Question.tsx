import { useEffect, useState } from 'react';
import { Avatar } from '../components/Avatar';
import { BulbArch } from '../components/Bulbs';
import { PlacePic } from '../components/Pic';
import { Slip } from '../components/SecretCard';
import { Button, RoomBar, Screen, Sheet, useGame } from '../components/ui';
import { mmss, useSecondsLeft } from '../lib/clock';
import { load, save } from '../lib/storage';

/** สถานที่ที่ขีดฆ่า เก็บในเครื่องตัวเองเท่านั้น */
export function useCrossed(key: string) {
  const [set, setSet] = useState<Set<number>>(() => {
    try { return new Set(JSON.parse(load(key) ?? '[]')); } catch { return new Set(); }
  });
  const flip = (id: number) => setSet((old) => {
    const n = new Set(old);
    if (!n.delete(id)) n.add(id);
    save(key, JSON.stringify([...n]));
    return n;
  });
  return [set, flip] as const;
}

export function Timer() {
  const { s } = useGame();
  const { deadline, paused_ms, minutes } = s.room;
  const left = useSecondsLeft(deadline, paused_ms);
  const last = left <= 30;
  const lit = last ? left : Math.ceil((left / (minutes * 60)) * 30);
  return (
    <div className={`timer${last ? ' is-last' : ''}${left <= 10 && paused_ms === null ? ' is-beating' : ''}${paused_ms !== null ? ' is-paused' : ''}`}>
      <BulbArch lit={lit} />
      <div className="timer-text">
        <strong role="timer" aria-label="เวลาที่เหลือ">{mmss(left)}</strong>
        <span role="status">{paused_ms !== null ? 'หยุดอยู่' : last ? 'ใกล้หมดเวลาแล้ว' : 'เหลือเวลาเนียน'}</span>
      </div>
    </div>
  );
}

function GuessSheet({ open, onClose, crossed }: { open: boolean; onClose(): void; crossed: Set<number> }) {
  const { roomPlaces, act } = useGame();
  const [pick, setPick] = useState<number | null>(null);
  const [sure, setSure] = useState(false);
  const name = roomPlaces.find((p) => p.id === pick)?.name;
  useEffect(() => { if (!open) { setPick(null); setSure(false); } }, [open]);
  return (
    <Sheet open={open} onClose={onClose} title="ทายสถานที่" foot={sure ? (
      <>
        <p className="foot-status">ทาย “{name}” แน่นะ ผิดแล้วแพ้ทันที</p>
        <Button kind="alert" quiet onClick={async () => { await act('guess_place', { p_place: pick }); onClose(); }}>ยืนยันคำทาย</Button>
        <Button kind="plain" quiet onClick={() => setSure(false)}>ขอคิดอีกที</Button>
      </>
    ) : (
      <>
        <p className="foot-status">ทายได้ครั้งเดียว ถูกชนะ ผิดแพ้ทันที</p>
        <Button quiet disabled={pick === null} onClick={() => setSure(true)}>{name ? `ทาย “${name}”` : 'เลือกสถานที่ก่อน'}</Button>
      </>
    )}>
      <div className="grid2">
        {roomPlaces.map((p) => (
          <label key={p.id} className={`check${crossed.has(p.id) ? ' is-crossed' : ''}`}>
            <input type="radio" name="guess" checked={pick === p.id} onChange={() => { setPick(p.id); setSure(false); }} /><span><PlacePic name={p.name} />{p.name}</span>
          </label>
        ))}
      </div>
    </Sheet>
  );
}

export function Question() {
  const { s, act, isHost, who, inRound, roomPlaces } = useGame();
  const [crossed, flip] = useCrossed(`crossed:${s.room.id}:${s.room.round_no}`);
  const [guess, setGuess] = useState(false);
  const [peek, setPeek] = useState(false);
  const q = s.question!;
  const spy = s.hand!.spy;           // รายชื่อสถานที่และปุ่มทาย มีเฉพาะเครื่องสายลับ
  // สลับแอปหรือล็อกจอ: ปิดการ์ดให้เอง หยิบมือถือขึ้นมาใหม่เพื่อนจะไม่เห็น
  useEffect(() => {
    const hide = () => { if (document.hidden) setPeek(false); };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);
  const paused = s.room.paused_ms !== null;
  const myTurn = q.asker === s.me.id;
  const asker = who(q.asker);
  const called = q.calls.includes(s.me.id);
  const count = q.calls.length;
  const names = q.calls.map((id) => (id === s.me.id ? 'คุณ' : who(id)?.name)).filter(Boolean).join(', ');

  return (
    <>
      <RoomBar />
      <Screen foot={
        <>
          {count > 0 && <p className="foot-status" role="status">{names} อยากโหวตแล้ว ขาดอีก {Math.max(0, q.need - count)} เสียง</p>}
          <div className="actions">
            <Button quiet onClick={() => setPeek(true)}>ดูบท<br />ของคุณ</Button>
            <Button kind="plain" className={count > 0 && !called ? 'is-asking' : ''} disabled={paused} aria-pressed={called}
              onClick={() => act('set_vote_call', { p_on: !called })}>
              {called ? 'ถอนเสียง' : count > 0 ? 'เห็นด้วย' : 'เรียกโหวต'}<br /><span className="num">{count}/{q.need}</span>
            </Button>
            {spy && <Button kind="plain" quiet disabled={paused} onClick={() => setGuess(true)}>ทาย<br />สถานที่</Button>}
          </div>
        </>
      }>
        <Timer />
        {isHost && <div className="center pause"><Button kind="quiet" onClick={() => act('set_pause', { p_on: !paused })}>{paused ? 'เล่นต่อ' : 'หยุดเวลา'}</Button></div>}

        <section>
          <div key={q.asker} className={`turn${myTurn ? ' is-mine' : ''}`} role="status">
            {asker && <Avatar n={asker.avatar} size={56} off={!asker.online} />}
            <div>
              <h1>{myTurn ? 'ตาคุณถาม' : `ตา ${asker?.name ?? ''} ถาม`}</h1>
              <p>{myTurn ? 'แตะชื่อเพื่อน แล้วถามเลย'
                : asker && !asker.online ? 'หลุดอยู่ ถ้าไม่กลับมาจะส่งตาต่อ'
                : 'คนโดนถามตอบ แล้วได้ถามต่อ'}</p>
            </div>
          </div>
          <ul className="people">
            {inRound.filter((p) => p.id !== q.asker).map((p) => {
              const blocked = myTurn && p.id === q.blocked;
              const note = !p.online ? 'กำลังเชื่อมต่อใหม่' : blocked ? 'เพิ่งถามคุณ' : p.id === s.me.id ? 'คุณ' : '';
              const inner = <><Avatar n={p.avatar} size={40} off={!p.online} /><span><b>{p.name}</b>{note && <small>{note}</small>}</span></>;
              return <li key={p.id}>{myTurn
                ? <button type="button" className="person" disabled={blocked || paused} onClick={() => act('ask_player', { p_target: p.id })}>{inner}</button>
                : <span className="person">{inner}</span>}</li>;
            })}
          </ul>
        </section>

        {spy && <section>
          <h2>สถานที่ทั้งหมด</h2>
          <p className="hint">แตะเพื่อขีดฆ่าที่ที่ไม่น่าใช่ เห็นแค่เครื่องคุณ</p>
          <div className="grid2">
            {roomPlaces.map((p) => (
              <button key={p.id} type="button" className={`place${crossed.has(p.id) ? ' is-crossed' : ''}`} aria-pressed={crossed.has(p.id)} onClick={() => flip(p.id)}><PlacePic name={p.name} />{p.name}</button>
            ))}
          </div>
        </section>}
        <Sheet open={peek} onClose={() => setPeek(false)} title="บทลับของคุณ" foot={<Button quiet onClick={() => setPeek(false)}>ปิดการ์ด</Button>}>
          <Slip hand={s.hand!} />
        </Sheet>
        {spy && <GuessSheet open={guess} onClose={() => setGuess(false)} crossed={crossed} />}
      </Screen>
    </>
  );
}
