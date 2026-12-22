# TDES - fungsi bantu untuk TDES-Supabase-Push.bat (tidak perlu dijalankan manual)
param([string]$cmd, [string]$ref)
$ErrorActionPreference = 'Continue'
Set-Location (Split-Path -Parent $PSScriptRoot)

function Get-SyncKey { (Get-Content '.tdes\sync-key.txt' -Raw).Trim() }

switch ($cmd) {
  'config' {
    # Ambil publishable key (aman untuk browser) lalu tulis docs\config.js
    $o = (& npx -y supabase@3 projects api-keys 2>&1 | Out-String)
    $k = [regex]::Match($o, 'sb_publishable_[A-Za-z0-9_\-]+').Value
    if (-not $k) {
      foreach ($m in [regex]::Matches($o, 'eyJ[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+')) {
        $p = $m.Value.Split('.')[1].Replace('-', '+').Replace('_', '/')
        while ($p.Length % 4) { $p += '=' }
        $j = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($p))
        if ($j -match '"role"\s*:\s*"anon"') { $k = $m.Value; break }
      }
    }
    if (-not $k) { Write-Host '[X] Publishable key tidak ditemukan. Output CLI:'; Write-Host $o; exit 1 }
    $cfg = "// Diisi otomatis oleh TDES-Supabase-Push.bat (publishable key memang untuk browser)`r`nwindow.TDES_CONFIG = { url: 'https://$ref.supabase.co', key: '$k', emailDomain: 'tdes.local' };`r`n"
    [IO.File]::WriteAllText((Join-Path (Get-Location) 'docs\config.js'), $cfg)
    Write-Host '[OK] docs\config.js diperbarui'
  }
  'seed' {
    # Lengkapi data awal aplikasi (aman dijalankan berulang)
    $r = $null
    for ($i = 1; $i -le 6; $i++) {
      try {
        $r = Invoke-RestMethod -Method Post -Uri "https://$ref.supabase.co/functions/v1/api" -ContentType 'application/json' `
          -Headers @{ 'x-tdes-sync-key' = (Get-SyncKey) } -Body '{"system":"seed"}' -TimeoutSec 120
        if ($r.ok) { break }
      } catch { Write-Host ('    menunggu fungsi api aktif... (' + $i + ')') }
      Start-Sleep -Seconds 8
    }
    if (-not $r -or -not $r.ok) { Write-Host ('[X] Seed gagal: ' + ($(if ($r) { $r.error } else { 'fungsi api belum merespons' }))); exit 1 }
    Write-Host '[OK] Data awal aplikasi siap'
  }
  'appurl' {
    # https://github.com/pemilik/repo(.git) -> https://pemilik.github.io/repo/  ;  pemilik/pemilik.github.io -> https://pemilik.github.io/
    if (-not (Test-Path 'github-repo.txt')) { exit 0 }
    $repo = (Get-Content 'github-repo.txt' -Raw).Trim()
    $m = [regex]::Match($repo, 'github\.com[/:]([^/]+)/([^/]+?)(\.git)?/?$')
    if (-not $m.Success) { exit 0 }
    $owner = $m.Groups[1].Value.ToLower(); $name = $m.Groups[2].Value
    # repo bernama <owner>.github.io dilayani di alamat utama https://<owner>.github.io/
    if ($name.ToLower() -eq ($owner + '.github.io')) { $url = 'https://' + $owner + '.github.io/' }
    else { $url = 'https://' + $owner + '.github.io/' + $name + '/' }
    Write-Output $url
  }
}
