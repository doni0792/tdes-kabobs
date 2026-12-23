-- =====================================================================
-- TDES — Migrasi 3: penyelarasan dengan mesin aplikasi TDES (Edge Function "api")
-- Logika bisnis TDES (PIQ, post-test, laporan, WhatsApp) dipindahkan utuh dari versi
-- Apps Script yang sudah teruji. Migrasi ini menyesuaikan struktur tabel agar 100% cocok.
-- =====================================================================

-- 1. Kolom yang dipakai mesin aplikasi
alter table public.users add column if not exists password_hash text,
                         add column if not exists salt text,
                         add column if not exists must_set_password text,
                         add column if not exists failed_count int default 0;
alter table public.learning_material_versions add column if not exists file_id text;
alter table public.weekly_report_snapshots add column if not exists detail_file_id text;
alter table public.module_registry add column if not exists code text;
alter table public.weekly_report_snapshots alter column area_filter type text using array_to_string(area_filter, ',');

-- kolom JSON yang urutan isinya perlu dipertahankan persis
alter table public.assessment_attempts alter column option_order type json using option_order::json,
                                       alter column question_order type json using question_order::json,
                                       alter column violation_log drop default,
                                       alter column violation_log type json using violation_log::json;
alter table public.assessment_attempts alter column violation_log set default '[]'::json;
alter table public.audit_logs alter column detail type json using detail::json;
alter table public.piq_final_report_details alter column data type json using data::json;
alter table public.piq_final_reports alter column config_snapshot type json using config_snapshot::json,
                                     alter column summary type json using summary::json;
alter table public.piq_scoring_configurations alter column config type json using config::json;
alter table public.weekly_report_snapshots alter column filters type json using filters::json,
                                           alter column summary type json using summary::json;

-- id log memakai format teks seperti tabel lain
alter table public.audit_logs alter column id drop identity if exists;
alter table public.audit_logs alter column id type text using id::text;
alter table public.wa_logs alter column id drop identity if exists;
alter table public.wa_logs alter column id type text using id::text;
alter table public.audit_logs alter column id set default public.tdes_id('AUD');
alter table public.wa_logs alter column id set default public.tdes_id('WAL');

-- 2. Urutan baris stabil (mesin aplikasi membaca data sesuai urutan input)
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = t and column_name = '_seq') then
      execute format('alter table public.%I add column _seq bigint generated always as identity', t);
      execute format('create index on public.%I(_seq)', t);
    end if;
  end loop;
end $$;

-- 3. Validasi dijalankan oleh mesin aplikasi → lepas batasan kaku yang tidak dikenalnya
do $$
declare r record;
begin
  -- CHECK constraint
  for r in select conrelid::regclass as tbl, conname from pg_constraint c join pg_namespace n on n.oid = c.connamespace
           where n.nspname = 'public' and c.contype = 'c' loop
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
  end loop;
  -- NOT NULL (kecuali primary key)
  for r in select c.table_name, c.column_name from information_schema.columns c
           where c.table_schema = 'public' and c.is_nullable = 'NO' and c.column_name not in ('id', '_seq')
             and c.table_name in (select tablename from pg_tables where schemaname = 'public') loop
    execute format('alter table public.%I alter column %I drop not null', r.table_name, r.column_name);
  end loop;
end $$;

-- updated_at diatur oleh mesin aplikasi
do $$
declare r record;
begin
  for r in select tgname, tgrelid::regclass as tbl from pg_trigger where tgname like 'touch_%' and not tgisinternal loop
    execute format('drop trigger %I on %s', r.tgname, r.tbl);
  end loop;
end $$;

-- 4. Penyimpanan properti sistem (pengganti Script Properties: token Wablas, dsb.)
--    RLS aktif tanpa policy → hanya server (service role) yang bisa membaca.
create table if not exists public.app_properties (
  id     text primary key,
  value  text,
  _seq   bigint generated always as identity
);
alter table public.app_properties enable row level security;
revoke all on public.app_properties from anon, authenticated;

-- File laporan (snapshot weekly detail) — pengganti file JSON di Google Drive
create table if not exists public.report_files (
  id          text primary key,
  name        text,
  content     text,
  created_at  timestamptz default now(),
  _seq        bigint generated always as identity
);
alter table public.report_files enable row level security;
revoke all on public.report_files from anon, authenticated;

-- 5. Konfigurasi PIQ & data awal diisi ulang oleh mesin aplikasi (format aslinya)
delete from public.piq_scoring_configurations where id = 'PSC-KABOBS-V1'
  and not exists (select 1 from public.piq_final_reports f where f.config_id = 'PSC-KABOBS-V1');

-- 6. Kunci baris untuk penulisan berurutan (pengganti LockService)
create or replace function public.tdes_lock() returns void
language sql as $$ select pg_advisory_xact_lock(424242); $$;
revoke execute on function public.tdes_lock() from public, anon, authenticated;
