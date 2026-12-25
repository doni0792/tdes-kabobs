# TDES × Supabase — Panduan Lengkap (v2.4)

TDES sekarang berjalan penuh di **Supabase** (database, login, file materi, server) dan **GitHub Pages** (tampilan web).
Semua fitur versi Apps Script ikut pindah: PIQ Self Learning, Learning Library, Post-Test (anti-cheat & diskualifikasi),
dashboard & tracker, Weekly Report, PIQ Final (A/B/C), workbook per Area Manager, WhatsApp Report Center (Wablas),
Employee Master, User & Role, Audit Log, Learning History, dan modul Coming Soon.

## Yang baru di v2.4
**Pengingat otomatis ke peserta** — WhatsApp Report Center › *Pengingat Peserta*: aktifkan, isi hari (mis. `7, 3, 1` = H-7, H-3, H-1
sebelum batas), jam kirim, dan isi pesan (kode `{nama}`, `{sisa_hari}`, `{belum}`, `{link}`, dll. terisi otomatis). Hanya peserta yang
belum selesai yang dikirimi, satu kali per peserta per H. Opsional ringkasan tim ke Store Leader. Ada tombol *Kirim sekarang*.

**Analisis Soal** — Bank Materi & Soal › buka post-test › *Analisis Soal*: % benar tiap soal, tingkat (Mudah/Sedang/Sulit), daya beda,
jawaban salah terbanyak, dan catatan soal yang perlu ditinjau. Bisa difilter per program / percobaan pertama, ekspor Excel.

**Badge & sertifikat** — Profil peserta menampilkan 5 badge (Langkah Pertama, Bintang A, Nilai Sempurna, Tepat Waktu, Konsisten Juara)
dan sertifikat digital untuk program **Grade A** setelah program berakhir (unduh PDF). Nomor sertifikat bisa dicek keasliannya di
Laporan Final PIQ › *Cek Sertifikat*.

**Backup data** — System Settings › *Backup Data* › **Unduh Backup (Excel)** kapan saja. Backup mingguan otomatis: ganti Code.gs di
TDES Sync Agent dengan versi baru, lalu jalankan `pasangOtomatis` sekali → setiap Minggu ±23:00 WIB data disalin ke folder
*TDES Backup* di Google Drive (8 salinan terakhir). Password & token WhatsApp tidak ikut dibackup.

## Yang baru di v2.2
**Menu tanpa fungsi ganda.** PIQ Self Learning sekarang berisi: *Dashboard · Program Bulanan · Monitoring Peserta ·
Laporan Mingguan · Laporan Final PIQ · Bank Materi & Soal*.
- *Learning Materials*, *Learning Content Library*, *Post-Test Management*, dan *Learning Assessment* (4 menu untuk 2 halaman yang sama)
  digabung menjadi **Bank Materi & Soal** (tab Materi · Post-Test · Hasil & Import Nilai). Materi & soal baru hanya dibuat lewat **Buat Program Bulanan**.
- *Learning History* hanya ada satu (grup Employee Development); *Enterprise Reports* (katalog tautan ke laporan yang sama) dihapus.
- Admin yang punya *Employee Master* tidak lagi melihat *Employee Directory* (isinya sama).
- Revisi materi program aktif kini bisa langsung mengunggah file soal baru (tanpa membuka menu lain).

**Hapus program.** Detail program → **Hapus Program** (untuk Draft, Aktif, Terjadwal, maupun Closed). Wajib mengetik ulang nama
program; program hilang dari daftar, dashboard, laporan, WhatsApp, dan halaman peserta; tercatat di Audit Log.

**Tampilan baru sesuai brand Kabobs Premium Kebab.** Logo resmi resolusi tinggi, palet Merah #D82C27 · Charcoal #383838 ·
Hijau #47AF48 · Kuning #FDC90A, landing page baru, dashboard, halaman peserta di HP, dan seluruh halaman admin.
Semua judul halaman memakai bahasa Indonesia yang sama dengan menu.

## Yang baru di v2.11 — Detail sinkron, peserta baru otomatis, alur nilai lebih ringkas

