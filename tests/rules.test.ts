import { test, expect, beforeAll } from 'bun:test';
import { sql, rpc, asUser } from './db';

type P = { uid: string; name: string; id: string; s: any };
let ipN = 0;
async function room(n: number, minutes = 8) {
  const ip = `10.1.${++ipN >> 8}.${ipN & 255}`;
  const ps: P[] = [];
  let code = '';
  for (let i = 0; i < n; i++) {
    const p: P = { uid: crypto.randomUUID(), name: `คน${i + 1}`, id: '', s: null };
    const r = i ? await rpc(p.uid, 'join_room', { p_code: code, p_name: p.name }, ip)
                : await rpc(p.uid, 'create_room', { p_name: p.name }, ip);
    expect(r.ok).toBe(true);
    p.s = r.state; p.id = r.state.me.id; code = r.state.room.code; ps.push(p);
  }
  if (minutes !== 8) await rpc(ps[0].uid, 'update_settings', { p_minutes: minutes, p_place_ids: Array.from({ length: 16 }, (_, i) => i + 1) });
  return { ps, code, host: ps[0], rid: ps[0].s.room.id as string };
}
type R = Awaited<ReturnType<typeof room>>;
const state = async (p: P) => (p.s = (await rpc(p.uid, 'sync')).state);
const all = async (r: R) => { for (const p of r.ps) await state(p); };
const phase = async (r: R) => (await sql.unsafe(`select phase from public.rooms where id='${r.rid}'`))[0]?.phase;
const expire = async (r: R) => { await sql.unsafe(`update public.rooms set deadline = clock_timestamp() - interval '1 ms' where id='${r.rid}'`); await all(r); };
const away = (p: P, secs: number) => sql.unsafe(`update public.room_players set last_seen = clock_timestamp() - interval '${secs} seconds' where id='${p.id}'`);
async function start(r: R) {
  for (const p of r.ps.slice(1)) await rpc(p.uid, 'set_ready', { p_on: true });
  expect((await rpc(r.host.uid, 'start_game')).ok).toBe(true);
  await all(r);
  const spy = r.ps.find(p => p.s.hand.spy)!;
  return { spy, vill: r.ps.filter(p => p !== spy) };
}
async function toQuestion(r: R) { const x = await start(r); for (const p of r.ps) await rpc(p.uid, 'ack_role'); await all(r); expect(await phase(r)).toBe('question'); return x; }
async function toVote(r: R) { const x = await toQuestion(r); await expire(r); expect(await phase(r)).toBe('vote'); return x; }
const vote = (p: P, t: P, a = 1) => rpc(p.uid, 'cast_vote', { p_target: t.id, p_attempt: a });
const placeId = async (r: R) => (await sql.unsafe(`select place_id from private.rounds where room_id='${r.rid}'`))[0].place_id as number;
const score = (r: R, p: P) => r.host.s.players.find((x: any) => x.id === p.id)?.score;

beforeAll(async () => { await sql.unsafe('delete from private.hits'); });

