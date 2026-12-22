# TDES × Supabase — Panduan Lengkap (v2.0)

TDES sekarang berjalan penuh di **Supabase** (database, login, file materi, server) dan **GitHub Pages** (tampilan web).
Semua fitur versi Apps Script ikut pindah: PIQ Self Learning, Learning Library, Post-Test (anti-cheat & diskualifikasi),
dashboard & tracker, Weekly Report, PIQ Final (A/B/C), workbook per Area Manager, WhatsApp Report Center (Wablas),
Employee Master, User & Role, Audit Log, Learning History, dan modul Coming Soon.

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
   - Repository name: `tdes-kabobs`
   - **Public**
   - Jangan centang *Add a README* (repository harus kosong)
   - **Create repository** → salin alamatnya, mis. `https://github.com/namaanda/tdes-kabobs.git`

### 2. Jalankan .bat
1. Ekstrak zip ke folder TDES-Supabase yang sama (timpa file lama).
2. Double-click **`TDES-Supabase-Push.bat`**. Yang terjadi otomatis:
   - perubahan database baru dipasang (data lama aman)
   - 3 Edge Functions di-deploy, data awal aplikasi disiapkan
   - publishable key dimasukkan ke `docs/config.js`
3. Saat diminta **Alamat repository**, tempel alamat dari langkah 1 → Enter.
4. Jika muncul jendela **login GitHub**, pilih *Sign in with your browser* → Authorize.
5. Di akhir muncul **Alamat web app TDES**, mis. `https://namaanda.github.io/tdes-kabobs/`.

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
| Tampilan PDF di HP | Lewat Google Docs Viewer; PPT/Word/Excel lewat Office Online Viewer |
| Export PDF laporan | Jendela cetak browser → pilih **Simpan sebagai PDF** |
| Workbook PIQ | Disusun di browser, format & warna sama (Summary + per AM) |
| Sinkron Bank Data | Otomatis tiap jam oleh TDES Sync Agent; sinkron segera: jalankan `sinkronSekarang` |
| Laporan WhatsApp terjadwal | Dijalankan Sync Agent tiap jam; pesan dikirim setelah data tersimpan, status di log |

## Catatan paket Free
- Project di-pause jika 7 hari tanpa aktivitas (tidak terjadi bila dipakai harian; bisa *Restore* dari dashboard).
- Tidak ada backup otomatis → ekspor berkala dari menu laporan/Excel disarankan.

## Pengujian yang sudah dilakukan (lokal, sebelum dikirim)
- 190 + 121 skenario logika aplikasi (PIQ, post-test, anti-cheat, laporan, WhatsApp, sinkron, upload) di Postgres
- 77 skenario server Edge Function (login JWT, Storage, Wablas, reset password, karyawan resign, cron)
- 40 skenario keamanan database (akses per role) + 32 skenario sinkron Bank Data dengan data asli
- 14 skenario tampilan di browser (desktop & HP): aktivasi, upload video 6 MB dengan progress, dashboard, workbook, post-test
