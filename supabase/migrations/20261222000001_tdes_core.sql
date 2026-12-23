-- =====================================================================
-- TDES — Talent Development Enterprise System (Kabobs)
-- Migrasi 1: skema inti, keamanan (RLS), storage, data awal
-- Jalankan sekali di Supabase → SQL Editor → New query → Run.
-- Aman dijalankan ulang? TIDAK (pakai project kosong). Untuk perubahan berikutnya
-- akan ada file migrasi bernomor berikutnya.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 0. Utilitas
-- ---------------------------------------------------------------------
create or replace function public.tdes_id(prefix text) returns text
language sql volatile as $$
  select upper(prefix) || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
$$;

create or replace function public.tg_touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- =====================================================================
-- 1. ENTERPRISE CORE
-- =====================================================================
create table public.organizations (
  id          text primary key default public.tdes_id('ORG'),
  name        text not null,
  created_at  timestamptz not null default now()
);

create table public.departments (
  id          text primary key default public.tdes_id('DEP'),
  org_id      text references public.organizations(id),
  name        text not null,
  status      text not null default 'ACTIVE' check (status in ('ACTIVE','INACTIVE')),
  created_at  timestamptz not null default now()
);

create table public.areas (
  id            text primary key default public.tdes_id('AREA'),
  org_id        text references public.organizations(id),
  name          text not null unique,
  manager_name  text,
  status        text not null default 'ACTIVE' check (status in ('ACTIVE','INACTIVE')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.outlets (
  id            text primary key default public.tdes_id('OUT'),
  area_id       text references public.areas(id),
  name          text not null unique,
  category      text,
  manager_name  text,
  status        text not null default 'ACTIVE' check (status in ('ACTIVE','INACTIVE')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index on public.outlets(area_id);

create table public.positions (
  id              text primary key default public.tdes_id('POS'),
  name            text not null unique,
  category        text,
  employee_group  text,
  sl_category     text check (sl_category in ('CREW','LEADER','NONE','UNCLASSIFIED')),
  access_role     text,
  status          text not null default 'ACTIVE',
  created_at      timestamptz not null default now()
);

-- id karyawan = NIK
create table public.employees (
  id                 text primary key,
  name               text not null,
  position_id        text references public.positions(id),
  department_id      text references public.departments(id),
  area_id            text references public.areas(id),
  outlet_id          text references public.outlets(id),
  employment_status  text not null default 'ACTIVE' check (employment_status in ('ACTIVE','INACTIVE')),
  gender             text,
  join_date          date,
  phone              text,
  note               text,
  source             text,
  data_label         text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index on public.employees(area_id);
create index on public.employees(outlet_id);
create index on public.employees(employment_status);

create table public.employee_placement_history (
  id              text primary key default public.tdes_id('EPH'),
  employee_id     text not null references public.employees(id),
  change_type     text not null,
  area_id         text, outlet_id text, position_id text, department_id text,
  effective_date  date not null default current_date,
  end_date        date,
  note            text,
  created_by      text,
  created_at      timestamptz not null default now()
);
create index on public.employee_placement_history(employee_id);

-- Akun aplikasi. Password TIDAK disimpan di sini: dikelola Supabase Auth (auth.users).
create table public.users (
  id                 text primary key default public.tdes_id('USR'),
  auth_id            uuid unique references auth.users(id) on delete set null,
  employee_id        text unique references public.employees(id),
  username           text not null unique,
  activation_code    text,
  status             text not null default 'ACTIVE' check (status in ('ACTIVE','INACTIVE','LOCKED')),
  activated_at       timestamptz,
  last_login         timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create table public.roles (
  id           text primary key,
  name         text not null,
  description  text,
  permissions  text[] not null default '{}',
  is_future    boolean not null default false,
  scope_hint   text not null default 'ALL'
);

create table public.permissions (
  id           text primary key,
  description  text,
  module       text
);

create table public.user_role_assignments (
  id          text primary key default public.tdes_id('URA'),
  user_id     text not null references public.users(id) on delete cascade,
  role_id     text not null references public.roles(id),
  scope_type  text not null check (scope_type in ('ALL','AREA','OUTLET','OWN_OUTLET','SELF')),
  scope_ids   text[] not null default '{}',
  auto        boolean not null default false,
  created_by  text,
  created_at  timestamptz not null default now(),
  unique (user_id, role_id)
);
create index on public.user_role_assignments(user_id);

-- =====================================================================
-- 2. LEARNING CORE
-- =====================================================================
create table public.learning_programs (
  id            text primary key default public.tdes_id('PRG'),
  program_type  text not null default 'SELF_LEARNING',
  name          text not null,
  description   text,
  status        text not null default 'DRAFT',
  created_by    text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.learning_program_periods (
  id          text primary key default public.tdes_id('PER'),
  program_id  text not null references public.learning_programs(id) on delete cascade,
  year        int not null,
  month       int not null check (month between 1 and 12),
  start_date  date not null,
  end_date    date not null,
  created_at  timestamptz not null default now()
);
create index on public.learning_program_periods(program_id);

create table public.learning_materials (
  id                  text primary key default public.tdes_id('MAT'),
  code                text unique,
  name                text not null,
  category            text,
  target_position     text default 'ALL',
  objective           text,
  description         text,
  content_type        text,
  current_version_id  text,
  status              text not null default 'DRAFT',
  created_by          text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- storage_path: lokasi file di bucket "materials" (Supabase Storage); url: untuk konten LINK
create table public.learning_material_versions (
  id            text primary key default public.tdes_id('MV'),
  material_id   text not null references public.learning_materials(id) on delete cascade,
  version_no    int not null,
  content_type  text,
  storage_path  text,
  url           text,
  file_name     text,
  mime          text,
  size_bytes    bigint,
  notes         text,
  created_by    text,
  created_at    timestamptz not null default now(),
  unique (material_id, version_no)
);

create table public.learning_assignments (
  id                   text primary key default public.tdes_id('ASG'),
  program_id           text not null references public.learning_programs(id),
  participant_id       text,
  employee_id          text not null references public.employees(id),
  slot                 text not null,
  material_id          text references public.learning_materials(id),
  material_version_id  text,
  assessment_id        text,
  deadline             timestamptz,
  status               text not null default 'ACTIVE',
  created_at           timestamptz not null default now()
);
create index on public.learning_assignments(program_id, employee_id);
create index on public.learning_assignments(employee_id);

create table public.learning_activities (
  id             text primary key default public.tdes_id('ACT'),
  assignment_id  text references public.learning_assignments(id),
  employee_id    text references public.employees(id),
  program_id     text,
  material_id    text,
  action         text not null,
  seconds        int,
  at             timestamptz not null default now()
);
create index on public.learning_activities(assignment_id);

create table public.learning_completions (
  id             text primary key default public.tdes_id('CMP'),
  assignment_id  text unique references public.learning_assignments(id),
  employee_id    text references public.employees(id),
  program_id     text,
  material_id    text,
  read_at        timestamptz,
  read_method    text,
  updated_at     timestamptz not null default now()
);
create index on public.learning_completions(program_id, employee_id);

-- =====================================================================
-- 3. ASSESSMENT CORE
-- =====================================================================
create table public.assessments (
  id                     text primary key default public.tdes_id('TST'),
  title                  text not null,
  material_id            text references public.learning_materials(id),
  context                text default 'SELF_LEARNING',
  num_questions          int,
  time_limit_min         int,
  passing_grade          numeric,
  max_attempts           int not null default 1,
  randomize_q            boolean not null default true,
  randomize_a            boolean not null default true,
  result_visibility      text not null default 'HIDDEN',
  retake_policy          text,
  status                 text not null default 'DRAFT',
  version                int not null default 1,
  anti_cheat             boolean not null default true,
  max_violations         int not null default 3,
  answer_key_visibility  text not null default 'HIDDEN',
  created_by             text,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

create table public.assessment_questions (
  id             text primary key default public.tdes_id('Q'),
  assessment_id  text not null references public.assessments(id) on delete cascade,
  text           text not null,
  weight         numeric not null default 1,
  sort           int not null default 0,
  status         text not null default 'ACTIVE',
  created_at     timestamptz not null default now()
);
create index on public.assessment_questions(assessment_id);

create table public.assessment_question_options (
  id           text primary key default public.tdes_id('OPT'),
  question_id  text not null references public.assessment_questions(id) on delete cascade,
  text         text not null,
  is_correct   boolean not null default false,
  sort         int not null default 0
);
create index on public.assessment_question_options(question_id);

create table public.assessment_attempts (
  id              text primary key default public.tdes_id('ATT'),
  assessment_id   text not null references public.assessments(id),
  employee_id     text not null references public.employees(id),
  program_id      text,
  material_id     text,
  attempt_no      int not null,
  started_at      timestamptz not null default now(),
  deadline_at     timestamptz,
  submitted_at    timestamptz,
  question_order  jsonb,
  option_order    jsonb,
  status          text not null default 'IN_PROGRESS',
  source          text not null default 'SYSTEM',
  external_ref    text,
  violations      int not null default 0,
  violation_log   jsonb not null default '[]'
);
create index on public.assessment_attempts(employee_id, assessment_id);
create index on public.assessment_attempts(program_id);

create table public.assessment_answers (
  id           text primary key default public.tdes_id('ANS'),
  attempt_id   text not null references public.assessment_attempts(id) on delete cascade,
  question_id  text not null,
  option_id    text,
  is_correct   boolean,
  weight       numeric
);
create index on public.assessment_answers(attempt_id);

create table public.assessment_results (
  id                 text primary key default public.tdes_id('RES'),
  attempt_id         text references public.assessment_attempts(id),
  assessment_id      text references public.assessments(id),
  employee_id        text not null references public.employees(id),
  program_id         text,
  material_id        text,
  attempt_no         int,
  score              numeric,
  max_score          numeric,
  score_pct          numeric,
  completion_status  text,
  passing_status     text,
  submitted_at       timestamptz,
  source             text not null default 'SYSTEM',
  external_ref       text,
  created_at         timestamptz not null default now()
);
create index on public.assessment_results(program_id, employee_id);
create index on public.assessment_results(employee_id);

-- =====================================================================
-- 4. SELF LEARNING (PIQ)
-- =====================================================================
create table public.self_learning_programs (
  id                  text primary key default public.tdes_id('SLP'),
  program_id          text not null unique references public.learning_programs(id) on delete cascade,
  period_id           text references public.learning_program_periods(id),
  target_participant  text default 'CREW_LEADER',
  publication_status  text not null default 'DRAFT',
  published_at        timestamptz, published_by text,
  closed_at           timestamptz, closed_by text,
  revision            int not null default 0,
  created_at          timestamptz not null default now()
);

create table public.self_learning_program_materials (
  id                   text primary key default public.tdes_id('SPM'),
  program_id           text not null references public.learning_programs(id) on delete cascade,
  slot                 text not null,
  target               text not null default 'ALL',
  material_id          text references public.learning_materials(id),
  material_version_id  text,
  assessment_id        text references public.assessments(id),
  revision             int not null default 0,
  status               text not null default 'ACTIVE',
  revision_note        text,
  created_by           text,
  created_at           timestamptz not null default now()
);
create index on public.self_learning_program_materials(program_id);

create table public.self_learning_participants (
  id              text primary key default public.tdes_id('SLPT'),
  program_id      text not null references public.learning_programs(id) on delete cascade,
  employee_id     text not null references public.employees(id),
  category        text,
  position_id     text, outlet_id text, area_id text,
  required_count  int,
  status          text not null default 'ACTIVE',
  added_at        timestamptz not null default now(),
  unique (program_id, employee_id)
);
create index on public.self_learning_participants(program_id, area_id);

create table public.self_learning_progress (
  id              text primary key default public.tdes_id('SLG'),
  program_id      text not null references public.learning_programs(id) on delete cascade,
  employee_id     text not null references public.employees(id),
  done_count      int not null default 0,
  required_count  int not null default 0,
  progress_pct    numeric not null default 0,
  status          text not null default 'NOT_STARTED',
  updated_at      timestamptz not null default now(),
  unique (program_id, employee_id)
);

-- =====================================================================
-- 5. REPORTING
-- =====================================================================
create table public.weekly_report_snapshots (
  id              text primary key default public.tdes_id('WRS'),
  program_id      text references public.learning_programs(id),
  cutoff_at       timestamptz,
  area_filter     text[],
  filters         jsonb,
  generated_by    text,
  generated_at    timestamptz not null default now(),
  summary         jsonb,
  detail_path     text,
  note            text
);

create table public.piq_scoring_configurations (
  id            text primary key default public.tdes_id('PSC'),
  version       text not null unique,
  name          text not null,
  config        jsonb not null,
  status        text not null default 'DRAFT',
  created_by    text,
  created_at    timestamptz not null default now(),
  activated_by  text,
  activated_at  timestamptz
);

create table public.piq_final_reports (
  id               text primary key default public.tdes_id('PFR'),
  program_id       text references public.learning_programs(id),
  config_id        text references public.piq_scoring_configurations(id),
  config_version   text,
  config_snapshot  jsonb,
  status           text not null default 'GENERATED',
  generated_by     text, generated_at timestamptz not null default now(),
  finalized_by     text, finalized_at timestamptz,
  summary          jsonb,
  revision_of      text,
  revision_note    text
);

create table public.piq_final_report_details (
  id              text primary key default public.tdes_id('PFD'),
  report_id       text not null references public.piq_final_reports(id) on delete cascade,
  level           text not null check (level in ('EMPLOYEE','OUTLET','AREA')),
  area_id         text, outlet_id text, employee_id text,
  crew_avg        numeric, leader_avg numeric, outlet_score numeric,
  completion_pct  numeric,
  final_grade     text,
  data            jsonb
);
create index on public.piq_final_report_details(report_id, level);

-- =====================================================================
-- 6. ENTERPRISE SERVICES
-- =====================================================================
create table public.audit_logs (
  id           bigint generated always as identity primary key,
  at           timestamptz not null default now(),
  user_id      text,
  employee_id  text,
  action       text not null,
  entity       text,
  entity_id    text,
  detail       jsonb
);
create index on public.audit_logs(at desc);

create table public.system_settings (
  id           text primary key,
  value        text,
  "group"      text,
  description  text,
  updated_by   text,
  updated_at   timestamptz not null default now()
);

create table public.module_registry (
  id           text primary key,
  name         text not null,
  group_no     text, group_name text,
  route        text,
  status       text not null,
  phase        text,
  sort         int,
  description  text,
  icon         text
);

create table public.import_logs (
  id           text primary key default public.tdes_id('IMP'),
  import_type  text, source text,
  at           timestamptz not null default now(),
  "by"         text,
  total int, inserted int, updated int, skipped int,
  detail       jsonb
);

-- =====================================================================
-- 7. WHATSAPP
-- =====================================================================
create table public.wa_recipients (
  id          text primary key default public.tdes_id('WAR'),
  name        text not null,
  type        text not null check (type in ('GROUP','PERSONAL')),
  target      text not null,
  scope_type  text not null check (scope_type in ('ALL','AREA')),
  scope_id    text,
  purposes    text[] not null default '{WEEKLY,FINAL}',
  status      text not null default 'ACTIVE',
  created_by  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.wa_schedules (
  id             text primary key default public.tdes_id('WAS'),
  name           text not null,
  report         text not null,
  mode           text not null,
  day            text not null,
  time           text not null,
  status         text not null default 'INACTIVE',
  save_snapshot  boolean not null default false,
  last_run       timestamptz,
  last_result    text,
  created_by     text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table public.wa_logs (
  id           bigint generated always as identity primary key,
  at           timestamptz not null default now(),
  batch_id     text, report text, mode text,
  target_name  text, target text,
  is_group     boolean,
  chars        int,
  status       text,
  response     text,
  "by"         text
);
create index on public.wa_logs(batch_id);

-- updated_at otomatis
do $$
declare t text;
begin
  foreach t in array array['areas','outlets','employees','users','learning_programs','learning_materials',
                           'learning_completions','assessments','self_learning_progress','system_settings',
                           'wa_recipients','wa_schedules']
  loop
    execute format('create trigger touch_%1$s before update on public.%1$I for each row execute function public.tg_touch_updated_at()', t);
  end loop;
end $$;

-- =====================================================================
-- 8. FUNGSI KEAMANAN (dipakai RLS)
--    Semua SECURITY DEFINER + search_path tetap agar tidak bisa dibajak.
-- =====================================================================

-- user TDES yang sedang login (null jika akun/karyawan nonaktif → otomatis tidak bisa akses apa pun)
create or replace function public.app_user_id() returns text
language sql stable security definer set search_path = public as $$
  select u.id
  from users u
  left join employees e on e.id = u.employee_id
  where u.auth_id = auth.uid()
    and u.status = 'ACTIVE'
    and (u.employee_id is null or e.employment_status = 'ACTIVE')
  limit 1;
$$;

create or replace function public.my_employee_id() returns text
language sql stable security definer set search_path = public as $$
  select u.employee_id from users u where u.id = public.app_user_id();
$$;

create or replace function public.my_permissions() returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(distinct p), '{}')
  from user_role_assignments a
  join roles r on r.id = a.role_id and not r.is_future
  cross join lateral unnest(r.permissions) p
  where a.user_id = public.app_user_id();
$$;

create or replace function public.has_perm(perm text) returns boolean
language sql stable security definer set search_path = public as $$
  select '*' = any(m) or perm = any(m) from (select public.my_permissions() m) x;
$$;

-- Scope data: ALL, atau daftar area / outlet yang boleh dilihat (untuk role pemantau)
create or replace function public.scope_all() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from user_role_assignments a join roles r on r.id = a.role_id
    where a.user_id = public.app_user_id() and a.scope_type = 'ALL' and not r.is_future
      and r.permissions <> '{learn.participate}');
$$;

create or replace function public.scope_area_ids() returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(distinct s), '{}')
  from user_role_assignments a cross join lateral unnest(a.scope_ids) s
  where a.user_id = public.app_user_id() and a.scope_type = 'AREA';
$$;

create or replace function public.scope_outlet_ids() returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(distinct o), '{}') from (
    select unnest(a.scope_ids) o from user_role_assignments a
     where a.user_id = public.app_user_id() and a.scope_type = 'OUTLET'
    union all
    select e.outlet_id from user_role_assignments a
      join users u on u.id = a.user_id join employees e on e.id = u.employee_id
     where a.user_id = public.app_user_id() and a.scope_type = 'OWN_OUTLET'
  ) x where o is not null;
$$;

create or replace function public.in_scope(p_area text, p_outlet text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.scope_all()
      or (p_area is not null and p_area = any(public.scope_area_ids()))
      or (p_outlet is not null and p_outlet = any(public.scope_outlet_ids()));
$$;

create or replace function public.can_see_employee(p_emp text) returns boolean
language sql stable security definer set search_path = public as $$
  select p_emp = public.my_employee_id()
      or exists (select 1 from employees e where e.id = p_emp and public.in_scope(e.area_id, e.outlet_id));
$$;

-- Audit dari fungsi server
create or replace function public.audit(p_action text, p_entity text, p_entity_id text, p_detail jsonb)
returns void language sql security definer set search_path = public as $$
  insert into audit_logs(user_id, employee_id, action, entity, entity_id, detail)
  values (coalesce(public.app_user_id(), 'SYSTEM'), public.my_employee_id(), p_action, p_entity, p_entity_id, p_detail);
$$;

-- fungsi internal: jangan bisa dipanggil langsung dari browser
revoke execute on function public.audit(text, text, text, jsonb) from public, anon, authenticated;

-- =====================================================================
-- 9. ROW LEVEL SECURITY
--    Prinsip: anon (belum login) tidak bisa membaca apa pun.
--    Peserta hanya melihat datanya sendiri. Soal & kunci jawaban tidak pernah
--    bisa dibaca langsung oleh peserta (hanya lewat fungsi server).
-- =====================================================================
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;

-- Helper membuat policy baca & tulis
-- (ditulis eksplisit agar mudah diaudit)

-- Data referensi: semua user aktif boleh baca
create policy ref_read on public.organizations   for select to authenticated using (public.app_user_id() is not null);
create policy ref_read on public.departments     for select to authenticated using (public.app_user_id() is not null);
create policy ref_read on public.areas           for select to authenticated using (public.app_user_id() is not null);
create policy ref_read on public.outlets         for select to authenticated using (public.app_user_id() is not null);
create policy ref_read on public.positions       for select to authenticated using (public.app_user_id() is not null);
create policy ref_read on public.roles           for select to authenticated using (public.app_user_id() is not null);
create policy ref_read on public.permissions     for select to authenticated using (public.app_user_id() is not null);
create policy ref_read on public.module_registry for select to authenticated using (public.app_user_id() is not null);
create policy ref_read on public.system_settings for select to authenticated using (public.app_user_id() is not null);

create policy org_write on public.organizations for all to authenticated using (public.has_perm('org.manage')) with check (public.has_perm('org.manage'));
create policy org_write on public.departments   for all to authenticated using (public.has_perm('org.manage')) with check (public.has_perm('org.manage'));
create policy org_write on public.areas         for all to authenticated using (public.has_perm('org.manage')) with check (public.has_perm('org.manage'));
create policy org_write on public.outlets       for all to authenticated using (public.has_perm('org.manage')) with check (public.has_perm('org.manage'));
create policy org_write on public.positions     for all to authenticated using (public.has_perm('org.manage')) with check (public.has_perm('org.manage'));
create policy cfg_write on public.module_registry for all to authenticated using (public.has_perm('sys.config')) with check (public.has_perm('sys.config'));
create policy cfg_write on public.system_settings for all to authenticated using (public.has_perm('sys.config')) with check (public.has_perm('sys.config'));
create policy cfg_write on public.roles           for all to authenticated using (public.has_perm('sys.users')) with check (public.has_perm('sys.users'));

-- Karyawan
create policy emp_read on public.employees for select to authenticated
  using (id = public.my_employee_id() or (public.has_perm('emp.view') and public.in_scope(area_id, outlet_id)));
create policy emp_write on public.employees for all to authenticated
  using (public.has_perm('emp.manage')) with check (public.has_perm('emp.manage'));
create policy eph_read on public.employee_placement_history for select to authenticated
  using (public.has_perm('history.view') and public.can_see_employee(employee_id));
create policy eph_write on public.employee_placement_history for all to authenticated
  using (public.has_perm('emp.manage')) with check (public.has_perm('emp.manage'));

-- Akun & role: diri sendiri, atau admin user
create policy usr_read on public.users for select to authenticated
  using (auth_id = auth.uid() or public.has_perm('sys.users'));
create policy usr_write on public.users for all to authenticated
  using (public.has_perm('sys.users')) with check (public.has_perm('sys.users'));
-- kode aktivasi tidak boleh terbaca lewat API oleh siapa pun selain service role
revoke select on public.users from authenticated;
grant select (id, auth_id, employee_id, username, status, activated_at, last_login, created_at, updated_at) on public.users to authenticated;
create policy ura_read on public.user_role_assignments for select to authenticated
  using (user_id = public.app_user_id() or public.has_perm('sys.users'));
create policy ura_write on public.user_role_assignments for all to authenticated
  using (public.has_perm('sys.users')) with check (public.has_perm('sys.users'));

-- Program & materi: semua user aktif boleh baca, kelola sesuai izin
create policy lp_read  on public.learning_programs for select to authenticated using (public.app_user_id() is not null);
create policy lp_write on public.learning_programs for all to authenticated using (public.has_perm('sl.program')) with check (public.has_perm('sl.program'));
create policy lpp_read  on public.learning_program_periods for select to authenticated using (public.app_user_id() is not null);
create policy lpp_write on public.learning_program_periods for all to authenticated using (public.has_perm('sl.program')) with check (public.has_perm('sl.program'));
create policy slp_read  on public.self_learning_programs for select to authenticated using (public.app_user_id() is not null);
create policy slp_write on public.self_learning_programs for all to authenticated using (public.has_perm('sl.program')) with check (public.has_perm('sl.program'));
create policy spm_read  on public.self_learning_program_materials for select to authenticated using (public.app_user_id() is not null);
create policy spm_write on public.self_learning_program_materials for all to authenticated using (public.has_perm('sl.program')) with check (public.has_perm('sl.program'));
create policy mat_read  on public.learning_materials for select to authenticated using (public.app_user_id() is not null);
create policy mat_write on public.learning_materials for all to authenticated using (public.has_perm('sl.content')) with check (public.has_perm('sl.content'));
create policy mv_read  on public.learning_material_versions for select to authenticated using (public.app_user_id() is not null);
create policy mv_write on public.learning_material_versions for all to authenticated using (public.has_perm('sl.content')) with check (public.has_perm('sl.content'));

-- Data per karyawan (penugasan, aktivitas, progres, hasil): diri sendiri atau pemantau sesuai scope.
-- Penulisan oleh peserta HANYA lewat fungsi server (migrasi berikutnya), bukan langsung.
create policy own_read on public.learning_assignments for select to authenticated
  using (employee_id = public.my_employee_id() or ((public.has_perm('sl.monitor') or public.has_perm('history.view')) and public.can_see_employee(employee_id)));
create policy own_read on public.learning_activities for select to authenticated
  using (employee_id = public.my_employee_id() or (public.has_perm('sl.monitor') and public.can_see_employee(employee_id)));
create policy own_read on public.learning_completions for select to authenticated
  using (employee_id = public.my_employee_id() or (public.has_perm('sl.monitor') and public.can_see_employee(employee_id)));
create policy own_read on public.self_learning_participants for select to authenticated
  using (employee_id = public.my_employee_id() or (public.has_perm('sl.monitor') and public.in_scope(area_id, outlet_id)));
create policy own_read on public.self_learning_progress for select to authenticated
  using (employee_id = public.my_employee_id() or (public.has_perm('sl.monitor') and public.can_see_employee(employee_id)));
create policy own_read on public.assessment_attempts for select to authenticated
  using (employee_id = public.my_employee_id() or ((public.has_perm('sl.results') or public.has_perm('sl.monitor')) and public.can_see_employee(employee_id)));
create policy own_read on public.assessment_results for select to authenticated
  using (employee_id = public.my_employee_id() or ((public.has_perm('sl.results') or public.has_perm('sl.monitor') or public.has_perm('history.view')) and public.can_see_employee(employee_id)));

create policy adm_write on public.learning_assignments       for all to authenticated using (public.has_perm('sl.program')) with check (public.has_perm('sl.program'));
create policy adm_write on public.self_learning_participants for all to authenticated using (public.has_perm('sl.program')) with check (public.has_perm('sl.program'));
create policy adm_write on public.self_learning_progress     for all to authenticated using (public.has_perm('sl.program')) with check (public.has_perm('sl.program'));
create policy adm_write on public.assessment_results         for all to authenticated using (public.has_perm('sl.results')) with check (public.has_perm('sl.results'));

-- Post-test: metadata tes boleh dibaca peserta; SOAL, OPSI, JAWABAN hanya pengelola tes
create policy tst_read  on public.assessments for select to authenticated using (public.app_user_id() is not null);
create policy tst_write on public.assessments for all to authenticated using (public.has_perm('sl.test')) with check (public.has_perm('sl.test'));
create policy q_admin   on public.assessment_questions        for all to authenticated using (public.has_perm('sl.test')) with check (public.has_perm('sl.test'));
create policy o_admin   on public.assessment_question_options for all to authenticated using (public.has_perm('sl.test')) with check (public.has_perm('sl.test'));
create policy a_admin   on public.assessment_answers for select to authenticated using (public.has_perm('sl.test') or public.has_perm('sl.results'));

-- Laporan
create policy rep_read on public.weekly_report_snapshots for select to authenticated using (public.has_perm('sl.monitor') or public.has_perm('sl.weekly'));
create policy rep_write on public.weekly_report_snapshots for all to authenticated using (public.has_perm('sl.weekly')) with check (public.has_perm('sl.weekly'));
create policy psc_read on public.piq_scoring_configurations for select to authenticated using (public.has_perm('sl.final') or public.has_perm('sl.monitor'));
create policy psc_write on public.piq_scoring_configurations for all to authenticated using (public.has_perm('sl.final')) with check (public.has_perm('sl.final'));
create policy pfr_read on public.piq_final_reports for select to authenticated using (public.has_perm('sl.final') or public.has_perm('sl.monitor'));
create policy pfr_write on public.piq_final_reports for all to authenticated using (public.has_perm('sl.final')) with check (public.has_perm('sl.final'));
create policy pfd_read on public.piq_final_report_details for select to authenticated
  using ((public.has_perm('sl.final') or public.has_perm('sl.monitor')) and (public.scope_all() or public.in_scope(area_id, outlet_id)));
create policy pfd_write on public.piq_final_report_details for all to authenticated using (public.has_perm('sl.final')) with check (public.has_perm('sl.final'));

-- Layanan
create policy aud_read on public.audit_logs  for select to authenticated using (public.has_perm('sys.audit'));
create policy imp_read on public.import_logs for select to authenticated using (public.has_perm('emp.import'));
create policy wa_all on public.wa_recipients for all to authenticated using (public.has_perm('wa.send')) with check (public.has_perm('wa.send'));
create policy wa_all on public.wa_schedules  for all to authenticated using (public.has_perm('wa.send')) with check (public.has_perm('wa.send'));
create policy wa_read on public.wa_logs      for select to authenticated using (public.has_perm('wa.send'));

-- =====================================================================
-- 10. STORAGE (paket Free: maks 50 MB per file, total 1 GB)
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('materials', 'materials', false, 52428800, null),
  ('exports',   'exports',   false, 52428800, null)
on conflict (id) do nothing;

create policy materials_read on storage.objects for select to authenticated
  using (bucket_id = 'materials' and public.app_user_id() is not null);
create policy materials_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'materials' and public.has_perm('sl.content'));
create policy materials_update on storage.objects for update to authenticated
  using (bucket_id = 'materials' and public.has_perm('sl.content'));
create policy materials_delete on storage.objects for delete to authenticated
  using (bucket_id = 'materials' and public.has_perm('sl.content'));
create policy exports_rw on storage.objects for all to authenticated
  using (bucket_id = 'exports' and (public.has_perm('sl.weekly') or public.has_perm('sl.final')))
  with check (bucket_id = 'exports' and (public.has_perm('sl.weekly') or public.has_perm('sl.final')));

-- =====================================================================
-- 11. DATA AWAL
-- =====================================================================
insert into public.organizations(id, name) values ('ORG-KABOBS', 'Kabobs Premium Kebab');

insert into public.permissions(id, description, module) values
  ('sys.config','Konfigurasi sistem & modul','admin'),
  ('sys.users','Kelola user & role','admin'),
  ('sys.audit','Lihat audit log','admin'),
  ('emp.view','Lihat data karyawan sesuai scope','admin'),
  ('emp.manage','Kelola master karyawan & penempatan','admin'),
  ('org.manage','Kelola area, outlet, jabatan','admin'),
  ('emp.import','Import & sinkronisasi data karyawan','admin'),
  ('sl.program','Kelola program Self Learning','learning'),
  ('sl.content','Kelola Learning Content Library','learning'),
  ('sl.test','Kelola Post-Test & bank soal','learning'),
  ('sl.results','Lihat/import hasil Post-Test','learning'),
  ('sl.monitor','Monitoring progres Self Learning (sesuai scope)','learning'),
  ('sl.weekly','Generate & simpan laporan mingguan','learning'),
  ('sl.final','Konfigurasi & generate PIQ Final Report','learning'),
  ('sl.finalize','Finalisasi / revisi PIQ Final Report','learning'),
  ('history.view','Lihat Learning History karyawan (sesuai scope)','learning'),
  ('analytics.view','Lihat analytics (sesuai scope)','analytics'),
  ('learn.participate','Mengikuti pembelajaran (My Learning)','learning'),
  ('wa.send','Kirim laporan via WhatsApp & kelola jadwal otomatis','reporting');

insert into public.roles(id, name, description, permissions, is_future, scope_hint) values
  ('SUPER_ADMIN','Super Admin','Akses penuh sistem','{*}',false,'ALL'),
  ('HR_ADMIN','Human Capital Admin','Master data karyawan, jabatan, penempatan','{emp.view,emp.manage,org.manage,emp.import,history.view}',false,'ALL'),
  ('TD_ADMIN','Talent Development Admin','Program, konten, post-test, monitoring, laporan','{emp.view,sl.program,sl.content,sl.test,sl.results,sl.monitor,sl.weekly,sl.final,history.view,analytics.view,wa.send}',false,'ALL'),
  ('TD_MANAGER','Talent Development Manager','Monitoring seluruh area, analytics, finalisasi laporan','{emp.view,sl.results,sl.monitor,sl.weekly,sl.final,sl.finalize,history.view,analytics.view,wa.send}',false,'ALL'),
  ('AREA_LEADER','Area Leader','Monitoring outlet dalam area yang ditugaskan','{emp.view,sl.monitor,history.view,analytics.view}',false,'AREA'),
  ('STORE_LEADER','Store Leader','Peserta + monitoring Crew di outlet sendiri','{learn.participate,emp.view,sl.monitor,history.view}',false,'OWN_OUTLET'),
  ('CREW','Crew','Peserta pembelajaran','{learn.participate}',false,'SELF'),
  ('TRAINER','Trainer','Disiapkan untuk fase berikutnya','{}',true,'ALL'),
  ('ASSESSOR','Assessor','Disiapkan untuk fase berikutnya','{}',true,'ALL'),
  ('DEV_PROGRAM_ADMIN','Development Program Administrator','Disiapkan untuk fase berikutnya','{}',true,'ALL');

insert into public.module_registry(id, name, group_no, group_name, route, status, phase, sort, description, icon) values
  ('OVERVIEW_DASH','Enterprise Dashboard','01','Overview','dashboard','ACTIVE','Phase 1',10,'Pintu masuk TDES','home'),
  ('SL','PIQ Self Learning','02','Learning Management','sl/dashboard','ACTIVE','Phase 1',20,'Pembelajaran mandiri bulanan Crew & Leader outlet','book'),
  ('LIBRARY','Learning Content Library','02','Learning Management','library','ACTIVE','Phase 1',21,'Pusat materi pembelajaran digital','library'),
  ('ASSESS_ENGINE','Learning Assessment','02','Learning Management','assessment','ACTIVE','Phase 1',22,'Post-Test engine & bank soal','check'),
  ('CTDP','Crew Training Development Program','03','Development Programs','soon/ctdp','COMING_SOON','Phase 2',30,'Program pembelajaran Crew Trainee selama 3 bulan: registrasi, verifikasi kapabilitas, aktivitas training, final assessment, konversi status.','users'),
  ('LDP','Leadership Development Program','03','Development Programs','soon/ldp','COMING_SOON','Phase 3',31,'Pengembangan kompetensi leadership melalui pembelajaran, praktik, coaching, penugasan, dan evaluasi.','star'),
  ('ONBOARD','Blended Onboarding & Business Immersion','03','Development Programs','soon/onboarding','COMING_SOON','Phase 3',32,'Onboarding dan pengenalan operasional bisnis untuk karyawan baru.','compass'),
  ('AC_DASH','Assessment Dashboard','04','Assessment Center','soon/assessment-dashboard','COMING_SOON','Phase 4',40,'Knowledge, practical & behavioral assessment, competency verification, assessor feedback.','clipboard'),
  ('AC_MGMT','Assessment Management','04','Assessment Center','soon/assessment-management','COMING_SOON','Phase 4',41,'Pengelolaan assessment kompetensi menggunakan assessment engine bersama.','clipboard'),
  ('COMPETENCY','Competency Management','05','Competency & Talent','soon/competency','COMING_SOON','Phase 4',50,'Competency framework, dictionary, matrix, gap analysis. Menunggu standar kompetensi perusahaan.','grid'),
  ('READINESS','Talent Readiness','05','Competency & Talent','soon/talent-readiness','COMING_SOON','Phase 4',51,'Kesiapan talenta & rekomendasi pengembangan.','trend'),
  ('LEARN_ANALYTICS','Learning Analytics','06','Analytics & Reporting','analytics/learning','ACTIVE','Phase 1',60,'Analytics bersumber dari data PIQ Self Learning','chart'),
  ('DEV_ANALYTICS','Development Analytics','06','Analytics & Reporting','soon/development-analytics','COMING_SOON','Future',61,'Employee development, training effectiveness, cross-program history.','chart'),
  ('ENT_REPORTS','Enterprise Reports','06','Analytics & Reporting','reports','ACTIVE','Phase 1',62,'Katalog laporan Phase 1','file'),
  ('WA_CENTER','WhatsApp Report Center','06','Analytics & Reporting','whatsapp','ACTIVE','Phase 1',63,'Kirim laporan otomatis via WhatsApp (personal, per area, all area)','whatsapp'),
  ('EMP_DIR','Employee Directory','07','Employee Development','employees','ACTIVE','Phase 1',70,'Direktori karyawan sesuai scope','users'),
  ('EMP_PROFILE','Employee Development Profile','07','Employee Development','profile','ACTIVE','Phase 1',71,'Fondasi Digital Talent Passport','id'),
  ('LEARN_HISTORY','Learning History','07','Employee Development','history','ACTIVE','Phase 1',72,'Riwayat pembelajaran per Employee ID','clock'),
  ('ADM_EMP','Employee Master','08','Administration','admin/employees','ACTIVE','Phase 1',80,'','db'),
  ('ADM_ORG','Area & Outlet Master','08','Administration','admin/org','ACTIVE','Phase 1',81,'','map'),
  ('ADM_USERS','User & Role Management','08','Administration','admin/users','ACTIVE','Phase 1',82,'','shield'),
  ('ADM_SETTINGS','System Settings','08','Administration','admin/settings','ACTIVE','Phase 1',83,'','settings'),
  ('ADM_AUDIT','Audit Log','08','Administration','admin/audit','ACTIVE','Phase 1',84,'','list');

insert into public.system_settings(id, value, "group", description) values
  ('company_name','Kabobs Premium Kebab','Company Profile','Nama perusahaan'),
  ('timezone','Asia/Jakarta','Date & Timezone','Zona waktu operasional'),
  ('activation_verification','PHONE_LAST4','Authentication','Verifikasi aktivasi akun: PHONE_LAST4 (4 digit terakhir No. HP) atau NONE (cukup NIK)'),
  ('sl_crew_material_count','4','Learning Period Rules','Jumlah materi wajib Crew per periode'),
  ('sl_leader_extra_count','1','Learning Period Rules','Materi tambahan khusus Leader per periode'),
  ('material_read_method','CONFIRM','Completion Rules','OPEN, CONFIRM, atau MIN_TIME'),
  ('material_min_seconds','0','Completion Rules','Waktu minimal (detik) sebelum konfirmasi aktif (MIN_TIME)'),
  ('material_done_rule','POSTTEST_SUBMITTED','Completion Rules','POSTTEST_SUBMITTED atau POSTTEST_PASSED'),
  ('sequential_unlock','TRUE','Completion Rules','Materi berikutnya terbuka setelah materi sebelumnya Done'),
  ('allow_late_submission','TRUE','Completion Rules','Boleh mengerjakan setelah deadline selama program belum Closed'),
  ('outlet_completion_threshold','100','Completion Rules','Outlet Completed jika % peserta Completed >= nilai ini'),
  ('reporting_cutoff_day','FRIDAY','Reporting Cut-Off','Hari update progres mingguan'),
  ('reporting_cutoff_time','15:00','Reporting Cut-Off','Jam cut-off default laporan mingguan (WIB)'),
  ('wa_closing_text',E'Mohon dukungan seluruh Store Leader untuk memastikan penyelesaian pembelajaran sesuai periode yang telah ditetapkan.\n\nTerima kasih.','Reporting Cut-Off','Kalimat penutup WhatsApp summary'),
  ('inactive_on_sync','TRUE','Data Import','Karyawan yang hilang dari Bank Data = resign: nonaktif & login ditutup'),
  ('sync_interval_hours','6','Data Import','Interval sinkronisasi otomatis dari Bank Data (jam)'),
  ('sync_max_deactivate_pct','15','Data Import','Pengaman: batalkan penonaktifan jika > nilai ini (%) karyawan aktif hilang sekaligus'),
  ('wa_provider','TEST','WhatsApp','WABLAS (kirim sungguhan) atau TEST (hanya dicatat di log)'),
  ('wablas_domain','https://pati.wablas.com','WhatsApp','Domain server Wablas'),
  ('app_url','','WhatsApp','URL web app (GitHub Pages) yang dicantumkan di pesan'),
  ('max_upload_mb','50','Storage','Batas ukuran file materi (paket Free Supabase: 50 MB)');

insert into public.piq_scoring_configurations(id, version, name, config, status, created_by, activated_by, activated_at) values
  ('PSC-KABOBS-V1','PSC-KABOBS-V1','Format PIQ Kabobs 2026',
   '{"crew_score":{"method":"AVERAGE","missing":"ZERO"},
     "leader_score":{"method":"AVERAGE","missing":"ZERO"},
     "outlet_score":{"method":"ALL_MEAN"},
     "grades":[{"grade":"A","min":90},{"grade":"B","min":80},{"grade":"C","min":0}],
     "finalization":{"require_program_closed":true}}'::jsonb,
   'ACTIVE','SYSTEM','SYSTEM', now());

-- Super Admin: kode aktivasi dibuat acak. Lihat dengan:
--   select username, activation_code from public.users where username = 'superadmin';
insert into public.users(id, username, activation_code, status)
values ('USR-SUPERADMIN', 'superadmin', upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 8)), 'ACTIVE');
insert into public.user_role_assignments(user_id, role_id, scope_type, created_by)
values ('USR-SUPERADMIN', 'SUPER_ADMIN', 'ALL', 'SYSTEM');

-- Fungsi bantu untuk frontend: profil + izin user yang login (satu panggilan)
create or replace function public.session_bootstrap() returns jsonb
language sql stable security definer set search_path = public as $$
  select case when public.app_user_id() is null then null else jsonb_build_object(
    'user', (select jsonb_build_object('id', u.id, 'username', u.username, 'employee_id', u.employee_id) from users u where u.id = public.app_user_id()),
    'employee', (select to_jsonb(e) - 'phone' from employees e where e.id = public.my_employee_id()),
    'permissions', to_jsonb(public.my_permissions()),
    'roles', (select coalesce(jsonb_agg(jsonb_build_object('role_id', a.role_id, 'scope_type', a.scope_type, 'scope_ids', a.scope_ids)), '[]')
              from user_role_assignments a where a.user_id = public.app_user_id()),
    'scope', jsonb_build_object('all', public.scope_all(), 'areas', to_jsonb(public.scope_area_ids()), 'outlets', to_jsonb(public.scope_outlet_ids())),
    'participant_only', not (public.my_permissions() && array['*','sl.monitor','emp.view','sl.program','sys.config','sys.users'])
  ) end;
$$;
grant execute on function public.session_bootstrap() to authenticated;
revoke execute on function public.session_bootstrap() from anon;