for (const n of [3, 8, 10]) {
  test(`${n} คน: แจกบทถูกต้อง สายลับ 1 คน บทไม่ซ้ำ สถานที่เดียวกัน`, async () => {
    const r = await room(n);
    const { spy, vill } = await start(r);
    expect(r.ps.filter(p => p.s.hand.spy).length).toBe(1);
    expect(spy.s.hand).toEqual({ spy: true, place: null, role: null });
    expect(new Set(vill.map(p => p.s.hand.place)).size).toBe(1);
    expect(new Set(vill.map(p => p.s.hand.role)).size).toBe(n - 1);
  });

  test(`${n} คน: โหวตถูก > สายลับทายผิด > ชาวบ้านชนะ ได้ 1 และคนโหวตถูกได้เพิ่ม 1`, async () => {
    const r = await room(n);
    const { spy, vill } = await toVote(r);
    for (const p of vill) expect((await vote(p, spy)).ok).toBe(true);
    await vote(spy, vill[0]);
    await all(r); expect(await phase(r)).toBe('suspense');
    for (const p of vill) { expect(p.s.spy_id).toBeUndefined(); expect(p.s.result).toBeUndefined(); }
    await expire(r); expect(await phase(r)).toBe('last_guess');
    expect(vill[0].s.spy_id).toBe(spy.id); expect(vill[0].s.outcome).toEqual({ winner: 'villagers', reason: 'caught', accused_id: spy.id });
    expect(JSON.stringify(spy.s)).not.toContain(vill[0].s.hand.place);
    expect((await rpc(vill[0].uid, 'guess_place', { p_place: 1 })).error).toBe('not_spy');
    const wrong = (await placeId(r)) % 16 + 1;
    expect((await rpc(spy.uid, 'guess_place', { p_place: wrong })).ok).toBe(true);
    await expire(r); expect(await phase(r)).toBe('result');
    expect(r.host.s.result).toMatchObject({ winner: 'villagers', reason: 'caught', spy_id: spy.id });
    expect(score(r, spy)).toBe(0);
    for (const p of vill) expect(score(r, p)).toBe(2);
    expect(r.host.s.result.votes.length).toBe(n);
  });
}

