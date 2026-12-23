import { useMemo, useState } from 'react';
import { BulbString } from '../components/Bulbs';
import { PlacePic } from '../components/Pic';
import { Button, PlayerRow, RoomBar, Screen, Sheet, useGame } from '../components/ui';
import { noticeText } from '../lib/messages';
import { qrMatrix } from '../lib/qr';
import { toast } from '../lib/store';
import { MAX_PLAYERS, type Player } from '../lib/types';

export function Qr({ text }: { text: string }) {
  const { n, d } = useMemo(() => {
    const m = qrMatrix(text);
    return { n: m.length, d: m.map((row, r) => row.map((on, c) => (on ? `M${c} ${r}h1v1h-1z` : '')).join('')).join('') };
  }, [text]);
  return (
    <svg className="qr" viewBox={`-3 -3 ${n + 6} ${n + 6}`} shapeRendering="crispEdges" role="img" aria-label="QR สำหรับเข้าห้องนี้">
      <rect x="-3" y="-3" width={n + 6} height={n + 6} fill="#FFF8E7" /><path d={d} fill="#2B272B" />
    </svg>
  );
}

const MINUTES = [3, 5, 8, 10];

function PlacesSheet({ open, onClose }: { open: boolean; onClose(): void }) {
  const { s, places, act } = useGame();
  const [on, setOn] = useState<Set<number>>(() => new Set(s.room.place_ids));
  const few = on.size < 6;
  const flip = (id: number) => setOn((old) => { const n = new Set(old); if (!n.delete(id)) n.add(id); return n; });
  return (
    <Sheet open={open} onClose={onClose} title="เลือกสถานที่ในเกม" foot={
      <>
        <p className={few ? 'msg' : 'hint'} role="status">{few ? `เลือกเพิ่มอีก ${6 - on.size} แห่ง (อย่างน้อย 6)` : `เลือกไว้ ${on.size} แห่ง`}</p>
        <Button disabled={few} onClick={async () => { if (await act('update_settings', { p_minutes: s.room.minutes, p_place_ids: [...on] })) onClose(); }}>ใช้สถานที่ชุดนี้</Button>
      </>
    }>
      <div className="inline-actions">
        <button type="button" className="link" onClick={() => setOn(new Set(places.map((p) => p.id)))}>เลือกทั้งหมด</button>
        <button type="button" className="link" onClick={() => setOn(new Set())}>ล้างที่เลือก</button>
      </div>
      <div className="grid2">
        {places.map((p) => (
          <label key={p.id} className="check"><input type="checkbox" checked={on.has(p.id)} onChange={() => flip(p.id)} /><span><PlacePic name={p.name} />{p.name}</span></label>
        ))}
      </div>
    </Sheet>
  );
}

export function Lobby() {
  const { s, isHost, act, link, who } = useGame();
  const [sheet, setSheet] = useState(false);
  const [kick, setKick] = useState<Player | null>(null);
  const me = who(s.me.id)!;
  const here = s.players.filter((p) => p.online);
  const waiting = here.filter((p) => !p.ready && p.id !== s.room.host_id).length;
  const need = Math.max(0, 3 - here.length);
  const status = need ? `รอเพื่อนอีก ${need} คน` : waiting ? `รอเพื่อนกดพร้อมอีก ${waiting} คน` : 'พร้อมกันหมดแล้ว';

  const share = async () => {
    const data = { title: 'เนียนไว้ก่อน', text: `มาหาสายลับกัน รหัสห้อง ${s.room.code}`, url: link };
    if (navigator.share) {
      try { await navigator.share(data); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(link); toast('คัดลอกลิงก์แล้ว ส่งให้เพื่อนได้เลย'); }
    catch { toast(`บอกรหัส ${s.room.code} ให้เพื่อนแทนได้เลย`); }
  };

  return (
    <>
      <RoomBar />
      <Screen foot={
        <>
          <p className="foot-status" role="status">{status}</p>
          {isHost
            ? <Button className={need || waiting ? '' : 'is-go'} disabled={need > 0 || waiting > 0} onClick={() => act('start_game')}>เริ่มเกม</Button>
            : <Button kind={me.ready ? 'plain' : 'primary'} aria-pressed={me.ready} onClick={() => act('set_ready', { p_on: !me.ready })}>{me.ready ? 'ยกเลิกพร้อม' : 'พร้อม'}</Button>}
        </>
      }>
        {s.room.notice && <p className="notice" role="status">{noticeText[s.room.notice]}</p>}
        <BulbString total={MAX_PLAYERS} lit={here.length} label={`อยู่ในห้อง ${here.length} จาก ${MAX_PLAYERS} คน`} />
        <section className="ticket">
          <h2>รหัสห้อง</h2>
          <p className="code" aria-label={s.room.code.split('').join(' ')}>{s.room.code}</p>
          <div className="ticket-row">
            <Qr text={link} />
            <div><p>ให้เพื่อนสแกน หรือ</p><Button kind="plain" onClick={share}>แชร์ลิงก์</Button></div>
          </div>
        </section>

        <section>
          <h2>ในห้อง {s.players.length} จาก {MAX_PLAYERS} คน</h2>
          <ul className="rows">
            {s.players.map((p) => (
              <PlayerRow key={p.id} p={p} note={p.score > 0 && <> {p.score} คะแนน</>}>
                {p.id !== s.room.host_id && <span className={p.ready ? 'tag is-on' : 'tag'}>{p.ready ? 'พร้อม' : 'ยังไม่พร้อม'}</span>}
                {isHost && p.id !== s.me.id && <button type="button" className="link" onClick={() => setKick(p)} aria-label={`เชิญ ${p.name} ออก`}>เชิญออก</button>}
              </PlayerRow>
            ))}
          </ul>
          {s.players.length === 1 && <p className="empty">ยังไม่มีเพื่อนเข้ามา แชร์ลิงก์หรือให้เพื่อนสแกน QR ข้างบนได้เลย</p>}
        </section>

        <section>
          <h2>กติกาห้องนี้</h2>
          {isHost ? (
            <>
              <fieldset className="segment"><legend>เวลาถามตอบ (นาที)</legend>
                {MINUTES.map((m) => (
                  <label key={m}><input type="radio" name="minutes" checked={s.room.minutes === m}
                    onChange={() => act('update_settings', { p_minutes: m, p_place_ids: s.room.place_ids })} /><span>{m}</span></label>
                ))}
              </fieldset>
              <Button kind="plain" onClick={() => setSheet(true)}>สถานที่ {s.room.place_ids.length} แห่ง แตะเพื่อเลือก</Button>
            </>
          ) : <p>ถามตอบ {s.room.minutes} นาที สุ่มจากสถานที่ {s.room.place_ids.length} แห่ง</p>}
        </section>

        {sheet && <PlacesSheet open onClose={() => setSheet(false)} />}
        <Sheet open={!!kick} onClose={() => setKick(null)} title={`เชิญ ${kick?.name ?? ''} ออกไหม`}>
          <p>คนที่ถูกเชิญออกจะกลับเข้าห้องนี้ไม่ได้อีก</p>
          <div className="stack">
            <Button kind="alert" onClick={async () => { await act('kick_player', { p_player: kick!.id }); setKick(null); }}>เชิญออก</Button>
            <Button kind="plain" onClick={() => setKick(null)}>ให้อยู่ต่อ</Button>
          </div>
        </Sheet>
      </Screen>
    </>
  );
}
