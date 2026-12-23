@echo off
setlocal
title TDES - Setup ^& Push ke Supabase + GitHub Pages
cd /d "%~dp0"
rem ==================================================================
rem  ALAMAT REPOSITORY WEB APP TDES  (satu-satunya yang boleh diubah)
rem  Repo bernama  <organisasi>.github.io  -> alamat web https://<organisasi>.github.io/
rem  Repo lain     <akun>/<nama>           -> alamat web https://<akun>.github.io/<nama>/
set "REPO=https://github.com/doni0792/tdes-kabobs.git"
rem  Domain sendiri (Custom domain di GitHub Pages). Kosongkan bila tidak memakai domain sendiri.
set "DOMAIN=training.kabobs.id"
rem ==================================================================
set "SB=npx -y supabase@3"
echo ==============================================================
echo   TDES - Setup + Push otomatis
echo   1. Database Supabase   2. Edge Functions   3. Web app GitHub
echo ==============================================================
echo.

rem ---------- cek folder ----------
if not exist "supabase\migrations" goto :nofolder
if not exist ".tdes" mkdir ".tdes"

rem ---------- cek Node.js ----------
where node >nul 2>&1
if errorlevel 1 goto :nonode
echo [OK] Node.js terpasang

rem ---------- project ref ----------
set "REF=zfcptjallxvqcmskavfr"
if exist "supabase-project-ref.txt" set /p REF=<supabase-project-ref.txt
echo [OK] Project Supabase: %REF%

rem ---------- login Supabase (sekali saja) ----------
echo.
echo [..] Mengecek login Supabase...
call %SB% projects list >nul 2>&1
if not errorlevel 1 goto :loggedin
echo [..] Belum login. Browser akan terbuka - login dengan akun Supabase Anda,
echo      lalu kembali ke jendela ini.
call %SB% login
call %SB% projects list >nul 2>&1
if errorlevel 1 goto :loginfail
:loggedin
echo [OK] Sudah login Supabase

rem ---------- hubungkan folder ke project ----------
call %SB% link %REF% --yes >nul 2>&1
if errorlevel 1 call %SB% link %REF% --yes
if errorlevel 1 goto :linkfail
echo [OK] Folder terhubung ke project %REF%

rem ---------- tandai migrasi pertama (sudah dijalankan manual di SQL Editor) ----------
if exist ".tdes\repair-20261222000001.txt" goto :dbpush
echo [..] Menandai migrasi pertama sebagai sudah terpasang...
call %SB% migration repair 20261222000001 --status applied --remote --yes
if errorlevel 1 goto :repairfail
echo done> ".tdes\repair-20261222000001.txt"

:dbpush
echo.
echo ---------- 1. DATABASE ----------
echo [..] Memasang perubahan database yang baru saja - data lama aman
call %SB% db push --remote --yes
if errorlevel 1 goto :dbfail
echo [OK] Database terbaru

echo.
echo ---------- 2. EDGE FUNCTIONS ----------
if exist ".tdes\sync-key.txt" goto :haskey
echo [..] Membuat kunci rahasia untuk TDES Sync Agent - sekali saja
powershell -NoProfile -Command "$b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [BitConverter]::ToString($b).Replace('-','').ToLower()" > ".tdes\sync-key.txt"
:haskey
set /p SYNCKEY=<".tdes\sync-key.txt"
rem kunci selalu disamakan setiap kali .bat dijalankan (agar server = kunci di folder ini)
call %SB% secrets set TDES_SYNC_KEY=%SYNCKEY% --yes
if errorlevel 1 goto :secretfail
echo done> ".tdes\sync-key-set.txt"
echo [OK] Kunci Sync Agent disamakan di Supabase (berakhiran ...%SYNCKEY:~-6%)
:fns
for /d %%F in ("supabase\functions\*") do call :deployfn "%%~nxF"
if defined FNFAIL goto :fnfail
echo [OK] Semua Edge Functions ter-deploy
if not exist "tools\tdes-helper.ps1" goto :notools
echo [..] Menyiapkan data awal aplikasi - aman diulang
powershell -NoProfile -ExecutionPolicy Bypass -File "tools\tdes-helper.ps1" seed %REF%
if errorlevel 1 goto :seedfail