test('โหวตถูก > สายลับทายถูก > ชาวบ้านยังชนะ สายลับได้ 1', async () => {
  const r = await room(4); const { spy, vill } = await toVote(r);
  for (const p of vill) await vote(p, spy); await vote(spy, vill[0]);
  await expire(r);
  await rpc(spy.uid, 'guess_place', { p_place: await placeId(r) }); await all(r); expect(r.host.s.room.cause).toBe('last_guess'); expect(r.host.s.result).toBeUndefined();
  expect((await rpc(spy.uid, 'guess_place', { p_place: 1 })).error).toBe('wrong_phase');
  await expire(r);
  expect(r.host.s.result).toMatchObject({ winner: 'villagers', reason: 'caught' }); expect(r.host.s.result.guess).toBe(r.host.s.result.place);
  expect(score(r, spy)).toBe(1); for (const p of vill) expect(score(r, p)).toBe(2);
});
test('โหวตถูก > สายลับไม่ทายใน 30 วิ > ชาวบ้านชนะ', async () => {
  const r = await room(3); const { spy, vill } = await toVote(r);
  for (const p of vill) await vote(p, spy); await vote(spy, vill[0]);
  await expire(r); expect(await phase(r)).toBe('last_guess'); await expire(r);
  expect(r.host.s.result).toMatchObject({ winner: 'villagers', reason: 'caught', guess: null }); expect(score(r, spy)).toBe(0);
});
for (const g of ['ถูก', 'ผิด', 'ไม่ทาย', 'ออกจากห้อง']) test(`โหวตผิดคน > สายลับชนะ ยังไม่เฉลยสถานที่ > ทาย: ${g}`, async () => {
  const r = await room(4); const { spy, vill } = await toVote(r); const place = vill[0].s.hand.place; const pid = await placeId(r);
  for (const p of [spy, vill[1], vill[2]]) await vote(p, vill[0]); await vote(vill[0], spy);
  await expire(r); expect(await phase(r)).toBe('last_guess');
  expect(spy.s.outcome).toEqual({ winner: 'spy', reason: 'wrong_person', accused_id: vill[0].id });
  expect(JSON.stringify(spy.s)).not.toContain(place); expect(spy.s.result).toBeUndefined(); expect(vill[0].s.result).toBeUndefined();
  if (g === 'ออกจากห้อง') { await rpc(spy.uid, 'leave_room'); await state(vill[0]); expect(vill[0].s.result).toMatchObject({ winner: 'spy', guess: null }); expect(vill[0].s.result.gains).toEqual({ [spy.id]: 2 }); return; }
  if (g !== 'ไม่ทาย') await rpc(spy.uid, 'guess_place', { p_place: g === 'ถูก' ? pid : pid % 16 + 1 });
  await expire(r);
  expect(r.host.s.result).toMatchObject({ winner: 'spy', reason: 'wrong_person', accused_id: vill[0].id, place });
  expect(score(r, spy)).toBe(g === 'ถูก' ? 3 : 2); expect(score(r, vill[0])).toBe(0);
});
test('สายลับออกตอนกำลังลุ้นผลโหวต > ข้ามช่วงทาย ไม่ต้องรอ 30 วิ', async () => {
  const r = await room(4); const { spy, vill } = await toVote(r);
  for (const p of vill) await vote(p, spy); await vote(spy, vill[0]); expect(await phase(r)).toBe('suspense');
  await rpc(spy.uid, 'leave_room'); await sql.unsafe(`update public.rooms set deadline = clock_timestamp() where id='${r.rid}'`); await state(vill[0]);
  expect(vill[0].s.result).toMatchObject({ winner: 'villagers', reason: 'caught' });
});
test('เสมอสองครั้ง > สายลับชนะ และรอบสองโหวตได้เฉพาะคนที่เสมอ', async () => {
  const r = await room(4); const { spy, vill: [a, b, c] } = await toVote(r);
  await vote(a, b); await vote(b, a); await vote(c, a); await vote(spy, b);
  await all(r); expect(await phase(r)).toBe('revote');
  expect([...r.host.s.vote.candidates].sort()).toEqual([a.id, b.id].sort());
  expect(JSON.stringify(r.host.s.vote)).not.toContain('count');
  expect((await vote(c, spy, 2)).error).toBe('bad_input');
  expect((await vote(c, a, 1)).error).toBe('wrong_phase');
  await vote(a, b, 2); await vote(b, a, 2); await vote(c, a, 2); await vote(spy, b, 2);
  await expire(r); expect(await phase(r)).toBe('last_guess'); await expire(r);
  expect(r.host.s.result).toMatchObject({ winner: 'spy', reason: 'tie_twice' });
});
test('เสมอครั้งแรก แล้วรอบสองจับได้ > โบนัสนับจากรอบตัดสิน', async () => {
  const r = await room(4); const { spy, vill: [a, b, c] } = await toVote(r);
  await vote(a, spy); await vote(b, spy); await vote(c, a); await vote(spy, a);
  expect(await phase(r)).toBe('revote');
  await vote(a, spy, 2); await vote(b, spy, 2); await vote(c, spy, 2); await vote(spy, a, 2);
  await expire(r); expect(await phase(r)).toBe('last_guess'); await expire(r);
  expect(score(r, a)).toBe(2); expect(score(r, c)).toBe(2);
});
test('ไม่มีใครโหวต > สายลับชนะ', async () => {
  const r = await room(3); await toVote(r); await expire(r); expect(await phase(r)).toBe('suspense'); await expire(r); expect(await phase(r)).toBe('last_guess'); await expire(r);
  expect(r.host.s.result).toMatchObject({ winner: 'spy', reason: 'no_votes' });
});
test('สายลับขอทายช่วงถามตอบ: ถูกชนะ / ผิดแพ้ / คนอื่นกดไม่ได้', async () => {
  for (const right of [true, false]) {
    const r = await room(3); const { spy, vill } = await toQuestion(r); const pid = await placeId(r);
    expect((await rpc(vill[0].uid, 'guess_place', { p_place: pid })).error).toBe('not_spy');
    expect(await phase(r)).toBe('question');
    await rpc(spy.uid, 'guess_place', { p_place: right ? pid : pid % 16 + 1 }); await all(r);
    expect(r.host.s.room.cause).toBe('guess'); expect(r.host.s.result).toBeUndefined();
    await expire(r);
    expect(r.host.s.result.winner).toBe(right ? 'spy' : 'villagers');
    expect(score(r, spy)).toBe(right ? 2 : 0); expect(score(r, vill[0])).toBe(right ? 0 : 1);
  }
});

