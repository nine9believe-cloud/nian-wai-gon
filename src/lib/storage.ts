// บางเบราว์เซอร์ (โหมดส่วนตัว) โยน error เวลาแตะ localStorage เกมต้องเล่นต่อได้
export const load = (key: string): string | null => {
  try { return localStorage.getItem('nian:' + key); } catch { return null; }
};
export const save = (key: string, value: string) => {
  try { localStorage.setItem('nian:' + key, value); } catch { /* ไม่เป็นไร */ }
};
