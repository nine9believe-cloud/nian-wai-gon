// จำลอง API ของ Supabase (Auth, PostgREST rpc, Realtime) ครอบ Postgres จริงที่รัน migration จริง + เสิร์ฟหน้าเว็บ
import { asUser, rpc, sql } from './db';
const DIST = process.env.DIST ?? '/tmp/nian-dist';
const PORT = Number(process.env.PORT ?? 4173);
const subs = new Set<any>();
const uidOf = (t: string) => (/^[0-9a-f-]{36}$/.test(t) ? t : null);
async function push() {
  for (const ws of subs) {
    const rows = await asUser(ws.data.uid, `select version from public.room_pulse where room_id='${ws.data.room}'`).catch(() => []);
    const v = Number((rows[0] as any)?.version ?? 0);
    if (v > ws.data.last) { ws.data.last = v; ws.send(JSON.stringify({ room_id: ws.data.room, version: v })); }
  }
}
Bun.serve({
  port: PORT,
  async fetch(req, srv) {
    const u = new URL(req.url);
    if (u.pathname === '/realtime') {
      const room = u.searchParams.get('room')!; const uid = uidOf(u.searchParams.get('token')!);
      if (/^[0-9a-f-]{36}$/.test(room) && uid && srv.upgrade(req, { data: { room, uid, last: 0 } } as any)) return;
      return new Response('bad', { status: 400 });
    }
    if (u.pathname === '/auth/v1/signup') return Response.json({ access_token: crypto.randomUUID() });
    const m = u.pathname.match(/^\/rest\/v1\/rpc\/([a-z_]+)$/);
    if (m) {
      try {
        const out = await rpc(uidOf((req.headers.get('authorization') ?? '').slice(7)), m[1], await req.json());
        push(); return Response.json(out);
      } catch (e: any) { console.error(m[1], e.message); return Response.json({ message: e.message }, { status: 400 }); }
    }
    const f = Bun.file(DIST + (u.pathname === '/' ? '/index.html' : u.pathname));
    return (await f.exists()) ? new Response(f) : new Response(Bun.file(DIST + '/index.html'));
  },
  websocket: { open: (ws) => { subs.add(ws); }, close: (ws) => { subs.delete(ws); }, message() {} },
});
console.log('http://localhost:' + PORT);
