-- =====================================================================
-- อัปเดตฐานข้อมูลที่ติดตั้งไปแล้วให้เป็นเวอร์ชันล่าสุด (สร้างอัตโนมัติจาก migrations + tools/places.txt)
-- ติดตั้งใหม่ไม่ต้องใช้ไฟล์นี้   รันซ้ำได้   ห้องที่เปิดค้างอยู่จะถูกปิดทั้งหมด
-- =====================================================================
begin;

with gone as (delete from public.rooms returning code)
insert into private.expired_codes (code) select code from gone on conflict (code) do update set expired_at = now();

alter table public.room_players drop constraint if exists room_players_avatar_check;
alter table public.room_players add constraint room_players_avatar_check check (avatar between 0 and 9);
alter table private.place_roles drop constraint if exists place_roles_slot_check;
delete from public.places;
alter table private.place_roles add constraint place_roles_slot_check check (slot between 1 and 10);

insert into public.places (id, name) values
  (1, 'งานวัด'),
  (2, 'ตลาดนัดกลางคืน'),
  (3, 'ร้านหมูกระทะ'),
  (4, 'ตลาดน้ำ'),
  (5, 'กองถ่ายละคร'),
  (6, 'ร้านเสริมสวย'),
  (7, 'อู่ซ่อมรถ'),
  (8, 'โรงพยาบาล'),
  (9, 'ฟิตเนส'),
  (10, 'สนามบิน'),
  (11, 'โรงเรียน'),
  (12, 'ทะเลชายหาด'),
  (13, 'ที่ว่าการอำเภอ'),
  (14, 'งานแต่งงาน'),
  (15, 'ออฟฟิศ'),
  (16, 'ร้านสะดวกซื้อ');