echo.
echo ---------- 3. WEB APP - GITHUB PAGES ----------
if not exist "docs\index.html" goto :noweb
powershell -NoProfile -ExecutionPolicy Bypass -File "tools\tdes-helper.ps1" config %REF%
if errorlevel 1 goto :cfgfail
findstr /c:"ISI_PUBLISHABLE_KEY" "docs\config.js" >nul 2>&1
if not errorlevel 1 goto :cfgfail
echo [OK] config.js berisi URL dan publishable key
where git >nul 2>&1
if errorlevel 1 goto :nogit
rem Alamat repository diambil dari pengaturan REPO di baris atas file ini
echo %REPO%> github-repo.txt
echo [OK] Repository: %REPO%
:haverepo
if exist ".git" goto :setremote
git init -b main >nul
git remote add origin %REPO%
:setremote
git remote set-url origin %REPO%
git config user.name >nul 2>&1
if errorlevel 1 git config user.name "TDES Deploy"
git config user.email >nul 2>&1
if errorlevel 1 git config user.email "tdes-deploy@users.noreply.github.com"
:gitpush
rem custom domain GitHub Pages: file docs\CNAME harus selalu ada agar domain tidak terlepas
if not defined DOMAIN goto :nocname
>"docs\CNAME" echo %DOMAIN%
:nocname
git add -A
git commit -m "TDES update %DATE% %TIME:~0,5%" >nul 2>&1
rem gabungkan dulu isi GitHub yang mungkin dibuat dari folder/komputer lain (file di folder ini diutamakan)
git fetch origin main >nul 2>&1
if not errorlevel 1 git merge origin/main --allow-unrelated-histories -X ours -m "Gabung riwayat GitHub" >nul 2>&1
git push -u origin main
if errorlevel 1 goto :gitfail
echo [OK] Web app ter-upload ke GitHub. Halaman diperbarui dalam 1-2 menit.
set "APPURL="
if defined DOMAIN set "APPURL=https://%DOMAIN%/"
if defined APPURL goto :hasurl
for /f "usebackq delims=" %%U in (`powershell -NoProfile -ExecutionPolicy Bypass -File "tools\tdes-helper.ps1" appurl`) do set "APPURL=%%U"
:hasurl
if not defined APPURL goto :done
call %SB% secrets set TDES_APP_URL=%APPURL% --yes >nul 2>&1
echo.
echo ==============================================================
echo   Alamat web app TDES: %APPURL%
echo.
echo   KUNCI TDES SYNC AGENT (CONFIG.SYNC_KEY di Apps Script harus SAMA PERSIS):
echo   %SYNCKEY%
echo ==============================================================
goto :done

:deployfn
set "FN=%~1"
if "%FN:~0,1%"=="_" goto :eof
if exist "supabase\functions\%FN%\.no-verify-jwt" goto :deployfn_nojwt
echo [..] Deploy fungsi %FN%
call %SB% functions deploy %FN% --use-api --yes
if errorlevel 1 set FNFAIL=1
goto :eof
:deployfn_nojwt
echo [..] Deploy fungsi %FN% - tanpa verifikasi JWT
call %SB% functions deploy %FN% --use-api --no-verify-jwt --yes
if errorlevel 1 set FNFAIL=1
goto :eof

:noweb
echo [i] Folder docs - web app - belum ada, langkah GitHub dilewati.
goto :done
:nogit
echo [!] Git belum terpasang. Install dari https://git-scm.com/download/win
echo     lalu jalankan file ini lagi untuk meng-upload web app.
goto :done
:gitfail
echo [X] Upload ke GitHub gagal. Pastikan repository sudah dibuat di github.com dan Anda login saat jendela GitHub muncul.
echo     Alamat repository diatur di baris "set REPO=" paling atas file .bat ini.
goto :end
:nofolder
echo [X] Folder supabase tidak ditemukan. Letakkan file .bat ini di folder TDES-Supabase.
goto :end
:nonode
echo [X] Node.js belum terpasang. Install versi LTS dari https://nodejs.org lalu jalankan lagi.
start https://nodejs.org
goto :end
:loginfail
echo [X] Login Supabase gagal. Jalankan file ini lagi.
goto :end
:linkfail
echo [X] Tidak bisa terhubung ke project %REF%. Cek isi supabase-project-ref.txt.
goto :end
:repairfail
echo [X] Gagal menandai migrasi pertama. Lihat pesan di atas.
goto :end
:dbfail
echo [X] Perubahan database gagal dipasang. Database TIDAK berubah. Kirim screenshot pesan di atas.
goto :end
:seedfail
echo [X] Data awal aplikasi gagal disiapkan. Kirim screenshot pesan di atas.
goto :end
:notools
echo [X] File tools\tdes-helper.ps1 tidak ada. Ekstrak ulang SELURUH isi zip TDES ke folder ini, lalu jalankan lagi.
goto :end
:cfgfail
echo [X] Gagal membaca publishable key dari Supabase. Kirim screenshot pesan di atas.
goto :end
:secretfail
echo [X] Gagal menyimpan kunci Sync Agent ke Supabase. Lihat pesan di atas.
goto :end
:fnfail
echo [X] Ada Edge Function yang gagal di-deploy. Kirim screenshot pesan di atas.
goto :end
:done
echo.
echo ==============================================================
echo   SELESAI - semua sudah ter-update
echo ==============================================================
echo.
if defined APPURL echo Alamat web app TDES: %APPURL%
if defined APPURL echo.
echo Kunci untuk TDES Sync Agent - tempel di CONFIG.SYNC_KEY:
echo   %SYNCKEY%
echo Jangan bagikan kunci ini ke siapa pun.
:end
echo.
pause
