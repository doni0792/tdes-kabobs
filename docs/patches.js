/*
 * TDES — penyesuaian fitur untuk platform Supabase (dimuat setelah semua modul aplikasi).
 *  - upload materi langsung ke Supabase Storage dengan progress bar nyata (XHR)
 *  - workbook PIQ bergaya (.xlsx) disusun di browser
 *  - laporan PDF dicetak dari browser (Simpan sebagai PDF)
 *  - info sinkron Bank Data (otomatis via TDES Sync Agent)
 */
(function () {
  var C = window.TDES_CONFIG || {};

  // ---------- Upload ke Storage ----------
  window.uploadFile = function (file, onProg, ctl) {
    ctl = ctl || {};
    var total = file.size, t0 = Date.now();
    onProg({ sent: 0, total: total, pct: 0, speed: 0, eta: 0, phase: 'start', inflight: 0 });
    return call('lib.uploadPrepare', { name: file.name, mime: file.type || 'application/octet-stream', size: total }).then(function (r) {
      var attempt = function (tries) {
        return new Promise(function (res, rej) {
          if (ctl.cancelled) return rej(new Error('Upload dibatalkan.'));
          var xhr = new XMLHttpRequest();
          ctl.xhr = xhr;
          xhr.open('PUT', r.signed_url);
          if (C.key) xhr.setRequestHeader('apikey', C.key);
          xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
          xhr.setRequestHeader('cache-control', 'max-age=3600');
          xhr.upload.onprogress = function (e) {
            if (!e.lengthComputable) return;
            var el = (Date.now() - t0) / 1000, sp = el > 0 ? e.loaded / el : 0;
            onProg({ sent: e.loaded, total: total, pct: e.loaded / e.total * 100, speed: sp, eta: sp > 0 ? (e.total - e.loaded) / sp : 0, phase: 'upload', inflight: 0 });
          };
          xhr.onload = function () {
            if (xhr.status >= 200 && xhr.status < 300) {
              onProg({ sent: total, total: total, pct: 100, speed: 0, eta: 0, phase: 'done', inflight: 0 });
              res({ done: true, storage_path: r.path, name: file.name, mime: file.type || '', size: total });
            } else rej(new Error('Upload gagal (HTTP ' + xhr.status + '): ' + String(xhr.responseText || '').slice(0, 200)));
          };
          xhr.onerror = function () { rej(new Error('Koneksi terputus saat upload.')); };
          xhr.onabort = function () { rej(new Error('Upload dibatalkan.')); };
          var watch = setInterval(function () { if (ctl.cancelled) { clearInterval(watch); try { xhr.abort(); } catch (e) { } } }, 300);
          xhr.addEventListener('loadend', function () { clearInterval(watch); });
          xhr.send(file); // isi file dikirim langsung (binary) → progres akurat
        }).catch(function (e) {
          if (ctl.cancelled || tries >= 2 || /dibatalkan|HTTP 4/.test(e.message)) throw e;
          onProg({ sent: 0, total: total, pct: 0, speed: 0, eta: 0, phase: 'retry', inflight: 0 });
          return new Promise(function (ok) { setTimeout(ok, 1500 * (tries + 1)); }).then(function () { return attempt(tries + 1); });
        });
      };
      return attempt(0);
    });
  };

  // ---------- PDF: dicetak dari browser ----------
  window.pdf = function (payload) {
    var w = window.open('', '_blank');
    if (w) w.document.write('<p style="font-family:Poppins,sans-serif;padding:24px">Menyiapkan laporan…</p>');
    return call('rep.exportPdf', payload).then(function (r) {
      if (!w) { toast('Izinkan pop-up untuk mencetak laporan.', 'err'); return; }
      w.document.open(); w.document.write(r.html); w.document.close();
      w.document.title = r.name.replace(/\.pdf$/, '');
      setTimeout(function () { try { w.focus(); w.print(); } catch (e) { } }, 600);
      toast('Pilih "Simpan sebagai PDF" di jendela cetak.', 'ok');
    }, function (e) { if (w) w.close(); fail(e); });
  };

  // ---------- Workbook PIQ (.xlsx bergaya) ----------
  function hex(c) { return String(c || '').replace('#', '').toUpperCase(); }
  function renderWorkbook(spec) {
    var X = window.XLSX, wb = X.utils.book_new();
    spec.sheets.forEach(function (s) {
      var ws = {}, maxR = 1, maxC = 1;
      s.cells.forEach(function (c) {
        maxR = Math.max(maxR, c.r); maxC = Math.max(maxC, c.c);
        var v = c.v, cell;
        if (v === undefined || v === null || v === '') cell = { t: 's', v: '' };
        else if (typeof v === 'number') cell = { t: 'n', v: v };
        else cell = { t: 's', v: String(v) };
        var st = {};
        if (c.b || c.sz || c.fc) st.font = { name: 'Poppins', bold: !!c.b, sz: c.sz || 10, color: c.fc ? { rgb: hex(c.fc) } : undefined };
        else st.font = { name: 'Poppins', sz: 10 };
        if (c.bg && hex(c.bg) !== 'FFFFFF') st.fill = { patternType: 'solid', fgColor: { rgb: hex(c.bg) } };
        if (c.ha || c.va || c.wr) st.alignment = { horizontal: c.ha || undefined, vertical: c.va === 'middle' ? 'center' : (c.va || undefined), wrapText: !!c.wr };
        if (c.bd) { var b = { style: 'thin', color: { rgb: hex(c.bd) } }; st.border = { top: b, bottom: b, left: b, right: b }; }
        if (c.nf && cell.t === 'n') cell.z = c.nf;
        cell.s = st;
        ws[X.utils.encode_cell({ r: c.r - 1, c: c.c - 1 })] = cell;
      });
      ws['!ref'] = X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: maxR - 1, c: maxC - 1 } });
      ws['!merges'] = (s.merges || []).map(function (m) { return { s: { r: m[0] - 1, c: m[1] - 1 }, e: { r: m[0] + m[2] - 2, c: m[1] + m[3] - 2 } }; });
      var cols = []; for (var i = 1; i <= maxC; i++) cols.push({ wpx: (s.cols && s.cols[i]) || 100 });
      ws['!cols'] = cols;
      var rows = []; Object.keys(s.rows || {}).forEach(function (r) { rows[Number(r) - 1] = { hpx: s.rows[r] }; });
      ws['!rows'] = rows;
      if (s.frozen) ws['!freeze'] = { xSplit: 0, ySplit: s.frozen };
      X.utils.book_append_sheet(wb, ws, String(s.name).slice(0, 31));
    });
    X.writeFile(wb, spec.fileName || 'TDES.xlsx');
  }
  window.workbook = function (payload) {
    var pc = Proc.start('', { label: 'Menyusun workbook PIQ (Summary + per Area Manager)', tau: 6, instant: true, step: 'Menghitung data di server…' });
    return call('piq.workbook', payload).then(function (r) {
      pc.set(80, 'Membuat file Excel…');
      return needLib('xlsx').then(function () {
        r.workbook.fileName = r.name; renderWorkbook(r.workbook);
        pc.done('Workbook diunduh');
        toast('Workbook ' + r.name + ' diunduh.', 'ok');
      });
    }).catch(function (e) { pc.fail(e.message); fail(e); });
  };

  // ---------- Sinkron Bank Data (sheet DATA CREW ALL TEAM saja) ----------
  window.syncBankData = function () {
    call('emp.syncStatus').then(function (s) {
      var last = s.last;
      var lastHtml = last ? '<dl class="kv"><dt>Terakhir sinkron</dt><dd>' + fdate(last.at, true) + '</dd><dt>Karyawan baru</dt><dd>' + (last.inserted || 0) + '</dd><dt>Mutasi</dt><dd>' + (last.movements || 0) +
        '</dd><dt>Dinonaktifkan (resign)</dt><dd>' + (last.deactivated || 0) + (last.blocked ? ' — <b style="color:#D82C27">dibatalkan pengaman</b>' : '') + '</dd></dl>' : '<p class="small muted">Belum pernah sinkron.</p>';
      var md = modal({ title: 'Sinkronisasi Bank Data', size: 'lg', body:
        '<div class="banner green">' + ic('refresh') + '<div>Sumber: sheet <b>DATA CREW ALL TEAM</b> saja. Otomatis setiap jam, atau klik <b>Sinkron sekarang</b> setelah Anda mengubah Bank Data.</div></div>' +
        '<div id="syLast" style="margin-top:12px">' + lastHtml + '</div><div id="syRun"></div>' });
      var box = $('#syRun', md.el);
      if (!s.can_run) { box.innerHTML = '<div class="info-box small" style="margin-top:10px">Hanya admin data karyawan yang dapat menjalankan sinkron manual.</div>'; return; }
      if (!s.agent_ready) {
        box.innerHTML = '<div class="info-box small" style="margin-top:12px"><b>Tombol Sinkron sekarang belum terhubung.</b> Sekali saja:<ol style="margin:6px 0 0 18px;padding:0">' +
          '<li>Buka <b>script.google.com → TDES Sync Agent</b>, pastikan Code.gs versi terbaru.</li>' +
          '<li><b>Deploy → New deployment</b> → ikon ⚙ pilih <b>Web app</b> → Execute as: <b>Me</b> → Who has access: <b>Anyone</b> → <b>Deploy</b> → Authorize.</li>' +
          '<li>Pilih fungsi <b>daftarkanUrl</b> → <b>Run</b>. Selesai — atau tempel URL Web App (berakhiran <b>/exec</b>) di bawah.</li></ol></div>' +
          (can('sys.config') ? '<div class="btn-row" style="margin-top:10px;flex-wrap:nowrap"><input class="input" id="syUrl" placeholder="https://script.google.com/macros/s/…/exec" style="flex:1"><button class="btn primary" id="sySave">Simpan</button></div>' : '');
        var sv = $('#sySave', md.el);
        if (sv) sv.onclick = function () { call('emp.saveAgentUrl', { url: $('#syUrl', md.el).value }).then(function () { toast('Agent terhubung.', 'ok'); md.close(); syncBankData(); }, fail); };
        return;
      }
      box.innerHTML = '<button class="btn primary block lg" id="syGo" style="margin-top:12px">' + ic('refresh') + 'Sinkron sekarang</button>';
      $('#syGo', md.el).onclick = function () {
        var steps = ['Membaca sheet DATA CREW ALL TEAM…', 'Mencocokkan NIK, outlet & jabatan…', 'Menyimpan perubahan ke TDES…'], k = 0;
        box.innerHTML = '<div style="margin-top:14px"><div class="small b" id="syStep">' + steps[0] + '</div><div class="bar sy-ind" style="margin-top:8px"><i></i></div><div class="xs muted" style="margin-top:6px">Biasanya 10–40 detik. Jangan tutup jendela ini.</div></div>';
        var iv = setInterval(function () { k = Math.min(k + 1, steps.length - 1); var st = $('#syStep', md.el); if (st) st.textContent = steps[k]; }, 7000);
        call('emp.syncNow').then(function (d) {
          clearInterval(iv);
          if (d.error) { box.innerHTML = '<div class="err-box small" style="margin-top:12px">' + esc(d.error) + '</div><button class="btn outline" id="syAgain" style="margin-top:8px">Coba lagi</button>'; $('#syAgain', md.el).onclick = function () { md.close(); syncBankData(); }; return; }
          var r = d.result || {};
          var line = function (l, v, c) { return '<div class="sy-r' + (c ? ' ' + c : '') + '"><span>' + l + '</span><b>' + v + '</b></div>'; };
          box.innerHTML = '<div class="ok-box small" style="margin-top:12px"><b>✓ Sinkron selesai</b> — data TDES sudah sama dengan sheet DATA CREW ALL TEAM.</div><div class="sy-grid">' +
            line('Baris dibaca', r.total || 0) + line('Karyawan baru', r.inserted || 0, r.inserted ? 'g' : '') + line('Data diperbarui', r.updated || 0) +
            line('Mutasi / ganti jabatan', (r.movements || []).length) + line('Dinonaktifkan (tidak ada di sheet)', (r.deactivated || []).length, (r.deactivated || []).length ? 'r' : '') +
            line('Aktif kembali', r.reactivated || 0) + line('Dilewati (tanpa NIK / duplikat)', (r.skippedNoNik || []).length + (r.duplicates || []).length) +
            line('Area karyawan dikoreksi', r.areaFixed || 0) + line('Outlet dinonaktifkan', (r.closedOutlets || []).length) + '</div>' +
            (r.authoritative === false ? '<div class="err-box small" style="margin-top:10px"><b>Agent masih versi lama</b> — struktur sheet belum dibaca penuh. Perbarui kode TDES Sync Agent (lihat panduan v2.10), lalu sinkron lagi.</div>' : '') +
            (r.sheet && r.sheet.columns ? '<div class="section-t">Struktur sheet yang terbaca</div><div class="xs">Sheet <b>' + esc(r.sheet.sheet || '') + '</b> · header di baris ' + esc(r.sheet.header_row) + ' · ' + nf(r.sheet.rows, 0) + ' baris karyawan<br>' +
              r.sheet.columns.map(function (c) { return esc(c.header) + ' <span class="muted">(' + esc(c.column) + ')</span>'; }).join(' · ') + '<br>' +
              (r.sheet.area_source === 'SHEET' ? 'Area: dari kolom AREA.' : 'Area: kolom AREA tidak ada → area outlet tetap; outlet yang ganti Area Manager ikut area AM tersebut.') +
              ((r.sheet.ignored || []).length ? '<br><span class="muted">Diabaikan: ' + r.sheet.ignored.map(esc).join(', ') + '</span>' : '') + '</div>' : '') +
            ((r.areaManagers || []).length ? '<div class="section-t">Area &amp; Area Manager (dari sheet)</div><div class="xs">' + r.areaManagers.map(function (x) { return esc(x.area) + ' — ' + esc(x.am); }).join('<br>') + '</div>' : '') +
            (r.deactivationBlocked ? '<div class="err-box small" style="margin-top:10px"><b>Penonaktifan dibatalkan pengaman.</b> Lebih dari 15% karyawan hilang dari sheet sekaligus — biasanya karena sheet sedang diedit/terhapus tidak sengaja. Data karyawan lain tetap diperbarui. Periksa sheet, lalu sinkron lagi.</div>' : '') +
            ((r.deactivated || []).length ? '<div class="section-t">Dinonaktifkan</div><div class="xs">' + r.deactivated.slice(0, 30).map(function (x) { return esc(x.name || x.nik || x) + (x.nik ? ' (' + esc(x.nik) + ')' : ''); }).join(', ') + '</div>' : '') +
            ((r.warnings || []).length ? '<div class="section-t">Catatan</div><div class="xs">' + r.warnings.slice(0, 40).map(esc).join('<br>') + '</div>' : '');
          if (/^#\/(admin\/employees|employees)/.test(location.hash)) Router.render();
        }, function (e) { clearInterval(iv); box.innerHTML = '<div class="err-box small" style="margin-top:12px">' + esc(e.message) + '</div>'; });
      };
    }, fail);
  };
})();

/* ---------- Update otomatis: halaman memuat versi terbaru setelah .bat dijalankan ---------- */
(function () {
  if (!window.TDES_BUILD || !window.fetch) return;
  var asked = false;
  function check() {
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.build || j.build === window.TDES_BUILD) return;
      // jangan memuat ulang saat peserta sedang mengerjakan post-test
      if (/^#\/me\/test\//.test(location.hash)) {
        if (asked) return; asked = true;
        toast('Versi baru TDES tersedia. Halaman diperbarui setelah post-test selesai.', 'ok');
        return;
      }
      // buka alamat dengan ?b=<versi> agar index.html lama dari cache browser terlewati (sekali saja per versi)
      var k = 'tdes_upd_' + j.build;
      try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) { }
      location.replace(location.pathname + '?b=' + j.build + location.hash);
    }).catch(function () { });
  }
  setTimeout(check, 1500);
  setInterval(check, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
  window.addEventListener('hashchange', function () { if (asked && !/^#\/me\/test\//.test(location.hash)) check(); });
})();
