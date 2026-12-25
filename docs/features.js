/*
 * TDES v2.4 — fitur pengembangan Self Learning
 *  1. Pengingat otomatis H-x ke peserta (WhatsApp pribadi)      → WhatsApp Report Center › Pengingat Peserta
 *  3. Analisis butir soal                                       → Bank Materi & Soal › Post-Test › Analisis Soal
 *  4. Badge & sertifikat digital Grade A                         → Profil peserta, My Learning, Laporan Final (cek)
 *  5. Backup data (unduh Excel + backup mingguan otomatis)      → Administration › System Settings
 */
(function () {
  function route(pattern, fn) { Router.routes.unshift({ re: new RegExp('^' + pattern + '$'), fn: fn }); }
  function tdate(s) { return s ? fdate(String(s).slice(0, 10)) : '–'; }

  /* =========================================================== 1. PENGINGAT OTOMATIS */
  var PH = [['{nama}', 'Nama peserta'], ['{program}', 'Nama program'], ['{sisa_hari}', 'mis. 3 hari'], ['{batas}', 'Tanggal batas'], ['{selesai}', 'Materi selesai'], ['{wajib}', 'Materi wajib'], ['{belum}', 'Daftar materi belum selesai'], ['{link}', 'Alamat TDES']];
  window.renderReminderTab = function (b, st) {
    b.innerHTML = loadingHtml();
    call('wa.reminderGet').then(function (d) {
      var c = d.config;
      var progOpts = d.programs.map(function (p) { return { v: p.id, l: p.name + ' · sisa ' + p.days_left + ' hari' }; });
      b.innerHTML = '<div class="cols c21"><div class="card" id="remf"><div class="card-h"><h3>Pengingat otomatis ke peserta</h3>' + (c.enabled ? chip('ACTIVE', 'Aktif') : chip('DRAFT', 'Nonaktif')) + '</div>' +
        '<p class="small muted" style="margin-top:-4px">Setiap peserta yang <b>belum menyelesaikan</b> semua materi menerima pesan WhatsApp pribadi (nomor HP dari Bank Data) pada hari-hari sebelum batas waktu. Peserta yang sudah selesai tidak dikirimi. Setiap pengingat hanya terkirim satu kali per peserta.</p>' +
        '<label class="rem-sw"><input type="checkbox" name="enabled"' + (c.enabled ? ' checked' : '') + '><i class="sw"></i><b>Aktifkan pengingat otomatis</b></label>' +
        '<div class="grid g3" style="margin-top:12px">' +
        field('Kirim pada H-… (hari sebelum batas)', '<input class="input" name="days" value="' + esc(c.days.join(', ')) + '" placeholder="7, 3, 1" inputmode="numeric">', 'Pisahkan dengan koma. Contoh 7, 3, 1 = seminggu, 3 hari, dan sehari sebelum batas.') +
        field('Jam kirim', '<input class="input" type="time" name="time" value="' + esc(c.time) + '">', 'Waktu WIB. Pengiriman berjalan otomatis tiap jam.') +
        '<div class="rem-ld"><div class="rem-lbl">Ringkasan ke Store Leader</div><label class="rem-sw sm"><input type="checkbox" name="leader"' + (c.leader ? ' checked' : '') + '><i class="sw"></i><span class="t">Kirim daftar tim yang belum selesai</span></label></div></div>' +
        field('Isi pesan ke peserta', '<textarea class="input" name="template" rows="9" style="font-family:inherit">' + esc(c.template) + '</textarea>',
          'Klik kode di bawah untuk menyisipkan data otomatis. <a href="javascript:void 0" id="remReset">Kembalikan ke pesan bawaan</a>') +
        '<div class="rem-ph">' + PH.map(function (p) { return '<span data-ph="' + p[0] + '" title="' + esc(p[1]) + '">' + p[0] + '</span>'; }).join('') + '</div>' +
        '<div class="btn-row" style="margin-top:14px"><button class="btn primary" id="remSave">' + ic('check') + 'Simpan pengaturan</button></div></div>' +
        '<div><div class="card" style="margin-bottom:12px"><div class="card-h"><h3>Pratinjau & kirim sekarang</h3></div>' +
        (progOpts.length ? field('Program aktif', sel('rprog', progOpts, progOpts[0].v, 'class="input" id="rprog"')) + '<div id="remPv">' + loadingHtml() + '</div>' +
          '<button class="btn dark block" id="remNow" style="margin-top:10px">' + ic('whatsapp') + 'Kirim pengingat sekarang</button>' +
          '<div class="xs muted" style="margin-top:6px">Untuk kebutuhan mendadak — tidak menunggu jadwal H-x.</div>'
          : empty('Tidak ada program aktif', 'Pengingat berjalan saat ada program yang sedang berlangsung.')) + '</div>' +
        '<div class="card" style="margin-bottom:12px"><div class="card-h"><h3>Jadwal berikutnya</h3></div>' + (d.programs.length ? d.programs.map(function (p) {
          return '<div class="list-i"><div style="flex:1;min-width:0"><div class="small b">' + esc(p.name) + '</div><div class="xs muted">Batas ' + tdate(p.end_date) + ' · sisa ' + p.days_left + ' hari</div></div>' +
            (p.next_reminder ? '<span class="chip ' + (c.enabled ? 'prog' : 'ns') + '">H-' + p.next_reminder.h + ' · ' + tdate(p.next_reminder.date) + ' ' + esc(c.time) + '</span>' : '<span class="chip ns">tidak ada</span>') + '</div>';
        }).join('') : '<div class="small muted">–</div>') + '</div>' +
        '<div class="card"><div class="card-h"><h3>Riwayat pengingat</h3></div>' + (d.history.length ? d.history.map(function (h) {
          var m = String(h.key).match(/:H(-?\d+)(:MANUAL)?/);
          return '<div class="list-i"><div style="flex:1"><div class="small b">' + (m ? (m[2] ? 'Manual' : 'H-' + m[1]) : 'Pengingat') + ' · ' + fdate(h.at, true) + '</div><div class="xs muted">' + h.ok + ' pesan' + (h.failed ? ' · ' + h.failed + ' gagal' : '') + '</div></div></div>';
        }).join('') : '<div class="small muted">Belum ada pengingat terkirim.</div>') + '</div></div></div>' +
        (d.test_mode ? '<div class="info-box small" style="margin-top:12px">Mode TEST: pesan hanya dicatat di Log Pengiriman. Isi token Wablas di tab <b>Gateway Wablas</b> agar benar-benar terkirim.</div>' : '');
      var ta = $('[name=template]', b);
      $$('[data-ph]', b).forEach(function (x) { x.onclick = function () { var s = ta.selectionStart || ta.value.length; ta.value = ta.value.slice(0, s) + x.getAttribute('data-ph') + ta.value.slice(ta.selectionEnd || s); ta.focus(); }; });
      $('#remReset').onclick = function () { ta.value = c.default_template; };
      $('#remSave').onclick = function () {
        var v = vals($('#remf'));
        call('wa.reminderSave', { enabled: $('[name=enabled]', b).checked, days: v.days, time: v.time, leader: $('[name=leader]', b).checked, template: v.template })
          .then(function () { toast('Pengaturan pengingat tersimpan.', 'ok'); renderReminderTab(b, st); }, fail);
      };
      var pvBox = $('#remPv');
      var loadPv = function () {
        if (!pvBox) return;
        pvBox.innerHTML = loadingHtml();
        call('wa.reminderPreview', { program_id: $('#rprog').value, template: ta.value }).then(function (r) {
          pvBox.innerHTML = '<div class="rem-kpi"><div><b>' + r.incomplete + '</b><span>belum selesai</span></div><div><b>' + r.members + '</b><span>akan dikirimi</span></div><div><b>' + r.no_phone + '</b><span>tanpa No. HP</span></div></div>' +
            (r.sample.length ? '<div class="wa-bubble"><div class="xs b" style="color:#128C7E">' + esc(r.sample[0].to) + '</div>' + esc(r.sample[0].text).replace(/\*([^*]+)\*/g, '<b>$1</b>').replace(/\n/g, '<br>') + '</div>'
              : '<div class="ok-box small">Semua peserta sudah selesai atau sudah menerima pengingat hari ini.</div>');
          var bt = $('#remNow'); if (bt) bt.disabled = !r.ready;
        }, function (e) { pvBox.innerHTML = '<div class="err-box small">' + esc(e.message) + '</div>'; });
      };
      if (pvBox) { $('#rprog').onchange = loadPv; loadPv(); }
      var bn = $('#remNow');
      if (bn) bn.onclick = function () {
        confirmBox('Kirim pengingat WhatsApp sekarang ke semua peserta yang belum selesai pada program ini?', 'Kirim').then(function (y) {
          if (!y) return;
          bn.disabled = true; bn.innerHTML = 'Mengirim…';
          call('wa.reminderSendNow', { program_id: $('#rprog').value }).then(function (r) {
            toast((r.queued + r.sent) + ' pengingat dikirim' + (r.test ? ', ' + r.test + ' tercatat (mode TEST)' : '') + (r.no_phone ? ' · ' + r.no_phone + ' tanpa No. HP' : '') + '.', 'ok');
            renderReminderTab(b, st);
          }, function (e) { bn.disabled = false; fail(e); });
        });
      };
    }, function (e) { b.innerHTML = '<div class="err-box">' + esc(e.message) + '</div>'; });
  };

  /* =========================================================== 3. ANALISIS BUTIR SOAL */
  route('assessment/([\\w-]+)/analysis', function (id) {
    var q = Router.query();
    var crumbs = ['PIQ Self Learning', 'Bank Materi & Soal', 'Analisis Soal'];
    view(pageHead('Analisis Soal', '', '', crumbs) + loadingHtml());
    call('test.itemAnalysis', { assessment_id: id, program_id: q.program || '', first_only: q.first === '1' }).then(function (d) {
      var progSel = '<select class="input sm" id="iaP"><option value="">Semua program</option>' + d.programs.map(function (p) { return '<option value="' + p.id + '"' + (q.program === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select>';
      var lvl = function (r) { return r.level ? '<span class="chip ' + ({ Mudah: 'done', Sedang: 'prog', Sulit: 'over' }[r.level]) + '">' + r.level + '</span>' : '–'; };
      var h = pageHead('Analisis Soal', esc(d.assessment.title), '<a class="btn outline" href="#/assessment/' + esc(id) + '">' + ic('back') + 'Kembali ke Post-Test</a>', crumbs) +
        '<div class="filters ia-f"><div class="f"><label>Program</label>' + progSel + '</div><div class="f"><label>Percobaan</label><select class="input sm" id="iaF"><option value="">Semua percobaan</option><option value="1"' + (q.first === '1' ? ' selected' : '') + '>Hanya percobaan pertama</option></select></div></div>' +
        (d.attempts ? '<div class="kpis">' + kpi('Peserta mengerjakan', d.attempts, 'percobaan dikumpulkan', 'dark') + kpi('Rata-rata nilai', d.avg_score === null ? '–' : nf(d.avg_score), 'dari 100', 'green') +
          kpi('Lulus', d.pass_rate === null ? '–' : nf(d.pass_rate) + '%', 'mencapai passing grade', 'yellow') + kpi('Soal sulit', d.hard, '< 50% menjawab benar', 'red') + '</div>' +
          (d.flagged ? '<div class="info-box small" style="margin:12px 0"><b>' + d.flagged + ' soal perlu ditinjau.</b> Soal yang banyak salah bisa berarti materinya belum jelas, pilihan jawabannya membingungkan, atau kunci jawabannya keliru. Soal yang tidak membedakan peserta paham dan belum paham kurang efektif sebagai alat ukur.</div>' : '') +
          '<div class="card"><div class="card-h"><h3>Per soal</h3><span class="small muted">Urut dari yang paling sering salah</span></div><div id="iaT"></div></div>' +
          '<div class="card" style="margin-top:12px"><div class="card-h"><h3>Sebaran jawaban</h3><span class="small muted">Pilihan benar ditandai hijau</span></div><div class="ia-grid">' +
          d.questions.map(function (r) {
            return '<div class="ia-q"><div class="small b">' + r.no + '. ' + esc(r.text) + '</div><div class="xs muted" style="margin:2px 0 8px">' + (r.pct_correct === null ? '–' : nf(r.pct_correct) + '% benar') + ' · ' + r.level + (r.discrimination !== null ? ' · daya beda ' + nf(r.discrimination) : '') + '</div>' +
              r.options.map(function (o) { return '<div class="ia-o' + (o.is_correct ? ' ok' : '') + '"><span class="ia-l">' + o.label + '</span><span class="ia-t">' + esc(o.text) + '</span><span class="ia-b"><i style="width:' + o.pct + '%"></i></span><span class="ia-p">' + nf(o.pct) + '%</span></div>'; }).join('') +
              (r.blank ? '<div class="xs muted" style="margin-top:4px">' + r.blank + ' tidak menjawab</div>' : '') + (r.flag ? '<div class="xs ia-flag">⚠ ' + esc(r.flag) + '</div>' : '') + '</div>';
          }).join('') + '</div></div>'
          : '<div class="card">' + empty('Belum ada data', 'Analisis muncul setelah peserta mengumpulkan post-test ini.', 'chart') + '</div>');
      view(h);
      var reload = function () { Router.go('assessment/' + id + '/analysis?program=' + encodeURIComponent($('#iaP').value) + '&first=' + $('#iaF').value); };
      $('#iaP').onchange = reload; $('#iaF').onchange = reload;
      if (d.attempts) DataTable($('#iaT'), {
        rows: d.questions.slice().sort(function (a, b) { return (a.pct_correct === null ? 999 : a.pct_correct) - (b.pct_correct === null ? 999 : b.pct_correct); }), pageSize: 50, search: false,
        exportName: 'Analisis_Soal_' + d.assessment.title.replace(/\W+/g, '_'),
        columns: [{ key: 'no', label: 'No' }, { key: 'text', label: 'Soal', render: function (r) { return '<div class="small" style="max-width:420px">' + esc(r.text) + '</div>'; } },
          { key: 'pct_correct', label: '% Benar', render: function (r) { return r.pct_correct === null ? '–' : '<div style="min-width:90px"><b>' + nf(r.pct_correct) + '%</b><div class="bar"><i style="width:' + r.pct_correct + '%" class="' + (r.pct_correct < 50 ? 'w' : '') + '"></i></div></div>'; } },
          { key: 'level', label: 'Tingkat', render: lvl },
          { key: 'discrimination', label: 'Daya beda', render: function (r) { return r.discrimination === null ? '<span class="xs muted">min. 6 peserta</span>' : nf(r.discrimination); } },
          { key: 'top_wrong', label: 'Jawaban salah terbanyak', render: function (r) { return r.top_wrong ? '<div class="xs">' + esc(r.top_wrong) + ' <b>(' + nf(r.top_wrong_pct) + '%)</b></div>' : '–'; } },
          { key: 'flag', label: 'Catatan', render: function (r) { return r.flag ? '<span class="xs ia-flag">' + esc(r.flag) + '</span>' : ''; } }]
      });
    }, fail);
  });

  /* =========================================================== 4. BADGE & SERTIFIKAT */
  var BC = { red: ['#FDEDEC', '#D82C27'], green: ['#EAF6EA', '#2F8A31'], yellow: ['#FFF7D6', '#8A6A00'], dark: ['#EDEDED', '#383838'] };
  var ALL_BADGES = [['FIRST', 'Langkah Pertama', 'flag'], ['GRADE_A', 'Bintang A', 'star'], ['PERFECT', 'Nilai Sempurna', 'award'], ['ON_TIME', 'Tepat Waktu', 'clock'], ['STREAK3', 'Konsisten Juara', 'fire']];
  window.renderAchievements = function (el, empId, mobile) {
    if (!el) return;
    el.innerHTML = '<div class="' + (mobile ? 'pcard' : 'card') + '">' + loadingHtml() + '</div>';
    call('me.achievements', empId ? { employee_id: empId } : {}).then(function (d) {
      var got = {}; d.badges.forEach(function (x) { got[x.code] = x; });
      var badges = ALL_BADGES.map(function (a) {
        var x = got[a[0]], col = x ? BC[x.color] : ['#F4F1EC', '#B5AEA3'];
        return '<div class="bdg' + (x ? '' : ' off') + '" title="' + esc(x ? x.desc : 'Belum diraih') + '"><div class="bdg-i" style="background:' + col[0] + ';color:' + col[1] + '">' + ic(a[2]) + (x && x.count > 1 ? '<em>' + x.count + '</em>' : '') + '</div><div class="bdg-t">' + a[1] + '</div></div>';
      }).join('');
      var certs = d.certificates.length ? d.certificates.map(function (c, i) {
        return '<div class="cert-i"><div class="cert-ic">' + ic('award') + '</div><div style="flex:1;min-width:0"><div class="small b">' + esc(c.program) + '</div><div class="xs muted">Grade A · nilai ' + nf(c.score) + ' · ' + esc(c.no) + '</div></div>' +
          '<button class="btn primary sm" data-cert="' + i + '">' + ic('download') + (mobile ? '' : 'Sertifikat') + '</button></div>';
      }).join('') : '<div class="small muted">Sertifikat diberikan untuk program dengan <b>Grade A (nilai ≥ 90)</b> setelah program berakhir.</div>';
      el.innerHTML = '<div class="' + (mobile ? 'pcard' : 'card') + ' ach"><div class="card-h" style="margin-bottom:10px"><h3>Pencapaian</h3><span class="small muted">' + d.badges.length + ' dari ' + ALL_BADGES.length + ' badge</span></div>' +
        '<div class="bdg-row">' + badges + '</div><div class="section-t">Sertifikat digital</div>' + certs + '</div>';
      $$('[data-cert]', el).forEach(function (b) { b.onclick = function () { printCertificate(d.certificates[Number(b.getAttribute('data-cert'))], d.employee); }; });
    }, function (e) { el.innerHTML = /akun ini tidak terhubung/i.test(e.message) ? '' : '<div class="err-box small">' + esc(e.message) + '</div>'; });
  };
  window.renderCertBanner = function (el) {
    if (!el) return;
    call('me.achievements').then(function (d) {
      var c = d.certificates.filter(function (x) { return (Date.now() - Date.parse(String(x.end_date).slice(0, 10))) < 45 * 864e5; })[0];
      if (!c) return;
      el.innerHTML = '<div class="pcard cert-new"><div class="cert-ic">' + ic('award') + '</div><div style="flex:1;min-width:0"><div class="b">Selamat! Kamu meraih Grade A 🎉</div><div class="xs">' + esc(c.program) + ' · nilai ' + nf(c.score) + '</div></div><button class="btn sm" id="cnb">' + ic('download') + 'Sertifikat</button></div>';
      $('#cnb', el).onclick = function () { printCertificate(c, d.employee); };
    }, function () { });
  };
  function fmtLong(s) { var d = new Date(String(s).slice(0, 10) + 'T00:00:00'); return d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear(); }
  window.printCertificate = function (c, emp) {
    var logo = new URL('img/logo.png', location.href).href, mark = new URL('img/mark.png', location.href).href;
    var html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Sertifikat ' + esc(emp.name) + ' - ' + esc(c.program) + '</title>' +
      '<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet">' +
      '<style>@page{size:A4 landscape;margin:0}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0;font-family:Poppins,Arial,sans-serif;color:#383838;background:#eee}' +
      '.pg{width:297mm;height:210mm;margin:0 auto;background:#FFFBF4;position:relative;overflow:hidden}' +
      '.frame{position:absolute;inset:10mm;border:3px solid #383838;border-radius:18px}' +
      '.band{position:absolute;left:0;top:0;bottom:0;width:62mm;background:#D82C27}' +
      '.band:before{content:"";position:absolute;inset:0;background:radial-gradient(circle,rgba(253,201,10,.95) 0 4px,transparent 5px) 0 0/34px 34px;opacity:.9}' +
      '.band:after{content:"";position:absolute;left:-30mm;bottom:-30mm;width:80mm;height:80mm;border-radius:50% 50% 50% 0;background:#47AF48;transform:rotate(-30deg)}' +
      '.badge{position:absolute;left:12mm;top:20mm;width:40mm;background:#fff;border:2.5px solid #383838;border-radius:14px;padding:4mm;box-shadow:4px 4px 0 #383838;z-index:2}.badge img{width:100%;display:block}' +
      '.seal{position:absolute;left:16mm;bottom:26mm;width:32mm;height:32mm;border-radius:50%;background:#FDC90A;border:2.5px solid #383838;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:2;font-weight:800}' +
      '.seal b{font-size:30px;line-height:1}.seal span{font-size:8px;letter-spacing:1px}' +
      '.ct{position:absolute;left:78mm;right:20mm;top:22mm;bottom:20mm;display:flex;flex-direction:column}' +
      '.k{font-size:11px;letter-spacing:4px;font-weight:600;color:#D82C27}.t{font-size:44px;font-weight:800;line-height:1.05;margin:2mm 0 0;letter-spacing:-.5px}' +
      '.stripe{width:60mm;height:5px;border-radius:5px;background:linear-gradient(90deg,#D82C27 0 60%,#FDC90A 60% 80%,#47AF48 80%);margin:5mm 0 8mm}' +
      '.g{font-size:13px;color:#6E6A64}.n{font-size:36px;font-weight:700;margin:2mm 0 1mm;color:#262626}.m{font-size:12.5px;color:#6E6A64}' +
      '.d{font-size:14px;line-height:1.6;margin-top:7mm;max-width:170mm}.d b{color:#D82C27}' +
      '.ft{margin-top:auto;display:flex;align-items:flex-end;justify-content:space-between;gap:10mm}.sg{text-align:center;min-width:60mm}.sg .l{border-top:1.5px solid #383838;padding-top:2mm;font-size:11px;font-weight:600}.sg .r{font-size:10px;color:#6E6A64}' +
      '.no{font-size:9.5px;color:#8A847B;text-align:right}.no b{display:block;font-size:11px;color:#383838;letter-spacing:.5px}' +
      '.wm{position:absolute;right:16mm;top:16mm;width:34mm;opacity:.12}' +
      '@media screen{body{padding:20px}.pg{box-shadow:0 10px 40px rgba(0,0,0,.2)}.tip{max-width:297mm;margin:0 auto 12px;font-size:13px;background:#fff;border-radius:10px;padding:10px 14px}}@media print{.tip{display:none}body{background:none}}</style></head><body>' +
      '<div class="tip">Pilih <b>Simpan sebagai PDF</b> pada jendela cetak untuk mengunduh sertifikat. Atur tata letak <b>Landscape</b> bila diminta.</div>' +
      '<div class="pg"><div class="band"></div><div class="badge"><img src="' + logo + '"></div><div class="seal"><b>A</b><span>GRADE</span></div><img class="wm" src="' + mark + '"><div class="frame"></div>' +
      '<div class="ct"><div class="k">TALENT DEVELOPMENT ENTERPRISE SYSTEM</div><div class="t">Sertifikat<br>Pencapaian</div><div class="stripe"></div>' +
      '<div class="g">Dengan bangga diberikan kepada</div><div class="n">' + esc(emp.name) + '</div><div class="m">NIK ' + esc(emp.id) + (emp.position ? ' · ' + esc(emp.position) : '') + (emp.outlet ? ' · ' + esc(emp.outlet) : '') + '</div>' +
      '<div class="d">atas pencapaian <b>Grade A</b> dengan nilai akhir <b>' + nf(c.score) + '</b> pada program <b>' + esc(c.program) + '</b>. Terima kasih telah terus belajar dan berkembang bersama Kabobs Premium Kebab.</div>' +
      '<div class="ft"><div class="sg"><div style="height:16mm"></div><div class="l">Talent Development</div><div class="r">Kabobs Premium Kebab</div></div>' +
      '<div class="no">Diterbitkan ' + fmtLong(c.issued) + '<b>' + esc(c.no) + '</b>Nomor dapat diverifikasi oleh tim Talent Development</div></div></div></div>' +
      '<script>window.onload=function(){setTimeout(function(){window.print()},700)}<\/script></body></html>';
    var w = window.open('', '_blank');
    if (!w) { toast('Izinkan pop-up untuk mengunduh sertifikat.', 'err'); return; }
    w.document.open(); w.document.write(html); w.document.close();
  };
  window.verifyCertDialog = function () {
    modal({ title: 'Cek keaslian sertifikat', body: field('Nomor sertifikat', '<input class="input" name="no" placeholder="TDES/202701/00000/AB12CD" autocapitalize="characters">') + '<div id="vfr"></div>',
      buttons: [{ label: 'Tutup' }, { label: ic('check') + 'Cek', cls: 'primary', fn: function (ov) {
        var box = $('#vfr', ov);
        return call('sl.verifyCertificate', { no: $('[name=no]', ov).value }).then(function (r) {
          box.innerHTML = '<div class="ok-box small"><b>✓ Sertifikat VALID</b><br>' + esc(r.name) + ' (NIK ' + esc(r.employee_id) + ')<br>' + esc(r.program) + ' · nilai ' + nf(r.score) + ' · Grade ' + esc(r.grade) + '</div>';
          return false;
        }, function (e) { box.innerHTML = '<div class="err-box small">✕ ' + esc(e.message) + '</div>'; return false; });
      } }] });
  };

  /* =========================================================== 5. BACKUP DATA */
  window.renderBackup = function (el) {
    if (!el) return;
    call('sys.backupInfo').then(function (d) {
      el.innerHTML = '<div class="card" style="margin-top:12px" id="bkc"><div class="card-h"><h3>Backup Data</h3>' + (d.last_auto ? chip('ACTIVE', 'Otomatis aktif') : chip('DRAFT', 'Otomatis belum aktif')) + '</div>' +
        '<p class="small muted" style="margin-top:-4px">Paket gratis Supabase tidak menyediakan backup. Simpan salinan data secara berkala: karyawan, program, nilai, riwayat, laporan, dan pengaturan (' + d.tables.length + ' tabel). Password & token WhatsApp <b>tidak</b> ikut disalin. File materi tetap aman di Supabase Storage.</p>' +
        '<dl class="kv"><dt>Backup otomatis terakhir</dt><dd>' + (d.last_auto ? fdate(d.last_auto, true) + (d.last_auto_file ? ' · <a href="' + esc(d.last_auto_file) + '" target="_blank" rel="noopener">buka di Google Drive</a>' : '') : '<span class="muted">belum pernah</span>') + '</dd>' +
        '<dt>Unduhan manual terakhir</dt><dd>' + (d.last_manual ? esc(d.last_manual) : '<span class="muted">belum pernah</span>') + '</dd></dl>' +
        '<div id="bkp"></div><button class="btn primary" id="bkdl" style="margin-top:10px">' + ic('download') + 'Unduh Backup (Excel)</button>' +
        '<div class="xs muted" style="margin-top:8px">Backup mingguan otomatis: jalankan fungsi <b>pasangOtomatis</b> sekali lagi di TDES Sync Agent (Apps Script). Setiap Minggu malam data disalin ke folder <b>TDES Backup</b> di Google Drive Anda (8 salinan terakhir disimpan).</div></div>';
      $('#bkdl').onclick = function () { downloadBackup(d.tables); };
    }, function () { el.innerHTML = ''; });
  };
  function downloadBackup(tables) {
    var bt = $('#bkdl'), box = $('#bkp');
    bt.disabled = true;
    var size = 6, parts = [], done = 0, all = {}, meta = null;
    for (var i = 0; i < tables.length; i += size) parts.push(tables.slice(i, i + size));
    var bar = function (p, t) { box.innerHTML = '<div class="small b">' + esc(t) + '</div><div class="bar" style="margin:6px 0 2px"><i style="width:' + p + '%"></i></div><div class="xs muted">' + Math.floor(p) + '%</div>'; };
    bar(1, 'Menyiapkan backup…');
    var next = function () {
      if (done >= parts.length) return finish();
      call('sys.backupDownload', { tables: parts[done], last: done === parts.length - 1 }).then(function (r) {
        meta = r; Object.keys(r.tables).forEach(function (t) { all[t] = r.tables[t]; });
        done++; bar(done / parts.length * 85, 'Mengambil data ' + done + ' / ' + parts.length + ' (' + Object.keys(all).length + ' tabel)');
        next();
      }, function (e) { bt.disabled = false; box.innerHTML = '<div class="err-box small">' + esc(e.message) + '</div>'; });
    };
    var finish = function () {
      bar(90, 'Membuat file Excel…');
      needLib('xlsx').then(function () {
        var X = window.XLSX, wb = X.utils.book_new();
        var info = [['TDES Backup Data'], ['Dibuat', new Date().toLocaleString('id-ID')], ['Versi aplikasi', meta.version], [], ['Tabel', 'Jumlah baris']];
        Object.keys(all).sort().forEach(function (t) { info.push([t, all[t].rows.length]); });
        X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(info), 'INFO');
        // Excel membatasi 32.767 karakter per sel (mis. detail log sinkron yang panjang) → dipotong agar file tetap terbentuk
        var fit = function (v) { return typeof v === 'string' && v.length > 32000 ? v.slice(0, 32000) + ' …[dipotong]' : (v && typeof v === 'object' ? fit(JSON.stringify(v)) : v); };
        Object.keys(all).sort().forEach(function (t) { X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([all[t].columns].concat(all[t].rows.map(function (r) { return r.map(fit); }))), t.slice(0, 31)); });
        var d = new Date(), nm = 'TDES_Backup_' + d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) + '.xlsx';
        try { X.writeFile(wb, nm); } catch (e) { bt.disabled = false; box.innerHTML = '<div class="err-box small">Gagal membuat file: ' + esc(e.message) + '</div>'; return; }
        bar(100, 'Selesai — ' + nm + ' terunduh');
        bt.disabled = false;
        toast('Backup tersimpan: ' + nm, 'ok');
      }, function (e) { bt.disabled = false; box.innerHTML = '<div class="err-box small">' + esc(e.message) + '</div>'; });
    };
    next();
  }
})();

