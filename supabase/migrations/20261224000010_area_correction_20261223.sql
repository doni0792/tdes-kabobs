-- TDES v2.10: koreksi SEKALI area outlet sesuai sheet DATA CREW ALL TEAM per 23 Des 2026
-- (saat sheet masih punya kolom AREA). Data area lama dari LIST OUTLET keliru (mis. outlet Kiki Rizky
-- tercatat di AREA BANDUNG 2). Setelah kolom AREA dihapus dari sheet, area tidak bisa dibaca lagi dari sheet,
-- jadi acuan terakhir yang valid dipakai di sini. Hanya mengubah outlet yang areanya berbeda; aman dijalankan ulang.
do $$
declare n_out int := 0; n_emp int := 0;
begin
  create temp table ref_area(outlet text, area text, am text) on commit drop;
  insert into ref_area values
  ('BANDUNG BURANGRANG', 'AREA BANDUNG 1', 'Deki Rachmadi'),
  ('BANDUNG GRIYA BUAH BATU', 'AREA BANDUNG 1', 'Deki Rachmadi'),
  ('BANDUNG DAGO', 'AREA BANDUNG 1', 'Deki Rachmadi'),
  ('BANDUNG BRAGA CITYWALK', 'AREA BANDUNG 1', 'Deki Rachmadi'),
  ('BANDUNG YOGYA MEKARWANGI', 'AREA BANDUNG 1', 'Deki Rachmadi'),
  ('PURWAKARTA YOGYA', 'AREA BANDUNG 1', 'Deki Rachmadi'),
  ('BANDUNG GRIYA DERWATI', 'AREA BANDUNG 1', 'Deki Rachmadi'),
  ('BANDUNG TENTH AVENUE', 'AREA BANDUNG 1', 'Deki Rachmadi'),
  ('BANDUNG YOGYA BOJONGSOANG', 'AREA BANDUNG 1', 'Deki Rachmadi'),
  ('BANDUNG GRIYA UJUNGBERUNG', 'AREA BANDUNG 1', 'Deki Rachmadi'),
  ('BANDUNG MIKO MALL', 'AREA BANDUNG 1', 'Deki Rachmadi'),
  ('BANDUNG YOGYA SOREANG', 'AREA BANDUNG 1', 'Deki Rachmadi'),
  ('BANDUNG FESLINK ATAS', 'AREA BANDUNG 1', 'Deki Rachmadi'),
  ('SUBANG GRIYA', 'AREA BANDUNG 1', 'Deki Rachmadi'),
  ('BANDUNG YOGYA SUNDA', 'AREA BANDUNG 2', 'Mirza Triazputra'),
  ('BANDUNG YOGYA KEPATIHAN', 'AREA BANDUNG 2', 'Mirza Triazputra'),
  ('BANDUNG BIP ATAS', 'AREA BANDUNG 2', 'Mirza Triazputra'),
  ('BANDUNG BEC ATAS', 'AREA BANDUNG 2', 'Mirza Triazputra'),
  ('BANDUNG DIPATIUKUR', 'AREA BANDUNG 2', 'Mirza Triazputra'),
  ('BANDUNG GRIYA ANTAPANI', 'AREA BANDUNG 2', 'Mirza Triazputra'),
  ('BANDUNG CIWALK DEPAN', 'AREA BANDUNG 2', 'Mirza Triazputra'),
  ('BANDUNG CIKUTRA', 'AREA BANDUNG 2', 'Mirza Triazputra'),
  ('BANDUNG GRIYA CICALENGKA', 'AREA BANDUNG 3', 'Kiki Rizky Rahmat'),
  ('GARUT YOGYA', 'AREA BANDUNG 3', 'Kiki Rizky Rahmat'),
  ('TASIK YOGYA MITRA BATIK', 'AREA BANDUNG 3', 'Kiki Rizky Rahmat'),
  ('TASIK YOGYA', 'AREA BANDUNG 3', 'Kiki Rizky Rahmat'),
  ('BANDUNG GRIYA CINUNUK', 'AREA BANDUNG 3', 'Kiki Rizky Rahmat'),
  ('SUMEDANG ASIA PLAZA', 'AREA BANDUNG 3', 'Kiki Rizky Rahmat'),
  ('BANDUNG JATOS', 'AREA BANDUNG 3', 'Kiki Rizky Rahmat'),
  ('BANDUNG GRIYA GRAND MAJALAYA', 'AREA BANDUNG 3', 'Kiki Rizky Rahmat'),
  ('BANDUNG CIMAHI', 'AREA BANDUNG 4', 'Setio Prabowo'),
  ('BANDUNG PADALARANG', 'AREA BANDUNG 4', 'Setio Prabowo'),
  ('BANDUNG DBOTANICA', 'AREA BANDUNG 4', 'Setio Prabowo'),
  ('BANDUNG YOGYA LEMBANG', 'AREA BANDUNG 4', 'Setio Prabowo'),
  ('BANDUNG PVJ', 'AREA BANDUNG 4', 'Setio Prabowo'),
  ('BANDUNG YOGYA SUMBERSARI', 'AREA BANDUNG 4', 'Setio Prabowo'),
  ('BANDUNG IP BAWAH', 'AREA BANDUNG 4', 'Setio Prabowo'),
  ('BANDUNG GRIYA TAMAN KOPO INDAH', 'AREA BANDUNG 4', 'Setio Prabowo'),
  ('BANDUNG PASKAL', 'AREA BANDUNG 4', 'Setio Prabowo'),
  ('CIREBON CSB', 'AREA CIREBON RAYA', 'Hendra Permana'),
  ('CIREBON YOGYA JUNCTION', 'AREA CIREBON RAYA', 'Hendra Permana'),
  ('CIREBON WAHIDIN', 'AREA CIREBON RAYA', 'Hendra Permana'),
  ('CIREBON SUMBER YOGYA', 'AREA CIREBON RAYA', 'Hendra Permana'),
  ('TEGAL YOGYA', 'AREA CIREBON RAYA', 'Hendra Permana'),
  ('BREBES YOGYA', 'AREA CIREBON RAYA', 'Hendra Permana'),
  ('CIREBON YOGYA GRAND', 'AREA CIREBON RAYA', 'Hendra Permana'),
  ('KUNINGAN YOGYA CIJOHO', 'AREA CIREBON RAYA', 'Hendra Permana'),
  ('JATIBARANG YOGYA', 'AREA CIREBON RAYA', 'Hendra Permana'),
  ('PEKALONGAN YOGYA', 'AREA CIREBON RAYA', 'Hendra Permana'),
  ('SEMARANG PARAGON', 'AREA CIREBON RAYA', 'Hendra Permana'),
  ('SEMARANG JAVA MALL', 'AREA CIREBON RAYA', 'Hendra Permana'),
  ('SEMARANG DP MALL', 'AREA CIREBON RAYA', 'Hendra Permana'),
  ('BOGOR BOTANI SQUARE', 'AREA BOSUCI', 'Fajar Setiadi'),
  ('BOGOR LIPPO EKALOKASARI', 'AREA BOSUCI', 'Fajar Setiadi'),
  ('BOGOR YOGYA JUNCTION', 'AREA BOSUCI', 'Fajar Setiadi'),
  ('CIANJUR YOGYA', 'AREA BOSUCI', 'Fajar Setiadi'),
  ('SUKABUMI YOGYA', 'AREA BOSUCI', 'Fajar Setiadi'),
  ('BOGOR YOGYA DRAMAGA', 'AREA BOSUCI', 'Fajar Setiadi'),
  ('BOGOR CIBINONG CITY MALL', 'AREA BOSUCI', 'Fajar Setiadi'),
  ('BOGOR BANGBARUNG', 'AREA BOSUCI', 'Fajar Setiadi'),
  ('BOGOR YOGYA CIMANGGU AVENUE', 'AREA BOSUCI', 'Fajar Setiadi'),
  ('BOGOR CIOMAS', 'AREA BOSUCI', 'Fajar Setiadi'),
  ('YOGYA KITCHEN KALIURANG', 'AREA DIY & SOLO', 'R Aly Kristanto'),
  ('YOGYA TAMANSISWA', 'AREA DIY & SOLO', 'R Aly Kristanto'),
  ('SOLO PARAGON MALL', 'AREA DIY & SOLO', 'R Aly Kristanto'),
  ('JOGJA GODEAN', 'AREA DIY & SOLO', 'R Aly Kristanto'),
  ('SOLO PAKUWON MALL SOLO BARU', 'AREA DIY & SOLO', 'R Aly Kristanto'),
  ('YOGYAKARTA RAMAI MALL MALIOBORO', 'AREA DIY & SOLO', 'R Aly Kristanto'),
  ('YOGYAKARTA PLAZA AMBARRUKMO', 'AREA DIY & SOLO', 'R Aly Kristanto'),
  ('YOGYAKARTA AHMAD DAHLAN', 'AREA DIY & SOLO', 'R Aly Kristanto'),
  ('YOGYAKARTA PLAZA MALIOBORO', 'AREA DIY & SOLO', 'R Aly Kristanto'),
  ('SURABAYA BG JUNCTION', 'AREA JAWA TIMUR', 'Arganing'),
  ('SURABAYA PAKUWON CITY MALL', 'AREA JAWA TIMUR', 'Arganing'),
  ('SURABAYA PLAZA', 'AREA JAWA TIMUR', 'Arganing'),
  ('SURABAYA ROYAL PLAZA', 'AREA JAWA TIMUR', 'Arganing'),
  ('GRESIK GRESSMALL', 'AREA JAWA TIMUR', 'Arganing'),
  ('SIDOARJO LIPPO PLAZA', 'AREA JAWA TIMUR', 'Arganing'),
  ('MALANG TOWN SQUARE', 'AREA JAWA TIMUR', 'Arganing'),
  ('JAKARTA LIPPO ICON GAJAHMADA', 'AREA JAKARTA 1', 'Alvin'),
  ('JAKARTA BLOK M SQUARE', 'AREA JAKARTA 1', 'Alvin'),
  ('TANGERANG MALL ALAM SUTERA', 'AREA JAKARTA 1', 'Alvin'),
  ('JAKARTA PLAZA FESTIVAL', 'AREA JAKARTA 1', 'Alvin'),
  ('JAKARTA FX SUDIRMAN', 'AREA JAKARTA 1', 'Alvin'),
  ('JAKARTA SENAYAN PARK', 'AREA JAKARTA 1', 'Alvin'),
  ('JAKARTA KUNINGAN CITY MALL', 'AREA JAKARTA 1', 'Alvin'),
  ('JAKARTA LIPPO MALL NUSANTARA', 'AREA JAKARTA 1', 'Alvin'),
  ('JAKARTA ARION MALL', 'AREA JAKARTA 1', 'Alvin'),
  ('JAKARTA THE PARK PEJATEN', 'AREA JAKARTA 1', 'Alvin'),
  ('JAKARTA PLAZA KRAMAT JATI', 'AREA JAKARTA 2', 'Aulia Wahyudhi Aprillianto'),
  ('KARAWANG YOGYA GRAND', 'AREA JAKARTA 2', 'Aulia Wahyudhi Aprillianto'),
  ('JAKARTA CONDET', 'AREA JAKARTA 2', 'Aulia Wahyudhi Aprillianto'),
  ('BEKASI LIVING WORLD GRAND WISATA', 'AREA JAKARTA 2', 'Aulia Wahyudhi Aprillianto'),
  ('JAKARTA MAL CIJANTUNG', 'AREA JAKARTA 2', 'Aulia Wahyudhi Aprillianto'),
  ('DEPOK MALL', 'AREA JAKARTA 2', 'Aulia Wahyudhi Aprillianto'),
  ('DEPOK YOGYA', 'AREA JAKARTA 2', 'Aulia Wahyudhi Aprillianto'),
  ('JAKARTA TAMINI SQUARE', 'AREA JAKARTA 2', 'Aulia Wahyudhi Aprillianto'),
  ('JAKARTA PLAZA KALIBATA', 'AREA JAKARTA 2', 'Aulia Wahyudhi Aprillianto'),
  ('DEPOK TOWN SQUARE', 'AREA JAKARTA 2', 'Aulia Wahyudhi Aprillianto'),
  ('JAKARTA KALIBATA CITY SQUARE', 'AREA JAKARTA 2', 'Aulia Wahyudhi Aprillianto'),
  ('JAKARTA BASSURA MALL', 'AREA JAKARTA 3', 'Aji Prasetyo Utomo'),
  ('CIBUBUR LIPPO ICON', 'AREA JAKARTA 3', 'Aji Prasetyo Utomo'),
  ('BEKASI LIPPO MALL CIKARANG', 'AREA JAKARTA 3', 'Aji Prasetyo Utomo'),
  ('CIBUBUR CIPUTRA MALL', 'AREA JAKARTA 3', 'Aji Prasetyo Utomo'),
  ('CIBUBUR TSM', 'AREA JAKARTA 3', 'Aji Prasetyo Utomo'),
  ('CIBUBUR LIVING WORLD', 'AREA JAKARTA 3', 'Aji Prasetyo Utomo'),
  ('JAKARTA MALL OF INDONESIA', 'AREA JAKARTA 3', 'Aji Prasetyo Utomo'),
  ('CIKAMPEK YOGYA', 'AREA JAKARTA 3', 'Aji Prasetyo Utomo'),
  ('JAKARTA MALL CIPINANG INDAH', 'AREA JAKARTA 3', 'Aji Prasetyo Utomo'),
  ('JAKARTA SUNTER MALL', 'AREA JAKARTA 3', 'Aji Prasetyo Utomo'),
  ('JAKARTA PLAZA BLOK M', 'AREA JAKARTA 4', 'Abdul Aziz'),
  ('JAKARTA PONDOK INDAH MALL', 'AREA JAKARTA 4', 'Abdul Aziz'),
  ('JAKARTA ITC FATMAWATI', 'AREA JAKARTA 4', 'Abdul Aziz'),
  ('TANGERANG ITC BSD', 'AREA JAKARTA 4', 'Abdul Aziz'),
  ('CINERE MALL', 'AREA JAKARTA 4', 'Abdul Aziz'),
  ('TANGERANG FRESH MARKET BINTARO', 'AREA JAKARTA 4', 'Abdul Aziz'),
  ('TANGERANG BINTARO SEKTOR 5', 'AREA JAKARTA 4', 'Abdul Aziz'),
  ('JAKARTA GANDARIA CITY', 'AREA JAKARTA 4', 'Abdul Aziz');

  insert into areas(org_id, name, status)
  select distinct 'ORG-KABOBS', r.area, 'ACTIVE' from ref_area r
   where not exists (select 1 from areas a where nn(a.name) = nn(r.area))
     and exists (select 1 from outlets o where nn(o.name) = nn(r.outlet));  -- hanya bila outletnya sudah ada

  with u as (
    update outlets o set area_id = a.id
      from ref_area r join areas a on nn(a.name) = nn(r.area)
     where nn(o.name) = nn(r.outlet) and o.area_id is distinct from a.id
    returning o.id)
  select count(*) into n_out from u;

  with u as (
    update employees e set area_id = o.area_id from outlets o
     where o.id = e.outlet_id and e.area_id is distinct from o.area_id
    returning e.id)
  select count(*) into n_emp from u;

  update areas a set manager_name = z.am from (
    select distinct on (o.area_id) o.area_id, o.manager_name as am
      from outlets o where o.status = 'ACTIVE' and o.manager_name is not null
     group by o.area_id, o.manager_name order by o.area_id, count(*) desc, o.manager_name) z
   where a.id = z.area_id and a.manager_name is distinct from z.am;
  update areas a set status = 'INACTIVE'
   where a.status = 'ACTIVE' and not exists (select 1 from outlets o where o.area_id = a.id and o.status = 'ACTIVE');

  -- peserta program yang sedang berjalan ikut area outletnya
  update self_learning_participants p set area_id = e.area_id
    from employees e where e.id = p.employee_id and p.area_id is distinct from e.area_id
     and exists (select 1 from self_learning_programs s where s.program_id = p.program_id and s.publication_status in ('PUBLISHED','DRAFT'));

  if n_out > 0 or n_emp > 0 then
    insert into audit_logs(user_id, action, entity, entity_id, detail)
    values ('SYSTEM', 'BANK_DATA_AREA_CORRECTION', 'outlets', '', json_build_object('outlets_corrected', n_out, 'employees_corrected', n_emp, 'reference', 'DATA CREW ALL TEAM 23-12-2026'));
  end if;
end $$;
