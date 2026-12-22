/*
 * TDES — Wizard "Buat Program Bulanan" (satu halaman)
 *  1. Pilih bulan  → nama & tanggal program otomatis
 *  2. Tambah materi sebanyak yang dibutuhkan (Crew & Leader / Khusus Leader):
 *       unggah file materi (progress bar) + unggah/tempel soal post-test (langsung dicek)
 *  3. Simpan Draft atau Simpan & Publikasikan sekaligus
 * Rumus nilai tetap sama: nilai individu = rata-rata nilai materi yang wajib bagi peserta.
 */
(function () {
  var ACCEPT = '.pdf,.mp4,.webm,.mov,.m4v,.png,.jpg,.jpeg,.webp';
  var EXT_OK = /\.(pdf|mp4|webm|mov|m4v|png|jpe?g|webp)$/i;
  var DEF = { time_limit_min: 15, max_attempts: 2, passing_grade: 80, answer_key_visibility: 'HIDDEN' };
  var W = null; // state wizard

  function route(pattern, fn) { Router.routes.unshift({ re: new RegExp('^' + pattern + '$'), fn: fn }); }
  function typeOf(f) { var n = f.name.toLowerCase(); return /\.(mp4|webm|mov|m4v)$/.test(n) ? 'VIDEO' : /\.(png|jpe?g|webp)$/.test(n) ? 'IMAGE' : 'PDF'; }
  function tIc(t) { return t === 'VIDEO' ? 'play' : t === 'IMAGE' ? 'image' : 'doc'; }

  route('sl/programs/new', function () { wizard(null); });
  route('sl/programs/([\\w-]+)/edit', function (id) { wizard(id); });

  function wizard(id) {
    var crumbs = ['Learning Management', 'PIQ Self Learning', 'Monthly Learning Program', id ? 'Edit Draft' : 'Buat Program'];
    view(pageHead(id ? 'Edit Program (Draft)' : 'Buat Program Bulanan', '', '', crumbs) + loadingHtml());
    Promise.all([call('lib.list', { status: 'PUBLISHED' }), call('test.list'), id ? call('sl.program', { id: id }) : Promise.resolve(null)]).then(function (r) {
      var lib = r[0].filter(function (m) { return ['PDF', 'VIDEO', 'IMAGE'].indexOf(m.content_type) >= 0 && m.version_no; });
      var tests = r[1].filter(function (t) { return t.status === 'ACTIVE'; });
      var p = r[2] || {};
      if (p.id && p.status !== 'DRAFT') { toast('Hanya program Draft yang dapat diedit. Gunakan Revisi per materi untuk program aktif.', 'err'); return Router.go('sl/programs/' + p.id); }
      var now = new Date(), nx = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      var tgt = p.target_participant ? JSON.parse(p.target_participant) : { mode: 'ALL_OUTLET' };
      W = { id: id || '', lib: lib, tests: tests, seq: 0, year: p.year || nx.getFullYear(), month: p.month || (nx.getMonth() + 1),
        name: p.name || '', nameTouched: !!p.id, start: p.start_date || '', end: p.end_date || '', datesTouched: !!p.id,
        target: tgt, description: p.description || '', items: [] };
      (p.slots || []).forEach(function (s) {
        if (!s.material_id) return;
        W.items.push(newItem({ title: s.material_name, target: s.target || (/^L/.test(s.slot) ? 'LEADER' : 'ALL'), material_id: s.material_id, content_type: s.content_type,
          assessment_id: s.assessment_id, num_questions: s.num_questions, test: Object.assign({}, DEF, cleanCfg(s.test)) }));
      });
      if (!W.items.length) { W.items.push(newItem({})); }
      render(crumbs);
    }, fail);
  }
  function cleanCfg(t) { if (!t) return {}; var o = {}; ['time_limit_min', 'max_attempts', 'passing_grade', 'answer_key_visibility'].forEach(function (k) { if (t[k] !== '' && t[k] !== undefined && t[k] !== null) o[k] = t[k]; }); return o; }
  function newItem(o) {
    return Object.assign({ key: 'k' + (++W.seq), title: '', target: 'ALL', material_id: '', content_type: '', content: null, file: null, up: null,
      assessment_id: '', num_questions: 0, test_text: '', test_file: '', parsed: null, test: Object.assign({}, DEF), open: false }, o);
  }
  function autoName() { return 'PIQ Self Learning ' + BULAN[W.month - 1] + ' ' + W.year; }
  function autoDates() { var y = W.year, m = W.month, last = new Date(y, m, 0).getDate(), mm = (m < 10 ? '0' : '') + m; W.start = y + '-' + mm + '-01'; W.end = y + '-' + mm + '-' + last; }

  function render(crumbs) {
    if (!W.nameTouched) W.name = autoName();
    if (!W.datesTouched) autoDates();
    var yrs = []; for (var y = new Date().getFullYear() - 1; y <= new Date().getFullYear() + 2; y++) yrs.push({ v: y, l: String(y) });
    var h = pageHead(W.id ? 'Edit Program (Draft)' : 'Buat Program Bulanan', 'Tiga langkah: pilih bulan → tambah materi & soal → simpan / publikasikan. Jumlah materi bebas.', '', crumbs) +
      '<div class="wz">' +
      '<div class="card wz-step"><div class="wz-n">1</div><div class="wz-b"><h3>Periode program</h3>' +
      '<div class="grid g3">' + field('Bulan', sel('wz_month', BULAN.map(function (b, i) { return { v: i + 1, l: b }; }), W.month)) + field('Tahun', sel('wz_year', yrs, W.year)) +
      field('Peserta', sel('wz_tmode', [{ v: 'ALL_OUTLET', l: 'Seluruh Crew & Leader outlet' }, { v: 'AREAS', l: 'Area tertentu' }], W.target.mode)) + '</div>' +
      '<div id="wzAreas" class="' + (W.target.mode === 'AREAS' ? '' : 'hidden') + '">' + field('Pilih area', '<div class="wz-chips">' + S.boot.lookups.areas.map(function (a) { return '<label class="wz-chip"><input type="checkbox" data-area value="' + a.id + '"' + ((W.target.area_ids || []).indexOf(a.id) >= 0 ? ' checked' : '') + '><span>' + esc(a.name) + '</span></label>'; }).join('') + '</div>') + '</div>' +
      '<div class="wz-sum small"><b id="wzName">' + esc(W.name) + '</b> · <span id="wzDates">' + fdate(W.start) + ' – ' + fdate(W.end) + '</span> <a href="javascript:void 0" id="wzAdv">ubah nama/tanggal</a></div>' +
      '<div id="wzAdvBox" class="hidden"><div class="grid g3">' + field('Nama program', inp('wz_name', W.name)) + field('Mulai', inp('wz_start', W.start, 'type="date"')) + field('Selesai', inp('wz_end', W.end, 'type="date"')) + '</div>' +
      field('Deskripsi (opsional)', '<textarea class="input" name="wz_desc" rows="2">' + esc(W.description) + '</textarea>') + '</div></div></div>' +
      '<div class="card wz-step"><div class="wz-n">2</div><div class="wz-b"><div class="wz-h2"><h3>Materi & post-test</h3><span class="small muted" id="wzCount"></span></div>' +
      '<div class="xs muted" style="margin:-4px 0 10px">Materi diunggah sebagai file (PDF / video / gambar, maks 50 MB) dan dibuka di viewer terlindungi — tidak bisa diunduh/disalin. PPT/Word: simpan sebagai PDF dulu.</div>' +
      '<div id="wzItems"></div><div class="btn-row" style="margin-top:10px"><button class="btn outline" id="wzAdd">' + ic('plus') + 'Tambah materi</button>' +
      '<button class="btn ghost sm" id="wzFmt">' + ic('file') + 'Format file soal</button></div></div></div>' +
      '<div class="card wz-step"><div class="wz-n">3</div><div class="wz-b"><h3>Simpan</h3><div id="wzCheck"></div>' +
      '<div class="btn-row" style="margin-top:12px"><button class="btn outline" onclick="history.back()">Batal</button><button class="btn dark" id="wzDraft">Simpan Draft</button><button class="btn primary" id="wzPub">' + ic('upload') + 'Simpan & Publikasikan</button></div></div></div>' +
      '</div>';
    view(h);
    var root = $('#view');
    var setMonth = function () { W.month = Number($('[name=wz_month]').value); W.year = Number($('[name=wz_year]').value); if (!W.nameTouched) W.name = autoName(); if (!W.datesTouched) autoDates(); $('[name=wz_name]').value = W.name; $('[name=wz_start]').value = W.start; $('[name=wz_end]').value = W.end; sumUpd(); };
    var sumUpd = function () { $('#wzName').textContent = W.name; $('#wzDates').textContent = fdate(W.start) + ' – ' + fdate(W.end); };
    $('[name=wz_month]').onchange = setMonth; $('[name=wz_year]').onchange = setMonth;
    $('[name=wz_tmode]').onchange = function (e) { W.target.mode = e.target.value; $('#wzAreas').classList.toggle('hidden', W.target.mode !== 'AREAS'); check(); };
    $$('[data-area]').forEach(function (c) { c.onchange = function () { W.target.area_ids = $$('[data-area]').filter(function (x) { return x.checked; }).map(function (x) { return x.value; }); check(); }; });
    $('#wzAdv').onclick = function () { $('#wzAdvBox').classList.toggle('hidden'); };
    $('[name=wz_name]').oninput = function (e) { W.name = e.target.value; W.nameTouched = true; sumUpd(); };
    $('[name=wz_start]').onchange = function (e) { W.start = e.target.value; W.datesTouched = true; sumUpd(); check(); };
    $('[name=wz_end]').onchange = function (e) { W.end = e.target.value; W.datesTouched = true; sumUpd(); check(); };
    $('[name=wz_desc]').oninput = function (e) { W.description = e.target.value; };
    $('#wzAdd').onclick = function () { var last = W.items[W.items.length - 1]; W.items.push(newItem({ test: Object.assign({}, last ? last.test : DEF), open: false })); drawItems(); var c = $$('.wz-item'); if (c.length) { c[c.length - 1].scrollIntoView({ behavior: 'smooth', block: 'center' }); var t = $('[data-f=title]', c[c.length - 1]); if (t) t.focus(); } };
    $('#wzFmt').onclick = fmtHelp;
    $('#wzDraft').onclick = function () { submit(false); };
    $('#wzPub').onclick = function () { submit(true); };
    drawItems();
  }

  function itemNo(it) {
    var c = 0, l = 0, r = '';
    W.items.forEach(function (x) { if (x.target === 'LEADER') { l++; if (x === it) r = 'Materi Leader ' + l; } else { c++; if (x === it) r = 'Materi ' + c; } });
    return r;
  }

  function drawItems() {
    var box = $('#wzItems'); if (!box) return;
    box.innerHTML = W.items.map(function (it, i) {
      var matHtml;
      if (it.up && it.up.state === 'uploading') matHtml = '<div class="wz-file up"><div class="wz-fi">' + ic('upload') + '</div><div style="flex:1;min-width:0"><div class="small b ell">' + esc(it.file.name) + '</div><div class="bar"><i style="width:' + it.up.pct + '%"></i></div><div class="xs muted">' + Math.floor(it.up.pct) + '% · ' + fmtBytes(it.up.sent) + ' / ' + fmtBytes(it.file.size) + (it.up.speed ? ' · ' + fmtBytes(it.up.speed) + '/dtk' : '') + '</div></div><button class="btn ghost sm" data-a="cancelup">Batal</button></div>';
      else if (it.content || it.material_id) matHtml = '<div class="wz-file ok"><div class="wz-fi">' + ic(tIc(it.content_type)) + '</div><div style="flex:1;min-width:0"><div class="small b ell">' + esc(it.content ? it.content.name : 'File materi tersimpan') + '</div><div class="xs" style="color:var(--green-d)">' + ic('ok') + ' ' + (it.content ? 'Terunggah · ' + fmtBytes(it.content.size) : 'Materi dari library') + ' · terlindungi</div></div>' +
        (it.material_id && !it.content ? '<button class="btn ghost sm" data-a="preview" title="Pratinjau">' + ic('eye') + '</button>' : '') + '<label class="btn ghost sm">Ganti<input type="file" hidden accept="' + ACCEPT + '" data-a="file"></label></div>';
      else matHtml = '<label class="wz-drop" data-drop="file">' + ic('upload') + '<div><b>Pilih / tarik file materi</b><div class="xs muted">PDF, video MP4/MOV/WEBM, atau gambar · maks 50 MB</div></div><input type="file" hidden accept="' + ACCEPT + '" data-a="file"></label>' +
        (it.up && it.up.state === 'error' ? '<div class="err-box xs">' + esc(it.up.error) + '</div>' : '') +
        (W.lib.length ? '<div class="xs muted" style="margin-top:6px">atau pakai materi yang sudah ada: ' + sel('lib_' + it.key, [{ v: '', l: '— pilih dari library —' }].concat(W.lib.map(function (m) { return { v: m.id, l: m.name }; })), '', 'class="input sm" data-a="lib" style="max-width:320px;display:inline-block"') + '</div>' : '');
      var testHtml;
      var exist = W.tests.filter(function (t) { return t.material_id === it.material_id; });
      if (it.parsed) testHtml = '<div class="wz-file ' + (it.parsed.valid ? 'ok' : 'bad') + '"><div class="wz-fi">' + ic('check') + '</div><div style="flex:1;min-width:0"><div class="small b ell">' + esc(it.test_file || 'Soal ditempel') + '</div><div class="xs" style="color:' + (it.parsed.valid ? 'var(--green-d)' : 'var(--red)') + '">' + (it.parsed.valid ? ic('ok') + ' ' + it.parsed.valid + ' soal valid' : 'Tidak ada soal valid') + (it.parsed.errors.length ? ' · <a href="javascript:void 0" data-a="errs" style="color:var(--red)">' + it.parsed.errors.length + ' catatan</a>' : '') + '</div></div>' +
        '<button class="btn ghost sm" data-a="pview">' + ic('eye') + '</button><button class="btn ghost sm" data-a="clrtest">Ganti</button></div>';
      else if (it.assessment_id) testHtml = '<div class="wz-file ok"><div class="wz-fi">' + ic('check') + '</div><div style="flex:1;min-width:0"><div class="small b">Post-test tersimpan</div><div class="xs" style="color:var(--green-d)">' + ic('ok') + ' ' + (it.num_questions || '') + ' soal</div></div><button class="btn ghost sm" data-a="clrtest">Ganti soal</button></div>';
      else testHtml = '<label class="wz-drop sm" data-drop="test">' + ic('file') + '<div><b>Unggah file soal (.txt)</b><div class="xs muted">atau <a href="javascript:void 0" data-a="paste">tempel teks soal</a></div></div><input type="file" hidden accept=".txt,text/plain" data-a="tfile"></label>' +
        (exist.length ? '<div class="xs muted" style="margin-top:6px">atau pakai post-test yang ada: ' + sel('ast_' + it.key, [{ v: '', l: '— pilih —' }].concat(exist.map(function (t) { return { v: t.id, l: t.title + ' (' + t.num_questions + ' soal)' }; })), '', 'class="input sm" data-a="ast" style="max-width:300px;display:inline-block"') + '</div>' : '');
      var t = it.test;
      var cfg = '<div class="wz-cfg ' + (it.open ? '' : 'hidden') + '"><div class="grid g4">' +
        field('Durasi (menit)', '<input class="input sm" type="number" min="0" data-c="time_limit_min" value="' + esc(t.time_limit_min) + '">', '0 = tanpa batas') +
        field('Kesempatan', '<input class="input sm" type="number" min="1" max="10" data-c="max_attempts" value="' + esc(t.max_attempts) + '">') +
        field('Passing grade', '<input class="input sm" type="number" min="0" max="100" data-c="passing_grade" value="' + esc(t.passing_grade) + '">') +
        field('Kunci jawaban', '<select class="input sm" data-c="answer_key_visibility"><option value="HIDDEN"' + (t.answer_key_visibility === 'HIDDEN' ? ' selected' : '') + '>Tidak ditampilkan</option><option value="AFTER_SUBMIT"' + (t.answer_key_visibility === 'AFTER_SUBMIT' ? ' selected' : '') + '>Setelah submit</option><option value="AFTER_CLOSE"' + (t.answer_key_visibility === 'AFTER_CLOSE' ? ' selected' : '') + '>Setelah program ditutup</option></select>') +
        '</div>' + (W.items.length > 1 ? '<a href="javascript:void 0" class="xs" data-a="cfgall">Terapkan pengaturan ini ke semua materi</a>' : '') + '</div>';
      return '<div class="wz-item ' + (it.target === 'LEADER' ? 'ld' : '') + '" data-k="' + it.key + '">' +
        '<div class="wz-ih"><span class="wz-badge">' + esc(itemNo(it)) + '</span>' +
        '<input class="input wz-title" data-f="title" placeholder="Judul materi, mis. Service Reflection" value="' + esc(it.title) + '">' +
        '<div class="seg"><button data-tg="ALL" class="' + (it.target !== 'LEADER' ? 'on' : '') + '">Crew & Leader</button><button data-tg="LEADER" class="' + (it.target === 'LEADER' ? 'on' : '') + '">Khusus Leader</button></div>' +
        '<div class="wz-mv"><button class="btn ghost sm" data-a="up" ' + (i === 0 ? 'disabled' : '') + ' title="Naik">▲</button><button class="btn ghost sm" data-a="down" ' + (i === W.items.length - 1 ? 'disabled' : '') + ' title="Turun">▼</button><button class="btn ghost sm" data-a="del" title="Hapus">' + ic('trash') + '</button></div></div>' +
        '<div class="grid g2 wz-io"><div><div class="wz-lbl">File materi</div>' + matHtml + '</div><div><div class="wz-lbl">Soal post-test</div>' + testHtml + '</div></div>' +
        '<div class="wz-tl"><a href="javascript:void 0" data-a="cfg">' + ic('edit') + ' Pengaturan tes: ' + (Number(t.time_limit_min) ? t.time_limit_min + ' menit' : 'tanpa batas waktu') + ' · ' + t.max_attempts + 'x kesempatan · lulus ≥ ' + t.passing_grade + ' · kunci ' + ({ HIDDEN: 'disembunyikan', AFTER_SUBMIT: 'tampil setelah submit', AFTER_CLOSE: 'tampil setelah program ditutup' }[t.answer_key_visibility] || '') + '</a></div>' + cfg + '</div>';
    }).join('');
    bindItems();
    check();
  }

  function find(el) { var k = el.closest('[data-k]').getAttribute('data-k'); return W.items.filter(function (x) { return x.key === k; })[0]; }
  function bindItems() {
    $$('.wz-item').forEach(function (card) {
      var it = find(card);
      $('[data-f=title]', card).oninput = function (e) { it.title = e.target.value; check(); };
      $$('[data-tg]', card).forEach(function (b) { b.onclick = function () { it.target = b.getAttribute('data-tg'); drawItems(); }; });
      $$('[data-c]', card).forEach(function (inp) { inp.onchange = function () { it.test[inp.getAttribute('data-c')] = inp.value; drawItems(); }; });
      $$('[data-a]', card).forEach(function (b) {
        var a = b.getAttribute('data-a');
        if (a === 'file') b.onchange = function () { if (b.files[0]) startUpload(it, b.files[0]); };
        else if (a === 'tfile') b.onchange = function () { var f = b.files[0]; if (!f) return; f.text().then(function (tx) { parseTest(it, tx, f.name); }); };
        else if (a === 'lib') b.onchange = function () { var m = W.lib.filter(function (x) { return x.id === b.value; })[0]; if (!m) return; it.material_id = m.id; it.content_type = m.content_type; it.content = null; if (!it.title) it.title = m.name; var ex = W.tests.filter(function (t) { return t.material_id === m.id; }); if (ex.length === 1 && !it.parsed) { it.assessment_id = ex[0].id; it.num_questions = ex[0].num_questions; } drawItems(); };
        else if (a === 'ast') b.onchange = function () { var t = W.tests.filter(function (x) { return x.id === b.value; })[0]; if (!t) return; it.assessment_id = t.id; it.num_questions = t.num_questions; it.test = Object.assign({}, it.test, cleanCfg(t)); drawItems(); };
        else b.onclick = function (e) {
          e.preventDefault();
          var i = W.items.indexOf(it);
          if (a === 'del') { if (it.up && it.up.ctl) it.up.ctl.cancelled = true; W.items.splice(i, 1); if (!W.items.length) W.items.push(newItem({})); drawItems(); }
          else if (a === 'up' && i > 0) { W.items.splice(i, 1); W.items.splice(i - 1, 0, it); drawItems(); }
          else if (a === 'down' && i < W.items.length - 1) { W.items.splice(i, 1); W.items.splice(i + 1, 0, it); drawItems(); }
          else if (a === 'cfg') { it.open = !it.open; drawItems(); }
          else if (a === 'cfgall') { W.items.forEach(function (x) { x.test = Object.assign({}, it.test); }); toast('Pengaturan tes diterapkan ke semua materi.', 'ok'); drawItems(); }
          else if (a === 'cancelup') { if (it.up && it.up.ctl) it.up.ctl.cancelled = true; }
          else if (a === 'clrtest') { it.parsed = null; it.test_text = ''; it.test_file = ''; it.assessment_id = ''; drawItems(); }
          else if (a === 'paste') pasteTest(it);
          else if (a === 'errs') modal({ title: 'Catatan file soal', body: '<div class="small">' + it.parsed.errors.map(esc).join('<br>') + '</div><div class="info-box" style="margin-top:10px">Perbaiki file lalu unggah ulang. Soal yang valid tetap bisa dipakai.</div>' });
          else if (a === 'pview') previewTest(it);
          else if (a === 'preview') previewMaterial(it.material_id);
        };
      });
      $$('[data-drop]', card).forEach(function (z) {
        z.ondragover = function (e) { e.preventDefault(); z.classList.add('over'); };
        z.ondragleave = function () { z.classList.remove('over'); };
        z.ondrop = function (e) {
          e.preventDefault(); z.classList.remove('over');
          var f = e.dataTransfer.files[0]; if (!f) return;
          if (z.getAttribute('data-drop') === 'file') startUpload(it, f);
          else f.text().then(function (tx) { parseTest(it, tx, f.name); });
        };
      });
    });
  }

  function startUpload(it, f) {
    if (!EXT_OK.test(f.name)) { it.up = { state: 'error', error: 'Jenis file tidak didukung (' + f.name + '). Gunakan PDF, MP4/MOV/WEBM, atau PNG/JPG. PPT/Word → simpan sebagai PDF dulu.' }; return drawItems(); }
    if (f.size > 50 * 1048576) { it.up = { state: 'error', error: 'Ukuran ' + (f.size / 1048576).toFixed(1) + ' MB melebihi 50 MB. Kompres video ke 720p lalu unggah ulang.' }; return drawItems(); }
    var ctl = {};
    it.file = f; it.up = { state: 'uploading', pct: 0, sent: 0, speed: 0, ctl: ctl };
    if (!it.title) it.title = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
    drawItems();
    var last = 0;
    uploadFile(f, function (p) {
      it.up.pct = p.pct || 0; it.up.sent = p.sent || 0; it.up.speed = p.speed || 0;
      var now = Date.now(); if (now - last < 150 && p.phase !== 'done') return; last = now;
      var card = $('.wz-item[data-k="' + it.key + '"]');
      if (card) { var bar = $('.wz-file.up .bar i', card), tx = $('.wz-file.up .xs', card); if (bar) bar.style.width = it.up.pct + '%'; if (tx) tx.textContent = Math.floor(it.up.pct) + '% · ' + fmtBytes(it.up.sent) + ' / ' + fmtBytes(f.size) + (it.up.speed ? ' · ' + fmtBytes(it.up.speed) + '/dtk' : ''); }
    }, ctl).then(function (r) {
      it.up = { state: 'done' }; it.content = { storage_path: r.storage_path, name: r.name, mime: r.mime, size: r.size }; it.content_type = typeOf(f);
      // materi yang sudah ada → file baru disimpan sebagai versi baru (program yang sudah terbit tetap memakai versi terkunci)
      drawItems();
    }, function (e) { it.up = { state: 'error', error: e.message }; it.file = null; drawItems(); });
  }

  function parseTest(it, tx, name) {
    call('test.createFromText', { text: tx, apply: false }).then(function (r) {
      it.test_text = tx; it.test_file = name || ''; it.parsed = r; it.assessment_id = '';
      if (!r.valid) toast('Tidak ada soal valid. Cek format: nomor soal, pilihan A–E, tanda * pada jawaban benar.', 'err');
      drawItems();
    }, fail);
  }
  function pasteTest(it) {
    modal({ title: 'Tempel teks soal', size: 'lg', body: '<textarea class="input" id="ptx" rows="14" placeholder="1. Pertanyaan…\nA. pilihan\n*B. jawaban benar\nC. pilihan\nD. pilihan"></textarea>', buttons: [{ label: 'Batal' }, { label: 'Cek soal', cls: 'primary', fn: function (ov) { var t = $('#ptx', ov).value; if (!t.trim()) return false; parseTest(it, t, 'Teks ditempel'); } }] });
  }
  function previewTest(it) {
    var rows = (it.parsed.preview || []);
    modal({ title: 'Pratinjau soal · ' + it.parsed.valid + ' soal', size: 'lg', body: rows.map(function (q, i) {
      return '<div class="wz-q"><div class="small b">' + (i + 1) + '. ' + esc(q.question) + '</div>' + ['a', 'b', 'c', 'd', 'e'].filter(function (k) { return q[k]; }).map(function (k) { var ok = q.correct === k.toUpperCase(); return '<div class="xs' + (ok ? ' ok' : '') + '">' + k.toUpperCase() + '. ' + esc(q[k]) + (ok ? ' ✓' : '') + '</div>'; }).join('') + '</div>';
    }).join('') + (it.parsed.valid > rows.length ? '<div class="xs muted">… dan ' + (it.parsed.valid - rows.length) + ' soal lainnya</div>' : '') });
  }
  function fmtHelp() {
    modal({ title: 'Format file soal (.txt)', body: '<p class="small">Satu file = satu post-test. Tulis nomor soal, pilihan A–E, dan beri tanda <b>*</b> di depan jawaban benar. Simpan dari Word/Notepad sebagai <b>Plain Text (.txt)</b>, atau tempel langsung teksnya.</p>' +
      '<pre class="wz-pre">1. Apa langkah pertama saat pesanan pelanggan salah?\nA. Mencari siapa yang salah\n*B. Meminta maaf dan segera mengganti pesanan\nC. Menunggu manager datang\nD. Menjelaskan alur dapur\n\n2. Pertanyaan berikutnya…\n*A. Jawaban benar\nB. Pilihan lain</pre>' +
      '<div class="xs muted">Urutan soal & pilihan diacak otomatis untuk setiap peserta. Kunci jawaban tidak pernah dikirim ke peserta sebelum waktunya.</div>' });
  }

  function problems() {
    var e = [];
    if (!W.items.length) e.push('Tambahkan minimal 1 materi.');
    if (!W.items.some(function (x) { return x.target !== 'LEADER'; })) e.push('Minimal 1 materi harus untuk Crew & Leader.');
    if (W.target.mode === 'AREAS' && !(W.target.area_ids || []).length) e.push('Pilih minimal 1 area peserta.');
    if (!W.start || !W.end || W.end < W.start) e.push('Tanggal program belum benar.');
    W.items.forEach(function (it) {
      var n = itemNo(it);
      if (!String(it.title).trim()) e.push(n + ': judul belum diisi.');
      if (it.up && it.up.state === 'uploading') e.push(n + ': file masih diunggah…');
      else if (!it.content && !it.material_id) e.push(n + ': file materi belum diunggah.');
      if (!it.assessment_id && !(it.parsed && it.parsed.valid)) e.push(n + ': soal post-test belum ada.');
    });
    return e;
  }
  function check() {
    var box = $('#wzCheck'); if (!box) return;
    var c = W.items.filter(function (x) { return x.target !== 'LEADER'; }).length, l = W.items.length - c;
    $('#wzCount').textContent = W.items.length + ' materi · Crew ' + c + ' · Leader ' + (c + l);
    var e = problems();
    box.innerHTML = '<div class="wz-kpi"><div><b>' + c + '</b><span>materi Crew</span></div><div><b>' + (c + l) + '</b><span>materi Leader</span><i>' + c + ' umum + ' + l + ' khusus</i></div><div><b>' + W.items.reduce(function (s, x) { return s + (x.parsed ? x.parsed.valid : Number(x.num_questions) || 0); }, 0) + '</b><span>total soal</span></div></div>' +
      (e.length ? '<div class="info-box small"><b>Lengkapi dulu:</b><br>• ' + e.map(esc).join('<br>• ') + '</div>' : '<div class="ok-box small">' + ic('ok') + ' Semua lengkap. Nilai individu = rata-rata nilai materi wajib (materi belum dikerjakan = 0). Grade A ≥ 90 · B 80–89,99 · C &lt; 80.</div>');
    $('#wzPub').disabled = !!e.length;
    $('#wzDraft').disabled = W.items.some(function (x) { return x.up && x.up.state === 'uploading'; });
  }

  function submit(publish) {
    var e = problems();
    if (publish && e.length) return toast(e[0], 'err');
    if (!publish && W.items.some(function (x) { return !x.content && !x.material_id; })) return toast('Unggah file untuk setiap materi sebelum menyimpan (atau hapus materi yang kosong).', 'err');
    if (!publish && W.items.some(function (x) { return !x.assessment_id && !(x.parsed && x.parsed.valid); })) return toast('Setiap materi perlu soal post-test sebelum disimpan.', 'err');
    var payload = { id: W.id, name: W.name, year: W.year, month: W.month, start_date: W.start, end_date: W.end, description: W.description,
      target: { mode: W.target.mode, area_ids: W.target.area_ids || [] }, publish: !!publish,
      items: W.items.map(function (it) {
        return { title: it.title.trim(), target: it.target, material_id: it.material_id || '', content: it.content || null,
          assessment_id: it.parsed ? '' : it.assessment_id, test_text: it.parsed ? it.test_text : '', test_file: it.test_file,
          test: { time_limit_min: it.test.time_limit_min, max_attempts: it.test.max_attempts, passing_grade: it.test.passing_grade, answer_key_visibility: it.test.answer_key_visibility, result_visibility: 'AFTER_SUBMIT' } };
      }) };
    var go = function () {
      $('#wzPub').disabled = true; $('#wzDraft').disabled = true;
      call('sl.quickSave', payload).then(function (r) {
        _progCache = null;
        toast(publish && r.publish ? 'Program dipublikasikan · ' + r.publish.added + ' peserta · ' + r.publish.assignments + ' penugasan.' : 'Program tersimpan sebagai Draft.', 'ok');
        Router.go('sl/programs/' + r.id);
      }, function (er) { check(); fail(er); });
    };
    if (!publish) return go();
    var c = W.items.filter(function (x) { return x.target !== 'LEADER'; }).length;
    confirmBox('Publikasikan ' + W.name + '?\n\nCrew mendapat ' + c + ' materi, Leader ' + W.items.length + ' materi. Penugasan dibuat otomatis untuk seluruh peserta aktif dari Bank Data' + (W.target.mode === 'AREAS' ? ' di area terpilih' : '') + '. Versi materi saat ini akan dikunci.', 'Publikasikan').then(function (y) { if (y) go(); });
  }
})();