/* =========================================================== PILIH BANYAK (bulk actions) */
(function () {
  function summary(r, verb) {
    var n = r.done, sk = r.skipped || [];
    if (n) toast(n + ' data ' + verb + (sk.length ? ' · ' + sk.length + ' dilewati' : '') + '.', 'ok');
    if (sk.length) modal({ title: sk.length + ' data dilewati', body: '<div class="info-box small" style="margin-bottom:10px">Data berikut tidak diproses. Data lainnya tetap ' + verb + '.</div>' +
      sk.map(function (x) { return '<div class="list-i"><div class="small">' + esc(x.reason) + '</div></div>'; }).join('') });
    return r;
  }
  function run(action, payload, verb) {
    return call(action, payload).then(function (r) { summary(r, verb); _progCache = null; setTimeout(function () { Router.render(); }, 50); return r; });
  }
  function ids(rows, k) { return rows.map(function (x) { return x[k || 'id']; }); }
  function ask(msg, ok, danger) { return confirmBox(msg, ok, danger); }

  window.bulkOf = function (kind, a1, a2, a3) {
    if (kind === 'materials') {
      if (!can('sl.content')) return null;
      return { key: 'id', actions: [
        { label: 'Terbitkan', icon: 'check', fn: function (rows) { return run('lib.bulk', { ids: ids(rows), action: 'publish' }, 'diterbitkan'); } },
        { label: 'Arsipkan', icon: 'lock', fn: function (rows) { return ask('Arsipkan ' + rows.length + ' materi? Materi arsip tidak muncul di pilihan Buat Program, tetapi tetap bisa dikembalikan.', 'Arsipkan').then(function (y) { return y ? run('lib.bulk', { ids: ids(rows), action: 'archive' }, 'diarsipkan') : false; }); } },
        { label: 'Hapus', icon: 'trash', cls: 'danger', del: true, fn: function (rows) {
          return ask('Hapus ' + rows.length + ' materi secara permanen?\n\nFile materi dan post-test yang terkait ikut dihapus. Materi yang masih dipakai program akan dilewati otomatis.', 'Hapus permanen', true)
            .then(function (y) { return y ? run('lib.bulk', { ids: ids(rows), action: 'delete' }, 'dihapus') : false; }); } }] };
    }
    if (kind === 'tests') {
      if (!can('sl.test')) return null;
      return { key: 'id', actions: [
        { label: 'Aktifkan', icon: 'check', fn: function (rows) { return run('test.bulk', { ids: ids(rows), action: 'activate' }, 'diaktifkan'); } },
        { label: 'Arsipkan', icon: 'lock', fn: function (rows) { return run('test.bulk', { ids: ids(rows), action: 'archive' }, 'diarsipkan'); } },
        { label: 'Hapus', icon: 'trash', cls: 'danger', fn: function (rows) {
          return ask('Hapus ' + rows.length + ' post-test? Post-test yang masih dipakai program akan dilewati otomatis.', 'Hapus', true)
            .then(function (y) { return y ? run('test.bulk', { ids: ids(rows), action: 'delete' }, 'dihapus') : false; }); } }] };
    }
    if (kind === 'programs') {
      if (!can('sl.program')) return null;
      return { key: 'id', actions: [
        { label: 'Tutup', icon: 'lock', fn: function (rows) { return ask('Tutup ' + rows.length + ' program? Peserta tidak bisa lagi mengerjakan materi & post-test.', 'Tutup program').then(function (y) { return y ? run('sl.bulkPrograms', { ids: ids(rows), action: 'close' }, 'ditutup') : false; }); } },
        { label: 'Hapus', icon: 'trash', cls: 'danger', fn: function (rows) {
          return new Promise(function (res) {
            modal({ title: 'Hapus ' + rows.length + ' program', body: '<div class="err-box small">Program berikut akan dihapus dari daftar, dashboard, laporan, WhatsApp, dan halaman peserta. Tercatat di Audit Log.</div>' +
              '<div class="small" style="margin:10px 0">' + rows.map(function (r) { return '• ' + esc(r.name); }).join('<br>') + '</div>' + field('Ketik HAPUS untuk konfirmasi', '<input class="input" name="confirm" autocomplete="off" placeholder="HAPUS">'),
              onClose: function () { res(false); },
              buttons: [{ label: 'Batal' }, { label: ic('trash') + 'Hapus', cls: 'primary', fn: function (ov) { return call('sl.bulkPrograms', { ids: ids(rows), action: 'delete', confirm: vals(ov).confirm }).then(function (r) { summary(r, 'dihapus'); _progCache = null; S.f.program_id = ''; res(r); setTimeout(function () { Router.render(); }, 50); }); } }] });
          });
        } }] };
    }
    if (kind === 'users') {
      if (!can('sys.users')) return null;
      return { key: 'id', can: function (u) { return u.id !== (S.boot.user && S.boot.user.id); }, actions: [
        { label: 'Aktifkan', icon: 'check', fn: function (rows) { return run('adm.bulkUsers', { ids: ids(rows), action: 'activate' }, 'diaktifkan'); } },
        { label: 'Nonaktifkan', icon: 'lock', fn: function (rows) { return ask('Nonaktifkan ' + rows.length + ' akun? Mereka tidak bisa login sampai diaktifkan lagi.', 'Nonaktifkan', true).then(function (y) { return y ? run('adm.bulkUsers', { ids: ids(rows), action: 'disable' }, 'dinonaktifkan') : false; }); } },
        { label: 'Reset password', icon: 'refresh', fn: function (rows) {
          return ask('Reset password ' + rows.length + ' akun? Mereka harus aktivasi ulang (NIK + 4 digit terakhir No. HP) saat login berikutnya.', 'Reset').then(function (y) {
            if (!y) return false;
            return call('adm.bulkUsers', { ids: ids(rows), action: 'reset' }).then(function (r) {
              summary(r, 'direset');
              var items = r.items || [];
              if (items.length) modal({ title: 'Password direset', size: 'lg', body: '<div class="info-box small">Peserta cukup login dengan NIK lalu verifikasi 4 digit terakhir No. HP untuk membuat password baru.' + (items.some(function (x) { return x.code; }) ? ' Akun tanpa No. HP memakai kode aktivasi di bawah.' : '') + '</div><div id="rsT" style="margin-top:10px"></div>' });
              var el = $('#rsT'); if (el) DataTable(el, { rows: items, search: false, exportName: 'Reset_Password', columns: [{ key: 'label', label: 'Username/NIK' }, { key: 'name', label: 'Nama' }, { key: 'code', label: 'Kode aktivasi' }] });
              setTimeout(function () { Router.render(); }, 50); return r;
            });
          });
        } }] };
    }
    if (kind === 'waRecipients') {
      if (!can('wa.send')) return null;
      return { key: 'id', actions: [{ label: 'Hapus', icon: 'trash', cls: 'danger', fn: function (rows) {
        return ask('Hapus ' + rows.length + ' penerima WhatsApp?', 'Hapus', true).then(function (y) { return y ? run('wa.bulkRecipients', { ids: ids(rows) }, 'dihapus') : false; }); } }] };
    }
    if (kind === 'tracker') {
      var progId = a1, cols = a2;
      var acts = [{ label: 'Excel terpilih', icon: 'download', fn: function (rows) { exportRows('Peserta_Terpilih', cols, rows); return Promise.resolve(false); } }];
      if (can('wa.send')) acts.unshift({ label: 'Kirim pengingat WA', icon: 'whatsapp', cls: 'primary', fn: function (rows) {
        var notDone = rows.filter(function (r) { return r.status !== 'COMPLETED'; }).length;
        return ask('Kirim pengingat WhatsApp pribadi ke ' + notDone + ' peserta terpilih yang belum selesai?' + (rows.length - notDone ? '\n(' + (rows.length - notDone) + ' yang sudah selesai dilewati.)' : ''), 'Kirim').then(function (y) {
          if (!y) return false;
          return call('wa.remindSelected', { program_id: progId, employee_ids: ids(rows, 'employee_id') }).then(function (r) {
            toast((r.queued + r.sent) + ' pengingat dikirim' + (r.test ? ' · ' + r.test + ' tercatat (mode TEST)' : '') + (r.no_phone ? ' · ' + r.no_phone + ' tanpa No. HP' : '') + (r.failed ? ' · ' + r.failed + ' gagal' : '') + '.', r.failed ? 'err' : 'ok');
            return r;
          });
        });
      } });
      return { key: 'employee_id', actions: acts };
    }
    return null;
  };
})();