test('ส่งตา: เฉพาะคนถือตา ห้ามถามย้อนทันที ถามตัวเองไม่ได้', async () => {
  const r = await room(3); await toQuestion(r);
  const a = r.ps.find(p => p.id === r.host.s.question.asker)!; const [b, c] = r.ps.filter(p => p !== a);
  expect((await rpc(b.uid, 'ask_player', { p_target: c.id })).error).toBe('not_your_turn');
  expect((await rpc(a.uid, 'ask_player', { p_target: a.id })).error).toBe('bad_input');
  expect((await rpc(a.uid, 'ask_player', { p_target: b.id })).ok).toBe(true);
  expect((await rpc(b.uid, 'ask_player', { p_target: a.id })).error).toBe('ask_back');
  expect((await rpc(b.uid, 'ask_player', { p_target: c.id })).ok).toBe(true);
  expect((await rpc(c.uid, 'ask_player', { p_target: a.id })).ok).toBe(true);
  // ถ้าอีกคนหลุด เหลือให้ถามแค่คนเดิม ต้องถามได้ ไม่ค้าง
  await rpc(a.uid, 'ask_player', { p_target: b.id }); await away(c, 15);
  expect((await rpc(b.uid, 'ask_player', { p_target: a.id })).ok).toBe(true);
});
test('เรียกโหวตต้องเกินครึ่ง', async () => {
  const r = await room(4); await toQuestion(r);
  await rpc(r.ps[0].uid, 'set_vote_call', { p_on: true }); await rpc(r.ps[1].uid, 'set_vote_call', { p_on: true });
  expect(await phase(r)).toBe('question');           // 2 จาก 4 ยังไม่เกินครึ่ง
  await rpc(r.ps[1].uid, 'set_vote_call', { p_on: false }); await rpc(r.ps[1].uid, 'set_vote_call', { p_on: true });
  await rpc(r.ps[2].uid, 'set_vote_call', { p_on: true });
  expect(await phase(r)).toBe('vote');
});
test('หยุด/เล่นต่อ: เวลาไม่เดิน และเฉพาะเจ้าของห้อง', async () => {
  const r = await room(3); await toQuestion(r);
  expect((await rpc(r.ps[1].uid, 'set_pause', { p_on: true })).error).toBe('not_host');
  const s = (await rpc(r.host.uid, 'set_pause', { p_on: true })).state;
  expect(s.room.deadline).toBeNull(); expect(s.room.paused_ms).toBeGreaterThan(478000);
  expect((await rpc(r.ps[1].uid, 'set_vote_call', { p_on: true })).error).toBe('paused');
  await Bun.sleep(300);
  const t = (await rpc(r.host.uid, 'set_pause', { p_on: false })).state;
  expect(Math.abs(t.room.deadline - t.server_now - s.room.paused_ms)).toBeLessThan(20);
});
test('ขอเปลี่ยนช่วงก่อนเวลาไม่มีผล / ขอซ้ำพร้อมกัน 24 คำขอเปลี่ยนแค่ช่วงเดียว', async () => {
  const r = await room(8); await toQuestion(r); const seq = r.host.s.room.seq;
  await rpc(r.host.uid, 'advance_phase', { p_seq: seq }); expect(await phase(r)).toBe('question');
  await sql.unsafe(`update public.rooms set deadline = clock_timestamp() where id='${r.rid}'`);
  await Promise.all([...r.ps, ...r.ps, ...r.ps].map(p => rpc(p.uid, 'advance_phase', { p_seq: seq })));
  const x = (await sql.unsafe(`select phase, phase_seq from public.rooms where id='${r.rid}'`))[0];
  expect(x).toMatchObject({ phase: 'vote', phase_seq: seq + 1 });
});
test('โหวตพร้อมกัน 10 คน จบถูกต้อง คะแนนไม่ซ้ำ', async () => {
  const r = await room(10); const { spy, vill } = await toVote(r);
  await Promise.all([...vill.map(p => vote(p, spy)), vote(spy, vill[0]), ...vill.map(p => vote(p, spy))]);
  await expire(r); expect(await phase(r)).toBe('last_guess');
  await sql.unsafe(`update public.rooms set deadline = clock_timestamp() where id='${r.rid}'`);
  await Promise.all([...r.ps, ...r.ps].map(p => rpc(p.uid, 'sync'))); await all(r);
  for (const p of vill) expect(score(r, p)).toBe(2);
});
test('โหวตตัวเองไม่ได้ / โหวตแล้วเปลี่ยนไม่ได้ / คนอื่นเห็นแค่ว่าใครโหวต', async () => {
  const r = await room(4); await toVote(r); const [a, b, c] = r.ps;
  expect((await vote(a, a)).error).toBe('vote_self');
  await vote(a, b); await vote(a, c); await all(r);
  expect(a.s.vote.mine).toBe(b.id);
  expect(b.s.vote).toEqual({ attempt: 1, candidates: null, voted: [a.id], mine: null });
});
test('รับบทครบ 30 วินาที เริ่มเองแม้มีคนไม่กด', async () => {
  const r = await room(3); await start(r); await rpc(r.host.uid, 'ack_role');
  expect(await phase(r)).toBe('card'); await expire(r); expect(await phase(r)).toBe('question');
});