- **Pop-up sinkron menampilkan detail per karyawan**: karyawan baru, otomatis masuk program berjalan, mutasi/ganti jabatan (dari → ke), data diperbarui (field apa yang berubah), aktif kembali, dinonaktifkan, outlet baru/nonaktif, baris yang dilewati, catatan. Detail sinkron terakhir juga bisa dibuka kapan saja.
- **Karyawan baru otomatis masuk program Self Learning yang sedang berjalan** (setiap sinkron + cek tiap jam). Crew mendapat materi umum, Leader + materi Leader, dengan deadline program. Karyawan resign keluar dari perhitungan. Program yang sudah ditutup tidak berubah. Karyawan baru yang sudah tersinkron sebelum update ini ikut ditambahkan pada sinkron/cek berikutnya.
- **Nilai & Reset Sesi pindah ke Monitoring Peserta** (tab kedua). Bank Materi & Soal kini khusus materi & post-test. Monitoring menandai sel *Diskualifikasi* dan menampilkan jumlah peserta yang perlu dicek.
- **User & Role Management**: status akun kini benar (*Aktif* untuk yang sudah membuat password) dan *Login terakhir* tercatat.
- Backup Excel tidak gagal lagi bila ada sel sangat panjang (log sinkron besar).

## Yang baru di v2.10.1
- BANDUNG YOGYA SUNDA & BANDUNG YOGYA KEPATIHAN (AM Mirza Triazputra) dipindah ke AREA BANDUNG 2 (sebelumnya terbaca AREA BANDUNG 1 karena sel gabungan AREA di sheet 23 Des kelebihan 2 baris outlet). Karyawan & peserta program berjalan ikut pindah. Tercatat di Audit Log.
- Audit Data → *Area Manager tercatat di lebih dari satu area* kini bisa **Perbaiki otomatis**: outlet dipindah ke area utama AM (area dengan outlet terbanyak).

## Yang baru di v2.10 — Sheet Bank Data boleh berubah struktur

TDES Sync Agent membaca kolom berdasarkan **judul kolom (header)**, bukan posisi:
- **Boleh**: memindah urutan kolom, menyisipkan kolom baru (mis. STATUS KONTRAK), menambah/menghapus/menyisipkan baris, baris kosong, warna/highlight, menggabung sel OUTLET & AREA MANAGER, header di baris lain (dicari di 30 baris pertama).
- Nama header boleh variasi: OUTLET / NAMA OUTLET · AREA MANAGER / AM · NIK / NIK KARYAWAN · NAMA / NAMA LENGKAP · JABATAN / POSISI · JENIS KELAMIN / JK · JOIN DATE / TANGGAL MASUK · NO. HP / NO WA.
- **Wajib ada**: OUTLET, NIK, NAMA, JABATAN. Bila salah satu hilang/berganti nama lain, sinkron **dibatalkan** dengan pesan jelas — data TDES tidak berubah.
- **Kolom AREA opsional.** Tanpa kolom AREA: area outlet tetap; outlet baru atau outlet yang **ganti Area Manager** otomatis mengikuti area AM tersebut. Area bisa juga dibetulkan manual di Area & Outlet Master (tidak ditimpa sinkron selama AM-nya sama).
- Tulisan di kolom tanpa judul di kanan NO. HP (mis. "resign 31 des", "cuti melahirkan") tampil sebagai **Catatan** di hasil sinkron. Karyawan resign tetap aktif sampai **barisnya dihapus** dari sheet.
- Pengaman: data < 10 baris dibatalkan; bila terlalu banyak karyawan hilang sekaligus (> 15%), penonaktifan ditahan dan menunggu konfirmasi.
- Hasil sinkron menampilkan *Struktur sheet yang terbaca* (kolom mana yang dipakai/diabaikan).

**Koreksi area satu kali:** kolom AREA sudah dihapus dari sheet (24 Des). Migrasi v2.10 membetulkan area outlet sesuai sheet terakhir yang masih memiliki kolom AREA (23 Des 2026) — mis. outlet Kiki Rizky → AREA BANDUNG 3. Tercatat di Audit Log (BANK_DATA_AREA_CORRECTION).

**Wajib:** perbarui kode TDES Sync Agent (ganti isi `Code.gs`, Simpan, Deploy → Manage deployments → ✏️ → New version → Deploy), lalu *Sinkron sekarang*.

## Yang baru di v2.9.1 — Reset sesi post-test

