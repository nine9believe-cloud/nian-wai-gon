// เล่นจริงหลายเบราว์เซอร์พร้อมกัน (context แยก session) และตรวจทุก response / websocket ของทุกเครื่อง
import { chromium, type Page, type BrowserContext } from 'playwright';
import { sql } from './db';
const URL_ = process.env.URL_ ?? 'http://localhost:4173';
const SHOTS = process.env.SHOTS ?? '/tmp/shots';
const only = process.env.ONLY;
await Bun.$`mkdir -p ${SHOTS}`;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
const PLACES: string[] = (await sql.unsafe('select name from public.places')).map((r: any) => r.name);
const ROLES: string[] = (await sql.unsafe('select distinct name from private.place_roles')).map((r: any) => r.name);

interface P { name: string; ctx: BrowserContext; page: Page; log: { phase: string; body: any; raw: string }[]; errors: string[]; hand: any; id: string }
let failed = 0;
const ok = (c: any, m: string) => { if (!c) { failed++; console.log('   ✗', m); } };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function listen(p: P, page: Page) {
  page.on('pageerror', (e) => p.errors.push(String(e)));
  page.on('response', async (r) => {
    if (!r.url().includes('/rest/')) return;
    try { const raw = await r.text(); const body = JSON.parse(raw); p.log.push({ phase: body.state?.room?.phase ?? '-', body, raw });
      if (body.state) { p.id = body.state.me.id; if (body.state.hand) p.hand = body.state.hand; } } catch {}
  });
  page.on('websocket', (ws) => ws.on('framereceived', (f) => p.log.push({ phase: 'ws', body: {}, raw: String(f.payload) })));
}
async function player(name: string): Promise<P> {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 740 }, deviceScaleFactor: 2, hasTouch: true, locale: 'th-TH' });
  await ctx.addInitScript(() => { (window as any).__v = []; navigator.vibrate = (x: any) => { (window as any).__v.push(x); return true; }; (navigator as any).share = undefined; });
  const page = await ctx.newPage();
  const p: P = { name, ctx, page, log: [], errors: [], hand: null, id: '' };
  listen(p, page); return p;
}
const btn = (p: P, t: string | RegExp) => p.page.getByRole('button', { name: t }).first();
const see = async (p: P, t: string | RegExp, ms = 9000) => { try { await p.page.getByText(t).first().waitFor({ timeout: ms }); return true; } catch { ok(false, `${p.name} ไม่เห็น "${t}"`); await p.page.screenshot({ path: `${SHOTS}/FAIL-${Date.now()}.png` }); return false; } };
const marks = (p: P) => p.page.evaluate(() => performance.getEntriesByType('mark').map((m) => m.name)) as Promise<string[]>;
const shot = (p: P, n: string) => p.page.screenshot({ path: `${SHOTS}/${n}.png` });
const NAMES = ['มะลิ', 'ต้นกล้า', 'พี่แป้งร่ำ', 'โอ๊ต', 'น้ำผึ้ง', 'บอส', 'ฝ้าย', 'ลุงหนวดใจดีที่สุด', 'ป๊อปปี้', 'เจ๊หมวย'];