test('ล็อบบี้: เริ่มไม่ได้ถ้าไม่ครบ 3 หรือไม่พร้อม, ตั้งค่าได้เฉพาะเจ้าของ, สถานที่อย่างน้อย 6', async () => {
  const r = await room(2);
  expect((await rpc(r.host.uid, 'start_game')).error).toBe('need_three');
  const c = crypto.randomUUID(); await rpc(c, 'join_room', { p_code: r.code.toLowerCase(), p_name: 'ค' });
  expect((await rpc(r.host.uid, 'start_game')).error).toBe('not_all_ready');
  expect((await rpc(c, 'start_game')).error).toBe('not_host');
  expect((await rpc(c, 'update_settings', { p_minutes: 3, p_place_ids: [1, 2, 3, 4, 5, 6] })).error).toBe('not_host');
  expect((await rpc(r.host.uid, 'update_settings', { p_minutes: 4, p_place_ids: [1, 2, 3, 4, 5, 6] })).error).toBe('bad_input');
  expect((await rpc(r.host.uid, 'update_settings', { p_minutes: 3, p_place_ids: [1, 2, 3, 4, 5, 5] })).error).toBe('few_places');
  expect((await rpc(r.host.uid, 'update_settings', { p_minutes: 3, p_place_ids: [1, 2, 3, 4, 5, 6] })).ok).toBe(true);
});
test('ชื่อซ้ำ (รวมตัวพิมพ์/ช่องว่าง/สระอำสองแบบ), ห้องเต็ม, เชิญออก', async () => {
  const r = await room(1);
  const u = () => crypto.randomUUID();
  await rpc(u(), 'join_room', { p_code: r.code, p_name: 'Nam น้ำ' });
  expect((await rpc(u(), 'join_room', { p_code: r.code, p_name: ' nam  นํ้า' })).error).toBe('name_taken');
  expect((await rpc(u(), 'join_room', { p_code: r.code, p_name: 'nam \u200bน้ํา' })).error).toBe('name_taken');
  expect((await rpc(u(), 'join_room', { p_code: r.code, p_name: '  \u200b ' })).error).toBe('bad_name');
  const k = u(); const ks = (await rpc(k, 'join_room', { p_code: r.code, p_name: 'ก่อกวน' })).state;
  expect((await rpc(k, 'kick_player', { p_player: r.host.id })).error).toBe('not_host');
  await rpc(r.host.uid, 'kick_player', { p_player: ks.me.id });
  expect((await rpc(k, 'sync')).error).toBe('kicked');
  expect((await rpc(k, 'join_room', { p_code: r.code, p_name: 'ก่อกวน2' })).error).toBe('kicked');
  for (let i = 0; i < 8; i++) expect((await rpc(u(), 'join_room', { p_code: r.code, p_name: 'x' + i })).ok).toBe(true);
  expect((await rpc(u(), 'join_room', { p_code: r.code, p_name: 'สิบเอ็ด' })).error).toBe('room_full');
});
test('ตัวละครสุ่มจาก 10 ตัว ไม่ซ้ำในห้อง และกลับเข้าห้องได้ตัวเดิม', async () => {
  const seen = new Set<number>();
  for (let i = 0; i < 12; i++) {
    const r = await room(10); await state(r.host); const a = r.host.s.players.map((p: any) => p.avatar);
    expect(new Set(a).size).toBe(10); a.forEach((x: number) => { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(9); seen.add(x); });
    if (i === 0) {
      const p = r.ps[3]; const mine = r.host.s.players.find((x: any) => x.id === p.id).avatar;
      await rpc(p.uid, 'leave_room'); const s = (await rpc(p.uid, 'join_room', { p_code: r.code, p_name: p.name })).state;
      expect(s.players.find((x: any) => x.id === s.me.id).avatar).toBe(mine);
    }
  }
  expect(seen.size).toBe(10);
});
test('รหัสผิดเกิน 8 ครั้งโดนพัก แม้ครั้งถัดไปรหัสถูก, จำกัดต่อ IP ด้วย', async () => {
  const r = await room(1); const u = crypto.randomUUID();
  for (let i = 0; i < 8; i++) expect((await rpc(u, 'join_room', { p_code: 'ZZZZ', p_name: 'a' }, '9.9.9.9')).error).toBe('room_not_found');
  expect((await rpc(u, 'join_room', { p_code: r.code, p_name: 'a' }, '9.9.9.8')).error).toBe('too_many_tries');
  for (let i = 0; i < 32; i++) await rpc(crypto.randomUUID(), 'join_room', { p_code: 'ZZZZ', p_name: 'a' }, '9.9.9.9');
  expect((await rpc(crypto.randomUUID(), 'join_room', { p_code: r.code, p_name: 'a' }, '9.9.9.9')).error).toBe('too_many_tries');
  expect((await rpc(crypto.randomUUID(), 'join_room', { p_code: r.code, p_name: 'a' }, '9.9.9.7')).ok).toBe(true);
});
test('ห้องร้างเกิน 2 ชั่วโมงถูกลบ และบอกว่าหมดอายุ', async () => {
  const r = await room(2);
  await sql.unsafe(`update public.rooms set last_active = now() - interval '121 minutes' where id='${r.rid}'`);
  expect((await rpc(crypto.randomUUID(), 'join_room', { p_code: r.code, p_name: 'a' })).error).toBe('room_expired');
  expect((await rpc(r.host.uid, 'sync')).error).toBe('no_room');
});

