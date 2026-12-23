import { useEffect, useState } from 'react';

// ส่วนต่างนาฬิกาเครื่องนี้กับเซิร์ฟเวอร์ ใช้ตัวอย่างที่ตอบกลับไวที่สุดใน 8 ครั้งล่าสุด (คลาดน้อยสุด)
let samples: { rtt: number; offset: number }[] = [];

export function addClockSample(sentAt: number, receivedAt: number, serverNow: number) {
  samples = [...samples.slice(-7), {
    rtt: receivedAt - sentAt,
    offset: serverNow - (sentAt + receivedAt) / 2,
  }];
}

export function serverNow() {
  if (!samples.length) return Date.now();
  const best = samples.reduce((a, b) => (b.rtt < a.rtt ? b : a));
  return Date.now() + best.offset;
}

/** วินาทีที่เหลือ (ปัดขึ้น) */
export function useSecondsLeft(deadline: number | null, pausedMs: number | null = null) {
  const read = () => {
    const ms = pausedMs ?? (deadline === null ? 0 : deadline - serverNow());
    return Math.max(0, Math.ceil(ms / 1000));
  };
  const [, force] = useState(0);
  useEffect(() => {
    if (deadline === null || pausedMs !== null) return;
    let last = read();
    const id = setInterval(() => {
      const now = read();
      if (now !== last) { last = now; force((n) => n + 1); }
    }, 100);
    return () => clearInterval(id);
  }, [deadline, pausedMs]);
  return read();
}

export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