async function open(n: number) {
  await sql.unsafe('delete from private.hits');
  const ps: P[] = []; for (let i = 0; i < n; i++) ps.push(await player(NAMES[i]));
  const h = ps[0]; await h.page.goto(URL_); await h.page.getByLabel('ชื่อเล่นของคุณ').fill(h.name); await btn(h, 'สร้างห้อง').click();
  await h.page.locator('.code').waitFor(); const code = (await h.page.locator('.code').textContent())!;
  await Promise.all(ps.slice(1).map(async (p) => { await p.page.goto(`${URL_}/?room=${code}`); await p.page.getByLabel('ชื่อเล่นของคุณ').fill(p.name); await btn(p, `เข้าห้อง ${code}`).click(); await p.page.locator('.code').waitFor(); }));
  await see(h, `ในห้อง ${n} จาก 10 คน`);
  return { ps, code, h };
}
type R = Awaited<ReturnType<typeof open>>;
const alive = (r: R) => r.ps.filter((p) => !p.page.isClosed());
async function start(r: R) {
  for (const p of r.ps.slice(1)) await btn(p, 'พร้อม').click();
  await see(r.h, 'พร้อมกันหมดแล้ว'); await btn(r.h, 'เริ่มเกม').click();
  for (const p of r.ps) await p.page.locator('.secret').waitFor();
  return roles(r);
}
const roles = (r: R) => { const spy = r.ps.find((p) => p.hand?.spy)!; return { spy, vill: r.ps.filter((p) => p !== spy) }; };
async function look(p: P, sel: string, during?: () => Promise<void>) {
  if (sel !== '.secret') await p.page.locator(sel).click();
  await p.page.locator('.slip').waitFor(); const t = await p.page.locator('.slip').innerText(); await sleep(250); await during?.();
  if (sel !== '.secret') { await btn(p, 'ปิดการ์ด').click(); await p.page.locator('.slip').waitFor({ state: 'detached' }); } return t;
}
async function memorize(r: R) { for (const p of r.ps) { await look(p, '.secret'); await btn(p, 'จำได้แล้ว').click(); } for (const p of r.ps) await p.page.locator('.timer').waitFor(); }
const jump = (r: R, secsLeft: number) => sql.unsafe(`update public.rooms set deadline = clock_timestamp() + interval '${secsLeft} seconds' where code='${r.code}'`).then(() => sql.unsafe(`update public.room_pulse set version=version+1 where room_id=(select id from public.rooms where code='${r.code}')`));
async function callVote(r: R) { const need = Math.floor(r.ps.length / 2) + 1; for (const p of r.ps.slice(0, need)) await p.page.locator('.actions button').nth(1).click(); for (const p of r.ps) await p.page.locator('.ballot').waitFor(); }
async function vote(p: P, t: P) { await p.page.locator('.candidate', { hasText: t.name }).click(); await btn(p, `โหวต ${t.name}`).click(); }