test('หลุดแล้วกลับ ได้บทเดิม', async () => {
  const r = await room(4); const { spy, vill } = await toQuestion(r); const h = vill[0].s.hand;
  await away(vill[0], 45); await state(spy);
  expect(spy.s.players.find((p: any) => p.id === vill[0].id).online).toBe(false);
  expect((await state(vill[0])).hand).toEqual(h); expect(await phase(r)).toBe('question');
  expect((await rpc(vill[0].uid, 'join_room', { p_code: r.code, p_name: 'ชื่อใหม่' })).state.hand).toEqual(h);
});
test('เจ้าของห้องหลุดเกิน 30 วิ โอนให้คนเข้าก่อน / 25 วิ ยังไม่โอน', async () => {
  const r = await room(4); await away(r.host, 25); await state(r.ps[2]);
  expect(r.ps[2].s.room.host_id).toBe(r.host.id);
  await away(r.host, 31); await state(r.ps[2]); expect(r.ps[2].s.room.host_id).toBe(r.ps[1].id);
  await state(r.host); expect(r.host.s.room.host_id).toBe(r.ps[1].id);
});
test('สายลับหลุดเกิน 60 วิ ยกเลิกรอบ ไม่คิดคะแนน / 55 วิ ยังเล่นต่อ', async () => {
  const r = await room(5); const { spy, vill } = await toQuestion(r);
  await away(spy, 55); await state(vill[0]); expect(await phase(r)).toBe('question');
  await away(spy, 61); await state(vill[0]);
  expect(vill[0].s.room).toMatchObject({ phase: 'lobby', notice: 'cancelled_spy' });
  expect(vill[0].s.players.every((p: any) => p.score === 0)).toBe(true); expect(vill[0].s.hand).toBeUndefined();
});
test('เหลือไม่ถึง 3 คน ยกเลิกรอบ / 4 คนออก 1 เล่นต่อได้', async () => {
  const r = await room(4); const { vill, spy } = await toQuestion(r);
  await rpc(vill[0].uid, 'leave_room'); await state(spy); expect(spy.s.room.phase).toBe('question');
  await rpc(vill[1].uid, 'leave_room'); await state(spy); expect(spy.s.room).toMatchObject({ phase: 'lobby', notice: 'cancelled_few' });
});
test('คนถือตาออกหรือหลุดนาน ตาไปที่คนอื่น', async () => {
  const r = await room(5); const { vill, spy } = await toQuestion(r);
  const others = () => r.ps.filter(p => p.id !== spy.s.question.asker);
  await sql.unsafe(`update public.rooms set turn_player='${vill[0].id}' where id='${r.rid}'`);
  await away(vill[0], 21); await state(spy); expect(spy.s.question.asker).not.toBe(vill[0].id);
  await sql.unsafe(`update public.rooms set turn_player='${vill[1].id}' where id='${r.rid}'`);
  await rpc(vill[1].uid, 'leave_room'); await state(spy); expect(spy.s.question.asker).not.toBe(vill[1].id); expect(others().length).toBe(4);
});
test('เข้ามาระหว่างรอบ: รอรอบถัดไป ไม่เห็นความลับ ทำอะไรในรอบไม่ได้', async () => {
  const r = await room(3); const { vill } = await toQuestion(r); const u = crypto.randomUUID();
  const s = (await rpc(u, 'join_room', { p_code: r.code, p_name: 'มาสาย' })).state;
  expect(s.me.playing).toBe(false); expect(s.hand).toBeUndefined();
  expect(JSON.stringify(s)).not.toContain(vill[0].s.hand.place);
  await expire(r);
  expect((await rpc(u, 'cast_vote', { p_target: vill[0].id, p_attempt: 1 })).error).toBe('bad_input');
  await expire(r); await expire(r); await state(r.host); const lg = (await rpc(u, 'sync')).state; expect(lg.room.phase).toBe('last_guess'); expect(JSON.stringify(lg)).not.toContain(vill[0].s.hand.place);
  await expire(r); expect(await phase(r)).toBe('result');
  expect((await rpc(r.host.uid, 'start_game')).ok).toBe(true);
  expect((await rpc(u, 'sync')).state.me.playing).toBe(true);
});
test('เล่นอีกรอบ คะแนนสะสม สถานที่ไม่ซ้ำรอบก่อน / กลับล็อบบี้', async () => {
  const r = await room(3); await rpc(r.host.uid, 'update_settings', { p_minutes: 3, p_place_ids: [1, 2, 3, 4, 5, 6] });
  let prev = 0;
  for (let i = 0; i < 5; i++) {
    if (i) { await rpc(r.host.uid, 'start_game'); await rpc(r.host.uid, 'start_game'); }
    else await start(r);
    const pid = await placeId(r); expect(pid).not.toBe(prev); expect(pid).toBeLessThanOrEqual(6); prev = pid;
    for (let k = 0; k < 5; k++) await expire(r); expect(await phase(r)).toBe('result');
  }
  expect(r.host.s.players.reduce((n: number, p: any) => n + p.score, 0)).toBe(10); expect(r.host.s.room.round_no).toBe(5);
  await rpc(r.host.uid, 'back_to_lobby'); await all(r); expect(r.host.s.room.phase).toBe('lobby');
  expect(r.host.s.players.every((p: any) => !p.ready)).toBe(true);
});
test('คนออกระหว่างโหวต: โหวตที่ให้เขาถูกคืน', async () => {
  const r = await room(5); const { spy, vill: [a, b, c, d] } = await toVote(r);
  await vote(a, b); await rpc(b.uid, 'leave_room'); await state(a);
  expect(a.s.vote.mine).toBeNull(); expect((await vote(a, spy)).ok).toBe(true);
  await vote(c, spy); await vote(d, spy); await vote(spy, a); expect(await phase(r)).toBe('suspense');
});