insert into private.place_roles (place_id, slot, name) values
  (1, 1, 'คนขายสายไหม'),
  (1, 2, 'คนคุมชิงช้าสวรรค์'),
  (1, 3, 'หมอดู'),
  (1, 4, 'เด็กหลงกับแม่'),
  (1, 5, 'นักร้องบนเวที'),
  (1, 6, 'คนปาโป่งแพ้รัว'),
  (1, 7, 'มัคนายก'),
  (1, 8, 'คนขายลูกชิ้นทอด'),
  (1, 9, 'คนต่อคิวบ้านผีสิง'),
  (1, 10, 'คนยิงปืนจุกก๊อกเล็งนาน'),
  (2, 1, 'พ่อค้าหมึกย่างควันเข้าตา'),
  (2, 2, 'แม่ค้าเสื้อมือสองลดแล้วลดอีก'),
  (2, 3, 'คนวนหาที่จอดรอบที่ห้า'),
  (2, 4, 'คนบอกว่ามาดูเฉย ๆ แต่ถุงเต็มมือ'),
  (2, 5, 'นักดนตรีเปิดหมวก'),
  (2, 6, 'คนต่อราคาเก่งที่สุดในซอย'),
  (2, 7, 'พี่โบกรถเป่านกหวีดเพลิน'),
  (2, 8, 'คนขายไฟประดับ'),
  (2, 9, 'คนชิมฟรีทุกร้าน'),
  (2, 10, 'คนพาหมามาเดินเล่น'),
  (3, 1, 'คนปิ้งให้ทุกคนแต่ไม่ได้กิน'),
  (3, 2, 'คนตักกุ้งพูนจาน'),
  (3, 3, 'พี่เติมถ่าน'),
  (3, 4, 'เจ้าของสูตรน้ำจิ้ม'),
  (3, 5, 'คนใส่เสื้อขาวมาผิดวัน'),
  (3, 6, 'คนกินไอติมก่อนหมู'),
  (3, 7, 'เจ้าของร้านยืนลุ้นของเหลือ'),
  (3, 8, 'คนเฝ้าไข่กระทะ'),
  (3, 9, 'คนเติมน้ำซุปไม่หยุด'),
  (3, 10, 'เจ้าของวันเกิดโต๊ะข้าง ๆ'),
  (4, 1, 'แม่ค้าก๋วยเตี๋ยวเรือ'),
  (4, 2, 'คนพายเรือรับจ้าง'),
  (4, 3, 'นักท่องเที่ยวหมวกปลิวลงน้ำ'),
  (4, 4, 'คนแคะขนมครก'),
  (4, 5, 'ช่างภาพยืนหมิ่นตลิ่ง'),
  (4, 6, 'คนให้อาหารปลา'),
  (4, 7, 'คนเมาเรือทั้งที่เรือยังจอด'),
  (4, 8, 'คนขายผลไม้เต็มลำเรือ'),
  (4, 9, 'ไกด์ถือธงนำขบวน'),
  (4, 10, 'คนซื้อของฝากให้ทั้งซอย'),
  (5, 1, 'ผู้กำกับสั่งเทกที่ยี่สิบ'),
  (5, 2, 'พระเอกลืมบท'),
  (5, 3, 'ตัวประกอบเดินผ่านฉาก'),
  (5, 4, 'ช่างแต่งหน้าวิ่งซับเหงื่อ'),
  (5, 5, 'คนถือไมค์บูมจนแขนล้า'),
  (5, 6, 'คนแจกข้าวกล่อง'),
  (5, 7, 'สตันต์แมนล้มสวย'),
  (5, 8, 'นางร้ายที่นอกจอใจดีมาก'),
  (5, 9, 'คนจัดไฟส่องผิดคน'),
  (5, 10, 'เจ้าของบ้านที่ให้ยืมถ่าย'),
  (6, 1, 'ช่างทำผมเล่าเรื่องสนุก'),
  (6, 2, 'ลูกค้าหลับคาเตียงสระ'),
  (6, 3, 'คุณป้านั่งอบผมอ่านนิตยสาร'),
  (6, 4, 'ช่างทำเล็บมือนิ่ง'),
  (6, 5, 'คนขอเล็มแค่นิดเดียว'),
  (6, 6, 'เด็กฝึกงานกวาดผม'),
  (6, 7, 'คนแวะมาแลกแบงก์ย่อย'),
  (6, 8, 'คนเลือกสีผมไม่ได้สักที'),
  (6, 9, 'เจ้าสาวมาทำผมตั้งแต่ตีห้า'),
  (6, 10, 'คนถือรูปดารามาให้ตัดตาม'),
  (7, 1, 'ช่างใหญ่ฟังเสียงก็รู้อาการ'),
  (7, 2, 'ลูกมือหาประแจไม่เจอ'),
  (7, 3, 'เจ้าของรถยืนลุ้นบิล'),
  (7, 4, 'คนมาเติมลมอย่างเดียว'),
  (7, 5, 'คนส่งอะไหล่ผิดรุ่น'),
  (7, 6, 'คนเข็นรถมาเหงื่อท่วม'),
  (7, 7, 'เถ้าแก่อู่ใจดี'),
  (7, 8, 'คนล้างรถเสร็จแล้วฝนตก'),
  (7, 9, 'คนแวะมาคุยกับช่างทุกเย็น'),
  (7, 10, 'คนเลี้ยงแมวประจำอู่'),
  (8, 1, 'หมอเวรกับกาแฟแก้วที่สี่'),
  (8, 2, 'พยาบาลคัดกรอง'),
  (8, 3, 'คนก้างปลาติดคอ'),
  (8, 4, 'ญาติหอบของพะรุงพะรัง'),
  (8, 5, 'คนขับรถพยาบาล'),
  (8, 6, 'พี่เข็นเปลเลี้ยวโค้งสวย'),
  (8, 7, 'คนนิ้วติดปากขวด'),
  (8, 8, 'เภสัชกรอ่านลายมือหมอออก'),
  (8, 9, 'คนเดินหาแผนกไม่เจอ'),
  (8, 10, 'เด็กกลัวเข็ม'),
  (9, 1, 'เทรนเนอร์นับไม่ถึงสิบสักที'),
  (9, 2, 'คนเซลฟี่หน้ากระจก'),
  (9, 3, 'คนวางผ้าเช็ดตัวจองเครื่อง'),
  (9, 4, 'สมาชิกรายปีที่เพิ่งมาวันแรก'),
  (9, 5, 'คนเดินลู่วิ่งดูซีรีส์'),
  (9, 6, 'ครูสอนซุมบ้า'),
  (9, 7, 'คนแวะมาอาบน้ำอย่างเดียว'),
  (9, 8, 'คนยกเวตเสียงดังลั่น'),
  (9, 9, 'คนนั่งพักนานกว่าเล่น'),
  (9, 10, 'คนถามราคาแล้วขอกลับไปคิดก่อน'),
  (10, 1, 'กัปตันลากกระเป๋าเท่ ๆ'),
  (10, 2, 'พนักงานเช็กอิน'),
  (10, 3, 'คนรื้อกระเป๋ากลางพื้น'),
  (10, 4, 'คนมาส่งแล้วไม่ยอมกลับ'),
  (10, 5, 'คนวิ่งหาเกต'),
  (10, 6, 'เจ้าหน้าที่ตรวจกระเป๋า'),
  (10, 7, 'คนนอนรอเครื่องดีเลย์'),
  (10, 8, 'คนหยิบกระเป๋าผิดใบ'),
  (10, 9, 'คนซื้อของฝากนาทีสุดท้าย'),
  (10, 10, 'ลูกเรือยิ้มได้ทั้งไฟลต์'),
  (11, 1, 'ครูเวรหน้าประตู'),
  (11, 2, 'หัวหน้าห้องจดชื่อคนคุย'),
  (11, 3, 'เด็กลืมการบ้านไว้ที่บ้าน'),
  (11, 4, 'แม่ครัวโรงอาหาร'),
  (11, 5, 'ลุงภารโรงกุญแจร้อยดอก'),
  (11, 6, 'ครูพละคล้องนกหวีด'),
  (11, 7, 'ผู้ปกครองมารอก่อนเลิกเรียน'),
  (11, 8, 'เด็กวิ่งเข้าห้องหลังออดดัง'),
  (11, 9, 'ครูห้องสมุดกระซิบเสียงดัง'),
  (11, 10, 'เด็กแลกขนมใต้โต๊ะ'),
  (12, 1, 'คนขายมะพร้าวน้ำหอม'),
  (12, 2, 'คนทาครีมกันแดดไม่ทั่ว'),
  (12, 3, 'คนตกเรือกล้วย'),
  (12, 4, 'คนขายส้มตำริมหาด'),
  (12, 5, 'ไลฟ์การ์ด'),
  (12, 6, 'คู่ฮันนีมูน'),
  (12, 7, 'วิศวกรปราสาททราย'),
  (12, 8, 'คนเก็บเปลือกหอยเต็มถุง'),
  (12, 9, 'คนตบวอลเลย์ลงทะเล'),
  (12, 10, 'คนหลับใต้ร่มจนเย็น'),
  (13, 1, 'ปลัดอำเภอ'),
  (13, 2, 'เจ้าหน้าที่เรียกคิว'),
  (13, 3, 'คนถ่ายรูปบัตรแล้วหลับตา'),
  (13, 4, 'คู่รักมาจดทะเบียน'),
  (13, 5, 'คนลืมเอาสำเนามา'),
  (13, 6, 'พยานที่เพิ่งรู้ว่าต้องเป็นพยาน'),
  (13, 7, 'คนรับถ่ายเอกสารหน้าอำเภอ'),
  (13, 8, 'คนเข้าผิดห้องทุกครั้ง'),
  (13, 9, 'คนมาเปลี่ยนชื่อรอบที่สาม'),
  (13, 10, 'ผู้ใหญ่บ้านรู้จักทุกคน'),
  (14, 1, 'เจ้าบ่าวมือสั่น'),
  (14, 2, 'เจ้าสาวหิวข้าว'),
  (14, 3, 'คนกั้นประตูเงินประตูทอง'),
  (14, 4, 'พิธีกรมุกเยอะ'),
  (14, 5, 'แขกที่ไม่รู้จักใครเลย'),
  (14, 6, 'ช่างภาพขอยิ้มอีกนิด'),
  (14, 7, 'คนซ้อมรับช่อดอกไม้'),
  (14, 8, 'วงดนตรีรับทุกเพลงที่ขอ'),
  (14, 9, 'คนเฝ้ากล่องใส่ซอง'),
  (14, 10, 'ญาติผู้ใหญ่กล่าวอวยพรยาวมาก'),
  (15, 1, 'หัวหน้าเรียกประชุมด่วน'),
  (15, 2, 'คนรอเครื่องชงกาแฟ'),
  (15, 3, 'คนรอวันศุกร์ตั้งแต่วันจันทร์'),
  (15, 4, 'ฝ่ายไอทีที่ทุกโต๊ะเรียกหา'),
  (15, 5, 'พี่แม่บ้านรู้ทุกข่าว'),
  (15, 6, 'เด็กฝึกงานวันแรก'),
  (15, 7, 'คนส่งอีเมลผิดกลุ่ม'),
  (15, 8, 'คนแอบปรับแอร์'),
  (15, 9, 'คนกินข้าวเที่ยงตอนสิบเอ็ดโมง'),
  (15, 10, 'ฝ่ายบัญชีเดินตามบิล'),
  (16, 1, 'พนักงานกะดึก'),
  (16, 2, 'คนยืนเลือกบะหมี่ถ้วยนานมาก'),
  (16, 3, 'คนแวะมาตากแอร์'),
  (16, 4, 'คนขนของเติมชั้น'),
  (16, 5, 'คนรอไส้กรอกอุ่นร้อน'),
  (16, 6, 'คนถามหาห้องน้ำ'),
  (16, 7, 'นักศึกษาปั่นงานหมดแรง'),
  (16, 8, 'คนสะสมแต้มแล้วลืมแลก'),
  (16, 9, 'คนอ่านฉลากทุกชิ้น'),
  (16, 10, 'ไรเดอร์ยืนรอออเดอร์');

