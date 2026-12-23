-- ลบทุกอย่างของเกมออกจากฐานข้อมูล ใช้เมื่ออยากรัน migration ใหม่ตั้งแต่ต้น
-- ระวัง: ห้องและคะแนนทั้งหมดจะหายไป (ไม่แตะตารางอื่นหรือบัญชีผู้ใช้)
do $$ begin perform cron.unschedule('nian-cleanup'); exception when others then null; end $$;
drop table if exists public.room_pulse, public.round_hands, public.room_players, public.rooms, public.places cascade;
drop function if exists public.list_places(), public.create_room(text), public.join_room(text, text), public.sync(bigint),
  public.advance_phase(int), public.leave_room(), public.set_ready(boolean), public.update_settings(int, int[]),
  public.kick_player(uuid), public.start_game(), public.back_to_lobby(), public.ack_role(), public.ask_player(uuid),
  public.set_pause(boolean), public.set_vote_call(boolean), public.cast_vote(uuid, int), public.guess_place(int);
drop schema if exists private cascade;
