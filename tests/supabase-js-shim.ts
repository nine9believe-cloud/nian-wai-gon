// ตัวแทน @supabase/supabase-js เฉพาะส่วนที่เกมใช้ สำหรับทดสอบกับ tests/server.ts
export function createClient(url: string) {
  let session: any = null;
  try { session = JSON.parse(localStorage.getItem('shim-session') ?? 'null'); } catch {}
  const headers = () => ({ 'content-type': 'application/json', authorization: 'Bearer ' + (session?.access_token ?? '') });
  return {
    auth: {
      getSession: async () => ({ data: { session } }),
      signInAnonymously: async () => {
        const r = await fetch(url + '/auth/v1/signup', { method: 'POST' });
        session = await r.json(); localStorage.setItem('shim-session', JSON.stringify(session));
        return { data: { session }, error: null };
      },
    },
    rpc: async (fn: string, args: any = {}) => {
      try {
        const r = await fetch(`${url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: headers(), body: JSON.stringify(args) });
        const j = await r.json();
        return r.ok ? { data: j, error: null } : { data: null, error: j };
      } catch (e) { return { data: null, error: e }; }
    },
    channel: () => {
      let cb: any; let ws: WebSocket | null = null; let dead = false; let room = '';
      const ch: any = {
        on: (_: string, f: any, c: any) => { cb = c; room = f.filter.split('eq.')[1]; return ch; },
        subscribe: (st: any) => {
          const go = () => {
            if (dead) return;
            ws = new WebSocket(`${url.replace('http', 'ws')}/realtime?room=${room}&token=${session.access_token}`);
            ws.onopen = () => st('SUBSCRIBED'); ws.onmessage = (e) => cb({ new: JSON.parse(e.data) }); ws.onclose = () => setTimeout(go, 800);
          };
          go(); return ch;
        },
        close: () => { dead = true; ws?.close(); },
      };
      return ch;
    },
    removeChannel: (c: any) => c.close(),
  };
}
