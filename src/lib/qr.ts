// ตัวสร้าง QR ขนาดเล็ก: byte mode, ระดับแก้ผิดพลาด M, เวอร์ชัน 1–10 (ลิงก์ยาวได้ 213 ตัวอักษร)
// [จำนวน codeword แก้ผิดพลาดต่อบล็อก, ขนาดข้อมูลของแต่ละบล็อก]
const VERSIONS: [number, number[]][] = [
  [10, [16]], [16, [28]], [26, [44]], [18, [32, 32]], [24, [43, 43]], [16, [27, 27, 27, 27]],
  [18, [31, 31, 31, 31]], [22, [38, 38, 39, 39]], [22, [36, 36, 36, 37, 37]], [26, [43, 43, 43, 43, 44]],
];
const ALIGN = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = EXP[i + 255] = x; LOG[x] = i;
  x = (x << 1) ^ (x & 128 ? 0x11d : 0);
}
const mul = (a: number, b: number) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

function ecc(data: number[], n: number) {
  let gen = [1];
  for (let i = 0; i < n; i++) {
    const next = [...gen, 0];
    gen.forEach((g, j) => { next[j + 1] ^= mul(g, EXP[i]); });
    gen = next;
  }
  const rem = [...data, ...Array(n).fill(0)];
  data.forEach((_, i) => {
    const f = rem[i];
    if (f) gen.forEach((g, j) => { rem[i + j] ^= mul(g, f); });
  });
  return rem.slice(data.length);
}

const bch = (value: number, poly: number, bits: number) => {
  let r = value << bits;
  const top = 31 - Math.clz32(poly);
  while (r && 31 - Math.clz32(r) >= top) r ^= poly << (31 - Math.clz32(r) - top);
  return (value << bits) | r;
};

const MASKS: ((r: number, c: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (_, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
  (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2 === 0, (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

export function qrMatrix(text: string): boolean[][] {
  const bytes = [...new TextEncoder().encode(text)];
  const v = VERSIONS.findIndex(([, b], i) =>
    b.reduce((a, x) => a + x, 0) >= bytes.length + (i < 9 ? 2 : 3)) + 1;
  if (!v) throw new Error('ข้อความยาวเกินไป');
  const [ecLen, blocks] = VERSIONS[v - 1];
  const capacity = blocks.reduce((a, x) => a + x, 0);

  const bits: number[] = [];
  const put = (val: number, len: number) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
  put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach((b) => put(b, 8));
  put(0, Math.min(4, capacity * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let i = 0; data.length < capacity; i++) data.push(i % 2 ? 0x11 : 0xec);

  let at = 0;
  const dBlocks = blocks.map((len) => data.slice(at, (at += len)));
  const eBlocks = dBlocks.map((b) => ecc(b, ecLen));
  const words: number[] = [];
  for (let i = 0; i < Math.max(...blocks); i++) dBlocks.forEach((b) => { if (i < b.length) words.push(b[i]); });
  for (let i = 0; i < ecLen; i++) eBlocks.forEach((b) => words.push(b[i]));
  const stream = words.flatMap((w) => [7, 6, 5, 4, 3, 2, 1, 0].map((i) => (w >> i) & 1));

  const n = v * 4 + 17;
  const base: (boolean | null)[][] = Array.from({ length: n }, () => Array(n).fill(null));
  const finder = (r0: number, c0: number) => {
    for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
      if (r0 + r < 0 || r0 + r >= n || c0 + c < 0 || c0 + c >= n) continue;
      const d = Math.max(Math.abs(r - 3), Math.abs(c - 3));
      base[r0 + r][c0 + c] = d !== 2 && d !== 4;
    }
  };
  finder(0, 0); finder(0, n - 7); finder(n - 7, 0);
  for (let i = 8; i < n - 8; i++) base[6][i] = base[i][6] = i % 2 === 0;
  const pos = ALIGN[v - 1];
  pos.forEach((r) => pos.forEach((c) => {
    if (base[r][c] !== null && (r === 6 || c === 6) && (r < 8 || r > n - 9) && (c < 8 || c > n - 9)) return;
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) {
      base[r + y][c + x] = Math.max(Math.abs(x), Math.abs(y)) !== 1;
    }
  }));
  // จองที่ให้ข้อมูลรูปแบบและเวอร์ชัน
  const formatCells = (i: number): [number, number][] => [
    i < 6 ? [i, 8] : i < 8 ? [i + 1, 8] : i === 8 ? [8, 7] : [8, 14 - i],
    i < 8 ? [8, n - 1 - i] : [n - 15 + i, 8],
  ];
  for (let i = 0; i < 15; i++) formatCells(i).forEach(([r, c]) => { base[r][c] = false; });
  base[n - 8][8] = true;
  if (v >= 7) {
    const info = bch(v, 0x1f25, 12);
    for (let i = 0; i < 18; i++) {
      const on = ((info >> i) & 1) === 1;
      base[Math.floor(i / 3)][n - 11 + (i % 3)] = on;
      base[n - 11 + (i % 3)][Math.floor(i / 3)] = on;
    }
  }

  const build = (m: number) => {
    const q = base.map((row) => [...row]);
    let k = 0;
    for (let c = n - 1, up = true; c > 0; c -= 2, up = !up) {
      if (c === 6) c--;
      for (let i = 0; i < n; i++) {
        const r = up ? n - 1 - i : i;
        for (const x of [c, c - 1]) {
          if (base[r][x] !== null) continue;
          q[r][x] = (stream[k++] === 1) !== MASKS[m](r, x);
        }
      }
    }
    const fmt = bch(m, 0x537, 10) ^ 0x5412;       // ระดับ M = 00
    for (let i = 0; i < 15; i++) formatCells(i).forEach(([r, c]) => { q[r][c] = ((fmt >> i) & 1) === 1; });
    return q as boolean[][];
  };

  const penalty = (q: boolean[][]) => {
    let p = 0;
    const lines = [...q, ...q.map((_, c) => q.map((row) => row[c]))];
    for (const line of lines) {
      let run = 1;
      for (let i = 1; i <= n; i++) {
        if (i < n && line[i] === line[i - 1]) run++;
        else { if (run >= 5) p += run - 2; run = 1; }
      }
      const s = line.map((b) => (b ? '1' : '0')).join('');
      p += 40 * ((s.match(/(?=10111010000)/g)?.length ?? 0) + (s.match(/(?=00001011101)/g)?.length ?? 0));
    }
    for (let r = 0; r < n - 1; r++) for (let c = 0; c < n - 1; c++) {
      if (q[r][c] === q[r][c + 1] && q[r][c] === q[r + 1][c] && q[r][c] === q[r + 1][c + 1]) p += 3;
    }
    const dark = q.flat().filter(Boolean).length / (n * n);
    return p + 10 * Math.floor(Math.abs(dark * 100 - 50) / 5);
  };
  return MASKS.map((_, m) => build(m)).reduce((a, b) => (penalty(b) < penalty(a) ? b : a));
}
