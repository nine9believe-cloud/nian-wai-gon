/** ต้องตรงกับเลขใน join_room ของ SQL */
export const MAX_PLAYERS = 10;

export type Phase = 'lobby' | 'card' | 'question' | 'vote' | 'revote' | 'suspense' | 'last_guess' | 'result';

export interface Place { id: number; name: string }

export interface Player {
  id: string; name: string; avatar: number;
  ready: boolean; online: boolean; score: number; playing: boolean;
}

export interface Hand { spy: boolean; place: string | null; role: string | null }

/** ผลที่รู้หลังโหวต ก่อนเฉลยสถานที่ */
export interface Outcome {
  winner: 'spy' | 'villagers';
  reason: string;
  accused_id: string | null;
}

export interface Result extends Outcome {
  spy_id: string;
  place: string;
  guess: string | null;
  gains: Record<string, number>;
  hands: { id: string; name: string; avatar: number; spy: boolean; role: string | null }[];
  votes: { attempt: number; from: string; to: string }[];
}

/** สถานะที่เซิร์ฟเวอร์ประกอบให้เฉพาะผู้เล่นคนนี้ (ดู private.state_for ใน SQL) */
export interface GameState {
  version: number;
  server_now: number;
  room: {
    id: string; code: string; phase: Phase; seq: number; cause: string | null;
    deadline: number | null; paused_ms: number | null;
    minutes: number; place_ids: number[]; round_no: number;
    notice: string | null; host_id: string;
  };
  me: { id: string; playing: boolean };
  players: Player[];
  hand?: Hand;
  acked?: string[];
  question?: { asker: string; blocked: string | null; calls: string[]; need: number };
  vote?: { attempt: 1 | 2; candidates: string[] | null; voted: string[]; mine: string | null };
  spy_id?: string;
  outcome?: Outcome;
  result?: Result;
}

export interface Reply { ok: boolean; error?: string; state?: GameState; server_now?: number }
