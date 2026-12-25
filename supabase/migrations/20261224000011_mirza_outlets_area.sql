-- TDES v2.10.1: BANDUNG YOGYA SUNDA & BANDUNG YOGYA KEPATIHAN (AM Mirza Triazputra) masuk AREA BANDUNG 2.
-- Di sheet 23 Des, sel gabungan "AREA BANDUNG 1" kelebihan 2 outlet (baris 69–76) sehingga kedua outlet
-- ini — yang berurutan dengan 6 outlet Mirza lain di AREA BANDUNG 2 — terbaca sebagai AREA BANDUNG 1.
do $$
declare v_area text; n int := 0;
begin
  select id into v_area from areas where upper(btrim(name)) = 'AREA BANDUNG 2' limit 1;
  if v_area is null then return; end if;
  with u as (
    update outlets o set area_id = v_area
     where upper(btrim(o.name)) in ('BANDUNG YOGYA SUNDA', 'BANDUNG YOGYA KEPATIHAN')
       and upper(btrim(coalesce(o.manager_name, ''))) = 'MIRZA TRIAZPUTRA' and o.area_id is distinct from v_area
    returning o.id)
  select count(*) into n from u;
  if n = 0 then return; end if;
  update employees e set area_id = o.area_id from outlets o where o.id = e.outlet_id and e.area_id is distinct from o.area_id;
  update self_learning_participants p set area_id = e.area_id
    from employees e where e.id = p.employee_id and p.area_id is distinct from e.area_id
     and exists (select 1 from self_learning_programs s where s.program_id = p.program_id and s.publication_status <> 'CLOSED');
  update areas a set manager_name = z.am from (
    select distinct on (o.area_id) o.area_id, o.manager_name as am from outlets o
     where o.status = 'ACTIVE' and o.manager_name is not null
     group by o.area_id, o.manager_name order by o.area_id, count(*) desc, o.manager_name) z
   where a.id = z.area_id and a.manager_name is distinct from z.am;
  insert into audit_logs(user_id, action, entity, entity_id, detail)
  values ('SYSTEM', 'BANK_DATA_AREA_CORRECTION', 'outlets', '', json_build_object('outlets_corrected', n, 'note', 'Outlet Mirza Triazputra → AREA BANDUNG 2'));
end $$;