/* =========================================================== SESI: keluar otomatis setelah 20 menit tanpa aktivitas */
(function () {
  var LIMIT = 20 * 60 * 1000, WARN = 2 * 60 * 1000, KEY = 'tdes_last_act';
  var last = Date.now(), wrote = 0, bar = null;
  function stored() { try { return +localStorage.getItem(KEY) || 0; } catch (e) { return 0; } }
  function lastAct() { return Math.max(last, stored()); }      // aktivitas di tab TDES lain juga dihitung
  function loggedIn() { return !!(window.S && S.boot && S.token); }
  function mark() {
    last = Date.now();
    if (last - wrote > 10000) { wrote = last; try { localStorage.setItem(KEY, String(last)); } catch (e) { } }
    if (bar) hide();
  }
  function hide() { if (bar) { bar.remove(); bar = null; } }
  function show(left) {
    if (!bar) {
      bar = document.createElement('div'); bar.className = 'idle-bar';
      bar.innerHTML = '<div><b>Masih di sana?</b> Sesi akan berakhir dalam <span class="idle-t"></span> karena tidak ada aktivitas.</div><button class="btn primary">Tetap masuk</button>';
      bar.querySelector('button').onclick = function () { wrote = 0; mark(); };
      document.body.appendChild(bar);
    }
    var s = Math.max(0, Math.ceil(left / 1000));
    bar.querySelector('.idle-t').textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2);
  }
  function mediaPlaying() {
    return [].some.call(document.querySelectorAll('video,audio'), function (m) { return !m.paused && !m.ended; });
  }
  function check() {
    if (!loggedIn()) { hide(); return; }
    if (mediaPlaying()) { mark(); return; }                   // menonton video materi = aktif
    var idle = Date.now() - lastAct();
    if (idle >= LIMIT) {
      hide();
      try { localStorage.removeItem(KEY); } catch (e) { }
      App.logout();
      setTimeout(function () { toast('Sesi berakhir karena tidak ada aktivitas selama 20 menit. Silakan masuk kembali.', 'err'); }, 300);
    } else if (idle >= LIMIT - WARN) show(LIMIT - idle);
    else hide();
  }
  ['pointerdown', 'keydown', 'wheel', 'touchstart', 'input'].forEach(function (ev) { document.addEventListener(ev, mark, { capture: true, passive: true }); });
  document.addEventListener('scroll', mark, { capture: true, passive: true });
  var mm = 0; document.addEventListener('mousemove', function () { var t = Date.now(); if (t - mm > 5000) { mm = t; mark(); } }, { passive: true });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') check(); });
  window.addEventListener('focus', check);
  // tab lain menekan "Tetap masuk" / ada aktivitas → sembunyikan peringatan di tab ini
  window.addEventListener('storage', function (e) { if (e.key === KEY && bar && Date.now() - lastAct() < LIMIT - WARN) hide(); });
  setInterval(check, 5000);
  // dibuka lagi setelah lama ditutup: hitung dari aktivitas terakhir yang tersimpan
  last = stored() || Date.now();
  window.TDES_IDLE = { limitMin: 20, check: check, mark: mark,
    _age: function (ms) { last = wrote = Date.now() - ms; try { localStorage.setItem(KEY, String(last)); } catch (e) { } } };
})();

