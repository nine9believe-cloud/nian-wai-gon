// เรียก RPC บน Postgres จริงในฐานะผู้เล่นแต่ละคน แบบเดียวกับที่ PostgREST ทำ (set role + jwt claims)
import { SQL } from 'bun';
export const sql = new SQL({
  host: process.env.PGTCP ?? 'localhost', port: Number(process.env.PGPORT ?? 5499),
  username: 'postgres', password: '', database: 'nian', max: 30, onnotice: () => {},
} as any);
const q = (v: any): string =>
  v === null || v === undefined ? 'null'
  : Array.isArray(v) ? `array[${v.map(q).join(',')}]::int[]`
  : typeof v === 'number' || typeof v === 'boolean' ? String(v)
  : `'${String(v).replace(/'/g, "''")}'`;
export async function asUser<T = any>(uid: string | null, query: string, ip = '10.0.0.1'): Promise<T[]> {
  return await sql.begin(async (tx: any) => {
    await tx.unsafe(`set local role ${uid ? 'authenticated' : 'anon'}`);
    await tx.unsafe(`select set_config('request.jwt.claims', ${q(JSON.stringify(uid ? { sub: uid } : {}))}, true),
      set_config('request.headers', ${q(JSON.stringify({ 'cf-connecting-ip': ip }))}, true)`);
    return await tx.unsafe(query);
  }) as T[];
}
export async function rpc(uid: string | null, fn: string, args: Record<string, any> = {}, ip?: string) {
  if (!/^[a-z_]+$/.test(fn)) throw new Error('bad fn');
  const a = Object.entries(args).map(([k, v]) => `${k.replace(/\W/g, '')} => ${q(v)}`).join(', ');
  const rows = await asUser(uid, `select public.${fn}(${a}) as r`, ip);
  const r = (rows[0] as any).r;
  return typeof r === 'string' ? JSON.parse(r) : r;
}
