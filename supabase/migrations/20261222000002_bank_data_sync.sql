-- =====================================================================
-- TDES — Migrasi 2: Sinkron otomatis Bank Data → Supabase
-- Sumber kebenaran data karyawan = Google Sheet Bank Data (DATA CREW ALL TEAM + LIST OUTLET).
-- Data dikirim oleh "TDES Sync Agent" (Apps Script kecil) lewat Edge Function sync-bank-data.
-- Aturan (sama dengan versi Apps Script):
--   * karyawan baru → ditambahkan + riwayat NEW_HIRE
--   * pindah outlet/area/jabatan → riwayat mutasi
--   * hilang dari Bank Data → dianggap resign: NONAKTIF, akses tertutup otomatis
--   * PENGAMAN: jika > sync_max_deactivate_pct % karyawan aktif hilang sekaligus, penonaktifan dibatalkan
--   * muncul kembali → aktif kembali
--   * role otomatis mengikuti jabatan (Crew → CREW, Leader/PIC/Store Supervisor → STORE_LEADER)
-- =====================================================================

create or replace function public.nn(t text) returns text
language sql immutable as $$
  select upper(regexp_replace(btrim(coalesce(t, '')), '\s+', ' ', 'g'));
$$;

create or replace function public.classify_position(p_name text,
  out category text, out employee_group text, out sl_category text, out access_role text)
language plpgsql immutable as $$
declare n text := lower(btrim(coalesce(p_name, '')));
begin
  if n in ('crew', 'trainee') then
    category := 'Outlet'; employee_group := 'Crew'; sl_category := 'CREW'; access_role := 'CREW';
  elsif n ~ '(leader|^pic$|store supervisor)' then
    category := 'Outlet'; employee_group := 'Leader'; sl_category := 'LEADER'; access_role := 'STORE_LEADER';
  elsif n ~ '(area manager|supervisor|manager|head)' then
    category := 'Managerial'; employee_group := 'Managerial'; sl_category := 'NONE'; access_role := null;
  else
    category := 'Perlu Klasifikasi'; employee_group := null; sl_category := 'NONE'; access_role := null;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- Inti sinkron. p = { "records": [...], "outlets": [...] }
--   record: {row, nik, name, position, outlet, outlet_category, area, area_inferred, am, gender, join_date, phone, note}
--   outlet: {name, area, am, category}
-- p_apply = false → hanya pratinjau (semua perubahan dibatalkan di akhir)
-- ---------------------------------------------------------------------
create or replace function public.sync_bank_data(p jsonb, p_apply boolean default true,
  p_label text default 'Auto-sync Bank Data', p_by text default 'SYSTEM')
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
  v_res jsonb;
  v_warn text[] := '{}';
  v_active int; v_missing int; v_max numeric; v_blocked boolean := false;
  v_deactivate boolean;
  v_log text;
  ro record;