Untuk peserta yang **diskualifikasi / waktu habis / sesi tertinggal karena insiden** (layar mati, HP terkunci, ditinggal, jaringan putus):
- **Bank Materi & Soal → Hasil & Import Nilai**: baris berstatus Diskualifikasi / Waktu habis punya tombol **Reset sesi**. Bisa juga centang beberapa → **Reset sesi** sekaligus. Ada filter status (Diskualifikasi, Waktu habis, Sesi direset).
- **Monitoring Peserta → klik peserta**: di setiap materi, attempt Diskualifikasi / Waktu habis / Masih terbuka punya tombol **Reset sesi**.
- Wajib memilih alasan. Sesi lama **tidak dihapus** — ditandai *Direset* (alasan, waktu, admin), **tidak dihitung di laporan** dan **tidak memakai jatah percobaan**. Peserta langsung bisa mengerjakan ulang. Tercatat di Audit Log (POSTTEST_SESSION_RESET).
- Tidak bisa: mereset sesi yang selesai normal, nilai import, sesi yang sudah direset, atau sesi di program yang sudah ditutup.
- Hak akses: role yang punya izin *Hasil post-test* (sl.results) dan hanya untuk peserta dalam scope-nya.

## Yang baru di v2.9 — Audit laporan: satu definisi angka, tanpa tumpang tindih

**Satu definisi untuk semua laporan**
- *Nilai individu* = rata-rata nilai semua materi wajib; materi yang belum dikerjakan = 0 (sesuai konfigurasi penilaian aktif, atau aturan standar PIQ bila belum ada). Dipakai sama di Dashboard, Monitoring Peserta, Laporan Mingguan, Laporan Final PIQ, Workbook PIQ, WhatsApp, Learning Analytics, Profil/Riwayat, dan sertifikat.
- *Nilai outlet & grade* dihitung satu fungsi yang sama untuk Dashboard (peringkat), PIQ Final, Workbook, dan WhatsApp.
- *Jumlah peserta & selesai* sama di semua laporan, termasuk untuk akun Area Manager (scope area).

**Diperbaiki**
- Dashboard/Monitoring/Analytics/Riwayat sebelumnya merata-rata hanya materi yang sudah dikerjakan (mis. 60) sementara PIQ Final menghitung materi kosong = 0 (mis. 15).
- Export Excel *Individual Results* (PIQ Final) dan *Detail* (Laporan Mingguan) memakai kolom Materi 1–4/Leader lama → kosong untuk program baru (slot M1…/L1…). Sekarang kolom = materi program yang sebenarnya.
- PDF PIQ Final: kolom "Total Nilai Rata-rata Crew" berisi rata-rata crew (beda dengan Excel/Workbook). Sekarang sama: total nilai peserta, + Area Manager.
- Hasil & Import Nilai: kolom baru *Dipakai di laporan* menandai satu nilai per materi yang dihitung (sesuai kebijakan retake).
- Enterprise Dashboard memakai program yang sama dengan Dashboard PIQ.

**Tanpa tumpang tindih**
- Enterprise Dashboard: hanya ringkasan + tombol ke Dashboard PIQ (grafik area & daftar outlet terbaik/terburuk dipindah — sudah ada di Dashboard PIQ).
- Laporan Final PIQ: tabel "Rekap Nilai" alternatif (rumus berbeda) dihapus; pratinjau selalu memakai aturan yang sama.
- Menu *Learning History* dinonaktifkan — riwayat ada di *Employee Development Profile* (bagian B). Tautan lama otomatis diarahkan.

## Yang baru di v2.8 — Lupa password, reset password, dan Bank Data satu acuan

**1. Lupa password (mandiri).** Di layar masuk, setelah memasukkan NIK, ada tautan *Lupa password?*. Karyawan memasukkan 4 digit terakhir No. HP (sesuai Bank Data) lalu membuat password baru dan langsung masuk. Gagal 5× → terkunci 15 menit. Akun admin (tanpa NIK) diarahkan meminta reset ke Super Admin.

**2. Reset password (admin).** Tombol *Reset password* ada di halaman profil karyawan, di User & Role (satu akun), dan di pilih banyak User & Role. Setelah direset, karyawan masuk dengan NIK lalu membuat password baru (verifikasi 4 digit HP atau kode aktivasi).