/* =========================================================== RESET SESI POST-TEST (DQ karena insiden) */
(function () {
  window.canResetSession = function (a) {
    if (!a || !a.attempt_id || a.source !== 'TDES' || a.attempt_status === 'VOID') return false;
    if (!(can('sl.results'))) return false;
    return a.status === 'DISQUALIFIED' || a.status === 'EXPIRED' || a.status === 'IN_PROGRESS';
  };
  window.attemptChip = function (st, viol) {
    var map = { COMPLETED: ['ok', 'Selesai'], SUBMITTED: ['ok', 'Selesai'], DISQUALIFIED: ['err', 'Diskualifikasi'], EXPIRED: ['warn', 'Waktu habis'], IN_PROGRESS: ['warn', 'Masih terbuka'], VOID: ['', 'Direset'] };
    var m = map[st] || ['', st || '–'];
    return '<span class="chip ' + m[0] + '">' + m[1] + '</span>' + (viol ? ' <span class="vio-badge on" title="Pelanggaran anti-cheat">' + viol + 'x</span>' : '');
  };
  /** items: [{attempt_id, label}] → Promise(result|false) */
  window.resetSessionDialog = function (items) {
    return new Promise(function (res) {
      var reasons = ['Layar mati / HP terkunci saat tes', 'Aplikasi tertutup / ditinggal sebentar', 'Jaringan / koneksi terputus', 'Gangguan perangkat lain'];
      modal({ title: 'Reset sesi post-test' + (items.length > 1 ? ' (' + items.length + ')' : ''),
        body: '<div class="info-box small">Sesi lama <b>tidak dihapus</b>, tetapi ditandai <b>Direset</b>: tidak dihitung di laporan dan tidak memakai jatah percobaan. Peserta bisa mengerjakan ulang materi tersebut dari awal. Tercatat di Audit Log.</div>' +
          '<div class="small" style="margin:10px 0;max-height:140px;overflow:auto">' + items.map(function (x) { return '• ' + esc(x.label || x.attempt_id); }).join('<br>') + '</div>' +
          field('Alasan reset', '<select class="input" name="pick">' + reasons.map(function (r) { return '<option>' + esc(r) + '</option>'; }).join('') + '<option value="">Lainnya…</option></select>') +
          field('Keterangan (wajib bila "Lainnya")', '<input class="input" name="note" maxlength="200" placeholder="mis. Dikonfirmasi oleh AM via WhatsApp">'),
        onClose: function () { res(false); },
        buttons: [{ label: 'Batal' }, { label: ic('refresh') + 'Reset sesi', cls: 'primary', fn: function (ov) {
          var v = vals(ov), reason = [v.pick, v.note].filter(function (x) { return x && String(x).trim(); }).join(' — ');
          return call('test.resetSessions', { attempt_ids: items.map(function (x) { return x.attempt_id; }), reason: reason }).then(function (r) {
            if (r.done) toast(r.done + ' sesi direset. Peserta sudah bisa mengerjakan ulang — kabari peserta.', 'ok');
            if (r.skipped && r.skipped.length) modal({ title: r.skipped.length + ' sesi tidak direset', body: r.skipped.map(function (x) { return '<div class="list-i"><div class="small">' + esc(x.reason) + '</div></div>'; }).join('') });
            res(r);
          }); } }] });
    });
  };
  var prev = window.bulkOf;
  window.bulkOf = function (kind) {
    if (kind !== 'results') return prev.apply(this, arguments);
    if (!can('sl.results')) return null;
    var asA = function (r) { return { status: r.completion_status, source: r.source, attempt_id: r.attempt_id, attempt_status: r.attempt_status }; };
    return { key: 'id', can: function (r) { return canResetSession(asA(r)); }, actions: [{ label: 'Reset sesi', icon: 'refresh', cls: 'primary', fn: function (rows) {
      return resetSessionDialog(rows.map(function (r) { return { attempt_id: r.attempt_id, label: r.employee_name + ' · ' + r.material_name }; })).then(function (r) { if (r) setTimeout(function () { Router.render(); }, 50); return r; });
    } }] };
  };
})();
