import cat from '../avatars/01-cat.svg';
import rabbit from '../avatars/02-rabbit.svg';
import redpanda from '../avatars/03-redpanda.svg';
import elephant from '../avatars/04-elephant.svg';
import frog from '../avatars/05-frog.svg';
import capybara from '../avatars/06-capybara.svg';
import owl from '../avatars/07-owl.svg';
import penguin from '../avatars/08-penguin.svg';
import dino from '../avatars/09-dino.svg';
import axolotl from '../avatars/10-axolotl.svg';

// ลำดับตรงกับเลข avatar 0–9 ในฐานข้อมูล เซิร์ฟเวอร์สุ่มแจกไม่ซ้ำกันในห้อง
export const AVATARS: { src: string; label: string }[] = [
  { src: cat, label: 'ส้มจี๊ด แมวส้ม' },
  { src: rabbit, label: 'โมจิ กระต่าย' },
  { src: redpanda, label: 'ถั่วแดง แพนด้าแดง' },
  { src: elephant, label: 'ตุ้บตั้บ ช้าง' },
  { src: frog, label: 'บัวบาน กบ' },
  { src: capybara, label: 'ยูซุ คาปิบารา' },
  { src: owl, label: 'ฮูกกี้ นกฮูก' },
  { src: penguin, label: 'ไอติม เพนกวิน' },
  { src: dino, label: 'หนามเตย ไดโนเสาร์' },
  { src: axolotl, label: 'ชมพู่ แอกโซลอเติล' },
];

export function Avatar({ n, size = 44, off, hop }: { n: number; size?: number; off?: boolean; hop?: boolean }) {
  const a = AVATARS[n] ?? AVATARS[0];
  return <img className={`avatar${off ? ' is-off' : ''}${hop ? ' is-hop' : ''}`} src={a.src} alt={a.label} width={size} height={size} draggable={false} />;
}