**3. Bank Data hanya dari sheet DATA CREW ALL TEAM.**
- Kolom OUTLET, AREA, AREA MANAGER, NIK, NAMA, JABATAN, JENIS KELAMIN, JOIN DATE, NO. HP dibaca dari sheet itu saja.
- Area & Area Manager setiap outlet mengikuti kolom AREA/AREA MANAGER di sheet. Data lama yang keliru (dari LIST OUTLET, mis. Kiki Rizky tercatat di Area Bandung 2 & 3) terkoreksi otomatis saat sinkron.
- Outlet yang tidak ada lagi di sheet → nonaktif. Area yang tidak ada di sheet → nonaktif. Area karyawan selalu sama dengan area outletnya.
- Import Excel/CSV karyawan & tambah karyawan manual dihapus dari Employee Master.
- Tombol **Audit Data** di Employee Master memeriksa 14 hal (Area Manager ganda, area/outlet tanpa data, area karyawan ≠ outlet, karyawan bukan dari sheet, tanpa NIK/HP, NIK ganda, akses akun area, dll.) dan bisa memperbaiki otomatis yang aman.

**Wajib sekali: perbarui TDES Sync Agent** (Apps Script yang membaca sheet):
1. Buka project Apps Script *TDES Sync Agent* → file `Code.gs` → hapus semua isinya → tempel isi `sync-agent/Code.gs` dari paket ini → Simpan. Kunci tidak perlu diisi ulang (kunci lama dipakai otomatis).
2. **Deploy → Manage deployments → ✏️ → Version: New version → Deploy.**
3. Di TDES: Employee Master → *Sinkronisasi Bank Data* → *Sinkron sekarang*. Hasilnya menampilkan "Area & Area Manager (dari sheet)".
4. Klik **Audit Data** untuk memastikan semuanya valid.

## Yang baru di v2.7.2 — Sesi lebih stabil

- Keluar otomatis hanya setelah **20 menit tanpa aktivitas** (klik, ketik, scroll, sentuh, atau video materi yang sedang diputar). Peringatan "Masih di sana?" muncul 2 menit sebelumnya dengan tombol **Tetap masuk**. Aktivitas di tab TDES lain juga dihitung.
- Tombol **Keluar** sekarang hanya mengeluarkan perangkat itu saja. Sebelumnya, keluar di HP ikut memutus sesi di laptop.
- Token login diperbarui otomatis saat tab dibuka lagi (setelah diminimalkan atau laptop sleep). Kalau token ditolak, sistem mencoba memperbarui sekali sebelum menganggap sesi berakhir.
- Gangguan sesaat di server login tidak lagi mengeluarkan pengguna; yang muncul pesan "Server sedang sibuk".

## Yang baru di v2.7 — Pilih banyak & hapus permanen

- **Bank Materi & Soal** sekarang bisa **menghapus**, bukan hanya mengarsipkan. Materi yang masih dipakai program otomatis dilewati (dengan alasan). File materi di Storage ikut terhapus, dan setiap penghapusan tercatat di Audit Log.
- **Pilih banyak**: centang beberapa baris (atau "pilih semua"), lalu pilih aksi di bar hitam bawah tabel:
  - Bank Materi: Terbitkan · Arsipkan · Hapus
  - Post-Test: Aktifkan · Arsipkan · Hapus (juga ada tombol Hapus di halaman detail post-test)
  - Program Bulanan: Tutup · Hapus (ketik HAPUS)
  - Monitoring Peserta: Kirim pengingat WA ke peserta terpilih · Excel terpilih
  - User & Role: Aktifkan · Nonaktifkan · Reset password (akun sendiri tidak ikut)
  - WhatsApp → Penerima: Hapus
- Cara update: jalankan `TDES-Supabase-Push.bat` seperti biasa. Tidak ada migrasi database baru.

## Yang baru di v2.1
**1. Jumlah materi bebas.** Setiap program bulanan boleh berisi berapa saja materi:
*Crew & Leader* (wajib semua peserta) dan *Khusus Leader*. Rumus tetap sama: nilai individu = rata-rata nilai
materi yang wajib bagi peserta (belum dikerjakan = 0), Nilai Outlet = rata-rata seluruh peserta, A ≥ 90 · B 80–89,99 · C < 80.

**2. Buat Program Bulanan dalam satu halaman** (PIQ Self Learning → Monthly Learning Program → *Create Program*):
1. Pilih bulan → nama & tanggal program terisi otomatis.
2. Per materi: ketik judul, pilih *Crew & Leader* / *Khusus Leader*, unggah file materi (progress bar), unggah file soal `.txt`
   (atau tempel teksnya) → langsung dicek "10 soal valid". Pengaturan tes bawaan: 15 menit · 2 kesempatan · lulus ≥ 80.
3. **Simpan & Publikasikan** — materi, post-test, dan program dibuat sekaligus; penugasan langsung terkirim ke peserta.
Sebelumnya butuh ±25 langkah di 3 menu (Library → Post-Test → Program → Publish); sekarang 1 halaman.

