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

  // ---------- Sinkron Bank Data ----------
  window.syncBankData = function () {
    call('emp.syncStatus').then(function (s) {
      var last = s.last;
      modal({ title: 'Sinkronisasi Bank Data', body:
        '<div class="banner green">' + ic('refresh') + '<div><b>Berjalan otomatis setiap jam</b> lewat <b>TDES Sync Agent</b> (Apps Script yang membaca sheet DATA CREW ALL TEAM + LIST OUTLET).</div></div>' +
        (last ? '<dl class="kv" style="margin-top:12px"><dt>Terakhir</dt><dd>' + fdate(last.at, true) + '</dd><dt>Karyawan baru</dt><dd>' + (last.inserted || 0) + '</dd><dt>Mutasi</dt><dd>' + (last.movements || 0) +
          '</dd><dt>Dinonaktifkan (resign)</dt><dd>' + (last.deactivated || 0) + (last.blocked ? ' — <b style="color:#D82C27">dibatalkan pengaman</b>' : '') + '</dd></dl>' : '<p class="small muted">Belum ada sinkron.</p>') +
        '<div class="info-box" style="margin-top:12px">Perlu sinkron sekarang? Buka <b>script.google.com → TDES Sync Agent</b>, pilih fungsi <b>sinkronSekarang</b>, klik <b>Run</b>. Riwayat lengkap ada di tab Import Log.</div>' });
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
