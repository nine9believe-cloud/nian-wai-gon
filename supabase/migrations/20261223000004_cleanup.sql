-- =====================================================================
-- ลบห้องที่ไม่มีการใช้งานเกิน 2 ชั่วโมง ทุก 15 นาที ด้วย pg_cron
-- ถ้าเปิด pg_cron ไม่ได้ เกมยังทำงานปกติ: create_room / join_room จะเก็บกวาดให้เองทุกครั้งที่ถูกเรียก
-- =====================================================================
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('nian-cleanup', '*/15 * * * *', 'select private.cleanup()');
exception when others then
  raise notice 'ข้าม pg_cron: %', sqlerrm;
end $$;