**3. Materi rahasia terlindungi (tanpa Google Drive).**
- File hanya PDF, video (MP4/MOV/WEBM), atau gambar, disimpan di Supabase Storage **privat**. PPT/Word → *Simpan sebagai PDF* dulu.
- Dibuka di viewer TDES: PDF tampil sebagai gambar (teks tidak bisa diblok/disalin), **tidak ada tombol unduh/cetak/buka di tab baru**.
- Tautan file hanya berlaku 5 menit (PDF/gambar) atau 3 jam (video) dan hanya untuk akun yang login.
- **Watermark** nama + NIK + tanggal-jam di seluruh layar; jika ada foto/screenshot yang bocor, pemilik akunnya terlacak.
- Klik kanan, salin, Ctrl+S/P/C, F12, PrintScreen diblok; materi otomatis diburamkan saat pindah aplikasi / membuka alat screenshot; tidak bisa dicetak.
- Video: tanpa tombol unduh & picture-in-picture, tidak bisa dipercepat atau dilompati ke depan.
- *Catatan jujur:* tidak ada web app yang bisa 100% mencegah screenshot tombol HP atau foto dari kamera lain. Watermark membuat kebocoran seperti itu bisa ditelusuri ke orangnya.
- Materi lama berupa link Google Drive tetap bisa dibuka, tetapi sebaiknya diunggah ulang sebagai file.

**4. Alur peserta lebih singkat.** Buka materi → baca sampai halaman terakhir / tonton sampai selesai → otomatis tercatat →
tombol **Lanjut ke Post-Test** muncul. Tidak perlu centang & konfirmasi manual lagi.

## Mengganti alamat web menjadi `tdes-….github.io`
Alamat `https://NAMA.github.io/` mengikuti **nama akun/organisasi GitHub** — `tdes.github.io` hanya bisa dipakai jika
nama akun `tdes` masih tersedia (kemungkinan besar sudah dipakai orang lain). Cara gratis yang paling dekat:
1. github.com → klik foto profil → **Your organizations → New organization → Free**.
   Nama organisasi mis. **`tdes-kabobs`** (jika sudah terpakai: `tdes-kbb`, `kabobs-tdes`, dll.).
2. Di organisasi itu: **New repository** → nama **persis** `tdes-kabobs.github.io` (nama organisasi + `.github.io`) → **Public** → tanpa README → Create.
3. Buka `TDES-Supabase-Push.bat` dengan Notepad → baris paling atas `set "REPO=..."` ganti menjadi
   `set "REPO=https://github.com/tdes-kabobs/tdes-kabobs.github.io.git"` → Save.
4. Double-click .bat → setelah selesai, repo baru → **Settings → Pages** → Branch **main** / folder **/docs** → Save.
5. Alamat web menjadi **`https://tdes-kabobs.github.io/`** (tanpa garis miring nama repo di belakang).
Data, akun, dan materi tidak berubah (semuanya di Supabase). Alamat lama bisa dihapus dengan menghapus repo lama.
Ingin alamat sendiri seperti `tdes.kabobs.co.id`? Bisa memakai domain perusahaan (butuh akses pengaturan DNS dari tim IT).

## Isi folder
| File / folder | Fungsi |
|---|---|
| `TDES-Supabase-Push.bat` | **Satu-satunya yang perlu di-klik** setiap ada update: database → server → web app |
| `supabase/migrations/` | Struktur database (otomatis dipasang oleh .bat) |
| `supabase/functions/api` | Server aplikasi TDES (semua fitur) |
| `supabase/functions/auth-activate` | Aktivasi akun (NIK + 4 digit HP / kode aktivasi) |
| `supabase/functions/sync-bank-data` | Penerima data Bank Data dari Sync Agent |
| `docs/` | Web app (diunggah ke GitHub Pages) |
| `sync-agent/Code.gs` | TDES Sync Agent (Apps Script): sinkron Bank Data + jadwal WhatsApp tiap jam |
| `tools/tdes-helper.ps1` | Dipakai otomatis oleh .bat |

---

## Pemasangan web app (sekali saja, ±10 menit)