/** ตรวจทุกอย่างที่แต่ละเครื่องได้รับก่อนเฉลย */
function audit(r: R, spy: P, place: string) {
  let n = 0;
  for (const p of r.ps) for (const e of p.log) {
    if (e.phase === 'result' || e.phase === 'lobby') continue; n++;
    const s = structuredClone(e.body.state ?? {}); const own = s.hand; delete s.hand; const j = e.phase === 'ws' || e.phase === '-' ? '' : JSON.stringify(s);
    if (e.phase === 'ws') { ok(/^\{"room_id":"[^"]+","version":\d+\}$/.test(e.raw), 'websocket ส่งเกินเลขเวอร์ชัน: ' + e.raw); continue; }
    ok(!ROLES.some((x) => j.includes(`"${x}"`)), `${p.name} ได้บทคนอื่นใน ${e.phase}`);
    ok(!PLACES.some((x) => j.includes(`"${x}"`)), `${p.name} ได้ชื่อสถานที่นอกบทตัวเองใน ${e.phase}`);
    if (e.phase !== 'last_guess') ok(!j.includes('spy'), `${p.name} ได้ตัวสายลับใน ${e.phase}`);
    if (p === spy) ok(!own || (own.place === null && own.role === null && own.spy), 'สายลับได้สถานที่');
    else ok(!own || own.spy === false, 'บทเพี้ยน');
    const votes = s.vote ? Object.keys(s.vote).sort().join() : 'attempt,candidates,mine,voted';
    ok(votes === 'attempt,candidates,mine,voted', 'ข้อมูลโหวตเกิน: ' + votes);
    ok(!s.result && (e.phase === 'last_guess' || !/accused|winner|reason/.test(j)), `ผลหลุดใน ${e.phase}`);
  }
  for (const p of r.ps) ok(!p.errors.length, `${p.name} JS error: ${p.errors[0]}`);
  return n;
}
const close = async (r: R) => { for (const p of r.ps) await p.ctx.close(); };
const place = (v: P[]) => v[0].hand.place as string;

const cases: Record<string, () => Promise<void>> = {
  async 'หน้าแรก: ข้อความผิดพลาด'() {
    const p = await player('ทดสอบ'); await p.page.goto(URL_); await p.page.getByLabel('ชื่อเล่นของคุณ').waitFor(); await shot(p, '01-home');
    await btn(p, 'สร้างห้อง').click(); await see(p, 'ใส่ชื่อเล่น'); await btn(p, 'เข้าห้องเพื่อน').click();
    await p.page.getByLabel('ชื่อเล่นของคุณ').fill('ทดสอบ'); await p.page.getByLabel('รหัสห้อง').fill('zz99'); await btn(p, /เข้าห้อง ZZ99/).click();
    await see(p, 'ไม่เจอห้องนี้'); await shot(p, '02-home-error');
    const r = await open(3); await p.page.getByLabel('รหัสห้อง').fill(r.code); await p.page.getByLabel('ชื่อเล่นของคุณ').fill('มะลิ'); await btn(p, /เข้าห้อง /).click(); await see(p, 'มีคนใช้ชื่อนี้');
    await sql.unsafe(`update public.rooms set last_active=now()-interval '3 hours' where code='${r.code}'`); await btn(p, /เข้าห้อง /).click(); await see(p, 'หมดอายุ');
    await see(r.ps[1], 'ห้องนี้หมดอายุ'); await close(r);
    const f = await open(10); await shot(f.h, '04-lobby-8'); await p.page.getByLabel('รหัสห้อง').fill(f.code); await btn(p, /เข้าห้อง /).click(); await see(p, 'ห้องเต็ม');
    await f.ps[0].page.getByRole('button', { name: /เชิญ ฝ้าย/ }).click(); await shot(f.h, '05-kick'); await f.h.page.getByRole('button', { name: 'เชิญออก', exact: true }).last().click(); await see(f.ps[6], 'เจ้าของห้องเชิญคุณออก');
    await close(f); await p.ctx.close();
  },
  async 'โหวตถูก > สายลับทายผิด (10 คน เล่นเต็มลำดับ)'() {
    const r = await open(10);
    await btn(r.h, /สถานที่ 16 แห่ง/).click(); await btn(r.h, 'ล้างที่เลือก').click(); await see(r.h, /เลือกเพิ่มอีก 6/); await shot(r.h, '06-places'); await btn(r.h, 'เลือกทั้งหมด').click(); await btn(r.h, 'ใช้สถานที่ชุดนี้').click();
    await r.h.page.getByRole('radio', { name: '5', exact: true }).click(); await see(r.ps[1], /ถามตอบ 5 นาที/); await shot(r.ps[1], '07-lobby-guest');
    const { spy, vill } = await start(r); const pl = place(vill); 
    const a = await look(vill[0], '.secret', () => shot(vill[0], '09-card-villager')); ok(a.includes(pl), 'การ์ดไม่มีสถานที่');
    const b = await look(spy, '.secret', () => shot(spy, '10-card-spy')); ok(b.includes('สายลับ'), 'การ์ดสายลับผิด');
    ok(a.split('\n').filter(Boolean).length === b.split('\n').filter(Boolean).length, 'การ์ดสองแบบจำนวนบรรทัดไม่เท่ากัน');
    await btn(vill[0], 'จำได้แล้ว').click(); await see(vill[0], 'รอเพื่อนอีก 9 คน'); await see(vill[0], 'ปิดการ์ดไว้แล้ว'); await shot(vill[0], '11-card-wait'); await vill[0].page.locator('.secret').click(); await vill[0].page.locator('.slip').waitFor(); await vill[0].page.locator('.secret').click(); await vill[0].page.locator('.shutter').waitFor();
    for (const p of r.ps) if (p !== vill[0]) { if (p !== spy) await look(p, '.secret'); await btn(p, 'จำได้แล้ว').click(); }
    for (const p of r.ps) await p.page.locator('.timer').waitFor(); await sleep(300);
    const t = await Promise.all(r.ps.map((p) => p.page.locator('.timer-text strong').innerText())); ok(new Set(t).size <= 2, 'นาฬิกาไม่ตรงกัน ' + t);
    // ส่งตา + ห้ามถามย้อน
    const st = () => r.h.log.filter((x) => x.body.state?.question).at(-1)!.body.state.question;
    const A = r.ps.find((p) => p.id === st().asker)!; const B = r.ps.find((p) => p !== A)!; await shot(A, '12-my-turn'); await shot(B, '13-not-my-turn');
    await A.page.locator('button.person', { hasText: B.name }).click(); await see(B, 'ตาคุณถาม'); ok(await B.page.locator('button.person', { hasText: A.name }).isDisabled(), 'ถามย้อนได้'); await shot(B, '14-blocked');
    // รายชื่อสถานที่และปุ่มทาย มีเฉพาะเครื่องสายลับ
    for (const p of vill) ok(await p.page.locator('.place').count() === 0 && await p.page.locator('.actions button').count() === 2 && !(await p.page.locator('body').innerText()).includes('สถานที่'), p.name + ' ไม่ใช่สายลับแต่เห็นสถานที่');
    ok(await spy.page.locator('.place').count() === 16 && await spy.page.locator('.actions button').count() === 3, 'สายลับไม่เห็นรายชื่อสถานที่หรือปุ่มทาย');
    await shot(spy, '15a-spy'); await spy.page.locator('.place', { hasText: 'ตลาดน้ำ' }).click(); ok(await spy.page.locator('.place.is-crossed').count() === 1, 'ขีดฆ่าไม่ได้');
    await spy.page.locator('.screen-body').evaluate((e) => e.scrollTo(0, 9999)); await shot(spy, '15-places-crossed');
    // การดูบทต้องเงียบ ไม่ว่าเป็นใคร
    const quietBefore = (await marks(spy)).length; await look(spy, '.actions .btn-primary', () => shot(spy, '16-peek')); ok((await marks(spy)).length === quietBefore, 'ดูบทแล้วมีเสียง');
    const v = vill[1]; await spy.page.locator('.actions button').nth(2).click(); await spy.page.locator('dialog .check', { hasText: 'งานวัด' }).click(); await shot(spy, '17-guess-sheet'); ok((await marks(spy)).length === quietBefore, 'เปิดหน้าทายแล้วมีเสียง'); await spy.page.locator('dialog[open]').getByRole('button', { name: 'ปิด', exact: true }).click();
    await btn(r.h, 'หยุดเวลา').click(); await see(v, 'หยุดอยู่'); await shot(r.h, '19-paused'); await btn(r.h, 'เล่นต่อ').click(); await see(v, 'เหลือเวลาเนียน');
    await vill[2].page.locator('.actions button').nth(1).click(); await see(vill[3], /อยากโหวตแล้ว ขาดอีก 5/); await shot(vill[3], '20-vote-called');
    await jump(r, 20); await see(v, 'ใกล้หมดเวลาแล้ว'); await sleep(1500); await shot(vill[3], '21-last30'); await jump(r, 1);
    for (const p of r.ps) await see(p, 'หมดเวลาเนียนแล้ว!'); ok((await v.page.evaluate(() => (window as any).__v)).some((x: any) => Array.isArray(x)), 'ไม่สั่น');
    await shot(vill[0], '22-vote'); for (const p of vill.slice(0, 8)) await vote(p, spy); await shot(vill[0], '23-voted'); await vote(vill[8], spy); await vote(spy, vill[0]);
    await vill[0].page.locator('.count').waitFor(); await shot(vill[0], '24-suspense');
    await see(vill[0], `รอ ${spy.name} ทายสถานที่`); await see(vill[0], 'ชาวบ้านชนะ'); await see(vill[0], 'ยังไม่เฉลย'); ok(!(await vill[0].page.locator('body').innerText()).includes(pl), 'หน้ารอทายเฉลยสถานที่'); await see(spy, 'โดนจับได้แล้ว'); await sleep(1500); await shot(vill[0], '25-unmask');
    const wrong = PLACES.find((x) => x !== pl)!; await spy.page.getByRole('radio', { name: wrong, exact: true }).click(); await shot(spy, '26-last-guess'); await btn(spy, `ทาย “${wrong}”`).click();
    for (const p of r.ps) await see(p, 'ใครเป็นใคร'); await see(r.h, `สายลับทาย “${wrong}” ผิด`); await sleep(1200); await shot(r.h, '27-result-top'); await r.h.page.locator('.screen-body').evaluate((e) => e.scrollTo(0, 99999)); await shot(r.h, '28-result-bottom');
    console.log('   ตรวจ', audit(r, spy, pl), 'response');
    for (const p of r.ps) { const m = await marks(p); for (const n of ['deal', 'pop', 'start', 'pass', 'pause', 'resume', 'call', 'bell', 'stamp', 'drumroll', 'reveal', 'villagers']) if (!(p === B && n === 'pass')) ok(m.includes('sfx:' + n), `${p.name} ไม่มีเสียง ${n}`); }
    const hm = await marks(r.h); for (const n of ['fair', 'sneak', 'hurry', 'tense']) ok(hm.includes('tune:' + n), 'เพลงไม่เปลี่ยนเป็น ' + n); ok(hm.filter((x) => x === 'sfx:join').length >= 5, 'ไม่มีเสียงเพื่อนเข้าห้อง');
    ok(JSON.stringify((await marks(vill[8])).filter((x) => !/tap|myturn|pass|ready|tick/.test(x)).slice(-6)) === JSON.stringify((await marks(spy)).filter((x) => !/tap|myturn|pass|ready|tick/.test(x)).slice(-6)), 'เสียงของสายลับไม่เหมือนชาวบ้าน');
    await vill[0].page.getByRole('button', { name: /ตั้งค่าเสียง/ }).click(); const sw = vill[0].page.getByRole('switch', { name: /ดนตรี/ }); ok(!(await sw.isChecked()) || vill[0] === r.h, 'เพลงเปิดที่เครื่องคนอื่นเอง'); await sleep(300); await shot(vill[0], '29-sound'); await vill[0].page.getByRole('button', { name: 'ปิด', exact: true }).click();
    for (const p of r.ps) p.log = []; await btn(r.h, 'เล่นอีกรอบ').click(); for (const p of r.ps) await p.page.locator('.secret').waitFor(); ok(roles(r).spy.hand.spy, 'รอบสองไม่มีสายลับ'); await close(r);
  },
  async 'โหวตถูก > สายลับทายถูก (3 คน)'() {
    const r = await open(3); const { spy, vill } = await start(r); const pl = place(vill); await memorize(r); await callVote(r);
    for (const p of vill) await vote(p, spy); await vote(spy, vill[0]); await see(spy, 'โดนจับได้แล้ว');
    await spy.page.getByRole('radio', { name: pl, exact: true }).click(); await btn(spy, `ทาย “${pl}”`).click(); for (const p of r.ps) await see(p, 'ใครเป็นใคร'); await see(r.h, 'ชาวบ้านชนะ'); await see(r.h, /สายลับทายสถานที่ถูก/); await sleep(1200); await shot(r.h, '29b-right');
    audit(r, spy, pl); await btn(r.h, 'กลับล็อบบี้').click(); await see(vill[0], 'รหัสห้อง'); await see(vill[0], /2 คะแนน/); await see(vill[0], /1 คะแนน/); await close(r);
  },
  async 'โหวตผิดคน (3 คน)'() {
    const r = await open(3); const { spy, vill } = await start(r); const pl = place(vill); await memorize(r); await callVote(r);
    await vote(vill[0], vill[1]); await vote(spy, vill[1]); await vote(vill[1], spy); for (const p of vill) await see(p, 'สายลับชนะ'); await see(vill[0], /ต่างหากที่เนียนอยู่/); await see(spy, 'รอดแล้ว คุณชนะ!'); ok(!(await vill[0].page.locator('body').innerText()).includes(pl), 'หน้ารอทายเฉลยสถานที่'); await sleep(1500); await shot(vill[0], '31b-spywin-wait'); await shot(spy, '31c-spy-bonus');
    await spy.page.getByRole('radio', { name: pl, exact: true }).click(); await btn(spy, `ทาย “${pl}”`).click(); for (const p of r.ps) await see(p, 'ใครเป็นใคร'); await see(r.h, 'สายลับชนะ'); await see(r.h, '+3'); await sleep(1200); await shot(r.h, '31d-spy-plus3'); audit(r, spy, pl); await close(r);
  },
  async 'เสมอสองครั้ง (4 คน)'() {
    const r = await open(4); const { spy, vill: [a, b, c] } = await start(r); const pl = a.hand.place; await memorize(r); await callVote(r);
    await vote(a, b); await vote(b, a); await vote(c, a); await vote(spy, b); for (const p of r.ps) await see(p, 'คะแนนเสมอ โหวตใหม่'); ok(await c.page.locator('.candidate').count() === 2, 'รอบสองต้องเหลือ 2 คน'); await shot(c, '30-revote');
    await vote(a, b); await vote(b, a); await vote(c, a); await vote(spy, b); await see(a, /เสมอสองครั้ง/); await see(spy, 'รอดแล้ว คุณชนะ!'); await jump(r, 1); await see(r.h, 'สายลับไม่ได้ทายสถานที่'); await r.h.page.locator('.screen-body').evaluate((e) => e.scrollTo(0, 600)); await shot(r.h, '31-result-votes'); audit(r, spy, pl); await close(r);
  },
  async 'สายลับทายกลางเกม ถูก / ผิด'() {
    for (const right of [true, false]) {
      const r = await open(3); const { spy, vill } = await start(r); const pl = place(vill); await memorize(r); const g = right ? pl : PLACES.find((x) => x !== pl)!;
      await spy.page.locator('.actions button').nth(2).click(); await spy.page.getByRole('radio', { name: g, exact: true }).click(); await btn(spy, `ทาย “${g}”`).click(); await shot(spy, '32-guess-confirm'); await btn(spy, 'ยืนยันคำทาย').click();
      await see(vill[0], 'สายลับขอทายสถานที่!'); for (const p of r.ps) await see(p, right ? 'สายลับชนะ' : 'ชาวบ้านชนะ'); audit(r, spy, pl); await close(r);
    }
  },
  async 'รีเฟรชกลางรอบ + เน็ตหลุด'() {
    const r = await open(3); const { spy, vill } = await start(r); const pl = place(vill); await memorize(r); const v = vill[0]; const before = { ...v.hand };
    await spy.page.locator('.place', { hasText: 'งานวัด' }).click(); await spy.page.reload(); await spy.page.locator('.timer').waitFor(); ok(await spy.page.locator('.place.is-crossed').count() === 1, 'ขีดฆ่าหาย'); await v.page.reload(); await v.page.locator('.timer').waitFor(); const t = await look(v, '.actions .btn-primary'); ok(t.includes(before.place) && t.includes(before.role), 'รีเฟรชแล้วบทไม่ตรง');
    await v.page.goto(URL_); await v.page.locator('.timer').waitFor();
    await v.ctx.setOffline(true); await see(v, 'กำลังเชื่อมต่อใหม่'); await shot(v, '33-offline'); await sleep(12500); await see(spy, /กำลังเชื่อมต่อใหม่|หลุดอยู่/); await shot(spy, '34-friend-offline');
    await v.ctx.setOffline(false); await v.page.locator('.offline').waitFor({ state: 'detached', timeout: 9000 }); await spy.page.getByText(/กำลังเชื่อมต่อใหม่|หลุดอยู่/).waitFor({ state: 'detached', timeout: 9000 }); audit(r, spy, pl); await close(r);
  },
  async 'เจ้าของห้องหลุดเกิน 30 วิ (เวลาจริง) + เข้ามาระหว่างรอบ'() {
    const r = await open(4); const { spy, vill } = await start(r); const pl = place(vill); await memorize(r);
    const late = await player('มาสาย'); await late.page.goto(`${URL_}/?room=${r.code}`); await late.page.getByLabel('ชื่อเล่นของคุณ').fill('มาสาย'); await btn(late, /เข้าห้อง/).click(); await see(late, 'รอรอบหน้านะ'); await shot(late, '35-waiting');
    ok(!late.log.some((e) => e.phase !== '-' && (e.raw.includes(pl) || e.raw.includes('"hand"'))), 'คนมาสายเห็นความลับ');
    if (spy === r.h) { console.log('   (เจ้าของห้องเป็นสายลับ)'); }
    const t0 = Date.now(); await r.h.ctx.setOffline(true); const order = await sql.unsafe(`select p.name from public.room_players p join public.rooms x on x.id = p.room_id where x.code = '${r.code}' and p.id <> '${r.h.id}' order by p.joined_at limit 1`); const next = r.ps.find((p) => p.name === (order[0] as any).name)!;
    await next.page.getByRole('button', { name: 'หยุดเวลา' }).waitFor({ timeout: 45000 }); const d = (Date.now() - t0) / 1000; ok(d > 25 && d < 40, 'โอนสิทธิ์ที่ ' + d + ' วิ'); console.log('   โอนสิทธิ์หลัง', d.toFixed(0), 'วิ');
    await r.h.ctx.setOffline(false); await sleep(3000); ok(await r.h.page.getByRole('button', { name: 'หยุดเวลา' }).count() === 0, 'เจ้าของเก่ายังมีสิทธิ์'); await late.ctx.close(); await close(r);
  },
  async 'สายลับหลุดเกิน 60 วิ (เวลาจริง)'() {
    const r = await open(4); const { spy, vill } = await start(r); await memorize(r); const t0 = Date.now(); await spy.ctx.setOffline(true);
    await vill[0].page.getByText('สายลับหลุดออกไป').waitFor({ timeout: 80000 }); const d = (Date.now() - t0) / 1000; ok(d > 52 && d < 72, 'ยกเลิกที่ ' + d); console.log('   ยกเลิกรอบหลัง', d.toFixed(0), 'วิ'); await shot(vill[0], '36-cancelled');
    ok(await vill[0].page.getByText(/คะแนน/).count() <= 1, 'มีคะแนนโผล่'); await spy.ctx.setOffline(false); await see(spy, 'รหัสห้อง'); await close(r);
  },
};
for (const [name, fn] of Object.entries(cases)) {
  if (only && !name.includes(only)) continue;
  const f0 = failed; const t = Date.now();
  try { await fn(); } catch (e: any) { failed++; console.log('   ✗', String(e.message).slice(0, 500)); }
  console.log(failed === f0 ? 'ผ่าน ' : 'ไม่ผ่าน', name, `(${((Date.now() - t) / 1000).toFixed(0)} วิ)`);
}
await browser.close(); await sql.end(); console.log(failed ? `มี ${failed} จุดไม่ผ่าน` : 'ผ่านทั้งหมด'); process.exit(failed ? 1 : 0);