-- =====================================================================
-- เนียนไว้ก่อน : กติกาทั้งหมด เซิร์ฟเวอร์เป็นคนตัดสิน
--
-- ฟังก์ชันใน public  = สิ่งที่ client เรียกได้ (ต้องล็อกอินแบบ anonymous แล้ว)
-- ฟังก์ชันใน private = เรียกจาก client ไม่ได้
--
-- ทุกคำสั่งล็อกแถวของห้องก่อนเสมอ คำขอที่มาพร้อมกันจึงถูกทำทีละอัน
-- และใช้ clock_timestamp() ไม่ใช่ now() เพราะ now() คือเวลาก่อนรอล็อก
-- =====================================================================

-- ------------------------------------------------------------ ตัวช่วยเล็ก ๆ
create or replace function private.err(p_code text, p_extra jsonb default '{}') returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object('ok', false, 'error', p_code) || p_extra;
$$;

create or replace function private.ms(p timestamptz) returns bigint
language sql immutable set search_path = '' as $$
  select (extract(epoch from p) * 1000)::bigint;
$$;

create or replace function private.bump(p_room uuid) returns void
language sql set search_path = '' as $$
  update public.room_pulse set version = version + 1 where room_id = p_room;
$$;

create or replace function private.client_ip() returns text
language plpgsql stable set search_path = '' as $$
declare h jsonb;
begin
  h := nullif(current_setting('request.headers', true), '')::jsonb;
  return coalesce(h->>'cf-connecting-ip', trim(split_part(h->>'x-forwarded-for', ',', 1)), 'unknown');
exception when others then
  return 'unknown';
end $$;

-- จำนวนครั้งในช่วงเวลา
create or replace function private.hit_count(p_kind text, p_key text, p_window interval) returns int
language sql volatile set search_path = '' as $$
  -- ถ้าไม่รู้ IP จะไม่นับรวมกัน ไม่อย่างนั้นทุกคนจะโดนล็อกพร้อมกัน
  select count(*)::int from private.hits
  where kind = p_kind and key = p_key and key <> 'ip:unknown' and at > clock_timestamp() - p_window;
$$;

create or replace function private.add_hit(p_kind text) returns void
language sql set search_path = '' as $$
  insert into private.hits (kind, key) values
    (p_kind, 'u:' || auth.uid()::text),
    (p_kind, 'ip:' || private.client_ip());
$$;

create or replace function private.clean_name(p text) returns text
language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(
           regexp_replace(normalize(coalesce(p, ''), NFC),
                          E'[\\u0001-\\u001F\\u007F\\u200B-\\u200F\\u2028-\\u202E\\u2060-\\u2064\\uFEFF]', '', 'g'),
           '\s+', ' ', 'g'));
$$;

-- ใช้เทียบชื่อซ้ำ: ไม่สนตัวพิมพ์ และมองสระอำกับ "นิคหิต+อา" (พิมพ์สลับวรรณยุกต์) เป็นตัวเดียวกัน
create or replace function private.name_key(p text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(lower(normalize(private.clean_name(p), NFKC)),
                        E'\\u0E4D([\\u0E48-\\u0E4B])', E'\\1\u0E4D', 'g');
$$;

-- สุ่มตัวละครที่ยังว่างในห้อง ถ้าเคยอยู่ห้องนี้และตัวเดิมยังว่าง ได้ตัวเดิม
create or replace function private.free_avatar(p_room uuid, p_prefer smallint default null) returns smallint
language sql volatile set search_path = '' as $$
  select a::smallint from generate_series(0, 9) a
  where a not in (select avatar from public.room_players where room_id = p_room and left_at is null)
  order by (a is not distinct from p_prefer::int) desc, gen_random_uuid() limit 1;
$$;

-- ลบห้องร้าง
create or replace function private.cleanup() returns void
language plpgsql security definer set search_path = '' as $$
begin
  with dead as (
    select id from public.rooms
    where last_active < clock_timestamp() - interval '2 hours'
    for update skip locked
  ), gone as (
    delete from public.rooms r using dead where r.id = dead.id returning r.code
  )
  insert into private.expired_codes (code) select code from gone
  on conflict (code) do update set expired_at = now();
  delete from private.expired_codes where expired_at < now() - interval '24 hours';
  delete from private.hits where at < now() - interval '24 hours';
end $$;

-- ------------------------------------------------- สถานะที่ "ฉัน" มีสิทธิ์เห็น
-- จุดเดียวที่ประกอบข้อมูลส่งให้ client ทุกอย่างที่ลับต้องผ่านเงื่อนไขของช่วงเกมก่อน
create or replace function private.state_for(p_me uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me  public.room_players;
  r   public.rooms;
  h   public.round_hands;
  s   private.rounds;
  att int;
  online_cnt int;
  out jsonb;
begin
  select * into me from public.room_players where id = p_me;
  select * into r  from public.rooms where id = me.room_id;
  select * into h  from public.round_hands where room_id = r.id and player_id = me.id and active;

  out := jsonb_build_object(
    'version',    (select version from public.room_pulse where room_id = r.id),
    'server_now', private.ms(clock_timestamp()),
    'room', jsonb_build_object(
      'id', r.id, 'code', r.code, 'phase', r.phase, 'seq', r.phase_seq, 'cause', r.phase_cause,
      'deadline', private.ms(r.deadline), 'paused_ms', r.paused_ms,
      'minutes', r.minutes, 'place_ids', to_jsonb(r.place_ids), 'round_no', r.round_no,
      'notice', r.notice, 'host_id', r.host_id),
    'me', jsonb_build_object('id', me.id, 'playing', h.player_id is not null),
    'players', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'id', p.id, 'name', p.name, 'avatar', p.avatar, 'ready', p.ready,
               'online', p.connected, 'score', p.score,
               'playing', exists (select 1 from public.round_hands x
                                  where x.room_id = r.id and x.player_id = p.id and x.active)
             ) order by p.joined_at), '[]')
      from public.room_players p where p.room_id = r.id and p.left_at is null)
  );

  -- บทของตัวเองเท่านั้น
  if h.player_id is not null and r.phase <> 'lobby' then
    out := out || jsonb_build_object('hand',
      jsonb_build_object('spy', h.is_spy, 'place', h.place_name, 'role', h.role_name));
  end if;

  if r.phase = 'card' then
    out := out || jsonb_build_object('acked', (
      select coalesce(jsonb_agg(player_id), '[]') from public.round_hands
      where room_id = r.id and active and acked));

  elsif r.phase = 'question' then
    select count(*) into online_cnt
    from public.round_hands x join public.room_players p on p.id = x.player_id
    where x.room_id = r.id and x.active and p.connected;
    out := out || jsonb_build_object('question', jsonb_build_object(
      'asker', r.turn_player,
      'blocked', private.blocked_target(r.id),
      'calls', (select coalesce(jsonb_agg(player_id), '[]') from public.round_hands
                where room_id = r.id and active and wants_vote),
      'need', online_cnt / 2 + 1));

  elsif r.phase in ('vote', 'revote') then
    att := case r.phase when 'vote' then 1 else 2 end;
    -- บอกแค่ว่าใครโหวตแล้ว และตัวเองเลือกใคร
    out := out || jsonb_build_object('vote', jsonb_build_object(
      'attempt', att,
      'candidates', to_jsonb(r.candidates),
      'voted', (select coalesce(jsonb_agg(voter_id order by voter_id), '[]') from private.votes
                where room_id = r.id and attempt = att),
      'mine', (select target_id from private.votes
               where room_id = r.id and attempt = att and voter_id = me.id)));

  elsif r.phase = 'last_guess' then
    -- ผลโหวตตัดสินแล้ว บอกได้ว่าใครชนะและใครเป็นสายลับ แต่สถานที่ยังเป็นความลับ
    select * into s from private.rounds where room_id = r.id;
    out := out || jsonb_build_object('spy_id', s.spy_id, 'outcome', jsonb_build_object(
      'winner', s.winner, 'reason', s.reason, 'accused_id', s.accused_id));

  elsif r.phase = 'result' then
    select * into s from private.rounds where room_id = r.id;
    out := out || jsonb_build_object('result', jsonb_build_object(
      'winner', s.winner, 'reason', s.reason, 'spy_id', s.spy_id, 'accused_id', s.accused_id,
      'place', (select name from public.places where id = s.place_id),
      'guess', (select name from public.places where id = s.guess_id),
      'gains', s.gains,
      'hands', (select jsonb_agg(jsonb_build_object(
                  'id', player_id, 'name', name, 'avatar', avatar, 'spy', is_spy, 'role', role_name)
                  order by is_spy desc, name)
                from public.round_hands where room_id = r.id),
      'votes', (select coalesce(jsonb_agg(jsonb_build_object(
                  'attempt', attempt, 'from', voter_id, 'to', target_id) order by attempt), '[]')
                from private.votes where room_id = r.id)));
  end if;

  return out;