test('สิทธิ์: อ่าน/เขียนตารางตรง ๆ และเรียกฟังก์ชันภายในไม่ได้', async () => {
  const r = await room(3); const { spy, vill } = await toQuestion(r); const u = vill[0].uid;
  const denied = async (who: string | null, q: string) => { let e = ''; try { await asUser(who, q); } catch (x: any) { e = x.message; } expect(e).toMatch(/permission denied/); };
  for (const who of [u, null]) {
    for (const t of ['public.rooms', 'public.room_players', 'public.places', 'private.rounds', 'private.votes', 'private.place_roles', 'private.hits', 'private.expired_codes'])
      await denied(who, `select * from ${t}`);
    for (const t of ['public.rooms', 'public.room_players', 'public.room_pulse', 'public.round_hands', 'private.votes', 'private.rounds'])
      await denied(who, `delete from ${t}`);
    await denied(who, `select private.state_for('${spy.id}')`); await denied(who, `select private.tick('${r.rid}')`);
    await denied(who, `update public.round_hands set acked = true`);
  }
  await denied(null, `select public.create_room('x')`); await denied(null, `select * from public.round_hands`);
  const own = await asUser(u, 'select * from public.round_hands'); expect(own.length).toBe(1); expect((own[0] as any).user_id).toBe(u);
  expect((await asUser(u, 'select * from public.room_pulse')).length).toBe(1);
  expect((await asUser(crypto.randomUUID(), 'select * from public.room_pulse')).length).toBe(0);
  const rls = await sql.unsafe(`select count(*)::int n from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('public','private') and c.relkind='r' and not c.relrowsecurity`);
  expect(rls[0].n).toBe(0);
});
test('ทุกช่วงก่อนเฉลย: ข้อมูลที่ส่งให้แต่ละคนไม่มีความลับของคนอื่น (30 ห้อง)', async () => {
  for (let i = 0; i < 30; i++) {
    const r = await room(3 + i % 8); const { spy, vill } = await start(r); const place = vill[0].s.hand.place;
    const audit = async () => {
      await all(r); const ph = r.host.s.room.phase; if (ph === 'result') return;
      expect(JSON.stringify(spy.s)).not.toContain(place);
      for (const p of vill) {
        const x = structuredClone(p.s); expect(x.hand.spy).toBe(false); delete x.hand; const j = JSON.stringify(x);
        for (const v of vill) expect(j).not.toContain(v.s.hand.role);
        expect(j).not.toContain('"spy":'); if (ph !== 'last_guess') expect(j).not.toContain('spy_id');
        if (ph !== 'last_guess') expect(j).not.toMatch(/accused|winner|reason/); expect(j).not.toMatch(/target|"guess|"place"/);
      }
    };
    await audit(); await expire(r); await audit(); await expire(r); await audit();
    const at = i % 2 ? spy : vill[1];                  // สลับกันระหว่างจับถูกตัวกับจับผิดคน
    for (const p of vill) await vote(p, p === at ? spy : at); await audit(); await vote(spy, vill[1]); await audit(); await expire(r); await audit(); expect(await phase(r)).toBe('last_guess');
    await rpc(spy.uid, 'guess_place', { p_place: 1 }); await audit();
  }
}, 60000);
