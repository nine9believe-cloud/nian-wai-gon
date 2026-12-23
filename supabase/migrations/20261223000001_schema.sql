-- =====================================================================
-- เนียนไว้ก่อน : ตาราง + RLS
--
-- หลักการ
--   * schema "private" ไม่ถูกเปิดผ่าน API เลย ใช้เก็บความลับของรอบ (สายลับ สถานที่ ผลโหวต)
--   * ทุกตารางเปิด RLS และถอนสิทธิ์ของ anon / authenticated ทั้งหมดก่อน แล้วค่อยให้คืนเท่าที่จำเป็น
--   * client อ่านตารางตรง ๆ ได้แค่ 2 ตาราง
--       room_pulse   ตัวเลขเวอร์ชันของห้อง (ใช้ปลุก Realtime) ไม่มีข้อมูลเกม
--       round_hands  เฉพาะแถวบทของตัวเอง
--   * client เขียนตารางตรง ๆ ไม่ได้เลย ทุกอย่างผ่านฟังก์ชันในไฟล์ 0002
-- =====================================================================

create schema if not exists private;
revoke all on schema private from public;

-- ---------------------------------------------------------------- สถานที่
create table public.places (
  id   smallint primary key,
  name text not null unique
);

create table private.place_roles (
  place_id smallint not null references public.places(id) on delete cascade,
  slot     smallint not null check (slot between 1 and 10),
  name     text not null,
  primary key (place_id, slot),
  unique (place_id, name)
);

-- ------------------------------------------------------------------- ห้อง
create table public.rooms (
  id           uuid primary key default gen_random_uuid(),
  code         text not null unique check (code ~ '^[CDFGHJKMNPQRTVWXY34679]{4}$'),
  host_id      uuid,                       -- room_players.id
  phase        text not null default 'lobby'
               check (phase in ('lobby','card','question','vote','revote','suspense','last_guess','result')),
  phase_seq    int  not null default 0,    -- เพิ่มทุกครั้งที่เปลี่ยนช่วง กันคำขอซ้ำ
  phase_cause  text,                       -- เหตุผลที่เปิดเผยได้ เช่น time / call / guess / votes
  deadline     timestamptz,                -- เวลาสิ้นสุดของช่วง เซิร์ฟเวอร์เป็นคนกำหนด
  paused_ms    int,                        -- เวลาที่เหลือตอนกดหยุด (null = ไม่ได้หยุด)
  minutes      smallint not null default 8 check (minutes in (3,5,8,10)),
  place_ids    smallint[] not null check (cardinality(place_ids) >= 6),
  round_no     int not null default 0,
  turn_player  uuid,
  turn_prev    uuid,                       -- คนที่เพิ่งถามคนที่ถือตาอยู่ ห้ามถามย้อน
  candidates   uuid[],                     -- คนที่เสมอกันในการโหวตรอบสอง
  notice       text,                       -- เช่น cancelled_spy / cancelled_few
  created_at   timestamptz not null default now(),
  last_active  timestamptz not null default now()
);
create index rooms_last_active_idx on public.rooms (last_active);

create table public.room_players (
  id         uuid primary key default gen_random_uuid(),  -- id สาธารณะ ไม่ใช่ auth uid
  room_id    uuid not null references public.rooms(id) on delete cascade,
  user_id    uuid not null,
  name       text not null check (char_length(name) between 1 and 20),
  name_key   text not null,                               -- ชื่อที่ปรับรูปแล้ว ใช้เทียบซ้ำ
  avatar     smallint not null check (avatar between 0 and 9),
  ready      boolean not null default false,
  connected  boolean not null default true,
  score      int not null default 0,
  joined_at  timestamptz not null default clock_timestamp(),
  last_seen  timestamptz not null default clock_timestamp(),
  left_at    timestamptz,
  kicked     boolean not null default false,
  unique (room_id, user_id)
);
create unique index room_players_one_room  on public.room_players (user_id)           where left_at is null;
create unique index room_players_name_uniq on public.room_players (room_id, name_key) where left_at is null;
create unique index room_players_avatar_uq on public.room_players (room_id, avatar)   where left_at is null;