end $$;

-- คนที่ผู้ถือตาห้ามถาม (เพิ่งถามเรามา) ยกเว้นไม่มีใครอื่นออนไลน์ให้ถามแล้ว
create or replace function private.blocked_target(p_room uuid) returns uuid
language sql stable set search_path = '' as $$
  select r.turn_prev from public.rooms r
  where r.id = p_room and r.turn_prev is not null and exists (
    select 1 from public.round_hands x join public.room_players p on p.id = x.player_id
    where x.room_id = r.id and x.active and p.connected
      and x.player_id not in (r.turn_prev, r.turn_player));
$$;

-- ---------------------------------------------------------- เปลี่ยนช่วงเกม
create or replace function private.set_phase(p_room uuid, p_phase text, p_cause text, p_secs numeric) returns void
language sql set search_path = '' as $$
  update public.rooms set
    phase = p_phase, phase_seq = phase_seq + 1, phase_cause = p_cause, paused_ms = null,
    deadline = case when p_secs is null then null
                    else clock_timestamp() + make_interval(secs => p_secs::double precision) end
  where id = p_room;
  select private.bump(p_room);
$$;

create or replace function private.random_player(p_room uuid, p_not uuid default null) returns uuid
language sql volatile set search_path = '' as $$
  select x.player_id
  from public.round_hands x join public.room_players p on p.id = x.player_id
  where x.room_id = p_room and x.active and x.player_id is distinct from p_not
  order by p.connected desc, gen_random_uuid() limit 1;
$$;

create or replace function private.to_lobby(p_room uuid, p_notice text) returns void
language plpgsql set search_path = '' as $$
begin
  delete from public.round_hands where room_id = p_room;
  delete from private.votes      where room_id = p_room;
  update public.room_players set ready = false where room_id = p_room;
  update public.rooms set notice = p_notice, turn_player = null, turn_prev = null, candidates = null
  where id = p_room;
  perform private.set_phase(p_room, 'lobby', null, null);
end $$;

create or replace function private.deal(p_room uuid) returns void
language plpgsql set search_path = '' as $$
declare
  r public.rooms;
  v_place smallint;
  v_spy uuid;
begin
  select * into r from public.rooms where id = p_room;
  delete from public.round_hands where room_id = p_room;
  delete from private.votes      where room_id = p_room;

  -- gen_random_uuid() สุ่มแบบเข้ารหัส เดาลำดับไม่ได้ และไม่เอาสถานที่ของรอบก่อน
  select p into v_place from unnest(r.place_ids) p
  where p is distinct from (select place_id from private.rounds where room_id = p_room)
  order by gen_random_uuid() limit 1;

  select id into v_spy from public.room_players
  where room_id = p_room and left_at is null and connected
  order by gen_random_uuid() limit 1;

  delete from private.rounds where room_id = p_room;
  insert into private.rounds (room_id, place_id, spy_id) values (p_room, v_place, v_spy);

  insert into public.round_hands (room_id, player_id, user_id, name, avatar, is_spy, place_name, role_name)
  select p_room, p.id, p.user_id, p.name, p.avatar, false, pl.name, ro.name
  from (select *, row_number() over (order by gen_random_uuid()) n from public.room_players
        where room_id = p_room and left_at is null and connected and id <> v_spy) p
  join (select name, row_number() over (order by gen_random_uuid()) n from private.place_roles
        where place_id = v_place) ro on ro.n = p.n
  cross join (select name from public.places where id = v_place) pl;

  insert into public.round_hands (room_id, player_id, user_id, name, avatar, is_spy)
  select p_room, id, user_id, name, avatar, true from public.room_players where id = v_spy;

  update public.rooms set round_no = round_no + 1, notice = null,
    turn_player = null, turn_prev = null, candidates = null where id = p_room;
  perform private.set_phase(p_room, 'card', null, 30);
end $$;

