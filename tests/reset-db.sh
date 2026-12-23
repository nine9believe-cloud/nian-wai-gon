#!/bin/sh
# สร้างฐานข้อมูลทดสอบใหม่จาก migration จริงทุกไฟล์
set -e
cd "$(dirname "$0")/.."
export PGHOST=${PGHOST:-/tmp} PGPORT=${PGPORT:-5499} PGUSER=${PGUSER:-postgres}
psql -q -d postgres -c 'drop database if exists nian with (force)' -c 'create database nian'
for f in tests/supabase-shim.sql supabase/migrations/*.sql; do psql -q -v ON_ERROR_STOP=1 -d nian -f "$f"; done
