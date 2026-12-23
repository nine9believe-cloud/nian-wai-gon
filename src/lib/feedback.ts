import { useEffect } from 'react';

export const vibrate = (pattern: number | number[]) => {
  try { navigator.vibrate?.(pattern); } catch { /* ไม่รองรับ */ }
};

/** กันจอดับระหว่างอยู่ในห้อง */
export function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return;
    let lock: { release(): Promise<void> } | null = null;
    let dead = false;
    const get = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const l = await (navigator as any).wakeLock.request('screen');
        if (dead) l.release(); else lock = l;
      } catch { /* แบตต่ำหรือไม่อนุญาต */ }
    };
    get();
    document.addEventListener('visibilitychange', get);
    return () => {
      dead = true;
      document.removeEventListener('visibilitychange', get);
      lock?.release().catch(() => {});
    };
  }, [on]);
}
