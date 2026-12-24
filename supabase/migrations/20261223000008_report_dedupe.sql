-- TDES v2.9: laporan tanpa tumpang tindih.
--  * Learning History sudah menjadi bagian Employee Development Profile (bagian B) → menu terpisah dinonaktifkan
update public.module_registry set status = 'DISABLED' where id = 'LEARN_HISTORY';
