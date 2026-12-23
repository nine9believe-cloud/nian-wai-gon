import { sfx } from './audio';
import { addClockSample, serverNow } from './clock';
import { errorText } from './messages';
import { supabase } from './supabase';
import type { GameState, Place, Reply } from './types';

export interface Snapshot {
  view: 'boot' | 'setup' | 'home' | 'room';
  online: boolean;                 // false = กำลังเชื่อมต่อใหม่
  state: GameState | null;
  places: Place[];
  homeError: string | null;
  toast: { id: number; text: string } | null;
}

const HEARTBEAT_MS = 4000;         // เซิร์ฟเวอร์ถือว่าหลุดเมื่อเงียบเกิน 12 วินาที
const RETRY_MS = 1500;
const TIMEOUT_MS = 8000;

let snap: Snapshot = {
  view: 'boot', online: true, state: null, places: [], homeError: null, toast: null,
};
const listeners = new Set<() => void>();
const set = (patch: Partial<Snapshot>) => {
  snap = { ...snap, ...patch };
  listeners.forEach((l) => l());
};
export const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const getSnapshot = () => snap;

let toastId = 0;
export function toast(text: string) {
  const id = ++toastId;
  set({ toast: { id, text } });
  setTimeout(() => { if (snap.toast?.id === id) set({ toast: null }); }, 3500);
}

export const roomInUrl = () => (new URLSearchParams(location.search).get('room') ?? '').toUpperCase().slice(0, 4);
const setUrl = (code: string | null) =>
  history.replaceState(null, '', code ? `${location.pathname}?room=${code}` : location.pathname);
export const shareLink = (code: string) => `${location.origin}${location.pathname}?room=${code}`;

// ------------------------------------------------------------ คุยกับเซิร์ฟเวอร์
async function rpc(fn: string, args: Record<string, unknown> = {}): Promise<Reply> {
  const sentAt = Date.now();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const { data, error } = await Promise.race([
      supabase!.rpc(fn, args),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), TIMEOUT_MS); }),
    ]);
    if (error) throw error;
    const reply = data as Reply;
    const now = reply?.state?.server_now ?? reply?.server_now;
    if (now) addClockSample(sentAt, Date.now(), now);
    setOnline(true);
    return reply;
  } catch (e) {
    console.warn(`[เนียนไว้ก่อน] ${fn}`, e);
    setOnline(false);
    return { ok: false, error: 'network' };
  } finally {
    clearTimeout(timer);
  }
}

let beat: ReturnType<typeof setTimeout> | undefined;
function setOnline(online: boolean) {
  if (online !== snap.online) set({ online });
}
function scheduleBeat() {
  clearTimeout(beat);
  if (snap.view === 'room' || !snap.online) {
    beat = setTimeout(pull, snap.online ? HEARTBEAT_MS : RETRY_MS);
  }
}

/** ใส่สถานะใหม่ ทิ้งคำตอบที่มาถึงช้ากว่าของที่มีอยู่แล้ว */
function apply(reply: Reply) {
  if (reply.state) {
    const old = snap.state;
    if (old && old.room.id === reply.state.room.id && reply.state.version < old.version) return;
    set({ view: 'room', state: reply.state, homeError: null });
    setUrl(reply.state.room.code);
    watchRoom(reply.state.room.id);
    scheduleAdvance();
  } else if (reply.error === 'no_room' || reply.error === 'kicked' || reply.error === 'no_auth') {
    if (snap.view === 'room') goHome(errorText(reply.error));
    else if (snap.view === 'boot') goHome(null, true);
  }
}

function goHome(error: string | null, keepUrl = false) {
  clearTimeout(advance);
  watchRoom(null);
  if (!keepUrl) setUrl(null);
  set({ view: 'home', state: null, homeError: error });
}

let pulling = false;
let again = false;
export async function pull() {
  if (pulling) { again = true; return; }
  pulling = true;
  try {
    do {
      again = false;
      apply(await rpc('sync', { p_version: snap.state?.version ?? -1 }));
    } while (again && snap.online);
  } finally {
    pulling = false;
    scheduleBeat();
  }
}