-- ตัวเลขเวอร์ชัน: ทุกครั้งที่ห้องเปลี่ยน เลขนี้จะเพิ่ม แล้ว client ค่อยมาขอสถานะของตัวเอง
create table public.room_pulse (
  room_id uuid primary key references public.rooms(id) on delete cascade,
  version bigint not null default 1
);

-- ------------------------------------------------------- บทของแต่ละคนในรอบ
create table public.round_hands (
  room_id    uuid not null references public.rooms(id) on delete cascade,
  player_id  uuid not null references public.room_players(id) on delete cascade,
  user_id    uuid not null,
  name       text not null,              -- สำเนาชื่อ ใช้ในหน้าสรุปแม้เจ้าตัวออกไปแล้ว
  avatar     smallint not null,
  is_spy     boolean not null,
  place_name text,                       -- null เมื่อเป็นสายลับ
  role_name  text,                       -- null เมื่อเป็นสายลับ
  acked      boolean not null default false,
  wants_vote boolean not null default false,
  active     boolean not null default true,
  primary key (room_id, player_id),
  check (not is_spy or (place_name is null and role_name is null))
);

-- --------------------------------------------------------- ความลับของรอบ
create table private.rounds (
  room_id     uuid primary key references public.rooms(id) on delete cascade,
  place_id    smallint not null,
  spy_id      uuid not null,
  accused_id  uuid,
  guess_id    smallint,
  winner      text check (winner in ('spy','villagers')),
  reason      text,
  gains       jsonb not null default '{}'
);

create table private.votes (
  room_id   uuid not null references public.rooms(id) on delete cascade,
  attempt   smallint not null check (attempt in (1,2)),
  voter_id  uuid not null,
  target_id uuid not null,
  primary key (room_id, attempt, voter_id),
  check (voter_id <> target_id)
);

-- รหัสห้องที่หมดอายุ เก็บไว้บอกผู้เล่นว่า "หมดอายุ" แทน "รหัสผิด"
create table private.expired_codes (
  code       text primary key,
  expired_at timestamptz not null default now()
);

-- จำกัดจำนวนครั้ง
create table private.hits (
  kind text not null,
  key  text not null,
  at   timestamptz not null default clock_timestamp()
);
create index hits_idx on private.hits (kind, key, at);

-- -------------------------------------------------------------------- RLS
alter table public.places         enable row level security;
alter table public.rooms          enable row level security;
alter table public.room_players   enable row level security;
alter table public.room_pulse     enable row level security;
alter table public.round_hands    enable row level security;
alter table private.place_roles   enable row level security;
alter table private.rounds        enable row level security;
alter table private.votes         enable row level security;
alter table private.expired_codes enable row level security;
alter table private.hits          enable row level security;

revoke all on public.places, public.rooms, public.room_players, public.room_pulse, public.round_hands
  from public, anon, authenticated;
revoke all on all tables in schema private from public, anon, authenticated;

-- ใช้ใน policy ของ room_pulse เท่านั้น บอกได้แค่ว่า "ฉัน" อยู่ในห้องนี้ไหม
create function private.is_member(p_room uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.room_players
    where room_id = p_room and user_id = (select auth.uid()) and left_at is null
  );
$$;
revoke all on function private.is_member(uuid) from public;
grant usage on schema private to authenticated;
grant execute on function private.is_member(uuid) to authenticated;

grant select on public.room_pulse  to authenticated;
grant select on public.round_hands to authenticated;

create policy room_pulse_members_only
  on public.room_pulse for select to authenticated
  using (private.is_member(room_id));

create policy round_hands_own_row_only
  on public.round_hands for select to authenticated
  using (user_id = (select auth.uid()));

-- ส่งเฉพาะ room_pulse ผ่าน Realtime
do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
  alter publication supabase_realtime add table public.room_pulse;
end $$;