begin
  if jsonb_typeof(p -> 'records') is distinct from 'array' then
    raise exception 'Format data tidak valid: records harus berupa array';
  end if;
  if jsonb_array_length(p -> 'records') < 10 then
    raise exception 'Data Bank Data terlalu sedikit (% baris) — sinkron dibatalkan demi keamanan.', jsonb_array_length(p -> 'records');
  end if;

  select coalesce(upper(value), 'TRUE') = 'TRUE' into v_deactivate from system_settings where id = 'inactive_on_sync';
  v_deactivate := coalesce(v_deactivate, true);
  select coalesce(nullif(value, '')::numeric, 15) into v_max from system_settings where id = 'sync_max_deactivate_pct';
  v_max := coalesce(v_max, 15);

  begin  -- blok yang bisa dibatalkan (pratinjau)

    -- 1. data mentah
    create temp table src on commit drop as
    select coalesce((x ->> 'row')::int, ord::int) as row_no,
           regexp_replace(btrim(coalesce(x ->> 'nik', '')), '\.0$', '') as nik,
           left(btrim(coalesce(x ->> 'name', '')), 120) as name,
           nullif(btrim(coalesce(x ->> 'position', '')), '') as position,
           nullif(btrim(coalesce(x ->> 'outlet', '')), '') as outlet,
           nullif(btrim(coalesce(x ->> 'outlet_category', '')), '') as outlet_category,
           nullif(btrim(coalesce(x ->> 'area', '')), '') as area,
           coalesce((x ->> 'area_inferred')::boolean, false) as area_inferred,
           nullif(btrim(coalesce(x ->> 'am', '')), '') as am,
           nullif(left(btrim(coalesce(x ->> 'gender', '')), 20), '') as gender,
           case when (x ->> 'join_date') ~ '^\d{4}-\d{2}-\d{2}$' then (x ->> 'join_date')::date end as join_date,
           nullif(regexp_replace(coalesce(x ->> 'phone', ''), '\D', '', 'g'), '') as phone,
           nullif(left(btrim(coalesce(x ->> 'note', '')), 300), '') as note
    from jsonb_array_elements(p -> 'records') with ordinality as t(x, ord)
    where btrim(coalesce(x ->> 'name', '')) <> '';

    create temp table skipped on commit drop as
      select row_no, name, outlet, position, 'TANPA_NIK'::text as reason from src where nik = ''
      union all
      select row_no, name, outlet, position, 'NIK_TIDAK_VALID' from src where nik <> '' and nik !~ '^[A-Za-z0-9._-]{2,30}$';

    -- duplikat NIK: simpan baris pertama
    create temp table recs on commit drop as
    select distinct on (nik) * from src
    where nik ~ '^[A-Za-z0-9._-]{2,30}$'
    order by nik, row_no;

    create temp table dups on commit drop as
    select s.nik, s.name, s.outlet, k.name as kept_name, k.outlet as kept_outlet
    from src s join recs k on k.nik = s.nik and k.row_no <> s.row_no;

    select array_agg(distinct 'Outlet ' || outlet || ' tidak ada di LIST OUTLET; area disimpulkan dari Area Manager (' || area || ').')
      into v_warn from recs where area_inferred;
    v_warn := coalesce(v_warn, '{}');

    -- 2. AREA
    create temp table new_areas on commit drop as
    with names as (
      select nullif(btrim(o ->> 'area'), '') as a from jsonb_array_elements(coalesce(p -> 'outlets', '[]')) o
      union select area from recs
      union select 'BELUM DITENTUKAN' from recs where outlet is not null and area is null
    )
    select distinct on (nn(a)) a as name from names
    where a is not null and not exists (select 1 from areas x where nn(x.name) = nn(names.a));
    insert into areas(org_id, name, status) select 'ORG-KABOBS', name, 'ACTIVE' from new_areas;

    -- 3. OUTLET (dari LIST OUTLET + dari data karyawan)
    create temp table out_src on commit drop as
    select distinct on (nn(name)) name, area, am, category from (
      select btrim(o ->> 'name') as name, nullif(btrim(o ->> 'area'), '') as area,
             nullif(btrim(o ->> 'am'), '') as am, nullif(btrim(o ->> 'category'), '') as category, 0 as pri
      from jsonb_array_elements(coalesce(p -> 'outlets', '[]')) o where btrim(coalesce(o ->> 'name', '')) <> ''
      union all
      select outlet, coalesce(area, 'BELUM DITENTUKAN'), am, outlet_category, 1 from recs where outlet is not null
    ) z order by nn(name), pri;

    create temp table new_outlets on commit drop as
    select s.name, s.area, s.am, s.category from out_src s
    where not exists (select 1 from outlets o where nn(o.name) = nn(s.name));
    insert into outlets(area_id, name, category, manager_name, status)
    select (select id from areas a where nn(a.name) = nn(n.area) limit 1), n.name, n.category, n.am, 'ACTIVE' from new_outlets n;

    -- outlet yang pindah area / ganti kategori / ganti AM
    for ro in
      select o.id, o.name, a_new.id as new_area, a_new.name as new_area_name, o.area_id, s.category, s.am
      from out_src s
      join outlets o on nn(o.name) = nn(s.name)
      left join areas a_new on nn(a_new.name) = nn(s.area)
      where (s.area is not null and a_new.id is distinct from o.area_id)
         or (s.category is not null and s.category is distinct from o.category)
         or (s.am is not null and s.am is distinct from o.manager_name)
    loop
      if ro.new_area is not null and ro.new_area is distinct from ro.area_id then
        v_warn := v_warn || ('Outlet ' || ro.name || ' dipindah ke ' || ro.new_area_name);
      end if;
      update outlets set area_id = coalesce(ro.new_area, area_id),
                         category = coalesce(ro.category, category),
                         manager_name = coalesce(ro.am, manager_name)
       where id = ro.id;
    end loop;

    -- 4. JABATAN baru
    create temp table new_positions on commit drop as
    select distinct on (nn(position)) position as name from recs
    where position is not null and not exists (select 1 from positions x where nn(x.name) = nn(recs.position));
    insert into positions(name, category, employee_group, sl_category, access_role, status)
    select n.name, c.category, c.employee_group, c.sl_category, c.access_role, 'ACTIVE'
    from new_positions n cross join lateral classify_position(n.name) c;

    -- 5. pemetaan record → id
    create temp table m on commit drop as
    select rc.*,
           (select id from positions x where nn(x.name) = nn(rc.position) limit 1) as position_id,
           (select id from outlets x where nn(x.name) = nn(rc.outlet) limit 1) as outlet_id,
           coalesce((select o.area_id from outlets o where nn(o.name) = nn(rc.outlet) limit 1),
                    (select id from areas x where nn(x.name) = nn(rc.area) limit 1)) as area_id
    from recs rc;

    -- 6. KARYAWAN BARU
    create temp table new_emp on commit drop as
    select m.* from m where not exists (select 1 from employees e where e.id = m.nik);
    insert into employees(id, name, position_id, area_id, outlet_id, employment_status, gender, join_date, phone, note, source, data_label)
    select nik, name, position_id, area_id, outlet_id, 'ACTIVE', gender, join_date, phone, note, 'BANK_DATA', 'REAL' from new_emp;
    insert into employee_placement_history(employee_id, change_type, area_id, outlet_id, position_id, effective_date, note, created_by)
    select nik, 'NEW_HIRE', area_id, outlet_id, position_id, coalesce(join_date, v_today), 'Import ' || p_label, p_by from new_emp;

    -- 7. MUTASI (outlet / area / jabatan)
    create temp table moves on commit drop as
    select m.nik, e.name,
           concat_ws(' + ',
             case when m.outlet_id is not null and m.outlet_id is distinct from e.outlet_id
                  then case when m.area_id is distinct from e.area_id then 'MUTASI_AREA' else 'MUTASI_OUTLET' end end,
             case when m.position_id is not null and m.position_id is distinct from e.position_id then 'PERUBAHAN_JABATAN' end) as type,
           coalesce(fo.name, '-') || ' / ' || coalesce(fp.name, '-') as from_txt,
           coalesce(m.outlet, fo.name, '-') || ' / ' || coalesce(m.position, fp.name, '-') as to_txt,
           coalesce(m.outlet_id, e.outlet_id) as new_outlet, coalesce(m.area_id, e.area_id) as new_area,
           coalesce(m.position_id, e.position_id) as new_pos, e.department_id
    from m join employees e on e.id = m.nik
    left join outlets fo on fo.id = e.outlet_id left join positions fp on fp.id = e.position_id
    where (m.outlet_id is not null and m.outlet_id is distinct from e.outlet_id)
       or (m.position_id is not null and m.position_id is distinct from e.position_id);

    update employee_placement_history h set end_date = v_today
     where h.end_date is null and h.employee_id in (select nik from moves);
    insert into employee_placement_history(employee_id, change_type, area_id, outlet_id, position_id, department_id, effective_date, note, created_by)
    select nik, replace(type, ' + ', '+'), new_area, new_outlet, new_pos, department_id, v_today,
           'Terdeteksi saat sinkronisasi ' || p_label, p_by from moves;
    update employees e set outlet_id = mv.new_outlet, area_id = mv.new_area, position_id = mv.new_pos
      from moves mv where e.id = mv.nik;

    -- 8. PERUBAHAN DATA PRIBADI & AKTIF KEMBALI
    create temp table reactivated on commit drop as
    select e.id as nik, e.name from employees e join m on m.nik = e.id where e.employment_status = 'INACTIVE';
    create temp table upd on commit drop as
    select e.id as nik, e.name from employees e join m on m.nik = e.id
    where e.id not in (select nik from moves) and e.id not in (select nik from new_emp)
      and ((m.name <> '' and m.name is distinct from e.name) or (m.gender is not null and m.gender is distinct from e.gender)
        or (m.join_date is not null and m.join_date is distinct from e.join_date)
        or (m.phone is not null and m.phone is distinct from e.phone) or (m.note is not null and m.note is distinct from e.note));
    update employees e set
        name = case when m.name <> '' then m.name else e.name end,
        gender = coalesce(m.gender, e.gender), join_date = coalesce(m.join_date, e.join_date),
        phone = coalesce(m.phone, e.phone), note = coalesce(m.note, e.note),
        employment_status = 'ACTIVE', source = coalesce(e.source, 'BANK_DATA')
      from m
     where e.id = m.nik and e.id not in (select nik from new_emp)
       and ((m.name <> '' and m.name is distinct from e.name) or (m.gender is not null and m.gender is distinct from e.gender)
         or (m.join_date is not null and m.join_date is distinct from e.join_date)
         or (m.phone is not null and m.phone is distinct from e.phone) or (m.note is not null and m.note is distinct from e.note)
         or e.employment_status = 'INACTIVE');
    select array_cat(v_warn, coalesce(array_agg(nik || ' ' || name || ' muncul kembali di Bank Data, diaktifkan kembali.'), '{}'))
      into v_warn from reactivated;

    -- 9. RESIGN (hilang dari Bank Data) + PENGAMAN
    create temp table missing on commit drop as
    select e.id as nik, e.name, o.name as outlet, e.area_id, e.outlet_id, e.position_id, e.department_id
    from employees e left join outlets o on o.id = e.outlet_id
    where e.source = 'BANK_DATA' and e.employment_status = 'ACTIVE'
      and not exists (select 1 from m where m.nik = e.id);
    select count(*) into v_active from employees where source = 'BANK_DATA' and employment_status = 'ACTIVE'
      and id not in (select nik from new_emp) and id not in (select nik from reactivated);
    select count(*) into v_missing from missing;
    v_blocked := v_deactivate and v_active > 0 and (v_missing::numeric / v_active * 100) > v_max;
    if v_blocked then
      v_warn := v_warn || ('PENGAMAN AKTIF: ' || v_missing || ' dari ' || v_active || ' karyawan aktif tidak ditemukan di Bank Data (> '
        || v_max || '%). Penonaktifan dibatalkan karena kemungkinan sheet sumber sedang bermasalah. Periksa Bank Data lalu sinkronkan ulang.');
    elsif v_deactivate then
      update employee_placement_history h set end_date = v_today where h.end_date is null and h.employee_id in (select nik from missing);
      insert into employee_placement_history(employee_id, change_type, area_id, outlet_id, position_id, department_id, effective_date, end_date, note, created_by)
      select nik, 'NONAKTIF', area_id, outlet_id, position_id, department_id, v_today, v_today,
             'Tidak ditemukan di Bank Data — dianggap resign, akses ditutup otomatis', p_by from missing;
      update employees set employment_status = 'INACTIVE' where id in (select nik from missing);
    end if;

    -- 10. ROLE OTOMATIS mengikuti jabatan (mis. promosi Crew → Leader)
    delete from user_role_assignments a using users u, employees e, positions ps
     where a.user_id = u.id and a.auto and u.employee_id = e.id and ps.id = e.position_id
       and a.role_id is distinct from ps.access_role;
    delete from user_role_assignments a using users u, employees e
     where a.user_id = u.id and a.auto and u.employee_id = e.id and e.position_id is null;
    insert into user_role_assignments(user_id, role_id, scope_type, auto, created_by)
    select u.id, ps.access_role, case ps.access_role when 'STORE_LEADER' then 'OWN_OUTLET' else 'SELF' end, true, 'SYSTEM'
    from users u join employees e on e.id = u.employee_id join positions ps on ps.id = e.position_id
    where e.employment_status = 'ACTIVE' and ps.access_role in ('CREW', 'STORE_LEADER')
      and not exists (select 1 from user_role_assignments a where a.user_id = u.id and a.role_id = ps.access_role)
    on conflict (user_id, role_id) do nothing;

    -- 11. peserta program aktif mengikuti penempatan terbaru
    update self_learning_participants sp set area_id = e.area_id, outlet_id = e.outlet_id, position_id = e.position_id
      from employees e, self_learning_programs s
     where sp.employee_id = e.id and s.program_id = sp.program_id and s.publication_status = 'PUBLISHED' and s.closed_at is null
       and (sp.area_id is distinct from e.area_id or sp.outlet_id is distinct from e.outlet_id);

    -- 12. ringkasan
    v_res := jsonb_build_object(
      'total', (select count(*) from src),
      'inserted', (select count(*) from new_emp),
      'newEmployees', (select coalesce(jsonb_agg(jsonb_build_object('nik', nik, 'name', name, 'outlet', outlet, 'position', position)), '[]') from new_emp),
      'movements', (select coalesce(jsonb_agg(jsonb_build_object('nik', nik, 'name', name, 'type', type, 'from', from_txt, 'to', to_txt)), '[]') from moves),
      'updated', (select count(*) from upd),
      'unchanged', (select count(*) from m) - (select count(*) from new_emp) - (select count(*) from moves) - (select count(*) from upd),
      'skippedNoNik', (select coalesce(jsonb_agg(jsonb_build_object('row', row_no, 'name', name, 'outlet', outlet, 'position', position, 'reason', reason)), '[]') from skipped),
      'duplicates', (select coalesce(jsonb_agg(to_jsonb(d)), '[]') from dups d),
      'newAreas', (select coalesce(jsonb_agg(name), '[]') from new_areas),
      'newOutlets', (select coalesce(jsonb_agg(name || ' (' || coalesce(area, '-') || ')'), '[]') from new_outlets),
      'newPositions', (select coalesce(jsonb_agg(name), '[]') from new_positions),
      'missingFromSource', (select coalesce(jsonb_agg(jsonb_build_object('nik', nik, 'name', name, 'outlet', outlet)), '[]') from missing),
      'deactivated', case when v_deactivate and not v_blocked
                       then (select coalesce(jsonb_agg(jsonb_build_object('nik', nik, 'name', name, 'outlet', outlet)), '[]') from missing)
                       else '[]'::jsonb end,
      'deactivationBlocked', v_blocked,
      'reactivated', (select count(*) from reactivated),
      'warnings', to_jsonb(v_warn[1:100]),
      'applied', p_apply,
      'at', now()
    );

    if p_apply then
      insert into import_logs(import_type, source, "by", total, inserted, updated, skipped, detail)
      values ('EMPLOYEE', p_label, p_by, (v_res ->> 'total')::int, (v_res ->> 'inserted')::int,
              (v_res ->> 'updated')::int + jsonb_array_length(v_res -> 'movements'),
              jsonb_array_length(v_res -> 'skippedNoNik') + jsonb_array_length(v_res -> 'duplicates'),
              v_res - 'newEmployees')
      returning id into v_log;
      insert into audit_logs(user_id, action, entity, entity_id, detail)
      values (p_by, 'EMPLOYEE_SYNC', 'import_logs', v_log, jsonb_build_object(
        'inserted', v_res -> 'inserted', 'movements', jsonb_array_length(v_res -> 'movements'),
        'deactivated', jsonb_array_length(v_res -> 'deactivated'), 'blocked', v_blocked));
      v_res := v_res || jsonb_build_object('importLogId', v_log);
    else
      raise exception using errcode = 'P0001', message = 'TDES_DRY_RUN';
    end if;

  exception when sqlstate 'P0001' then
    if sqlerrm <> 'TDES_DRY_RUN' then raise; end if;
    -- pratinjau: semua perubahan di blok ini dibatalkan, ringkasan tetap dikembalikan
  end;

  return v_res;
end $$;

revoke execute on function public.sync_bank_data(jsonb, boolean, text, text) from public, anon, authenticated;
grant execute on function public.sync_bank_data(jsonb, boolean, text, text) to service_role;

-- Status sinkron terakhir (untuk halaman admin & banner Employee Master)
create or replace function public.sync_status() returns jsonb
language sql stable security definer set search_path = public as $$
  select case when not (public.has_perm('emp.view') or public.has_perm('emp.import')) then null else
    jsonb_build_object(
      'last', (select jsonb_build_object('at', at, 'source', source, 'total', total, 'inserted', inserted, 'updated', updated,
                       'deactivated', jsonb_array_length(coalesce(detail -> 'deactivated', '[]')),
                       'blocked', coalesce((detail ->> 'deactivationBlocked')::boolean, false),
                       'warnings', detail -> 'warnings')
               from import_logs where import_type = 'EMPLOYEE' order by at desc limit 1),
      'active', (select count(*) from employees where employment_status = 'ACTIVE'),
      'inactive', (select count(*) from employees where employment_status = 'INACTIVE')
    ) end;
$$;
grant execute on function public.sync_status() to authenticated;
revoke execute on function public.sync_status() from anon;