// Realtime แค่ปลุกว่า "ห้องเปลี่ยนแล้ว" ข้อมูลจริงขอผ่าน sync ซึ่งเซิร์ฟเวอร์กรองให้ตามสิทธิ์
// ถ้า Realtime ใช้ไม่ได้ เกมยังเดินต่อด้วยการถามทุก 4 วินาที
let channel: any = null;
let channelRoom: string | null = null;
function watchRoom(id: string | null) {
  if (channelRoom === id) return;
  if (channel) supabase!.removeChannel(channel);
  channelRoom = id;
  channel = id && supabase!
    .channel(`room:${id}`)
    .on('postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'room_pulse', filter: `room_id=eq.${id}` },
      (p: { new: { version?: number } }) => { if ((p.new.version ?? Infinity) > (snap.state?.version ?? -1)) pull(); })
    .subscribe((status: string) => { if (status === 'SUBSCRIBED') pull(); });
}

// หมดเวลา: ทุกเครื่องขอเปลี่ยนช่วงได้ เหลื่อมกันนิดหน่อยไม่ให้ยิงพร้อมกันหมด
let advance: ReturnType<typeof setTimeout> | undefined;
function scheduleAdvance(minDelay = 0) {
  clearTimeout(advance);
  const room = snap.state?.room;
  if (!room?.deadline) return;
  const wait = Math.max(minDelay, room.deadline - serverNow() + 20 + Math.random() * 180);
  advance = setTimeout(async () => {
    apply(await rpc('advance_phase', { p_seq: room.seq }));
    if (snap.state?.room.seq === room.seq) scheduleAdvance(700);
  }, wait);
}

// ------------------------------------------------------------------- คำสั่ง
/** ส่งคำสั่งเกม คืน true ถ้าสำเร็จ */
export async function act(fn: string, args?: Record<string, unknown>): Promise<boolean> {
  const reply = await rpc(fn, args);
  apply(reply);
  if (!reply.ok) {
    if (snap.view === 'room') toast(errorText(reply.error));
    if (reply.error !== 'not_spy') sfx('error');      // กดทายทั้งที่ไม่ใช่สายลับ ต้องเงียบ
    if (reply.error === 'network') scheduleBeat();
    else if (reply.error === 'wrong_phase' || reply.error === 'not_host') pull();
  }
  return reply.ok;
}

async function signIn(): Promise<string | null> {
  try {
    const { data } = await supabase!.auth.getSession();
    if (data.session) return null;
    const { error } = await supabase!.auth.signInAnonymously();
    if (!error) return null;
    console.warn('[เนียนไว้ก่อน] signInAnonymously', error);
    if (error.code === 'anonymous_provider_disabled') return 'anon_disabled';
    if (error.status === 429) return 'auth_rate';
    return 'network';
  } catch { return 'network'; }
}

async function loadPlaces() {
  if (snap.places.length) return;
  const { data } = await supabase!.rpc('list_places');
  if (data) set({ places: data as Place[] });
}

/** สร้างหรือเข้าห้อง คืนข้อความ error ถ้าไม่สำเร็จ */
export async function enter(name: string, code: string | null): Promise<string | null> {
  const auth = await signIn();
  if (auth) return errorText(auth);
  const [reply] = await Promise.all([
    code === null ? rpc('create_room', { p_name: name }) : rpc('join_room', { p_code: code, p_name: name }),
    loadPlaces(),
  ]);
  setOnline(true);                   // หน้าแรกบอก error ในฟอร์มอยู่แล้ว
  if (!reply.ok) return errorText(reply.error);
  apply(reply);
  scheduleBeat();
  return null;
}

export async function leave() {
  const reply = await rpc('leave_room');
  if (!reply.ok) { toast(errorText(reply.error)); return; }
  goHome(null);
}

// ------------------------------------------------------------------ เริ่มแอป
export async function boot() {
  if (!supabase) { set({ view: 'setup' }); return; }
  const wake = () => { if (document.visibilityState === 'visible' && snap.view !== 'home') pull(); };
  document.addEventListener('visibilitychange', wake);
  addEventListener('online', wake);
  addEventListener('offline', () => { if (snap.view === 'room') { setOnline(false); scheduleBeat(); } });

  const { data } = await supabase.auth.getSession();
  if (!data.session) { goHome(null, true); return; }
  loadPlaces();
  // เคยเล่นค้างไว้: กลับเข้าห้องเดิม ยกเว้นเปิดลิงก์ของห้องอื่นมา
  const reply = await rpc('sync', { p_version: -1 });
  const wanted = roomInUrl();
  if (reply.state && wanted && wanted !== reply.state.room.code) goHome(null, true);
  else apply(reply);
  if (snap.places.length === 0) loadPlaces();
  scheduleBeat();
}
