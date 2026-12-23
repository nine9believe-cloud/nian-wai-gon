import { EXTRA_ICONS, ICONS, PLACE_ICONS } from '../lib/icons.data';

/** ไอคอนสองชั้น: แผ่นสีไฟหลอด + เส้นตามสีตัวหนังสือ */
function Pic({ id, size }: { id: string; size: number }) {
  const [solid, tint, line] = ICONS[id];
  const box = solid ? 256 : 24;
  return (
    <svg className="pic" width={size} height={size} viewBox={`0 0 ${box} ${box}`} aria-hidden="true">
      {tint && tint.split('|').map((d, i) => <path key={i} className="pic-tint" fillRule="evenodd" d={d} />)}
      {line.split('|').map((d, i) => solid
        ? <path key={i} fill="currentColor" d={d} />
        : <path key={i} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" d={d} />)}
    </svg>
  );
}

// จับคู่ด้วยชื่อที่เซิร์ฟเวอร์ส่งมา ถ้าเพิ่มสถานที่หรือบทใหม่แล้วยังไม่มีไอคอน จะใช้ไอคอนกลางแทน
export const PlacePic = ({ name, size = 28 }: { name: string | null; size?: number }) =>
  <Pic id={name === null ? EXTRA_ICONS.unknown : PLACE_ICONS[name]?.icon ?? EXTRA_ICONS.place} size={size} />;

export const RolePic = ({ place, role, size = 28 }: { place: string | null; role: string | null; size?: number }) =>
  <Pic id={role === null ? EXTRA_ICONS.spy : PLACE_ICONS[place ?? '']?.roles[role] ?? EXTRA_ICONS.role} size={size} />;