### 1. Siapkan GitHub
1. Install **Git**: https://git-scm.com/download/win (Next terus sampai selesai).
2. Buka **github.com** → login → **New repository**:
   - Repository name: `tdes-kabobs` (atau `<organisasi>.github.io`, lihat bagian *Mengganti alamat web*)
   - **Public**
   - Jangan centang *Add a README* (repository harus kosong)
   - Alamat repository diatur di baris `set "REPO=..."` paling atas `TDES-Supabase-Push.bat`

### 2. Jalankan .bat
1. Ekstrak zip ke folder TDES-Supabase yang sama (timpa file lama).
2. Double-click **`TDES-Supabase-Push.bat`**. Yang terjadi otomatis:
   - perubahan database baru dipasang (data lama aman)
   - 3 Edge Functions di-deploy, data awal aplikasi disiapkan
   - publishable key dimasukkan ke `docs/config.js`
3. Jika muncul jendela **login GitHub**, pilih *Sign in with your browser* → Authorize.
4. Di akhir muncul **Alamat web app TDES**, mis. `https://namaanda.github.io/tdes-kabobs/`.

### 3. Aktifkan GitHub Pages
Repository di github.com → **Settings → Pages** → *Build and deployment*:
- Source: **Deploy from a branch**
- Branch: **main** / folder **/docs** → **Save**

Tunggu 1–2 menit, lalu buka alamat web app. Link ini **tidak berubah** pada update berikutnya.

### 4. Perbarui TDES Sync Agent
Buka **script.google.com → TDES Sync Agent** → ganti seluruh isi `Code.gs` dengan file **Code.gs** terbaru (kunci sudah terisi) → **Save**.
Tidak perlu menjalankan ulang `pasangOtomatis` — jadwal tiap jam tetap berjalan, sekarang sekaligus menjalankan jadwal laporan WhatsApp.

### 5. Mulai pakai
- Login **superadmin** dengan password yang dibuat di `tes-koneksi.html`.
- **WhatsApp Report Center → Gateway**: isi token + secret key Wablas, ubah provider ke WABLAS, tambahkan grup per area.
- Crew/Leader: buka alamat web app → masukkan NIK → **buat password** (verifikasi 4 digit terakhir No. HP).
- Lupa password: admin buka **User & Role → Reset password** → berikan kode aktivasi baru ke karyawan.

---

## Update berikutnya
Ekstrak file update ke folder yang sama → double-click `TDES-Supabase-Push.bat` → selesai (database, server, dan web app ter-update; link tetap).

## Perbedaan dengan versi Apps Script
| Hal | Versi Supabase |
|---|---|
| Kecepatan | Setiap aksi ±0,1–0,5 detik (sebelumnya 1–8 detik) |
| Login | Supabase Auth; semua user aktivasi ulang sekali |
| File materi | Supabase Storage, maks **50 MB per file**, total 1 GB (paket Free). Kompres video ke 720p |
| Tampilan materi | Viewer terlindungi TDES (PDF/video/gambar), watermark nama & NIK, tanpa unduhan; tidak memakai Google/Office viewer |
| Export PDF laporan | Jendela cetak browser → pilih **Simpan sebagai PDF** |
| Workbook PIQ | Disusun di browser, format & warna sama (Summary + per AM) |
| Sinkron Bank Data | Otomatis tiap jam oleh TDES Sync Agent; sinkron segera: jalankan `sinkronSekarang` |
| Laporan WhatsApp terjadwal | Dijalankan Sync Agent tiap jam; pesan dikirim setelah data tersimpan, status di log |

## Catatan paket Free
- Project di-pause jika 7 hari tanpa aktivitas (tidak terjadi bila dipakai harian; bisa *Restore* dari dashboard).
- Tidak ada backup otomatis → ekspor berkala dari menu laporan/Excel disarankan.

## Pengujian yang sudah dilakukan (lokal, sebelum dikirim)
- 190 + 149 skenario logika aplikasi (PIQ, post-test, anti-cheat, laporan, WhatsApp, sinkron, upload, jumlah materi bebas, proteksi materi) di Postgres
- 77 skenario server Edge Function (login JWT, Storage, URL berumur pendek, Wablas, reset password, karyawan resign, cron)
- 40 skenario keamanan database (akses per role) + 32 skenario sinkron Bank Data dengan data asli
- 88 skenario tampilan di browser: semua halaman admin & peserta dibuka satu per satu tanpa error, hapus program, (desktop & HP): aktivasi, wizard program 3 materi, upload dengan progress, viewer terlindungi (watermark, klik kanan diblok, baca sampai akhir → Lanjut ke Post-Test), dashboard, workbook, post-test
