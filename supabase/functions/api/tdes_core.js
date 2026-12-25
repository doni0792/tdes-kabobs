// FILE INI DIBUAT OTOMATIS oleh build/build_core.py dari folder backend/ — jangan diedit langsung.
// Mesin aplikasi TDES (logika yang sama dengan versi Apps Script, sudah diuji 300+ skenario).
// deno-lint-ignore-file
export function createTDES(env) {
  var PGIO = env.PGIO, REQ = env.REQ, STORAGE = env.STORAGE;
  var Utilities = env.Utilities, CacheService = env.CacheService, LockService = env.LockService;
  var ScriptApp = env.ScriptApp, UrlFetchApp = env.UrlFetchApp, SpreadsheetApp = env.SpreadsheetApp;
  var DriveApp = env.DriveApp, HtmlService = env.HtmlService, Logger = env.console, console = env.console;
  var PropertiesService = { getScriptProperties: function () { return AppProps; } };
// ===== 00_Config.gs =====
/**
 * TDES — Talent Development Enterprise System
 * Kabobs Premium Kebab
 * 00_Config.gs — konstanta, skema tabel, role, permission, module registry.
 */

var TDES = {
  APP_NAME: 'Talent Development Enterprise System',
  SHORT_NAME: 'TDES',
  TAGLINE: 'Learn. Develop. Assess. Grow.',
  COMPANY: 'Kabobs Premium Kebab',
  TZ: 'Asia/Jakarta',
  VERSION: '2.11.0',
  SESSION_TTL_SEC: 21600,          // 6 jam (batas maksimum CacheService)
  LOGIN_MAX_FAIL: 5,
  LOGIN_LOCK_SEC: 900,             // 15 menit
  API_RATE_PER_MIN: 240,
  PASSWORD_MIN_LEN: 6,
  HASH_ITER: 400,
  ATTEMPT_GRACE_SEC: 120,

  // Sumber data karyawan (Bank Data Team Operasional)
  // Spreadsheet tempat script ini di-deploy (bound) = database TDES
  DB_SPREADSHEET_ID: '19fPzQ9jdELJymA23yEsJKPO-7fc_VKInx8k3ek19Tx8',
  WA_MAX_CHARS: 1000,  // Wablas: maks 1024 karakter per pesan, dipecah otomatis

  SOURCE_SPREADSHEET_ID: '1NebFtARz7fXjRN9GXA1xlOaRIfgKztIHfnZuvXP--NM',
  SOURCE_EMPLOYEE_SHEET: 'DATA CREW ALL TEAM',
  SOURCE_OUTLET_SHEET: 'LIST OUTLET'
};

/** Skema tabel database (sheet = tabel, baris 1 = header). */
var SCHEMA = {
  app_properties: ['id', 'value'],
  report_files: ['id', 'name', 'content', 'created_at'],
  // ---------- Enterprise Core ----------
  organizations: ['id', 'name', 'created_at'],
  departments: ['id', 'org_id', 'name', 'status', 'created_at'],
  areas: ['id', 'org_id', 'name', 'manager_name', 'status', 'created_at', 'updated_at'],
  outlets: ['id', 'area_id', 'name', 'category', 'manager_name', 'status', 'created_at', 'updated_at'],
  positions: ['id', 'name', 'category', 'employee_group', 'sl_category', 'access_role', 'status', 'created_at'],
  employees: ['id', 'name', 'position_id', 'department_id', 'area_id', 'outlet_id', 'employment_status',
    'gender', 'join_date', 'phone', 'note', 'source', 'data_label', 'created_at', 'updated_at'],
  employee_placement_history: ['id', 'employee_id', 'change_type', 'area_id', 'outlet_id', 'position_id',
    'department_id', 'effective_date', 'end_date', 'note', 'created_by', 'created_at'],
  users: ['id', 'employee_id', 'username', 'password_hash', 'salt', 'must_set_password', 'activation_code',
    'status', 'last_login', 'failed_count', 'created_at', 'updated_at'],
  roles: ['id', 'name', 'description', 'permissions', 'is_future', 'scope_hint'],
  permissions: ['id', 'description', 'module'],
  user_role_assignments: ['id', 'user_id', 'role_id', 'scope_type', 'scope_ids', 'auto', 'created_by', 'created_at'],

  // ---------- Learning Core ----------
  learning_programs: ['id', 'program_type', 'name', 'description', 'status', 'created_by', 'created_at', 'updated_at'],
  learning_program_periods: ['id', 'program_id', 'year', 'month', 'start_date', 'end_date', 'created_at'],
  learning_materials: ['id', 'code', 'name', 'category', 'target_position', 'objective', 'description',
    'content_type', 'current_version_id', 'status', 'created_by', 'created_at', 'updated_at'],
  learning_material_versions: ['id', 'material_id', 'version_no', 'content_type', 'file_id', 'url', 'file_name',
    'mime', 'notes', 'created_by', 'created_at'],
  learning_assignments: ['id', 'program_id', 'participant_id', 'employee_id', 'slot', 'material_id',
    'material_version_id', 'assessment_id', 'deadline', 'status', 'created_at'],
  learning_activities: ['id', 'assignment_id', 'employee_id', 'program_id', 'material_id', 'action', 'seconds', 'at'],
  learning_completions: ['id', 'assignment_id', 'employee_id', 'program_id', 'material_id', 'read_at',
    'read_method', 'updated_at'],

  // ---------- Assessment Core ----------
  assessments: ['id', 'title', 'material_id', 'context', 'num_questions', 'time_limit_min', 'passing_grade',
    'max_attempts', 'randomize_q', 'randomize_a', 'result_visibility', 'retake_policy', 'status', 'version',
    'created_by', 'created_at', 'updated_at', 'anti_cheat', 'max_violations', 'answer_key_visibility'],
  assessment_questions: ['id', 'assessment_id', 'text', 'weight', 'sort', 'status', 'created_at'],
  assessment_question_options: ['id', 'question_id', 'text', 'is_correct', 'sort'],
  assessment_attempts: ['id', 'assessment_id', 'employee_id', 'program_id', 'material_id', 'attempt_no',
    'started_at', 'deadline_at', 'submitted_at', 'question_order', 'option_order', 'status', 'source', 'external_ref',
    'violations', 'violation_log'],
  assessment_answers: ['id', 'attempt_id', 'question_id', 'option_id', 'is_correct', 'weight'],
  assessment_results: ['id', 'attempt_id', 'assessment_id', 'employee_id', 'program_id', 'material_id',
    'attempt_no', 'score', 'max_score', 'score_pct', 'completion_status', 'passing_status', 'submitted_at',
    'source', 'external_ref', 'created_at'],

  // ---------- Self Learning ----------
  self_learning_programs: ['id', 'program_id', 'period_id', 'target_participant', 'publication_status',
    'published_at', 'published_by', 'closed_at', 'closed_by', 'revision', 'created_at'],
  self_learning_program_materials: ['id', 'program_id', 'slot', 'target', 'material_id', 'material_version_id',
    'assessment_id', 'revision', 'status', 'revision_note', 'created_by', 'created_at'],
  self_learning_participants: ['id', 'program_id', 'employee_id', 'category', 'position_id', 'outlet_id',
    'area_id', 'required_count', 'status', 'added_at'],
  self_learning_progress: ['id', 'program_id', 'employee_id', 'done_count', 'required_count', 'progress_pct',
    'status', 'updated_at'],

  // ---------- Reporting ----------
  weekly_report_snapshots: ['id', 'program_id', 'cutoff_at', 'area_filter', 'filters', 'generated_by',
    'generated_at', 'summary', 'detail_file_id', 'note'],
  piq_scoring_configurations: ['id', 'version', 'name', 'config', 'status', 'created_by', 'created_at',
    'activated_by', 'activated_at'],
  piq_final_reports: ['id', 'program_id', 'config_id', 'config_version', 'config_snapshot', 'status',
    'generated_by', 'generated_at', 'finalized_by', 'finalized_at', 'summary', 'revision_of', 'revision_note'],
  piq_final_report_details: ['id', 'report_id', 'level', 'area_id', 'outlet_id', 'employee_id', 'crew_avg',
    'leader_avg', 'outlet_score', 'completion_pct', 'final_grade', 'data'],

  // ---------- Enterprise Services ----------
  audit_logs: ['id', 'at', 'user_id', 'employee_id', 'action', 'entity', 'entity_id', 'detail'],
  system_settings: ['id', 'value', 'group', 'description', 'updated_by', 'updated_at'],
  module_registry: ['id', 'code', 'name', 'group_no', 'group_name', 'route', 'status', 'phase', 'sort', 'description', 'icon'],
  import_logs: ['id', 'import_type', 'source', 'at', 'by', 'total', 'inserted', 'updated', 'skipped', 'detail'],

  // ---------- WhatsApp Automation ----------
  wa_recipients: ['id', 'name', 'type', 'target', 'scope_type', 'scope_id', 'purposes', 'status', 'created_by', 'created_at', 'updated_at'],
  wa_schedules: ['id', 'name', 'report', 'mode', 'day', 'time', 'status', 'save_snapshot', 'last_run', 'last_result', 'created_by', 'created_at', 'updated_at'],
  wa_logs: ['id', 'at', 'batch_id', 'report', 'mode', 'target_name', 'target', 'is_group', 'chars', 'status', 'response', 'by']
};

/** Permission yang dikenal sistem. */
var PERMISSIONS = [
  ['sys.config', 'Konfigurasi sistem & modul', 'admin'],
  ['sys.users', 'Kelola user & role', 'admin'],
  ['sys.audit', 'Lihat audit log', 'admin'],
  ['emp.view', 'Lihat data karyawan sesuai scope', 'admin'],
  ['emp.manage', 'Kelola master karyawan & penempatan', 'admin'],
  ['org.manage', 'Kelola area, outlet, jabatan', 'admin'],
  ['emp.import', 'Import & sinkronisasi data karyawan', 'admin'],
  ['sl.program', 'Kelola program Self Learning', 'learning'],
  ['sl.content', 'Kelola Learning Content Library', 'learning'],
  ['sl.test', 'Kelola Post-Test & bank soal', 'learning'],
  ['sl.results', 'Lihat/import hasil Post-Test', 'learning'],
  ['sl.monitor', 'Monitoring progres Self Learning (sesuai scope)', 'learning'],
  ['sl.weekly', 'Generate & simpan laporan mingguan', 'learning'],
  ['sl.final', 'Konfigurasi & generate PIQ Final Report', 'learning'],
  ['sl.finalize', 'Finalisasi / revisi PIQ Final Report', 'learning'],
  ['history.view', 'Lihat Learning History karyawan (sesuai scope)', 'learning'],
  ['analytics.view', 'Lihat analytics (sesuai scope)', 'analytics'],
  ['learn.participate', 'Mengikuti pembelajaran (My Learning)', 'learning'],
  ['wa.send', 'Kirim laporan via WhatsApp & kelola jadwal otomatis', 'reporting']
];

/** Role bawaan. scope_hint: ALL | AREA | OWN_OUTLET | SELF */
var ROLES = [
  ['SUPER_ADMIN', 'Super Admin', 'Akses penuh sistem', '*', false, 'ALL'],
  ['HR_ADMIN', 'Human Capital Admin', 'Master data karyawan, jabatan, penempatan',
    'emp.view,emp.manage,org.manage,emp.import,history.view', false, 'ALL'],
  ['TD_ADMIN', 'Talent Development Admin', 'Program, konten, post-test, monitoring, laporan',
    'emp.view,sl.program,sl.content,sl.test,sl.results,sl.monitor,sl.weekly,sl.final,history.view,analytics.view,wa.send', false, 'ALL'],
  ['TD_MANAGER', 'Talent Development Manager', 'Monitoring seluruh area, analytics, finalisasi laporan',
    'emp.view,sl.results,sl.monitor,sl.weekly,sl.final,sl.finalize,history.view,analytics.view,wa.send', false, 'ALL'],
  ['AREA_LEADER', 'Area Leader', 'Monitoring outlet dalam area yang ditugaskan',
    'emp.view,sl.monitor,history.view,analytics.view', false, 'AREA'],
  ['STORE_LEADER', 'Store Leader', 'Peserta + monitoring Crew di outlet sendiri',
    'learn.participate,emp.view,sl.monitor,history.view', false, 'OWN_OUTLET'],
  ['CREW', 'Crew', 'Peserta pembelajaran', 'learn.participate', false, 'SELF'],
  ['TRAINER', 'Trainer', 'Disiapkan untuk fase berikutnya', '', true, 'ALL'],
  ['ASSESSOR', 'Assessor', 'Disiapkan untuk fase berikutnya', '', true, 'ALL'],
  ['DEV_PROGRAM_ADMIN', 'Development Program Administrator', 'Disiapkan untuk fase berikutnya', '', true, 'ALL']
];

/**
 * Module registry — navigasi dibangun dari sini.
 * status: ACTIVE | BASIC | COMING_SOON
 */
var MODULES = [
  // code, name, group_no, group_name, route, status, phase, sort, description, icon
  ['OVERVIEW_DASH', 'Enterprise Dashboard', '01', 'Overview', 'dashboard', 'ACTIVE', 'Phase 1', 10, 'Pintu masuk TDES', 'home'],
  ['SL', 'PIQ Self Learning', '02', 'Learning Management', 'sl/dashboard', 'ACTIVE', 'Phase 1', 20, 'Pembelajaran mandiri bulanan Crew & Leader outlet', 'book'],
  ['LIBRARY', 'Learning Content Library', '02', 'Learning Management', 'library', 'ACTIVE', 'Phase 1', 21, 'Pusat materi pembelajaran digital', 'library'],
  ['ASSESS_ENGINE', 'Learning Assessment', '02', 'Learning Management', 'assessment', 'ACTIVE', 'Phase 1', 22, 'Post-Test engine & bank soal', 'check'],
  ['CTDP', 'Crew Training Development Program', '03', 'Development Programs', 'soon/ctdp', 'COMING_SOON', 'Phase 2', 30, 'Program pembelajaran Crew Trainee selama 3 bulan: registrasi, verifikasi kapabilitas, aktivitas training, final assessment, konversi status.', 'users'],
  ['LDP', 'Leadership Development Program', '03', 'Development Programs', 'soon/ldp', 'COMING_SOON', 'Phase 3', 31, 'Pengembangan kompetensi leadership melalui pembelajaran, praktik, coaching, penugasan, dan evaluasi.', 'star'],
  ['ONBOARD', 'Blended Onboarding & Business Immersion', '03', 'Development Programs', 'soon/onboarding', 'COMING_SOON', 'Phase 3', 32, 'Onboarding dan pengenalan operasional bisnis untuk karyawan baru.', 'compass'],
  ['AC_DASH', 'Assessment Dashboard', '04', 'Assessment Center', 'soon/assessment-dashboard', 'COMING_SOON', 'Phase 4', 40, 'Knowledge, practical & behavioral assessment, competency verification, assessor feedback.', 'clipboard'],
  ['AC_MGMT', 'Assessment Management', '04', 'Assessment Center', 'soon/assessment-management', 'COMING_SOON', 'Phase 4', 41, 'Pengelolaan assessment kompetensi menggunakan assessment engine bersama.', 'clipboard'],
  ['COMPETENCY', 'Competency Management', '05', 'Competency & Talent', 'soon/competency', 'COMING_SOON', 'Phase 4', 50, 'Competency framework, dictionary, matrix, gap analysis. Menunggu standar kompetensi perusahaan.', 'grid'],
  ['READINESS', 'Talent Readiness', '05', 'Competency & Talent', 'soon/talent-readiness', 'COMING_SOON', 'Phase 4', 51, 'Kesiapan talenta & rekomendasi pengembangan.', 'trend'],
  ['LEARN_ANALYTICS', 'Learning Analytics', '06', 'Analytics & Reporting', 'analytics/learning', 'ACTIVE', 'Phase 1', 60, 'Analytics bersumber dari data PIQ Self Learning', 'chart'],
  ['DEV_ANALYTICS', 'Development Analytics', '06', 'Analytics & Reporting', 'soon/development-analytics', 'COMING_SOON', 'Future', 61, 'Employee development, training effectiveness, cross-program history.', 'chart'],
  ['WA_CENTER', 'WhatsApp Report Center', '06', 'Analytics & Reporting', 'whatsapp', 'ACTIVE', 'Phase 1', 63, 'Kirim laporan otomatis via WhatsApp (personal, per area, all area)', 'whatsapp'],
  ['ENT_REPORTS', 'Enterprise Reports', '06', 'Analytics & Reporting', 'reports', 'ACTIVE', 'Phase 1', 62, 'Katalog laporan Phase 1', 'file'],
  ['EMP_DIR', 'Employee Directory', '07', 'Employee Development', 'employees', 'ACTIVE', 'Phase 1', 70, 'Direktori karyawan sesuai scope', 'users'],
  ['EMP_PROFILE', 'Employee Development Profile', '07', 'Employee Development', 'profile', 'ACTIVE', 'Phase 1', 71, 'Fondasi Digital Talent Passport', 'id'],
  ['LEARN_HISTORY', 'Learning History', '07', 'Employee Development', 'history', 'DISABLED', 'Phase 1', 72, 'Riwayat pembelajaran per Employee ID', 'clock'],
  ['ADM_EMP', 'Employee Master', '08', 'Administration', 'admin/employees', 'ACTIVE', 'Phase 1', 80, '', 'db'],
  ['ADM_ORG', 'Area & Outlet Master', '08', 'Administration', 'admin/org', 'ACTIVE', 'Phase 1', 81, '', 'map'],
  ['ADM_USERS', 'User & Role Management', '08', 'Administration', 'admin/users', 'ACTIVE', 'Phase 1', 82, '', 'shield'],
  ['ADM_SETTINGS', 'System Settings', '08', 'Administration', 'admin/settings', 'ACTIVE', 'Phase 1', 83, '', 'settings'],
  ['ADM_AUDIT', 'Audit Log', '08', 'Administration', 'admin/audit', 'ACTIVE', 'Phase 1', 84, '', 'list']
];

/**
 * Pengaturan sistem bawaan. Nilai kosong = belum ditentukan perusahaan.
 * (Passing grade, rumus PIQ, dsb. sengaja TIDAK diisi asumsi.)
 */
var DEFAULT_SETTINGS = [
  // id, value, group, description
  ['company_name', 'Kabobs Premium Kebab', 'Company Profile', 'Nama perusahaan'],
  ['timezone', 'Asia/Jakarta', 'Date & Timezone', 'Zona waktu operasional'],
  ['activation_verification', 'PHONE_LAST4', 'Authentication',
    'Verifikasi saat aktivasi akun pertama kali: PHONE_LAST4 (4 digit terakhir No. HP di master) atau NONE (cukup NIK)'],
  ['sl_crew_material_count', '4', 'Learning Period Rules', 'Jumlah materi wajib Crew per periode'],
  ['sl_leader_extra_count', '1', 'Learning Period Rules', 'Materi tambahan khusus Leader per periode'],
  ['material_read_method', 'CONFIRM', 'Completion Rules',
    'Verifikasi baca materi: OPEN (dibuka), CONFIRM (dibuka + konfirmasi peserta), MIN_TIME (konfirmasi setelah waktu minimal)'],
  ['material_min_seconds', '0', 'Completion Rules', 'Waktu minimal (detik) sebelum tombol konfirmasi aktif (untuk MIN_TIME)'],
  ['material_done_rule', 'POSTTEST_SUBMITTED', 'Completion Rules',
    'Definisi materi Done: POSTTEST_SUBMITTED (materi terverifikasi dibaca + post-test dikerjakan) atau POSTTEST_PASSED (+ lulus passing grade)'],
  ['sequential_unlock', 'TRUE', 'Completion Rules', 'Materi berikutnya terbuka setelah materi sebelumnya Done (TRUE/FALSE)'],
  ['allow_late_submission', 'TRUE', 'Completion Rules', 'Peserta masih boleh mengerjakan setelah deadline selama program belum Closed (TRUE/FALSE)'],
  ['outlet_completion_threshold', '100', 'Completion Rules',
    'Outlet dianggap Completed jika persentase peserta Completed >= nilai ini (%)'],
  ['reporting_cutoff_day', 'FRIDAY', 'Reporting Cut-Off', 'Hari update progres mingguan'],
  ['reporting_cutoff_time', '15:00', 'Reporting Cut-Off', 'Jam cut-off default laporan mingguan (HH:mm WIB)'],
  ['wa_closing_text', 'Mohon dukungan seluruh Store Leader untuk memastikan penyelesaian pembelajaran sesuai periode yang telah ditetapkan.\n\nTerima kasih.',
    'Reporting Cut-Off', 'Kalimat penutup WhatsApp summary'],
  ['inactive_on_sync', 'TRUE', 'Data Import',
    'Karyawan yang tidak ada lagi di Bank Data dianggap resign: otomatis nonaktif & akses login ditutup (TRUE/FALSE)'],
  ['sync_interval_hours', '6', 'Data Import', 'Interval sinkronisasi otomatis dari Bank Data (jam)'],
  ['sync_max_deactivate_pct', '15', 'Data Import',
    'Pengaman: jika dalam satu sinkronisasi > nilai ini (%) karyawan aktif akan dinonaktifkan sekaligus, penonaktifan dibatalkan (kemungkinan sheet sumber bermasalah)'],
  ['wa_provider', 'TEST', 'WhatsApp', 'Gateway WhatsApp: WABLAS (kirim sungguhan) atau TEST (hanya dicatat di log)'],
  ['wablas_domain', 'https://pati.wablas.com', 'WhatsApp', 'Domain server Wablas sesuai akun Anda (lihat dashboard Wablas)'],
  ['app_url', '', 'WhatsApp', 'URL web app yang dicantumkan di pesan (kosong = URL deployment otomatis)']
];

// ===== 00b_ColMeta.gs =====
/** Tipe kolom Postgres (dibuat otomatis dari skema). */
var COLMETA = {"audit_logs":{"at":"ts","action":"text","detail":"json","entity":"text","id":"text","employee_id":"text","entity_id":"text","user_id":"text"},"learning_programs":{"updated_at":"ts","created_by":"text","id":"text","description":"text","created_at":"ts","name":"text","program_type":"text","status":"text"},"assessment_questions":{"assessment_id":"text","sort":"num","status":"text","text":"text","created_at":"ts","weight":"num","id":"text"},"employee_placement_history":{"outlet_id":"text","created_by":"text","employee_id":"text","note":"text","created_at":"ts","change_type":"text","department_id":"text","end_date":"date","area_id":"text","id":"text","position_id":"text","effective_date":"date"},"self_learning_program_materials":{"revision":"num","material_version_id":"text","id":"text","target":"text","assessment_id":"text","status":"text","slot":"text","program_id":"text","created_at":"ts","revision_note":"text","created_by":"text","material_id":"text"},"piq_scoring_configurations":{"status":"text","version":"text","config":"json","id":"text","name":"text","activated_at":"ts","created_at":"ts","activated_by":"text","created_by":"text"},"learning_program_periods":{"year":"num","created_at":"ts","month":"num","id":"text","end_date":"date","start_date":"date","program_id":"text"},"learning_material_versions":{"material_id":"text","created_at":"ts","notes":"text","created_by":"text","storage_path":"text","file_id":"text","mime":"text","url":"text","id":"text","content_type":"text","file_name":"text","size_bytes":"num","version_no":"num"},"user_role_assignments":{"auto":"bool","created_at":"ts","created_by":"text","role_id":"text","id":"text","scope_type":"text","user_id":"text","scope_ids":"arr"},"learning_completions":{"material_id":"text","assignment_id":"text","employee_id":"text","read_method":"text","program_id":"text","id":"text","read_at":"ts","updated_at":"ts"},"learning_activities":{"assignment_id":"text","material_id":"text","action":"text","at":"ts","employee_id":"text","seconds":"num","program_id":"text","id":"text"},"assessment_attempts":{"violation_log":"json","program_id":"text","id":"text","employee_id":"text","external_ref":"text","submitted_at":"ts","started_at":"ts","deadline_at":"ts","attempt_no":"num","violations":"num","source":"text","material_id":"text","option_order":"json","question_order":"json","status":"text","assessment_id":"text"},"permissions":{"description":"text","id":"text","module":"text"},"departments":{"created_at":"ts","org_id":"text","name":"text","status":"text","id":"text"},"assessments":{"id":"text","context":"text","max_violations":"num","passing_grade":"num","randomize_q":"bool","version":"num","material_id":"text","max_attempts":"num","time_limit_min":"num","num_questions":"num","status":"text","anti_cheat":"bool","created_at":"ts","updated_at":"ts","title":"text","retake_policy":"text","randomize_a":"bool","created_by":"text","answer_key_visibility":"text","result_visibility":"text"},"employees":{"department_id":"text","id":"text","created_at":"ts","position_id":"text","employment_status":"text","join_date":"date","gender":"text","outlet_id":"text","updated_at":"ts","area_id":"text","data_label":"text","note":"text","name":"text","source":"text","phone":"text"},"self_learning_participants":{"employee_id":"text","status":"text","area_id":"text","category":"text","id":"text","outlet_id":"text","required_count":"num","position_id":"text","added_at":"ts","program_id":"text"},"piq_final_reports":{"generated_at":"ts","status":"text","id":"text","config_version":"text","finalized_by":"text","generated_by":"text","config_id":"text","finalized_at":"ts","revision_of":"text","program_id":"text","summary":"json","revision_note":"text","config_snapshot":"json"},"roles":{"name":"text","is_future":"bool","scope_hint":"text","description":"text","permissions":"arr","id":"text"},"wa_schedules":{"day":"text","updated_at":"ts","name":"text","created_at":"ts","last_result":"text","created_by":"text","id":"text","mode":"text","status":"text","last_run":"ts","report":"text","save_snapshot":"bool","time":"text"},"import_logs":{"by":"text","import_type":"text","detail":"json","at":"ts","id":"text","source":"text","inserted":"num","skipped":"num","updated":"num","total":"num"},"positions":{"category":"text","status":"text","employee_group":"text","id":"text","access_role":"text","created_at":"ts","sl_category":"text","name":"text"},"app_properties":{"id":"text","value":"text"},"report_files":{"name":"text","id":"text","created_at":"ts","content":"text"},"organizations":{"name":"text","created_at":"ts","id":"text"},"system_settings":{"description":"text","id":"text","group":"text","updated_at":"ts","updated_by":"text","value":"text"},"assessment_results":{"assessment_id":"text","source":"text","max_score":"num","attempt_no":"num","created_at":"ts","employee_id":"text","id":"text","material_id":"text","score":"num","external_ref":"text","submitted_at":"ts","program_id":"text","completion_status":"text","score_pct":"num","passing_status":"text","attempt_id":"text"},"assessment_answers":{"is_correct":"bool","attempt_id":"text","id":"text","option_id":"text","question_id":"text","weight":"num"},"self_learning_programs":{"closed_at":"ts","published_at":"ts","target_participant":"text","id":"text","period_id":"text","closed_by":"text","published_by":"text","created_at":"ts","revision":"num","program_id":"text","publication_status":"text"},"weekly_report_snapshots":{"filters":"json","note":"text","program_id":"text","detail_file_id":"text","detail_path":"text","generated_at":"ts","cutoff_at":"ts","id":"text","area_filter":"text","generated_by":"text","summary":"json"},"learning_assignments":{"created_at":"ts","program_id":"text","status":"text","slot":"text","assessment_id":"text","material_id":"text","employee_id":"text","id":"text","participant_id":"text","material_version_id":"text","deadline":"ts"},"assessment_question_options":{"sort":"num","question_id":"text","text":"text","id":"text","is_correct":"bool"},"wa_logs":{"mode":"text","response":"text","status":"text","by":"text","at":"ts","batch_id":"text","chars":"num","target":"text","report":"text","id":"text","target_name":"text","is_group":"bool"},"outlets":{"manager_name":"text","area_id":"text","category":"text","id":"text","name":"text","created_at":"ts","updated_at":"ts","status":"text"},"module_registry":{"status":"text","sort":"num","description":"text","phase":"text","group_no":"text","id":"text","group_name":"text","icon":"text","name":"text","code":"text","route":"text"},"areas":{"status":"text","org_id":"text","manager_name":"text","id":"text","name":"text","updated_at":"ts","created_at":"ts"},"learning_materials":{"created_at":"ts","status":"text","code":"text","created_by":"text","updated_at":"ts","target_position":"text","content_type":"text","objective":"text","id":"text","category":"text","current_version_id":"text","description":"text","name":"text"},"piq_final_report_details":{"leader_avg":"num","employee_id":"text","area_id":"text","id":"text","level":"text","crew_avg":"num","outlet_score":"num","final_grade":"text","report_id":"text","completion_pct":"num","data":"json","outlet_id":"text"},"self_learning_progress":{"updated_at":"ts","progress_pct":"num","done_count":"num","id":"text","employee_id":"text","status":"text","program_id":"text","required_count":"num"},"users":{"last_login":"ts","status":"text","username":"text","id":"text","failed_count":"num","employee_id":"text","activated_at":"ts","created_at":"ts","password_hash":"text","auth_id":"text","updated_at":"ts","salt":"text","activation_code":"text","must_set_password":"text"},"wa_recipients":{"id":"text","target":"text","created_by":"text","purposes":"arr","type":"text","status":"text","scope_id":"text","scope_type":"text","created_at":"ts","name":"text","updated_at":"ts"}};

// ===== 01_Util.gs =====
/** 01_Util.gs — helper umum. */

function nowIso() { return new Date().toISOString(); }

function uid(prefix) {
  var r = Utilities.getUuid().replace(/-/g, '').slice(0, 10).toUpperCase();
  return (prefix ? prefix + '-' : '') + r;
}

function str(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return isNaN(v.getTime()) ? '' : v.toISOString();
  return String(v);
}
function num(v, def) {
  if (v === '' || v === null || v === undefined) return def === undefined ? 0 : def;
  var n = Number(v);
  return isNaN(n) ? (def === undefined ? 0 : def) : n;
}
function numOrNull(v) {
  if (v === '' || v === null || v === undefined) return null;
  var n = Number(v);
  return isNaN(n) ? null : n;
}
function bool(v) {
  if (v === true) return true;
  var s = String(v).toUpperCase();
  return s === 'TRUE' || s === '1' || s === 'YA' || s === 'Y';
}
function jparse(v, def) {
  if (v === '' || v === null || v === undefined) return def;
  try { return JSON.parse(v); } catch (e) { return def; }
}
function round(n, d) { var p = Math.pow(10, d || 0); return Math.round(n * p) / p; }
function pct(a, b) { return b > 0 ? round(a / b * 100, 1) : 0; }

function fmtDate(iso, pattern) {
  if (!iso) return '';
  var d = (iso instanceof Date) ? iso : new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  return Utilities.formatDate(d, TDES.TZ, pattern || 'dd MMM yyyy');
}

var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
function bulanNama(m) { return BULAN[(Number(m) || 1) - 1]; }

/** Tanggal lokal Jakarta "yyyy-MM-dd" + jam -> ISO UTC. */
function jktToIso(dateStr, timeStr) {
  // Asia/Jakarta = UTC+7 tanpa DST
  var p = String(dateStr).split('-');
  var t = String(timeStr || '00:00').split(':');
  var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], (+t[0] || 0) - 7, +t[1] || 0, +t[2] || 0));
  return d.toISOString();
}
/** Akhir hari (23:59:59 WIB) untuk tanggal "yyyy-MM-dd". */
function jktEndOfDayIso(dateStr) { return jktToIso(dateStr, '23:59:59'); }

function normName(s) { return String(s || '').toUpperCase().replace(/\s+/g, ' ').trim(); }
function titleCase(s) {
  return String(s || '').toLowerCase().replace(/\b([a-z])/g, function (m) { return m.toUpperCase(); }).trim();
}

/** Parse tanggal dari sheet sumber: Date object, "10-Jan-2025", "09-Sep-19", "2025-01-10". */
function parseLooseDate(v) {
  if (!v) return '';
  if (v instanceof Date) return isNaN(v.getTime()) ? '' : Utilities.formatDate(v, TDES.TZ, 'yyyy-MM-dd');
  var s = String(v).trim();
  var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return m[1] + '-' + pad2(m[2]) + '-' + pad2(m[3]);
  var mon = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, mei: 5, jun: 6, jul: 7, aug: 8, agu: 8, agt: 8, sep: 9, oct: 10, okt: 10, nov: 11, dec: 12, des: 12 };
  m = s.match(/^(\d{1,2})[-\/ ]([A-Za-z]{3})[A-Za-z]*[-\/ ](\d{2,4})$/);
  if (m && mon[m[2].toLowerCase()]) {
    var y = +m[3]; if (y < 100) y += 2000;
    return y + '-' + pad2(mon[m[2].toLowerCase()]) + '-' + pad2(m[1]);
  }
  m = s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
  if (m) return m[3] + '-' + pad2(m[2]) + '-' + pad2(m[1]);
  return '';
}
function pad2(n) { n = String(n); return n.length < 2 ? '0' + n : n; }

function shuffle(arr) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

function groupBy(arr, keyFn) {
  var m = {};
  arr.forEach(function (x) { var k = keyFn(x); (m[k] = m[k] || []).push(x); });
  return m;
}
function indexBy(arr, key) {
  var m = {};
  arr.forEach(function (x) { m[x[key]] = x; });
  return m;
}

function assert(cond, msg) { if (!cond) throw new Error(msg); }

function sanitizeText(s, max) {
  s = String(s === undefined || s === null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  if (max && s.length > max) s = s.slice(0, max);
  return s; // pencegahan formula injection dilakukan di DB layer
}

/** Akun sudah aktif bila sudah membuat password: versi Supabase → activated_at terisi; versi lama → password_hash. */
function isActivated(u) {
  if (!u) return false;
  if (u.activated_at) return true;
  return !bool(u.must_set_password) && !!u.password_hash;
}

// ===== 01b_Stub.gs =====
/** Versi Supabase: cache berbasis Sheets tidak diperlukan (Postgres sudah cepat). */
var Cache2 = { enabled: false, getJson: function () { return null; }, putJson: function () { return false; },
  bump: function () { }, resetMem: function () { }, dataKey: function () { return ''; }, tableVer: function () { return ''; } };
var RESPONSE_CACHE = {};
var Warm = { SKIP: {}, run: function () { } };
function responseCacheKey() { return ''; }

// ===== 02_Db.gs =====
/**
 * 02_Db.gs — lapisan database TDES di atas Postgres (Supabase).
 * Antarmuka SAMA dengan versi Google Sheets (all/get/find/first/insert/update/...),
 * sehingga seluruh logika bisnis yang sudah teruji tidak berubah.
 *
 * Cara kerja:
 *  - Tabel dibaca utuh sekali per request lewat PGIO.load(table) → dikonversi ke format teks
 *    seperti di Sheets ('' untuk kosong, 'TRUE'/'FALSE', JSON sebagai string, daftar dipisah koma).
 *  - Semua penulisan dicatat berurutan (_ops) dan dikirim ke Postgres saat DB.commit()
 *    dalam SATU transaksi (semua berhasil atau semua batal).
 */
var DB = (function () {
  var _cache = {};
  var _ops = [];
  /** Tabel log yang hanya ditambah: penulisan tidak perlu membaca seluruh tabel lebih dulu. */
  var APPEND_ONLY = { audit_logs: 1, wa_logs: 1, learning_activities: 1 };

  // ---------- konversi nilai ----------
  function toText(v) {
    if (v === null || v === undefined) return '';
    if (v instanceof Date) return isNaN(v.getTime()) ? '' : v.toISOString();
    if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
    if (typeof v === 'object') return JSON.stringify(v);
    return String(v);
  }
  /** nilai dari Postgres (hasil to_json) → teks gaya Sheets */
  function fromPg(type, v) {
    if (v === null || v === undefined) return '';
    switch (type) {
      case 'ts': { var d = new Date(v); return isNaN(d.getTime()) ? String(v) : d.toISOString(); }
      case 'json': return typeof v === 'string' ? JSON.stringify(v) : JSON.stringify(v);
      case 'arr': return Array.isArray(v) ? v.join(',') : String(v);
      case 'bool': return v ? 'TRUE' : 'FALSE';
      default: return typeof v === 'object' ? JSON.stringify(v) : String(v);
    }
  }
  /** teks gaya Sheets → nilai JSON bertipe untuk Postgres */
  function toPg(type, v) {
    if (v === null || v === undefined) return null;
    if (typeof v === 'string' && v === '') return type === 'arr' ? [] : null;
    switch (type) {
      case 'bool':
        if (typeof v === 'boolean') return v;
        var s = String(v).trim().toUpperCase();
        return s === 'TRUE' || s === '1' || s === 'YA' || s === 'Y' || s === 'YES';
      case 'num':
        var n = Number(v); return isFinite(n) ? n : null;
      case 'json':
        if (typeof v !== 'string') return v;
        try { return JSON.parse(v); } catch (e) { return v; }
      case 'arr':
        if (Array.isArray(v)) return v;
        return String(v).split(',').map(function (x) { return x.trim(); }).filter(String);
      case 'date': case 'ts':
        if (v instanceof Date) return v.toISOString();
        return String(v);
      default:
        return typeof v === 'object' ? JSON.stringify(v) : String(v);
    }
  }
  function meta(table) {
    var m = COLMETA[table];
    if (!m) throw new Error('Skema tidak dikenal: ' + table);
    return m;
  }

  function load(table) {
    if (_cache[table]) return _cache[table];
    var headers = SCHEMA[table];
    if (!headers) throw new Error('Skema tidak dikenal: ' + table);
    var m = meta(table);
    var cols = Object.keys(m);
    var raw = PGIO.load(table);
    var rows = [], idx = {};
    for (var i = 0; i < raw.length; i++) {
      var r = raw[i], o = {};
      for (var c = 0; c < cols.length; c++) o[cols[c]] = fromPg(m[cols[c]], r[cols[c]]);
      for (var h = 0; h < headers.length; h++) if (!(headers[h] in o)) o[headers[h]] = '';
      rows.push(o); idx[o.id] = o;
    }
    _cache[table] = { headers: headers, cols: cols, rows: rows, idx: idx };
    return _cache[table];
  }

  function pgRow(table, obj, keys) {
    var m = meta(table), out = {};
    keys.forEach(function (k) { if (m[k]) out[k] = toPg(m[k], obj[k]); });
    return out;
  }
  function norm(v) { return toText(v); }

  function clean(o) {
    var c = {};
    for (var k in o) if (k !== '_row') c[k] = o[k];
    return c;
  }

  return {
    ss: function () { throw new Error('Spreadsheet tidak dipakai di versi Supabase.'); },
    sheet: function () { throw new Error('Spreadsheet tidak dipakai di versi Supabase.'); },
    reset: function () { this.commit(); _cache = {}; },
    invalidate: function (table) { delete _cache[table]; },
    /** Kirim semua perubahan ke Postgres (satu transaksi). */
    commit: function () {
      if (!_ops.length) return;
      var ops = _ops; _ops = [];
      PGIO.flush(ops);
    },
    pendingOps: function () { return _ops.length; },
    discard: function () { _ops = []; _cache = {}; },
    dirtyTables: function () { return []; },
    quietly: function (fn) { return fn(); },

    all: function (table) { return load(table).rows; },
    get: function (table, id) { return load(table).idx[id] || null; },
    find: function (table, fn) { return load(table).rows.filter(fn); },
    first: function (table, fn) {
      var rows = load(table).rows;
      for (var i = 0; i < rows.length; i++) if (fn(rows[i])) return rows[i];
      return null;
    },

    insert: function (table, obj) { return this.insertMany(table, [obj])[0]; },

    insertMany: function (table, objs) {
      if (!objs.length) return [];
      if (APPEND_ONLY[table] && !_cache[table]) {
        var mm = meta(table), now0 = nowIso();
        var rowsA = objs.map(function (o) {
          if (!o.id) o.id = uid(table.slice(0, 3).toUpperCase());
          if (mm.created_at && !o.created_at) o.created_at = now0;
          var c = {}; Object.keys(mm).forEach(function (h) { c[h] = norm(o[h]); }); return c;
        });
        var keysA = Object.keys(mm).filter(function (k) { return k === 'id' || objs.some(function (o) { return o[k] !== undefined && o[k] !== ''; }); });
        _ops.push({ op: 'insert', table: table, keys: keysA, rows: rowsA.map(function (o) { return pgRow(table, o, keysA); }) });
        return rowsA;
      }
      var t = load(table);
      var now = nowIso();
      var m = meta(table);
      objs.forEach(function (o) {
        if (!o.id) o.id = uid(table.slice(0, 3).toUpperCase());
        if (m.created_at && !o.created_at) o.created_at = now;
        if (t.idx[o.id]) throw new Error('ID duplikat pada ' + table + ': ' + o.id);
      });
      var out = objs.map(function (o) {
        var copy = {};
        t.cols.forEach(function (h) { copy[h] = norm(o[h]); });
        t.headers.forEach(function (h) { if (!(h in copy)) copy[h] = norm(o[h]); });
        t.rows.push(copy);
        t.idx[copy.id] = copy;
        return copy;
      });
      var keys = t.cols.filter(function (k) { return objs.some(function (o) { return o[k] !== undefined && o[k] !== ''; }) || k === 'id'; });
      _ops.push({ op: 'insert', table: table, keys: keys, rows: out.map(function (o) { return pgRow(table, o, keys); }) });
      return out;
    },

    update: function (table, id, patch) {
      var t = load(table);
      var o = t.idx[id];
      if (!o) throw new Error('Data tidak ditemukan (' + table + '): ' + id);
      var m = meta(table), applied = { id: id };
      for (var k in patch) if (m[k] && k !== 'id') { o[k] = norm(patch[k]); applied[k] = o[k]; }
      if (m.updated_at && !patch.updated_at) { o.updated_at = nowIso(); applied.updated_at = o.updated_at; }
      var keys = Object.keys(applied);
      _ops.push({ op: 'update', table: table, keys: keys, rows: [pgRow(table, applied, keys)] });
      return o;
    },

    /** Update banyak baris sekaligus. patches: [{id, ...fields}] */
    updateMany: function (table, patches) {
      if (!patches.length) return;
      var self = this;
      patches.forEach(function (p) {
        var c = {}; for (var k in p) if (k !== 'id') c[k] = p[k];
        self.update(table, p.id, c);
      });
    },

    /** Hapus fisik (hanya untuk data konfigurasi, bukan data transaksi). */
    remove: function (table, id) {
      var t = load(table);
      var o = t.idx[id];
      if (!o) return;
      delete t.idx[id];
      t.rows.splice(t.rows.indexOf(o), 1);
      _ops.push({ op: 'delete', table: table, ids: [id] });
    },

    clean: clean,
    cleanAll: function (rows) { return rows.map(clean); },
    _toPg: toPg, _fromPg: fromPg
  };
})();

/**
 * Menyusun operasi tertunda menjadi daftar perintah SQL (dipakai oleh PGIO di Node & Deno).
 * Operasi berurutan dengan jenis + tabel + kolom yang sama digabung menjadi satu perintah.
 * Hasil: [{sql, params:[json]}]
 */
function buildSqlBatches(ops) {
  var batches = [], cur = null;
  function keyOf(o) { return o.op + '|' + o.table + '|' + (o.keys ? o.keys.join(',') : ''); }
  ops.forEach(function (o) {
    var k = keyOf(o);
    if (cur && cur.k === k) {
      if (o.rows) cur.rows = cur.rows.concat(o.rows); else cur.ids = cur.ids.concat(o.ids);
    } else {
      cur = { k: k, op: o.op, table: o.table, keys: o.keys, rows: o.rows ? o.rows.slice() : null, ids: o.ids ? o.ids.slice() : null };
      batches.push(cur);
    }
  });
  function q(id) { return '"' + String(id).replace(/"/g, '""') + '"'; }
  return batches.map(function (b) {
    var t = 'public.' + q(b.table);
    if (b.op === 'insert') {
      var cols = b.keys.map(q).join(', ');
      return { sql: 'insert into ' + t + ' (' + cols + ') select ' + cols + ' from json_populate_recordset(null::' + t + ', $1::text::json)', params: [JSON.stringify(b.rows)] };
    }
    if (b.op === 'update') {
      var sets = b.keys.filter(function (x) { return x !== 'id'; }).map(function (c) { return q(c) + ' = s.' + q(c); }).join(', ');
      if (!sets) return null;
      // baris yang sama bisa di-update berkali-kali dalam satu batch → terapkan berurutan
      var seen = {}, dupe = b.rows.some(function (r) { if (seen[r.id]) return true; seen[r.id] = 1; return false; });
      if (dupe) {
        return { multi: b.rows.map(function (r) {
          return { sql: 'update ' + t + ' as d set ' + sets + ' from json_populate_record(null::' + t + ', $1::text::json) s where d.id = s.id', params: [JSON.stringify(r)] };
        }) };
      }
      return { sql: 'update ' + t + ' as d set ' + sets + ' from json_populate_recordset(null::' + t + ', $1::text::json) s where d.id = s.id', params: [JSON.stringify(b.rows)] };
    }
    return { sql: 'delete from ' + t + ' where id = any(select json_array_elements_text($1::text::json))', params: [JSON.stringify(b.ids)] };
  }).filter(Boolean).reduce(function (acc, x) { return acc.concat(x.multi ? x.multi : [x]); }, []);
}

/** Settings helper (dengan cache per eksekusi). */
var Settings = {
  get: function (key, def) {
    var s = DB.get('system_settings', key);
    if (!s) return def === undefined ? '' : def;
    return s.value;
  },
  bool: function (key) { return bool(this.get(key, 'FALSE')); },
  num: function (key, def) { return num(this.get(key, ''), def); }
};

/** Pengganti Script Properties: tabel app_properties (hanya bisa dibaca server). */
var AppProps = {
  getProperty: function (k) { var r = DB.get('app_properties', k); return r ? r.value : null; },
  setProperty: function (k, v) {
    if (DB.get('app_properties', k)) DB.update('app_properties', k, { value: String(v) });
    else DB.insert('app_properties', { id: k, value: String(v) });
  },
  deleteProperty: function (k) { DB.remove('app_properties', k); }
};

// ===== 03_Auth.gs =====
/**
 * 03_Auth.gs — autentikasi (NIK + password), aktivasi akun pertama kali,
 * sesi, RBAC, scope organisasi, rate limiting, audit log.
 */

var Auth = (function () {
  var cache = function () { return CacheService.getScriptCache(); };

  function hashPassword(password, salt) {
    var h = salt + '|' + password;
    for (var i = 0; i < TDES.HASH_ITER; i++) {
      h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + '|' + salt, Utilities.Charset.UTF_8));
    }
    return h;
  }

  function findUser(identifier) {
    var key = String(identifier || '').trim();
    if (!key) return null;
    var low = key.toLowerCase();
    return DB.first('users', function (u) {
      return String(u.username).toLowerCase() === low || String(u.employee_id) === key;
    });
  }

  function lockKey(identifier) { return 'lock_' + String(identifier).toLowerCase(); }

  function checkLocked(identifier) {
    var n = num(cache().get(lockKey(identifier)), 0);
    if (n >= TDES.LOGIN_MAX_FAIL) {
      throw new Error('Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit atau hubungi Admin Talent Development.');
    }
  }
  function registerFail(identifier) {
    var k = lockKey(identifier);
    var n = num(cache().get(k), 0) + 1;
    cache().put(k, String(n), TDES.LOGIN_LOCK_SEC);
  }

  function createSession(user) {
    var token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
    cache().put('sess_' + token, JSON.stringify({ uid: user.id, t: Date.now() }), TDES.SESSION_TTL_SEC);
    return token;
  }

  function employeeOf(user) { return user.employee_id ? DB.get('employees', user.employee_id) : null; }

  function verificationType(user) {
    if (user.activation_code) return 'CODE';
    var mode = Settings.get('activation_verification', 'PHONE_LAST4');
    if (mode === 'NONE') return 'NONE';
    var emp = employeeOf(user);
    var phone = emp ? String(emp.phone || '').replace(/\D/g, '') : '';
    if (phone.length >= 4) return 'PHONE_LAST4';
    return 'ADMIN'; // tidak ada data verifikasi -> minta kode aktivasi dari admin
  }

  return {
    hashPassword: hashPassword,

    /** Langkah 1 login: cek akun & apakah perlu aktivasi (set password). */
    checkAccount: function (identifier) {
      checkLocked(identifier);
      var u = findUser(identifier);
      if (!u) return { exists: false };
      if (u.status !== 'ACTIVE') return { exists: true, disabled: true };
      var emp = employeeOf(u);
      if (emp && emp.employment_status === 'INACTIVE') return { exists: true, disabled: true };
      var needs = bool(u.must_set_password) || !u.password_hash;
      return {
        exists: true,
        needsSetup: needs,
        verification: needs ? verificationType(u) : null,
        displayName: emp ? emp.name.split(' ')[0] : u.username
      };
    },

    login: function (identifier, password) {
      checkLocked(identifier);
      var u = findUser(identifier);
      if (!u || u.status !== 'ACTIVE' || !u.password_hash || bool(u.must_set_password)) {
        registerFail(identifier);
        throw new Error('NIK/username atau password salah.');
      }
      var emp = employeeOf(u);
      if (emp && emp.employment_status === 'INACTIVE') throw new Error('Akun karyawan nonaktif. Hubungi Admin.');
      if (hashPassword(password, u.salt) !== u.password_hash) {
        registerFail(identifier);
        DB.quietly(function () { DB.update('users', u.id, { failed_count: num(u.failed_count) + 1 }); });
        throw new Error('NIK/username atau password salah.');
      }
      cache().remove(lockKey(identifier));
      DB.quietly(function () { DB.update('users', u.id, { last_login: nowIso(), failed_count: 0 }); });
      return { token: createSession(u) };
    },

    /** Aktivasi pertama kali / setelah reset: verifikasi lalu set password. */
    activate: function (identifier, verification, newPassword) {
      checkLocked(identifier);
      var u = findUser(identifier);
      if (!u || u.status !== 'ACTIVE') throw new Error('Akun tidak ditemukan atau nonaktif.');
      if (!(bool(u.must_set_password) || !u.password_hash)) throw new Error('Akun sudah aktif. Silakan login dengan password Anda.');
      var type = verificationType(u);
      var v = String(verification || '').trim();
      var ok = false;
      if (type === 'NONE') ok = true;
      else if (type === 'CODE') ok = v.toUpperCase() === String(u.activation_code).toUpperCase();
      else if (type === 'PHONE_LAST4') {
        var phone = String(employeeOf(u).phone || '').replace(/\D/g, '');
        ok = v.replace(/\D/g, '') === phone.slice(-4);
      }
      else throw new Error('Data verifikasi belum tersedia. Minta kode aktivasi ke Admin Talent Development.');
      if (!ok) { registerFail(identifier); throw new Error('Data verifikasi tidak sesuai.'); }
      Auth.validatePassword(newPassword, u);
      var salt = Utilities.getUuid();
      DB.update('users', u.id, {
        password_hash: hashPassword(newPassword, salt), salt: salt,
        must_set_password: 'FALSE', activation_code: '', last_login: nowIso(), failed_count: 0
      });
      cache().remove(lockKey(identifier));
      Audit.log({ user_id: u.id, employee_id: u.employee_id }, 'ACCOUNT_ACTIVATED', 'users', u.id, '');
      return { token: createSession(u) };
    },

    validatePassword: function (pw, user) {
      pw = String(pw || '');
      if (pw.length < TDES.PASSWORD_MIN_LEN) throw new Error('Password minimal ' + TDES.PASSWORD_MIN_LEN + ' karakter.');
      if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) throw new Error('Password harus berisi kombinasi huruf dan angka.');
      if (user && (pw === user.username || pw === user.employee_id)) throw new Error('Password tidak boleh sama dengan NIK/username.');
    },

    changePassword: function (ctx, oldPw, newPw) {
      var u = DB.get('users', ctx.user.id);
      if (hashPassword(oldPw, u.salt) !== u.password_hash) throw new Error('Password lama salah.');
      Auth.validatePassword(newPw, u);
      var salt = Utilities.getUuid();
      DB.update('users', u.id, { password_hash: hashPassword(newPw, salt), salt: salt });
      Audit.log(ctx, 'PASSWORD_CHANGED', 'users', u.id, '');
      return { ok: true };
    },

    logout: function (token) { if (token) cache().remove('sess_' + token); return { ok: true }; },

    /** Resolve token -> context (user, employee, roles, permissions, scope). */
    context: function (token) {
      // Versi Supabase: identitas sudah diverifikasi Edge Function dari JWT (REQ.authId)
      if (typeof REQ !== 'undefined' && REQ && REQ.authId) {
        var au = DB.first('users', function (u) { return u.auth_id === REQ.authId; });
        if (!au || au.status !== 'ACTIVE') throw new Error('AUTH_REQUIRED');
        if (au.employee_id) {
          var ae = DB.get('employees', au.employee_id);
          if (!ae || ae.employment_status === 'INACTIVE') throw new Error('AUTH_REQUIRED');
        }
        return Auth.buildContext(au, token);
      }
      if (!token) throw new Error('AUTH_REQUIRED');
      var raw = cache().get('sess_' + token);
      if (!raw) throw new Error('AUTH_REQUIRED');
      var s = JSON.parse(raw);
      var user = DB.get('users', s.uid);
      if (!user || user.status !== 'ACTIVE') throw new Error('AUTH_REQUIRED');
      if (user.employee_id) {
        var emp = DB.get('employees', user.employee_id);
        if (!emp || emp.employment_status === 'INACTIVE') { cache().remove('sess_' + token); throw new Error('AUTH_REQUIRED'); }
      }
      cache().put('sess_' + token, raw, TDES.SESSION_TTL_SEC); // sliding expiry
      // rate limit sederhana per sesi
      var rk = 'rate_' + token.slice(0, 16) + '_' + Math.floor(Date.now() / 60000);
      var cnt = num(cache().get(rk), 0) + 1;
      cache().put(rk, String(cnt), 70);
      if (cnt > TDES.API_RATE_PER_MIN) throw new Error('Terlalu banyak permintaan. Tunggu sebentar.');
      return Auth.buildContext(user, token);
    },

    buildContext: function (user, token) {
      var emp = employeeOf(user);
      var assigns = DB.find('user_role_assignments', function (a) { return a.user_id === user.id; });
      var roles = [], perms = {}, all = false, areaIds = {}, outletIds = {}, self = false;
      assigns.forEach(function (a) {
        var role = DB.get('roles', a.role_id);
        if (!role) return;
        roles.push(role.id);
        if (role.permissions === '*') PERMISSIONS.forEach(function (p) { perms[p[0]] = true; });
        else String(role.permissions || '').split(',').forEach(function (p) { if (p) perms[p.trim()] = true; });
        var st = a.scope_type || role.scope_hint;
        if (st === 'ALL') all = true;
        else if (st === 'AREA') String(a.scope_ids || '').split(',').forEach(function (x) { if (x) areaIds[x] = true; });
        else if (st === 'OUTLET') String(a.scope_ids || '').split(',').forEach(function (x) { if (x) outletIds[x] = true; });
        else if (st === 'OWN_OUTLET') { if (emp && emp.outlet_id) outletIds[emp.outlet_id] = true; }
        else if (st === 'SELF') self = true;
      });
      return {
        token: token,
        user: user,
        employee: emp,
        roles: roles,
        perms: perms,
        scope: { all: all, areaIds: areaIds, outletIds: outletIds, self: self }
      };
    },

    can: function (ctx, perm) { return !!ctx.perms[perm]; },
    require: function (ctx, perm) {
      if (!ctx.perms[perm]) throw new Error('Akses ditolak: Anda tidak memiliki izin untuk tindakan ini.');
    },

    /** Apakah karyawan (berdasarkan outlet/area saat ini atau snapshot) berada dalam scope user. */
    inScope: function (ctx, areaId, outletId, employeeId) {
      var s = ctx.scope;
      if (s.all) return true;
      if (areaId && s.areaIds[areaId]) return true;
      if (outletId && s.outletIds[outletId]) return true;
      if (employeeId && ctx.employee && ctx.employee.id === employeeId) return true;
      return false;
    },

    /** Daftar area yang boleh dilihat (null = semua). */
    scopeAreaIds: function (ctx) {
      if (ctx.scope.all) return null;
      var ids = Object.keys(ctx.scope.areaIds);
      Object.keys(ctx.scope.outletIds).forEach(function (oid) {
        var o = DB.get('outlets', oid);
        if (o && ids.indexOf(o.area_id) < 0) ids.push(o.area_id);
      });
      return ids;
    }
  };
})();

var Audit = {
  log: function (ctx, action, entity, entityId, detail) {
    try {
      DB.quietly(function () { DB.insert('audit_logs', {
        id: uid('LOG'), at: nowIso(),
        user_id: ctx && ctx.user ? ctx.user.id : (ctx && ctx.user_id) || 'SYSTEM',
        employee_id: ctx && ctx.employee ? ctx.employee.id : (ctx && ctx.employee_id) || '',
        action: action, entity: entity || '', entity_id: entityId || '',
        detail: typeof detail === 'string' ? detail.slice(0, 4000) : JSON.stringify(detail || '').slice(0, 4000)
      }); });
    } catch (e) { console.error('Audit gagal: ' + e); }
  }
};

// ===== 04_Org.gs =====
/**
 * 04_Org.gs — struktur organisasi (Company → Area → Outlet → Employee),
 * master jabatan, master karyawan, mutasi, sinkronisasi Bank Data, import file.
 */

var Org = (function () {

  // ---------------- Klasifikasi jabatan ----------------
  function normalizePositionName(raw) {
    var s = String(raw || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (!s) return '';
    s = s.replace(/^pobation/i, 'Probation').replace(/\bjr\.?\b/i, 'Junior');
    if (/^pic$/i.test(s)) return 'PIC';
    if (/^am$/i.test(s)) return 'Area Manager';
    if (/^aspv$/i.test(s)) return 'Assistant Supervisor';
    if (/^store spv$/i.test(s)) return 'Store Supervisor';
    return titleCase(s);
  }

  /** Klasifikasi bawaan (dapat diubah admin di Position Master). */
  function classifyPosition(name) {
    var n = name.toLowerCase();
    if (n === 'crew' || n === 'trainee') return { category: 'Outlet', group: 'Crew', sl: 'CREW', role: 'CREW' };
    if (/leader|^pic$|store supervisor/.test(n)) return { category: 'Outlet', group: 'Leader', sl: 'LEADER', role: 'STORE_LEADER' };
    if (/area manager|supervisor|manager|head/.test(n)) return { category: 'Managerial', group: 'Managerial', sl: 'NONE', role: '' };
    return { category: 'Perlu Klasifikasi', group: '', sl: 'NONE', role: '' };
  }

  function ensurePosition(name, created) {
    if (!name) return null;
    var key = normName(name);
    var p = DB.first('positions', function (x) { return normName(x.name) === key; });
    if (p) return p;
    var c = classifyPosition(name);
    p = DB.insert('positions', {
      id: uid('POS'), name: name, category: c.category, employee_group: c.group,
      sl_category: c.sl, access_role: c.role, status: 'ACTIVE'
    });
    if (created) created.push(name);
    return p;
  }

  function defaultOrgId() {
    var o = DB.all('organizations')[0];
    return o ? o.id : 'ORG-KABOBS';
  }

  // ---------------- Pembacaan Bank Data ----------------
  function readSource() {
    var src = SpreadsheetApp.openById(TDES.SOURCE_SPREADSHEET_ID);
    var shE = src.getSheetByName(TDES.SOURCE_EMPLOYEE_SHEET);
    var shO = src.getSheetByName(TDES.SOURCE_OUTLET_SHEET);
    if (!shE) throw new Error('Sheet "' + TDES.SOURCE_EMPLOYEE_SHEET + '" tidak ditemukan di Bank Data.');
    var outletArea = {}, outletInfo = {}, amArea = {};
    if (shO) {
      var ov = shO.getDataRange().getValues();
      var hi = -1, cA, cO, cM, cK;
      for (var i = 0; i < Math.min(ov.length, 20); i++) {
        var row = ov[i].map(function (x) { return normName(x); });
        if (row.indexOf('OUTLET') >= 0 && row.indexOf('AREA') >= 0) {
          hi = i; cA = row.indexOf('AREA'); cO = row.indexOf('OUTLET'); cM = row.indexOf('AREA MANAGER'); cK = row.indexOf('KATEGORI');
          break;
        }
      }
      if (hi >= 0) {
        var curArea = '';
        for (var j = hi + 1; j < ov.length; j++) {
          var r = ov[j];
          if (r[cA]) curArea = String(r[cA]).trim();
          var on = String(r[cO] || '').trim();
          if (!on) continue;
          outletArea[normName(on)] = curArea;
          outletInfo[normName(on)] = { name: on, area: curArea, am: cM >= 0 ? String(r[cM] || '').trim() : '', category: cK >= 0 ? String(r[cK] || '').trim() : '' };
          var am = cM >= 0 ? normName(r[cM]) : '';
          if (am && !amArea[am]) amArea[am] = curArea;
        }
      }
    }
    var ev = shE.getDataRange().getValues();
    var h = -1, col = {};
    for (var k = 0; k < Math.min(ev.length, 20); k++) {
      var hr = ev[k].map(function (x) { return normName(x); });
      if (hr.indexOf('NIK') >= 0 && hr.indexOf('NAMA') >= 0) {
        h = k;
        hr.forEach(function (name, idx) { if (name) col[name] = idx; });
        break;
      }
    }
    if (h < 0) throw new Error('Header NIK/NAMA tidak ditemukan di sheet ' + TDES.SOURCE_EMPLOYEE_SHEET);
    var cHp = col['NO. HP'] !== undefined ? col['NO. HP'] : col['NO HP'];
    var records = [];
    var curOutlet = '', curAm = '';
    for (var m = h + 1; m < ev.length; m++) {
      var e = ev[m];
      if (e[col['OUTLET']]) curOutlet = String(e[col['OUTLET']]).trim();
      if (col['AREA MANAGER'] !== undefined && e[col['AREA MANAGER']]) curAm = String(e[col['AREA MANAGER']]).trim();
      var name = String(e[col['NAMA']] || '').trim();
      if (!name) continue;
      var info = outletInfo[normName(curOutlet)];
      var area = outletArea[normName(curOutlet)] || amArea[normName(curAm)] || '';
      records.push({
        rowNo: m + 1,
        nik: String(e[col['NIK']] || '').replace(/\.0$/, '').trim(),
        name: name,
        position: String(e[col['JABATAN']] || ''),
        outlet: curOutlet,
        outlet_category: info ? info.category : '',
        area: area,
        area_inferred: !outletArea[normName(curOutlet)] && !!area,
        am: curAm,
        gender: col['JENIS KELAMIN'] !== undefined ? String(e[col['JENIS KELAMIN']] || '').trim() : '',
        join_date: col['JOIN DATE'] !== undefined ? parseLooseDate(e[col['JOIN DATE']]) : '',
        phone: cHp !== undefined ? String(e[cHp] || '').replace(/\D/g, '') : '',
        note: cHp !== undefined ? String(e[cHp + 1] || '').trim() : ''
      });
    }
    return { records: records, outletInfo: outletInfo };
  }

  // ---------------- Pipeline import karyawan ----------------
  /**
   * records: [{nik,name,position,outlet,area,gender,join_date,phone,note,status?}]
   * opts: {apply:boolean, source:'BANK_DATA'|'FILE', deactivateMissing:boolean, sourceLabel, outletInfo}
   */
  function processEmployeeRecords(ctx, records, opts) {
    var apply = !!opts.apply;
    var today = Utilities.formatDate(new Date(), TDES.TZ, 'yyyy-MM-dd');
    var res = {
      total: records.length, newEmployees: [], updated: [], movements: [], skippedNoNik: [], duplicates: [],
      newAreas: [], newOutlets: [], newPositions: [], missingFromSource: [], warnings: [], unchanged: 0
    };

    // Area & outlet maps
    var pendAreas = [], pendOutlets = [], outletPatch = {};
    var areasByName = {};
    DB.all('areas').forEach(function (a) { areasByName[normName(a.name)] = a; });
    var outletsByName = {};
    DB.all('outlets').forEach(function (o) { outletsByName[normName(o.name)] = o; });

    function getArea(name) {
      var key = normName(name || 'BELUM DITENTUKAN');
      if (areasByName[key]) return areasByName[key];
      var a = { id: uid('AREA'), org_id: defaultOrgId(), name: name || 'BELUM DITENTUKAN', manager_name: '', status: 'ACTIVE' };
      res.newAreas.push(a.name);
      pendAreas.push(a);
      areasByName[key] = a;
      return a;
    }
    function getOutlet(name, areaName, category, am) {
      var key = normName(name);
      var area = getArea(areaName);
      var o = outletsByName[key];
      if (o) {
        var op = outletPatch[o.id] || { id: o.id };
        var ch = false;
        if (areaName && o.area_id !== area.id && !op.area_id) {
          op.area_id = area.id; ch = true;
          res.warnings.push('Outlet ' + o.name + ' dipindah ke ' + area.name);
        }
        if (category && o.category !== category && !op.category) { op.category = category; ch = true; }
        if (am && o.manager_name !== am && !op.manager_name) { op.manager_name = am; ch = true; }
        if (ch) outletPatch[o.id] = op;
        return op.area_id ? { id: o.id, area_id: op.area_id, name: o.name } : o;
      }
      o = { id: uid('OUT'), area_id: area.id, name: name, category: category || '', manager_name: am || '', status: 'ACTIVE' };
      res.newOutlets.push(name + ' (' + area.name + ')');
      pendOutlets.push(o);
      outletsByName[key] = o;
      return o;
    }

    // Outlet dari LIST OUTLET (agar outlet tanpa karyawan tetap tercatat)
    if (opts.outletInfo) {
      Object.keys(opts.outletInfo).forEach(function (k) {
        var inf = opts.outletInfo[k];
        getOutlet(inf.name, inf.area, inf.category, inf.am);
      });
    }

    var seen = {};
    var newEmp = [], newHist = [], empPatches = [], histClose = [];
    var openHist = {};
    DB.all('employee_placement_history').forEach(function (h) { if (!h.end_date) openHist[h.employee_id] = h; });

    records.forEach(function (r) {
      var nik = String(r.nik || '').trim();
      if (!nik) { res.skippedNoNik.push({ row: r.rowNo, name: r.name, outlet: r.outlet, position: r.position }); return; }
      if (!/^[A-Za-z0-9._-]{2,30}$/.test(nik)) { res.warnings.push('NIK tidak valid baris ' + r.rowNo + ': ' + nik); return; }
      if (seen[nik]) {
        res.duplicates.push({ nik: nik, name: r.name, outlet: r.outlet, keptName: seen[nik].name, keptOutlet: seen[nik].outlet });
        return;
      }
      seen[nik] = r;
      if (r.area_inferred) { var wmsg = 'Outlet ' + r.outlet + ' tidak ada di LIST OUTLET; area disimpulkan dari Area Manager (' + r.area + ').'; if (res.warnings.indexOf(wmsg) < 0) res.warnings.push(wmsg); }
      var posName = normalizePositionName(r.position);
      var pos = posName ? (apply ? ensurePosition(posName, res.newPositions)
        : (DB.first('positions', function (x) { return normName(x.name) === normName(posName); }) || (res.newPositions.indexOf(posName) < 0 && res.newPositions.push(posName), { id: 'NEW:' + posName }))) : null;
      var outlet = r.outlet ? getOutlet(r.outlet, r.area, r.outlet_category, r.am) : null;
      var areaId = outlet ? outlet.area_id : (r.area ? getArea(r.area).id : '');
      var ex = DB.get('employees', nik);
      var fields = {
        name: sanitizeText(r.name, 120), gender: sanitizeText(r.gender, 20), join_date: r.join_date || '',
        phone: String(r.phone || '').replace(/\D/g, ''), note: sanitizeText(r.note, 300)
      };
      if (!ex) {
        var emp = {
          id: nik, position_id: pos ? pos.id : '', department_id: '', area_id: areaId, outlet_id: outlet ? outlet.id : '',
          employment_status: r.status || 'ACTIVE', source: opts.source, data_label: 'REAL'
        };
        for (var f in fields) emp[f] = fields[f];
        newEmp.push(emp);
        res.newEmployees.push({ nik: nik, name: r.name, outlet: r.outlet, position: posName });
        newHist.push({
          id: uid('PLH'), employee_id: nik, change_type: 'NEW_HIRE', area_id: areaId, outlet_id: outlet ? outlet.id : '',
          position_id: pos ? pos.id : '', department_id: '', effective_date: r.join_date || today, end_date: '',
          note: 'Import ' + (opts.sourceLabel || opts.source), created_by: ctx.user.id
        });
        return;
      }
      var patch = { id: nik };
      var changed = false;
      for (var g in fields) if (fields[g] && fields[g] !== ex[g]) { patch[g] = fields[g]; changed = true; }
      if (ex.employment_status === 'INACTIVE' && opts.source === 'BANK_DATA') {
        patch.employment_status = 'ACTIVE'; changed = true;
        res.warnings.push(nik + ' ' + ex.name + ' muncul kembali di Bank Data, diaktifkan kembali.');
      }
      var newOutletId = outlet ? outlet.id : ex.outlet_id;
      var newPosId = pos ? pos.id : ex.position_id;
      var moveTypes = [];
      if (newOutletId !== ex.outlet_id) moveTypes.push(areaId !== ex.area_id ? 'MUTASI_AREA' : 'MUTASI_OUTLET');
      if (newPosId !== ex.position_id) moveTypes.push('PERUBAHAN_JABATAN');
      if (moveTypes.length) {
        patch.outlet_id = newOutletId; patch.area_id = areaId || ex.area_id; patch.position_id = newPosId; changed = true;
        var fromO = DB.get('outlets', ex.outlet_id), fromP = DB.get('positions', ex.position_id);
        res.movements.push({
          nik: nik, name: ex.name, type: moveTypes.join(' + '),
          from: (fromO ? fromO.name : '-') + ' / ' + (fromP ? fromP.name : '-'),
          to: (outlet ? outlet.name : '-') + ' / ' + (posName || '-')
        });
        if (openHist[nik]) histClose.push({ id: openHist[nik].id, end_date: today });
        newHist.push({
          id: uid('PLH'), employee_id: nik, change_type: moveTypes.join('+'), area_id: patch.area_id, outlet_id: newOutletId,
          position_id: newPosId, department_id: ex.department_id, effective_date: today, end_date: '',
          note: 'Terdeteksi saat sinkronisasi ' + (opts.sourceLabel || opts.source), created_by: ctx.user.id
        });
      }
      if (changed) { empPatches.push(patch); if (!moveTypes.length) res.updated.push({ nik: nik, name: ex.name }); }
      else res.unchanged++;
    });

    if (opts.deactivateMissing !== undefined) {
      var activeBank = DB.all('employees').filter(function (e) { return e.source === 'BANK_DATA' && e.employment_status !== 'INACTIVE'; });
      var missing = activeBank.filter(function (e) { return !seen[e.id]; });
      var maxPct = Settings.num('sync_max_deactivate_pct', 15);
      var blocked = opts.deactivateMissing && activeBank.length > 0 && (missing.length / activeBank.length * 100) > maxPct;
      if (blocked) {
        res.deactivationBlocked = true;
        res.warnings.push('PENGAMAN AKTIF: ' + missing.length + ' dari ' + activeBank.length + ' karyawan aktif tidak ditemukan di Bank Data (> ' + maxPct +
          '%). Penonaktifan dibatalkan karena kemungkinan sheet sumber sedang bermasalah. Periksa Bank Data lalu sinkronkan ulang.');
      }
      res.deactivated = [];
      missing.forEach(function (e) {
        {
          var o = DB.get('outlets', e.outlet_id);
          res.missingFromSource.push({ nik: e.id, name: e.name, outlet: o ? o.name : '' });
          if (opts.deactivateMissing && !blocked) {
            res.deactivated.push({ nik: e.id, name: e.name, outlet: o ? o.name : '' });
            empPatches.push({ id: e.id, employment_status: 'INACTIVE' });
            if (openHist[e.id]) histClose.push({ id: openHist[e.id].id, end_date: today });
            newHist.push({
              id: uid('PLH'), employee_id: e.id, change_type: 'NONAKTIF', area_id: e.area_id, outlet_id: e.outlet_id,
              position_id: e.position_id, department_id: e.department_id, effective_date: today, end_date: today,
              note: 'Tidak ditemukan di Bank Data — dianggap resign, akses ditutup otomatis', created_by: ctx.user.id
            });
          }
        }
      });
    }

    if (apply) {
      DB.insertMany('areas', pendAreas);
      DB.insertMany('outlets', pendOutlets);
      DB.updateMany('outlets', Object.keys(outletPatch).map(function (k) { return outletPatch[k]; }));
      DB.insertMany('employees', newEmp);
      DB.updateMany('employees', empPatches);
      DB.updateMany('employee_placement_history', histClose);
      DB.insertMany('employee_placement_history', newHist);
      var acc = Org.syncUserAccounts(ctx);
      res.usersCreated = acc.created;
      res.rolesUpdated = acc.rolesUpdated;
      // peserta program aktif mengikuti penempatan terbaru
      SelfLearning.refreshActiveParticipantPlacement();
      var log = DB.insert('import_logs', {
        id: uid('IMP'), import_type: 'EMPLOYEE', source: opts.sourceLabel || opts.source, at: nowIso(), by: ctx.user.id,
        total: res.total, inserted: res.newEmployees.length, updated: res.updated.length + res.movements.length,
        skipped: res.skippedNoNik.length + res.duplicates.length,
        detail: JSON.stringify({
          skippedNoNik: res.skippedNoNik, duplicates: res.duplicates, movements: res.movements,
          newOutlets: res.newOutlets, newPositions: res.newPositions, missingFromSource: res.missingFromSource, deactivated: res.deactivated || [],
          warnings: res.warnings.slice(0, 100)
        }).slice(0, 45000)
      });
      res.importLogId = log.id;
      Audit.log(ctx, 'EMPLOYEE_IMPORT', 'import_logs', log.id, {
        inserted: res.newEmployees.length, movements: res.movements.length, skipped: res.skippedNoNik.length + res.duplicates.length,
        deactivated: (res.deactivated || []).length, blocked: !!res.deactivationBlocked
      });
      PropertiesService.getScriptProperties().setProperty('LAST_SYNC', JSON.stringify({ at: nowIso(), by: ctx.user.id, source: opts.source,
        inserted: res.newEmployees.length, movements: res.movements.length, deactivated: (res.deactivated || []).length, blocked: !!res.deactivationBlocked }));
    }
    return res;
  }

  function positionRole(posId) {
    var p = DB.get('positions', posId);
    return p ? p.access_role : '';
  }

  return {
    normalizePositionName: normalizePositionName,
    classifyPosition: classifyPosition,
    ensurePosition: ensurePosition,

    previewSync: function (ctx) {
      Auth.require(ctx, 'emp.import');
      var s = readSource();
      return processEmployeeRecords(ctx, s.records, { apply: false, source: 'BANK_DATA', sourceLabel: 'Bank Data: ' + TDES.SOURCE_EMPLOYEE_SHEET, outletInfo: s.outletInfo, deactivateMissing: Settings.bool('inactive_on_sync') });
    },
    applySync: function (ctx) {
      Auth.require(ctx, 'emp.import');
      var s = readSource();
      return processEmployeeRecords(ctx, s.records, { apply: true, source: 'BANK_DATA', sourceLabel: 'Bank Data: ' + TDES.SOURCE_EMPLOYEE_SHEET, outletInfo: s.outletInfo, deactivateMissing: Settings.bool('inactive_on_sync') });
    },
    /** Dipanggil trigger berkala: Bank Data = sumber kebenaran. */
    autoSync: function () {
      var ctx = SYSTEM_CTX();
      var s2 = readSource();
      if (s2.records.length < 10) throw new Error('Bank Data terbaca kosong/tidak wajar (' + s2.records.length + ' baris). Sinkronisasi dibatalkan.');
      return processEmployeeRecords(ctx, s2.records, { apply: true, source: 'BANK_DATA', sourceLabel: 'Auto-sync Bank Data', outletInfo: s2.outletInfo, deactivateMissing: Settings.bool('inactive_on_sync') });
    },
    syncStatus: function (ctx) {
      Auth.require(ctx, 'emp.view');
      var last = jparse(PropertiesService.getScriptProperties().getProperty('LAST_SYNC'), null);
      var logs = DB.find('import_logs', function (l) { return l.import_type === 'EMPLOYEE'; });
      if (logs.length) {
        var lg = logs.reduce(function (a, b) { return String(a.at) > String(b.at) ? a : b; });
        var dt = jparse(lg.detail, {});
        if (!last || String(lg.at) > String(last.at)) last = { at: lg.at, by: lg.by, source: lg.source, inserted: num(lg.inserted),
          movements: (dt.movements || []).length, deactivated: (dt.deactivated || []).length, blocked: !!dt.deactivationBlocked, detail: dt };
      }
      var hrs = (typeof REQ !== 'undefined' && REQ) ? 1 : Settings.num('sync_interval_hours', 6);
      return { last: last, interval_hours: hrs, auto_inactive: Settings.bool('inactive_on_sync'), agent_ready: !!Settings.get('sync_agent_url', ''), can_run: Auth.can(ctx, 'emp.import') || Auth.can(ctx, 'emp.manage'),
        next_at: last ? new Date(new Date(last.at).getTime() + hrs * 3600000).toISOString() : '' };
    },
    importFile: function (ctx, p) {
      Auth.require(ctx, 'emp.import');
      assert(p.rows && p.rows.length, 'Tidak ada baris data.');
      assert(p.rows.length <= 3000, 'Maksimal 3000 baris per import.');
      var recs = p.rows.map(function (r, i) {
        return {
          rowNo: i + 2, nik: String(r.employee_id || '').trim(), name: String(r.name || '').trim(), position: r.position || '',
          outlet: String(r.outlet || '').trim(), area: String(r.area || '').trim(), gender: r.gender || '',
          join_date: parseLooseDate(r.join_date), phone: r.phone || '', note: r.note || '',
          status: /non|inactive|resign/i.test(r.status || '') ? 'INACTIVE' : ''
        };
      }).filter(function (r) { return r.name || r.nik; });
      return processEmployeeRecords(ctx, recs, { apply: !!p.apply, source: 'FILE', sourceLabel: 'File: ' + sanitizeText(p.fileName, 100) });
    },

    /** Buat akun untuk karyawan outlet yang belum punya akun & sinkronkan role otomatis sesuai jabatan. */
    syncUserAccounts: function (ctx) {
      var usersByEmp = {};
      DB.all('users').forEach(function (u) { if (u.employee_id) usersByEmp[u.employee_id] = u; });
      var newUsers = [], newAssign = [], removeIds = [];
      var autoByUser = groupBy(DB.find('user_role_assignments', function (a) { return bool(a.auto); }), function (a) { return a.user_id; });
      DB.all('employees').forEach(function (e) {
        if (e.employment_status === 'INACTIVE') return;
        var role = positionRole(e.position_id);
        var u = usersByEmp[e.id];
        if (!u) {
          if (!role) return;
          u = { id: uid('USR'), employee_id: e.id, username: e.id, password_hash: '', salt: '', must_set_password: 'TRUE',
            activation_code: '', status: 'ACTIVE', last_login: '', failed_count: 0 };
          newUsers.push(u);
        }
        var autos = autoByUser[u.id] || [];
        var hasRight = autos.some(function (a) { return a.role_id === role; });
        autos.forEach(function (a) { if (a.role_id !== role) removeIds.push(a.id); });
        if (role && !hasRight) {
          newAssign.push({ id: uid('URA'), user_id: u.id, role_id: role, scope_type: '', scope_ids: '', auto: 'TRUE', created_by: 'SYSTEM' });
        }
      });
      DB.insertMany('users', newUsers);
      DB.insertMany('user_role_assignments', newAssign);
      // hapus assignment otomatis yang sudah tidak sesuai (mis. promosi Crew -> Leader)
      removeIds.sort().reverse();
      removeIds.forEach(function (id) { DB.remove('user_role_assignments', id); });
      if (removeIds.length) DB.invalidate('user_role_assignments');
      return { created: newUsers.length, rolesUpdated: newAssign.length };
    },

    // ---------------- Query ----------------
    lookups: function (ctx) {
      var areaScope = Auth.scopeAreaIds(ctx);
      var areas = DB.all('areas').filter(function (a) { return a.status !== 'INACTIVE' && (!areaScope || areaScope.indexOf(a.id) >= 0); });
      var outlets = DB.all('outlets').filter(function (o) {
        return o.status !== 'INACTIVE' && (ctx.scope.all || ctx.scope.areaIds[o.area_id] || ctx.scope.outletIds[o.id]);
      });
      return {
        areas: areas.map(function (a) { return { id: a.id, name: a.name, manager_name: a.manager_name }; })
          .sort(function (a, b) { return a.name.localeCompare(b.name); }),
        outlets: outlets.map(function (o) { return { id: o.id, name: o.name, area_id: o.area_id, category: o.category, manager_name: o.manager_name }; })
          .sort(function (a, b) { return a.name.localeCompare(b.name); }),
        positions: DB.all('positions').map(DB.clean),
        departments: DB.all('departments').map(DB.clean)
      };
    },

    listEmployees: function (ctx, p) {
      Auth.require(ctx, 'emp.view');
      p = p || {};
      var pos = indexBy(DB.all('positions'), 'id');
      var outs = indexBy(DB.all('outlets'), 'id');
      var areas = indexBy(DB.all('areas'), 'id');
      var users = {};
      DB.all('users').forEach(function (u) { users[u.employee_id] = u; });
      var rows = DB.all('employees').filter(function (e) {
        if (!Auth.inScope(ctx, e.area_id, e.outlet_id, e.id)) return false;
        if (p.status && e.employment_status !== p.status) return false;
        if (!p.status && !p.includeInactive && e.employment_status === 'INACTIVE') return false;
        if (p.area_id && e.area_id !== p.area_id) return false;
        if (p.outlet_id && e.outlet_id !== p.outlet_id) return false;
        return true;
      }).map(function (e) {
        var u = users[e.id];
        return {
          id: e.id, name: e.name, position: pos[e.position_id] ? pos[e.position_id].name : '',
          position_group: pos[e.position_id] ? pos[e.position_id].employee_group : '',
          outlet: outs[e.outlet_id] ? outs[e.outlet_id].name : '', outlet_id: e.outlet_id,
          area: areas[e.area_id] ? areas[e.area_id].name : '', area_id: e.area_id,
          status: e.employment_status, join_date: e.join_date, gender: e.gender, note: e.note,
          phone: Auth.can(ctx, 'emp.manage') ? e.phone : (e.phone ? '••••' + e.phone.slice(-4) : ''),
          data_label: e.data_label, source: e.source,
          account: u ? (isActivated(u) ? 'Aktif' : 'Belum aktivasi') : 'Belum pernah masuk'
        };
      });
      rows.sort(function (a, b) { return (a.area + a.outlet + a.name).localeCompare(b.area + b.outlet + b.name); });
      return rows;
    },

    getEmployee: function (ctx, id) {
      var e = DB.get('employees', id);
      assert(e, 'Karyawan tidak ditemukan.');
      var self = ctx.employee && ctx.employee.id === id;
      if (!self) { Auth.require(ctx, 'emp.view'); assert(Auth.inScope(ctx, e.area_id, e.outlet_id, e.id), 'Karyawan di luar scope akses Anda.'); }
      var pos = DB.get('positions', e.position_id), o = DB.get('outlets', e.outlet_id), a = DB.get('areas', e.area_id);
      var hist = DB.find('employee_placement_history', function (h) { return h.employee_id === id; })
        .sort(function (x, y) { return String(y.effective_date).localeCompare(String(x.effective_date)) || String(y.created_at).localeCompare(String(x.created_at)); })
        .map(function (h) {
          var ho = DB.get('outlets', h.outlet_id), ha = DB.get('areas', h.area_id), hp = DB.get('positions', h.position_id);
          return { type: h.change_type, outlet: ho ? ho.name : '', area: ha ? ha.name : '', position: hp ? hp.name : '',
            effective_date: h.effective_date, end_date: h.end_date, note: h.note };
        });
      var out = DB.clean(e);
      if (!Auth.can(ctx, 'emp.manage') && !self) out.phone = e.phone ? '••••' + e.phone.slice(-4) : '';
      out.position = pos ? pos.name : ''; out.outlet = o ? o.name : ''; out.area = a ? a.name : '';
      out.placementHistory = hist;
      return out;
    },

    saveEmployee: function (ctx, p) {
      Auth.require(ctx, 'emp.manage');
      var id = String(p.id || '').trim();
      assert(/^[A-Za-z0-9._-]{2,30}$/.test(id), 'Employee ID / NIK wajib diisi (huruf/angka).');
      assert(p.name, 'Nama wajib diisi.');
      var fields = { name: sanitizeText(p.name, 120), gender: sanitizeText(p.gender, 20), join_date: parseLooseDate(p.join_date) || '',
        phone: String(p.phone || '').replace(/\D/g, ''), note: sanitizeText(p.note, 300) };
      var ex = DB.get('employees', id);
      if (ex) {
        assert(!p.isNew, 'Employee ID ' + id + ' sudah terdaftar.');
        DB.update('employees', id, fields);
        Audit.log(ctx, 'EMPLOYEE_UPDATE', 'employees', id, fields);
        return { ok: true };
      }
      var outlet = p.outlet_id ? DB.get('outlets', p.outlet_id) : null;
      var emp = { id: id, position_id: p.position_id || '', department_id: p.department_id || '',
        area_id: outlet ? outlet.area_id : (p.area_id || ''), outlet_id: outlet ? outlet.id : '',
        employment_status: 'ACTIVE', source: 'MANUAL', data_label: 'REAL' };
      for (var f in fields) emp[f] = fields[f];
      DB.insert('employees', emp);
      DB.insert('employee_placement_history', { id: uid('PLH'), employee_id: id, change_type: 'NEW_HIRE', area_id: emp.area_id,
        outlet_id: emp.outlet_id, position_id: emp.position_id, department_id: emp.department_id,
        effective_date: emp.join_date || Utilities.formatDate(new Date(), TDES.TZ, 'yyyy-MM-dd'), end_date: '', note: 'Input manual', created_by: ctx.user.id });
      Org.syncUserAccounts(ctx);
      Audit.log(ctx, 'EMPLOYEE_CREATE', 'employees', id, emp);
      return { ok: true };
    },

    /** Mutasi / perubahan jabatan / nonaktif dengan effective date. */
    moveEmployee: function (ctx, p) {
      Auth.require(ctx, 'emp.manage');
      var e = DB.get('employees', p.employee_id);
      assert(e, 'Karyawan tidak ditemukan.');
      var eff = parseLooseDate(p.effective_date);
      assert(eff, 'Effective date wajib diisi.');
      var patch = {}, types = [];
      if (p.status === 'INACTIVE' && e.employment_status !== 'INACTIVE') { patch.employment_status = 'INACTIVE'; types.push('NONAKTIF'); }
      if (p.status === 'ACTIVE' && e.employment_status === 'INACTIVE') { patch.employment_status = 'ACTIVE'; types.push('AKTIF_KEMBALI'); }
      if (p.outlet_id !== undefined && p.outlet_id !== e.outlet_id) {
        var o = p.outlet_id ? DB.get('outlets', p.outlet_id) : null;
        patch.outlet_id = o ? o.id : '';
        patch.area_id = o ? o.area_id : (p.area_id || '');
        types.push(patch.area_id !== e.area_id ? 'MUTASI_AREA' : 'MUTASI_OUTLET');
      }
      if (p.department_id !== undefined && p.department_id !== e.department_id) { patch.department_id = p.department_id; types.push('MUTASI_DEPARTEMEN'); }
      if (p.position_id && p.position_id !== e.position_id) { patch.position_id = p.position_id; types.push('PERUBAHAN_JABATAN'); }
      assert(types.length, 'Tidak ada perubahan.');
      var open = DB.first('employee_placement_history', function (h) { return h.employee_id === e.id && !h.end_date; });
      if (open) DB.update('employee_placement_history', open.id, { end_date: eff });
      DB.update('employees', e.id, patch);
      var cur = DB.get('employees', e.id);
      DB.insert('employee_placement_history', { id: uid('PLH'), employee_id: e.id, change_type: types.join('+'), area_id: cur.area_id,
        outlet_id: cur.outlet_id, position_id: cur.position_id, department_id: cur.department_id, effective_date: eff,
        end_date: patch.employment_status === 'INACTIVE' ? eff : '', note: sanitizeText(p.note, 300), created_by: ctx.user.id });
      Org.syncUserAccounts(ctx);
      SelfLearning.refreshActiveParticipantPlacement();
      Audit.log(ctx, 'EMPLOYEE_MOVEMENT', 'employees', e.id, { types: types, patch: patch, effective_date: eff });
      return { ok: true };
    },

    saveArea: function (ctx, p) {
      Auth.require(ctx, 'org.manage');
      assert(p.name, 'Nama area wajib diisi.');
      var dup = DB.first('areas', function (a) { return normName(a.name) === normName(p.name) && a.id !== p.id; });
      assert(!dup, 'Nama area sudah ada.');
      var data = { name: sanitizeText(p.name, 80), manager_name: sanitizeText(p.manager_name, 80), status: p.status || 'ACTIVE' };
      if (p.id) { DB.update('areas', p.id, data); Audit.log(ctx, 'AREA_UPDATE', 'areas', p.id, data); return { ok: true }; }
      data.id = uid('AREA'); data.org_id = defaultOrgId();
      DB.insert('areas', data); Audit.log(ctx, 'AREA_CREATE', 'areas', data.id, data);
      return { ok: true };
    },
    saveOutlet: function (ctx, p) {
      Auth.require(ctx, 'org.manage');
      assert(p.name && p.area_id, 'Nama outlet dan area wajib diisi.');
      var dup = DB.first('outlets', function (o) { return normName(o.name) === normName(p.name) && o.id !== p.id; });
      assert(!dup, 'Nama outlet sudah ada.');
      var data = { name: sanitizeText(p.name, 100), area_id: p.area_id, category: sanitizeText(p.category, 40),
        manager_name: sanitizeText(p.manager_name, 80), status: p.status || 'ACTIVE' };
      if (p.id) {
        var old = DB.get('outlets', p.id);
        DB.update('outlets', p.id, data);
        if (old.area_id !== data.area_id) {
          // karyawan outlet ikut area baru (riwayat lama tetap)
          var patches = DB.find('employees', function (e) { return e.outlet_id === p.id; }).map(function (e) { return { id: e.id, area_id: data.area_id }; });
          DB.updateMany('employees', patches);
        }
        Audit.log(ctx, 'OUTLET_UPDATE', 'outlets', p.id, data); return { ok: true };
      }
      data.id = uid('OUT');
      DB.insert('outlets', data); Audit.log(ctx, 'OUTLET_CREATE', 'outlets', data.id, data);
      return { ok: true };
    },
    savePosition: function (ctx, p) {
      Auth.require(ctx, 'org.manage');
      assert(p.name, 'Nama jabatan wajib diisi.');
      var data = { name: sanitizeText(p.name, 60), category: sanitizeText(p.category, 40), employee_group: sanitizeText(p.employee_group, 40),
        sl_category: ['CREW', 'LEADER', 'NONE'].indexOf(p.sl_category) >= 0 ? p.sl_category : 'NONE',
        access_role: ['CREW', 'STORE_LEADER', ''].indexOf(p.access_role) >= 0 ? p.access_role : '', status: p.status || 'ACTIVE' };
      if (p.id) DB.update('positions', p.id, data); else { data.id = uid('POS'); DB.insert('positions', data); }
      Org.syncUserAccounts(ctx);
      Audit.log(ctx, p.id ? 'POSITION_UPDATE' : 'POSITION_CREATE', 'positions', p.id || data.id, data);
      return { ok: true };
    },
    saveDepartment: function (ctx, p) {
      Auth.require(ctx, 'org.manage');
      assert(p.name, 'Nama departemen wajib diisi.');
      var data = { name: sanitizeText(p.name, 80), status: p.status || 'ACTIVE', org_id: defaultOrgId() };
      if (p.id) DB.update('departments', p.id, data); else { data.id = uid('DEP'); DB.insert('departments', data); }
      Audit.log(ctx, 'DEPARTMENT_SAVE', 'departments', p.id || data.id, data);
      return { ok: true };
    },

    orgOverview: function (ctx) {
      Auth.require(ctx, 'emp.view');
      var emps = DB.all('employees').filter(function (e) { return e.employment_status !== 'INACTIVE'; });
      var byOutlet = groupBy(emps, function (e) { return e.outlet_id; });
      var areas = DB.all('areas').map(function (a) {
        var outs = DB.find('outlets', function (o) { return o.area_id === a.id; });
        return { id: a.id, name: a.name, manager_name: a.manager_name, status: a.status,
          outlets: outs.map(function (o) { return { id: o.id, name: o.name, category: o.category, manager_name: o.manager_name, status: o.status, employees: (byOutlet[o.id] || []).length }; }),
          employees: outs.reduce(function (s, o) { return s + (byOutlet[o.id] || []).length; }, 0) };
      }).sort(function (a, b) { return a.name.localeCompare(b.name); });
      var posCount = groupBy(emps, function (e) { return e.position_id; });
      return {
        areas: areas,
        positions: DB.all('positions').map(function (p) { var c = DB.clean(p); c.employees = (posCount[p.id] || []).length; return c; }),
        departments: DB.all('departments').map(DB.clean)
      };
    },

    importLogs: function (ctx) {
      Auth.require(ctx, 'emp.import');
      return DB.all('import_logs').slice().reverse().slice(0, 50).map(function (l) {
        var c = DB.clean(l); c.detail = jparse(l.detail, {}); return c;
      });
    }
  };
})();

/* =====================================================================
 * Audit data karyawan & organisasi — acuan: sheet DATA CREW ALL TEAM (Bank Data).
 * ===================================================================== */
var DataAudit = (function () {
  function nm(s) { return String(s || '').trim().replace(/\s+/g, ' ').toUpperCase(); }
  function build() {
    var areas = DB.all('areas'), outlets = DB.all('outlets'), emps = DB.all('employees'), pos = indexBy(DB.all('positions'), 'id');
    var aById = indexBy(areas, 'id'), oById = indexBy(outlets, 'id');
    var activeOut = outlets.filter(function (o) { return o.status !== 'INACTIVE'; });
    var activeEmp = emps.filter(function (e) { return e.employment_status === 'ACTIVE'; });
    var empByOut = groupBy(activeEmp, function (e) { return e.outlet_id || ''; });
    var checks = [];
    function add(code, level, title, hint, rows, fix) { checks.push({ code: code, level: level, title: title, hint: hint, count: rows.length, rows: rows.slice(0, 500), fixable: !!fix && rows.length > 0 }); }

    // 1. sinkron terakhir
    var logs = DB.find('import_logs', function (l) { return l.import_type === 'EMPLOYEE'; }).sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
    var last = logs[0], det = last ? jparse(last.detail, {}) : {};
    var syncRows = [];
    if (!last) syncRows.push({ item: 'Belum pernah sinkron Bank Data', detail: 'Jalankan Sinkronisasi Bank Data.' });
    else if (!det.authoritative) syncRows.push({ item: 'Sinkron terakhir ' + last.at + ' belum memakai kolom AREA sheet DATA CREW ALL TEAM', detail: 'Perbarui kode TDES Sync Agent ke versi terbaru lalu sinkron ulang. Area/AM lama belum terkoreksi.' });
    add('SYNC', syncRows.length ? 'error' : 'ok', 'Sinkron Bank Data memakai sheet DATA CREW ALL TEAM sebagai acuan penuh', 'Agent versi baru membaca kolom OUTLET, AREA, AREA MANAGER dari sheet DATA CREW ALL TEAM saja.', syncRows);

    // 2. Area Manager per area
    var amRows = [];
    areas.filter(function (a) { return a.status !== 'INACTIVE'; }).forEach(function (a) {
      var ams = {}; activeOut.filter(function (o) { return o.area_id === a.id && o.manager_name; }).forEach(function (o) { ams[o.manager_name] = (ams[o.manager_name] || 0) + 1; });
      var list = Object.keys(ams);
      if (list.length > 1) amRows.push({ item: a.name, detail: list.map(function (k) { return k + ' (' + ams[k] + ' outlet)'; }).join(', ') });
      else if (list.length === 1 && a.manager_name && nm(a.manager_name) !== nm(list[0])) amRows.push({ item: a.name, detail: 'Area Manager area: ' + a.manager_name + ' · outlet: ' + list[0] });
    });
    add('AREA_MULTI_AM', 'warn', 'Area dengan lebih dari satu Area Manager', 'Sesuai sheet bila memang demikian; bila tidak, perbaiki kolom AREA MANAGER di sheet.', amRows);
    var amArea = {};
    activeOut.forEach(function (o) { if (o.manager_name) { var k = nm(o.manager_name); (amArea[k] = amArea[k] || { name: o.manager_name, areas: {} }).areas[(aById[o.area_id] || {}).name || '-'] = 1; } });
    var amOut = {};
    activeOut.forEach(function (o) { if (o.manager_name) (amOut[nm(o.manager_name)] = amOut[nm(o.manager_name)] || []).push(o); });
    var multi = [];
    Object.keys(amArea).filter(function (k) { return Object.keys(amArea[k].areas).length > 1; }).forEach(function (k) {
      var cnt = {}; amOut[k].forEach(function (o) { cnt[o.area_id] = (cnt[o.area_id] || 0) + 1; });
      var ids = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; });
      var main = cnt[ids[0]] > cnt[ids[1]] ? ids[0] : null; // area utama = outlet terbanyak; seri → tidak diperbaiki otomatis
      var minor = amOut[k].filter(function (o) { return main && o.area_id !== main; });
      multi.push({ item: amArea[k].name, detail: ids.map(function (id) { return ((aById[id] || {}).name || '-') + ' (' + cnt[id] + ' outlet)'; }).join(', ') +
        (main ? ' → pindahkan ' + minor.map(function (o) { return o.name; }).join(', ') + ' ke ' + aById[main].name : ' → jumlah outlet seri, betulkan manual di Area & Outlet Master'),
        main: main, outlets: minor.map(function (o) { return o.id; }) });
    });
    add('AM_MULTI_AREA', multi.length ? 'error' : 'ok', 'Area Manager tercatat di lebih dari satu area', 'Satu Area Manager = satu area. Perbaiki otomatis memindahkan outlet ke area utama AM (area dengan outlet terbanyak).', multi, true);

    // 3. area & outlet
    var emptyAreas = areas.filter(function (a) { return a.status !== 'INACTIVE' && !activeOut.some(function (o) { return o.area_id === a.id; }); })
      .map(function (a) { return { id: a.id, item: a.name, detail: 'Tidak ada outlet aktif' }; });
    add('AREA_EMPTY', 'warn', 'Area aktif tanpa outlet', 'Bisa dinonaktifkan otomatis.', emptyAreas, true);
    var outBadArea = activeOut.filter(function (o) { var a = aById[o.area_id]; return !a || a.status === 'INACTIVE' || nm(a.name) === 'BELUM DITENTUKAN'; })
      .map(function (o) { return { item: o.name, detail: 'Area: ' + ((aById[o.area_id] || {}).name || '-') }; });
    add('OUTLET_NO_AREA', outBadArea.length ? 'error' : 'ok', 'Outlet aktif tanpa area yang valid', 'Isi kolom AREA untuk outlet ini di sheet DATA CREW ALL TEAM.', outBadArea);
    var emptyOut = activeOut.filter(function (o) { return !(empByOut[o.id] || []).length; }).map(function (o) { return { id: o.id, item: o.name, detail: (aById[o.area_id] || {}).name || '-' }; });
    add('OUTLET_EMPTY', 'warn', 'Outlet aktif tanpa karyawan aktif', 'Outlet tidak ada lagi di sheet; bisa dinonaktifkan otomatis.', emptyOut, true);

    // 4. karyawan
    var areaMismatch = activeEmp.filter(function (e) { var o = oById[e.outlet_id]; return o && e.area_id !== o.area_id; })
      .map(function (e) { return { id: e.id, item: e.id + ' · ' + e.name, detail: 'Area karyawan: ' + ((aById[e.area_id] || {}).name || '-') + ' · area outlet ' + oById[e.outlet_id].name + ': ' + ((aById[oById[e.outlet_id].area_id] || {}).name || '-') }; });
    add('EMP_AREA', areaMismatch.length ? 'error' : 'ok', 'Area karyawan berbeda dengan area outletnya', 'Diperbaiki otomatis: area mengikuti outlet.', areaMismatch, true);
    var noOutlet = activeEmp.filter(function (e) { var o = oById[e.outlet_id]; return !o || o.status === 'INACTIVE'; })
      .map(function (e) { return { item: e.id + ' · ' + e.name, detail: e.outlet_id ? 'Outlet nonaktif: ' + ((oById[e.outlet_id] || {}).name || e.outlet_id) : 'Tanpa outlet' }; });
    add('EMP_OUTLET', noOutlet.length ? 'error' : 'ok', 'Karyawan aktif tanpa outlet aktif', 'Periksa kolom OUTLET di sheet.', noOutlet);
    var noPos = activeEmp.filter(function (e) { var p = pos[e.position_id]; return !p; }).map(function (e) { return { item: e.id + ' · ' + e.name, detail: 'Jabatan kosong' }; });
    add('EMP_POSITION', noPos.length ? 'error' : 'ok', 'Karyawan aktif tanpa jabatan', 'Isi kolom JABATAN di sheet.', noPos);
    var manual = activeEmp.filter(function (e) { return e.source !== 'BANK_DATA'; })
      .map(function (e) { return { id: e.id, item: e.id + ' · ' + e.name, detail: 'Sumber: ' + (e.source || 'manual') + (e.data_label && e.data_label !== 'REAL' ? ' · ' + e.data_label : '') }; });
    add('EMP_NOT_SHEET', manual.length ? 'error' : 'ok', 'Karyawan aktif yang bukan dari sheet DATA CREW ALL TEAM', 'Data input manual / import file / contoh. Dinonaktifkan otomatis bila tidak ada di sheet.', manual, true);
    var noPhone = activeEmp.filter(function (e) { return String(e.phone || '').replace(/\D/g, '').length < 8; })
      .map(function (e) { return { item: e.id + ' · ' + e.name, detail: (oById[e.outlet_id] || {}).name || '-' }; });
    add('EMP_PHONE', noPhone.length ? 'warn' : 'ok', 'Karyawan tanpa No. HP valid', 'Tidak bisa memakai Lupa Password & pengingat WhatsApp. Lengkapi kolom NO. HP di sheet.', noPhone);
    var byName = groupBy(activeEmp, function (e) { return nm(e.name); });
    var dupName = Object.keys(byName).filter(function (k) { return byName[k].length > 1; })
      .map(function (k) { return { item: byName[k][0].name, detail: byName[k].map(function (e) { return e.id + ' (' + ((oById[e.outlet_id] || {}).name || '-') + ')'; }).join(', ') }; });
    add('EMP_DUP_NAME', dupName.length ? 'warn' : 'ok', 'Nama sama dengan NIK berbeda', 'Pastikan bukan orang yang sama tercatat dua kali.', dupName);
    var skipped = (det.skippedNoNik || []).map(function (s) { return { item: s.name, detail: (s.outlet || '-') + ' · ' + (s.position || '') + ' · baris ' + s.row }; });
    add('SHEET_NO_NIK', skipped.length ? 'warn' : 'ok', 'Baris sheet tanpa NIK (belum masuk TDES)', 'Isi kolom NIK di sheet agar karyawan bisa masuk TDES.', skipped);
    var dups = (det.duplicates || []).map(function (d) { return { item: 'NIK ' + d.nik, detail: d.name + ' (' + (d.outlet || '-') + ') dilewati — NIK sama dengan ' + d.kept_name + ' (' + (d.kept_outlet || '-') + ')' }; });
    add('SHEET_DUP_NIK', dups.length ? 'error' : 'ok', 'NIK ganda di sheet', 'Satu NIK hanya untuk satu orang. Perbaiki di sheet.', dups);

    // 5. akun
    var users = DB.all('users'), ura = DB.all('user_role_assignments');
    var badUser = users.filter(function (u) { var e = u.employee_id && DB.get('employees', u.employee_id); return u.status === 'ACTIVE' && e && e.employment_status !== 'ACTIVE'; })
      .map(function (u) { return { id: u.id, item: u.username, detail: 'Karyawan sudah nonaktif (resign)' }; });
    add('USER_RESIGNED', badUser.length ? 'warn' : 'ok', 'Akun aktif milik karyawan nonaktif', 'Login sudah ditolak otomatis; bisa dinonaktifkan sekalian.', badUser, true);
    var scopeRows = [];
    ura.filter(function (r) { return r.scope_type === 'AREA'; }).forEach(function (r) {
      var u = DB.get('users', r.user_id); if (!u || u.status !== 'ACTIVE') return;
      var ids = Array.isArray(r.scope_ids) ? r.scope_ids : jparse(r.scope_ids, []);
      var names = ids.map(function (id) { var a = aById[id]; return a ? a.name + (a.status === 'INACTIVE' ? ' (nonaktif)' : '') + (a.manager_name ? ' · AM ' + a.manager_name : '') : id + ' (tidak ada)'; });
      var mgrs = {}; ids.forEach(function (id) { var a = aById[id]; if (a && a.manager_name) mgrs[nm(a.manager_name)] = 1; });
      var bad = ids.some(function (id) { return !aById[id] || aById[id].status === 'INACTIVE'; }) || Object.keys(mgrs).length > 1;
      if (bad) scopeRows.push({ item: u.username + ' · ' + r.role_id, detail: names.join(' | ') });
    });
    add('USER_SCOPE', scopeRows.length ? 'warn' : 'ok', 'Akun dengan akses area tidak wajar', 'Akses area mencakup area nonaktif atau area milik Area Manager berbeda. Periksa di User & Role.', scopeRows);

    var err = checks.filter(function (c) { return c.level === 'error' && c.count; }).length, warn = checks.filter(function (c) { return c.level === 'warn' && c.count; }).length;
    return { at: nowIso(), checks: checks, errors: err, warnings: warn,
      totals: { areas: areas.filter(function (a) { return a.status !== 'INACTIVE'; }).length, outlets: activeOut.length, employees: activeEmp.length },
      last_sync: last ? { at: last.at, authoritative: !!det.authoritative } : null };
  }
  return {
    run: function (ctx) { Auth.require(ctx, 'emp.import'); return build(); },
    fix: function (ctx, p) {
      Auth.require(ctx, 'emp.import');
      var codes = p.codes || [], rep = build(), done = {};
      rep.checks.forEach(function (c) {
        if (!c.fixable || codes.indexOf(c.code) < 0) return;
        var n = 0;
        c.rows.forEach(function (r) {
          if (c.code === 'EMP_AREA') { var e = DB.get('employees', r.id), o = e && DB.get('outlets', e.outlet_id); if (o) { DB.update('employees', e.id, { area_id: o.area_id }); n++; } }
          if (c.code === 'AREA_EMPTY') { DB.update('areas', r.id, { status: 'INACTIVE' }); n++; }
          if (c.code === 'OUTLET_EMPTY') { DB.update('outlets', r.id, { status: 'INACTIVE' }); n++; }
          if (c.code === 'EMP_NOT_SHEET') { DB.update('employees', r.id, { employment_status: 'INACTIVE' }); n++; }
          if (c.code === 'USER_RESIGNED') { DB.update('users', r.id, { status: 'INACTIVE' }); n++; }
          if (c.code === 'AM_MULTI_AREA' && r.main) r.outlets.forEach(function (oid) {
            DB.update('outlets', oid, { area_id: r.main });
            DB.find('employees', function (e) { return e.outlet_id === oid && e.area_id !== r.main; }).forEach(function (e) { DB.update('employees', e.id, { area_id: r.main }); });
            DB.find('self_learning_participants', function (x) { var sp = DB.first('self_learning_programs', function (y) { return y.program_id === x.program_id; }); return x.outlet_id === oid && x.area_id !== r.main && (!sp || sp.publication_status !== 'CLOSED'); }).forEach(function (x) { DB.update('self_learning_participants', x.id, { area_id: r.main }); });
            n++;
          });
        });
        done[c.code] = n;
      });
      Audit.log(ctx, 'DATA_AUDIT_FIX', 'employees', '', done);
      return { fixed: done };
    }
  };
})();

// ===== 05_Library.gs =====
/**
 * 05_Library.gs — Learning Content Library (shared enterprise component)
 * Materi + versi materi + penyimpanan file di Google Drive.
 */


var CONTENT_TYPES = ['PDF', 'VIDEO', 'DOCUMENT', 'IMAGE', 'LINK'];
var PROTECTED_TYPES = ['PDF', 'VIDEO', 'IMAGE'];
/** Ekstensi file materi yang diizinkan (dibuka di viewer aman TDES, tanpa Google Drive). */
var PROTECTED_EXT = /\.(pdf|mp4|webm|mov|m4v|png|jpe?g|webp)$/i;

var Library = {
  list: function (ctx, p) {
    p = p || {};
    if (!Auth.can(ctx, 'sl.content') && !Auth.can(ctx, 'sl.program')) Auth.require(ctx, 'sl.content');
    var usage = groupBy(DB.find('self_learning_program_materials', function (m) { return m.status === 'ACTIVE'; }), function (m) { return m.material_id; });
    var tests = groupBy(DB.find('assessments', function (a) { return a.status !== 'ARCHIVED' && a.status !== 'DELETED'; }), function (a) { return a.material_id; });
    return DB.all('learning_materials').filter(function (m) {
      if (m.status === 'DELETED') return false;
      if (p.status && m.status !== p.status) return false;
      if (!p.includeArchived && m.status === 'ARCHIVED' && !p.status) return false;
      return true;
    }).map(function (m) {
      var v = DB.get('learning_material_versions', m.current_version_id);
      var c = DB.clean(m);
      c.version_no = v ? v.version_no : '';
      c.file_name = v ? v.file_name : '';
      c.used_in = (usage[m.id] || []).length;
      c.tests = (tests[m.id] || []).map(function (a) { return { id: a.id, title: a.title, status: a.status }; });
      return c;
    }).sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); });
  },

  get: function (ctx, id) {
    Auth.require(ctx, 'sl.content');
    var m = DB.get('learning_materials', id);
    assert(m, 'Materi tidak ditemukan.');
    var c = DB.clean(m);
    c.versions = DB.find('learning_material_versions', function (v) { return v.material_id === id; })
      .sort(function (a, b) { return num(b.version_no) - num(a.version_no); }).map(DB.clean);
    c.usage = DB.find('self_learning_program_materials', function (x) { return x.material_id === id; }).map(function (x) {
      var pr = DB.get('learning_programs', x.program_id);
      return { program: pr ? pr.name : x.program_id, slot: x.slot, status: x.status, revision: x.revision };
    });
    return c;
  },

  save: function (ctx, p) {
    Auth.require(ctx, 'sl.content');
    assert(p.name, 'Nama materi wajib diisi.');
    assert(CONTENT_TYPES.indexOf(p.content_type) >= 0, 'Content type tidak valid.');
    // jenis konten mengikuti file yang diunggah (video tidak tercatat sebagai PDF)
    if (p.content) {
      var fn = String(p.content.name || (p.content.file && p.content.file.name) || p.content.storage_path || '').toLowerCase();
      var fm = String(p.content.mime || (p.content.file && p.content.file.mime) || '');
      if (/^video\//.test(fm) || /\.(mp4|webm|mov|m4v)$/.test(fn)) p.content_type = 'VIDEO';
      else if (/^image\//.test(fm) || /\.(png|jpe?g|webp)$/.test(fn)) p.content_type = 'IMAGE';
      else if (/pdf/.test(fm) || /\.pdf$/.test(fn)) p.content_type = 'PDF';
    }
    assert(PROTECTED_TYPES.indexOf(p.content_type) >= 0 || (p.id && !p.content),
      'Materi hanya boleh PDF, Video, atau Gambar agar terlindungi (tidak bisa diunduh). Ubah PPT/Word ke PDF terlebih dahulu.');
    var data = {
      name: sanitizeText(p.name, 150), category: sanitizeText(p.category, 60), target_position: p.target_position || 'ALL',
      objective: sanitizeText(p.objective, 1000), description: sanitizeText(p.description, 2000),
      content_type: p.content_type, status: ['DRAFT', 'PUBLISHED', 'ARCHIVED'].indexOf(p.status) >= 0 ? p.status : 'DRAFT'
    };
    var m;
    if (p.id) {
      m = DB.get('learning_materials', p.id);
      assert(m, 'Materi tidak ditemukan.');
      DB.update('learning_materials', p.id, data);
    } else {
      var seq = DB.all('learning_materials').length + 1;
      data.id = uid('MAT');
      data.code = 'MAT-' + ('000' + seq).slice(-4);
      data.created_by = ctx.user.id;
      m = DB.insert('learning_materials', data);
    }
    if (p.content && (p.content.file || p.content.url || p.content.drive_file_id || p.content.storage_path)) {
      Library.addVersion(ctx, m.id, p.content, p.content_type);
    }
    m = DB.get('learning_materials', m.id);
    if (m.status === 'PUBLISHED') assert(m.current_version_id, 'Materi belum memiliki konten. Unggah file atau isi link sebelum publish.');
    Audit.log(ctx, p.id ? 'MATERIAL_UPDATE' : 'MATERIAL_CREATE', 'learning_materials', m.id, data);
    return { id: m.id };
  },

  addVersion: function (ctx, materialId, content, contentType) {
    var m = DB.get('learning_materials', materialId);
    var versions = DB.find('learning_material_versions', function (v) { return v.material_id === materialId; });
    var no = versions.reduce(function (mx, v) { return Math.max(mx, num(v.version_no)); }, 0) + 1;
    var v = { id: uid('MV'), material_id: materialId, version_no: no, content_type: contentType || m.content_type,
      notes: sanitizeText(content.notes, 500), created_by: ctx.user.id };
    assert(!content.url && !content.drive_file_id, 'Link Google Drive/URL tidak lagi didukung. Unggah file materi (PDF/video/gambar) agar terlindungi.');
    if (content.storage_path) {
      // file sudah diunggah langsung dari browser ke Supabase Storage (bucket "materials")
      var sp = String(content.storage_path);
      assert(sp.indexOf('u/' + ctx.user.id + '/') === 0 && !/\.\./.test(sp), 'File unggahan tidak valid.');
      v.storage_path = sp; v.file_id = ''; v.url = '';
      v.file_name = sanitizeText(content.name || sp.split('/').pop(), 200); v.mime = sanitizeText(content.mime, 100);
      v.size_bytes = num(content.size);
    } else if (content.drive_file_id) {
      // file sudah diunggah bertahap (resumable) ke folder Learning Materials
      var df = DriveApp.getFileById(content.drive_file_id);
      var folderId = Files.folder('MATERIALS').getId(), inFolder = false, it = df.getParents();
      while (it.hasNext()) if (it.next().getId() === folderId) inFolder = true;
      assert(inFolder, 'File unggahan tidak valid.');
      try { df.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { console.warn('setSharing gagal: ' + e); }
      v.file_id = df.getId(); v.file_name = df.getName(); v.mime = df.getMimeType(); v.url = '';
    } else if (content.file) {
      assert(PROTECTED_EXT.test(String(content.file.name || '')), 'Jenis file tidak didukung. Gunakan PDF, MP4/WEBM/MOV, PNG/JPG.');
      var f = Files.saveBase64('MATERIALS', content.file.name, content.file.mime, content.file.base64, ctx);
      v.storage_path = f.path; v.file_id = ''; v.file_name = content.file.name; v.mime = content.file.mime; v.url = '';
    } else {
      var url = String(content.url || '').trim();
      assert(/^https:\/\//i.test(url), 'Link harus diawali https://');
      v.url = url; v.file_id = Files.driveIdFromUrl(url); v.file_name = ''; v.mime = '';
    }
    DB.insert('learning_material_versions', v);
    DB.update('learning_materials', materialId, { current_version_id: v.id });
    Audit.log(ctx, 'MATERIAL_VERSION', 'learning_materials', materialId, { version: no });
    return v;
  },

  /** Informasi tampilan konten untuk viewer (tanpa membuka akses file selain yang ditugaskan). */
  contentView: function (versionId) {
    var v = DB.get('learning_material_versions', versionId);
    if (!v) return null;
    var embed = '', open = '';
    if (v.storage_path) {
      // URL bertanda tangan (berlaku 2 jam) ditambahkan otomatis oleh server sebelum dikirim ke browser
      // MATERI TERLINDUNGI: tidak ada link "buka/unduh"; URL bertanda tangan berumur pendek, hanya untuk viewer aman di aplikasi
      return { type: v.content_type, storage_path: v.storage_path, mime: v.mime, embed: '@storage', open: '', protected: true,
        ttl: v.content_type === 'VIDEO' ? 10800 : 300, file_name: v.file_name, version_no: v.version_no };
    }
    if (v.file_id) {
      embed = 'https://drive.google.com/file/d/' + v.file_id + '/preview';
      open = 'https://drive.google.com/file/d/' + v.file_id + '/view';
    } else if (v.url) {
      open = v.url;
      var yt = v.url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/);
      if (yt) embed = 'https://www.youtube.com/embed/' + yt[1];
    }
    return { type: v.content_type, embed: embed, open: open, file_name: v.file_name, version_no: v.version_no };
  },

  preview: function (ctx, id) {
    Auth.require(ctx, 'sl.content');
    var m = DB.get('learning_materials', id);
    assert(m && m.current_version_id, 'Materi belum memiliki konten.');
    return { material: DB.clean(m), view: Library.contentView(m.current_version_id) };
  }
};


// ===== 06_Assessment.gs =====
/**
 * 06_Assessment.gs — Learning Assessment Engine (Post-Test).
 * Dirancang reusable (context: SELF_LEARNING sekarang; CTDP/LDP/ASSESSMENT_CENTER nanti).
 * Jawaban benar TIDAK pernah dikirim ke peserta. Penilaian dilakukan di server.
 */

var RESULT_VISIBILITY = ['HIDDEN', 'AFTER_SUBMIT', 'AFTER_CLOSE'];
var RETAKE_POLICY = ['HIGHEST', 'LATEST', 'FIRST'];

var Assess = (function () {

  function hasAttempts(assessmentId) {
    return !!DB.first('assessment_attempts', function (a) { return a.assessment_id === assessmentId; });
  }
  function activeQuestions(assessmentId) {
    return DB.find('assessment_questions', function (q) { return q.assessment_id === assessmentId && q.status === 'ACTIVE'; })
      .sort(function (a, b) { return num(a.sort) - num(b.sort); });
  }
  function optionsOf(qid) {
    return DB.find('assessment_question_options', function (o) { return o.question_id === qid; })
      .sort(function (a, b) { return num(a.sort) - num(b.sort); });
  }

  function validateForActivation(a) {
    var errs = [];
    var qs = activeQuestions(a.id);
    if (!(num(a.num_questions) >= 1)) errs.push('Jumlah soal belum diisi.');
    if (qs.length < num(a.num_questions)) errs.push('Bank soal aktif (' + qs.length + ') kurang dari jumlah soal yang diujikan (' + num(a.num_questions) + ').');
    if (!(num(a.max_attempts) >= 1)) errs.push('Maximum attempts belum diisi.');
    if (RETAKE_POLICY.indexOf(a.retake_policy) < 0) errs.push('Retake policy belum dipilih.');
    if (RESULT_VISIBILITY.indexOf(a.result_visibility) < 0) errs.push('Result visibility belum dipilih.');
    if (a.time_limit_min === '' ) errs.push('Time limit belum diisi (isi 0 jika tanpa batas waktu).');
    qs.forEach(function (q, i) {
      var os = optionsOf(q.id);
      var correct = os.filter(function (o) { return bool(o.is_correct); }).length;
      if (os.length < 2) errs.push('Soal #' + (i + 1) + ' kurang dari 2 pilihan.');
      if (correct !== 1) errs.push('Soal #' + (i + 1) + ' harus memiliki tepat 1 jawaban benar.');
    });
    return errs;
  }

  function adminView(a) {
    var c = DB.clean(a);
    c.questions = activeQuestions(a.id).map(function (q) {
      var qc = DB.clean(q);
      qc.options = optionsOf(q.id).map(DB.clean);
      return qc;
    });
    c.locked = hasAttempts(a.id);
    var m = DB.get('learning_materials', a.material_id);
    c.material_name = m ? m.name : '';
    c.attempts = DB.find('assessment_attempts', function (x) { return x.assessment_id === a.id; }).length;
    return c;
  }

  /** Expire attempt yang melewati batas waktu. */
  function expireIfNeeded(att) {
    if (att.status !== 'IN_PROGRESS' || !att.deadline_at) return att;
    if (Date.now() > new Date(att.deadline_at).getTime() + TDES.ATTEMPT_GRACE_SEC * 1000) {
      DB.update('assessment_attempts', att.id, { status: 'EXPIRED', submitted_at: att.deadline_at });
      DB.insert('assessment_results', {
        id: uid('RES'), attempt_id: att.id, assessment_id: att.assessment_id, employee_id: att.employee_id, program_id: att.program_id,
        material_id: att.material_id, attempt_no: att.attempt_no, score: '', max_score: '', score_pct: '', completion_status: 'EXPIRED',
        passing_status: 'NOT_APPLICABLE', submitted_at: att.deadline_at, source: 'TDES', external_ref: ''
      });
      return DB.get('assessment_attempts', att.id);
    }
    return att;
  }

  function passingStatus(a, scorePct) {
    var pg = numOrNull(a.passing_grade);
    if (pg === null) return 'NOT_CONFIGURED';
    return scorePct >= pg ? 'PASSED' : 'NOT_PASSED';
  }

  function participantPayload(a, att) {
    var qOrder = jparse(att.question_order, []);
    var oOrder = jparse(att.option_order, {});
    return {
      attempt_id: att.id, title: a.title, attempt_no: num(att.attempt_no), max_attempts: num(a.max_attempts),
      time_limit_min: num(a.time_limit_min), deadline_at: att.deadline_at, started_at: att.started_at, server_now: nowIso(),
      anti_cheat: a.anti_cheat !== 'FALSE', max_violations: num(a.max_violations, 3), violations: num(att.violations, 0),
      questions: qOrder.map(function (qid, i) {
        var q = DB.get('assessment_questions', qid);
        var opts = (oOrder[qid] || optionsOf(qid).map(function (o) { return o.id; })).map(function (oid) {
          var o = DB.get('assessment_question_options', oid);
          return { id: o.id, text: o.text }; // tanpa is_correct
        });
        return { id: q.id, no: i + 1, text: q.text, options: opts };
      })
    };
  }

  function disqualify(att, a, reason) {
    var t = nowIso();
    DB.update('assessment_attempts', att.id, { status: 'DISQUALIFIED', submitted_at: t });
    DB.insert('assessment_results', {
      id: uid('RES'), attempt_id: att.id, assessment_id: a.id, employee_id: att.employee_id, program_id: att.program_id,
      material_id: att.material_id, attempt_no: att.attempt_no, score: 0, max_score: '', score_pct: 0, completion_status: 'DISQUALIFIED',
      passing_status: 'DISQUALIFIED', submitted_at: t, source: 'TDES', external_ref: reason || ''
    });
    SelfLearning.refreshProgress(att.program_id, att.employee_id);
  }

  /** Parser format soal: "1.Pertanyaan" lalu "A. opsi", jawaban benar diberi tanda * di depan (mis. "*C. ..."). */
  function parseText(text) {
    var lines = String(text || '').replace(/\r/g, '').split('\n');
    var qs = [], cur = null, errors = [];
    lines.forEach(function (raw, i) {
      var line = raw.replace(/\u00a0/g, ' ').trim();
      if (!line) return;
      var mo = line.match(/^(\*?)\s*([A-Ea-e])\s*[.)]\s*(\*?)\s*(.+?)\s*(\*?)$/);
      var mq = line.match(/^(\d{1,3})\s*[.)]\s*(.+)$/);
      if (mo && cur && !mq) {
        var txt = mo[4].replace(/^[“"]|[”"]$/g, function (q) { return q; });
        cur.options.push({ text: mo[4].trim(), correct: !!(mo[1] || mo[3] || mo[5]) });
        return;
      }
      if (mq) { cur = { no: Number(mq[1]), text: mq[2].trim(), options: [], line: i + 1 }; qs.push(cur); return; }
      if (cur && !cur.options.length) cur.text += '\n' + line; // pertanyaan multi-baris
      else if (cur && cur.options.length) cur.options[cur.options.length - 1].text += ' ' + line;
      else errors.push('Baris ' + (i + 1) + ' diabaikan: ' + line.slice(0, 60));
    });
    var rows = [];
    qs.forEach(function (q) {
      var c = q.options.filter(function (o) { return o.correct; }).length;
      if (q.options.length < 2) { errors.push('Soal ' + q.no + ': pilihan jawaban kurang dari 2.'); return; }
      if (c !== 1) { errors.push('Soal ' + q.no + ': tandai tepat 1 jawaban benar dengan * (ditemukan ' + c + ').'); return; }
      if (q.options.length > 5) { errors.push('Soal ' + q.no + ': maksimal 5 pilihan (A–E).'); return; }
      var r = { question: q.text };
      q.options.forEach(function (o, k) { r['abcde'[k]] = o.text; if (o.correct) r.correct = 'ABCDE'[k]; });
      rows.push(r);
    });
    return { rows: rows, errors: errors, found: qs.length };
  }

  return {
    parseText: parseText,
    disqualify: disqualify,

    /** Catat pelanggaran (pindah tab/aplikasi, copy, dsb). Batas tercapai → diskualifikasi, nilai 0. */
    violation: function (ctx, p) {
      Auth.require(ctx, 'learn.participate');
      var att = DB.get('assessment_attempts', p.attempt_id);
      assert(att && ctx.employee && att.employee_id === ctx.employee.id, 'Akses ditolak.');
      if (att.status !== 'IN_PROGRESS') return { status: att.status, violations: num(att.violations), disqualified: att.status === 'DISQUALIFIED' };
      var a = DB.get('assessments', att.assessment_id);
      var n = num(att.violations, 0) + 1;
      var log = jparse(att.violation_log, []);
      log.push({ at: nowIso(), type: sanitizeText(p.type, 40) });
      DB.update('assessment_attempts', att.id, { violations: n, violation_log: JSON.stringify(log.slice(-30)) });
      var max = num(a.max_violations, 3);
      if (a.anti_cheat !== 'FALSE' && n >= max) {
        disqualify(DB.get('assessment_attempts', att.id), a, 'Pelanggaran ' + n + 'x: ' + log.map(function (x) { return x.type; }).join(', '));
        Audit.log(ctx, 'POSTTEST_DISQUALIFIED', 'assessment_attempts', att.id, { violations: n, log: log });
        return { violations: n, max: max, disqualified: true };
      }
      return { violations: n, max: max, disqualified: false };
    },

    /** Pembahasan: nilai & kunci jawaban sesuai pengaturan visibilitas tes. */
    review: function (ctx, p) {
      Auth.require(ctx, 'learn.participate');
      var info = SelfLearning.assertAssignmentAccess(ctx, p.assignment_id);
      var asg = info.assignment;
      var closed = info.header.status === 'CLOSED';
      var atts = DB.find('assessment_attempts', function (x) {
        return x.employee_id === asg.employee_id && x.program_id === asg.program_id && x.material_id === asg.material_id && x.source === 'TDES' && x.status !== 'IN_PROGRESS' && x.status !== 'VOID';
      }).sort(function (x, y) { return num(x.attempt_no) - num(y.attempt_no); });
      return {
        material: (DB.get('learning_materials', asg.material_id) || {}).name, program: info.header.name,
        attempts: atts.map(function (att) {
          var a = DB.get('assessments', att.assessment_id);
          var res = DB.first('assessment_results', function (r) { return r.attempt_id === att.id; }) || {};
          var showScore = a.result_visibility === 'AFTER_SUBMIT' || (a.result_visibility === 'AFTER_CLOSE' && closed);
          var showKey = a.answer_key_visibility === 'AFTER_SUBMIT' || (a.answer_key_visibility === 'AFTER_CLOSE' && closed);
          var out = { attempt_no: num(att.attempt_no), submitted_at: att.submitted_at, status: att.status, violations: num(att.violations),
            score_visible: showScore, key_visible: showKey, score_note: !showScore ? (a.result_visibility === 'AFTER_CLOSE' ? 'Nilai tampil setelah program ditutup.' : 'Nilai tidak ditampilkan.') : '',
            key_note: !showKey ? (a.answer_key_visibility === 'AFTER_CLOSE' ? 'Kunci jawaban tampil setelah program ditutup.' : 'Kunci jawaban tidak ditampilkan.') : '' };
          if (showScore) { out.score_pct = res.score_pct === '' ? null : num(res.score_pct); out.passing_status = res.passing_status; }
          if ((showKey || showScore) && att.status === 'SUBMITTED') {
            var ans = indexBy(DB.find('assessment_answers', function (x) { return x.attempt_id === att.id; }), 'question_id');
            var oOrder = jparse(att.option_order, {});
            out.questions = jparse(att.question_order, []).map(function (qid, i) {
              var q = DB.get('assessment_questions', qid) || {};
              var an = ans[qid] || {};
              return { no: i + 1, text: q.text, correct: showKey ? an.is_correct === 'TRUE' : undefined,
                options: (oOrder[qid] || []).map(function (oid) {
                  var o = DB.get('assessment_question_options', oid) || {};
                  return { text: o.text, chosen: an.option_id === oid, correct: showKey ? o.is_correct === 'TRUE' : undefined };
                }) };
            });
            if (!showKey) out.questions = out.questions.map(function (q) { return { no: q.no, text: q.text, options: q.options.map(function (o) { return { text: o.text, chosen: o.chosen }; }) }; });
          }
          return out;
        })
      };
    },

    /** Buat post-test baru langsung dari file/teks soal. */
    createFromText: function (ctx, p) {
      Auth.require(ctx, 'sl.test');
      var parsed = parseText(p.text);
      if (!p.apply) return { valid: parsed.rows.length, found: parsed.found, errors: parsed.errors, preview: parsed.rows.slice(0, 50) };
      assert(parsed.rows.length, 'Tidak ada soal valid.');
      var mat = DB.get('learning_materials', p.material_id);
      assert(mat, 'Pilih materi terkait.');
      var r = Assess.save(ctx, { title: p.title || ('Post-Test ' + mat.name), material_id: mat.id, num_questions: parsed.rows.length, time_limit_min: p.time_limit_min === undefined ? '' : p.time_limit_min,
        passing_grade: p.passing_grade === undefined ? '' : p.passing_grade, max_attempts: p.max_attempts === undefined ? '' : p.max_attempts, randomize_q: true, randomize_a: true,
        result_visibility: p.result_visibility || '', retake_policy: p.retake_policy || '', answer_key_visibility: p.answer_key_visibility || 'HIDDEN', anti_cheat: true, max_violations: 3 });
      Assess.importQuestions(ctx, { assessment_id: r.id, rows: parsed.rows, apply: true, fileName: p.fileName || 'Teks soal' });
      return { id: r.id, imported: parsed.rows.length, errors: parsed.errors };
    },

    hasAttempts: hasAttempts,

    /**
     * Analisis butir soal: tingkat kesulitan (% benar), daya beda (kelompok atas vs bawah 27%),
     * dan pilihan salah yang paling sering dipilih. Hanya percobaan yang sudah dikumpulkan.
     * Opsi: program_id (batasi ke satu program), first_only (hanya percobaan pertama).
     */
    /**
     * Reset sesi post-test (mis. layar mati / ditinggal sehingga diskualifikasi atau waktu habis).
     * Sesi lama TIDAK dihapus: ditandai VOID (tetap di audit), tidak dihitung di laporan & tidak memakai jatah attempt.
     */
    resetSessions: function (ctx, p) {
      Auth.require(ctx, 'sl.results');
      var reason = String(p.reason || '').trim();
      assert(reason.length >= 5, 'Isi alasan reset (minimal 5 karakter), mis. "Layar mati saat tes".');
      var ids = (p.attempt_ids || []).map(String);
      assert(ids.length, 'Pilih sesi yang akan direset.');
      assert(ids.length <= 500, 'Maksimal 500 sesi sekali proses.');
      var done = [], skipped = [], touched = {};
      ids.forEach(function (id) {
        var att = DB.get('assessment_attempts', id);
        if (!att) return skipped.push({ id: id, reason: 'Sesi tidak ditemukan.' });
        var e = DB.get('employees', att.employee_id) || {};
        if (!Auth.inScope(ctx, e.area_id, e.outlet_id, e.id)) return skipped.push({ id: id, reason: 'Di luar akses Anda.' });
        if (att.source !== 'TDES') return skipped.push({ id: id, reason: (e.name || att.employee_id) + ': nilai import, tidak perlu direset.' });
        if (['DISQUALIFIED', 'EXPIRED', 'IN_PROGRESS'].indexOf(att.status) < 0)
          return skipped.push({ id: id, reason: (e.name || att.employee_id) + ': hanya sesi Diskualifikasi / Kedaluwarsa / Masih berjalan yang bisa direset (status: ' + att.status + ').' });
        var pg = DB.get('learning_programs', att.program_id), h = pg ? SelfLearning.programHeader(pg) : null;
        if (h && h.status === 'CLOSED') return skipped.push({ id: id, reason: (e.name || att.employee_id) + ': program sudah ditutup.' });
        DB.update('assessment_attempts', att.id, { status: 'VOID', external_ref: ('RESET ' + nowIso() + ' oleh ' + ctx.user.username + ': ' + reason + (att.status ? ' [semula ' + att.status + ']' : '')).slice(0, 400) });
        DB.find('assessment_results', function (r) { return r.attempt_id === att.id; }).forEach(function (r) {
          DB.update('assessment_results', r.id, { completion_status: 'VOID', passing_status: 'VOID' });
        });
        touched[att.program_id + '|' + att.employee_id] = 1;
        done.push({ id: att.id, employee_id: att.employee_id, name: e.name || '', previous: att.status });
        Audit.log(ctx, 'POSTTEST_SESSION_RESET', 'assessment_attempts', att.id, { employee_id: att.employee_id, material_id: att.material_id, previous: att.status, violations: num(att.violations), reason: reason });
      });
      Object.keys(touched).forEach(function (k) { var x = k.split('|'); SelfLearning.refreshProgress(x[0], x[1]); });
      return { done: done.length, skipped: skipped, items: done };
    },

    itemAnalysis: function (ctx, p) {
      Auth.require(ctx, 'sl.results');
      var a = DB.get('assessments', p.assessment_id);
      assert(a, 'Post-test tidak ditemukan.');
      var atts = DB.find('assessment_attempts', function (x) {
        if (x.assessment_id !== a.id || x.status !== 'SUBMITTED') return false;
        if (p.program_id && x.program_id !== p.program_id) return false;
        if (p.first_only && num(x.attempt_no) !== 1) return false;
        var e = DB.get('employees', x.employee_id) || {};
        return Auth.inScope(ctx, e.area_id, e.outlet_id, x.employee_id);
      });
      var qs = DB.find('assessment_questions', function (q) { return q.assessment_id === a.id && q.status !== 'DELETED'; }).sort(function (x, y) { return num(x.sort) - num(y.sort); });
      var opts = groupBy(DB.find('assessment_question_options', function (o) { return qs.some(function (q) { return q.id === o.question_id; }); }), function (o) { return o.question_id; });
      var attIds = {}; atts.forEach(function (x) { attIds[x.id] = x; });
      var ans = DB.find('assessment_answers', function (x) { return !!attIds[x.attempt_id]; });
      var byAtt = groupBy(ans, function (x) { return x.attempt_id; });
      // skor total per percobaan → kelompok atas & bawah
      var totals = atts.map(function (x) { return { id: x.id, c: (byAtt[x.id] || []).filter(function (y) { return bool(y.is_correct); }).length }; }).sort(function (x, y) { return y.c - x.c; });
      var k = Math.max(1, Math.round(totals.length * 0.27));
      var upper = {}, lower = {};
      if (totals.length >= 6) { totals.slice(0, k).forEach(function (t) { upper[t.id] = 1; }); totals.slice(-k).forEach(function (t) { lower[t.id] = 1; }); }
      var byQ = groupBy(ans, function (x) { return x.question_id; });
      var n = atts.length;
      var rows = qs.map(function (q, i) {
        var list = byQ[q.id] || [];
        var correct = list.filter(function (x) { return bool(x.is_correct); }).length;
        var cnt = {}; list.forEach(function (x) { cnt[x.option_id] = (cnt[x.option_id] || 0) + 1; });
        var os = (opts[q.id] || []).sort(function (x, y) { return num(x.sort) - num(y.sort); }).map(function (o, j) {
          return { label: 'ABCDE'[j] || String(j + 1), text: o.text, count: cnt[o.id] || 0, pct: n ? round((cnt[o.id] || 0) / n * 100, 1) : 0, is_correct: bool(o.is_correct) };
        });
        var wrong = os.filter(function (o) { return !o.is_correct && o.count > 0; }).sort(function (x, y) { return y.count - x.count; })[0] || null;
        var pc = n ? round(correct / n * 100, 1) : null;
        var D = null;
        if (totals.length >= 6) {
          var up = list.filter(function (x) { return upper[x.attempt_id] && bool(x.is_correct); }).length / k;
          var lo = list.filter(function (x) { return lower[x.attempt_id] && bool(x.is_correct); }).length / k;
          D = round(up - lo, 2);
        }
        var level = pc === null ? '' : pc >= 80 ? 'Mudah' : pc >= 50 ? 'Sedang' : 'Sulit';
        var flag = pc === null ? '' : pc < 50 ? 'Banyak yang salah — cek materi/kunci jawaban' : (D !== null && D < 0.2 ? 'Kurang membedakan peserta yang paham & belum' : (pc >= 95 ? 'Terlalu mudah' : ''));
        return { no: i + 1, question_id: q.id, text: q.text, answered: list.length, blank: Math.max(0, n - list.length), correct: correct, pct_correct: pc, level: level,
          discrimination: D, top_wrong: wrong ? wrong.label + '. ' + wrong.text : '', top_wrong_pct: wrong ? wrong.pct : 0, flag: flag, options: os };
      });
      var scores = DB.find('assessment_results', function (r) { return !!attIds[r.attempt_id]; }).map(function (r) { return num(r.score_pct); });
      return { assessment: { id: a.id, title: a.title, num_questions: qs.length }, attempts: n,
        avg_score: scores.length ? round(scores.reduce(function (s, x) { return s + x; }, 0) / scores.length, 1) : null,
        pass_rate: scores.length && a.passing_grade !== '' && a.passing_grade !== null && a.passing_grade !== undefined ? round(scores.filter(function (x) { return x >= num(a.passing_grade, 0); }).length / scores.length * 100, 1) : null,
        hard: rows.filter(function (r) { return r.level === 'Sulit'; }).length, flagged: rows.filter(function (r) { return r.flag; }).length, questions: rows,
        programs: DB.find('self_learning_program_materials', function (m) { return m.assessment_id === a.id && m.status === 'ACTIVE'; }).map(function (m) { var pg = DB.get('learning_programs', m.program_id); return pg && pg.status !== 'DELETED' ? { id: pg.id, name: pg.name } : null; }).filter(Boolean) };
    },
    expireIfNeeded: expireIfNeeded,
    passingStatus: passingStatus,

    list: function (ctx) {
      Auth.require(ctx, 'sl.test');
      return DB.all('assessments').filter(function (a) { return a.status !== 'ARCHIVED' && a.status !== 'DELETED'; }).map(function (a) {
        var m = DB.get('learning_materials', a.material_id);
        var c = DB.clean(a);
        c.material_name = m ? m.name : '';
        c.question_count = activeQuestions(a.id).length;
        c.locked = hasAttempts(a.id);
        return c;
      }).sort(function (x, y) { return String(y.created_at).localeCompare(String(x.created_at)); });
    },

    get: function (ctx, id) {
      Auth.require(ctx, 'sl.test');
      var a = DB.get('assessments', id);
      assert(a, 'Post-test tidak ditemukan.');
      return adminView(a);
    },

    save: function (ctx, p) {
      Auth.require(ctx, 'sl.test');
      assert(p.title, 'Judul tes wajib diisi.');
      assert(p.material_id && DB.get('learning_materials', p.material_id), 'Materi terkait wajib dipilih.');
      var data = {
        title: sanitizeText(p.title, 150), material_id: p.material_id, context: 'SELF_LEARNING',
        num_questions: p.num_questions === '' ? '' : num(p.num_questions),
        time_limit_min: p.time_limit_min === '' ? '' : num(p.time_limit_min),
        passing_grade: p.passing_grade === '' || p.passing_grade === null || p.passing_grade === undefined ? '' : num(p.passing_grade),
        max_attempts: p.max_attempts === '' ? '' : num(p.max_attempts),
        randomize_q: bool(p.randomize_q) ? 'TRUE' : 'FALSE', randomize_a: bool(p.randomize_a) ? 'TRUE' : 'FALSE',
        result_visibility: p.result_visibility || '', retake_policy: p.retake_policy || '',
        answer_key_visibility: ['HIDDEN', 'AFTER_SUBMIT', 'AFTER_CLOSE'].indexOf(p.answer_key_visibility) >= 0 ? p.answer_key_visibility : 'HIDDEN',
        anti_cheat: p.anti_cheat === undefined ? 'TRUE' : (bool(p.anti_cheat) ? 'TRUE' : 'FALSE'),
        max_violations: p.max_violations === '' || p.max_violations === undefined ? 3 : Math.max(1, num(p.max_violations, 3))
      };
      if (data.passing_grade !== '') assert(data.passing_grade >= 0 && data.passing_grade <= 100, 'Passing grade harus 0–100.');
      if (p.id) {
        var a = DB.get('assessments', p.id);
        assert(a, 'Post-test tidak ditemukan.');
        if (hasAttempts(a.id)) {
          // setelah ada pengerjaan: aturan penilaian & jumlah soal terkunci agar hasil tercatat tetap konsisten
          ['material_id', 'num_questions', 'passing_grade', 'retake_policy'].forEach(function (k) {
            assert(String(data[k]) === String(a[k]), 'Tes sudah dikerjakan peserta. "' + k + '" tidak dapat diubah. Gunakan "Duplikat sebagai versi baru".');
          });
        }
        DB.update('assessments', p.id, data);
        if (a.status === 'ACTIVE') {
          var errs = validateForActivation(DB.get('assessments', p.id));
          if (errs.length) DB.update('assessments', p.id, { status: 'DRAFT' });
        }
        Audit.log(ctx, 'ASSESSMENT_UPDATE', 'assessments', p.id, data);
        return { id: p.id };
      }
      data.id = uid('AST'); data.status = 'DRAFT'; data.version = 1; data.created_by = ctx.user.id;
      DB.insert('assessments', data);
      Audit.log(ctx, 'ASSESSMENT_CREATE', 'assessments', data.id, data);
      return { id: data.id };
    },

    setStatus: function (ctx, p) {
      Auth.require(ctx, 'sl.test');
      var a = DB.get('assessments', p.id);
      assert(a, 'Post-test tidak ditemukan.');
      if (p.status === 'ACTIVE') {
        var errs = validateForActivation(a);
        if (errs.length) throw new Error('Belum dapat diaktifkan:\n• ' + errs.join('\n• '));
      }
      if (p.status === 'ARCHIVED') {
        var used = DB.first('self_learning_program_materials', function (m) {
          if (m.assessment_id !== a.id || m.status !== 'ACTIVE') return false;
          var sp = DB.first('self_learning_programs', function (s) { return s.program_id === m.program_id; });
          return sp && sp.publication_status === 'PUBLISHED';
        });
        assert(!used, 'Tes sedang dipakai program yang berjalan.');
      }
      DB.update('assessments', a.id, { status: p.status });
      Audit.log(ctx, 'ASSESSMENT_STATUS', 'assessments', a.id, p.status);
      return { ok: true };
    },

    saveQuestion: function (ctx, p) {
      Auth.require(ctx, 'sl.test');
      var a = DB.get('assessments', p.assessment_id);
      assert(a, 'Post-test tidak ditemukan.');
      assert(!hasAttempts(a.id), 'Tes sudah dikerjakan peserta; soal terkunci. Gunakan "Duplikat sebagai versi baru" untuk merevisi soal.');
      assert(p.text, 'Teks soal wajib diisi.');
      var opts = (p.options || []).filter(function (o) { return String(o.text || '').trim(); });
      assert(opts.length >= 2, 'Minimal 2 pilihan jawaban.');
      assert(opts.filter(function (o) { return bool(o.is_correct); }).length === 1, 'Tandai tepat 1 jawaban benar.');
      var w = p.weight === '' || p.weight === undefined ? 1 : num(p.weight, 1);
      assert(w > 0, 'Bobot soal harus > 0.');
      var qid = p.id;
      if (qid) {
        DB.update('assessment_questions', qid, { text: sanitizeText(p.text, 2000), weight: w });
        // ganti opsi: hapus lama, tulis baru
        optionsOf(qid).forEach(function (o) { DB.remove('assessment_question_options', o.id); });
      } else {
        var sort = activeQuestions(a.id).length + 1;
        qid = uid('Q');
        DB.insert('assessment_questions', { id: qid, assessment_id: a.id, text: sanitizeText(p.text, 2000), weight: w, sort: sort, status: 'ACTIVE' });
      }
      DB.insertMany('assessment_question_options', opts.map(function (o, i) {
        return { id: uid('OPT'), question_id: qid, text: sanitizeText(o.text, 500), is_correct: bool(o.is_correct) ? 'TRUE' : 'FALSE', sort: i + 1 };
      }));
      Audit.log(ctx, p.id ? 'QUESTION_UPDATE' : 'QUESTION_CREATE', 'assessment_questions', qid, '');
      return { id: qid };
    },

    deleteQuestion: function (ctx, p) {
      Auth.require(ctx, 'sl.test');
      var q = DB.get('assessment_questions', p.id);
      assert(q, 'Soal tidak ditemukan.');
      assert(!hasAttempts(q.assessment_id), 'Tes sudah dikerjakan peserta; soal terkunci.');
      DB.update('assessment_questions', q.id, { status: 'DELETED' });
      Audit.log(ctx, 'QUESTION_DELETE', 'assessment_questions', q.id, '');
      return { ok: true };
    },

    /** rows: [{question, a,b,c,d,e, correct:'A'..'E', weight}] */
    importQuestions: function (ctx, p) {
      Auth.require(ctx, 'sl.test');
      var a = DB.get('assessments', p.assessment_id);
      assert(a, 'Post-test tidak ditemukan.');
      assert(!hasAttempts(a.id), 'Tes sudah dikerjakan peserta; soal terkunci.');
      var errors = [], qs = [], os = [];
      if (p.text) { var pt = parseText(p.text); p.rows = pt.rows; errors = pt.errors.slice(); }
      var sort = activeQuestions(a.id).length;
      (p.rows || []).forEach(function (r, i) {
        var text = String(r.question || '').trim();
        if (!text) return;
        var letters = ['a', 'b', 'c', 'd', 'e'];
        var opts = letters.map(function (l) { return String(r[l] || '').trim(); });
        var correct = String(r.correct || '').trim().toLowerCase();
        var ci = letters.indexOf(correct);
        var filled = opts.filter(function (x) { return x; }).length;
        if (filled < 2) { errors.push('Baris ' + (i + 2) + ': minimal 2 pilihan.'); return; }
        if (ci < 0 || !opts[ci]) { errors.push('Baris ' + (i + 2) + ': kolom correct harus A–E dan pilihannya terisi.'); return; }
        var qid = uid('Q');
        sort++;
        qs.push({ id: qid, assessment_id: a.id, text: sanitizeText(text, 2000), weight: num(r.weight, 1) || 1, sort: sort, status: 'ACTIVE' });
        var s = 0;
        opts.forEach(function (t, k) {
          if (!t) return;
          s++;
          os.push({ id: uid('OPT'), question_id: qid, text: sanitizeText(t, 500), is_correct: k === ci ? 'TRUE' : 'FALSE', sort: s });
        });
      });
      if (p.apply) {
        DB.insertMany('assessment_questions', qs);
        DB.insertMany('assessment_question_options', os);
        DB.insert('import_logs', { id: uid('IMP'), import_type: 'QUESTIONS', source: sanitizeText(p.fileName, 100) + ' → ' + a.title, at: nowIso(),
          by: ctx.user.id, total: (p.rows || []).length, inserted: qs.length, updated: 0, skipped: errors.length, detail: JSON.stringify({ errors: errors }).slice(0, 45000) });
        Audit.log(ctx, 'QUESTION_IMPORT', 'assessments', a.id, { inserted: qs.length, errors: errors.length });
      }
      return { valid: qs.length, errors: errors, applied: !!p.apply, preview: p.text ? qs.slice(0, 50).map(function (q) { return { text: q.text, options: os.filter(function (o) { return o.question_id === q.id; }).map(function (o) { return { text: o.text, correct: o.is_correct === 'TRUE' }; }) }; }) : undefined };
    },

    duplicate: function (ctx, p) {
      Auth.require(ctx, 'sl.test');
      var a = DB.get('assessments', p.id);
      assert(a, 'Post-test tidak ditemukan.');
      var copy = DB.clean(a);
      copy.id = uid('AST'); copy.status = 'DRAFT'; copy.version = num(a.version, 1) + 1;
      copy.title = a.title.replace(/\s*\(v\d+\)$/, '') + ' (v' + copy.version + ')';
      copy.created_by = ctx.user.id; copy.created_at = ''; copy.updated_at = '';
      DB.insert('assessments', copy);
      var qs = [], os = [];
      activeQuestions(a.id).forEach(function (q) {
        var nq = DB.clean(q); nq.id = uid('Q'); nq.assessment_id = copy.id; nq.created_at = '';
        qs.push(nq);
        optionsOf(q.id).forEach(function (o) { var no = DB.clean(o); no.id = uid('OPT'); no.question_id = nq.id; os.push(no); });
      });
      DB.insertMany('assessment_questions', qs);
      DB.insertMany('assessment_question_options', os);
      Audit.log(ctx, 'ASSESSMENT_DUPLICATE', 'assessments', copy.id, { from: a.id });
      return { id: copy.id };
    },

    /** Preview set soal untuk admin (menampilkan kunci). */
    preview: function (ctx, id) {
      Auth.require(ctx, 'sl.test');
      var a = DB.get('assessments', id);
      var qs = activeQuestions(id);
      if (bool(a.randomize_q)) qs = shuffle(qs);
      qs = qs.slice(0, num(a.num_questions) || qs.length);
      return { title: a.title, questions: qs.map(function (q, i) {
        var os = optionsOf(q.id);
        if (bool(a.randomize_a)) os = shuffle(os);
        return { no: i + 1, text: q.text, weight: q.weight, options: os.map(function (o) { return { text: o.text, correct: bool(o.is_correct) }; }) };
      }) };
    },

    // ---------------- Peserta ----------------
    start: function (ctx, assignmentId) {
      Auth.require(ctx, 'learn.participate');
      var info = SelfLearning.assertAssignmentAccess(ctx, assignmentId);
      var asg = info.assignment, a = DB.get('assessments', asg.assessment_id);
      assert(a && a.status === 'ACTIVE', 'Post-test belum tersedia.');
      var gate = SelfLearning.testGate(ctx, info);
      assert(gate.ok, gate.reason);
      var mine = DB.find('assessment_attempts', function (x) {
        return x.employee_id === asg.employee_id && x.program_id === asg.program_id && x.material_id === asg.material_id && x.source === 'TDES';
      }).map(expireIfNeeded);
      var open = mine.filter(function (x) { return x.status === 'IN_PROGRESS'; })[0];
      if (open) return participantPayload(DB.get('assessments', open.assessment_id), open);
      var used = mine.filter(function (x) { return x.status !== 'VOID'; }).length; // sesi yang direset admin tidak dihitung
      assert(used < num(a.max_attempts), 'Kesempatan mengerjakan sudah habis.');
      var qs = activeQuestions(a.id);
      if (bool(a.randomize_q)) qs = shuffle(qs);
      qs = qs.slice(0, num(a.num_questions));
      var oOrder = {};
      qs.forEach(function (q) {
        var ids = optionsOf(q.id).map(function (o) { return o.id; });
        oOrder[q.id] = bool(a.randomize_a) ? shuffle(ids) : ids;
      });
      var start = new Date();
      var tl = num(a.time_limit_min);
      var att = DB.insert('assessment_attempts', {
        id: uid('ATT'), assessment_id: a.id, employee_id: asg.employee_id, program_id: asg.program_id, material_id: asg.material_id,
        attempt_no: mine.length + 1, started_at: start.toISOString(), deadline_at: tl > 0 ? new Date(start.getTime() + tl * 60000).toISOString() : '',
        submitted_at: '', question_order: JSON.stringify(qs.map(function (q) { return q.id; })), option_order: JSON.stringify(oOrder),
        status: 'IN_PROGRESS', source: 'TDES', external_ref: ''
      });
      DB.insert('learning_activities', { id: uid('ACT'), assignment_id: asg.id, employee_id: asg.employee_id, program_id: asg.program_id,
        material_id: asg.material_id, action: 'TEST_START', seconds: '', at: nowIso() });
      return participantPayload(a, att);
    },

    submit: function (ctx, p) {
      Auth.require(ctx, 'learn.participate');
      var att = DB.get('assessment_attempts', p.attempt_id);
      assert(att, 'Attempt tidak ditemukan.');
      assert(ctx.employee && att.employee_id === ctx.employee.id, 'Akses ditolak.');
      assert(att.status === 'IN_PROGRESS', 'Tes ini sudah dikumpulkan.');
      att = expireIfNeeded(att);
      if (att.status === 'EXPIRED') throw new Error('Waktu pengerjaan sudah habis. Attempt tercatat sebagai kedaluwarsa.');
      var a = DB.get('assessments', att.assessment_id);
      var cv = num(p.client_violations, 0);
      if (a.anti_cheat !== 'FALSE' && Math.max(cv, num(att.violations)) >= num(a.max_violations, 3)) {
        DB.update('assessment_attempts', att.id, { violations: Math.max(cv, num(att.violations)) });
        disqualify(DB.get('assessment_attempts', att.id), a, 'Pelanggaran tercatat saat submit');
        return { ok: true, disqualified: true, attempt_no: num(att.attempt_no), max_attempts: num(a.max_attempts) };
      }
      var qOrder = jparse(att.question_order, []);
      var answers = p.answers || {};
      var score = 0, max = 0, rows = [];
      qOrder.forEach(function (qid) {
        var q = DB.get('assessment_questions', qid);
        var w = num(q.weight, 1) || 1;
        max += w;
        var chosen = answers[qid] || '';
        var opt = chosen ? DB.get('assessment_question_options', chosen) : null;
        var ok = !!(opt && opt.question_id === qid && bool(opt.is_correct));
        if (ok) score += w;
        rows.push({ id: uid('ANS'), attempt_id: att.id, question_id: qid, option_id: opt && opt.question_id === qid ? opt.id : '', is_correct: ok ? 'TRUE' : 'FALSE', weight: w });
      });
      var scorePct = max > 0 ? round(score / max * 100, 2) : 0;
      var submittedAt = nowIso();
      DB.insertMany('assessment_answers', rows);
      DB.update('assessment_attempts', att.id, { status: 'SUBMITTED', submitted_at: submittedAt });
      var ps = passingStatus(a, scorePct);
      DB.insert('assessment_results', {
        id: uid('RES'), attempt_id: att.id, assessment_id: a.id, employee_id: att.employee_id, program_id: att.program_id,
        material_id: att.material_id, attempt_no: att.attempt_no, score: score, max_score: max, score_pct: scorePct,
        completion_status: 'COMPLETED', passing_status: ps, submitted_at: submittedAt, source: 'TDES', external_ref: ''
      });
      SelfLearning.refreshProgress(att.program_id, att.employee_id);
      Audit.log(ctx, 'POSTTEST_SUBMIT', 'assessment_attempts', att.id, { score_pct: scorePct });
      var out = { ok: true, attempt_no: num(att.attempt_no), max_attempts: num(a.max_attempts), visibility: a.result_visibility,
        key_after_submit: a.answer_key_visibility === 'AFTER_SUBMIT', assignment_ref: att.program_id + '|' + att.material_id };
      if (a.result_visibility === 'AFTER_SUBMIT') {
        out.score_pct = scorePct;
        out.passing_status = ps;
      }
      return out;
    },

    /** Import hasil Post-Test eksternal (mis. sebelum migrasi / dari Moodle). Mencegah duplikasi. */
    importResults: function (ctx, p) {
      Auth.require(ctx, 'sl.results');
      var prog = DB.get('learning_programs', p.program_id);
      assert(prog, 'Program wajib dipilih.');
      var slots = indexBy(DB.find('self_learning_program_materials', function (m) { return m.program_id === prog.id && m.status === 'ACTIVE'; }), 'slot');
      var existing = {};
      DB.find('assessment_results', function (r) { return r.program_id === prog.id && r.source !== 'TDES'; }).forEach(function (r) {
        existing[r.employee_id + '|' + r.material_id + '|' + r.attempt_no] = true;
        if (r.external_ref) existing['REF|' + r.external_ref] = true;
      });
      var errors = [], atts = [], ress = [], touched = {}, notFound = 0;
      function normName(x) { return String(x || '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim(); }
      function alias(x) {
        var m;
        if (/^\d+$/.test(x)) return 'M' + Number(x);
        if ((m = x.match(/^M(\d+)$/))) return String(Number(m[1]));
        if (x === 'L' || x === 'LEADER') return 'L1';
        if (x === 'L1') return 'L';
        return x;
      }
      var byName = {};
      Object.keys(slots).forEach(function (k) { var mt = DB.get('learning_materials', slots[k].material_id); if (mt) byName[normName(mt.name)] = slots[k]; });
      var slotList = Object.keys(slots).sort(slotCmp).map(function (k) { var mt = DB.get('learning_materials', slots[k].material_id); return k + (mt ? ' = ' + mt.name : ''); }).join(', ');
      // NIK bisa terbaca sebagai "25,054", "25.054", "25054.0", " 25054 ", atau tanpa/ dengan nol di depan
      var empIdx = null;
      function findEmpLoose(v) {
        if (!v) return null;
        var e = DB.get('employees', v);
        if (e) return e;
        var k = v.replace(/\.0+$/, '').replace(/[\s,.'\u2019]/g, '').toUpperCase();
        if (!empIdx) { empIdx = {}; DB.all('employees').forEach(function (x) { empIdx[String(x.id).trim().toUpperCase()] = x; empIdx[String(x.id).trim().toUpperCase().replace(/^0+/, '')] = empIdx[String(x.id).trim().toUpperCase().replace(/^0+/, '')] || x; }); }
        return empIdx[k] || empIdx[k.replace(/^0+/, '')] || null;
      }
      (p.rows || []).forEach(function (r, i) {
        var line = 'Baris ' + (i + 2) + ': ';
        var rawId = String(r.employee_id == null ? '' : r.employee_id).trim();
        var emp = findEmpLoose(rawId);
        if (!emp) { errors.push(line + 'Employee ID "' + rawId + '" tidak ditemukan di Employee Master.'); notFound++; return; }
        var slot = String(r.slot == null ? '' : r.slot).trim().toUpperCase().replace(/\.0+$/, '');
        var mname = normName(r.materi || r.material || r.material_name || '');
        // 1) nama materi (paling aman bila urutan slot berbeda), 2) slot: 1 = M1, L = L1, dst.
        var sm = (mname && byName[mname]) || slots[slot] || slots[alias(slot)] || null;
        if (!sm) { errors.push(line + 'Materi tidak dikenali (slot "' + slot + '"' + (mname ? ', materi "' + (r.materi || r.material || r.material_name) + '"' : '') + '). Slot program ini: ' + slotList + '.'); return; }
        var part = DB.first('self_learning_participants', function (x) { return x.program_id === prog.id && x.employee_id === emp.id; });
        if (!part) { errors.push(line + 'Karyawan bukan peserta program ini.'); return; }
        var sc = numOrNull(r.score_pct);
        if (sc === null || sc < 0 || sc > 100) { errors.push(line + 'Nilai (0–100) tidak valid.'); return; }
        var attNo = num(r.attempt_no, 1) || 1;
        var ref = String(r.external_ref || '').trim();
        var key = emp.id + '|' + sm.material_id + '|' + attNo;
        if (existing[key] || (ref && existing['REF|' + ref])) { errors.push(line + 'Duplikat — hasil sudah pernah diimport.'); return; }
        existing[key] = true; if (ref) existing['REF|' + ref] = true;
        var sub = parseLooseDate(r.submitted_date) ? jktToIso(parseLooseDate(r.submitted_date), r.submitted_time || '12:00') : nowIso();
        var a = DB.get('assessments', sm.assessment_id);
        var attId = uid('ATT');
        atts.push({ id: attId, assessment_id: sm.assessment_id, employee_id: emp.id, program_id: prog.id, material_id: sm.material_id,
          attempt_no: attNo, started_at: sub, deadline_at: '', submitted_at: sub, question_order: '[]', option_order: '{}',
          status: 'SUBMITTED', source: p.source === 'MOODLE' ? 'MOODLE' : 'IMPORT', external_ref: ref });
        ress.push({ id: uid('RES'), attempt_id: attId, assessment_id: sm.assessment_id, employee_id: emp.id, program_id: prog.id,
          material_id: sm.material_id, attempt_no: attNo, score: sc, max_score: 100, score_pct: sc, completion_status: 'COMPLETED',
          passing_status: a ? passingStatus(a, sc) : 'NOT_CONFIGURED', submitted_at: sub, source: p.source === 'MOODLE' ? 'MOODLE' : 'IMPORT', external_ref: ref });
        touched[emp.id] = true;
      });
      if (p.apply) {
        DB.insertMany('assessment_attempts', atts);
        DB.insertMany('assessment_results', ress);
        Object.keys(touched).forEach(function (eid) { SelfLearning.refreshProgress(prog.id, eid); });
        DB.insert('import_logs', { id: uid('IMP'), import_type: 'POSTTEST_RESULTS', source: sanitizeText(p.fileName, 100) + ' → ' + prog.name,
          at: nowIso(), by: ctx.user.id, total: (p.rows || []).length, inserted: ress.length, updated: 0, skipped: errors.length,
          detail: JSON.stringify({ errors: errors }).slice(0, 45000) });
        Audit.log(ctx, 'RESULT_IMPORT', 'learning_programs', prog.id, { inserted: ress.length, errors: errors.length });
      }
      var total = (p.rows || []).length;
      if (total && notFound > total / 2) errors.unshift('Sebagian besar Employee ID (' + notFound + ' dari ' + total + ') tidak ada di Employee Master (' + DB.all('employees').length + ' karyawan). Pastikan Bank Data sudah disinkronkan dan kolom employee_id berisi NIK.');
      return { valid: ress.length, errors: errors, applied: !!p.apply, not_found: notFound };
    },

    /** Daftar hasil (admin). */
    results: function (ctx, p) {
      Auth.require(ctx, 'sl.results');
      var rows = DB.find('assessment_results', function (r) {
        return (!p.program_id || r.program_id === p.program_id) && (!p.material_id || r.material_id === p.material_id);
      });
      var emps = indexBy(DB.all('employees'), 'id');
      // tandai nilai yang DIHITUNG di laporan (sesuai kebijakan retake: tertinggi / terakhir / pertama)
      var counted = {};
      var byKey = groupBy(rows.filter(function (r) { return r.completion_status === 'COMPLETED' || r.completion_status === 'DISQUALIFIED'; }),
        function (r) { return r.program_id + '|' + r.employee_id + '|' + r.material_id; });
      Object.keys(byKey).forEach(function (k) {
        var rs = byKey[k].slice().sort(function (a, b) { return String(a.submitted_at).localeCompare(String(b.submitted_at)); });
        var a = DB.get('assessments', rs[0].assessment_id) || {}, pol = a.retake_policy || 'HIGHEST';
        var pick = pol === 'LATEST' ? rs[rs.length - 1] : pol === 'FIRST' ? rs[0] : rs.reduce(function (b, r) { return num(r.score_pct) > num(b.score_pct) ? r : b; }, rs[0]);
        counted[pick.id] = true;
      });
      return rows.filter(function (r) { var e = emps[r.employee_id]; return e && Auth.inScope(ctx, e.area_id, e.outlet_id, e.id); })
        .map(function (r) {
          var e = emps[r.employee_id], m = DB.get('learning_materials', r.material_id);
          var c = DB.clean(r); c.employee_name = e ? e.name : ''; c.material_name = m ? m.name : '';
          var at = DB.get('assessment_attempts', r.attempt_id); c.violations = at ? num(at.violations) : 0;
          c.counted = !!counted[r.id];
          c.attempt_status = at ? at.status : '';
          c.reset_note = at && at.status === 'VOID' ? at.external_ref : '';
          return c;
        }).sort(function (a, b) { return String(b.submitted_at).localeCompare(String(a.submitted_at)); });
    }
  };
})();

/** Kesiapan integrasi eksternal — belum terhubung (tidak diklaim berjalan). */
var Integrations = {
  status: function () {
    return [
      { code: 'HR_EMPLOYEE', name: 'HR Employee Data', status: 'Sumber: Google Sheet Bank Data Team Operasional (sinkronisasi manual dari menu Employee Master)' },
      { code: 'MOODLE', name: 'Moodle Training', status: 'Belum terhubung — hasil dapat diimport melalui template (source = MOODLE, external_ref = id attempt Moodle) tanpa duplikasi' },
      { code: 'LEARNING_PLATFORM', name: 'Future Learning Platforms', status: 'Belum terhubung' },
      { code: 'NOTIFICATION', name: 'Notification Services (WhatsApp API, email)', status: 'Belum terhubung — WhatsApp summary disalin manual' }
    ];
  }
};

// ===== 07_SelfLearning.gs =====
/**
 * 07_SelfLearning.gs — PIQ Self Learning Program:
 * program bulanan, penugasan, mesin status (sumber tunggal untuk dashboard & laporan),
 * serta pengalaman peserta (My Learning).
 */

/**
 * Slot materi FLEKSIBEL: jumlah materi per program bebas.
 *  - "M1", "M2", ... = materi wajib Crew & Leader
 *  - "L1", "L2", ... = materi khusus Leader
 *  (format lama "1".."4" dan "L" tetap didukung)
 * Rumus nilai tetap sama: rata-rata nilai materi yang wajib bagi peserta.
 */
function slotNum(s) {
  s = String(s); var m;
  if (/^\d+$/.test(s)) return Number(s);
  if ((m = s.match(/^M(\d+)$/))) return Number(m[1]);
  if (s === 'L') return 1000;
  if ((m = s.match(/^L(\d+)$/))) return 1000 + Number(m[1]);
  return 5000;
}
function slotCmp(a, b) { return slotNum(a) - slotNum(b) || String(a).localeCompare(String(b)); }
function isLeaderSlot(s) { return /^L\d*$/.test(String(s)); }
function slotLabel(s) {
  s = String(s); var m;
  if (/^\d+$/.test(s)) return 'Materi ' + s;
  if ((m = s.match(/^M(\d+)$/))) return 'Materi ' + m[1];
  if (s === 'L') return 'Materi Leader';
  if ((m = s.match(/^L(\d+)$/))) return 'Materi Leader ' + m[1];
  return 'Materi ' + s;
}
var SLOT_LABEL = new Proxy({}, { get: function (t, k) { return typeof k === 'string' ? slotLabel(k) : undefined; } });

var SelfLearning = (function () {

  function ms(iso) { var t = new Date(iso).getTime(); return isNaN(t) ? null : t; }

  function slOf(programId) { return DB.first('self_learning_programs', function (s) { return s.program_id === programId; }); }
  function periodOf(programId) { return DB.first('learning_program_periods', function (p) { return p.program_id === programId; }); }

  function programStatus(sl, period) {
    if (!sl) return 'DRAFT';
    if (sl.publication_status === 'CLOSED') return 'CLOSED';
    if (sl.publication_status !== 'PUBLISHED') return 'DRAFT';
    var start = ms(jktToIso(period.start_date, '00:00'));
    return Date.now() < start ? 'SCHEDULED' : 'ACTIVE';
  }

  function activeSlots(programId) {
    return DB.find('self_learning_program_materials', function (m) { return m.program_id === programId && m.status === 'ACTIVE'; })
      .sort(function (a, b) { return slotCmp(a.slot, b.slot); });
  }

  function programHeader(prog) {
    var sl = slOf(prog.id), per = periodOf(prog.id);
    var st = programStatus(sl, per);
    var endMs = per ? ms(jktEndOfDayIso(per.end_date)) : null;
    var daysLeft = endMs ? Math.ceil((endMs - Date.now()) / 86400000) : null;
    return {
      id: prog.id, name: prog.name, description: prog.description, status: st,
      year: per ? num(per.year) : '', month: per ? num(per.month) : '', month_name: per ? bulanNama(per.month) : '',
      start_date: per ? per.start_date : '', end_date: per ? per.end_date : '',
      days_left: st === 'CLOSED' ? null : daysLeft, past_end: daysLeft !== null && daysLeft < 0,
      published_at: sl ? sl.published_at : '', closed_at: sl ? sl.closed_at : '',
      target_participant: sl ? sl.target_participant : '', revision: sl ? num(sl.revision) : 0
    };
  }

  // ---------------- Mesin status ----------------
  function loadData(programId) {
    var d = {};
    d.programId = programId;
    d.prog = DB.get('learning_programs', programId);
    d.header = programHeader(d.prog);
    d.slots = activeSlots(programId);
    d.participants = DB.find('self_learning_participants', function (p) { return p.program_id === programId && p.status === 'ACTIVE'; });
    d.asgByPart = groupBy(DB.find('learning_assignments', function (a) { return a.program_id === programId && a.status === 'ACTIVE'; }), function (a) { return a.participant_id; });
    d.compByAsg = indexBy(DB.find('learning_completions', function (c) { return c.program_id === programId; }), 'assignment_id');
    d.firstOpen = {};
    d.lastAct = {};
    DB.find('learning_activities', function (a) { return a.program_id === programId; }).forEach(function (a) {
      var t = ms(a.at);
      if (a.action === 'OPEN' && (!d.firstOpen[a.assignment_id] || t < d.firstOpen[a.assignment_id])) d.firstOpen[a.assignment_id] = t;
      if (!d.lastAct[a.employee_id] || t > d.lastAct[a.employee_id]) d.lastAct[a.employee_id] = t;
    });
    d.resByKey = groupBy(DB.find('assessment_results', function (r) { return r.program_id === programId; }), function (r) { return r.employee_id + '|' + r.material_id; });
    d.attByKey = groupBy(DB.find('assessment_attempts', function (r) { return r.program_id === programId && r.status !== 'VOID'; }), function (r) { return r.employee_id + '|' + r.material_id; });
    d.doneRule = Settings.get('material_done_rule', 'POSTTEST_SUBMITTED');
    d.emps = indexBy(DB.all('employees'), 'id');
    d.outlets = indexBy(DB.all('outlets'), 'id');
    d.areas = indexBy(DB.all('areas'), 'id');
    d.positions = indexBy(DB.all('positions'), 'id');
    d.assessments = indexBy(DB.all('assessments'), 'id');
    d.materials = indexBy(DB.all('learning_materials'), 'id');
    return d;
  }

  function pickScore(results, policy) {
    if (!results.length) return null;
    var sorted = results.slice().sort(function (a, b) { return ms(a.submitted_at) - ms(b.submitted_at); });
    if (policy === 'LATEST') return sorted[sorted.length - 1];
    if (policy === 'FIRST') return sorted[0];
    return sorted.reduce(function (best, r) { return num(r.score_pct) > num(best.score_pct) ? r : best; }, sorted[0]);
  }

  function materialState(d, asg, cutoff) {
    var key = asg.employee_id + '|' + asg.material_id;
    var comp = d.compByAsg[asg.id];
    var readAt = comp && comp.read_at && ms(comp.read_at) <= cutoff ? comp.read_at : '';
    var results = (d.resByKey[key] || []).filter(function (r) { return ms(r.submitted_at) <= cutoff; });
    var completed = results.filter(function (r) { return r.completion_status === 'COMPLETED' || r.completion_status === 'DISQUALIFIED'; });
    var qualifying = d.doneRule === 'POSTTEST_PASSED' ? completed.filter(function (r) { return r.passing_status === 'PASSED'; }) : completed;
    var doneAt = qualifying.reduce(function (mn, r) { var t = ms(r.submitted_at); return mn === null || t < mn ? t : mn; }, null);
    var a = d.assessments[asg.assessment_id];
    var best = pickScore(completed, a ? a.retake_policy : 'HIGHEST');
    var atts = (d.attByKey[key] || []).filter(function (x) { return ms(x.started_at) <= cutoff; });
    var opened = d.firstOpen[asg.id] && d.firstOpen[asg.id] <= cutoff;
    var deadline = ms(asg.deadline);
    var status;
    if (doneAt !== null) status = 'DONE';
    else if (deadline && cutoff > deadline) status = 'OVERDUE';
    else if (readAt || atts.length || opened) status = 'IN_PROGRESS';
    else status = 'NOT_STARTED';
    return {
      slot: asg.slot, assignment_id: asg.id, material_id: asg.material_id, assessment_id: asg.assessment_id, status: status,
      read_at: readAt, opened: !!opened, done_at: doneAt !== null ? new Date(doneAt).toISOString() : '',
      late: doneAt !== null && deadline && doneAt > deadline,
      attempts: atts.length, score_pct: best ? num(best.score_pct) : null, passing_status: best ? best.passing_status : '',
      score_source: best ? best.source : ''
    };
  }

  /** Hitung status seluruh peserta pada titik waktu cutoff (default: sekarang). */
  /** Nomor sertifikat deterministik: TDES/YYYYMM/NIK/KODE6 (kode = hash NIK+program). */
  function certNo(empId, prog) {
    var str = 'TDES|' + empId + '|' + prog.id + '|' + prog.year + '|' + prog.month, h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul ? Math.imul(h, 16777619) : (h * 16777619) % 4294967296; }
    var code = ('000000' + ((h >>> 0) % 2176782336).toString(36).toUpperCase()).slice(-6);
    return 'TDES/' + prog.year + ('0' + prog.month).slice(-2) + '/' + empId + '/' + code;
  }

  function computeState(programId, opts) {
    opts = opts || {};
    var d = opts.data || loadData(programId);
    var cutoff = opts.cutoff ? ms(opts.cutoff) : Date.now();
    var rules = Reports._scoringRules();
    var rows = d.participants.map(function (p) {
      var asgs = (d.asgByPart[p.id] || []).sort(function (a, b) { return slotCmp(a.slot, b.slot); });
      var mats = {};
      var done = 0, started = false, anyOverdue = false, scores = [];
      asgs.forEach(function (a) {
        var s = materialState(d, a, cutoff);
        mats[a.slot] = s;
        if (s.status === 'DONE') done++;
        if (s.status !== 'NOT_STARTED') started = true;
        if (s.status === 'OVERDUE') anyOverdue = true;
        if (s.score_pct !== null) scores.push(s.score_pct);
      });
      var req = asgs.length;
      var deadline = asgs.length ? ms(asgs[0].deadline) : null;
      var status = done >= req && req > 0 ? 'COMPLETED' : (deadline && cutoff > deadline ? 'OVERDUE' : (started ? 'IN_PROGRESS' : 'NOT_STARTED'));
      var e = d.emps[p.employee_id] || {};
      var o = d.outlets[p.outlet_id] || {}, ar = d.areas[p.area_id] || {}, ps = d.positions[p.position_id] || {};
      return {
        participant_id: p.id, employee_id: p.employee_id, name: e.name || p.employee_id, category: p.category, am: o.manager_name || ar.manager_name || '',
        position: ps.name || '', outlet_id: p.outlet_id, outlet: o.name || '-', area_id: p.area_id, area: ar.name || '-',
        materials: mats, done: done, required: req, pct: pct(done, req), status: status,
        remaining: asgs.filter(function (a) { return mats[a.slot].status !== 'DONE'; }).map(function (a) { return a.slot; }),
        deadline: asgs.length ? asgs[0].deadline : '',
        avg_done_score: scores.length ? round(scores.reduce(function (s, x) { return s + x; }, 0) / scores.length, 2) : null,
        last_activity: d.lastAct[p.employee_id] ? new Date(d.lastAct[p.employee_id]).toISOString() : ''
      };
    });
    // SATU definisi nilai individu untuk semua laporan (= Nilai Individu PIQ Final)
    rows.forEach(function (r) { r.score = Reports._individualScore(r, rules.individual); r.avg_score = r.score; });
    return { header: d.header, slots: d.slots.map(function (s) {
      var m = d.materials[s.material_id] || {};
      return { slot: s.slot, label: SLOT_LABEL[s.slot], target: s.target, material_id: s.material_id, material_name: m.name || '', assessment_id: s.assessment_id };
    }), rows: rows, cutoff: new Date(cutoff).toISOString(), data: d };
  }

  function refreshProgress(programId, employeeId) {
    var st = computeState(programId);
    var row = st.rows.filter(function (r) { return r.employee_id === employeeId; })[0];
    if (!row) return;
    var data = { program_id: programId, employee_id: employeeId, done_count: row.done, required_count: row.required,
      progress_pct: row.pct, status: row.status, updated_at: nowIso() };
    if (DB.get('self_learning_progress', row.participant_id)) DB.update('self_learning_progress', row.participant_id, data);
    else { data.id = row.participant_id; DB.insert('self_learning_progress', data); }
  }

  // ---------------- Penugasan ----------------
  function eligibleEmployees(target) {
    var t = jparse(target, { mode: 'ALL_OUTLET' });
    var pos = indexBy(DB.all('positions'), 'id');
    return DB.all('employees').filter(function (e) {
      if (e.employment_status === 'INACTIVE') return false;
      if (!e.outlet_id) return false;
      var p = pos[e.position_id];
      if (!p || (p.sl_category !== 'CREW' && p.sl_category !== 'LEADER')) return false;
      if (t.mode === 'AREAS' && (t.area_ids || []).indexOf(e.area_id) < 0) return false;
      return true;
    }).map(function (e) { return { emp: e, category: pos[e.position_id].sl_category }; });
  }

  /** Tambah peserta baru & sesuaikan kategori (Crew → Leader). Tidak menghapus data hasil. */
  function syncAssignments(ctx, programId) {
    var per = periodOf(programId);
    var slots = activeSlots(programId);
    var bySlot = indexBy(slots, 'slot');
    var deadline = jktEndOfDayIso(per.end_date);
    var sl = slOf(programId);
    var parts = indexBy(DB.find('self_learning_participants', function (p) { return p.program_id === programId; }), 'employee_id');
    var asgs = groupBy(DB.find('learning_assignments', function (a) { return a.program_id === programId; }), function (a) { return a.participant_id; });
    var newParts = [], newAsg = [], partPatch = [], asgPatch = [];
    var eligible = eligibleEmployees(sl.target_participant);
    var eligibleIds = {};
    eligible.forEach(function (x) {
      var e = x.emp, cat = x.category;
      eligibleIds[e.id] = true;
      var need = slots.filter(function (x) { return cat === 'LEADER' || x.target !== 'LEADER'; }).map(function (x) { return x.slot; });
      var p = parts[e.id];
      if (!p) {
        p = { id: uid('SLP'), program_id: programId, employee_id: e.id, category: cat, position_id: e.position_id, outlet_id: e.outlet_id,
          area_id: e.area_id, required_count: need.length, status: 'ACTIVE', added_at: nowIso() };
        newParts.push(p);
      } else if (p.status !== 'ACTIVE' || p.category !== cat) {
        partPatch.push({ id: p.id, status: 'ACTIVE', category: cat, position_id: e.position_id, required_count: need.length });
      }
      var have = indexBy(asgs[p.id] || [], 'slot');
      need.forEach(function (s) {
        var m = bySlot[s];
        if (!m) return;
        if (!have[s]) {
          newAsg.push({ id: uid('ASG'), program_id: programId, participant_id: p.id, employee_id: e.id, slot: s, material_id: m.material_id,
            material_version_id: m.material_version_id, assessment_id: m.assessment_id, deadline: deadline, status: 'ACTIVE' });
        } else if (have[s].status !== 'ACTIVE') asgPatch.push({ id: have[s].id, status: 'ACTIVE' });
      });
      // Leader -> Crew: materi khusus Leader tidak lagi wajib
      if (cat === 'CREW') slots.forEach(function (x) {
        if (x.target === 'LEADER' && have[x.slot] && have[x.slot].status === 'ACTIVE') asgPatch.push({ id: have[x.slot].id, status: 'NOT_REQUIRED' });
      });
    });
    // karyawan nonaktif / tidak lagi eligible -> keluar dari perhitungan (data tetap tersimpan)
    Object.keys(parts).forEach(function (eid) {
      var p = parts[eid];
      if (!eligibleIds[eid] && p.status === 'ACTIVE') partPatch.push({ id: p.id, status: 'REMOVED' });
    });
    DB.insertMany('self_learning_participants', newParts);
    DB.updateMany('self_learning_participants', partPatch);
    DB.insertMany('learning_assignments', newAsg);
    DB.updateMany('learning_assignments', asgPatch);
    var removed = partPatch.filter(function (x) { return x.status === 'REMOVED'; }).map(function (x) { var p = DB.get('self_learning_participants', x.id); return p ? p.employee_id : ''; });
    return { added: newParts.length, updated: partPatch.length, assignments: newAsg.length,
      added_ids: newParts.map(function (x) { return x.employee_id; }), removed_ids: removed };
  }

  function validateProgramForPublish(prog) {
    var errs = [];
    var per = periodOf(prog.id);
    if (!per || !per.start_date || !per.end_date) errs.push('Tanggal mulai & selesai wajib diisi.');
    else if (per.end_date < per.start_date) errs.push('Tanggal selesai harus setelah tanggal mulai.');
    var list = activeSlots(prog.id);
    var slots = indexBy(list, 'slot');
    if (!list.length) errs.push('Tambahkan minimal 1 materi.');
    else if (!list.some(function (x) { return x.target !== 'LEADER'; })) errs.push('Minimal 1 materi harus untuk Crew & Leader.');
    list.map(function (x) { return x.slot; }).forEach(function (s) {
      var m = slots[s];
      if (!m || !m.material_id) { errs.push(SLOT_LABEL[s] + ' belum dipilih.'); return; }
      var mat = DB.get('learning_materials', m.material_id);
      if (!mat || mat.status !== 'PUBLISHED' || !mat.current_version_id) errs.push(SLOT_LABEL[s] + ': materi belum berstatus PUBLISHED / belum ada konten.');
      if (!m.assessment_id) errs.push(SLOT_LABEL[s] + ': post-test belum dipilih.');
      else {
        var a = DB.get('assessments', m.assessment_id);
        if (!a || a.status !== 'ACTIVE') errs.push(SLOT_LABEL[s] + ': post-test belum berstatus ACTIVE.');
        else if (a.material_id !== m.material_id) errs.push(SLOT_LABEL[s] + ': post-test bukan untuk materi ini.');
      }
    });
    return errs;
  }

  // ---------------- Akses peserta ----------------
  function assertAssignmentAccess(ctx, asgId) {
    var asg = DB.get('learning_assignments', asgId);
    assert(asg && ctx.employee && asg.employee_id === ctx.employee.id, 'Penugasan tidak ditemukan.');
    assert(asg.status === 'ACTIVE', 'Materi ini tidak lagi wajib untuk Anda.');
    var part = DB.get('self_learning_participants', asg.participant_id);
    assert(part && part.status === 'ACTIVE', 'Anda tidak terdaftar sebagai peserta aktif program ini.');
    var prog = DB.get('learning_programs', asg.program_id);
    var head = programHeader(prog);
    assert(prog && prog.status !== 'DELETED', 'Program ini sudah dihapus.');
    assert(head.status !== 'DRAFT', 'Program belum dipublikasikan.');
    return { assignment: asg, participant: part, program: prog, header: head };
  }

  function priorDone(ctx, info) {
    if (!Settings.bool('sequential_unlock')) return { ok: true };
    var asg = info.assignment;
    var st = computeState(asg.program_id);
    var row = st.rows.filter(function (r) { return r.employee_id === asg.employee_id; })[0];
    if (!row) return { ok: true };
    var order = Object.keys(row.materials).sort(slotCmp);
    var idx = order.indexOf(asg.slot);
    for (var i = 0; i < idx; i++) {
      var m = row.materials[order[i]];
      if (m && m.status !== 'DONE') return { ok: false, reason: 'Selesaikan ' + SLOT_LABEL[order[i]] + ' terlebih dahulu.' };
    }
    return { ok: true };
  }

  function materialGate(ctx, info) {
    if (info.header.status === 'SCHEDULED') return { ok: false, reason: 'Program dimulai ' + fmtDate(jktToIso(info.header.start_date, '00:00')) + '.' };
    return priorDone(ctx, info);
  }

  function testGate(ctx, info) {
    var h = info.header;
    if (h.status === 'SCHEDULED') return { ok: false, reason: 'Program belum dimulai.' };
    if (h.status === 'CLOSED') return { ok: false, reason: 'Program sudah ditutup.' };
    if (h.past_end && !Settings.bool('allow_late_submission')) return { ok: false, reason: 'Periode program sudah berakhir.' };
    var comp = DB.first('learning_completions', function (c) { return c.assignment_id === info.assignment.id; });
    if (!comp || !comp.read_at) return { ok: false, reason: 'Pelajari materi dan konfirmasi selesai membaca terlebih dahulu.' };
    return priorDone(ctx, info);
  }

  function scoreVisible(a, header) {
    if (!a) return false;
    if (a.result_visibility === 'AFTER_SUBMIT') return true;
    if (a.result_visibility === 'AFTER_CLOSE') return header.status === 'CLOSED';
    return false;
  }

  return {
    computeState: computeState,
    loadData: loadData,
    refreshProgress: refreshProgress,
    programHeader: programHeader,
    activeSlots: activeSlots,
    assertAssignmentAccess: assertAssignmentAccess,
    testGate: testGate,
    scoreVisible: scoreVisible,
    slOf: slOf,
    periodOf: periodOf,

    /** Peserta program yang masih berjalan mengikuti penempatan terbaru (program Closed tetap snapshot). */
    refreshActiveParticipantPlacement: function () {
      var open = {};
      DB.all('self_learning_programs').forEach(function (s) { if (s.publication_status === 'PUBLISHED') open[s.program_id] = true; });
      if (!Object.keys(open).length) return [];
      var patches = [];
      DB.all('self_learning_participants').forEach(function (p) {
        if (!open[p.program_id]) return;
        var e = DB.get('employees', p.employee_id);
        if (!e) return;
        if (e.outlet_id && (e.outlet_id !== p.outlet_id || e.area_id !== p.area_id)) patches.push({ id: p.id, outlet_id: e.outlet_id, area_id: e.area_id });
      });
      DB.updateMany('self_learning_participants', patches);
      var out = [];
      Object.keys(open).forEach(function (pid) {
        var sp = DB.first('self_learning_programs', function (x) { return x.program_id === pid; });
        if (sp && sp.closed_at) return;
        var r = syncAssignments({ user: { id: 'SYSTEM' } }, pid);
        if (!r.added_ids.length && !r.removed_ids.length) return;
        var pg = DB.get('learning_programs', pid) || {}, who = function (id) { var e = DB.get('employees', id) || {}, o = DB.get('outlets', e.outlet_id) || {}; return { nik: id, name: e.name || '', outlet: o.name || '' }; };
        out.push({ program_id: pid, program: pg.name || pid, added: r.added_ids.map(who), removed: r.removed_ids.map(who) });
      });
      return out;
    },

    // ---------------- Program management ----------------
    listPrograms: function (ctx, p) {
      if (!Auth.can(ctx, 'sl.program')) Auth.require(ctx, 'sl.monitor');
      p = p || {};
      var progs = DB.find('learning_programs', function (x) { return x.program_type === 'SELF_LEARNING' && x.status !== 'DELETED'; });
      return progs.map(function (prog) {
        var h = programHeader(prog);
        if (p.year && String(h.year) !== String(p.year)) return null;
        var slots = activeSlots(prog.id);
        h.crew_materials = slots.filter(function (s) { return s.target !== 'LEADER'; }).length;
        h.leader_materials = slots.length;
        var nm = function (s) { var m = DB.get('learning_materials', s.material_id); return m ? m.name : ''; };
        h.crew_material_names = slots.filter(function (s) { return s.target !== 'LEADER'; }).map(nm).filter(String);
        h.leader_material_names = slots.map(nm).filter(String);
        h.month_due = h.month_name;
        h.day_left_label = h.status === 'DRAFT' ? '–' : h.past_end ? 'Overdue' : (h.days_left + ' day left');
        if (h.status !== 'DRAFT') {
          var st = computeState(prog.id);
          var rows = st.rows.filter(function (r) { return Auth.inScope(ctx, r.area_id, r.outlet_id, r.employee_id); });
          h.participants = rows.length;
          h.completed = rows.filter(function (r) { return r.status === 'COMPLETED'; }).length;
          h.progress = pct(h.completed, h.participants);
        } else { h.participants = 0; h.completed = 0; h.progress = 0; }
        h.status_label = h.status === 'CLOSED' || (h.participants && h.completed === h.participants) ? 'Done' : h.status === 'ACTIVE' ? 'In Progress' : h.status === 'SCHEDULED' ? 'Scheduled' : 'Draft';
        return h;
      }).filter(function (x) { return x; }).sort(function (a, b) { return (b.year * 100 + b.month) - (a.year * 100 + a.month); });
    },

    getProgram: function (ctx, id) {
      if (!Auth.can(ctx, 'sl.program')) Auth.require(ctx, 'sl.monitor');
      var prog = DB.get('learning_programs', id);
      assert(prog, 'Program tidak ditemukan.');
      var h = programHeader(prog);
      h.slots = activeSlots(id).map(function (x) { return x.slot; }).map(function (s) {
        var m = DB.first('self_learning_program_materials', function (x) { return x.program_id === id && x.slot === s && x.status === 'ACTIVE'; });
        var mat = m ? DB.get('learning_materials', m.material_id) : null;
        var a = m ? DB.get('assessments', m.assessment_id) : null;
        var v = m ? DB.get('learning_material_versions', m.material_version_id) : null;
        return { slot: s, label: SLOT_LABEL[s], target: m ? (m.target || (isLeaderSlot(s) ? 'LEADER' : 'ALL')) : '', material_id: m ? m.material_id : '', material_name: mat ? mat.name : '',
          material_status: mat ? mat.status : '', content_type: mat ? mat.content_type : '', assessment_status: a ? a.status : '', num_questions: a ? num(a.num_questions) : 0,
          material_version: v ? v.version_no : (mat && mat.current_version_id ? 'terkini' : ''), latest_version_id: mat ? mat.current_version_id : '',
          assessment_id: m ? m.assessment_id : '', assessment_title: a ? a.title : '', revision: m ? num(m.revision) : 0,
          test: a ? { time_limit_min: a.time_limit_min, max_attempts: a.max_attempts, passing_grade: a.passing_grade, answer_key_visibility: a.answer_key_visibility, result_visibility: a.result_visibility } : null };
      });
      h.revisions = DB.find('self_learning_program_materials', function (x) { return x.program_id === id && x.status === 'SUPERSEDED'; }).map(function (x) {
        var mat = DB.get('learning_materials', x.material_id);
        return { slot: x.slot, material: mat ? mat.name : '', revision: x.revision, note: x.revision_note, at: x.created_at };
      });
      h.validation = h.status === 'DRAFT' ? validateProgramForPublish(prog) : [];
      h.history = DB.find('audit_logs', function (l) { return l.entity === 'learning_programs' && l.entity_id === id; })
        .slice(-30).reverse().map(function (l) { return { at: l.at, action: l.action, user: l.user_id, detail: l.detail }; });
      return h;
    },

    saveProgram: function (ctx, p) {
      Auth.require(ctx, 'sl.program');
      assert(p.name, 'Program Name wajib diisi.');
      var year = num(p.year), month = num(p.month);
      assert(year >= 2024 && year <= 2100 && month >= 1 && month <= 12, 'Tahun/bulan program tidak valid.');
      var sd = parseLooseDate(p.start_date), ed = parseLooseDate(p.end_date);
      assert(sd && ed && ed >= sd, 'Start Date dan End Date wajib valid (End ≥ Start).');
      var dup = DB.first('learning_program_periods', function (x) {
        if (num(x.year) !== year || num(x.month) !== month || x.program_id === p.id) return false;
        var pr = DB.get('learning_programs', x.program_id);
        return pr && pr.status !== 'DELETED' && pr.program_type === 'SELF_LEARNING';
      });
      assert(!dup, 'Program Self Learning untuk ' + bulanNama(month) + ' ' + year + ' sudah ada.');
      var target = p.target && p.target.mode === 'AREAS' ? { mode: 'AREAS', area_ids: p.target.area_ids || [] } : { mode: 'ALL_OUTLET' };
      if (target.mode === 'AREAS') assert(target.area_ids.length, 'Pilih minimal satu area target.');
      var id = p.id;
      if (id) {
        var sl = slOf(id);
        assert(sl && sl.publication_status === 'DRAFT', 'Hanya program Draft yang dapat diedit. Gunakan Revisi Materi untuk program terpublikasi.');
        DB.update('learning_programs', id, { name: sanitizeText(p.name, 150), description: sanitizeText(p.description, 2000) });
        var per = periodOf(id);
        DB.update('learning_program_periods', per.id, { year: year, month: month, start_date: sd, end_date: ed });
        DB.update('self_learning_programs', sl.id, { target_participant: JSON.stringify(target) });
      } else {
        id = uid('PRG');
        DB.insert('learning_programs', { id: id, program_type: 'SELF_LEARNING', name: sanitizeText(p.name, 150), description: sanitizeText(p.description, 2000),
          status: 'ACTIVE', created_by: ctx.user.id });
        var perId = uid('PER');
        DB.insert('learning_program_periods', { id: perId, program_id: id, year: year, month: month, start_date: sd, end_date: ed });
        DB.insert('self_learning_programs', { id: uid('SLR'), program_id: id, period_id: perId, target_participant: JSON.stringify(target),
          publication_status: 'DRAFT', revision: 0 });
      }
      // slot materi (Draft: boleh diganti bebas, jumlah bebas)
      if (p.slots) {
        var keep = {};
        p.slots.forEach(function (s) { keep[s.slot] = true; });
        DB.find('self_learning_program_materials', function (x) { return x.program_id === id && x.status === 'ACTIVE' && !keep[x.slot]; })
          .forEach(function (x) { DB.update('self_learning_program_materials', x.id, { status: 'REMOVED' }); });
      }
      (p.slots || []).forEach(function (s) {
        if (!/^(M\d{1,2}|L\d{0,2}|\d{1,2})$/.test(String(s.slot))) return;
        var cur = DB.first('self_learning_program_materials', function (x) { return x.program_id === id && x.slot === s.slot && x.status === 'ACTIVE'; });
        var data = { material_id: s.material_id || '', assessment_id: s.assessment_id || '', target: (s.target === 'LEADER' || isLeaderSlot(s.slot)) ? 'LEADER' : 'ALL' };
        if (cur) DB.update('self_learning_program_materials', cur.id, data);
        else if (data.material_id || data.assessment_id) {
          data.id = uid('SPM'); data.program_id = id; data.slot = s.slot; data.material_version_id = ''; data.revision = 0;
          data.status = 'ACTIVE'; data.created_by = ctx.user.id; data.revision_note = '';
          DB.insert('self_learning_program_materials', data);
        }
      });
      Audit.log(ctx, p.id ? 'PROGRAM_UPDATE' : 'PROGRAM_CREATE', 'learning_programs', id, { name: p.name, year: year, month: month, start: sd, end: ed });
      return { id: id };
    },

    /**
     * Wizard program (satu langkah): materi + file + soal post-test + program dibuat sekaligus.
     * items: [{ material_id?, title, target: 'ALL'|'LEADER', content?: {storage_path,name,mime,size},
     *          assessment_id?, test_text?, test: {time_limit_min, max_attempts, passing_grade, result_visibility, answer_key_visibility} }]
     * Jumlah materi bebas; rumus nilai tetap: rata-rata nilai materi yang wajib bagi peserta.
     */
    quickSave: function (ctx, p) {
      Auth.require(ctx, 'sl.program'); Auth.require(ctx, 'sl.content'); Auth.require(ctx, 'sl.test');
      var items = p.items || [];
      assert(items.length >= 1, 'Tambahkan minimal 1 materi.');
      assert(items.length <= 30, 'Maksimal 30 materi per program.');
      assert(items.some(function (it) { return it.target !== 'LEADER'; }), 'Minimal 1 materi harus untuk Crew & Leader.');
      var ci = 0, li = 0, slots = [];
      items.forEach(function (it, i) {
        var title = sanitizeText(it.title, 150);
        assert(title, 'Judul materi ke-' + (i + 1) + ' wajib diisi.');
        var target = it.target === 'LEADER' ? 'LEADER' : 'ALL';
        var slot = target === 'LEADER' ? 'L' + (++li) : 'M' + (++ci);
        var c = it.content && it.content.storage_path ? it.content : null;
        var ctype = function (mime, name) {
          mime = String(mime || ''); name = String(name || '').toLowerCase();
          if (/^video\//.test(mime) || /\.(mp4|webm|mov)$/.test(name)) return 'VIDEO';
          if (/^image\//.test(mime) || /\.(png|jpe?g|webp)$/.test(name)) return 'IMAGE';
          return 'PDF';
        };
        var matId = it.material_id || '';
        if (matId) {
          var m = DB.get('learning_materials', matId);
          assert(m, 'Materi "' + title + '" tidak ditemukan.');
          if (c || m.name !== title || m.status !== 'PUBLISHED') {
            Library.save(ctx, { id: matId, name: title, category: m.category || 'PIQ Self Learning', objective: m.objective, description: m.description,
              content_type: c ? ctype(c.mime, c.name) : m.content_type, status: 'PUBLISHED', content: c });
          }
        } else {
          assert(c, 'Unggah file untuk materi "' + title + '".');
          matId = Library.save(ctx, { name: title, category: 'PIQ Self Learning', objective: sanitizeText(it.objective, 1000), content_type: ctype(c.mime, c.name), status: 'PUBLISHED', content: c }).id;
        }
        var t = it.test || {};
        var cfg = {
          time_limit_min: t.time_limit_min === '' || t.time_limit_min === undefined ? 15 : num(t.time_limit_min),
          max_attempts: Math.max(1, num(t.max_attempts, 2)),
          passing_grade: t.passing_grade === '' || t.passing_grade === undefined ? 80 : num(t.passing_grade),
          result_visibility: t.result_visibility || 'AFTER_SUBMIT',
          answer_key_visibility: t.answer_key_visibility || 'HIDDEN', retake_policy: 'HIGHEST'
        };
        var asId = it.assessment_id || '';
        if (it.test_text) {
          var r = Assess.createFromText(ctx, { text: it.test_text, apply: true, title: 'Post-Test ' + title, material_id: matId, fileName: it.test_file || 'Soal',
            time_limit_min: cfg.time_limit_min, max_attempts: cfg.max_attempts, passing_grade: cfg.passing_grade,
            result_visibility: cfg.result_visibility, answer_key_visibility: cfg.answer_key_visibility, retake_policy: cfg.retake_policy });
          asId = r.id;
        } else if (asId) {
          var a = DB.get('assessments', asId);
          assert(a && a.material_id === matId, 'Post-test materi "' + title + '" tidak sesuai.');
          if (!Assess.hasAttempts(asId)) Assess.save(ctx, { id: asId, title: a.title, material_id: matId, num_questions: a.num_questions, randomize_q: a.randomize_q, randomize_a: a.randomize_a,
            anti_cheat: a.anti_cheat, max_violations: a.max_violations, time_limit_min: cfg.time_limit_min, max_attempts: cfg.max_attempts, passing_grade: cfg.passing_grade,
            result_visibility: cfg.result_visibility, answer_key_visibility: cfg.answer_key_visibility, retake_policy: cfg.retake_policy });
        }
        assert(asId, 'Soal post-test untuk "' + title + '" belum diunggah.');
        if (DB.get('assessments', asId).status !== 'ACTIVE') Assess.setStatus(ctx, { id: asId, status: 'ACTIVE' });
        slots.push({ slot: slot, target: target, material_id: matId, assessment_id: asId });
      });
      var year = num(p.year), month = num(p.month);
      var last = new Date(year, month, 0).getDate();
      var pad = function (n) { return ('0' + n).slice(-2); };
      var saved = SelfLearning.saveProgram(ctx, {
        id: p.id || '', name: p.name || ('PIQ Self Learning ' + bulanNama(month) + ' ' + year), year: year, month: month,
        start_date: p.start_date || (year + '-' + pad(month) + '-01'), end_date: p.end_date || (year + '-' + pad(month) + '-' + pad(last)),
        description: p.description || '', target: p.target || { mode: 'ALL_OUTLET' }, slots: slots
      });
      var out = { id: saved.id, materials: slots.length, crew_materials: ci, leader_materials: li };
      if (p.publish) out.publish = SelfLearning.publish(ctx, saved.id);
      return out;
    },

    publish: function (ctx, id) {
      Auth.require(ctx, 'sl.program');
      var prog = DB.get('learning_programs', id);
      var sl = slOf(id);
      assert(sl && sl.publication_status === 'DRAFT', 'Program bukan Draft.');
      var errs = validateProgramForPublish(prog);
      if (errs.length) throw new Error('Program belum dapat dipublikasikan:\n• ' + errs.join('\n• '));
      // kunci versi materi yang berlaku
      activeSlots(id).forEach(function (m) {
        var mat = DB.get('learning_materials', m.material_id);
        DB.update('self_learning_program_materials', m.id, { material_version_id: mat.current_version_id });
      });
      DB.update('self_learning_programs', sl.id, { publication_status: 'PUBLISHED', published_at: nowIso(), published_by: ctx.user.id });
      var r = syncAssignments(ctx, id);
      Audit.log(ctx, 'PROGRAM_PUBLISH', 'learning_programs', id, r);
      return r;
    },

    syncParticipants: function (ctx, id) {
      Auth.require(ctx, 'sl.program');
      var sl = slOf(id);
      assert(sl && sl.publication_status === 'PUBLISHED', 'Hanya program terpublikasi & belum ditutup.');
      var r = syncAssignments(ctx, id);
      Audit.log(ctx, 'PROGRAM_SYNC_PARTICIPANTS', 'learning_programs', id, r);
      return r;
    },

    close: function (ctx, id) {
      Auth.require(ctx, 'sl.program');
      var sl = slOf(id);
      assert(sl && sl.publication_status === 'PUBLISHED', 'Program tidak dalam status aktif.');
      DB.update('self_learning_programs', sl.id, { publication_status: 'CLOSED', closed_at: nowIso(), closed_by: ctx.user.id });
      // simpan snapshot progres akhir
      var st = computeState(id);
      var ins = [], upd = [], t = nowIso();
      st.rows.forEach(function (r) {
        var data = { id: r.participant_id, program_id: id, employee_id: r.employee_id, done_count: r.done, required_count: r.required, progress_pct: r.pct, status: r.status, updated_at: t };
        if (DB.get('self_learning_progress', r.participant_id)) upd.push(data); else ins.push(data);
      });
      DB.updateMany('self_learning_progress', upd);
      DB.insertMany('self_learning_progress', ins);
      Audit.log(ctx, 'PROGRAM_CLOSE', 'learning_programs', id, { participants: st.rows.length });
      return { ok: true };
    },

    deleteDraft: function (ctx, id) {
      Auth.require(ctx, 'sl.program');
      var sl = slOf(id);
      assert(sl && sl.publication_status === 'DRAFT', 'Hanya Draft yang dapat dihapus.');
      DB.update('learning_programs', id, { status: 'DELETED' });
      Audit.log(ctx, 'PROGRAM_DELETE_DRAFT', 'learning_programs', id, '');
      return { ok: true };
    },

    /**
     * Hapus program (status apa pun). Program hilang dari daftar, dashboard, laporan, dan halaman peserta.
     * Data nilai tidak dihapus permanen dari database (jejak audit tetap ada), tetapi tidak dihitung lagi.
     * Wajib mengetik ulang nama program sebagai konfirmasi.
     */
    /**
     * Pencapaian peserta: badge + sertifikat untuk program dengan Grade A (setelah program berakhir/ditutup).
     */
    myAchievements: function (ctx, empId) {
      var eid = empId || (ctx.employee && ctx.employee.id);
      assert(eid, 'Akun ini tidak terhubung ke data karyawan.');
      if (empId && !(ctx.employee && ctx.employee.id === empId)) {
        var e0 = DB.get('employees', empId) || {};
        assert(Auth.inScope(ctx, e0.area_id, e0.outlet_id, empId) && (Auth.can(ctx, 'sl.monitor') || Auth.can(ctx, 'history.view')), 'Akses ditolak.');
      }
      var emp = DB.get('employees', eid) || {};
      var cfg = Reports._scoringRules();
      var parts = DB.find('self_learning_participants', function (x) { return x.employee_id === eid; });
      var progs = [];
      parts.forEach(function (pt) {
        var prog = DB.get('learning_programs', pt.program_id);
        if (!prog || prog.status === 'DELETED' || prog.status === 'DRAFT') return;
        var h = programHeader(prog);
        prog = { id: prog.id, name: h.name || prog.name, year: num(h.year), month: num(h.month), start_date: String(h.start_date).slice(0, 10), end_date: String(h.end_date).slice(0, 10) };
        var st = computeState(prog.id);
        var r = st.rows.filter(function (x) { return x.employee_id === eid; })[0];
        if (!r) return;
        var score = r.score;
        var grade = score === null ? '' : Reports._gradeOf(score, cfg.grades);
        var ended = h.status === 'CLOSED' || ms(jktEndOfDayIso(prog.end_date)) < ms(nowIso());
        var lastDone = 0, perfect = false;
        Object.keys(r.materials).forEach(function (s) { var m = r.materials[s]; if (m.done_at) lastDone = Math.max(lastDone, ms(m.done_at)); if (num(m.score_pct) >= 100) perfect = true; });
        var onTime = r.status === 'COMPLETED' && (!lastDone || lastDone <= ms(jktEndOfDayIso(prog.end_date)));
        progs.push({ program_id: prog.id, name: prog.name, year: num(prog.year), month: num(prog.month), start_date: prog.start_date, end_date: prog.end_date, status: h.status, ended: ended,
          category: r.category, done: r.done, required: r.required, completed: r.status === 'COMPLETED', score: score, grade: grade, on_time: onTime, perfect: perfect,
          certificate: ended && grade === 'A' ? { no: certNo(eid, prog), issued: prog.end_date } : null });
      });
      progs.sort(function (a, b) { return (a.year * 100 + a.month) - (b.year * 100 + b.month); });
      // badge
      var B = [];
      var add = function (code, title, desc, icon, color, count) { B.push({ code: code, title: title, desc: desc, icon: icon, color: color, count: count || 1 }); };
      var done = progs.filter(function (x) { return x.completed; });
      var aList = progs.filter(function (x) { return x.ended && x.grade === 'A'; });
      if (done.length) add('FIRST', 'Langkah Pertama', 'Menyelesaikan program Self Learning pertama', 'flag', 'green');
      if (aList.length) add('GRADE_A', 'Bintang A', 'Meraih Grade A pada program bulanan', 'star', 'red', aList.length);
      var perf = progs.filter(function (x) { return x.perfect; }).length;
      if (perf) add('PERFECT', 'Nilai Sempurna', 'Mendapat nilai 100 pada post-test', 'award', 'yellow', perf);
      var ot = progs.filter(function (x) { return x.on_time; }).length;
      if (ot) add('ON_TIME', 'Tepat Waktu', 'Menyelesaikan semua materi sebelum batas waktu', 'clock', 'dark', ot);
      var best = 0, run = 0, prev = null;
      progs.forEach(function (x) {
        var idx = x.year * 12 + x.month;
        if (x.ended && x.grade === 'A') { run = (prev !== null && idx === prev + 1) ? run + 1 : 1; prev = idx; } else { run = 0; prev = null; }
        best = Math.max(best, run);
      });
      if (best >= 3) add('STREAK3', 'Konsisten Juara', 'Grade A tiga bulan berturut-turut', 'fire', 'red', Math.floor(best / 3));
      var ps = DB.get('positions', emp.position_id) || {}, ou = DB.get('outlets', emp.outlet_id) || {};
      return { employee: { id: eid, name: emp.name, position: ps.name || '', outlet: ou.name || '' }, badges: B, programs: progs.reverse(),
        certificates: progs.filter(function (x) { return x.certificate; }).map(function (x) { return { program_id: x.program_id, program: x.name, score: x.score, grade: x.grade, no: x.certificate.no, issued: x.certificate.issued, end_date: x.end_date }; }) };
    },

    /** Cek keaslian nomor sertifikat (admin). */
    verifyCertificate: function (ctx, p) {
      Auth.require(ctx, 'sl.monitor');
      var no = String(p.no || '').trim().toUpperCase();
      var m = no.match(/^TDES\/(\d{4})(\d{2})\/([A-Z0-9]+)\/([A-Z0-9]{6})$/);
      assert(m, 'Format nomor sertifikat tidak dikenal. Contoh: TDES/202701/25054/AB12CD');
      var emp = DB.get('employees', m[3]);
      var prog = DB.find('learning_programs', function (x) { return x.status !== 'DELETED'; }).map(function (x) { var h = programHeader(x); return { id: x.id, name: h.name || x.name, year: num(h.year), month: num(h.month) }; })
        .filter(function (x) { return x.year === num(m[1]) && x.month === num(m[2]) && emp && certNo(emp.id, x) === no; })[0];
      assert(emp && prog, 'Nomor sertifikat TIDAK VALID.');
      var a = SelfLearning.myAchievements({ employee: { id: emp.id }, perms: { 'sl.monitor': true }, scope: { all: true } }, emp.id);
      var c = a.certificates.filter(function (x) { return x.no === no; })[0];
      assert(c, 'Nomor sertifikat TIDAK VALID (nilai tidak memenuhi Grade A).');
      return { valid: true, name: emp.name, employee_id: emp.id, program: prog.name, score: c.score, grade: c.grade };
    },

    deleteProgram: function (ctx, p) {
      Auth.require(ctx, 'sl.program');
      var prog = DB.get('learning_programs', p.id);
      assert(prog && prog.status !== 'DELETED', 'Program tidak ditemukan.');
      var sl = slOf(p.id);
      assert(String(p.confirm || '').trim().toLowerCase() === String(prog.name).trim().toLowerCase(), 'Ketik nama program dengan tepat untuk konfirmasi hapus.');
      var parts = DB.find('self_learning_participants', function (x) { return x.program_id === p.id; }).length;
      var done = DB.find('assessment_attempts', function (a) { return a.program_id === p.id; }).length;
      DB.update('learning_programs', p.id, { status: 'DELETED' });
      if (sl) DB.update('self_learning_programs', sl.id, { publication_status: 'DELETED' });
      Audit.log(ctx, 'PROGRAM_DELETE', 'learning_programs', p.id, { name: prog.name, previous: sl ? sl.publication_status : '', participants: parts, attempts: done, reason: sanitizeText(p.reason || '', 300) });
      return { ok: true, participants: parts };
    },

    /** Revisi terkontrol setelah publikasi: versi materi baru dan/atau post-test versi baru untuk slot yang sama. */
    reviseSlot: function (ctx, p) {
      Auth.require(ctx, 'sl.program');
      var sl = slOf(p.program_id);
      assert(sl && sl.publication_status === 'PUBLISHED', 'Revisi hanya untuk program terpublikasi yang belum ditutup.');
      assert(p.note && String(p.note).trim().length >= 5, 'Alasan revisi wajib diisi.');
      var cur = DB.first('self_learning_program_materials', function (x) { return x.program_id === p.program_id && x.slot === p.slot && x.status === 'ACTIVE'; });
      assert(cur, 'Slot tidak ditemukan.');
      var mat = DB.get('learning_materials', cur.material_id);
      var newVer = mat.current_version_id;
      var newAst = p.assessment_id || cur.assessment_id;
      var a = DB.get('assessments', newAst);
      assert(a && a.status === 'ACTIVE' && a.material_id === cur.material_id, 'Post-test pengganti harus ACTIVE dan untuk materi yang sama.');
      assert(newVer !== cur.material_version_id || newAst !== cur.assessment_id, 'Tidak ada perubahan versi materi maupun post-test.');
      DB.update('self_learning_program_materials', cur.id, { status: 'SUPERSEDED' });
      var nr = num(cur.revision) + 1;
      DB.insert('self_learning_program_materials', { id: uid('SPM'), program_id: p.program_id, slot: p.slot, target: cur.target, material_id: cur.material_id,
        material_version_id: newVer, assessment_id: newAst, revision: nr, status: 'ACTIVE', revision_note: sanitizeText(p.note, 500), created_by: ctx.user.id });
      var patches = DB.find('learning_assignments', function (x) { return x.program_id === p.program_id && x.slot === p.slot; })
        .map(function (x) { return { id: x.id, material_version_id: newVer, assessment_id: newAst }; });
      DB.updateMany('learning_assignments', patches);
      DB.update('self_learning_programs', sl.id, { revision: num(sl.revision) + 1 });
      Audit.log(ctx, 'PROGRAM_SLOT_REVISION', 'learning_programs', p.program_id, { slot: p.slot, revision: nr, note: p.note });
      return { ok: true, note: 'Hasil tes yang sudah tercatat tetap dipertahankan (terhubung ke materi & program yang sama).' };
    },

    // ---------------- Peserta: My Learning ----------------
    myLearning: function (ctx) {
      Auth.require(ctx, 'learn.participate');
      assert(ctx.employee, 'Akun Anda belum terhubung ke data karyawan.');
      var parts = DB.find('self_learning_participants', function (p) { return p.employee_id === ctx.employee.id && p.status === 'ACTIVE'; });
      var out = [];
      parts.forEach(function (part) {
        var prog = DB.get('learning_programs', part.program_id);
        if (!prog || prog.status === 'DELETED') return;
        var h = programHeader(prog);
        if (h.status === 'DRAFT') return;
        var st = computeState(prog.id);
        var row = st.rows.filter(function (r) { return r.employee_id === ctx.employee.id; })[0];
        if (!row) return;
        var seq = Settings.bool('sequential_unlock');
        var blocked = false;
        h.materials = Object.keys(row.materials).sort(slotCmp).map(function (s) {
          var m = row.materials[s];
          var mat = st.data.materials[m.material_id] || {};
          var a = st.data.assessments[m.assessment_id] || {};
          var attempts = (st.data.attByKey[ctx.employee.id + '|' + m.material_id] || []).filter(function (x) { return x.source === 'TDES'; });
          var openAtt = attempts.filter(function (x) { return x.status === 'IN_PROGRESS' && (!x.deadline_at || Date.now() < new Date(x.deadline_at).getTime() + TDES.ATTEMPT_GRACE_SEC * 1000); })[0];
          var expiredOpen = attempts.filter(function (x) { return x.status === 'IN_PROGRESS' && !(x === openAtt); }).length;
          var locked = (seq && blocked) || h.status === 'SCHEDULED';
          var item = {
            slot: s, label: SLOT_LABEL[s], assignment_id: m.assignment_id, material_name: mat.name || '', category: mat.category || '',
            objective: mat.objective || '', content_type: mat.content_type || '', status: m.status, read: !!m.read_at, read_at: m.read_at,
            done: m.status === 'DONE', locked: locked,
            test: {
              title: a.title || '', time_limit_min: num(a.time_limit_min), num_questions: num(a.num_questions), max_attempts: num(a.max_attempts),
              attempts_used: attempts.length, in_progress: !!openAtt,
              can_start: !locked && !!m.read_at && h.status === 'ACTIVE' && (!h.past_end || Settings.bool('allow_late_submission')) &&
                (!!openAtt || attempts.length < num(a.max_attempts)),
              expired_pending: expiredOpen,
              completed: m.attempts > 0 && (st.data.resByKey[ctx.employee.id + '|' + m.material_id] || []).some(function (r) { return r.completion_status === 'COMPLETED' || r.completion_status === 'DISQUALIFIED'; }),
              disqualified: attempts.filter(function (x) { return x.status === 'DISQUALIFIED'; }).length,
              can_review: attempts.some(function (x) { return x.status === 'SUBMITTED' || x.status === 'DISQUALIFIED'; })
            }
          };
          if (scoreVisible(a, h)) { item.score_pct = m.score_pct; item.passing_status = m.passing_status; }
          if (m.status !== 'DONE') blocked = true;
          return item;
        });
        h.done = row.done; h.required = row.required; h.pct = row.pct; h.participant_status = row.status; h.category = row.category;
        h.outlet = row.outlet;
        out.push(h);
      });
      out.sort(function (a, b) { return (b.year * 100 + b.month) - (a.year * 100 + a.month); });
      return { employee: { id: ctx.employee.id, name: ctx.employee.name }, programs: out, read_method: Settings.get('material_read_method', 'CONFIRM'),
        min_seconds: Settings.num('material_min_seconds', 0) };
    },

    openMaterial: function (ctx, asgId) {
      Auth.require(ctx, 'learn.participate');
      var info = assertAssignmentAccess(ctx, asgId);
      var gate = materialGate(ctx, info);
      assert(gate.ok, gate.reason);
      var asg = info.assignment;
      DB.insert('learning_activities', { id: uid('ACT'), assignment_id: asg.id, employee_id: asg.employee_id, program_id: asg.program_id,
        material_id: asg.material_id, action: 'OPEN', seconds: '', at: nowIso() });
      var method = Settings.get('material_read_method', 'CONFIRM');
      var comp = DB.first('learning_completions', function (c) { return c.assignment_id === asg.id; });
      if (method === 'OPEN' && (!comp || !comp.read_at)) {
        if (comp) DB.update('learning_completions', comp.id, { read_at: nowIso(), read_method: 'OPEN' });
        else DB.insert('learning_completions', { id: uid('CMP'), assignment_id: asg.id, employee_id: asg.employee_id, program_id: asg.program_id,
          material_id: asg.material_id, read_at: nowIso(), read_method: 'OPEN', updated_at: nowIso() });
        refreshProgress(asg.program_id, asg.employee_id);
      }
      comp = DB.first('learning_completions', function (c) { return c.assignment_id === asg.id; });
      var mat = DB.get('learning_materials', asg.material_id);
      return {
        assignment_id: asg.id, slot: asg.slot, label: SLOT_LABEL[asg.slot], program: info.header.name,
        material: { name: mat.name, category: mat.category, objective: mat.objective, description: mat.description },
        view: Library.contentView(asg.material_version_id || mat.current_version_id),
        read_method: method, min_seconds: Settings.num('material_min_seconds', 0), read_at: comp ? comp.read_at : ''
      };
    },

    confirmRead: function (ctx, asgId) {
      Auth.require(ctx, 'learn.participate');
      var info = assertAssignmentAccess(ctx, asgId);
      var asg = info.assignment;
      var method = Settings.get('material_read_method', 'CONFIRM');
      var opens = DB.find('learning_activities', function (a) { return a.assignment_id === asg.id && a.action === 'OPEN'; });
      assert(opens.length, 'Buka materi terlebih dahulu.');
      if (method === 'MIN_TIME') {
        var minS = Settings.num('material_min_seconds', 0);
        var last = opens.reduce(function (mx, a) { return Math.max(mx, ms(a.at)); }, 0);
        var first = opens.reduce(function (mn, a) { return Math.min(mn, ms(a.at)); }, Infinity);
        var elapsed = (Date.now() - Math.min(last, first)) / 1000;
        assert(elapsed >= minS, 'Pelajari materi minimal ' + minS + ' detik sebelum konfirmasi.');
      }
      var comp = DB.first('learning_completions', function (c) { return c.assignment_id === asg.id; });
      if (comp && comp.read_at) return { ok: true, read_at: comp.read_at };
      var t = nowIso();
      if (comp) DB.update('learning_completions', comp.id, { read_at: t, read_method: method });
      else DB.insert('learning_completions', { id: uid('CMP'), assignment_id: asg.id, employee_id: asg.employee_id, program_id: asg.program_id,
        material_id: asg.material_id, read_at: t, read_method: method, updated_at: t });
      DB.insert('learning_activities', { id: uid('ACT'), assignment_id: asg.id, employee_id: asg.employee_id, program_id: asg.program_id,
        material_id: asg.material_id, action: 'CONFIRM_READ', seconds: '', at: t });
      refreshProgress(asg.program_id, asg.employee_id);
      return { ok: true, read_at: t };
    }
  };
})();

// ===== 08_Reporting.gs =====
/**
 * 08_Reporting.gs — Shared reporting service:
 * Self Learning dashboard, tracker, laporan mingguan (snapshot), PIQ Final Report,
 * Enterprise Dashboard, Learning Analytics, Learning History, ekspor PDF.
 * Semua angka bersumber dari SelfLearning.computeState() — satu sumber untuk dashboard & laporan.
 */

var Reports = (function () {

  function resolveProgram(f) {
    if (f.program_id) { var p = DB.get('learning_programs', f.program_id); assert(p, 'Program tidak ditemukan.'); return p; }
    var progs = DB.find('learning_programs', function (x) { return x.program_type === 'SELF_LEARNING' && x.status !== 'DELETED'; })
      .map(function (p) { var h = SelfLearning.programHeader(p); h.p = p; return h; })
      .filter(function (h) { return h.status !== 'DRAFT'; });
    if (f.year && f.month) progs = progs.filter(function (h) { return String(h.year) === String(f.year) && String(h.month) === String(f.month); });
    progs.sort(function (a, b) {
      var ra = a.status === 'ACTIVE' ? 0 : 1, rb = b.status === 'ACTIVE' ? 0 : 1;
      return ra - rb || (b.year * 100 + b.month) - (a.year * 100 + a.month);
    });
    return progs.length ? progs[0].p : null;
  }

  function applyFilters(ctx, rows, f) {
    return rows.filter(function (r) {
      if (!Auth.inScope(ctx, r.area_id, r.outlet_id, null)) return false;
      if (f.area_id && r.area_id !== f.area_id) return false;
      if (f.outlet_id && r.outlet_id !== f.outlet_id) return false;
      if (f.position && r.category !== f.position) return false;
      if (f.status && r.status !== f.status) return false;
      if (f.q) { var q = String(f.q).toLowerCase(); if ((r.name + ' ' + r.employee_id).toLowerCase().indexOf(q) < 0) return false; }
      return true;
    });
  }

  function threshold() { return Settings.num('outlet_completion_threshold', 100); }

  function outletAgg(rows) {
    var by = groupBy(rows, function (r) { return r.outlet_id; });
    var th = threshold(), rules = scoringRules();
    return Object.keys(by).map(function (oid) {
      var rs = by[oid];
      var c = rs.filter(function (r) { return r.status === 'COMPLETED'; }).length;
      var os = outletScore(rs, rules);
      var p = pct(c, rs.length);
      return {
        outlet_id: oid, outlet: rs[0].outlet, area_id: rs[0].area_id, area: rs[0].area, participants: rs.length,
        crew: rs.filter(function (r) { return r.category === 'CREW'; }).length,
        leader: rs.filter(function (r) { return r.category === 'LEADER'; }).length,
        completed: c, not_completed: rs.length - c, pct: p, done: p >= th,
        overdue: rs.filter(function (r) { return r.status === 'OVERDUE'; }).length,
        outlet_score: os.outlet_score, final_grade: os.final_grade, avg_score: os.outlet_score
      };
    }).sort(function (a, b) { return (a.area + a.outlet).localeCompare(b.area + b.outlet); });
  }

  function areaAgg(rows, outlets) {
    var by = groupBy(rows, function (r) { return r.area_id; });
    var obyA = groupBy(outlets, function (o) { return o.area_id; });
    return Object.keys(by).map(function (aid) {
      var rs = by[aid];
      var c = rs.filter(function (r) { return r.status === 'COMPLETED'; }).length;
      var os = obyA[aid] || [];
      return { area_id: aid, area: rs[0].area, outlets: os.length, outlets_done: os.filter(function (o) { return o.done; }).length,
        participants: rs.length, completed: c, not_completed: rs.length - c, pct: pct(c, rs.length),
        overdue: rs.filter(function (r) { return r.status === 'OVERDUE'; }).length };
    }).sort(function (a, b) { return a.area.localeCompare(b.area); });
  }

  function summary(rows, outlets) {
    var c = rows.filter(function (r) { return r.status === 'COMPLETED'; }).length;
    return {
      total_areas: Object.keys(groupBy(rows, function (r) { return r.area_id; })).length,
      total_outlets: outlets.length,
      assigned: rows.length,
      crew: rows.filter(function (r) { return r.category === 'CREW'; }).length,
      leader: rows.filter(function (r) { return r.category === 'LEADER'; }).length,
      completed: c,
      in_progress: rows.filter(function (r) { return r.status === 'IN_PROGRESS'; }).length,
      not_started: rows.filter(function (r) { return r.status === 'NOT_STARTED'; }).length,
      overdue: rows.filter(function (r) { return r.status === 'OVERDUE'; }).length,
      not_completed: rows.length - c,
      employee_completion_rate: pct(c, rows.length),
      outlets_done: outlets.filter(function (o) { return o.done; }).length,
      outlet_completion_rate: pct(outlets.filter(function (o) { return o.done; }).length, outlets.length)
    };
  }

  function fridays(startDate, endDate, timeStr) {
    var out = [];
    var d = new Date(jktToIso(startDate, '12:00'));
    var end = Math.min(new Date(jktEndOfDayIso(endDate)).getTime(), Date.now());
    while (d.getTime() <= end + 86400000) {
      var ds = Utilities.formatDate(d, TDES.TZ, 'yyyy-MM-dd');
      var dow = Utilities.formatDate(d, TDES.TZ, 'u'); // 1=Senin ... 5=Jumat
      if (dow === '5') {
        var iso = jktToIso(ds, timeStr || '15:00');
        if (new Date(iso).getTime() <= end) out.push({ date: ds, iso: iso });
      }
      d = new Date(d.getTime() + 86400000);
    }
    return out;
  }

  function slimRow(r, slots) {
    var o = { employee_id: r.employee_id, name: r.name, category: r.category, position: r.position, outlet: r.outlet, outlet_id: r.outlet_id, am: r.am,
      area: r.area, area_id: r.area_id, done: r.done, required: r.required, pct: r.pct, status: r.status, deadline: r.deadline,
      avg_score: r.avg_score, last_activity: r.last_activity, m: {} };
    var keys = slots && slots.length ? slots.map(function (x) { return x.slot; }) : Object.keys(r.materials).sort(slotCmp);
    keys.forEach(function (s) {
      var m = r.materials[s];
      o.m[s] = m ? { st: m.status, sc: m.score_pct, at: m.attempts, done_at: m.done_at, late: m.late, ps: m.passing_status } : null;
    });
    o.remaining = r.remaining.map(function (s) { return SLOT_LABEL[s]; });
    return o;
  }

  function waText(prog, cutoffIso, areaName, sum, outlets) {
    var h = SelfLearning.programHeader(prog);
    var lines = [];
    lines.push('*UPDATE PIQ SELF LEARNING*');
    lines.push('');
    lines.push('Periode: ' + h.month_name + ' ' + h.year);
    var hari = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'][num(fmtDate(cutoffIso, 'u')) - 1];
    var tgl = fmtDate(cutoffIso, 'd') + ' ' + bulanNama(fmtDate(cutoffIso, 'M')) + ' ' + fmtDate(cutoffIso, 'yyyy');
    lines.push('Update ' + hari + ': ' + tgl + ' (cut-off ' + fmtDate(cutoffIso, 'HH:mm') + ' WIB)');
    lines.push('Area: ' + areaName);
    lines.push('');
    lines.push('Total Outlet: ' + sum.total_outlets);
    lines.push('Total Peserta: ' + sum.assigned);
    lines.push('Completed: ' + sum.completed);
    lines.push('Belum Completed: ' + sum.not_completed);
    lines.push('Persentase Completion: ' + sum.employee_completion_rate + '%');
    lines.push('');
    var inc = outlets.filter(function (o) { return o.not_completed > 0; });
    if (inc.length) {
      lines.push('*Outlet yang masih memiliki peserta belum selesai:*');
      inc.sort(function (a, b) { return b.not_completed - a.not_completed; }).forEach(function (o, i) {
        lines.push((i + 1) + '. ' + o.outlet + ' — ' + o.not_completed + ' dari ' + o.participants + ' peserta');
      });
    } else {
      lines.push('Seluruh outlet sudah menyelesaikan pembelajaran. Terima kasih atas dukungannya.');
    }
    lines.push('');
    lines.push(Settings.get('wa_closing_text', 'Terima kasih.'));
    return lines.join('\n');
  }

  // ---------------- PIQ scoring ----------------
  function validateScoringConfig(c) {
    var e = [];
    if (!c) return ['Konfigurasi kosong.'];
    var ind = c.individual || {};
    if (['AVERAGE', 'WEIGHTED'].indexOf(ind.method) < 0) e.push('Individual Scoring Formula belum dipilih.');
    if (['ZERO', 'EXCLUDE'].indexOf(ind.missing_score) < 0) e.push('Perlakuan nilai materi yang tidak dikerjakan belum dipilih.');
    if (ind.method === 'WEIGHTED') {
      var neg = Object.keys(ind.slot_weights || {}).some(function (k) { return num((ind.slot_weights || {})[k]) < 0; });
      if (neg) e.push('Bobot per materi tidak boleh negatif.');
    }
    if (['MEAN', 'MEDIAN'].indexOf(c.crew_aggregation) < 0) e.push('Crew Score Aggregation belum dipilih.');
    if (['MEAN', 'MEDIAN'].indexOf(c.leader_aggregation) < 0 && (c.outlet_score || {}).method !== 'ALL_MEAN') e.push('Leader Score Aggregation belum dipilih.');
    var os = c.outlet_score || {};
    if (['ALL_MEAN', 'WEIGHTED'].indexOf(os.method || 'WEIGHTED') < 0) e.push('Metode nilai outlet tidak valid.');
    if ((os.method || 'WEIGHTED') === 'WEIGHTED') {
      if (os.crew_weight === '' || os.crew_weight === undefined || os.leader_weight === '' || os.leader_weight === undefined) e.push('Scoring Weight Crew/Leader untuk nilai outlet wajib diisi.');
      else if (num(os.crew_weight) + num(os.leader_weight) !== 100) e.push('Bobot Crew + Leader harus 100.');
      if (['CREW_ONLY', 'ZERO'].indexOf(os.no_leader) < 0) e.push('Aturan outlet tanpa nilai Leader belum dipilih.');
    }
    var g = c.grades || [];
    if (!g.length) e.push('Grade Classification belum diisi.');
    var seen = {};
    g.forEach(function (x) {
      if (!x.grade) e.push('Label grade kosong.');
      if (seen[x.grade]) e.push('Label grade duplikat: ' + x.grade);
      seen[x.grade] = true;
      if (x.min === '' || x.min === undefined || isNaN(Number(x.min))) e.push('Batas bawah grade ' + x.grade + ' belum diisi.');
    });
    if (g.length && Math.min.apply(null, g.map(function (x) { return num(x.min); })) !== 0) e.push('Grade terendah harus memiliki batas bawah 0 agar semua nilai terklasifikasi.');
    if (c.min_completion_pct === '' || c.min_completion_pct === undefined) e.push('Minimum Completion Requirement wajib diisi (isi 0 jika tidak ada).');
    else if (num(c.min_completion_pct) > 0 && !c.below_completion_grade) e.push('Grade untuk outlet di bawah minimum completion wajib diisi.');
    if (!c.finalization || typeof c.finalization.require_program_closed !== 'boolean') e.push('Finalization Rules belum ditentukan.');
    return e;
  }

  function activeScoring() {
    return DB.first('piq_scoring_configurations', function (c) { return c.status === 'ACTIVE'; });
  }
  /** Aturan penilaian yang SAMA untuk semua laporan: konfigurasi aktif, atau aturan standar PIQ Kabobs bila belum ada. */
  var DEFAULT_RULES = { individual: { method: 'AVERAGE', missing_score: 'ZERO' }, crew_aggregation: 'MEAN', leader_aggregation: 'MEAN',
    outlet_score: { method: 'ALL_MEAN', crew_weight: '', leader_weight: '', no_leader: 'CREW_ONLY' },
    grades: [{ grade: 'A', min: 90 }, { grade: 'B', min: 80 }, { grade: 'C', min: 0 }], min_completion_pct: 0, below_completion_grade: '',
    finalization: { require_program_closed: false } };
  function scoringRules() {
    var row = activeScoring(), c = row ? jparse(row.config, {}) : null;
    if (!c || validateScoringConfig(c).length) { var d = JSON.parse(JSON.stringify(DEFAULT_RULES)); d._default = true; return d; }
    c._version = row.version; return c;
  }
  /** Nilai outlet & grade dari nilai individu (r.score) — dipakai Dashboard, Laporan Mingguan, PIQ Final, WA, Workbook. */
  function outletScore(rs, cfg) {
    var sc = function (r) { return r.individual_score !== undefined ? r.individual_score : r.score; };
    var crew = rs.filter(function (r) { return r.category === 'CREW' && sc(r) !== null; }).map(sc);
    var lead = rs.filter(function (r) { return r.category === 'LEADER' && sc(r) !== null; }).map(sc);
    var crewAvg = agg(crew, cfg.crew_aggregation), leadAvg = agg(lead, cfg.leader_aggregation || 'MEAN');
    var cw = num(cfg.outlet_score.crew_weight), lw = num(cfg.outlet_score.leader_weight);
    var allS = rs.filter(function (r) { return sc(r) !== null; }).map(sc);
    var total = allS.reduce(function (a, b) { return a + b; }, 0);
    var v;
    if (cfg.outlet_score.method === 'ALL_MEAN') v = allS.length ? total / allS.length : null;
    else if (crewAvg === null && leadAvg === null) v = null;
    else if (leadAvg === null) v = cfg.outlet_score.no_leader === 'ZERO' ? (crewAvg || 0) * cw / 100 : crewAvg;
    else if (crewAvg === null) v = leadAvg * lw / 100;
    else v = (crewAvg * cw + leadAvg * lw) / 100;
    var comp = pct(rs.filter(function (r) { return r.status === 'COMPLETED'; }).length, rs.length);
    var grade = v === null ? '' : gradeOf(v, cfg.grades);
    var belowMin = num(cfg.min_completion_pct) > 0 && comp < num(cfg.min_completion_pct);
    if (belowMin) grade = cfg.below_completion_grade;
    return { crew_avg: crewAvg === null ? null : round(crewAvg, 2), leader_avg: leadAvg === null ? null : round(leadAvg, 2), total_score: round(total, 2),
      outlet_score: v === null ? null : round(v, 2), completion_pct: comp, below_min_completion: belowMin, final_grade: grade };
  }

  function agg(values, method) {
    if (!values.length) return null;
    if (method === 'MEDIAN') {
      var s = values.slice().sort(function (a, b) { return a - b; });
      var m = Math.floor(s.length / 2);
      return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
    }
    return values.reduce(function (a, b) { return a + b; }, 0) / values.length;
  }

  function gradeOf(score, grades) {
    var g = grades.slice().sort(function (a, b) { return num(b.min) - num(a.min); });
    for (var i = 0; i < g.length; i++) if (score >= num(g[i].min)) return g[i].grade;
    return '';
  }

  /** Nilai individu = rata-rata (berbobot) nilai materi wajib; materi belum dikerjakan = 0 bila diatur demikian. */
  function individualScore(r, ind) {
    var parts = [];
    Object.keys(r.materials).forEach(function (s) {
      var m = r.materials[s];
      var sc = m.score_pct;
      if (sc === null) { if (ind.missing_score === 'ZERO') sc = 0; else return; }
      var sw = (ind.slot_weights || {})[s];
      var w = ind.method === 'WEIGHTED' && sw !== undefined && sw !== '' ? num(sw) : 1; // materi tanpa bobot khusus = bobot 1
      if (w > 0) parts.push({ s: s, sc: sc, w: w });
    });
    var tw = parts.reduce(function (a, p) { return a + p.w; }, 0);
    return tw > 0 ? round(parts.reduce(function (a, p) { return a + p.sc * p.w; }, 0) / tw, 2) : null;
  }

  function computePiq(ctx, prog, cfg) {
    var st = SelfLearning.computeState(prog.id);
    var rows = st.rows.filter(function (r) { return Auth.inScope(ctx, r.area_id, r.outlet_id, null); });
    var ind = cfg.individual;
    var empRows = rows.map(function (r) {
      var score = individualScore(r, ind);
      var mscores = {};
      st.slots.forEach(function (x) { var s = x.slot; mscores[s] = r.materials[s] ? r.materials[s].score_pct : 'N/A'; });
      return { employee_id: r.employee_id, name: r.name, category: r.category, position: r.position, area_id: r.area_id, area: r.area, am: r.am,
        outlet_id: r.outlet_id, outlet: r.outlet, status: r.status, done: r.done, required: r.required, individual_score: score, material_scores: mscores };
    });
    var byOutlet = groupBy(empRows, function (r) { return r.outlet_id; });
    var outRows = Object.keys(byOutlet).map(function (oid) {
      var rs = byOutlet[oid], o = outletScore(rs, cfg);
      return { area_id: rs[0].area_id, area: rs[0].area, outlet_id: oid, outlet: rs[0].outlet, am: rs[0].am, participants: rs.length, total_score: o.total_score,
        crew_avg: o.crew_avg, leader_avg: o.leader_avg, outlet_score: o.outlet_score, completion_pct: o.completion_pct, below_min_completion: o.below_min_completion, final_grade: o.final_grade };
    }).sort(function (a, b) { return (a.area + a.outlet).localeCompare(b.area + b.outlet); });
    var outlets = outletAgg(rows);
    var sum = summary(rows, outlets);
    var crewS = empRows.filter(function (r) { return r.category === 'CREW' && r.individual_score !== null; }).map(function (r) { return r.individual_score; });
    var leadS = empRows.filter(function (r) { return r.category === 'LEADER' && r.individual_score !== null; }).map(function (r) { return r.individual_score; });
    var dist = {};
    outRows.forEach(function (o) { var g = o.final_grade || '(tanpa nilai)'; dist[g] = (dist[g] || 0) + 1; });
    return {
      header: st.header, slots: st.slots,
      summary: {
        total_outlets: outlets.length, outlets_done: sum.outlets_done, outlets_in_progress: outlets.length - sum.outlets_done,
        outlet_completion_rate: sum.outlet_completion_rate, total_participants: sum.assigned, participant_completion_rate: sum.employee_completion_rate,
        avg_crew_score: crewS.length ? round(agg(crewS, 'MEAN'), 2) : null, avg_leader_score: leadS.length ? round(agg(leadS, 'MEAN'), 2) : null,
        grade_distribution: dist
      },
      outlets: outRows, employees: empRows
    };
  }

  function validateCompleteness(prog, cfg) {
    var issues = [], warnings = [];
    var h = SelfLearning.programHeader(prog);
    if (h.status === 'DRAFT') issues.push('Program belum dipublikasikan.');
    if (cfg && cfg.finalization && cfg.finalization.require_program_closed && h.status !== 'CLOSED') issues.push('Aturan finalisasi mewajibkan program berstatus Closed.');
    var st = SelfLearning.computeState(prog.id);
    var notDone = st.rows.filter(function (r) { return r.status !== 'COMPLETED'; }).length;
    if (notDone) warnings.push(notDone + ' peserta belum menyelesaikan seluruh materi.');
    var noScore = 0;
    st.rows.forEach(function (r) { Object.keys(r.materials).forEach(function (s) { if (r.materials[s].score_pct === null) noScore++; }); });
    if (noScore) warnings.push(noScore + ' materi-peserta belum memiliki nilai Post-Test.');
    var noArea = st.rows.filter(function (r) { return !r.area_id || r.area === '-'; }).length;
    if (noArea) issues.push(noArea + ' peserta tanpa area/outlet yang valid.');
    if (h.status !== 'CLOSED') warnings.push('Program masih berjalan; nilai dapat berubah sampai program ditutup.');
    return { issues: issues, warnings: warnings, participants: st.rows.length };
  }

  function canSeeAll(ctx) { return ctx.scope.all; }

  // ---------------- PDF ----------------
  function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function buildPdf(title, subtitle, sections) {
    var html = '<html><head><meta charset="utf-8"><style>' +
      'body{font-family:Arial,Helvetica,sans-serif;font-size:9px;color:#222;margin:18px}' +
      'h1{font-size:15px;margin:0;color:#D82C27}h2{font-size:11px;margin:14px 0 6px;color:#383838;border-bottom:2px solid #47AF48;padding-bottom:3px}' +
      '.sub{color:#666;margin:3px 0 10px}table{border-collapse:collapse;width:100%;margin-bottom:6px}' +
      'th{background:#383838;color:#fff;text-align:left;padding:4px;font-size:8.5px}td{border-bottom:1px solid #ddd;padding:3px 4px}' +
      '.kv td{border:none;padding:2px 8px 2px 0}.foot{margin-top:14px;color:#888;font-size:8px}' +
      '</style></head><body>' +
      '<h1>' + esc(title) + '</h1><div class="sub">' + esc(subtitle) + '</div>';
    sections.forEach(function (s) {
      html += '<h2>' + esc(s.title) + '</h2>';
      if (s.kv) {
        html += '<table class="kv">' + s.kv.map(function (r) { return '<tr><td><b>' + esc(r[0]) + '</b></td><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>';
      }
      if (s.columns) {
        html += '<table><tr>' + s.columns.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr>' +
          s.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
      }
    });
    html += '<div class="foot">TDES — ' + esc(TDES.COMPANY) + ' · Dicetak ' + esc(fmtDate(new Date(), 'dd MMM yyyy HH:mm')) + ' WIB · Sumber data: database TDES</div></body></html>';
    return { html: html, print: true, name: title.replace(/[^\w\- ]+/g, '').replace(/\s+/g, '_') + '.pdf' };
  }

  var STATUS_ID = { COMPLETED: 'Completed', IN_PROGRESS: 'In Progress', NOT_STARTED: 'Not Started', OVERDUE: 'Overdue', DONE: 'Done' };

  return {
    // ---------- Self Learning Dashboard ----------
    slDashboard: function (ctx, f) {
      Auth.require(ctx, 'sl.monitor');
      f = f || {};
      var prog = resolveProgram(f);
      if (!prog) return { empty: true, programs: SelfLearning.listPrograms(ctx, {}) };
      var data = SelfLearning.loadData(prog.id);
      var st = SelfLearning.computeState(prog.id, { data: data });
      var base = applyFilters(ctx, st.rows, { area_id: f.area_id, outlet_id: f.outlet_id, position: f.position });
      var rows = f.status ? base.filter(function (r) { return r.status === f.status; }) : base;
      var outlets = outletAgg(rows);
      var areas = areaAgg(rows, outlets);
      var sum = summary(rows, outlets);
      // tren mingguan (setiap Jumat cut-off) dihitung ulang dari data transaksi
      var trend = fridays(st.header.start_date, st.header.end_date, Settings.get('reporting_cutoff_time', '15:00')).map(function (fr) {
        var s2 = SelfLearning.computeState(prog.id, { data: data, cutoff: fr.iso });
        var r2 = applyFilters(ctx, s2.rows, { area_id: f.area_id, outlet_id: f.outlet_id, position: f.position });
        return { label: fmtDate(fr.iso, 'dd MMM'), pct: pct(r2.filter(function (r) { return r.status === 'COMPLETED'; }).length, r2.length) };
      });
      trend.push({ label: 'Saat ini', pct: sum.employee_completion_rate });
      var cat = function (c) { var rs = rows.filter(function (r) { return r.category === c; }); var d = rs.filter(function (r) { return r.status === 'COMPLETED'; }).length; return { n: rs.length, completed: d, pct: pct(d, rs.length) }; };
      var ranking = outlets.slice().sort(function (a, b) { return b.pct - a.pct || (b.outlet_score || 0) - (a.outlet_score || 0); });
      var attention = {
        outlets: outlets.filter(function (o) { return o.pct < threshold(); }).sort(function (a, b) { return a.pct - b.pct || b.overdue - a.overdue; }).slice(0, 10),
        employees: rows.filter(function (r) { return r.status === 'OVERDUE' || (r.status === 'NOT_STARTED' && st.header.days_left !== null && st.header.days_left <= 7); })
          .slice(0, 20).map(function (r) { return slimRow(r, st.slots); })
      };
      return {
        program: st.header, slots: st.slots, summary: sum, areas: areas, outlets: outlets, trend: trend,
        crewVsLeader: { crew: cat('CREW'), leader: cat('LEADER') },
        overdueByArea: areas.map(function (a) { return { area: a.area, overdue: a.overdue }; }).filter(function (a) { return a.overdue > 0; }),
        ranking: ranking.slice(0, 15), rankingBottom: ranking.slice(-10).reverse(), attention: attention,
        threshold: threshold(), generated_at: nowIso()
      };
    },

    tracker: function (ctx, f) {
      Auth.require(ctx, 'sl.monitor');
      f = f || {};
      var prog = resolveProgram(f);
      if (!prog) return { empty: true };
      var st = SelfLearning.computeState(prog.id);
      var rows = applyFilters(ctx, st.rows, f);
      return { program: st.header, slots: st.slots, rows: rows.map(function (r) { return slimRow(r, st.slots); }),
        canSeeScores: Auth.can(ctx, 'sl.results') || Auth.can(ctx, 'sl.monitor') };
    },

    employeeDetail: function (ctx, p) {
      var prog = DB.get('learning_programs', p.program_id);
      assert(prog, 'Program tidak ditemukan.');
      var st = SelfLearning.computeState(prog.id);
      var r = st.rows.filter(function (x) { return x.employee_id === p.employee_id; })[0];
      assert(r, 'Karyawan bukan peserta program ini.');
      var self = ctx.employee && ctx.employee.id === p.employee_id;
      if (!self) { Auth.require(ctx, 'sl.monitor'); assert(Auth.inScope(ctx, r.area_id, r.outlet_id, null), 'Di luar scope akses Anda.'); }
      var emp = Org.getEmployee(ctx, p.employee_id);
      var mats = Object.keys(r.materials).sort(slotCmp).map(function (s) {
        var m = r.materials[s];
        var mat = st.data.materials[m.material_id] || {};
        var a = st.data.assessments[m.assessment_id] || {};
        var showScore = !self || SelfLearning.scoreVisible(a, st.header);
        var attempts = (st.data.resByKey[p.employee_id + '|' + m.material_id] || []).slice()
          .sort(function (x, y) { return num(x.attempt_no) - num(y.attempt_no); })
          .map(function (x) { var at = x.attempt_id ? DB.get('assessment_attempts', x.attempt_id) : null;
            return { attempt_id: x.attempt_id || '', attempt_no: x.attempt_no, submitted_at: x.submitted_at, score_pct: showScore ? x.score_pct : '', status: x.completion_status, passing: showScore ? x.passing_status : '', source: x.source,
              violations: at ? num(at.violations) : 0, reset_note: !self && at && at.status === 'VOID' ? at.external_ref : '' }; });
        // sesi yang masih terbuka (mis. tertinggal / layar mati) juga ditampilkan agar bisa direset
        (st.data.attByKey[p.employee_id + '|' + m.material_id] || []).filter(function (x) { return x.status === 'IN_PROGRESS' && x.source === 'TDES'; }).forEach(function (x) {
          attempts.push({ attempt_id: x.id, attempt_no: x.attempt_no, submitted_at: x.started_at, score_pct: '', status: 'IN_PROGRESS', passing: '', source: 'TDES', violations: num(x.violations), reset_note: '' });
        });
        return { slot: s, label: SLOT_LABEL[s], material: mat.name || '', status: m.status, read_at: m.read_at, done_at: m.done_at, late: m.late,
          score_pct: showScore ? m.score_pct : null, passing_status: showScore ? m.passing_status : '', attempts: attempts, retake_policy: a.retake_policy || '' };
      });
      return { program: st.header, employee: { id: emp.id, name: emp.name, position: emp.position, outlet: r.outlet, area: r.area, status: emp.employment_status, join_date: emp.join_date },
        category: r.category, done: r.done, required: r.required, pct: r.pct, status: r.status, deadline: r.deadline, remaining: r.remaining.map(function (s) { return SLOT_LABEL[s]; }),
        materials: mats };
    },

    // ---------- Weekly report ----------
    weeklyGenerate: function (ctx, f) {
      Auth.require(ctx, 'sl.monitor');
      var prog = resolveProgram(f);
      assert(prog, 'Pilih program.');
      var cd = parseLooseDate(f.cutoff_date) || Utilities.formatDate(new Date(), TDES.TZ, 'yyyy-MM-dd');
      var cutoff = jktToIso(cd, f.cutoff_time || Settings.get('reporting_cutoff_time', '15:00'));
      if (new Date(cutoff).getTime() > Date.now()) cutoff = nowIso();
      var st = SelfLearning.computeState(prog.id, { cutoff: cutoff });
      var base = applyFilters(ctx, st.rows, { area_id: f.area_id, outlet_id: f.outlet_id, position: f.position });
      var outletsAll = outletAgg(base);
      var areasAll = areaAgg(base, outletsAll);
      var sum = summary(base, outletsAll);
      var detailRows = f.status ? base.filter(function (r) { return f.status === 'NOT_COMPLETED' ? r.status !== 'COMPLETED' : r.status === f.status; }) : base;
      var incomplete = base.filter(function (r) { return r.status !== 'COMPLETED'; }).map(function (r) {
        return { name: r.name, employee_id: r.employee_id, outlet: r.outlet, area: r.area, position: r.position, category: r.category,
          remaining: r.remaining.map(function (s) { return SLOT_LABEL[s]; }).join(', '), done: r.done, required: r.required, deadline: r.deadline, status: r.status };
      }).sort(function (a, b) { return (a.area + a.outlet + a.name).localeCompare(b.area + b.outlet + b.name); });
      var areaName = f.area_id ? (DB.get('areas', f.area_id) || {}).name : 'Seluruh Area';
      var wa = { all: waText(prog, cutoff, areaName, sum, outletsAll), perArea: {} };
      areasAll.forEach(function (a) {
        var rs = base.filter(function (r) { return r.area_id === a.area_id; });
        var os = outletAgg(rs);
        wa.perArea[a.area_id] = { area: a.area, text: waText(prog, cutoff, a.area, summary(rs, os), os) };
      });
      return {
        program: st.header, slots: st.slots.map(function (x) { return { slot: x.slot, label: x.label, material_name: x.material_name }; }), cutoff_at: cutoff, filters: f, summary: sum,
        areaReport: areasAll, outletReport: outletsAll.map(function (o) { o.status = o.done ? 'Completed' : 'Incomplete'; return o; }),
        incomplete: incomplete, detail: detailRows.map(function (r) { return slimRow(r, st.slots); }), wa: wa, generated_at: nowIso()
      };
    },

    weeklySave: function (ctx, f) {
      Auth.require(ctx, 'sl.weekly');
      var rep = Reports.weeklyGenerate(ctx, f);
      var id = uid('WRS');
      var fileId = Files.saveText('REPORTS', 'weekly_' + id + '.json', JSON.stringify({
        areaReport: rep.areaReport, outletReport: rep.outletReport, incomplete: rep.incomplete, detail: rep.detail, wa: rep.wa, program: rep.program, slots: rep.slots
      }));
      DB.insert('weekly_report_snapshots', {
        id: id, program_id: rep.program.id, cutoff_at: rep.cutoff_at, area_filter: f.area_id || 'ALL',
        filters: JSON.stringify({ area_id: f.area_id || '', outlet_id: f.outlet_id || '', position: f.position || '', status: f.status || '' }),
        generated_by: ctx.user.id, generated_at: nowIso(), summary: JSON.stringify(rep.summary), detail_file_id: fileId, note: sanitizeText(f.note, 300)
      });
      Audit.log(ctx, 'WEEKLY_SNAPSHOT_SAVE', 'weekly_report_snapshots', id, { program: rep.program.name, cutoff: rep.cutoff_at });
      return { id: id };
    },

    weeklyHistory: function (ctx, f) {
      Auth.require(ctx, 'sl.monitor');
      f = f || {};
      var users = indexBy(DB.all('users'), 'id');
      return DB.find('weekly_report_snapshots', function (s) {
        if (f.program_id && s.program_id !== f.program_id) return false;
        if (!canSeeAll(ctx)) { var areaIds = Auth.scopeAreaIds(ctx) || []; if (s.area_filter === 'ALL' || areaIds.indexOf(s.area_filter) < 0) return false; }
        return true;
      }).map(function (s) {
        var prog = DB.get('learning_programs', s.program_id), u = users[s.generated_by];
        var a = s.area_filter !== 'ALL' ? DB.get('areas', s.area_filter) : null;
        var emp = u && u.employee_id ? DB.get('employees', u.employee_id) : null;
        return { id: s.id, program: prog ? prog.name : '', program_id: s.program_id, cutoff_at: s.cutoff_at, area: a ? a.name : 'Seluruh Area',
          generated_by: emp ? emp.name : (u ? u.username : s.generated_by), generated_at: s.generated_at, summary: jparse(s.summary, {}), note: s.note };
      }).sort(function (a, b) { return String(b.generated_at).localeCompare(String(a.generated_at)); });
    },

    weeklyGet: function (ctx, id) {
      Auth.require(ctx, 'sl.monitor');
      var s = DB.get('weekly_report_snapshots', id);
      assert(s, 'Snapshot tidak ditemukan.');
      if (!canSeeAll(ctx)) { var areaIds = Auth.scopeAreaIds(ctx) || []; assert(s.area_filter !== 'ALL' && areaIds.indexOf(s.area_filter) >= 0, 'Di luar scope.'); }
      var detail = jparse(Files.readText(s.detail_file_id), {});
      return { id: s.id, snapshot: true, cutoff_at: s.cutoff_at, generated_at: s.generated_at, summary: jparse(s.summary, {}), filters: jparse(s.filters, {}),
        program: detail.program, slots: detail.slots || [], areaReport: detail.areaReport, outletReport: detail.outletReport, incomplete: detail.incomplete, detail: detail.detail, wa: detail.wa, note: s.note };
    },

    // ---------- PIQ Final Report ----------
    scoringConfigs: function (ctx) {
      Auth.require(ctx, 'sl.final');
      return DB.all('piq_scoring_configurations').map(function (c) { var o = DB.clean(c); o.config = jparse(c.config, {}); o.errors = validateScoringConfig(o.config); return o; })
        .sort(function (a, b) { return num(b.version) - num(a.version); });
    },
    saveScoringConfig: function (ctx, p) {
      Auth.require(ctx, 'sl.final');
      var cfg = p.config || {};
      var errs = validateScoringConfig(cfg);
      var ver = DB.all('piq_scoring_configurations').reduce(function (m, c) { return Math.max(m, num(c.version)); }, 0) + 1;
      var id = uid('PSC');
      DB.insert('piq_scoring_configurations', { id: id, version: ver, name: sanitizeText(p.name || ('Konfigurasi v' + ver), 100), config: JSON.stringify(cfg),
        status: 'DRAFT', created_by: ctx.user.id });
      Audit.log(ctx, 'PIQ_CONFIG_SAVE', 'piq_scoring_configurations', id, { version: ver, valid: !errs.length });
      return { id: id, version: ver, errors: errs };
    },
    activateScoringConfig: function (ctx, id) {
      Auth.require(ctx, 'sl.finalize');
      var c = DB.get('piq_scoring_configurations', id);
      assert(c, 'Konfigurasi tidak ditemukan.');
      var errs = validateScoringConfig(jparse(c.config, {}));
      if (errs.length) throw new Error('Konfigurasi belum valid:\n• ' + errs.join('\n• '));
      DB.updateMany('piq_scoring_configurations', DB.find('piq_scoring_configurations', function (x) { return x.status === 'ACTIVE'; })
        .map(function (x) { return { id: x.id, status: 'ARCHIVED' }; }));
      DB.update('piq_scoring_configurations', id, { status: 'ACTIVE', activated_by: ctx.user.id, activated_at: nowIso() });
      Audit.log(ctx, 'PIQ_CONFIG_ACTIVATE', 'piq_scoring_configurations', id, { version: c.version });
      return { ok: true };
    },

    finalOverview: function (ctx, f) {
      Auth.require(ctx, 'sl.final');
      var prog = resolveProgram(f || {});
      var cfg = activeScoring();
      var out = { programs: SelfLearning.listPrograms(ctx, {}).filter(function (p) { return p.status !== 'DRAFT'; }),
        config: cfg ? { id: cfg.id, version: cfg.version, name: cfg.name, config: jparse(cfg.config, {}) } : null,
        config_required: !cfg };
      if (!prog) return out;
      out.program = SelfLearning.programHeader(prog);
      out.validation = validateCompleteness(prog, cfg ? jparse(cfg.config, {}) : null);
      out.reports = DB.find('piq_final_reports', function (r) { return r.program_id === prog.id; }).map(function (r) {
        var o = DB.clean(r); o.summary = jparse(r.summary, {}); delete o.config_snapshot; return o;
      }).sort(function (a, b) { return String(b.generated_at).localeCompare(String(a.generated_at)); });
      // pratinjau SELALU memakai aturan yang sama dengan Dashboard/Monitoring (konfigurasi aktif atau aturan standar)
      var rules = scoringRules();
      out.preview = computePiq(ctx, prog, rules);
      out.preview.default_rules = !!rules._default;
      return out;
    },

    finalGenerate: function (ctx, p) {
      Auth.require(ctx, 'sl.final');
      assert(ctx.scope.all, 'PIQ Final Report hanya dapat digenerate oleh user dengan scope seluruh perusahaan.');
      var prog = DB.get('learning_programs', p.program_id);
      assert(prog, 'Program tidak ditemukan.');
      var cfgRow = activeScoring();
      assert(cfgRow, 'Scoring Configuration Required — aktifkan konfigurasi penilaian PIQ terlebih dahulu.');
      var cfg = jparse(cfgRow.config, {});
      var errs = validateScoringConfig(cfg);
      assert(!errs.length, 'Konfigurasi penilaian tidak valid.');
      var val = validateCompleteness(prog, cfg);
      if (val.issues.length) throw new Error('Validasi data gagal:\n• ' + val.issues.join('\n• '));
      var res = computePiq(ctx, prog, cfg);
      var id = uid('PFR');
      var prev = p.revision_of ? DB.get('piq_final_reports', p.revision_of) : null;
      if (prev) {
        Auth.require(ctx, 'sl.finalize');
        assert(prev.status === 'FINALIZED', 'Revisi hanya untuk laporan yang sudah difinalisasi.');
        assert(p.revision_note && String(p.revision_note).trim().length >= 5, 'Alasan revisi wajib diisi.');
      }
      DB.insert('piq_final_reports', { id: id, program_id: prog.id, config_id: cfgRow.id, config_version: cfgRow.version, config_snapshot: cfgRow.config,
        status: 'GENERATED', generated_by: ctx.user.id, generated_at: nowIso(), finalized_by: '', finalized_at: '', summary: JSON.stringify(res.summary),
        revision_of: prev ? prev.id : '', revision_note: prev ? sanitizeText(p.revision_note, 500) : '' });
      var det = res.outlets.map(function (o) {
        return { id: uid('PFD'), report_id: id, level: 'OUTLET', area_id: o.area_id, outlet_id: o.outlet_id, employee_id: '', crew_avg: o.crew_avg,
          leader_avg: o.leader_avg, outlet_score: o.outlet_score, completion_pct: o.completion_pct, final_grade: o.final_grade,
          data: JSON.stringify({ area: o.area, outlet: o.outlet, am: o.am, total_score: o.total_score, participants: o.participants, below_min_completion: o.below_min_completion }) };
      }).concat(res.employees.map(function (e) {
        return { id: uid('PFD'), report_id: id, level: 'EMPLOYEE', area_id: e.area_id, outlet_id: e.outlet_id, employee_id: e.employee_id, crew_avg: '',
          leader_avg: '', outlet_score: e.individual_score, completion_pct: pct(e.done, e.required), final_grade: '',
          data: JSON.stringify({ name: e.name, category: e.category, position: e.position, area: e.area, am: e.am, outlet: e.outlet, outlet_id: e.outlet_id, status: e.status, done: e.done, required: e.required, material_scores: e.material_scores }) };
      }));
      DB.insertMany('piq_final_report_details', det);
      Audit.log(ctx, prev ? 'PIQ_REPORT_REVISION' : 'PIQ_REPORT_GENERATE', 'piq_final_reports', id, { program: prog.name, config_version: cfgRow.version, revision_of: prev ? prev.id : '' });
      return { id: id };
    },

    finalGet: function (ctx, id) {
      Auth.require(ctx, 'sl.final');
      var r = DB.get('piq_final_reports', id);
      assert(r, 'Laporan tidak ditemukan.');
      var det = DB.find('piq_final_report_details', function (d) { return d.report_id === id; });
      var prog = DB.get('learning_programs', r.program_id);
      var o = DB.clean(r);
      o.summary = jparse(r.summary, {}); o.config_snapshot = jparse(r.config_snapshot, {});
      o.program = SelfLearning.programHeader(prog);
      o.slots = SelfLearning.activeSlots(prog.id).map(function (x) { var m = DB.get('learning_materials', x.material_id) || {}; return { slot: x.slot, label: SLOT_LABEL[x.slot], material_name: m.name || '' }; });
      o.outlets = det.filter(function (d) { return d.level === 'OUTLET'; }).map(function (d) {
        var x = jparse(d.data, {});
        return { area: x.area, outlet: x.outlet, outlet_id: d.outlet_id, am: x.am || '', total_score: x.total_score, participants: x.participants, crew_avg: numOrNull(d.crew_avg), leader_avg: numOrNull(d.leader_avg),
          outlet_score: numOrNull(d.outlet_score), completion_pct: num(d.completion_pct), final_grade: d.final_grade, below_min_completion: x.below_min_completion };
      }).sort(function (a, b) { return (a.area + a.outlet).localeCompare(b.area + b.outlet); });
      o.employees = det.filter(function (d) { return d.level === 'EMPLOYEE'; }).map(function (d) {
        var x = jparse(d.data, {});
        return { employee_id: d.employee_id, name: x.name, category: x.category, position: x.position, area: x.area, am: x.am || '', outlet: x.outlet, outlet_id: x.outlet_id, status: x.status,
          done: x.done, required: x.required, individual_score: numOrNull(d.outlet_score), material_scores: x.material_scores };
      }).sort(function (a, b) { return (a.area + a.outlet + a.name).localeCompare(b.area + b.outlet + b.name); });
      var areaRows = groupBy(o.outlets, function (x) { return x.area; });
      o.areas = Object.keys(areaRows).sort().map(function (a) {
        var rs = areaRows[a];
        var sc = rs.filter(function (x) { return x.outlet_score !== null; }).map(function (x) { return x.outlet_score; });
        var grades = {}; rs.forEach(function (x) { grades[x.final_grade || '-'] = (grades[x.final_grade || '-'] || 0) + 1; });
        return { area: a, outlets: rs.length, avg_outlet_score: sc.length ? round(agg(sc, 'MEAN'), 2) : null, grades: grades };
      });
      return o;
    },

    finalize: function (ctx, id) {
      Auth.require(ctx, 'sl.finalize');
      var r = DB.get('piq_final_reports', id);
      assert(r && r.status === 'GENERATED', 'Hanya laporan berstatus Generated yang dapat difinalisasi.');
      var cfg = jparse(r.config_snapshot, {});
      if (cfg.finalization && cfg.finalization.require_program_closed) {
        var h = SelfLearning.programHeader(DB.get('learning_programs', r.program_id));
        assert(h.status === 'CLOSED', 'Aturan finalisasi: program harus Closed.');
      }
      // laporan final sebelumnya untuk program yang sama menjadi REVISED
      DB.updateMany('piq_final_reports', DB.find('piq_final_reports', function (x) { return x.program_id === r.program_id && x.status === 'FINALIZED'; })
        .map(function (x) { return { id: x.id, status: 'REVISED' }; }));
      DB.update('piq_final_reports', id, { status: 'FINALIZED', finalized_by: ctx.user.id, finalized_at: nowIso() });
      Audit.log(ctx, 'PIQ_REPORT_FINALIZE', 'piq_final_reports', id, { program_id: r.program_id });
      return { ok: true };
    },

    // ---------- Enterprise ----------
    enterpriseDashboard: function (ctx) {
      var out = { user: { name: ctx.employee ? ctx.employee.name : ctx.user.username }, modules: Admin.moduleCatalog(), now: nowIso() };
      var isMonitor = Auth.can(ctx, 'sl.monitor');
      if (Auth.can(ctx, 'emp.view')) {
        var emps = DB.all('employees').filter(function (e) { return e.employment_status !== 'INACTIVE' && Auth.inScope(ctx, e.area_id, e.outlet_id, e.id); });
        out.employees = { active: emps.length, outlets: Object.keys(groupBy(emps.filter(function (e) { return e.outlet_id; }), function (e) { return e.outlet_id; })).length,
          areas: Object.keys(groupBy(emps.filter(function (e) { return e.area_id; }), function (e) { return e.area_id; })).length };
      }
      if (isMonitor) {
        var progs = SelfLearning.listPrograms(ctx, {});
        out.activePrograms = progs.filter(function (p) { return p.status === 'ACTIVE' || p.status === 'SCHEDULED'; });
        var cur = resolveProgram({}); // program yang sama dengan default Dashboard PIQ
        if (cur) {
          var st = SelfLearning.computeState(cur.id);
          var rows = applyFilters(ctx, st.rows, {});
          var outlets = outletAgg(rows);
          out.current = { program: st.header, summary: summary(rows, outlets) };
        }
      }
      if (Auth.can(ctx, 'learn.participate') && ctx.employee) {
        try { out.myLearning = SelfLearning.myLearning(ctx).programs.filter(function (p) { return p.status !== 'CLOSED'; }); } catch (e) { out.myLearning = []; }
      }
      if (Auth.can(ctx, 'sys.audit') || Auth.can(ctx, 'sl.program')) {
        var users = indexBy(DB.all('users'), 'id');
        out.recent = DB.all('audit_logs').slice(-12).reverse().map(function (l) {
          var u = users[l.user_id]; var e = u && u.employee_id ? DB.get('employees', u.employee_id) : null;
          return { at: l.at, action: l.action, by: e ? e.name : (u ? u.username : l.user_id) };
        });
      }
      return out;
    },

    learningAnalytics: function (ctx) {
      Auth.require(ctx, 'analytics.view');
      var progs = DB.find('learning_programs', function (x) { return x.program_type === 'SELF_LEARNING' && x.status !== 'DELETED'; })
        .map(function (p) { return { p: p, h: SelfLearning.programHeader(p) }; }).filter(function (x) { return x.h.status !== 'DRAFT'; })
        .sort(function (a, b) { return (a.h.year * 100 + a.h.month) - (b.h.year * 100 + b.h.month); });
      var byArea = {};
      var series = progs.map(function (x) {
        var st = SelfLearning.computeState(x.p.id);
        var rows = applyFilters(ctx, st.rows, {});
        var sc = rows.filter(function (r) { return r.score !== null; }).map(function (r) { return r.score; });
        var label = x.h.month_name.slice(0, 3) + ' ' + x.h.year;
        areaAgg(rows, outletAgg(rows)).forEach(function (a) { (byArea[a.area] = byArea[a.area] || {})[label] = a.pct; });
        var cat = function (c) { var rs = rows.filter(function (r) { return r.category === c; }); return pct(rs.filter(function (r) { return r.status === 'COMPLETED'; }).length, rs.length); };
        return { label: label, program: x.h.name, status: x.h.status, participants: rows.length,
          completion: pct(rows.filter(function (r) { return r.status === 'COMPLETED'; }).length, rows.length),
          crew: cat('CREW'), leader: cat('LEADER'), avg_score: sc.length ? round(agg(sc, 'MEAN'), 1) : null };
      });
      return { series: series, byArea: byArea };
    },

    employeeHistory: function (ctx, employeeId) {
      var self = ctx.employee && ctx.employee.id === employeeId;
      var emp = DB.get('employees', employeeId);
      assert(emp, 'Karyawan tidak ditemukan.');
      if (!self) { Auth.require(ctx, 'history.view'); assert(Auth.inScope(ctx, emp.area_id, emp.outlet_id, emp.id), 'Di luar scope akses Anda.'); }
      var parts = DB.find('self_learning_participants', function (p) { return p.employee_id === employeeId; });
      var items = [];
      parts.forEach(function (part) {
        var prog = DB.get('learning_programs', part.program_id);
        if (!prog || prog.status === 'DELETED') return;
        var h = SelfLearning.programHeader(prog);
        if (h.status === 'DRAFT') return;
        var st = SelfLearning.computeState(prog.id);
        var r = st.rows.filter(function (x) { return x.employee_id === employeeId; })[0];
        var asgs = DB.find('learning_assignments', function (a) { return a.participant_id === part.id; });
        var mats = asgs.map(function (x) { return x.slot; }).sort(slotCmp).map(function (s) {
          var a = asgs.filter(function (x) { return x.slot === s; })[0];
          if (!a) return null;
          var m = r ? r.materials[s] : null;
          var mat = DB.get('learning_materials', a.material_id) || {};
          var ast = DB.get('assessments', a.assessment_id);
          var show = !self || SelfLearning.scoreVisible(ast, h);
          return { slot: s, label: SLOT_LABEL[s], material: mat.name, required: a.status === 'ACTIVE', status: m ? m.status : (a.status === 'ACTIVE' ? '-' : 'N/A'),
            done_at: m ? m.done_at : '', score_pct: show && m ? m.score_pct : null, attempts: m ? m.attempts : 0 };
        }).filter(function (x) { return x; });
        var doneDates = mats.filter(function (m) { return m.done_at; }).map(function (m) { return m.done_at; }).sort();
        var o = DB.get('outlets', part.outlet_id), a2 = DB.get('areas', part.area_id);
        items.push({ program_id: prog.id, program: h.name, period: h.month_name + ' ' + h.year, start_date: h.start_date, end_date: h.end_date,
          program_status: h.status, participation: part.status, category: part.category, outlet: o ? o.name : '', area: a2 ? a2.name : '',
          done: r ? r.done : 0, required: r ? r.required : 0, pct: r ? r.pct : 0, status: r ? r.status : (part.status === 'REMOVED' ? 'REMOVED' : ''),
          completion_date: r && r.status === 'COMPLETED' && doneDates.length ? doneDates[doneDates.length - 1] : '', materials: mats,
          avg_score: (!self || mats.every(function (m) { return m.score_pct !== null || m.status !== 'DONE'; })) && r ? r.avg_score : null });
      });
      items.sort(function (a, b) { return String(b.start_date).localeCompare(String(a.start_date)); });
      return { employee_id: employeeId, name: emp.name, items: items };
    },

    // ---------- Export PDF ----------
    exportPdf: function (ctx, p) {
      if (p.kind === 'weekly') {
        var w = p.snapshot_id ? Reports.weeklyGet(ctx, p.snapshot_id) : Reports.weeklyGenerate(ctx, p.filters || {});
        var s = w.summary;
        return buildPdf('Laporan Progres Mingguan PIQ Self Learning', w.program.name + ' · Cut-off ' + fmtDate(w.cutoff_at, 'dd MMM yyyy HH:mm') + ' WIB' + (w.snapshot ? ' · Snapshot ' + w.id : ''), [
          { title: 'Ringkasan', kv: [['Total Peserta', s.assigned], ['Completed', s.completed], ['Belum Completed', s.not_completed], ['Completion', s.employee_completion_rate + '%'],
            ['Total Outlet', s.total_outlets], ['Outlet Completed', s.outlets_done], ['Outlet Belum Selesai', s.total_outlets - s.outlets_done]] },
          { title: 'Laporan per Area', columns: ['Area', 'Total Outlet', 'Total Peserta', 'Completed', 'Not Completed', 'Completion %'],
            rows: w.areaReport.map(function (a) { return [a.area, a.outlets, a.participants, a.completed, a.not_completed, a.pct + '%']; }) },
          { title: 'Laporan per Outlet', columns: ['Area', 'Outlet', 'Crew', 'Leader', 'Completed', 'Not Completed', 'Completion %', 'Status'],
            rows: w.outletReport.map(function (o) { return [o.area, o.outlet, o.crew, o.leader, o.completed, o.not_completed, o.pct + '%', o.done ? 'Completed' : 'Incomplete']; }) },
          { title: 'Peserta Belum Selesai', columns: ['Nama', 'Employee ID', 'Outlet', 'Area', 'Jabatan', 'Materi Belum Selesai', 'Selesai', 'Deadline'],
            rows: w.incomplete.map(function (r) { return [r.name, r.employee_id, r.outlet, r.area, r.position, r.remaining, r.done + '/' + r.required, fmtDate(r.deadline)]; }) }
        ]);
      }
      if (p.kind === 'final') {
        var r = Reports.finalGet(ctx, p.report_id);
        return buildPdf('PIQ Final Report — Self Learning', r.program.name + ' · Status ' + r.status + ' · Konfigurasi v' + r.config_version + ' · ID ' + r.id, [
          { title: 'Ringkasan', kv: [['Total Outlet', r.summary.total_outlets], ['Outlet Done', r.summary.outlets_done], ['Outlet Completion Rate', r.summary.outlet_completion_rate + '%'],
            ['Total Participants', r.summary.total_participants], ['Participant Completion Rate', r.summary.participant_completion_rate + '%'],
            ['Average Crew Score', r.summary.avg_crew_score === null ? '-' : r.summary.avg_crew_score], ['Average Leader Score', r.summary.avg_leader_score === null ? '-' : r.summary.avg_leader_score]] },
          { title: 'Final Score Summary', columns: ['Area', 'Outlet', 'Area Manager', 'Nilai Total Rata-rata Crew', 'Nilai Rata-rata Outlet', 'Completion %', 'Final Score'],
            rows: r.outlets.map(function (o) { return [o.area, o.outlet, o.am || '', o.total_score === null || o.total_score === undefined ? '-' : o.total_score, o.outlet_score === null ? '-' : o.outlet_score, o.completion_pct + '%', o.final_grade]; }) }
        ]);
      }
      if (p.kind === 'tracker') {
        var t = Reports.tracker(ctx, p.filters || {});
        return buildPdf('Individual Learning Tracker', t.program.name, [
          { title: 'Detail Peserta', columns: ['Area', 'Outlet', 'Employee ID', 'Nama', 'Jabatan'].concat(t.slots.map(function (s) { return s.label; })).concat(['Progress', 'Status']),
            rows: t.rows.map(function (r) {
              var c = function (s) { var m = r.m[s]; return m ? STATUS_ID[m.st] : 'N/A'; };
              return [r.area, r.outlet, r.employee_id, r.name, r.position].concat(t.slots.map(function (s) { return c(s.slot); })).concat([r.pct + '%', STATUS_ID[r.status]]);
            }) }
        ]);
      }
      throw new Error('Jenis export tidak dikenal.');
    },

    integrations: function () { return Integrations.status(); },
    _computePiq: computePiq, _activeScoring: activeScoring, _scoringRules: scoringRules, _outletScore: outletScore, _individualScore: individualScore, _gradeOf: gradeOf, _summary: summary, _outletAgg: outletAgg, _areaAgg: areaAgg, _applyFilters: applyFilters,
    _resolveProgram: resolveProgram, _waText: waText, _slimRow: slimRow, _validateScoringConfig: validateScoringConfig
  };
})();

// ===== 09_Admin.gs =====
/**
 * 09_Admin.gs — Enterprise Administration: user & role, settings, audit log, module registry.
 */

var Admin = {
  moduleCatalog: function () {
    return DB.all('module_registry').map(DB.clean).sort(function (a, b) { return num(a.sort) - num(b.sort); });
  },

  listUsers: function (ctx, p) {
    Auth.require(ctx, 'sys.users');
    p = p || {};
    var emps = indexBy(DB.all('employees'), 'id');
    var roles = indexBy(DB.all('roles'), 'id');
    var asg = groupBy(DB.all('user_role_assignments'), function (a) { return a.user_id; });
    var areas = indexBy(DB.all('areas'), 'id'), outs = indexBy(DB.all('outlets'), 'id');
    return DB.all('users').map(function (u) {
      var e = emps[u.employee_id];
      return {
        id: u.id, username: u.username, employee_id: u.employee_id, name: e ? e.name : '(akun non-karyawan)',
        outlet: e && outs[e.outlet_id] ? outs[e.outlet_id].name : '', status: u.status,
        activated: isActivated(u), has_code: !!u.activation_code, last_login: u.last_login,
        roles: (asg[u.id] || []).map(function (a) {
          var r = roles[a.role_id] || {};
          var st = a.scope_type || r.scope_hint;
          var ids = String(a.scope_ids || '').split(',').filter(String);
          var scopeLabel = st === 'AREA' ? ids.map(function (i) { return areas[i] ? areas[i].name : i; }).join(', ')
            : st === 'OUTLET' ? ids.map(function (i) { return outs[i] ? outs[i].name : i; }).join(', ')
            : st === 'OWN_OUTLET' ? 'Outlet sendiri' : st === 'SELF' ? 'Diri sendiri' : 'Seluruh perusahaan';
          return { id: a.id, role_id: a.role_id, role: r.name || a.role_id, scope_type: st, scope_ids: ids, scope: scopeLabel, auto: bool(a.auto) };
        })
      };
    }).filter(function (u) {
      if (p.q) { var q = p.q.toLowerCase(); if ((u.username + ' ' + u.name + ' ' + u.employee_id).toLowerCase().indexOf(q) < 0) return false; }
      if (p.role && !u.roles.some(function (r) { return r.role_id === p.role; })) return false;
      return true;
    }).sort(function (a, b) { return a.name.localeCompare(b.name); });
  },

  roles: function (ctx) {
    Auth.require(ctx, 'sys.users');
    return { roles: DB.all('roles').map(DB.clean), permissions: DB.all('permissions').map(DB.clean) };
  },

  createUser: function (ctx, p) {
    Auth.require(ctx, 'sys.users');
    var username = String(p.username || p.employee_id || '').trim();
    assert(/^[A-Za-z0-9._-]{3,40}$/.test(username), 'Username 3–40 karakter (huruf/angka/._-).');
    assert(!DB.first('users', function (u) { return u.username.toLowerCase() === username.toLowerCase(); }), 'Username sudah dipakai.');
    if (p.employee_id) {
      assert(DB.get('employees', p.employee_id), 'Employee ID tidak ditemukan di Employee Master.');
      assert(!DB.first('users', function (u) { return u.employee_id === p.employee_id; }), 'Karyawan ini sudah memiliki akun.');
    }
    var code = Admin._code();
    var u = DB.insert('users', { id: uid('USR'), employee_id: p.employee_id || '', username: username, password_hash: '', salt: '',
      must_set_password: 'TRUE', activation_code: code, status: 'ACTIVE', last_login: '', failed_count: 0 });
    if (p.role_id) Admin.assignRole(ctx, { user_id: u.id, role_id: p.role_id, scope_type: p.scope_type, scope_ids: p.scope_ids });
    Audit.log(ctx, 'USER_CREATE', 'users', u.id, { username: username, employee_id: p.employee_id || '' });
    return { id: u.id, activation_code: code };
  },

  assignRole: function (ctx, p) {
    Auth.require(ctx, 'sys.users');
    var r = DB.get('roles', p.role_id);
    assert(r, 'Role tidak ditemukan.');
    assert(DB.get('users', p.user_id), 'User tidak ditemukan.');
    if (r.id === 'SUPER_ADMIN') assert(ctx.roles.indexOf('SUPER_ADMIN') >= 0, 'Hanya Super Admin yang dapat memberikan role Super Admin.');
    var st = p.scope_type || r.scope_hint;
    var ids = (p.scope_ids || []).filter(String);
    if (st === 'AREA' || st === 'OUTLET') assert(ids.length, 'Pilih minimal satu ' + (st === 'AREA' ? 'area' : 'outlet') + ' untuk scope.');
    var dup = DB.first('user_role_assignments', function (a) { return a.user_id === p.user_id && a.role_id === r.id; });
    if (dup) DB.update('user_role_assignments', dup.id, { scope_type: st, scope_ids: ids.join(','), auto: 'FALSE' });
    else DB.insert('user_role_assignments', { id: uid('URA'), user_id: p.user_id, role_id: r.id, scope_type: st, scope_ids: ids.join(','), auto: 'FALSE', created_by: ctx.user.id });
    Audit.log(ctx, 'ROLE_ASSIGN', 'users', p.user_id, { role: r.id, scope_type: st, scope_ids: ids });
    return { ok: true };
  },

  removeRole: function (ctx, p) {
    Auth.require(ctx, 'sys.users');
    var a = DB.get('user_role_assignments', p.id);
    assert(a, 'Assignment tidak ditemukan.');
    if (a.role_id === 'SUPER_ADMIN') {
      var supers = DB.find('user_role_assignments', function (x) { return x.role_id === 'SUPER_ADMIN'; });
      assert(supers.length > 1, 'Tidak dapat menghapus Super Admin terakhir.');
    }
    DB.remove('user_role_assignments', a.id);
    Audit.log(ctx, 'ROLE_REMOVE', 'users', a.user_id, { role: a.role_id });
    return { ok: true };
  },

  resetPassword: function (ctx, p) {
    Auth.require(ctx, 'sys.users');
    var u = DB.get('users', p.user_id);
    assert(u, 'User tidak ditemukan.');
    var code = Admin._code();
    if (u.auth_id && typeof REQ !== 'undefined' && REQ) REQ.after.push({ deleteAuthUser: u.auth_id });
    DB.update('users', u.id, { must_set_password: 'TRUE', activation_code: code, password_hash: '', salt: '', failed_count: 0, auth_id: '', activated_at: '' });
    Audit.log(ctx, 'PASSWORD_RESET', 'users', u.id, '');
    return { activation_code: code };
  },

  /** Reset password dari halaman profil karyawan. */
  resetByEmployee: function (ctx, p) {
    Auth.require(ctx, 'sys.users');
    var emp = DB.get('employees', String(p.employee_id || ''));
    assert(emp, 'Karyawan tidak ditemukan.');
    var u = DB.first('users', function (x) { return x.employee_id === emp.id; });
    if (!u) return { no_account: true };
    assert(u.id !== ctx.user.id, 'Gunakan menu Ganti password untuk akun Anda sendiri.');
    return Admin.resetPassword(ctx, { user_id: u.id });
  },

  setUserStatus: function (ctx, p) {
    Auth.require(ctx, 'sys.users');
    assert(['ACTIVE', 'DISABLED'].indexOf(p.status) >= 0, 'Status tidak valid.');
    assert(p.user_id !== ctx.user.id, 'Tidak dapat menonaktifkan akun sendiri.');
    DB.update('users', p.user_id, { status: p.status });
    Audit.log(ctx, 'USER_STATUS', 'users', p.user_id, p.status);
    return { ok: true };
  },

  _code: function () {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
    for (var i = 0; i < 8; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
    return s;
  },

  settings: function (ctx) {
    Auth.require(ctx, 'sys.config');
    return { settings: DB.all('system_settings').map(DB.clean), modules: Admin.moduleCatalog(), integrations: Integrations.status(),
      info: { version: TDES.VERSION, timezone: TDES.TZ, db_url: 'Supabase (Postgres)', source_id: TDES.SOURCE_SPREADSHEET_ID } };
  },

  saveSettings: function (ctx, p) {
    Auth.require(ctx, 'sys.config');
    var allowed = {
      activation_verification: ['PHONE_LAST4', 'NONE'], material_read_method: ['OPEN', 'CONFIRM', 'MIN_TIME'],
      material_done_rule: ['POSTTEST_SUBMITTED', 'POSTTEST_PASSED'], sequential_unlock: ['TRUE', 'FALSE'],
      allow_late_submission: ['TRUE', 'FALSE'], inactive_on_sync: ['TRUE', 'FALSE'], reporting_cutoff_day: ['FRIDAY'], wa_provider: ['TEST', 'WABLAS']
    };
    var changed = {};
    Object.keys(p.values || {}).forEach(function (k) {
      var s = DB.get('system_settings', k);
      if (!s) return;
      var v = String(p.values[k]);
      if (allowed[k]) assert(allowed[k].indexOf(v) >= 0, 'Nilai tidak valid untuk ' + k);
      if (k === 'outlet_completion_threshold') assert(num(v) > 0 && num(v) <= 100, 'Threshold outlet 1–100.');
      if (k === 'material_min_seconds') assert(num(v) >= 0, 'Detik minimal tidak valid.');
      if (k === 'sync_interval_hours') assert(num(v) >= 1 && num(v) <= 24, 'Interval sinkron 1–24 jam.');
      if (k === 'reporting_cutoff_time') assert(/^\d{2}:\d{2}$/.test(v), 'Format jam HH:mm.');
      if (s.value !== v) { changed[k] = { from: s.value, to: v }; DB.update('system_settings', k, { value: sanitizeText(v, 2000), updated_by: ctx.user.id }); }
    });
    if (Object.keys(changed).length) Audit.log(ctx, 'SETTINGS_UPDATE', 'system_settings', '', changed);
    return { ok: true, changed: Object.keys(changed).length };
  },

  setModuleStatus: function (ctx, p) {
    Auth.require(ctx, 'sys.config');
    var m = DB.get('module_registry', p.id);
    assert(m, 'Modul tidak ditemukan.');
    assert(m.phase === 'Phase 1', 'Modul fase berikutnya belum dapat diaktifkan (belum dikembangkan).');
    assert(['ACTIVE', 'DISABLED'].indexOf(p.status) >= 0, 'Status tidak valid.');
    assert(['OVERVIEW_DASH', 'ADM_SETTINGS', 'ADM_USERS'].indexOf(m.code) < 0, 'Modul inti tidak dapat dinonaktifkan.');
    DB.update('module_registry', m.id, { status: p.status });
    Audit.log(ctx, 'MODULE_STATUS', 'module_registry', m.id, p.status);
    return { ok: true };
  },

  audit: function (ctx, p) {
    Auth.require(ctx, 'sys.audit');
    p = p || {};
    var users = indexBy(DB.all('users'), 'id');
    var rows = DB.all('audit_logs').filter(function (l) {
      if (p.action && l.action.indexOf(p.action) < 0) return false;
      if (p.from && l.at < jktToIso(p.from, '00:00')) return false;
      if (p.to && l.at > jktEndOfDayIso(p.to)) return false;
      if (p.q && (l.detail + ' ' + l.entity_id + ' ' + l.user_id).toLowerCase().indexOf(p.q.toLowerCase()) < 0) return false;
      return true;
    });
    return rows.slice(-1000).reverse().map(function (l) {
      var u = users[l.user_id]; var e = u && u.employee_id ? DB.get('employees', u.employee_id) : null;
      var c = DB.clean(l); c.user = e ? e.name + ' (' + u.username + ')' : (u ? u.username : l.user_id); return c;
    });
  }
};


/* =====================================================================
 * PILIH BANYAK (bulk) — dipakai tabel di Bank Materi & Soal, Program Bulanan,
 * Monitoring Peserta, User & Role, dan Penerima WhatsApp.
 * Setiap item diproses sendiri: yang gagal dilewati dengan alasan, sisanya tetap diproses.
 * ===================================================================== */
var Bulk = (function () {
  function run(ids, fn) {
    assert(ids && ids.length, 'Pilih minimal satu data.');
    assert(ids.length <= 1000, 'Maksimal 1.000 data sekali proses.');
    var done = [], skipped = [];
    ids.forEach(function (id) {
      try { var r = fn(id); done.push(r && r.label ? r : { id: id, label: id }); }
      catch (e) { skipped.push({ id: id, reason: String(e.message || e).split('\n')[0] }); }
    });
    return { done: done.length, skipped: skipped, items: done };
  }
  function programsUsing(field, id) {
    return DB.find('self_learning_program_materials', function (x) { return x[field] === id && x.status === 'ACTIVE'; })
      .map(function (x) { return DB.get('learning_programs', x.program_id); })
      .filter(function (p) { return p && p.status !== 'DELETED'; })
      .map(function (p) { return SelfLearning.programHeader(p).name || p.name; })
      .filter(function (n, i, a) { return a.indexOf(n) === i; });
  }
  function delTest(ctx, id) {
    var a = DB.get('assessments', id);
    assert(a && a.status !== 'DELETED', 'Post-test tidak ditemukan.');
    var used = programsUsing('assessment_id', id);
    assert(!used.length, '"' + a.title + '" dipakai di program ' + used.join(', ') + '. Hapus/ganti di program itu dulu.');
    DB.update('assessments', id, { status: 'DELETED' });
    Audit.log(ctx, 'ASSESSMENT_DELETE', 'assessments', id, a.title);
    return { id: id, label: a.title };
  }
  function delMaterial(ctx, id) {
    var m = DB.get('learning_materials', id);
    assert(m && m.status !== 'DELETED', 'Materi tidak ditemukan.');
    var used = programsUsing('material_id', id);
    assert(!used.length, '"' + m.name + '" dipakai di program ' + used.join(', ') + '. Hapus/ganti di program itu dulu.');
    DB.find('assessments', function (a) { return a.material_id === id && a.status !== 'DELETED'; }).forEach(function (a) {
      if (!programsUsing('assessment_id', a.id).length) DB.update('assessments', a.id, { status: 'DELETED' });
    });
    DB.update('learning_materials', id, { status: 'DELETED' });
    // file materi ikut dihapus dari penyimpanan (menghemat kuota)
    var paths = DB.find('learning_material_versions', function (v) { return v.material_id === id && v.storage_path; }).map(function (v) { return v.storage_path; });
    if (paths.length && typeof Files !== 'undefined' && Files.removeStorage) Files.removeStorage(paths);
    Audit.log(ctx, 'MATERIAL_DELETE', 'learning_materials', id, m.name);
    return { id: id, label: m.name };
  }
  return {
    materials: function (ctx, p) {
      Auth.require(ctx, 'sl.content');
      var act = p.action;
      assert(['archive', 'publish', 'delete'].indexOf(act) >= 0, 'Aksi tidak dikenal.');
      return run(p.ids, function (id) {
        if (act === 'delete') return delMaterial(ctx, id);
        var m = DB.get('learning_materials', id);
        assert(m && m.status !== 'DELETED', 'Materi tidak ditemukan.');
        assert(act !== 'publish' || m.current_version_id, '"' + m.name + '" belum punya file.');
        DB.update('learning_materials', id, { status: act === 'archive' ? 'ARCHIVED' : 'PUBLISHED' });
        Audit.log(ctx, act === 'archive' ? 'MATERIAL_ARCHIVE' : 'MATERIAL_PUBLISH', 'learning_materials', id, m.name);
        return { id: id, label: m.name };
      });
    },
    tests: function (ctx, p) {
      Auth.require(ctx, 'sl.test');
      var act = p.action;
      assert(['activate', 'archive', 'delete'].indexOf(act) >= 0, 'Aksi tidak dikenal.');
      return run(p.ids, function (id) {
        if (act === 'delete') return delTest(ctx, id);
        var a = DB.get('assessments', id);
        Assess.setStatus(ctx, { id: id, status: act === 'activate' ? 'ACTIVE' : 'ARCHIVED' });
        return { id: id, label: a ? a.title : id };
      });
    },
    programs: function (ctx, p) {
      Auth.require(ctx, 'sl.program');
      var act = p.action;
      assert(['delete', 'close'].indexOf(act) >= 0, 'Aksi tidak dikenal.');
      if (act === 'delete') assert(String(p.confirm || '').trim().toUpperCase() === 'HAPUS', 'Ketik HAPUS untuk konfirmasi.');
      return run(p.ids, function (id) {
        var prog = DB.get('learning_programs', id);
        assert(prog && prog.status !== 'DELETED', 'Program tidak ditemukan.');
        var name = SelfLearning.programHeader(prog).name || prog.name;
        if (act === 'close') { SelfLearning.close(ctx, id); return { id: id, label: name }; }
        SelfLearning.deleteProgram(ctx, { id: id, confirm: name, reason: p.reason || 'Hapus massal' });
        return { id: id, label: name };
      });
    },
    users: function (ctx, p) {
      Auth.require(ctx, 'sys.users');
      var act = p.action;
      assert(['activate', 'disable', 'reset'].indexOf(act) >= 0, 'Aksi tidak dikenal.');
      return run(p.ids, function (id) {
        var u = DB.get('users', id);
        assert(u, 'User tidak ditemukan.');
        if (act === 'reset') { var r = Admin.resetPassword(ctx, { user_id: id }); return { id: id, label: u.username, name: u.name, code: r && r.activation_code || r && r.code || '' }; }
        Admin.setUserStatus(ctx, { user_id: id, status: act === 'activate' ? 'ACTIVE' : 'DISABLED' });
        return { id: id, label: u.username };
      });
    },
    waRecipients: function (ctx, p) {
      Auth.require(ctx, 'wa.send');
      return run(p.ids, function (id) { var r = DB.get('wa_recipients', id); assert(r, 'Penerima tidak ditemukan.'); WA.deleteRecipient(ctx, { id: id }); return { id: id, label: r.name || r.target }; });
    }
  };
})();

// ===== 10_Api.gs =====
/**
 * 10_Api.gs — Web app entry point & API dispatcher.
 * Semua permintaan dari frontend lewat google.script.run.api(token, action, payloadJson).
 * Otorisasi ditegakkan di setiap service (bukan hanya menyembunyikan tombol UI).
 */

/** Definisi route API. write:true -> dijalankan di bawah script lock. */
var API = {
  // ---- publik (tanpa sesi) ----
  'auth.check': { pub: true, fn: function (p) { return Auth.checkAccount(p.identifier); } },
  'auth.login': { pub: true, write: true, fn: function (p) { return Auth.login(p.identifier, p.password); } },
  'auth.activate': { pub: true, write: true, fn: function (p) { return Auth.activate(p.identifier, p.verification, p.password); } },
  'auth.logout': { pub: true, fn: function (p, ctx, token) { return Auth.logout(token); } },

  // ---- sesi ----
  'session.bootstrap': { fn: function (p, ctx) { return bootstrap(ctx); } },
  'auth.changePassword': { write: true, fn: function (p, ctx) { return Auth.changePassword(ctx, p.old_password, p.new_password); } },

  // ---- dashboard & analytics ----
  'dash.enterprise': { fn: function (p, ctx) { return Reports.enterpriseDashboard(ctx); } },
  'sl.dashboard': { fn: function (p, ctx) { return Reports.slDashboard(ctx, p); } },
  'analytics.learning': { fn: function (p, ctx) { return Reports.learningAnalytics(ctx); } },

  // ---- org & employees ----
  'org.lookups': { fn: function (p, ctx) { return Org.lookups(ctx); } },
  'org.overview': { fn: function (p, ctx) { return Org.orgOverview(ctx); } },
  'org.saveArea': { write: true, fn: function (p, ctx) { return Org.saveArea(ctx, p); } },
  'org.saveOutlet': { write: true, fn: function (p, ctx) { return Org.saveOutlet(ctx, p); } },
  'org.savePosition': { write: true, fn: function (p, ctx) { return Org.savePosition(ctx, p); } },
  'org.saveDepartment': { write: true, fn: function (p, ctx) { return Org.saveDepartment(ctx, p); } },
  'emp.audit': { fn: function (p, ctx) { return DataAudit.run(ctx); } },
  'emp.auditFix': { write: true, fn: function (p, ctx) { return DataAudit.fix(ctx, p); } },
  'emp.list': { fn: function (p, ctx) { return Org.listEmployees(ctx, p); } },
  'emp.get': { fn: function (p, ctx) { return Org.getEmployee(ctx, p.id); } },
  'emp.save': { write: true, fn: function (p, ctx) { return Org.saveEmployee(ctx, p); } },
  'emp.move': { write: true, fn: function (p, ctx) { return Org.moveEmployee(ctx, p); } },
  'emp.syncPreview': { fn: function (p, ctx) { return Org.previewSync(ctx); } },
  'emp.syncApply': { write: true, fn: function (p, ctx) { return Org.applySync(ctx); } },
  'emp.importFile': { write: true, fn: function (p, ctx) { return Org.importFile(ctx, p); } },
  'emp.importLogs': { fn: function (p, ctx) { return Org.importLogs(ctx); } },
  'emp.history': { fn: function (p, ctx) { return Reports.employeeHistory(ctx, p.id || (ctx.employee && ctx.employee.id)); } },

  // ---- library ----
  'lib.list': { fn: function (p, ctx) { return Library.list(ctx, p); } },
  'lib.get': { fn: function (p, ctx) { return Library.get(ctx, p.id); } },
  'lib.save': { write: true, fn: function (p, ctx) { return Library.save(ctx, p); } },
  'lib.uploadPrepare': { fn: function (p, ctx) { return Uploads.prepare(ctx, p); } },
  'sys.backupInfo': { fn: function (p, ctx) { return Backup.info(ctx); } },
  'emp.syncNow': { write: true, fn: function (p, ctx) { return AgentSync.start(ctx); } },
  'emp.saveAgentUrl': { write: true, fn: function (p, ctx) { return AgentSync.saveUrl(ctx, p); } },
  'sys.backupDownload': { write: true, fn: function (p, ctx) { return Backup.download(ctx, p); } },
  'lib.preview': { fn: function (p, ctx) { return Library.preview(ctx, p.id); } },

  // ---- assessment ----
  'test.list': { fn: function (p, ctx) { return Assess.list(ctx); } },
  'test.get': { fn: function (p, ctx) { return Assess.get(ctx, p.id); } },
  'test.save': { write: true, fn: function (p, ctx) { return Assess.save(ctx, p); } },
  'test.setStatus': { write: true, fn: function (p, ctx) { return Assess.setStatus(ctx, p); } },
  'test.saveQuestion': { write: true, fn: function (p, ctx) { return Assess.saveQuestion(ctx, p); } },
  'test.deleteQuestion': { write: true, fn: function (p, ctx) { return Assess.deleteQuestion(ctx, p); } },
  'test.importQuestions': { write: true, fn: function (p, ctx) { return Assess.importQuestions(ctx, p); } },
  'test.duplicate': { write: true, fn: function (p, ctx) { return Assess.duplicate(ctx, p); } },
  'test.preview': { fn: function (p, ctx) { return Assess.preview(ctx, p.id); } },
  'test.results': { fn: function (p, ctx) { return Assess.results(ctx, p); } },
  'test.importResults': { write: true, fn: function (p, ctx) { return Assess.importResults(ctx, p); } },

  // ---- self learning program ----
  'sl.programs': { fn: function (p, ctx) { return SelfLearning.listPrograms(ctx, p); } },
  'sl.program': { fn: function (p, ctx) { return SelfLearning.getProgram(ctx, p.id); } },
  'sl.saveProgram': { write: true, fn: function (p, ctx) { return SelfLearning.saveProgram(ctx, p); } },
  'sl.quickSave': { write: true, fn: function (p, ctx) { return SelfLearning.quickSave(ctx, p); } },
  'sl.deleteProgram': { write: true, fn: function (p, ctx) { return SelfLearning.deleteProgram(ctx, p); } },
  'lib.bulk': { write: true, fn: function (p, ctx) { return Bulk.materials(ctx, p); } },
  'test.bulk': { write: true, fn: function (p, ctx) { return Bulk.tests(ctx, p); } },
  'sl.bulkPrograms': { write: true, fn: function (p, ctx) { return Bulk.programs(ctx, p); } },
  'adm.resetByEmployee': { write: true, fn: function (p, ctx) { return Admin.resetByEmployee(ctx, p); } },
  'adm.bulkUsers': { write: true, fn: function (p, ctx) { return Bulk.users(ctx, p); } },
  'wa.bulkRecipients': { write: true, fn: function (p, ctx) { return Bulk.waRecipients(ctx, p); } },
  'wa.remindSelected': { write: true, fn: function (p, ctx) { return WA.remindSelected(ctx, p); } },
  'sl.publish': { write: true, fn: function (p, ctx) { return SelfLearning.publish(ctx, p.id); } },
  'sl.syncParticipants': { write: true, fn: function (p, ctx) { return SelfLearning.syncParticipants(ctx, p.id); } },
  'sl.close': { write: true, fn: function (p, ctx) { return SelfLearning.close(ctx, p.id); } },
  'sl.deleteDraft': { write: true, fn: function (p, ctx) { return SelfLearning.deleteDraft(ctx, p.id); } },
  'sl.reviseSlot': { write: true, fn: function (p, ctx) { return SelfLearning.reviseSlot(ctx, p); } },
  'sl.tracker': { fn: function (p, ctx) { return Reports.tracker(ctx, p); } },
  'sl.employeeDetail': { fn: function (p, ctx) { return Reports.employeeDetail(ctx, p); } },

  // ---- participant ----
  'me.learning': { fn: function (p, ctx) { return SelfLearning.myLearning(ctx); } },
  'me.openMaterial': { write: true, fn: function (p, ctx) { return SelfLearning.openMaterial(ctx, p.assignment_id); } },
  'me.confirmRead': { write: true, fn: function (p, ctx) { return SelfLearning.confirmRead(ctx, p.assignment_id); } },
  'me.startTest': { write: true, fn: function (p, ctx) { return Assess.start(ctx, p.assignment_id); } },
  'me.submitTest': { write: true, fn: function (p, ctx) { return Assess.submit(ctx, p); } },
  'me.profile': { fn: function (p, ctx) { assert(ctx.employee, 'Akun tidak terhubung ke data karyawan.'); return Org.getEmployee(ctx, ctx.employee.id); } },

  // ---- reports ----
  'rep.weeklyGenerate': { fn: function (p, ctx) { return Reports.weeklyGenerate(ctx, p); } },
  'rep.weeklySave': { write: true, fn: function (p, ctx) { return Reports.weeklySave(ctx, p); } },
  'rep.weeklyHistory': { fn: function (p, ctx) { return Reports.weeklyHistory(ctx, p); } },
  'rep.weeklyGet': { fn: function (p, ctx) { return Reports.weeklyGet(ctx, p.id); } },
  'rep.exportPdf': { fn: function (p, ctx) { return Reports.exportPdf(ctx, p); } },
  'piq.configs': { fn: function (p, ctx) { return Reports.scoringConfigs(ctx); } },
  'piq.saveConfig': { write: true, fn: function (p, ctx) { return Reports.saveScoringConfig(ctx, p); } },
  'piq.activateConfig': { write: true, fn: function (p, ctx) { return Reports.activateScoringConfig(ctx, p.id); } },
  'piq.overview': { fn: function (p, ctx) { return Reports.finalOverview(ctx, p); } },
  'piq.generate': { write: true, fn: function (p, ctx) { return Reports.finalGenerate(ctx, p); } },
  'piq.get': { fn: function (p, ctx) { return Reports.finalGet(ctx, p.id); } },
  'piq.finalize': { write: true, fn: function (p, ctx) { return Reports.finalize(ctx, p.id); } },

  // ---- admin ----
  'adm.users': { fn: function (p, ctx) { return Admin.listUsers(ctx, p); } },
  'adm.roles': { fn: function (p, ctx) { return Admin.roles(ctx); } },
  'adm.createUser': { write: true, fn: function (p, ctx) { return Admin.createUser(ctx, p); } },
  'adm.assignRole': { write: true, fn: function (p, ctx) { return Admin.assignRole(ctx, p); } },
  'adm.removeRole': { write: true, fn: function (p, ctx) { return Admin.removeRole(ctx, p); } },
  'adm.resetPassword': { write: true, fn: function (p, ctx) { return Admin.resetPassword(ctx, p); } },
  'adm.setUserStatus': { write: true, fn: function (p, ctx) { return Admin.setUserStatus(ctx, p); } },
  'adm.settings': { fn: function (p, ctx) { return Admin.settings(ctx); } },
  'adm.saveSettings': { write: true, fn: function (p, ctx) { return Admin.saveSettings(ctx, p); } },
  'adm.setModuleStatus': { write: true, fn: function (p, ctx) { return Admin.setModuleStatus(ctx, p); } },
  'adm.audit': { fn: function (p, ctx) { return Admin.audit(ctx, p); } },
  'emp.syncStatus': { fn: function (p, ctx) { return Org.syncStatus(ctx); } },
  'test.createFromText': { write: true, fn: function (p, ctx) { return Assess.createFromText(ctx, p); } },
  'me.violation': { write: true, fn: function (p, ctx) { return Assess.violation(ctx, p); } },
  'me.review': { fn: function (p, ctx) { return Assess.review(ctx, p); } },
  'piq.workbook': { fn: function (p, ctx) { return PiqExport.workbook(ctx, p); } },
  'wa.status': { fn: function (p, ctx) { return WA.status(ctx); } },
  'wa.saveGateway': { write: true, fn: function (p, ctx) { return WA.saveGateway(ctx, p); } },
  'wa.testSend': { write: true, fn: function (p, ctx) { return WA.testSend(ctx, p); } },
  'wa.preview': { fn: function (p, ctx) { return WA.preview(ctx, p); } },
  'wa.send': { write: true, fn: function (p, ctx) { return WA.send(ctx, p); } },
  'wa.recipients': { fn: function (p, ctx) { return WA.recipients(ctx); } },
  'wa.saveRecipient': { write: true, fn: function (p, ctx) { return WA.saveRecipient(ctx, p); } },
  'wa.deleteRecipient': { write: true, fn: function (p, ctx) { return WA.deleteRecipient(ctx, p); } },
  'wa.schedules': { fn: function (p, ctx) { return WA.schedules(ctx); } },
  'wa.saveSchedule': { write: true, fn: function (p, ctx) { return WA.saveSchedule(ctx, p); } },
  'wa.deleteSchedule': { write: true, fn: function (p, ctx) { return WA.deleteSchedule(ctx, p); } },
  'wa.logs': { fn: function (p, ctx) { return WA.logs(ctx, p); } },
  'wa.reminderGet': { fn: function (p, ctx) { return WA.reminderGet(ctx); } },
  'wa.reminderSave': { write: true, fn: function (p, ctx) { return WA.reminderSave(ctx, p); } },
  'wa.reminderPreview': { fn: function (p, ctx) { return WA.reminderPreview(ctx, p); } },
  'wa.reminderSendNow': { write: true, fn: function (p, ctx) { return WA.reminderSendNow(ctx, p); } },
  'test.resetSessions': { write: true, fn: function (p, ctx) { return Assess.resetSessions(ctx, p); } },
  'test.itemAnalysis': { fn: function (p, ctx) { return Assess.itemAnalysis(ctx, p); } },
  'me.achievements': { fn: function (p, ctx) { return SelfLearning.myAchievements(ctx, p.employee_id || ''); } },
  'sl.verifyCertificate': { fn: function (p, ctx) { return SelfLearning.verifyCertificate(ctx, p); } },
  'adm.syncAccounts': { write: true, fn: function (p, ctx) { Auth.require(ctx, 'sys.users'); var r = Org.syncUserAccounts(ctx); Audit.log(ctx, 'ACCOUNTS_SYNC', 'users', '', r); return r; } }
};

/** Dipanggil dari frontend. Mengembalikan string JSON agar tipe data aman. */
function api(token, action, payloadJson) {
  var lock = null;
  try {
    var p = payloadJson ? JSON.parse(payloadJson) : {};
    if (action === 'batch') {
      // beberapa permintaan baca dalam satu perjalanan ke server (hemat 1–2 detik per panggilan)
      var calls = (p.calls || []).slice(0, 8);
      return JSON.stringify({ ok: true, data: calls.map(function (c) {
        var r = API[c.a];
        if (!r || r.write || r.pub) return { ok: false, error: 'Aksi tidak boleh di-batch: ' + c.a };
        try { return { ok: true, data: runRoute_(r, c.a, c.p || {}, token) }; }
        catch (e) { var m = String(e && e.message ? e.message : e); return { ok: false, error: m === 'AUTH_REQUIRED' ? 'Sesi berakhir. Silakan login kembali.' : m, auth: m === 'AUTH_REQUIRED' }; }
      }) });
    }
    var route = API[action];
    if (!route) throw new Error('Aksi tidak dikenal: ' + action);
    if (route.write) {
      lock = LockService.getScriptLock();
      if (!lock.tryLock(25000)) throw new Error('Sistem sedang sibuk. Silakan coba lagi beberapa detik lagi.');
      DB.reset(); // baca data terbaru setelah lock diperoleh
    }
    var data = runRoute_(route, action, p, token);
    return JSON.stringify({ ok: true, data: data === undefined ? null : data });
  } catch (e) {
    var msg = String(e && e.message ? e.message : e);
    if (msg !== 'AUTH_REQUIRED') console.error(action + ': ' + msg + (e && e.stack ? '\n' + e.stack : ''));
    return JSON.stringify({ ok: false, error: msg === 'AUTH_REQUIRED' ? 'Sesi berakhir. Silakan login kembali.' : msg, auth: msg === 'AUTH_REQUIRED' });
  } finally {
    try { DB.commit(); } catch (x) { }
    if (lock) { try { lock.releaseLock(); } catch (x) { } }
  }
}

/** Jalankan satu rute; rute baca berat memakai cache respons (aman: kunci memuat versi data + user). */
function runRoute_(route, action, p, token) {
  var ctx = route.pub ? null : Auth.context(token);
  var cacheable = !route.write && !route.pub && RESPONSE_CACHE[action] && !p._fresh;
  var key = null;
  if (cacheable) {
    key = responseCacheKey(action, p, ctx);
    var hit = Cache2.getJson(key);
    if (hit) return hit.d;
  }
  var data = route.fn(p, ctx, token);
  if (key && !DB.dirtyTables().length) Cache2.putJson(key, { d: data === undefined ? null : data }, 300);
  return data;
}

function bootstrap(ctx) {
  var mods = Admin.moduleCatalog();
  var emp = ctx.employee;
  var pos = emp ? DB.get('positions', emp.position_id) : null;
  var outlet = emp ? DB.get('outlets', emp.outlet_id) : null;
  var roleNames = ctx.roles.map(function (r) { var x = DB.get('roles', r); return x ? x.name : r; });
  return {
    app: { name: TDES.APP_NAME, short: TDES.SHORT_NAME, tagline: TDES.TAGLINE, company: Settings.get('company_name', TDES.COMPANY), version: TDES.VERSION },
    user: { id: ctx.user.id, username: ctx.user.username, name: emp ? emp.name : ctx.user.username, employee_id: emp ? emp.id : '',
      position: pos ? pos.name : '', outlet: outlet ? outlet.name : '', roles: ctx.roles, roleNames: roleNames },
    perms: ctx.perms,
    scope: { all: ctx.scope.all, areas: Object.keys(ctx.scope.areaIds), outlets: Object.keys(ctx.scope.outletIds) },
    participantOnly: !!ctx.perms['learn.participate'] && !ctx.perms['sl.program'] && !ctx.perms['emp.manage'] && !ctx.perms['sys.config'] &&
      !(ctx.perms['sl.monitor'] && (ctx.scope.all || Object.keys(ctx.scope.areaIds).length)),
    modules: mods,
    lookups: Org.lookups(ctx),
    settings: { read_method: Settings.get('material_read_method', 'CONFIRM'), cutoff_time: Settings.get('reporting_cutoff_time', '15:00') }
  };
}

// ===== 11_Setup.gs =====
/**
 * 11_Setup.gs — Auto setup (script terikat di spreadsheet TDES), menu, trigger otomatis, cron.
 * Cara pakai: buka spreadsheet TDES → menu "TDES" → "🚀 Setup Otomatis".
 */

/** Context sistem untuk trigger (tanpa user login). */
function SYSTEM_CTX() {
  var perms = {}; PERMISSIONS.forEach(function (p) { perms[p[0]] = true; });
  return { user: { id: 'SYSTEM', username: 'system' }, employee: null, roles: ['SUPER_ADMIN'], perms: perms, scope: { all: true, areaIds: {}, outletIds: {}, self: false } };
}

function onOpen() {
  try {
    SpreadsheetApp.getUi().createMenu('TDES')
      .addItem('🚀 Setup Otomatis', 'menuSetup')
      .addSeparator()
      .addItem('🔄 Sinkron Bank Data sekarang', 'menuSync')
      .addItem('📨 Jalankan jadwal WhatsApp sekarang', 'menuRunWa')
      .addItem('🌐 Buka Web App', 'menuOpenApp')
      .addItem('ℹ️ Status sistem', 'menuStatus')
      .addItem('🧹 Kosongkan cache', 'menuClearCache')
      .addSeparator()
      .addItem('👁 Tampilkan / sembunyikan tabel database', 'menuToggleTables')
      .addItem('🔑 Reset password Super Admin', 'menuResetSuperAdmin')
      .addToUi();
  } catch (e) { }
}

function menuSetup() {
  var ui = SpreadsheetApp.getUi();
  var msg = setup();
  ui.alert('TDES — Setup selesai', msg, ui.ButtonSet.OK);
}
function menuSync() {
  var r = Org.autoSync(); DB.commit();
  SpreadsheetApp.getUi().alert('Sinkron Bank Data', 'Karyawan baru: ' + r.newEmployees.length + '\nMutasi/jabatan: ' + r.movements.length +
    '\nResign (dinonaktifkan): ' + (r.deactivated || []).length + (r.deactivationBlocked ? '\n⚠️ Penonaktifan dibatalkan oleh pengaman (jumlah terlalu besar).' : '') +
    '\nTanpa NIK (dilewati): ' + r.skippedNoNik.length + '\nAkun baru: ' + r.usersCreated, SpreadsheetApp.getUi().ButtonSet.OK);
}
function menuRunWa() {
  var out = WA.runDue(new Date()); DB.commit();
  SpreadsheetApp.getUi().alert('Jadwal WhatsApp', out.length ? out.join('\n') : 'Tidak ada jadwal yang jatuh tempo saat ini.', SpreadsheetApp.getUi().ButtonSet.OK);
}
function menuOpenApp() {
  var url = ScriptApp.getService().getUrl();
  var ui = SpreadsheetApp.getUi();
  if (!url) return ui.alert('Web app belum di-deploy. Jalankan TDES-Setup-Push.bat atau Deploy → New deployment → Web app.');
  var html = HtmlService.createHtmlOutput('<p style="font-family:sans-serif">Buka TDES: <a href="' + url + '" target="_blank">' + url + '</a></p><script>window.open("' + url + '","_blank");</script>').setWidth(460).setHeight(90);
  ui.showModalDialog(html, 'TDES Web App');
}
function menuStatus() { SpreadsheetApp.getUi().alert('Status TDES', systemStatus_(), SpreadsheetApp.getUi().ButtonSet.OK); }
function menuToggleTables() {
  var ss = DB.ss();
  var hidden = ss.getSheetByName('users') && ss.getSheetByName('users').isSheetHidden();
  Object.keys(SCHEMA).forEach(function (t) { var sh = ss.getSheetByName(t); if (sh) { if (hidden) sh.showSheet(); else sh.hideSheet(); } });
}
function menuResetSuperAdmin() {
  var code = resetSuperAdmin();
  SpreadsheetApp.getUi().alert('Kode aktivasi superadmin baru: ' + code + '\n\nLogin dengan username "superadmin" lalu masukkan kode ini untuk membuat password.');
}

/** Setup otomatis: aman dijalankan berulang (tidak menghapus data). */
function setup() {
  var props = PropertiesService.getScriptProperties();
  var log = [];
  props.setProperty('DB_ID', TDES.DB_SPREADSHEET_ID);
  // 1. Folder Drive
  var root;
  try { root = props.getProperty('FOLDER_ROOT') ? DriveApp.getFolderById(props.getProperty('FOLDER_ROOT')) : null; } catch (e) { root = null; }
  if (!root) { root = DriveApp.createFolder('TDES — Talent Development Enterprise System'); props.setProperty('FOLDER_ROOT', root.getId()); log.push('✓ Folder Drive dibuat'); }
  ['MATERIALS', 'REPORTS', 'EXPORTS'].forEach(function (k) {
    var ok = false;
    try { ok = !!(props.getProperty('FOLDER_' + k) && DriveApp.getFolderById(props.getProperty('FOLDER_' + k))); } catch (e) { ok = false; }
    if (!ok) props.setProperty('FOLDER_' + k, root.createFolder(k === 'MATERIALS' ? 'Learning Materials' : k === 'REPORTS' ? 'Report Snapshots' : 'Exports').getId());
  });
  // 2. Tabel database
  seed_();
  log.push('✓ Database (' + Object.keys(SCHEMA).length + ' tabel) siap');
  // 3. Super Admin
  var code = ensureSuperAdmin_();
  if (code) log.push('✓ SUPER ADMIN → username: superadmin | kode aktivasi: ' + code);
  else log.push('• Super Admin sudah ada (lupa password? menu TDES → Reset password Super Admin)');
  // 4. Trigger otomatis
  installTriggers_();
  log.push('✓ Trigger otomatis: cronTick tiap jam (sinkron Bank Data tiap ' + Settings.num('sync_interval_hours', 6) + ' jam + jadwal WhatsApp)');
  // 5. Sinkron awal
  try {
    if (!DB.all('employees').length) {
      var r = Org.autoSync();
      log.push('✓ Sinkron awal Bank Data: ' + r.newEmployees.length + ' karyawan, ' + r.usersCreated + ' akun, ' + r.skippedNoNik.length + ' tanpa NIK dilewati');
    }
  } catch (e) { log.push('⚠ Sinkron awal gagal: ' + e.message); }
  var url = ''; try { url = ScriptApp.getService().getUrl() || ''; } catch (e) { }
  log.push(url ? '✓ Web app: ' + url : '• Langkah berikutnya: deploy Web app (jalankan TDES-Setup-Push.bat atau Deploy → New deployment → Web app, Execute as: Me, Access: Anyone)');
  DB.commit();
  try { Cache2.bump(Object.keys(SCHEMA)); } catch (e) { }
  console.log(log.join('\n'));
  return log.join('\n');
}

function installTriggers_() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'cronTick') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('cronTick').timeBased().everyHours(1).create();
}

/** Dijalankan trigger tiap jam. */
function cronTick() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(60000)) return;
  var props = PropertiesService.getScriptProperties();
  var out = [];
  try {
    DB.reset();
    var last = jparse(props.getProperty('LAST_SYNC'), null);
    var hrs = Settings.num('sync_interval_hours', 6);
    if (!last || Date.now() - new Date(last.at).getTime() >= hrs * 3600000 - 120000) {
      try { var r = Org.autoSync(); out.push('sync: +' + r.newEmployees.length + ' baru, ' + (r.deactivated || []).length + ' resign' + (r.deactivationBlocked ? ' (pengaman aktif)' : '')); }
      catch (e) { out.push('sync gagal: ' + e.message); Audit.log(SYSTEM_CTX(), 'AUTO_SYNC_FAILED', 'import_logs', '', String(e.message)); }
      DB.reset();
    }
    try { out = out.concat(WA.runDue(new Date())); } catch (e) { out.push('wa gagal: ' + e.message); }
    DB.commit();
    try { Warm.run(); out.push('cache dashboard diperbarui'); } catch (e) { out.push('warm gagal: ' + e.message); }
  } finally {
    try { DB.commit(); } catch (e) { }
    props.setProperty('LAST_CRON', JSON.stringify({ at: nowIso(), out: out }));
    lock.releaseLock();
  }
  return out;
}

function systemStatus_() {
  var p = PropertiesService.getScriptProperties();
  var last = jparse(p.getProperty('LAST_SYNC'), null), cron = jparse(p.getProperty('LAST_CRON'), null);
  var trig = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'cronTick'; }).length;
  var url = ''; try { url = ScriptApp.getService().getUrl() || ''; } catch (e) { }
  return ['Versi: ' + TDES.VERSION, 'Web app: ' + (url || 'belum di-deploy'), 'Trigger cronTick: ' + (trig ? 'aktif' : 'BELUM — jalankan Setup Otomatis'),
    'Sinkron terakhir: ' + (last ? fmtDate(last.at, 'dd MMM yyyy HH:mm') + ' WIB (+' + last.inserted + ' baru, ' + last.deactivated + ' resign)' : '-'),
    'Cron terakhir: ' + (cron ? fmtDate(cron.at, 'dd MMM yyyy HH:mm') + ' WIB' : '-'),
    'Karyawan aktif: ' + DB.all('employees').filter(function (e) { return e.employment_status !== 'INACTIVE'; }).length,
    'WhatsApp: ' + Settings.get('wa_provider', 'TEST') + (p.getProperty('WABLAS_TOKEN') ? ' (token terisi)' : ' (token belum diisi)')].join('\n');
}

/** Sheet ringkasan untuk admin di spreadsheet. */
function controlPanel_(code) {
  var ss = DB.ss();
  var sh = ss.getSheetByName('TDES Control Panel') || ss.insertSheet('TDES Control Panel', 0);
  if (sh.isSheetHidden()) sh.showSheet();
  sh.clear();
  var url = ''; try { url = ScriptApp.getService().getUrl() || ''; } catch (e) { }
  var rows = [['TDES — Talent Development Enterprise System', ''], ['Kabobs Premium Kebab · Phase 1 PIQ Self Learning', ''], ['', ''],
    ['Web App', url || 'Belum di-deploy (jalankan TDES-Setup-Push.bat)'], ['Login pertama Super Admin', 'username: superadmin' + (code ? ' · kode aktivasi: ' + code : ' (kode sudah dipakai)')],
    ['Sumber karyawan', 'Bank Data Team Operasional → ' + TDES.SOURCE_EMPLOYEE_SHEET + ' (sinkron otomatis)'],
    ['Karyawan hilang dari Bank Data', 'Otomatis nonaktif (resign) & akses login ditutup'],
    ['Setup terakhir', fmtDate(new Date(), 'dd MMM yyyy HH:mm') + ' WIB'], ['', ''],
    ['PENTING', 'Jangan mengedit tabel database secara manual. Gunakan web app. Tabel disembunyikan; tampilkan lewat menu TDES.']];
  sh.getRange(1, 1, rows.length, 2).setValues(rows);
  sh.getRange(1, 1, 1, 2).merge().setFontSize(16).setFontWeight('bold').setFontColor('#FFFFFF').setBackground('#D82C27');
  sh.getRange(2, 1, 1, 2).merge().setFontColor('#FFFFFF').setBackground('#383838');
  sh.getRange(4, 1, 7, 1).setFontWeight('bold');
  sh.getRange(10, 1, 1, 2).setBackground('#FFF6D6');
  sh.setColumnWidth(1, 240); sh.setColumnWidth(2, 620);
  try { sh.activate(); } catch (e) { }
}

/** Buat sheet/kolom yang belum ada (aman dijalankan ulang setelah update kode). */
function ensureSchema_() {
  var ss = DB.ss();
  // Pastikan selalu ada satu sheet yang terlihat (Control Panel) sebelum tabel disembunyikan.
  var cp = ss.getSheetByName('TDES Control Panel');
  if (!cp) {
    var blank = ['Sheet1', 'Sheet 1', 'Lembar1', 'Lembar 1'].map(function (n) { return ss.getSheetByName(n); })
      .filter(function (x) { return x && x.getLastRow() === 0 && x.getLastColumn() === 0; })[0];
    if (blank) cp = blank.setName('TDES Control Panel'); else cp = ss.insertSheet('TDES Control Panel', 0);
  }
  if (cp.isSheetHidden()) cp.showSheet();
  Object.keys(SCHEMA).forEach(function (t) {
    var sh = ss.getSheetByName(t);
    var headers = SCHEMA[t];
    if (!sh) {
      sh = ss.insertSheet(t);
      sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#383838').setFontColor('#ffffff');
      sh.setFrozenRows(1);
      try { sh.hideSheet(); } catch (e) { }
    } else {
      var cur = sh.getLastColumn() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0] : [];
      headers.forEach(function (h, i) {
        if (cur[i] !== h) {
          if (cur.indexOf(h) >= 0) throw new Error('Urutan kolom tabel ' + t + ' berubah (' + h + '). Perbaiki manual.');
          sh.getRange(1, i + 1).setValue(h).setFontWeight('bold').setBackground('#383838').setFontColor('#ffffff');
        }
      });
    }
    if (sh.getMaxColumns() < headers.length) sh.insertColumnsAfter(sh.getMaxColumns(), headers.length - sh.getMaxColumns());
    sh.getRange(1, 1, sh.getMaxRows(), headers.length).setNumberFormat('@');
  });
  DB.reset();
}

function seed_() {
  if (!DB.all('organizations').length) DB.insert('organizations', { id: 'ORG-KABOBS', name: TDES.COMPANY });
  if (!DB.all('departments').length) {
    DB.insertMany('departments', ['Operasional Outlet', 'Human Capital', 'Talent Development'].map(function (n, i) {
      return { id: 'DEP-' + (i + 1), org_id: 'ORG-KABOBS', name: n, status: 'ACTIVE' };
    }));
  }
  PERMISSIONS.forEach(function (p) { if (!DB.get('permissions', p[0])) DB.insert('permissions', { id: p[0], description: p[1], module: p[2] }); });
  ROLES.forEach(function (r) {
    var data = { id: r[0], name: r[1], description: r[2], permissions: r[3], is_future: r[4] ? 'TRUE' : 'FALSE', scope_hint: r[5] };
    if (!DB.get('roles', r[0])) DB.insert('roles', data); else DB.update('roles', r[0], data);
  });
  MODULES.forEach(function (m) {
    var data = { id: m[0], code: m[0], name: m[1], group_no: m[2], group_name: m[3], route: m[4], phase: m[6], sort: m[7], description: m[8], icon: m[9] };
    var ex = DB.get('module_registry', m[0]);
    if (!ex) { data.status = m[5]; DB.insert('module_registry', data); }
    else { if (m[5] === 'COMING_SOON') data.status = 'COMING_SOON'; DB.update('module_registry', m[0], data); }
  });
  DEFAULT_SETTINGS.forEach(function (s) {
    if (!DB.get('system_settings', s[0])) DB.insert('system_settings', { id: s[0], value: s[1], group: s[2], description: s[3], updated_by: 'SYSTEM', updated_at: nowIso() });
  });
  // Konfigurasi PIQ sesuai format Kabobs (ditetapkan user): rata-rata materi (kosong = 0), nilai outlet = rata-rata seluruh peserta, A ≥ 90, B ≥ 80, C < 80
  if (!DB.all('piq_scoring_configurations').length) {
    DB.insert('piq_scoring_configurations', { id: 'PSC-KABOBS-V1', version: 1, name: 'Format PIQ Kabobs 2026', status: 'ACTIVE', created_by: 'SYSTEM', activated_by: 'SYSTEM', activated_at: nowIso(),
      config: JSON.stringify({ individual: { method: 'AVERAGE', missing_score: 'ZERO', slot_weights: {} }, crew_aggregation: 'MEAN', leader_aggregation: 'MEAN',
        outlet_score: { method: 'ALL_MEAN' }, grades: [{ grade: 'A', min: 90 }, { grade: 'B', min: 80 }, { grade: 'C', min: 0 }],
        min_completion_pct: 0, below_completion_grade: '', finalization: { require_program_closed: true } }) });
  }
  if (!DB.all('wa_schedules').length) {
    DB.insertMany('wa_schedules', [
      { id: 'WAS-WEEKLY-AREA', name: 'Weekly Report per Area — Jumat', report: 'WEEKLY', mode: 'AREA', day: 'FRI', time: '15:00', status: 'ACTIVE', save_snapshot: 'TRUE', created_by: 'SYSTEM' },
      { id: 'WAS-WEEKLY-ALL', name: 'Weekly Report All Area — Jumat', report: 'WEEKLY', mode: 'ALL', day: 'FRI', time: '15:00', status: 'ACTIVE', save_snapshot: 'FALSE', created_by: 'SYSTEM' },
      { id: 'WAS-REMINDER', name: 'Reminder personal peserta belum selesai — Rabu', report: 'REMINDER', mode: 'PERSONAL_INCOMPLETE', day: 'WED', time: '10:00', status: 'INACTIVE', save_snapshot: 'FALSE', created_by: 'SYSTEM' },
      { id: 'WAS-LEADER', name: 'Ringkasan outlet ke Store Leader — Senin', report: 'REMINDER', mode: 'PERSONAL_LEADER', day: 'MON', time: '10:00', status: 'INACTIVE', save_snapshot: 'FALSE', created_by: 'SYSTEM' }
    ]);
  }
}

function ensureSuperAdmin_() {
  var u = DB.first('users', function (x) { return x.username === 'superadmin'; });
  if (u) return '';
  var code = Admin._code();
  u = DB.insert('users', { id: 'USR-SUPERADMIN', employee_id: '', username: 'superadmin', password_hash: '', salt: '', must_set_password: 'TRUE',
    activation_code: code, status: 'ACTIVE', last_login: '', failed_count: 0 });
  DB.insert('user_role_assignments', { id: uid('URA'), user_id: u.id, role_id: 'SUPER_ADMIN', scope_type: 'ALL', scope_ids: '', auto: 'FALSE', created_by: 'SYSTEM' });
  return code;
}

/** Sinkronisasi manual dari editor (sama dengan menu). */
function initialEmployeeSync() {
  var r = Org.autoSync();
  var msg = 'Karyawan baru: ' + r.newEmployees.length + ' | Mutasi: ' + r.movements.length + ' | Resign: ' + (r.deactivated || []).length +
    ' | Tanpa NIK: ' + r.skippedNoNik.length + ' | NIK duplikat: ' + r.duplicates.length + ' | Akun dibuat: ' + r.usersCreated;
  DB.commit();
  console.log(msg);
  return msg;
}

function resetSuperAdmin() {
  var u = DB.first('users', function (x) { return x.username === 'superadmin'; });
  if (!u) { var c0 = ensureSuperAdmin_(); DB.commit(); return c0; }
  var code = Admin._code();
  DB.update('users', u.id, { must_set_password: 'TRUE', activation_code: code, password_hash: '', salt: '', status: 'ACTIVE', failed_count: 0 });
  CacheService.getScriptCache().remove('lock_superadmin');
  DB.commit();
  console.log('Kode aktivasi superadmin: ' + code);
  return code;
}

// ===== 12_WhatsApp.gs =====
/**
 * 12_WhatsApp.gs — WhatsApp Report Center (gateway Wablas).
 * Mode kirim: ALL (seluruh area), AREA (per area), PERSONAL (per orang).
 * Token & secret key Wablas disimpan di Script Properties (tidak tersimpan di sheet).
 */
var WA = (function () {
  var props = function () { return PropertiesService.getScriptProperties(); };
  var DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  var HARI = { SUN: 'Minggu', MON: 'Senin', TUE: 'Selasa', WED: 'Rabu', THU: 'Kamis', FRI: 'Jumat', SAT: 'Sabtu', DAILY: 'Setiap hari' };

  function provider() { return Settings.get('wa_provider', 'TEST'); }
  function configured() { return provider() === 'WABLAS' && !!props().getProperty('WABLAS_TOKEN'); }
  function appUrl() {
    var u = Settings.get('app_url', '');
    if (u) return u;
    try { return ScriptApp.getService().getUrl() || ''; } catch (e) { return ''; }
  }
  function normPhone(p) {
    var d = String(p || '').replace(/\D/g, '');
    if (!d) return '';
    if (d.indexOf('0') === 0) d = '62' + d.slice(1);
    if (d.indexOf('8') === 0) d = '62' + d;
    return d;
  }
  /** Pecah pesan panjang per baris agar ≤ batas karakter Wablas. */
  function chunk(text) {
    var max = TDES.WA_MAX_CHARS;
    if (text.length <= max) return [text];
    var parts = [], cur = '';
    text.split('\n').forEach(function (line) {
      while (line.length > max) { if (cur) { parts.push(cur); cur = ''; } parts.push(line.slice(0, max)); line = line.slice(max); }
      if ((cur + '\n' + line).length > max) { parts.push(cur); cur = line; } else cur = cur ? cur + '\n' + line : line;
    });
    if (cur) parts.push(cur);
    return parts.map(function (p, i) { return parts.length > 1 ? p + '\n\n(' + (i + 1) + '/' + parts.length + ')' : p; });
  }

  function recipientsFor(scopeType, areaId, purpose) {
    return DB.all('wa_recipients').filter(function (r) {
      if (r.status !== 'ACTIVE') return false;
      if (purpose && r.purposes && r.purposes.split(',').indexOf(purpose) < 0) return false;
      if (scopeType === 'ALL') return r.scope_type === 'ALL';
      return r.scope_type === 'AREA' && r.scope_id === areaId;
    });
  }

  // ---------------- Penyusun pesan ----------------
  function finalText(ctx, prog, areaId) {
    var rep = DB.find('piq_final_reports', function (r) { return r.program_id === prog.id && r.status === 'FINALIZED'; })[0];
    var data, label;
    if (rep) { data = Reports.finalGet(ctx, rep.id); label = 'FINAL'; }
    else {
      data = Reports._computePiq(ctx, prog, Reports._scoringRules()); data.program = data.header; label = 'SEMENTARA (belum difinalisasi)';
    }
    var outs = data.outlets.filter(function (o) { return !areaId || o.area_id === areaId || (DB.get('outlets', o.outlet_id || '') || {}).area_id === areaId; });
    var areaName = areaId ? (DB.get('areas', areaId) || {}).name : 'Seluruh Area';
    var grades = {}; outs.forEach(function (o) { grades[o.final_grade || '-'] = (grades[o.final_grade || '-'] || 0) + 1; });
    var L = ['*PIQ FINAL REPORT — SELF LEARNING*', '', 'Periode: ' + data.program.month_name + ' ' + data.program.year, 'Status: ' + label, 'Area: ' + areaName, '',
      'Total Outlet: ' + outs.length, 'Distribusi Final Score: ' + Object.keys(grades).sort().map(function (g) { return g + ' = ' + grades[g]; }).join(', '), '', '*Final Score per Outlet:*'];
    outs.slice().sort(function (a, b) { return (b.outlet_score || 0) - (a.outlet_score || 0); }).forEach(function (o, i) {
      L.push((i + 1) + '. ' + o.outlet + ' — ' + (o.outlet_score === null || o.outlet_score === undefined ? '-' : Number(o.outlet_score).toFixed(2)) + ' (' + (o.final_grade || '-') + ')');
    });
    L.push('', 'Terima kasih atas dukungan seluruh tim.');
    return L.join('\n');
  }
  function reminderText(r, prog) {
    var url = appUrl();
    return ['Halo *' + r.name + '* 👋', '', 'Pengingat *PIQ Self Learning ' + prog.month_name + ' ' + prog.year + '*.',
      'Progres Anda: ' + r.done + ' dari ' + r.required + ' materi selesai.', 'Materi yang belum selesai: ' + (r.remaining.join(', ') || '-'),
      'Batas waktu: ' + fmtDate(jktEndOfDayIso(prog.end_date), 'dd MMM yyyy') + '.', '', url ? 'Masuk TDES: ' + url : '', 'Semangat belajar! 💪'].filter(function (x, i, a) { return x !== '' || a[i - 1] !== ''; }).join('\n');
  }
  function leaderText(outletName, rows, prog) {
    var inc = rows.filter(function (r) { return r.status !== 'COMPLETED'; });
    var L = ['Halo Leader *' + outletName + '* 👋', '', 'Update *PIQ Self Learning ' + prog.month_name + ' ' + prog.year + '*:',
      'Selesai: ' + (rows.length - inc.length) + ' dari ' + rows.length + ' peserta.', ''];
    if (inc.length) { L.push('*Belum selesai:*'); inc.forEach(function (r, i) { L.push((i + 1) + '. ' + r.name + ' — ' + r.done + '/' + r.required + ' (' + r.remaining.join(', ') + ')'); }); L.push('', 'Mohon dampingi tim agar selesai sebelum ' + fmtDate(jktEndOfDayIso(prog.end_date), 'dd MMM yyyy') + '.'); }
    else L.push('Seluruh tim sudah selesai. Terima kasih! 🎉');
    return L.join('\n');
  }

  /**
   * Susun daftar pesan. p: {report: WEEKLY|FINAL|REMINDER, mode: ALL|AREA|PERSONAL, personal: INCOMPLETE|LEADER|CUSTOM,
   *   program_id, area_ids[], cutoff_date, cutoff_time, recipient_ids[]}
   */
  function compose(ctx, p) {
    var prog = Reports._resolveProgram({ program_id: p.program_id });
    assert(prog, 'Belum ada program Self Learning terpublikasi.');
    var head = SelfLearning.programHeader(prog);
    var msgs = [];
    var areas = (p.area_ids && p.area_ids.length) ? p.area_ids : DB.all('areas').filter(function (a) { return a.status !== 'INACTIVE'; }).map(function (a) { return a.id; });
    var push = function (rec, text, extra) {
      chunk(text).forEach(function (t) { msgs.push({ target_name: rec.name, target: rec.target, is_group: rec.type === 'GROUP', text: t, scope: extra || '' }); });
    };
    if (p.mode === 'PERSONAL') {
      var st = SelfLearning.computeState(prog.id);
      var rows = Reports._applyFilters(ctx, st.rows, {}).filter(function (r) { return !p.area_ids || !p.area_ids.length || p.area_ids.indexOf(r.area_id) >= 0; });
      if (p.personal === 'INCOMPLETE') {
        rows.filter(function (r) { return r.status !== 'COMPLETED'; }).forEach(function (r) {
          var e = DB.get('employees', r.employee_id) || {};
          var ph = normPhone(e.phone);
          if (!ph) { msgs.push({ target_name: r.name, target: '', is_group: false, text: '', skip: 'Tanpa No. HP' }); return; }
          push({ name: r.name + ' (' + r.outlet + ')', target: ph, type: 'PERSONAL' }, p.report === 'WEEKLY' || p.report === 'REMINDER' ? reminderText({ name: r.name, done: r.done, required: r.required, remaining: r.remaining.map(function (s) { return SLOT_LABEL[s]; }) }, head) : reminderText(r, head));
        });
      } else if (p.personal === 'LEADER') {
        var byOut = groupBy(rows, function (r) { return r.outlet_id; });
        Object.keys(byOut).forEach(function (oid) {
          var rs = byOut[oid].map(function (r) { return { name: r.name, status: r.status, done: r.done, required: r.required, remaining: r.remaining.map(function (s) { return isLeaderSlot(s) ? 'ML' + String(s).replace(/\D/g, '') : 'M' + String(s).replace(/\D/g, ''); }) }; });
          var leaders = byOut[oid].filter(function (r) { return r.category === 'LEADER'; });
          leaders.forEach(function (l) {
            var e = DB.get('employees', l.employee_id) || {};
            var ph = normPhone(e.phone);
            if (!ph) { msgs.push({ target_name: l.name, target: '', is_group: false, text: '', skip: 'Tanpa No. HP' }); return; }
            push({ name: l.name + ' (Leader ' + l.outlet + ')', target: ph, type: 'PERSONAL' }, leaderText(l.outlet, rs, head));
          });
        });
      } else {
        var ids = p.recipient_ids || [];
        var recs = DB.all('wa_recipients').filter(function (r) { return r.status === 'ACTIVE' && r.type === 'PERSONAL' && (!ids.length || ids.indexOf(r.id) >= 0); });
        assert(recs.length, 'Belum ada penerima personal. Tambahkan di tab Penerima.');
        recs.forEach(function (rec) {
          var txt = p.report === 'FINAL' ? finalText(ctx, prog, rec.scope_type === 'AREA' ? rec.scope_id : '') :
            Reports.weeklyGenerate(ctx, { program_id: prog.id, cutoff_date: p.cutoff_date, cutoff_time: p.cutoff_time, area_id: rec.scope_type === 'AREA' ? rec.scope_id : '' }).wa.all;
          push(rec, txt, rec.scope_type);
        });
      }
      return { program: head, messages: msgs };
    }
    var purpose = p.report === 'FINAL' ? 'FINAL' : 'WEEKLY';
    if (p.mode === 'ALL') {
      var rep = p.report === 'FINAL' ? finalText(ctx, prog, '') : Reports.weeklyGenerate(ctx, { program_id: prog.id, cutoff_date: p.cutoff_date, cutoff_time: p.cutoff_time }).wa.all;
      var rcp = recipientsFor('ALL', '', purpose);
      if (!rcp.length) msgs.push({ target_name: '(belum ada penerima ALL)', target: '', text: rep, skip: 'Tambahkan grup/nomor dengan scope Seluruh Area' });
      rcp.forEach(function (rec) { push(rec, rep, 'ALL'); });
    } else {
      var weekly = p.report === 'FINAL' ? null : Reports.weeklyGenerate(ctx, { program_id: prog.id, cutoff_date: p.cutoff_date, cutoff_time: p.cutoff_time });
      areas.forEach(function (aid) {
        var a = DB.get('areas', aid); if (!a) return;
        var txt = p.report === 'FINAL' ? finalText(ctx, prog, aid) : (weekly.wa.perArea[aid] ? weekly.wa.perArea[aid].text : null);
        if (!txt) return;
        var rcp2 = recipientsFor('AREA', aid, purpose);
        if (!rcp2.length) { msgs.push({ target_name: a.name + ' (belum ada grup)', target: '', text: txt, skip: 'Belum ada grup/nomor untuk area ini' }); return; }
        rcp2.forEach(function (rec) { push(rec, txt, a.name); });
      });
    }
    return { program: head, messages: msgs };
  }

  // ---------- Pengingat otomatis H-x ke peserta yang belum selesai ----------
  var REM_DEFAULT = 'Halo *{nama}* 👋\n\nPengingat *{program}*: tinggal *{sisa_hari}* lagi (batas {batas}).\nProgres kamu: *{selesai} dari {wajib}* materi selesai.\nBelum selesai: {belum}.\n\nYuk selesaikan sekarang 👉 {link}\nSemangat belajar! 💪';
  function remCfg() {
    return { enabled: bool(Settings.get('rem_enabled', 'FALSE')), days: String(Settings.get('rem_days', '7,3,1')).split(',').map(function (x) { return parseInt(x, 10); }).filter(function (x) { return x >= 0 && x <= 31; }),
      time: Settings.get('rem_time', '09:00') || '09:00', leader: bool(Settings.get('rem_leader', 'TRUE')), template: Settings.get('rem_template', '') || REM_DEFAULT };
  }
  function setS(key, val, by) {
    if (DB.get('system_settings', key)) DB.update('system_settings', key, { value: String(val), updated_by: by });
    else DB.insert('system_settings', { id: key, value: String(val), group: 'whatsapp', description: 'Pengingat otomatis', updated_by: by });
  }
  function daysLeft(prog, today) { var hd = SelfLearning.programHeader(prog); return Math.round((Date.parse(String(hd.end_date).slice(0, 10) + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86400000); }
  function remText(tpl, r, head, left) {
    var link = appUrl();
    return tpl.replace(/\{nama\}/g, r.name).replace(/\{program\}/g, head.name).replace(/\{sisa_hari\}/g, left <= 0 ? 'hari ini' : left + ' hari')
      .replace(/\{batas\}/g, fmtDate(jktEndOfDayIso(head.end_date), 'dd MMM yyyy')).replace(/\{selesai\}/g, r.done).replace(/\{wajib\}/g, r.required)
      .replace(/\{belum\}/g, r.remaining.map(function (s) { return SLOT_LABEL[s]; }).join(', ') || '-').replace(/\{link\}/g, link || 'aplikasi TDES');
  }
  /** Susun pengingat untuk satu program & satu "H" tertentu; lewati yang sudah pernah dikirim (anti dobel). */
  function remCompose(prog, left, cfg, suffix) {
    var head = programHeader_(prog);
    var key = 'AUTO:' + prog.id + ':H' + left + (suffix || '');
    var sent = {};
    DB.all('wa_logs').forEach(function (l) { if (l.report === 'REMINDER_AUTO' && l.mode === key && l.status !== 'FAILED') sent[l.target] = 1; });
    var st = SelfLearning.computeState(prog.id);
    var inc = st.rows.filter(function (r) { return r.status !== 'COMPLETED'; });
    var msgs = [], noPhone = 0;
    inc.forEach(function (r) {
      var ph = normPhone((DB.get('employees', r.employee_id) || {}).phone);
      if (!ph) { noPhone++; return; }
      if (sent[ph]) return;
      sent[ph] = 1;
      msgs.push({ target_name: r.name + ' (' + r.outlet + ')', target: ph, is_group: false, text: remText(cfg.template, r, head, left), employee_id: r.employee_id });
    });
    if (cfg.leader) {
      var byOut = groupBy(st.rows, function (r) { return r.outlet_id; });
      Object.keys(byOut).forEach(function (oid) {
        var rows = byOut[oid];
        if (!rows.some(function (r) { return r.status !== 'COMPLETED'; })) return;
        var rs = rows.map(function (r) { return { name: r.name, status: r.status, done: r.done, required: r.required, remaining: r.remaining.map(function (s) { return SLOT_LABEL[s]; }) }; });
        rows.filter(function (r) { return r.category === 'LEADER'; }).forEach(function (l) {
          var ph = normPhone((DB.get('employees', l.employee_id) || {}).phone);
          if (!ph || sent['L' + ph]) return;
          if (DB.all('wa_logs').some(function (x) { return x.report === 'REMINDER_AUTO' && x.mode === key + ':L' && x.target === ph && x.status !== 'FAILED'; })) return;
          sent['L' + ph] = 1;
          msgs.push({ target_name: l.name + ' (Leader ' + l.outlet + ')', target: ph, is_group: false, text: leaderText(l.outlet, rs, head), leader: true });
        });
      });
    }
    return { head: head, key: key, left: left, incomplete: inc.length, no_phone: noPhone, messages: msgs };
  }
  function programHeader_(prog) { return SelfLearning.programHeader(prog); }
  function activePrograms() {
    return DB.all('learning_programs').filter(function (p) { return p.status !== 'DELETED' && p.status !== 'DRAFT'; })
      .filter(function (p) { return SelfLearning.programHeader(p).status === 'ACTIVE'; });
  }
  function remDeliver(ctx, c) {
    var mem = c.messages.filter(function (m) { return !m.leader; }), lead = c.messages.filter(function (m) { return m.leader; });
    var a = mem.length ? deliver(ctx, mem, { report: 'REMINDER_AUTO', mode: c.key }) : { sent: 0, test: 0, failed: 0, queued: 0 };
    var b = lead.length ? deliver(ctx, lead, { report: 'REMINDER_AUTO', mode: c.key + ':L' }) : { sent: 0, test: 0, failed: 0, queued: 0 };
    return { members: mem.length, leaders: lead.length, queued: (a.queued || 0) + (b.queued || 0), sent: (a.sent || 0) + (b.sent || 0), test: (a.test || 0) + (b.test || 0), failed: (a.failed || 0) + (b.failed || 0), no_phone: c.no_phone };
  }

  /** Kirim via Wablas v2 (maks 50 pesan per request). Mode TEST hanya mencatat log. */
  function deliver(ctx, msgs, meta) {
    var batch = meta.batch_id || uid('WAB');
    var send = msgs.filter(function (m) { return !m.skip && m.target; });
    var results = [];
    var test = !configured();
    var outbox = (typeof REQ !== 'undefined' && REQ) ? REQ.waOutbox : null;
    for (var i = 0; i < send.length; i += 50) {
      var part = send.slice(i, i + 50);
      var statuses = part.map(function () { return { status: test ? 'TEST' : 'FAILED', response: test ? 'Mode TEST — tidak dikirim (isi token Wablas & set wa_provider = WABLAS)' : '' }; });
      if (!test && outbox) {
        // Versi Supabase: pesan dikirim oleh server SETELAH data tersimpan; status log diperbarui otomatis
        var ids = part.map(function () { return uid('WAL'); });
        part.forEach(function (m, k) { m._logId = ids[k]; });
        outbox.push({ url: Settings.get('wablas_domain', 'https://pati.wablas.com').replace(/\/+$/, '') + '/api/v2/send-message',
          auth: props().getProperty('WABLAS_TOKEN') + '.' + (props().getProperty('WABLAS_SECRET') || ''),
          data: part.map(function (m) { return { phone: m.target, message: m.text, isGroup: m.is_group ? 'true' : 'false' }; }), logIds: ids, batch: batch });
        statuses = part.map(function () { return { status: 'QUEUED', response: 'Mengirim…' }; });
      } else if (!test) {
        try {
          var dom = Settings.get('wablas_domain', 'https://pati.wablas.com').replace(/\/+$/, '');
          var res = UrlFetchApp.fetch(dom + '/api/v2/send-message', {
            method: 'post', contentType: 'application/json', muteHttpExceptions: true,
            headers: { Authorization: props().getProperty('WABLAS_TOKEN') + '.' + (props().getProperty('WABLAS_SECRET') || '') },
            payload: JSON.stringify({ data: part.map(function (m) { return { phone: m.target, message: m.text, isGroup: m.is_group ? 'true' : 'false' }; }) })
          });
          var code = res.getResponseCode(), body = res.getContentText();
          var j = jparse(body, {});
          var ok = code >= 200 && code < 300 && j.status === true;
          statuses = part.map(function (m, k) {
            var md = j.data && j.data.messages && j.data.messages[k];
            return { status: ok ? 'SENT' : 'FAILED', response: (ok ? (md ? md.status + ' ' + (md.id || '') : 'queued') : ('HTTP ' + code + ' ' + (j.message || body).toString().slice(0, 300))) };
          });
        } catch (e) { statuses = part.map(function () { return { status: 'FAILED', response: String(e.message || e).slice(0, 300) }; }); }
      }
      part.forEach(function (m, k) { results.push({ m: m, s: statuses[k] }); });
      if (!test && !outbox && i + 50 < send.length) Utilities.sleep(1500);
    }
    var logs = results.map(function (r) {
      return { id: r.m._logId || uid('WAL'), at: nowIso(), batch_id: batch, report: meta.report, mode: meta.mode + (meta.personal ? ':' + meta.personal : ''), target_name: r.m.target_name,
        target: r.m.target, is_group: r.m.is_group ? 'TRUE' : 'FALSE', chars: r.m.text.length, status: r.s.status, response: r.s.response, by: ctx.user.id };
    }).concat(msgs.filter(function (m) { return m.skip || !m.target; }).map(function (m) {
      return { id: uid('WAL'), at: nowIso(), batch_id: batch, report: meta.report, mode: meta.mode, target_name: m.target_name, target: '', is_group: 'FALSE', chars: (m.text || '').length, status: 'SKIPPED', response: m.skip || 'Tanpa target', by: ctx.user.id };
    }));
    DB.insertMany('wa_logs', logs);
    var sum = { batch_id: batch, test_mode: test, queued: logs.filter(function (l) { return l.status === 'QUEUED'; }).length, sent: logs.filter(function (l) { return l.status === 'SENT'; }).length, test: logs.filter(function (l) { return l.status === 'TEST'; }).length,
      failed: logs.filter(function (l) { return l.status === 'FAILED'; }).length, skipped: logs.filter(function (l) { return l.status === 'SKIPPED'; }).length };
    Audit.log(ctx, 'WA_SEND', 'wa_logs', batch, { meta: meta, summary: sum });
    return sum;
  }

  return {
    DAYS: DAYS, HARI: HARI, normPhone: normPhone, chunk: chunk,

    status: function (ctx) {
      Auth.require(ctx, 'wa.send');
      var t = props().getProperty('WABLAS_TOKEN');
      return { provider: provider(), configured: configured(), domain: Settings.get('wablas_domain', ''), token_set: !!t, token_hint: t ? '••••' + t.slice(-4) : '',
        secret_set: !!props().getProperty('WABLAS_SECRET'), app_url: appUrl() };
    },
    saveGateway: function (ctx, p) {
      Auth.require(ctx, 'sys.config');
      if (p.token) props().setProperty('WABLAS_TOKEN', String(p.token).trim());
      if (p.secret) props().setProperty('WABLAS_SECRET', String(p.secret).trim());
      if (p.clear) { props().deleteProperty('WABLAS_TOKEN'); props().deleteProperty('WABLAS_SECRET'); }
      var vals = {};
      if (p.provider) vals.wa_provider = p.provider;
      if (p.domain) { assert(/^https:\/\/[\w.-]+$/.test(String(p.domain).replace(/\/+$/, '')), 'Domain harus seperti https://pati.wablas.com'); vals.wa_provider_domain = ''; DB.update('system_settings', 'wablas_domain', { value: String(p.domain).replace(/\/+$/, ''), updated_by: ctx.user.id }); }
      if (p.provider) { assert(['WABLAS', 'TEST'].indexOf(p.provider) >= 0, 'Provider tidak valid.'); DB.update('system_settings', 'wa_provider', { value: p.provider, updated_by: ctx.user.id }); }
      if (p.app_url !== undefined) DB.update('system_settings', 'app_url', { value: String(p.app_url).trim(), updated_by: ctx.user.id });
      Audit.log(ctx, 'WA_GATEWAY_UPDATE', 'system_settings', 'wablas', { provider: p.provider, domain: p.domain, token_changed: !!p.token, secret_changed: !!p.secret, cleared: !!p.clear });
      return WA.status(ctx);
    },
    testSend: function (ctx, p) {
      Auth.require(ctx, 'wa.send');
      var target = p.is_group ? String(p.target).trim() : normPhone(p.target);
      assert(target, 'Nomor/ID grup wajib diisi.');
      return deliver(ctx, [{ target_name: 'Tes kirim', target: target, is_group: !!p.is_group, text: '✅ Tes kirim dari TDES (' + fmtDate(new Date(), 'dd MMM yyyy HH:mm') + ' WIB). Gateway WhatsApp berfungsi.' }], { report: 'TEST', mode: 'TEST' });
    },

    preview: function (ctx, p) {
      Auth.require(ctx, 'wa.send');
      var c = compose(ctx, p);
      return { program: c.program, total: c.messages.length, ready: c.messages.filter(function (m) { return !m.skip && m.target; }).length,
        messages: c.messages.slice(0, 300), test_mode: !configured() };
    },
    send: function (ctx, p) {
      Auth.require(ctx, 'wa.send');
      var c = compose(ctx, p);
      var off = Math.max(0, num(p.offset, 0)), lim = num(p.limit, 0);
      if (p.report === 'WEEKLY' && p.save_snapshot && p.mode !== 'PERSONAL' && off === 0) {
        try { Reports.weeklySave(ctx, { program_id: c.program.id, cutoff_date: p.cutoff_date, cutoff_time: p.cutoff_time, note: 'Otomatis saat kirim WhatsApp' }); } catch (e) { console.warn(e); }
      }
      if (lim > 0) {
        // pengiriman bertahap (untuk progress bar nyata di browser)
        var part = c.messages.slice(off, off + lim);
        var sum = part.length ? deliver(ctx, part, { report: p.report, mode: p.mode, personal: p.personal, batch_id: p.batch_id })
          : { batch_id: p.batch_id, test_mode: !configured(), sent: 0, test: 0, failed: 0, skipped: 0 };
        sum.total = c.messages.length; sum.next = off + lim < c.messages.length ? off + lim : null;
        return sum;
      }
      return deliver(ctx, c.messages, { report: p.report, mode: p.mode, personal: p.personal });
    },

    // ---------- Penerima ----------
    recipients: function (ctx) {
      Auth.require(ctx, 'wa.send');
      var areas = indexBy(DB.all('areas'), 'id');
      return DB.all('wa_recipients').map(function (r) { var c = DB.clean(r); c.scope = r.scope_type === 'ALL' ? 'Seluruh Area' : (areas[r.scope_id] || {}).name || r.scope_id; return c; })
        .sort(function (a, b) { return (a.scope + a.name).localeCompare(b.scope + b.name); });
    },
    saveRecipient: function (ctx, p) {
      Auth.require(ctx, 'wa.send');
      assert(p.name, 'Nama penerima wajib diisi.');
      assert(['GROUP', 'PERSONAL'].indexOf(p.type) >= 0, 'Tipe penerima tidak valid.');
      var target = p.type === 'GROUP' ? String(p.target || '').trim() : normPhone(p.target);
      assert(target, p.type === 'GROUP' ? 'ID grup WhatsApp wajib diisi.' : 'Nomor WhatsApp wajib diisi.');
      assert(['ALL', 'AREA'].indexOf(p.scope_type) >= 0, 'Scope tidak valid.');
      if (p.scope_type === 'AREA') assert(DB.get('areas', p.scope_id), 'Pilih area.');
      var data = { name: sanitizeText(p.name, 100), type: p.type, target: target, scope_type: p.scope_type, scope_id: p.scope_type === 'AREA' ? p.scope_id : '',
        purposes: (p.purposes && p.purposes.length ? p.purposes : ['WEEKLY', 'FINAL']).join(','), status: p.status || 'ACTIVE' };
      if (p.id) DB.update('wa_recipients', p.id, data); else { data.id = uid('WAR'); data.created_by = ctx.user.id; DB.insert('wa_recipients', data); }
      Audit.log(ctx, 'WA_RECIPIENT_SAVE', 'wa_recipients', p.id || data.id, data);
      return { ok: true };
    },
    deleteRecipient: function (ctx, p) {
      Auth.require(ctx, 'wa.send');
      DB.remove('wa_recipients', p.id);
      Audit.log(ctx, 'WA_RECIPIENT_DELETE', 'wa_recipients', p.id, '');
      return { ok: true };
    },

    // ---------- Jadwal otomatis ----------
    schedules: function (ctx) { Auth.require(ctx, 'wa.send'); return DB.all('wa_schedules').map(DB.clean); },
    saveSchedule: function (ctx, p) {
      Auth.require(ctx, 'wa.send');
      assert(['WEEKLY', 'FINAL', 'REMINDER'].indexOf(p.report) >= 0, 'Jenis laporan tidak valid.');
      assert(['ALL', 'AREA', 'PERSONAL_INCOMPLETE', 'PERSONAL_LEADER', 'PERSONAL_CUSTOM'].indexOf(p.mode) >= 0, 'Mode tidak valid.');
      assert(DAYS.concat(['DAILY']).indexOf(p.day) >= 0, 'Hari tidak valid.');
      assert(/^\d{2}:\d{2}$/.test(p.time || ''), 'Jam HH:mm.');
      var data = { name: sanitizeText(p.name || (p.report + ' ' + p.mode), 100), report: p.report, mode: p.mode, day: p.day, time: p.time, status: p.status || 'ACTIVE', save_snapshot: bool(p.save_snapshot) ? 'TRUE' : 'FALSE' };
      if (p.id) DB.update('wa_schedules', p.id, data); else { data.id = uid('WAS'); data.created_by = ctx.user.id; DB.insert('wa_schedules', data); }
      Audit.log(ctx, 'WA_SCHEDULE_SAVE', 'wa_schedules', p.id || data.id, data);
      return { ok: true };
    },
    deleteSchedule: function (ctx, p) { Auth.require(ctx, 'wa.send'); DB.remove('wa_schedules', p.id); Audit.log(ctx, 'WA_SCHEDULE_DELETE', 'wa_schedules', p.id, ''); return { ok: true }; },

    // ---------- Pengingat otomatis ----------
    reminderGet: function (ctx) {
      Auth.require(ctx, 'wa.send');
      var cfg = remCfg(), today = Utilities.formatDate(new Date(), TDES.TZ, 'yyyy-MM-dd');
      var progs = activePrograms().map(function (p) {
        var left = daysLeft(p, today);
        var next = cfg.days.filter(function (d) { return d <= left; }).sort(function (a, b) { return b - a; })[0];
        var hd = SelfLearning.programHeader(p);
        return { id: p.id, name: hd.name, end_date: hd.end_date, days_left: left, next_reminder: next === undefined ? null : { h: next, date: Utilities.formatDate(new Date(Date.parse(String(hd.end_date).slice(0, 10) + 'T00:00:00Z') - next * 86400000), 'UTC', 'yyyy-MM-dd') } };
      });
      var hist = {};
      DB.all('wa_logs').forEach(function (l) { if (l.report !== 'REMINDER_AUTO') return; var k = String(l.mode).replace(/:L$/, ''); hist[k] = hist[k] || { key: k, at: l.at, total: 0, ok: 0, failed: 0 }; hist[k].total++; if (l.status === 'FAILED') hist[k].failed++; else hist[k].ok++; if (l.at > hist[k].at) hist[k].at = l.at; });
      return { config: { enabled: cfg.enabled, days: cfg.days, time: cfg.time, leader: cfg.leader, template: cfg.template, default_template: REM_DEFAULT },
        programs: progs, history: Object.keys(hist).map(function (k) { return hist[k]; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }).slice(0, 30), test_mode: !configured() };
    },
    reminderSave: function (ctx, p) {
      Auth.require(ctx, 'wa.send');
      var days = String(p.days || '').split(/[ ,;]+/).map(function (x) { return parseInt(x, 10); }).filter(function (x) { return x >= 0 && x <= 31; });
      days = days.filter(function (x, i) { return days.indexOf(x) === i; }).sort(function (a, b) { return b - a; });
      assert(days.length, 'Isi minimal satu hari pengingat, mis. 7,3,1.');
      assert(/^([01]\d|2[0-3]):[0-5]\d$/.test(String(p.time || '')), 'Jam pengingat tidak valid (format HH:MM).');
      var tpl = String(p.template || '').trim();
      assert(!tpl || tpl.indexOf('{nama}') >= 0, 'Template wajib memuat {nama}.');
      assert(tpl.length <= 1200, 'Template terlalu panjang (maks 1.200 karakter).');
      setS('rem_enabled', p.enabled ? 'TRUE' : 'FALSE', ctx.user.id); setS('rem_days', days.join(','), ctx.user.id); setS('rem_time', p.time, ctx.user.id);
      setS('rem_leader', p.leader ? 'TRUE' : 'FALSE', ctx.user.id); setS('rem_template', tpl === REM_DEFAULT ? '' : tpl, ctx.user.id);
      Audit.log(ctx, 'WA_REMINDER_CONFIG', 'system_settings', 'rem', { enabled: !!p.enabled, days: days, time: p.time, leader: !!p.leader });
      return WA.reminderGet(ctx);
    },
    /** Pratinjau / kirim sekarang untuk program aktif (tanpa menunggu jadwal). */
    reminderPreview: function (ctx, p) {
      Auth.require(ctx, 'wa.send');
      var prog = DB.get('learning_programs', p.program_id);
      assert(prog && prog.status !== 'DELETED', 'Program tidak ditemukan.');
      var cfg = remCfg(); if (p.template) cfg.template = String(p.template);
      var today = Utilities.formatDate(new Date(), TDES.TZ, 'yyyy-MM-dd');
      var c = remCompose(prog, daysLeft(prog, today), cfg);
      return { program: c.head.name, days_left: c.left, incomplete: c.incomplete, no_phone: c.no_phone, ready: c.messages.length,
        members: c.messages.filter(function (m) { return !m.leader; }).length, leaders: c.messages.filter(function (m) { return m.leader; }).length,
        sample: c.messages.slice(0, 3).map(function (m) { return { to: m.target_name, text: m.text }; }), test_mode: !configured() };
    },
    reminderSendNow: function (ctx, p) {
      Auth.require(ctx, 'wa.send');
      var prog = DB.get('learning_programs', p.program_id);
      assert(prog && prog.status !== 'DELETED', 'Program tidak ditemukan.');
      assert(SelfLearning.programHeader(prog).status === 'ACTIVE', 'Pengingat hanya untuk program yang sedang aktif.');
      var today = Utilities.formatDate(new Date(), TDES.TZ, 'yyyy-MM-dd');
      var c = remCompose(prog, daysLeft(prog, today), remCfg(), ':MANUAL' + today.replace(/-/g, ''));
      var r = remDeliver(ctx, c);
      Audit.log(ctx, 'WA_REMINDER_MANUAL', 'learning_programs', prog.id, r);
      return r;
    },
    /** Kirim pengingat ke peserta yang DIPILIH di Monitoring Peserta (yang sudah selesai otomatis dilewati). */
    remindSelected: function (ctx, p) {
      Auth.require(ctx, 'wa.send');
      var prog = DB.get('learning_programs', p.program_id);
      assert(prog && prog.status !== 'DELETED', 'Program tidak ditemukan.');
      var ids = {}; (p.employee_ids || []).forEach(function (x) { ids[String(x)] = 1; });
      assert(Object.keys(ids).length, 'Pilih minimal satu peserta.');
      var cfg = remCfg(), today = Utilities.formatDate(new Date(), TDES.TZ, 'yyyy-MM-dd');
      var head = programHeader_(prog), left = daysLeft(prog, today);
      var st = SelfLearning.computeState(prog.id);
      var msgs = [], done = 0, noPhone = 0;
      st.rows.forEach(function (r) {
        if (!ids[r.employee_id]) return;
        if (r.status === 'COMPLETED') { done++; return; }
        var ph = normPhone((DB.get('employees', r.employee_id) || {}).phone);
        if (!ph) { noPhone++; return; }
        msgs.push({ target_name: r.name + ' (' + r.outlet + ')', target: ph, is_group: false, text: remText(cfg.template, r, head, left), employee_id: r.employee_id });
      });
      var res = msgs.length ? deliver(ctx, msgs, { report: 'REMINDER_AUTO', mode: 'AUTO:' + prog.id + ':PILIH' + Utilities.formatDate(new Date(), TDES.TZ, 'yyyyMMddHHmm') }) : { sent: 0, test: 0, failed: 0, queued: 0 };
      Audit.log(ctx, 'WA_REMINDER_SELECTED', 'learning_programs', prog.id, { selected: Object.keys(ids).length, messages: msgs.length });
      return { messages: msgs.length, already_done: done, no_phone: noPhone, sent: res.sent || 0, queued: res.queued || 0, test: res.test || 0, failed: res.failed || 0, batch_id: res.batch_id };
    },

    /** Dipanggil cron tiap jam: kirim pengingat H-x yang jatuh tempo (sekali per peserta per H). */
    runReminders: function (now) {
      var cfg = remCfg(); if (!cfg.enabled) return [];
      var today = Utilities.formatDate(now, TDES.TZ, 'yyyy-MM-dd'), hm = Utilities.formatDate(now, TDES.TZ, 'HH:mm');
      if (hm < cfg.time) return [];
      var out = [], ctx = SYSTEM_CTX();
      activePrograms().forEach(function (prog) {
        var left = daysLeft(prog, today);
        if (cfg.days.indexOf(left) < 0) return;
        var c = remCompose(prog, left, cfg);
        if (!c.messages.length) return;
        var r = remDeliver(ctx, c);
        out.push('Pengingat H-' + left + ' ' + prog.name + ': ' + r.members + ' peserta, ' + r.leaders + ' leader (' + (r.queued + r.sent) + ' dikirim, ' + r.test + ' uji)');
      });
      return out;
    },

    logs: function (ctx, p) {
      Auth.require(ctx, 'wa.send');
      return DB.all('wa_logs').slice(-1500).reverse().map(DB.clean);
    },

    /** Dipanggil cron: jalankan jadwal yang jatuh tempo (sekali per hari per jadwal). */
    runDue: function (now) {
      var ctx = SYSTEM_CTX();
      var today = Utilities.formatDate(now, TDES.TZ, 'yyyy-MM-dd');
      var dow = DAYS[Number(Utilities.formatDate(now, TDES.TZ, 'u')) % 7];
      var hm = Utilities.formatDate(now, TDES.TZ, 'HH:mm');
      var out = [];
      DB.all('wa_schedules').forEach(function (s) {
        if (s.status !== 'ACTIVE') return;
        if (s.day !== 'DAILY' && s.day !== dow) return;
        if (hm < s.time) return;
        if (String(s.last_run).slice(0, 10) === today) return;
        var prog = Reports._resolveProgram({});
        var res;
        try {
          if (!prog) throw new Error('Tidak ada program aktif.');
          var h = SelfLearning.programHeader(prog);
          if (h.status !== 'ACTIVE' && s.report !== 'FINAL') throw new Error('Program tidak aktif (' + h.status + ').');
          var p = { report: s.report, program_id: prog.id, cutoff_date: today, cutoff_time: s.time, save_snapshot: bool(s.save_snapshot) };
          if (s.mode.indexOf('PERSONAL_') === 0) { p.mode = 'PERSONAL'; p.personal = s.mode.replace('PERSONAL_', ''); } else p.mode = s.mode;
          res = WA.send(ctx, p);
          res = 'Terkirim ' + res.sent + ', uji ' + res.test + ', gagal ' + res.failed + ', dilewati ' + res.skipped;
        } catch (e) { res = 'Tidak dijalankan: ' + (e.message || e); }
        DB.update('wa_schedules', s.id, { last_run: nowIso(), last_result: String(res).slice(0, 300) });
        out.push(s.name + ': ' + res);
      });
      return out;
    }
  };
})();

// ===== 13_PiqExport.gs =====
/**
 * 13_PiqExport.gs — Export workbook berformat PIQ Kabobs (Summary + satu sheet per Area Manager),
 * mengikuti struktur laporan yang selama ini dipakai, dengan perbaikan tampilan & konsistensi.
 */
var PiqExport = (function () {
  var C = { head: '#383838', headTxt: '#FFFFFF', title: '#FFF2CC', sep: '#000000', A: '#47AF48', B: '#FDC90A', C: '#D82C27', light: '#F5F6F8', green: '#E9F6E9' };
  var STL = { DONE: 'Done', IN_PROGRESS: 'Proses', NOT_STARTED: 'Belum', OVERDUE: 'Overdue' };

  function gradeColor(g) { return C[g] || '#FFFFFF'; }

  /** Model data seragam untuk FINAL (nilai) dan WEEKLY (progres). */
  function buildModel(ctx, p) {
    var m = { mode: p.mode === 'WEEKLY' ? 'WEEKLY' : 'FINAL' };
    if (m.mode === 'WEEKLY') {
      var w = p.snapshot_id ? Reports.weeklyGet(ctx, p.snapshot_id) : Reports.weeklyGenerate(ctx, p.filters || {});
      var prog = DB.get('learning_programs', w.program.id);
      m.title = 'Weekly Progress PIQ Self Learning — ' + w.program.name;
      m.subtitle = 'Cut-off ' + fmtDate(w.cutoff_at, 'dd MMM yyyy HH:mm') + ' WIB';
      m.slots = SelfLearning.activeSlots(prog.id).map(function (x) { return { slot: x.slot, name: (DB.get('learning_materials', x.material_id) || {}).name || SLOT_LABEL[x.slot] }; });
      m.employees = w.detail.map(function (r) {
        var cells = {};
        m.slots.forEach(function (s) { var x = r.m[s.slot]; cells[s.slot] = !x ? 'N/A' : x.st === 'DONE' ? (x.sc === null || x.sc === undefined ? 'Done' : x.sc) : STL[x.st]; });
        return { am: r.am || r.area, area: r.area, outlet: r.outlet, outlet_id: r.outlet_id, name: r.name, id: r.employee_id, category: r.category, cells: cells, indiv: r.pct, status: r.status };
      });
      m.outlets = w.outletReport.map(function (o) { return { area: o.area, outlet: o.outlet, outlet_id: o.outlet_id, am: amOf(o.outlet_id, o.area), participants: o.participants, done: o.completed, completion: o.pct, status: o.done ? 'Completed' : 'Incomplete' }; });
      m.summary = { pct: w.summary.employee_completion_rate, total_outlets: w.summary.total_outlets, done: w.summary.outlets_done };
      return m;
    }
    var r;
    if (p.report_id) r = Reports.finalGet(ctx, p.report_id);
    else {
      var prog2 = DB.get('learning_programs', p.program_id);
      assert(prog2, 'Program tidak ditemukan.');
      r = Reports._computePiq(ctx, prog2, Reports._scoringRules());
      r.program = r.header; r.status = 'PREVIEW';
    }
    m.title = 'Summary PIQ — ' + r.program.name;
    m.subtitle = (r.status === 'FINALIZED' ? 'Final' : r.status === 'PREVIEW' ? 'Preview (belum digenerate)' : 'Status ' + r.status) + (r.id ? ' · ' + r.id : '');
    m.slots = (r.slots || []).map(function (x) { return { slot: x.slot, name: x.material_name || x.label }; });
    m.employees = r.employees.map(function (e) {
      var cells = {};
      m.slots.forEach(function (s) { var v = (e.material_scores || {})[s.slot]; cells[s.slot] = v === null || v === undefined ? '' : v; });
      return { am: e.am || e.area, area: e.area, outlet: e.outlet, outlet_id: e.outlet_id, name: e.name, id: e.employee_id, category: e.category, cells: cells, indiv: e.individual_score, status: e.status };
    });
    m.outlets = r.outlets.map(function (o) { return { area: o.area, outlet: o.outlet, outlet_id: o.outlet_id, am: o.am || amOf(o.outlet_id, o.area), total: o.total_score, avg: o.outlet_score, grade: o.final_grade, completion: o.completion_pct, participants: o.participants }; });
    var s = r.summary;
    m.summary = { pct: s.outlet_completion_rate, total_outlets: s.total_outlets, done: s.outlets_done };
    return m;
  }
  function amOf(outletId, area) { var o = DB.get('outlets', outletId); return (o && o.manager_name) || area || ''; }

  function groups(m) {
    var byAm = groupBy(m.employees, function (e) { return e.am || '(tanpa AM)'; });
    return Object.keys(byAm).sort().map(function (am) {
      var rows = byAm[am];
      var areas = {}; rows.forEach(function (r) { areas[r.area] = true; });
      var byOut = groupBy(rows, function (r) { return r.outlet_id; });
      return { am: am, area: Object.keys(areas).join(', '), outlets: Object.keys(byOut).map(function (oid) {
        var o = m.outlets.filter(function (x) { return x.outlet_id === oid; })[0] || {};
        return { outlet: byOut[oid][0].outlet, info: o, rows: byOut[oid].sort(function (a, b) { return (a.category === 'LEADER' ? 0 : 1) - (b.category === 'LEADER' ? 0 : 1) || a.name.localeCompare(b.name); }) };
      }).sort(function (a, b) { return a.outlet.localeCompare(b.outlet); }) };
    });
  }

  function writeSummary(sh, m) {
    var fin = m.mode === 'FINAL';
    var hdr = fin ? ['AREA', 'OUTLET', 'AREA MANAGER', 'NILAI TOTAL RATA-RATA CREW', 'NILAI RATA-RATA OUTLET', 'COMPLETION %', 'FINAL SCORE']
      : ['AREA', 'OUTLET', 'AREA MANAGER', 'PESERTA', 'SELESAI', 'COMPLETION %', 'STATUS'];
    var W = hdr.length;
    sh.getRange(1, 1, 1, W).merge().setValue(m.title).setFontSize(14).setFontWeight('bold').setFontColor('#FFFFFF').setBackground(C.head);
    sh.getRange(2, 1, 1, W).merge().setValue(m.subtitle).setFontColor('#5F656D');
    sh.getRange(3, 1, 2, 4).setValues([[fin ? 'Outlet Completion' : 'Completion Peserta', '', 'Total Outlet', 'Done'], [m.summary.pct / 100, '', m.summary.total_outlets, m.summary.done]]);
    sh.getRange(3, 5, 2, 1).setValues([['In Progress'], [m.summary.total_outlets - m.summary.done]]);
    sh.getRange(3, 1, 1, 5).setFontWeight('bold').setBackground(C.head).setFontColor('#FFFFFF');
    sh.getRange(4, 1).setNumberFormat('0.00%');
    sh.getRange(4, 1, 1, 5).setFontSize(13).setFontWeight('bold').setHorizontalAlignment('center').setBackground(C.green);
    var outs = m.outlets.slice().sort(function (a, b) { return (a.area + a.outlet).localeCompare(b.area + b.outlet); });
    var rows = outs.map(function (o) {
      return fin ? [o.area, o.outlet, o.am, o.total === null || o.total === undefined ? '' : o.total, o.avg === null ? '' : o.avg, (o.completion || 0) / 100, o.grade || '']
        : [o.area, o.outlet, o.am, o.participants, o.done, (o.completion || 0) / 100, o.status];
    });
    sh.getRange(6, 1, 1, W).setValues([hdr]).setFontWeight('bold').setBackground(C.head).setFontColor('#FFFFFF').setHorizontalAlignment('center').setWrap(true);
    if (rows.length) {
      sh.getRange(7, 1, rows.length, W).setValues(rows).setBorder(true, true, true, true, true, true, '#D0D0D0', SpreadsheetApp.BorderStyle.SOLID);
      sh.getRange(7, 4, rows.length, fin ? 2 : 2).setNumberFormat(fin ? '0.00' : '0').setHorizontalAlignment('center');
      sh.getRange(7, 6, rows.length, 1).setNumberFormat('0.0%').setHorizontalAlignment('center');
      var bg = rows.map(function (r) { var v = r[W - 1]; return [fin ? gradeColor(v) : (v === 'Completed' ? C.A : C.B)]; });
      var fc = rows.map(function (r) { var v = r[W - 1]; return [fin ? (v === 'B' ? '#383838' : '#FFFFFF') : (v === 'Completed' ? '#FFFFFF' : '#383838')]; });
      sh.getRange(7, W, rows.length, 1).setBackgrounds(bg).setFontColors(fc).setFontWeight('bold').setHorizontalAlignment('center');
    }
    sh.setFrozenRows(6);
    [130, 240, 180, 150, 150, 120, 110].forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
  }

  function writeAm(sh, g, m) {
    var fin = m.mode === 'FINAL';
    var mats = m.slots.map(function (s) { return s.name; });
    var tail = fin ? ['NILAI RATA-RATA CREW', 'NILAI TOTAL RATA-RATA CREW', 'NILAI RATA-RATA OUTLET'] : ['PROGRESS', 'SELESAI / PESERTA', 'COMPLETION OUTLET'];
    var W = 3 + mats.length + 3;
    sh.getRange(1, 1, 2, 3).merge().setValue(g.am + ' (' + g.area + ')').setFontSize(14).setFontWeight('bold').setBackground(C.title).setVerticalAlignment('middle').setHorizontalAlignment('center');
    sh.getRange(1, 4, 1, mats.length).merge().setValue(fin ? 'NILAI' : 'STATUS / NILAI').setFontWeight('bold').setBackground(C.title).setHorizontalAlignment('center');
    sh.getRange(1, 4 + mats.length, 1, 3).merge().setBackground(C.green);
    sh.getRange(2, 4, 1, W - 3).setValues([mats.map(function (x) { return x.toUpperCase(); }).concat(tail)]).setFontWeight('bold').setWrap(true).setHorizontalAlignment('center').setVerticalAlignment('middle')
      .setBackground(C.title);
    sh.getRange(2, 4 + mats.length, 1, 3).setBackground(C.green);
    var out = [], bgs = [], row = 3, seps = [];
    g.outlets.forEach(function (o) {
      o.rows.forEach(function (e, i) {
        var r = [o.outlet, e.name + (e.category === 'LEADER' ? ' (Leader)' : ''), e.id];
        m.slots.forEach(function (s) { r.push(e.cells[s.slot] === undefined ? '' : e.cells[s.slot]); });
        if (fin) r.push(e.indiv === null || e.indiv === undefined ? '' : e.indiv, i === 0 ? (o.info.total === undefined ? '' : o.info.total) : '', i === 0 ? (o.info.avg === null || o.info.avg === undefined ? '' : o.info.avg) : '');
        else r.push((e.indiv || 0) / 100, i === 0 ? (o.info.done + ' / ' + o.info.participants) : '', i === 0 ? (o.info.completion || 0) / 100 : '');
        out.push(r);
        bgs.push(r.map(function (v, k) { return k >= 3 && k < 3 + mats.length ? (v === 'N/A' ? C.light : v === 'Belum' || v === 'Overdue' ? '#FDECEA' : v === 'Proses' ? '#FFF6D6' : '#FFFFFF') : '#FFFFFF'; }));
        row++;
      });
      out.push(new Array(W).fill('')); bgs.push(new Array(W).fill(C.sep)); seps.push(row); row++;
    });
    if (out.length) {
      sh.getRange(3, 1, out.length, W).setValues(out).setBackgrounds(bgs).setFontSize(10);
      sh.getRange(3, 3, out.length, W - 2).setHorizontalAlignment('center');
      if (fin) sh.getRange(3, W - 2, out.length, 3).setNumberFormat('0.00');
      else { sh.getRange(3, W - 2, out.length, 1).setNumberFormat('0%'); sh.getRange(3, W, out.length, 1).setNumberFormat('0.0%'); }
      seps.forEach(function (r) { sh.setRowHeight(r, 6); });
    }
    sh.setFrozenRows(2);
    sh.setColumnWidth(1, 210); sh.setColumnWidth(2, 200); sh.setColumnWidth(3, 70);
    for (var c = 4; c <= W; c++) sh.setColumnWidth(c, 110);
    sh.setRowHeight(2, 48);
  }

  return {
    /** Buat Google Sheet berformat PIQ (tersimpan di folder Exports) dan kembalikan .xlsx. */
    workbook: function (ctx, p) {
      if (p.mode === 'WEEKLY') Auth.require(ctx, 'sl.monitor'); else Auth.require(ctx, 'sl.final');
      var m = buildModel(ctx, p);
      var gs = groups(m);
      var name = (m.mode === 'WEEKLY' ? 'WEEKLY PIQ ' : 'SUMMARY PIQ ') + m.title.split('— ')[1] + ' ' + Utilities.formatDate(new Date(), TDES.TZ, 'yyyy-MM-dd HHmm');
      var ss = SheetRecorder.create(name);
      var first = ss.getSheets()[0];
      first.setName('Summary');
      writeSummary(first, m);
      var used = {};
      gs.forEach(function (g) {
        var nm = String(g.am).split(/[\s,]+/)[0].slice(0, 25) || 'AM';
        var n2 = nm, k = 2; while (used[n2]) n2 = nm + ' ' + (k++);
        used[n2] = true;
        writeAm(ss.insertSheet(n2), g, m);
      });
      Audit.log(ctx, 'PIQ_WORKBOOK_EXPORT', 'exports', '', { mode: m.mode, title: m.title });
      return { workbook: ss.toJSON(), name: name.replace(/[^\w\- ]+/g, '').replace(/\s+/g, '_') + '.xlsx' };
    },
    _buildModel: buildModel, _groups: groups
  };
})();

// ===== 14_SheetRecorder.gs =====
/**
 * 14_SheetRecorder.gs — pengganti SpreadsheetApp untuk export workbook PIQ.
 * Merekam nilai + gaya sel (warna, tebal, format angka, merge, lebar kolom) dengan API yang sama
 * seperti SpreadsheetApp, lalu toJSON() → dirender menjadi .xlsx bergaya di browser.
 */
var SheetRecorder = (function () {
  function Sheet(name) {
    this.name = name; this.cells = {}; this.merges = []; this.cols = {}; this.rows = {}; this.frozen = 0;
  }
  Sheet.prototype.cell = function (r, c) {
    var k = r + ',' + c;
    return this.cells[k] || (this.cells[k] = { r: r, c: c });
  };
  Sheet.prototype.getRange = function (r, c, nr, nc) { return new Range(this, r, c, nr || 1, nc || 1); };
  Sheet.prototype.setName = function (n) { this.name = n; return this; };
  Sheet.prototype.getName = function () { return this.name; };
  Sheet.prototype.setFrozenRows = function (n) { this.frozen = n; return this; };
  Sheet.prototype.setColumnWidth = function (c, w) { this.cols[c] = w; return this; };
  Sheet.prototype.setRowHeight = function (r, h) { this.rows[r] = h; return this; };

  function Range(sh, r, c, nr, nc) { this.sh = sh; this.r = r; this.c = c; this.nr = nr; this.nc = nc; }
  Range.prototype.each = function (fn) {
    for (var i = 0; i < this.nr; i++) for (var j = 0; j < this.nc; j++) fn(this.sh.cell(this.r + i, this.c + j), i, j);
    return this;
  };
  function grid(v, i, j) { return Array.isArray(v) ? (v[i] || [])[j] : v; }
  Range.prototype.setValue = function (v) { this.sh.cell(this.r, this.c).v = v; return this; };
  Range.prototype.setValues = function (vals) { return this.each(function (x, i, j) { x.v = vals[i][j]; }); };
  Range.prototype.merge = function () { this.sh.merges.push([this.r, this.c, this.nr, this.nc]); return this; };
  Range.prototype.setFontSize = function (n) { return this.each(function (x) { x.sz = n; }); };
  Range.prototype.setFontWeight = function (w) { return this.each(function (x) { x.b = w === 'bold'; }); };
  Range.prototype.setFontColor = function (col) { return this.each(function (x) { x.fc = col; }); };
  Range.prototype.setFontColors = function (g) { return this.each(function (x, i, j) { x.fc = grid(g, i, j); }); };
  Range.prototype.setBackground = function (col) { return this.each(function (x) { x.bg = col; }); };
  Range.prototype.setBackgrounds = function (g) { return this.each(function (x, i, j) { x.bg = grid(g, i, j); }); };
  Range.prototype.setNumberFormat = function (f) { return this.each(function (x) { x.nf = f; }); };
  Range.prototype.setHorizontalAlignment = function (a) { return this.each(function (x) { x.ha = a; }); };
  Range.prototype.setVerticalAlignment = function (a) { return this.each(function (x) { x.va = a; }); };
  Range.prototype.setWrap = function (w) { return this.each(function (x) { x.wr = !!w; }); };
  Range.prototype.setBorder = function () { var col = arguments[6] || '#D0D0D0'; return this.each(function (x) { x.bd = col; }); };

  function Book(name) { this.name = name; this.sheets = [new Sheet('Sheet1')]; }
  Book.prototype.getSheets = function () { return this.sheets; };
  Book.prototype.insertSheet = function (n) { var s = new Sheet(n); this.sheets.push(s); return s; };
  Book.prototype.getId = function () { return ''; };
  Book.prototype.getUrl = function () { return ''; };
  Book.prototype.toJSON = function () {
    return { name: this.name, sheets: this.sheets.map(function (s) {
      return { name: s.name, frozen: s.frozen, cols: s.cols, rows: s.rows, merges: s.merges,
        cells: Object.keys(s.cells).map(function (k) { return s.cells[k]; }) };
    }) };
  };
  return { create: function (name) { return new Book(name); } };
})();

// ===== 15_Supabase.gs =====
/**
 * 15_Supabase.gs — bagian khusus platform Supabase:
 *  - Files   : file materi di Supabase Storage, file laporan di tabel report_files
 *  - Uploads : persiapan upload langsung browser → Storage (progress bar nyata)
 *  - systemSeed / systemCron : dipanggil server (setup & jadwal WhatsApp)
 */
var Files = {
  MAX_BYTES: 50 * 1024 * 1024,
  /** Hapus file dari Storage setelah transaksi berhasil (materi yang dihapus). */
  removeStorage: function (paths) {
    if (typeof REQ !== 'undefined' && REQ && paths && paths.length) REQ.after.push({ deleteStorage: paths.filter(function (x) { return /^u\//.test(String(x)) && String(x).indexOf('..') < 0; }) });
  },
  safeName: function (n) {
    return String(n || 'file').replace(/[^\w.\- ]+/g, '_').replace(/\s+/g, '_').slice(-120) || 'file';
  },
  /** File kecil yang dikirim sebagai base64 → diunggah ke Storage oleh server setelah validasi. */
  saveBase64: function (folderKey, name, mime, base64, ctx) {
    var approx = Math.floor(String(base64 || '').length * 3 / 4);
    assert(approx <= Files.MAX_BYTES, 'Ukuran file maksimal 50 MB (batas paket Supabase Free). Kompres video terlebih dahulu.');
    var path = 'u/' + (ctx && ctx.user ? ctx.user.id : 'system') + '/' + Date.now().toString(36) + '-' + Files.safeName(name);
    if (typeof REQ !== 'undefined' && REQ) REQ.storageUploads.push({ path: path, base64: base64, mime: mime || 'application/octet-stream' });
    else if (typeof STORAGE !== 'undefined') STORAGE.put(path, base64, mime);
    return { getId: function () { return ''; }, path: path };
  },
  saveText: function (folderKey, name, text) {
    var r = DB.insert('report_files', { id: uid('RPF'), name: name, content: text });
    return r.id;
  },
  readText: function (id) {
    var r = DB.get('report_files', id);
    assert(r, 'File laporan tidak ditemukan.');
    return r.content;
  },
  driveIdFromUrl: function (url) {
    var m = String(url || '').match(/\/d\/([a-zA-Z0-9_-]{20,})/) || String(url || '').match(/[?&]id=([a-zA-Z0-9_-]{20,})/);
    return m ? m[1] : '';
  }
};

var Uploads = {
  /** Validasi & siapkan lokasi file; URL upload bertanda tangan ditambahkan server. */
  prepare: function (ctx, p) {
    Auth.require(ctx, 'sl.content');
    var size = num(p.size);
    var maxMb = Settings.num('max_upload_mb', 50);
    assert(p.name && size > 0, 'File tidak valid.');
    assert(PROTECTED_EXT.test(String(p.name)), 'Jenis file tidak didukung. Unggah PDF, video (MP4/WEBM/MOV), atau gambar (PNG/JPG). PPT/Word: simpan sebagai PDF dulu.');
    assert(size <= Math.min(maxMb, 50) * 1024 * 1024,
      'Ukuran file ' + (size / 1048576).toFixed(1) + ' MB melebihi batas ' + Math.min(maxMb, 50) + ' MB (paket Supabase Free). Kompres video (mis. 720p) lalu unggah ulang.');
    var path = 'u/' + ctx.user.id + '/' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36) + '-' + Files.safeName(p.name);
    return { path: path, bucket: 'materials', need_signed_upload: true, max_mb: Math.min(maxMb, 50) };
  }
};

/** Isi/lengkapi data awal (idempotent). Dipanggil oleh server setelah deploy. */
function systemSeed() {
  seed_();
  DB.commit();
  return 'seed OK';
}

/** Jadwal tiap jam (dipanggil TDES Sync Agent): kirim laporan WhatsApp terjadwal. */
/**
 * Setelah sinkron Bank Data: karyawan baru / aktif kembali / naik jabatan otomatis masuk program Self Learning yang
 * sedang berjalan; yang resign keluar dari perhitungan. Detailnya dicatat ke log sinkron (import_logs).
 */
function systemEnroll(p) {
  var res = SelfLearning.refreshActiveParticipantPlacement() || [];
  var id = p && p.import_log_id;
  var lg = id ? DB.get('import_logs', id) : null;
  if (lg) { var d = jparse(lg.detail, {}); d.enrolled = res; DB.update('import_logs', id, { detail: JSON.stringify(d) }); }
  if (res.length) Audit.log({ user: { id: 'SYSTEM' } }, 'PROGRAM_AUTO_ENROLL', 'self_learning_participants', id || '', res.map(function (x) { return { program: x.program, added: x.added.length, removed: x.removed.length }; }));
  DB.commit();
  return { enrolled: res };
}

function systemCron() {
  var out = [];
  try { var en = systemEnroll({}).enrolled; if (en.length) out.push('peserta baru: ' + en.map(function (x) { return x.program + ' +' + x.added.length; }).join(', ')); } catch (e) { out.push('enroll gagal: ' + e.message); }
  try { out = out.concat(WA.runDue(new Date())); } catch (e) { out.push('wa gagal: ' + e.message); }
  try { out = out.concat(WA.runReminders(new Date())); } catch (e) { out.push('pengingat gagal: ' + e.message); }
  DB.commit();
  return out;
}

/**
 * Backup data: seluruh tabel (tanpa kolom rahasia: password, token, kunci).
 * Dipakai tombol "Unduh Backup" (admin) dan backup mingguan otomatis oleh TDES Sync Agent.
 */
var BACKUP = {
  SKIP_TABLES: { app_properties: 1, report_files: 1 },
  SKIP_COLS: { users: { password_hash: 1, password_salt: 1, auth_id: 1 } },
  tables: function () { return Object.keys(SCHEMA).filter(function (t) { return !BACKUP.SKIP_TABLES[t]; }).sort(); },
  dump: function (onlyTables) {
    var out = {}, counts = {};
    (onlyTables || BACKUP.tables()).forEach(function (t) {
      if (BACKUP.SKIP_TABLES[t] || !SCHEMA[t]) return;
      var skip = BACKUP.SKIP_COLS[t] || {};
      var cols = SCHEMA[t].filter(function (c) { return !skip[c]; });
      var rows = DB.all(t).map(function (r) { return cols.map(function (c) { var v = r[c]; return v === undefined || v === null ? '' : (typeof v === 'object' ? JSON.stringify(v) : v); }); });
      out[t] = { columns: cols, rows: rows }; counts[t] = rows.length;
    });
    return { app: 'TDES', version: TDES.VERSION, generated_at: nowIso(), counts: counts, tables: out };
  }
};
var Backup = {
  info: function (ctx) {
    Auth.require(ctx, 'sys.config');
    return { tables: BACKUP.tables(), last_auto: Settings.get('backup_last', ''), last_auto_file: Settings.get('backup_last_file', ''), last_manual: Settings.get('backup_last_manual', '') };
  },
  /** Unduhan bertahap per kelompok tabel → progress bar nyata di browser. */
  download: function (ctx, p) {
    Auth.require(ctx, 'sys.config');
    var all = BACKUP.tables();
    var part = (p.tables && p.tables.length ? p.tables : all).filter(function (t) { return all.indexOf(t) >= 0; });
    var d = BACKUP.dump(part);
    if (p.last) {
      var k = 'backup_last_manual', v = nowIso() + ' · ' + (ctx.user.name || ctx.user.username);
      if (DB.get('system_settings', k)) DB.update('system_settings', k, { value: v }); else DB.insert('system_settings', { id: k, value: v, group: 'backup', description: 'Backup manual terakhir' });
      Audit.log(ctx, 'BACKUP_DOWNLOAD', 'system', 'backup', { tables: all.length });
    }
    return d;
  }
};
function systemBackup() { return BACKUP.dump(); }
function systemBackupDone(p) {
  var set = function (k, v) { if (DB.get('system_settings', k)) DB.update('system_settings', k, { value: v }); else DB.insert('system_settings', { id: k, value: v, group: 'backup', description: 'Backup otomatis' }); };
  set('backup_last', nowIso()); set('backup_last_file', String((p && p.file) || '').slice(0, 300));
  DB.commit();
  return { ok: true };
}


/**
 * Tombol "Sinkron sekarang" di TDES → menjalankan TDES Sync Agent (Apps Script Web App) yang membaca
 * sheet DATA CREW ALL TEAM lalu mengirimkannya ke sync-bank-data. Dipanggil setelah transaksi (REQ.after).
 */
var AgentSync = {
  url: function () { return Settings.get('sync_agent_url', '') || ''; },
  start: function (ctx) {
    assert(Auth.can(ctx, 'emp.import') || Auth.can(ctx, 'emp.manage'), 'Akses ditolak.');
    var url = AgentSync.url();
    if (!url) return { need_setup: true };
    REQ.after.push({ agentSync: url, by: ctx.user.name || ctx.user.username });
    return { started: true };
  },
  saveUrl: function (ctx, p) {
    Auth.require(ctx, 'sys.config');
    var u = String(p.url || '').trim();
    assert(/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u), 'URL Web App tidak valid. Contoh: https://script.google.com/macros/s/AKfy…/exec');
    setAgentUrl_(u);
    Audit.log(ctx, 'BANK_SYNC_AGENT_URL', 'system_settings', 'sync_agent_url', { url: u });
    return { ok: true };
  }
};
function setAgentUrl_(u) {
  if (DB.get('system_settings', 'sync_agent_url')) DB.update('system_settings', 'sync_agent_url', { value: u });
  else DB.insert('system_settings', { id: 'sync_agent_url', value: u, group: 'sync', description: 'URL Web App TDES Sync Agent' });
}
function systemAgentUrl(p) {
  var u = String((p && p.url) || '').trim();
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u)) throw new Error('URL Web App tidak valid (harus berakhiran /exec).');
  setAgentUrl_(u);
  DB.commit();
  return { ok: true };
}

  return { api: api, routes: API, DB: DB, systemSeed: systemSeed, systemCron: systemCron, systemEnroll: systemEnroll, systemBackup: systemBackup, systemBackupDone: systemBackupDone, systemAgentUrl: systemAgentUrl, buildSqlBatches: buildSqlBatches, TDES: TDES, SCHEMA: SCHEMA };
}
