-- TDES v2.11: detail perubahan sinkron Bank Data (siapa yang baru, pindah, berubah data apa, resign, aktif kembali)
-- tersimpan lengkap di log sinkron sehingga bisa ditampilkan di pop-up sinkron.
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
  v_auth boolean := coalesce((p ->> 'authoritative')::boolean, false);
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

    select array_agg(distinct 'Outlet ' || outlet || ': kolom AREA kosong di sheet; area disimpulkan dari Area Manager (' || area || ').')
      into v_warn from recs where area_inferred;
    v_warn := coalesce(v_warn, '{}');

    -- 2. AREA
    create temp table new_areas on commit drop as
    with names as (
      select nullif(btrim(o ->> 'area'), '') as a from jsonb_array_elements(coalesce(p -> 'outlets', '[]')) o
      union select area from recs
      union select 'BELUM DITENTUKAN' from recs r where r.outlet is not null and r.area is null
        and not exists (select 1 from outlets o where nn(o.name) = nn(r.outlet))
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
      select outlet, area, am, outlet_category, 1 from recs where outlet is not null
    ) z order by nn(name), pri;

    -- 3a. Tanpa kolom AREA: outlet yang ganti Area Manager ikut area AM barunya
    update out_src s set area = x.aname from (
      select s2.name as oname,
             (select a.name from outlets o join areas a on a.id = o.area_id
               where nn(o.manager_name) = nn(s2.am) and o.status = 'ACTIVE' and nn(o.name) <> nn(s2.name)
                 and nn(a.name) <> nn('BELUM DITENTUKAN')
               group by a.name order by count(*) desc, a.name limit 1) as aname
        from out_src s2
       where s2.area is null and s2.am is not null
         and exists (select 1 from outlets o where nn(o.name) = nn(s2.name) and nn(coalesce(o.manager_name, '')) <> nn(s2.am))
    ) x where nn(s.name) = nn(x.oname) and x.aname is not null;

    create temp table new_outlets on commit drop as
    select s.name, s.area, s.am, s.category from out_src s
    where not exists (select 1 from outlets o where nn(o.name) = nn(s.name));
    -- outlet baru tanpa area: ikuti area outlet lain yang dipegang Area Manager yang sama
    insert into outlets(area_id, name, category, manager_name, status)
    select coalesce((select id from areas a where nn(a.name) = nn(n.area) limit 1),
                    (select o.area_id from outlets o join areas a on a.id = o.area_id
                      where n.am is not null and nn(o.manager_name) = nn(n.am) and nn(a.name) <> nn('BELUM DITENTUKAN')
                      group by o.area_id order by count(*) desc limit 1),
                    (select id from areas a where nn(a.name) = nn('BELUM DITENTUKAN') limit 1)),
           n.name, n.category, n.am, 'ACTIVE' from new_outlets n;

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

    -- 3b. ACUAN PENUH: status outlet & area, Area Manager per area
    create temp table closed_outlets (name text) on commit drop;
    create temp table area_mgr (name text, am text) on commit drop;
    create temp table closed_areas (name text) on commit drop;
    if v_auth then
      update outlets o set status = 'ACTIVE' where o.status <> 'ACTIVE' and exists (select 1 from out_src s where nn(s.name) = nn(o.name));
      with c as (
        update outlets o set status = 'INACTIVE' where o.status = 'ACTIVE' and not exists (select 1 from out_src s where nn(s.name) = nn(o.name))
        returning o.name)
      insert into closed_outlets select name from c;
      -- Area Manager per area = AM terbanyak di outlet AKTIF area tsb (berlaku dengan/atau tanpa kolom AREA)
      insert into area_mgr
      select distinct on (a.id) a.name, o.manager_name
        from outlets o join areas a on a.id = o.area_id
       where o.status = 'ACTIVE' and o.manager_name is not null
       group by a.id, a.name, o.manager_name
       order by a.id, count(*) desc, o.manager_name;
      update areas a set manager_name = m.am from area_mgr m
       where nn(a.name) = nn(m.name) and a.manager_name is distinct from m.am;
      update areas a set status = 'ACTIVE'
       where a.status <> 'ACTIVE' and exists (select 1 from outlets o where o.area_id = a.id and o.status = 'ACTIVE');
      with c as (
        update areas a set status = 'INACTIVE'
         where a.status = 'ACTIVE'
           and not exists (select 1 from outlets o where o.area_id = a.id and o.status = 'ACTIVE')
        returning a.name)
      insert into closed_areas select name from c;
      select array_cat(v_warn, coalesce(array_agg(w), '{}')) into v_warn from (
        select 'Area Manager ' || o.manager_name || ' memegang outlet di ' || count(distinct o.area_id) || ' area (' || string_agg(distinct a.name, ', ') || '). Periksa kolom AREA MANAGER / AREA.' as w
          from outlets o join areas a on a.id = o.area_id
         where o.status = 'ACTIVE' and o.manager_name is not null
         group by nn(o.manager_name), o.manager_name having count(distinct o.area_id) > 1
      ) z;
    end if;

    -- 3c. catatan di sheet (kolom keterangan / tulisan di samping No. HP)
    select array_cat(v_warn, coalesce(array_agg(w order by row_no), '{}')) into v_warn from (
      select row_no, 'Catatan sheet baris ' || row_no || ' — ' || name || ' (' || coalesce(nullif(nik, ''), 'tanpa NIK') || '): "' || note || '"' ||
             case when note ~* '(resign|keluar|berhenti|phk|mengundurkan)' then '. Karyawan tetap AKTIF sampai barisnya dihapus dari sheet.' else '' end as w
        from src where note is not null
    ) z;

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
    select e.id as nik, e.name,
           array_remove(array[
             case when m.name <> '' and m.name is distinct from e.name then 'Nama: ' || coalesce(e.name, '-') || ' → ' || m.name end,
             case when m.gender is not null and m.gender is distinct from e.gender then 'Jenis kelamin: ' || coalesce(e.gender, '-') || ' → ' || m.gender end,
             case when m.join_date is not null and m.join_date is distinct from e.join_date then 'Join date: ' || coalesce(to_char(e.join_date, 'DD-MM-YYYY'), '-') || ' → ' || to_char(m.join_date, 'DD-MM-YYYY') end,
             case when m.phone is not null and m.phone is distinct from e.phone then 'No. HP: …' || coalesce(right(e.phone, 4), '-') || ' → …' || right(m.phone, 4) end,
             case when m.note is not null and m.note is distinct from e.note then 'Catatan: ' || m.note end
           ], null) as changes
    from employees e join m on m.nik = e.id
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

    -- 10b. area karyawan selalu = area outlet-nya
    create temp table area_fixed on commit drop as
    select e.id from employees e join outlets o on o.id = e.outlet_id
     where e.area_id is distinct from o.area_id;
    update employees e set area_id = o.area_id from outlets o
     where o.id = e.outlet_id and e.area_id is distinct from o.area_id;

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
      'updatedList', (select coalesce(jsonb_agg(jsonb_build_object('nik', nik, 'name', name, 'changes', to_jsonb(changes))), '[]') from upd),
      'reactivatedList', (select coalesce(jsonb_agg(jsonb_build_object('nik', nik, 'name', name)), '[]') from reactivated),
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
      'authoritative', v_auth,
      'sheet', coalesce(p -> 'meta', '{}'::jsonb),
      'closedOutlets', (select coalesce(jsonb_agg(name), '[]') from closed_outlets),
      'closedAreas', (select coalesce(jsonb_agg(name), '[]') from closed_areas),
      'areaManagers', (select coalesce(jsonb_agg(jsonb_build_object('area', name, 'am', am) order by name), '[]') from area_mgr),
      'areaFixed', (select count(*) from area_fixed),
      'warnings', to_jsonb(v_warn[1:150]),
      'applied', p_apply,
      'at', now()
    );

    if p_apply then
      insert into import_logs(import_type, source, "by", total, inserted, updated, skipped, detail)
      values ('EMPLOYEE', p_label, p_by, (v_res ->> 'total')::int, (v_res ->> 'inserted')::int,
              (v_res ->> 'updated')::int + jsonb_array_length(v_res -> 'movements'),
              jsonb_array_length(v_res -> 'skippedNoNik') + jsonb_array_length(v_res -> 'duplicates'),
              v_res)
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