create or replace function private.begin_question(p_room uuid) returns void
language plpgsql set search_path = '' as $$
begin
  update public.rooms set turn_player = private.random_player(p_room), turn_prev = null where id = p_room;
  perform private.set_phase(p_room, 'question', null,
    (select minutes * 60 from public.rooms where id = p_room));
end $$;

-- จดผลไว้ฝั่งเซิร์ฟเวอร์ก่อน แล้วลุ้น 3 วินาที
create or replace function private.settle(p_room uuid, p_winner text, p_reason text, p_cause text) returns void
language plpgsql set search_path = '' as $$
begin
  update private.rounds set winner = p_winner, reason = p_reason where room_id = p_room;
  perform private.set_phase(p_room, 'suspense', p_cause, 3);
end $$;

create or replace function private.finish(p_room uuid) returns void
language plpgsql set search_path = '' as $$
declare
  s private.rounds;
  g jsonb;
begin
  select * into s from private.rounds where room_id = p_room;
  if s.winner = 'spy' then
    g := jsonb_build_object(s.spy_id::text, 2);
  else
    select jsonb_object_agg(h.player_id::text, 1 + (exists (
             select 1 from private.votes v
             where v.room_id = p_room and v.voter_id = h.player_id and v.target_id = s.spy_id
               and v.attempt = (select max(attempt) from private.votes where room_id = p_room)))::int)
      into g
    from public.round_hands h where h.room_id = p_room and h.active and not h.is_spy;
  end if;
  g := coalesce(g, '{}');
  -- ทายสถานที่ถูกหลังรู้ผลโหวต ได้เพิ่ม 1 ไม่ว่าฝ่ายไหนชนะ (ทายกลางเกมนับเป็นผลแพ้ชนะไปแล้ว)
  if s.guess_id = s.place_id and s.reason not like 'guess_%' then
    g := g || jsonb_build_object(s.spy_id::text, coalesce((g->>(s.spy_id::text))::int, 0) + 1);
  end if;
  update private.rounds set gains = g where room_id = p_room;
  update public.room_players p set score = score + (g->>(p.id::text))::int
  where p.room_id = p_room and g ? p.id::text;
  perform private.set_phase(p_room, 'result', null, null);
end $$;

create or replace function private.close_vote(p_room uuid) returns void
language plpgsql set search_path = '' as $$
declare
  r public.rooms;
  att int;
  top uuid[];
  spy uuid;
begin
  select * into r from public.rooms where id = p_room;
  att := case r.phase when 'vote' then 1 else 2 end;
  select array_agg(target_id order by target_id) into top from (
    select target_id, rank() over (order by count(*) desc) k
    from private.votes where room_id = p_room and attempt = att group by target_id) t
  where k = 1;

  if top is null then
    perform private.settle(p_room, 'spy', 'no_votes', 'votes');
  elsif cardinality(top) > 1 and att = 1 then
    update public.rooms set candidates = top where id = p_room;
    perform private.set_phase(p_room, 'revote', 'tie', 45);
  elsif cardinality(top) > 1 then
    perform private.settle(p_room, 'spy', 'tie_twice', 'votes');
  else
    select spy_id into spy from private.rounds where room_id = p_room;
    update private.rounds set accused_id = top[1] where room_id = p_room;
    if top[1] = spy then
      perform private.settle(p_room, 'villagers', 'caught', 'votes');
    else
      perform private.settle(p_room, 'spy', 'wrong_person', 'votes');
    end if;
  end if;
end $$;

-- ------------------------------------------------------------------ เดินเกม
-- เรียกซ้ำกี่ครั้งก็ได้ผลเดิม: ทุกอย่างตัดสินจากเวลาและข้อมูลบนเซิร์ฟเวอร์
-- ผู้เรียกต้องล็อกแถวของห้องไว้แล้ว
create or replace function private.tick(p_room uuid) returns void
language plpgsql set search_path = '' as $$
declare
  r public.rooms;
  t timestamptz := clock_timestamp();
  n int; k int;
  v_host uuid;
  v_spy_seen timestamptz;
begin
  -- ใครเงียบเกิน 12 วินาทีถือว่ากำลังเชื่อมต่อใหม่
  update public.room_players set connected = false
  where room_id = p_room and left_at is null and connected and last_seen < t - interval '12 seconds';
  if found then perform private.bump(p_room); end if;

  -- ลืมห้องไว้ในล็อบบี้เกิน 10 นาที คืนที่นั่งให้คนอื่น
  update public.room_players p set left_at = t, ready = false
  from public.rooms x
  where x.id = p_room and x.phase = 'lobby' and p.room_id = p_room and p.left_at is null
    and p.last_seen < t - interval '10 minutes';
  if found then perform private.bump(p_room); end if;

  -- เจ้าของห้องหลุดเกิน 30 วินาที โอนให้คนที่เข้าห้องก่อน
  select * into r from public.rooms where id = p_room;
  if not exists (select 1 from public.room_players
                 where id = r.host_id and left_at is null and last_seen >= t - interval '30 seconds') then
    select id into v_host from public.room_players
    where room_id = p_room and left_at is null and connected and id is distinct from r.host_id
    order by joined_at limit 1;
    if v_host is not null then
      update public.rooms set host_id = v_host where id = p_room;
      perform private.bump(p_room);
    end if;
  end if;

  for i in 1..4 loop
    select * into r from public.rooms where id = p_room;
    exit when r.phase in ('lobby', 'result');

    -- สายลับหลุดเกิน 60 วินาที หรือเหลือไม่ถึง 3 คน: ยกเลิกรอบ ไม่คิดคะแนน
    if r.phase in ('card', 'question', 'vote', 'revote') then
      select max(p.last_seen) into v_spy_seen
      from public.round_hands h join public.room_players p on p.id = h.player_id
      where h.room_id = p_room and h.is_spy and h.active;
      if v_spy_seen is null or v_spy_seen < t - interval '60 seconds' then
        perform private.to_lobby(p_room, 'cancelled_spy');
        exit;
      end if;
      select count(*) into n
      from public.round_hands h join public.room_players p on p.id = h.player_id
      where h.room_id = p_room and h.active and p.last_seen >= t - interval '60 seconds';
      if n < 3 then
        perform private.to_lobby(p_room, 'cancelled_few');
        exit;
      end if;
    end if;

    if r.phase = 'card' then
      if t >= r.deadline or not exists (
        select 1 from public.round_hands where room_id = p_room and active and not acked) then
        perform private.begin_question(p_room);
        continue;
      end if;

    elsif r.phase = 'question' and r.paused_ms is null then
      if t >= r.deadline then
        perform private.set_phase(p_room, 'vote', 'time', 45);
        continue;
      end if;
      select count(*), count(*) filter (where h.wants_vote) into n, k
      from public.round_hands h join public.room_players p on p.id = h.player_id
      where h.room_id = p_room and h.active and p.connected;
      if k * 2 > n then
        perform private.set_phase(p_room, 'vote', 'call', 45);
        continue;
      end if;
      -- คนถือตาหลุดเกิน 20 วินาที ส่งตาให้คนอื่น เกมจะได้ไม่ค้าง
      if not exists (
        select 1 from public.round_hands h join public.room_players p on p.id = h.player_id
        where h.room_id = p_room and h.player_id = r.turn_player and h.active
          and p.last_seen >= t - interval '20 seconds') then
        update public.rooms set turn_player = private.random_player(p_room, r.turn_player), turn_prev = null
        where id = p_room;
        perform private.bump(p_room);
      end if;

    elsif r.phase in ('vote', 'revote') then
      if t >= r.deadline or not exists (
        select 1 from public.round_hands h
        where h.room_id = p_room and h.active and not exists (
          select 1 from private.votes v
          where v.room_id = p_room and v.voter_id = h.player_id
            and v.attempt = case r.phase when 'vote' then 1 else 2 end)) then
        perform private.close_vote(p_room);
        continue;
      end if;

    elsif r.phase = 'suspense' then
      if t >= r.deadline then
        -- รู้ผลโหวตแล้ว: สายลับได้ทายสถานที่ก่อนเฉลยเสมอ ยกเว้นทายไปแล้วหรือออกจากห้องไปแล้ว
        if r.phase_cause = 'votes' and exists (
          select 1 from public.round_hands where room_id = p_room and is_spy and active) then
          perform private.set_phase(p_room, 'last_guess', null, 30);
        else
          perform private.finish(p_room);
        end if;
        continue;
      end if;

    elsif r.phase = 'last_guess' then
      if t >= r.deadline then
        perform private.finish(p_room);
        continue;
      end if;
    end if;
    exit;
  end loop;
