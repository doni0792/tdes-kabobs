-- TDES v2.2: menu tanpa fungsi ganda.
--  * Learning Content Library + Learning Assessment digabung menjadi "Bank Materi & Soal" di dalam PIQ Self Learning
--  * Enterprise Reports (hanya katalog tautan ke laporan yang sama) dihapus dari menu
update public.module_registry set status = 'DISABLED' where id in ('LIBRARY', 'ASSESS_ENGINE', 'ENT_REPORTS');
