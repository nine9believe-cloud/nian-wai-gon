import { useState } from 'react';
import { BulbString } from '../components/Bulbs';
import { Lineup } from '../components/Fun';
import { Button, Screen, SoundButton } from '../components/ui';
import { errorText } from '../lib/messages';
import { load, save } from '../lib/storage';

export function HowTo() {
  return (
    <section className="howto">
      <h2>เล่นยังไง</h2>
      <ol>
        <li>ทุกคนรู้ว่าอยู่ที่ไหนและได้บทของตัวเอง ยกเว้นสายลับหนึ่งคนที่ไม่รู้อะไรเลย</li>
        <li>ผลัดกันถามตอบเพื่อจับพิรุธ ตอบให้เพื่อนรู้ว่าคุณรู้ แต่ห้ามพูดชื่อสถานที่ตรง ๆ</li>
        <li>หมดเวลาแล้วโหวตหาสายลับ จับถูกตัวชาวบ้านชนะ จับผิดสายลับชนะ</li>
        <li>ก่อนเฉลยสถานที่ สายลับได้ทายหนึ่งครั้ง ทายถูกได้เพิ่ม 1 คะแนน</li>
      </ol>
    </section>
  );
}

export function Home({ room, error, onEnter }:
  { room: string; error: string | null; onEnter(name: string, code: string | null): Promise<string | null> }) {
  const [name, setName] = useState(() => load('name') ?? '');
  const [code, setCode] = useState(room);
  const [joining, setJoining] = useState(!!room);
  const [msg, setMsg] = useState(error);

  const go = async (withCode: string | null) => {
    const n = name.trim();
    if (!n || [...n].length > 20) return setMsg(errorText('bad_name'));
    if (withCode !== null && withCode.length !== 4) return setMsg(errorText('bad_code'));
    setMsg(null);
    save('name', n);
    const e = await onEnter(n, withCode);
    if (e) setMsg(e);
  };
  const badName = msg === errorText('bad_name') || msg === errorText('name_taken');

  return (
    <Screen foot={joining ? (
      <>
        <Button onClick={() => go(code)}>เข้าห้อง{code.length === 4 && ` ${code}`}</Button>
        <Button kind="plain" onClick={() => { setJoining(false); setMsg(null); }}>สร้างห้องเองดีกว่า</Button>
      </>
    ) : (
      <>
        <Button onClick={() => go(null)}>สร้างห้อง</Button>
        <Button kind="plain" onClick={() => { setJoining(true); setMsg(null); }}>เข้าห้องเพื่อน</Button>
      </>
    )}>
      <div className="home-top"><BulbString total={10} lit={10} label="ราวหลอดไฟงานวัด" /><SoundButton /></div>
      <div className="hero">
        <h1>เนียนไว้ก่อน</h1>
        <p>เกมหาสายลับในกลุ่มเพื่อน<br />เล่น 3–10 คน มือถือคนละเครื่อง</p>
        <Lineup who={[0, 5, 2, 4, 7]} />
      </div>
      <form className="fields" onSubmit={(e) => { e.preventDefault(); go(joining ? code : null); }}>
        <label className="field">
          <span>ชื่อเล่นของคุณ</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} autoComplete="nickname"
            enterKeyHint={joining ? 'next' : 'go'} aria-invalid={badName || undefined} aria-describedby={msg ? 'home-msg' : undefined} />
        </label>
        {joining && (
          <label className="field">
            <span>รหัสห้อง 4 ตัว</span>
            <input className="code-input" value={code} maxLength={4} autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false}
              aria-invalid={(!!msg && !badName) || undefined} aria-describedby={msg ? 'home-msg' : undefined} enterKeyHint="go"
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4))} />
          </label>
        )}
        <button type="submit" hidden />
        {msg && <p className="msg" id="home-msg" role="alert">{msg}</p>}
      </form>
      <HowTo />
    </Screen>
  );
}