end $$;

-- หา "ฉัน" + ล็อกห้อง + บันทึกว่ายังอยู่
create or replace function private.enter() returns public.room_players
language plpgsql set search_path = '' as $$
declare
  me public.room_players;
  v_room uuid;
begin
  select room_id into v_room from public.room_players where user_id = auth.uid() and left_at is null;
  if v_room is null then return null; end if;
  perform 1 from public.rooms where id = v_room for update;
  select * into me from public.room_players
  where user_id = auth.uid() and room_id = v_room and left_at is null;
  if me.id is null then return null; end if;

  update public.room_players set last_seen = clock_timestamp(), connected = true where id = me.id;
  if not me.connected then perform private.bump(v_room); end if;
  update public.rooms set last_active = clock_timestamp()
  where id = v_room and last_active < clock_timestamp() - interval '1 minute';
  return me;
end $$;

create or replace function private.no_room() returns jsonb
language sql stable set search_path = '' as $$
  select private.err(case
    when auth.uid() is null then 'no_auth'
    when (select kicked from public.room_players where user_id = auth.uid()
          order by left_at desc nulls last limit 1) then 'kicked'
    else 'no_room' end);
$$;

create or replace function private.ok(p_me uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('ok', true, 'state', private.state_for(p_me));
$$;

create or replace function private.leave(p_player uuid, p_kicked boolean) returns void
language plpgsql set search_path = '' as $$
declare
  me public.room_players;
  r  public.rooms;
  h  public.round_hands;
begin
  select * into me from public.room_players where id = p_player;
  select * into r  from public.rooms where id = me.room_id for update;
  update public.room_players
  set left_at = clock_timestamp(), ready = false, connected = false, kicked = p_kicked
  where id = p_player;

  if not exists (select 1 from public.room_players where room_id = r.id and left_at is null) then
    delete from public.rooms where id = r.id;
    insert into private.expired_codes (code) values (r.code)
    on conflict (code) do update set expired_at = now();
    return;
  end if;

  if r.host_id = p_player then
    update public.rooms set host_id = (
      select id from public.room_players where room_id = r.id and left_at is null
      order by connected desc, joined_at limit 1) where id = r.id;
  end if;

  select * into h from public.round_hands where room_id = r.id and player_id = p_player and active;
  if h.player_id is not null and r.phase <> 'result' then
    update public.round_hands set active = false, wants_vote = false
    where room_id = r.id and player_id = p_player;
    if r.phase = 'last_guess' and h.is_spy then
      perform private.finish(r.id);
    elsif r.phase in ('vote', 'revote') then
      -- คนที่โหวตให้คนที่ออกไปแล้ว ได้โหวตใหม่
      delete from private.votes where room_id = r.id and (voter_id = p_player or target_id = p_player)
        and attempt = case r.phase when 'vote' then 1 else 2 end;
      update public.rooms set candidates = array_remove(candidates, p_player) where id = r.id;
    elsif r.phase = 'question' then
      update public.rooms set turn_prev = null where id = r.id and turn_prev = p_player;
      if r.turn_player = p_player then
        update public.rooms set turn_player = private.random_player(r.id), turn_prev = null where id = r.id;
      end if;
    end if;
  end if;
  perform private.bump(r.id);
  perform private.tick(r.id);
end $$;

-- =====================================================================
-- ฟังก์ชันที่ client เรียกได้
-- =====================================================================

create or replace function public.list_places() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_agg(jsonb_build_object('id', id, 'name', name) order by id) from public.places;
$$;

create or replace function public.create_room(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_name text := private.clean_name(p_name);
  v_room uuid; v_me uuid; v_old uuid; v_code text;
  abc constant text := 'CDFGHJKMNPQRTVWXY34679';
begin
  if v_uid is null then return private.err('no_auth'); end if;
  if char_length(v_name) not between 1 and 20 then return private.err('bad_name'); end if;
  perform private.cleanup();
  if private.hit_count('create', 'u:' || v_uid, interval '1 hour') >= 15
     or private.hit_count('create', 'ip:' || private.client_ip(), interval '1 hour') >= 60 then
    return private.err('too_many_rooms');
  end if;
  perform private.add_hit('create');

  select id into v_old from public.room_players where user_id = v_uid and left_at is null;
  if v_old is not null then perform private.leave(v_old, false); end if;

  for i in 1..20 loop
    select string_agg(substr(abc, 1 + get_byte(b, g) % 22, 1), '') into v_code
    from (select decode(replace(gen_random_uuid()::text, '-', ''), 'hex') b) x, generate_series(0, 3) g;
    insert into public.rooms (code, place_ids)
    values (v_code, (select array_agg(id order by id) from public.places))
    on conflict (code) do nothing returning id into v_room;
    exit when v_room is not null;
  end loop;
  if v_room is null then return private.err('try_again'); end if;
  delete from private.expired_codes where code = v_code;

  insert into public.room_players (room_id, user_id, name, name_key, avatar)
  values (v_room, v_uid, v_name, private.name_key(v_name), private.free_avatar(v_room)) returning id into v_me;
  update public.rooms set host_id = v_me where id = v_room;
  insert into public.room_pulse (room_id) values (v_room);
  return private.ok(v_me);
end $$;

create or replace function public.join_room(p_code text, p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_name text := private.clean_name(p_name);
  r public.rooms; me public.room_players; v_old uuid; v_av smallint;
begin
  if v_uid is null then return private.err('no_auth'); end if;

  -- ลองรหัสผิดได้ 8 ครั้งต่อคน / 40 ครั้งต่อ IP ใน 5 นาที
  if private.hit_count('bad_code', 'u:' || v_uid, interval '5 minutes') >= 8
     or private.hit_count('bad_code', 'ip:' || private.client_ip(), interval '5 minutes') >= 40 then
    return private.err('too_many_tries');
  end if;

  perform private.cleanup();
  select * into r from public.rooms where code = v_code for update;
  if r.id is null then
    -- คืนค่าเป็นผลลัพธ์ ไม่ raise เพราะถ้า raise ตัวนับจะถูก rollback ไปด้วย
    perform private.add_hit('bad_code');
    return private.err(case when exists (select 1 from private.expired_codes where code = v_code)
                            then 'room_expired' else 'room_not_found' end);
  end if;

  select * into me from public.room_players where room_id = r.id and user_id = v_uid;
  if me.kicked then return private.err('kicked'); end if;
  if me.id is not null and me.left_at is null then          -- อยู่ในห้องอยู่แล้ว
    update public.room_players set last_seen = clock_timestamp(), connected = true where id = me.id;
    perform private.bump(r.id);
    perform private.tick(r.id);
    return private.ok(me.id);
  end if;

  if char_length(v_name) not between 1 and 20 then return private.err('bad_name'); end if;
  if (select count(*) from public.room_players where room_id = r.id and left_at is null) >= 10 then
    return private.err('room_full');
  end if;
  if exists (select 1 from public.room_players
             where room_id = r.id and left_at is null and name_key = private.name_key(v_name)) then
    return private.err('name_taken');
  end if;

  select id into v_old from public.room_players where user_id = v_uid and left_at is null;
  if v_old is not null then perform private.leave(v_old, false); end if;

  v_av := private.free_avatar(r.id, me.avatar);

  insert into public.room_players (room_id, user_id, name, name_key, avatar)
  values (r.id, v_uid, v_name, private.name_key(v_name), v_av)
  on conflict (room_id, user_id) do update set
    name = excluded.name, name_key = excluded.name_key, avatar = excluded.avatar, ready = false,
    connected = true, left_at = null, joined_at = clock_timestamp(), last_seen = clock_timestamp()
  returning * into me;
  update public.rooms set last_active = clock_timestamp() where id = r.id;
  perform private.bump(r.id);
  perform private.tick(r.id);
  return private.ok(me.id);
end $$;

-- บอกว่ายังอยู่ + ขอสถานะถ้ามีอะไรเปลี่ยน
create or replace function public.sync(p_version bigint default -1) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me public.room_players; v bigint;
begin
  me := private.enter();
  if me.id is null then return private.no_room(); end if;
  perform private.tick(me.room_id);
  select version into v from public.room_pulse where room_id = me.room_id;
  if v = p_version then
    return jsonb_build_object('ok', true, 'server_now', private.ms(clock_timestamp()));
  end if;
  return private.ok(me.id);
end $$;

-- หมดเวลาแล้ว ขอเปลี่ยนช่วง: เซิร์ฟเวอร์เช็กเวลาเองใน tick() ถ้ายังไม่ถึงเวลาหรือเปลี่ยนไปแล้วจะไม่เกิดอะไรขึ้น
create or replace function public.advance_phase(p_seq int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me public.room_players;
begin
  me := private.enter();
  if me.id is null then return private.no_room(); end if;
  if (select phase_seq from public.rooms where id = me.room_id) = p_seq then
    perform private.tick(me.room_id);
  end if;
  return private.ok(me.id);
end $$;

create or replace function public.leave_room() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me public.room_players;
begin
  me := private.enter();
  if me.id is not null then perform private.leave(me.id, false); end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.set_ready(p_on boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me public.room_players;
begin
  me := private.enter();
  if me.id is null then return private.no_room(); end if;
  update public.room_players set ready = coalesce(p_on, false)
  where id = me.id and (select phase from public.rooms where id = me.room_id) = 'lobby';
  perform private.bump(me.room_id);
  return private.ok(me.id);
end $$;

create or replace function public.update_settings(p_minutes int, p_place_ids int[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me public.room_players; r public.rooms; ids smallint[];
begin
  me := private.enter();
  if me.id is null then return private.no_room(); end if;
  perform private.tick(me.room_id);
  select * into r from public.rooms where id = me.room_id;
  if r.host_id <> me.id  then return private.err('not_host'); end if;
  if r.phase <> 'lobby'  then return private.err('wrong_phase'); end if;
  if p_minutes is null or p_minutes not in (3,5,8,10) then return private.err('bad_input'); end if;
  select array_agg(id order by id) into ids from public.places where id = any(p_place_ids);
  if coalesce(cardinality(ids), 0) < 6 then return private.err('few_places'); end if;
  update public.rooms set minutes = p_minutes, place_ids = ids where id = r.id;
  perform private.bump(r.id);
  return private.ok(me.id);
end $$;

create or replace function public.kick_player(p_player uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me public.room_players; r public.rooms;
begin
  me := private.enter();
  if me.id is null then return private.no_room(); end if;
  perform private.tick(me.room_id);
  select * into r from public.rooms where id = me.room_id;
  if r.host_id <> me.id then return private.err('not_host'); end if;
  if r.phase <> 'lobby' then return private.err('wrong_phase'); end if;
  if p_player <> me.id and exists (select 1 from public.room_players
      where id = p_player and room_id = r.id and left_at is null) then
    perform private.leave(p_player, true);
  end if;
  return private.ok(me.id);
end $$;

-- เริ่มจากล็อบบี้ (ทุกคนต้องพร้อม) หรือ "เล่นอีกรอบ" จากหน้าสรุป
create or replace function public.start_game() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me public.room_players; r public.rooms; n int; waiting int;
begin
  me := private.enter();
  if me.id is null then return private.no_room(); end if;
  perform private.tick(me.room_id);
  select * into r from public.rooms where id = me.room_id;
  if r.host_id <> me.id then return private.err('not_host'); end if;
  if r.phase not in ('lobby', 'result') then return private.ok(me.id); end if;  -- กดซ้ำ ไม่มีผลซ้ำ
  select count(*), count(*) filter (where not ready and id <> me.id) into n, waiting
  from public.room_players where room_id = r.id and left_at is null and connected;
  if n < 3 then return private.err('need_three'); end if;
  if r.phase = 'lobby' and waiting > 0 then return private.err('not_all_ready'); end if;
  perform private.deal(r.id);
  return private.ok(me.id);
end $$;

create or replace function public.back_to_lobby() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me public.room_players; r public.rooms;
begin
  me := private.enter();
  if me.id is null then return private.no_room(); end if;
  select * into r from public.rooms where id = me.room_id;
  if r.host_id <> me.id then return private.err('not_host'); end if;
  if r.phase = 'result' then perform private.to_lobby(r.id, null); end if;
  return private.ok(me.id);
end $$;

create or replace function public.ack_role() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me public.room_players;
begin
  me := private.enter();
  if me.id is null then return private.no_room(); end if;
  update public.round_hands set acked = true
  where room_id = me.room_id and player_id = me.id and active and not acked;
  if found then perform private.bump(me.room_id); end if;
  perform private.tick(me.room_id);
  return private.ok(me.id);
end $$;

create or replace function public.ask_player(p_target uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me public.room_players; r public.rooms;
begin
  me := private.enter();
  if me.id is null then return private.no_room(); end if;
  perform private.tick(me.room_id);
  select * into r from public.rooms where id = me.room_id;
  if r.phase <> 'question'     then return private.err('wrong_phase'); end if;
  if r.paused_ms is not null   then return private.err('paused'); end if;
  if r.turn_player <> me.id    then return private.err('not_your_turn'); end if;
  if p_target = me.id or not exists (select 1 from public.round_hands
       where room_id = r.id and player_id = p_target and active) then
    return private.err('bad_input');
  end if;
  if p_target = private.blocked_target(r.id) then return private.err('ask_back'); end if;
  update public.rooms set turn_player = p_target, turn_prev = me.id where id = r.id;
  perform private.bump(r.id);
  return private.ok(me.id);
end $$;

create or replace function public.set_pause(p_on boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me public.room_players; r public.rooms;
begin
  me := private.enter();
  if me.id is null then return private.no_room(); end if;
  perform private.tick(me.room_id);
  select * into r from public.rooms where id = me.room_id;
  if r.host_id <> me.id    then return private.err('not_host'); end if;
  if r.phase <> 'question' then return private.err('wrong_phase'); end if;
  if p_on and r.paused_ms is null then
    update public.rooms set deadline = null,
      paused_ms = greatest(0, private.ms(r.deadline) - private.ms(clock_timestamp())) where id = r.id;
    perform private.bump(r.id);
  elsif not p_on and r.paused_ms is not null then
    update public.rooms set paused_ms = null,
      deadline = clock_timestamp() + make_interval(secs => r.paused_ms / 1000.0) where id = r.id;
    perform private.bump(r.id);
  end if;
  return private.ok(me.id);
end $$;

create or replace function public.set_vote_call(p_on boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me public.room_players; r public.rooms;
begin
  me := private.enter();
  if me.id is null then return private.no_room(); end if;
  perform private.tick(me.room_id);
  select * into r from public.rooms where id = me.room_id;
  if r.phase <> 'question'   then return private.err('wrong_phase'); end if;
  if r.paused_ms is not null then return private.err('paused'); end if;
  update public.round_hands set wants_vote = coalesce(p_on, false)
  where room_id = r.id and player_id = me.id and active and wants_vote is distinct from coalesce(p_on, false);
  if found then perform private.bump(r.id); end if;
  perform private.tick(r.id);
  return private.ok(me.id);
end $$;

create or replace function public.cast_vote(p_target uuid, p_attempt int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me public.room_players; r public.rooms;
begin
  me := private.enter();
  if me.id is null then return private.no_room(); end if;
  perform private.tick(me.room_id);
  select * into r from public.rooms where id = me.room_id;
  if r.phase not in ('vote', 'revote') or p_attempt is distinct from (case r.phase when 'vote' then 1 else 2 end) then
    return private.err('wrong_phase');
  end if;
  if p_target = me.id then return private.err('vote_self'); end if;
  if not exists (select 1 from public.round_hands where room_id = r.id and player_id = me.id and active)
     or not exists (select 1 from public.round_hands where room_id = r.id and player_id = p_target and active)
     or (r.phase = 'revote' and p_target <> all (r.candidates)) then
    return private.err('bad_input');
  end if;
  insert into private.votes (room_id, attempt, voter_id, target_id)
  values (r.id, p_attempt, me.id, p_target) on conflict do nothing;
  if found then perform private.bump(r.id); end if;
  perform private.tick(r.id);
  return private.ok(me.id);
end $$;

create or replace function public.guess_place(p_place int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me public.room_players; r public.rooms; s private.rounds; hit boolean;
begin
  me := private.enter();
  if me.id is null then return private.no_room(); end if;
  perform private.tick(me.room_id);
  select * into r from public.rooms where id = me.room_id;
  if r.phase not in ('question', 'last_guess') then return private.err('wrong_phase'); end if;
  if r.paused_ms is not null then return private.err('paused'); end if;
  select * into s from private.rounds where room_id = r.id;
  if s.spy_id <> me.id then return private.err('not_spy'); end if;
  if p_place is null or p_place <> all (r.place_ids) then return private.err('bad_input'); end if;
  hit := p_place = s.place_id;
  update private.rounds set guess_id = p_place where room_id = r.id;
  if r.phase = 'question' then           -- ทายกลางเกม: แพ้ชนะตัดสินที่คำทาย
    perform private.settle(r.id, case when hit then 'spy' else 'villagers' end,
      case when hit then 'guess_right' else 'guess_wrong' end, 'guess');
  else                                   -- ทายหลังรู้ผลโหวต: ผลแพ้ชนะไม่เปลี่ยน
    perform private.set_phase(r.id, 'suspense', 'last_guess', 3);
  end if;
  return private.ok(me.id);
end $$;

-- ------------------------------------------------------------------ สิทธิ์
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_member(uuid) to authenticated;

do $$
declare f text;
begin
  foreach f in array array[
    'list_places()', 'create_room(text)', 'join_room(text,text)', 'sync(bigint)', 'advance_phase(int)',
    'leave_room()', 'set_ready(boolean)', 'update_settings(int,int[])', 'kick_player(uuid)', 'start_game()',
    'back_to_lobby()', 'ack_role()', 'ask_player(uuid)', 'set_pause(boolean)', 'set_vote_call(boolean)',
    'cast_vote(uuid,int)', 'guess_place(int)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

commit;
