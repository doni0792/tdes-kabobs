/*
 * TDES — Viewer Materi Terlindungi (Secure Viewer)
 *
 * Materi PIQ bersifat RAHASIA. Viewer ini:
 *  - membuka file dari Supabase Storage PRIVAT lewat URL bertanda tangan berumur pendek
 *    (PDF/gambar 5 menit, video 3 jam) — tidak ada tombol unduh / buka di tab baru
 *  - PDF digambar sebagai gambar (canvas) dengan pdf.js → teks tidak bisa diblok/disalin,
 *    tidak ada toolbar unduh/cetak bawaan browser
 *  - video: tanpa tombol unduh, tanpa picture-in-picture, tidak bisa dipercepat/lompat ke depan
 *  - watermark berjalan: Nama · NIK · tanggal & jam (setiap tangkapan layar dapat dilacak)
 *  - klik kanan, salin, seret, Ctrl+S/P/C/U, F12, PrintScreen diblok; konten diburamkan saat
 *    aplikasi tidak aktif (pindah aplikasi / alat screenshot), dan tidak dapat dicetak
 *  Catatan jujur: screenshot dengan tombol HP / kamera lain tidak dapat dicegah 100% oleh web app
 *  mana pun — watermark membuat kebocoran tersebut dapat dilacak ke pemilik akun.
 */
(function () {
  var PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  var pdfReady = null;
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (pdfReady) return pdfReady;
    pdfReady = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = PDFJS + 'pdf.min.js';
      s.onload = function () { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; res(window.pdfjsLib); };
      s.onerror = function () { pdfReady = null; rej(new Error('Gagal memuat pembaca PDF. Periksa koneksi internet.')); };
      document.head.appendChild(s);
    });
    return pdfReady;
  }

  // unduh file dengan progres (untuk PDF & gambar) — hasil disimpan di memori saja
  function fetchBytes(url, onProg) {
    return new Promise(function (res, rej) {
      var x = new XMLHttpRequest();
      x.open('GET', url); x.responseType = 'arraybuffer';
      x.onprogress = function (e) { if (e.lengthComputable) onProg(e.loaded / e.total * 100, e.loaded, e.total); };
      x.onload = function () { if (x.status >= 200 && x.status < 300) res(x.response); else rej(new Error(x.status === 400 || x.status === 403 ? 'Akses materi kedaluwarsa. Tutup lalu buka kembali materi.' : 'Gagal memuat materi (HTTP ' + x.status + ').')); };
      x.onerror = function () { rej(new Error('Koneksi terputus saat memuat materi.')); };
      x.send();
    });
  }

  function two(n) { return (n < 10 ? '0' : '') + n; }
  function wmLines() {
    var u = (S.boot && S.boot.user) || {};
    var d = new Date();
    return [u.name || u.username || 'TDES',
      (u.employee_id ? 'NIK ' + u.employee_id + ' · ' : '') + two(d.getDate()) + '/' + two(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + two(d.getHours()) + ':' + two(d.getMinutes()),
      'RAHASIA KABOBS'];
  }
  var wmSize = { w: 300, h: 170 };
  /* Ubin watermark dihitung dari panjang teks → nama panjang tidak terpotong */
  function wmImage(lines) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2), f1 = 13, f2 = 10.5, ang = -0.42;
    var m = document.createElement('canvas').getContext('2d');
    m.font = '700 ' + f1 + 'px Poppins, Arial, sans-serif'; var w1 = m.measureText(lines[0]).width;
    m.font = '500 ' + f2 + 'px Poppins, Arial, sans-serif'; var w2 = Math.max(m.measureText(lines[1]).width, m.measureText(lines[2]).width);
    var tw = Math.max(w1, w2) + 24, th = f1 + f2 * 2 + 14;
    var bw = Math.ceil(Math.abs(tw * Math.cos(ang)) + Math.abs(th * Math.sin(ang))) + 40;
    var bh = Math.ceil(Math.abs(tw * Math.sin(ang)) + Math.abs(th * Math.cos(ang))) + 40;
    wmSize = { w: bw, h: bh };
    var c = document.createElement('canvas'); c.width = bw * dpr; c.height = bh * dpr;
    var g = c.getContext('2d'); g.scale(dpr, dpr);
    g.translate(bw / 2, bh / 2); g.rotate(ang); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 ' + f1 + 'px Poppins, Arial, sans-serif'; g.fillStyle = 'rgba(56,56,56,0.17)'; g.fillText(lines[0], 0, -f2 - 2);
    g.font = '500 ' + f2 + 'px Poppins, Arial, sans-serif'; g.fillStyle = 'rgba(56,56,56,0.15)'; g.fillText(lines[1], 0, 3);
    g.font = '700 ' + (f2 - 1) + 'px Poppins, Arial, sans-serif'; g.fillStyle = 'rgba(216,44,39,0.16)'; g.fillText(lines[2], 0, f2 + 5);
    return c.toDataURL('image/png');
  }

  var active = null; // viewer yang sedang terbuka (satu sekaligus)
  function guardKey(e) {
    if (!active) return;
    var k = (e.key || '').toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (k === 'printscreen' || k === 'f12' || (mod && 'spcuax'.indexOf(k) >= 0) || (mod && e.shiftKey && 'ijcs'.indexOf(k) >= 0)) {
      e.preventDefault(); e.stopPropagation();
      if (k === 'printscreen') { active.shield(true, 'Tangkapan layar tidak diizinkan'); try { navigator.clipboard.writeText('Materi TDES dilindungi'); } catch (x) { } setTimeout(function () { if (active) active.shield(false); }, 1500); }
      toast('Materi dilindungi — tidak dapat disalin, disimpan, atau dicetak.', 'err');
    }
  }
  document.addEventListener('keydown', guardKey, true);
  document.addEventListener('keyup', function (e) { if (active && (e.key || '').toLowerCase() === 'printscreen') { try { navigator.clipboard.writeText('Materi TDES dilindungi'); } catch (x) { } } }, true);
  window.addEventListener('blur', function () { if (active) active.shield(true); });
  window.addEventListener('focus', function () { if (active) active.shield(false); });
  document.addEventListener('visibilitychange', function () { if (active) active.shield(document.hidden); });
  window.addEventListener('beforeprint', function () { if (active) active.shield(true, 'Materi tidak dapat dicetak'); });
  window.addEventListener('afterprint', function () { if (active) active.shield(false); });

  /**
   * Pasang viewer terlindungi.
   * el   : elemen wadah (tinggi diatur oleh pemanggil)
   * v    : objek view dari server ({type, embed, mime, file_name, protected, expires_in})
   * opt  : { onEnd: fn() saat materi selesai dibaca/ditonton, onProgress: fn(pct, label) }
   * return { destroy() }
   */
  window.SecureView = function (el, v, opt) {
    opt = opt || {};
    if (active) active.destroy();
    el.innerHTML = '<div class="sv"><div class="sv-c"></div><div class="sv-wm"></div><div class="sv-shield"><div>' + ic('lock') + '<b data-msg>Materi disembunyikan</b><span>Kembali ke halaman ini untuk melanjutkan belajar.</span></div></div></div>';
    var root = $('.sv', el), box = $('.sv-c', root), wm = $('.sv-wm', root), sh = $('.sv-shield', root);
    var ended = false, timers = [], dead = false;
    var end = function () { if (ended || dead) return; ended = true; if (opt.onEnd) opt.onEnd(); };
    var prog = function (p, l) { if (opt.onProgress && !dead) opt.onProgress(p, l); };
    var paintWm = function () { wm.style.backgroundImage = 'url(' + wmImage(wmLines()) + ')'; wm.style.backgroundSize = wmSize.w + 'px ' + wmSize.h + 'px'; };
    paintWm(); timers.push(setInterval(paintWm, 60000));
    // watermark tidak boleh dihapus lewat inspect element
    var mo = new MutationObserver(function () {
      if (dead) return;
      if (!root.contains(wm) || getComputedStyle(wm).display === 'none' || getComputedStyle(wm).opacity === '0') { root.appendChild(wm); wm.removeAttribute('style'); paintWm(); }
    });
    mo.observe(root, { childList: true, attributes: true, subtree: true, attributeFilter: ['style', 'class'] });
    ['contextmenu', 'dragstart', 'selectstart', 'copy', 'cut'].forEach(function (t) { root.addEventListener(t, function (e) { e.preventDefault(); }); });

    var api = {
      shield: function (on, msg) { if (dead) return; sh.classList.toggle('on', !!on); root.classList.toggle('hid', !!on); if (msg) $('[data-msg]', sh).textContent = msg; else $('[data-msg]', sh).textContent = 'Materi disembunyikan'; if (on) { var vd = $('video', box); if (vd && !vd.paused && document.hidden) vd.pause(); } },
      destroy: function () { dead = true; mo.disconnect(); timers.forEach(clearInterval); var vd = $('video', box); if (vd) { vd.pause(); vd.removeAttribute('src'); vd.load(); } box.innerHTML = ''; if (active === api) active = null; }
    };
    active = api;

    var url = v.embed && v.embed !== '@storage' ? v.embed : (v.signed_url || '');
    var type = String(v.type || '').toUpperCase();
    /* indikator memuat: dibuat sekali, hanya bar & persen yang diperbarui (tanpa lingkaran berputar) */
    var loading = function (p, txt) {
      var L = $('.sv-load', box);
      if (!L) { box.innerHTML = '<div class="sv-load"><div class="sv-lt small b"></div><div class="bar sv-lb"><i style="width:0"></i></div><div class="xs muted sv-lp">0%</div></div>'; L = $('.sv-load', box); }
      $('.sv-lt', L).textContent = txt || 'Memuat materi…';
      $('.sv-lb i', L).style.width = (p || 0) + '%';
      $('.sv-lp', L).textContent = Math.floor(p || 0) + '%';
    };

    if (!v.protected) {
      // materi lama (link eksternal) — tampil apa adanya; tidak dapat dilindungi penuh
      box.innerHTML = url ? '<iframe src="' + esc(url) + '" allow="autoplay; fullscreen" allowfullscreen style="width:100%;height:100%;border:0"></iframe>'
        : '<div class="empty" style="padding-top:60px">' + ic('link') + '<h4>Materi lama berupa tautan</h4><p class="small">Minta admin mengunggah ulang materi sebagai file agar terlindungi.</p></div>';
      return api;
    }
    if (!url) { box.innerHTML = '<div class="err-box" style="margin:20px">Akses materi tidak tersedia.</div>'; return api; }

    if (type === 'VIDEO' || /^video\//.test(v.mime || '')) {
      box.innerHTML = '<video class="sv-video" playsinline preload="metadata" controls controlsList="nodownload noplaybackrate noremoteplayback" disablePictureInPicture disableRemotePlayback></video>';
      var vd = $('video', box), maxT = 0;
      vd.src = url;
      vd.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      vd.addEventListener('ratechange', function () { if (vd.playbackRate !== 1) vd.playbackRate = 1; });
      vd.addEventListener('timeupdate', function () {
        if (!vd.seeking && vd.currentTime > maxT && vd.currentTime - maxT < 2.5) maxT = vd.currentTime;
        if (vd.duration) { var p = Math.min(100, maxT / vd.duration * 100); prog(p, 'Ditonton ' + Math.floor(p) + '%'); if (p >= 97) end(); }
      });
      vd.addEventListener('seeking', function () { if (vd.currentTime > maxT + 1) { vd.currentTime = maxT; toast('Tonton video secara berurutan — tidak bisa melompat ke depan.', 'err'); } });
      vd.addEventListener('ended', function () { prog(100, 'Selesai ditonton'); end(); });
      vd.addEventListener('error', function () { box.innerHTML = '<div class="err-box" style="margin:20px">Video tidak dapat diputar. Tutup lalu buka kembali materi (akses berlaku terbatas).</div>'; });
      prog(0, 'Tonton sampai selesai');
      return api;
    }

    if (type === 'IMAGE' || /^image\//.test(v.mime || '')) {
      loading(0);
      fetchBytes(url, function (p) { if (!dead) loading(p); }).then(function (buf) {
        if (dead) return;
        var blob = new Blob([buf], { type: v.mime || 'image/png' }), u = URL.createObjectURL(blob), im = new Image();
        im.onload = function () {
          var c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.className = 'sv-page';
          c.getContext('2d').drawImage(im, 0, 0); URL.revokeObjectURL(u);
          box.innerHTML = '<div class="sv-pages"></div>'; $('.sv-pages', box).appendChild(c);
          prog(100, 'Gambar ditampilkan'); timers.push(setTimeout(end, 5000));
        };
        im.src = u;
      }, function (e) { if (!dead) box.innerHTML = '<div class="err-box" style="margin:20px">' + esc(e.message) + '</div>'; });
      return api;
    }

    // PDF → canvas per halaman
    loading(0, 'Memuat pembaca materi…');
    Promise.all([loadPdfJs(), fetchBytes(url, function (p, a, t) { if (!dead) loading(p, 'Memuat materi · ' + fmtBytes(a) + ' / ' + fmtBytes(t)); })]).then(function (r) {
      if (dead) return;
      return r[0].getDocument({ data: new Uint8Array(r[1]), isEvalSupported: false }).promise.then(function (pdf) {
        if (dead) return;
        var n = pdf.numPages, seen = {}, cnt = 0;
        box.innerHTML = '<div class="sv-pages"></div><div class="sv-pg">Hal <b data-cur>1</b> / ' + n + '</div>';
        var pages = $('.sv-pages', box), cur = $('[data-cur]', box);
        var width = function () { return Math.min(pages.clientWidth - 16, 1100); };
        var slots = [];
        for (var i = 1; i <= n; i++) {
          var d = document.createElement('div'); d.className = 'sv-ph'; d.setAttribute('data-p', i); d.style.minHeight = Math.round(width() * 1.3) + 'px';
          pages.appendChild(d); slots.push(d);
        }
        var drawing = {};
        var draw = function (i) {
          if (drawing[i]) return; drawing[i] = 1;
          pdf.getPage(i).then(function (pg) {
            if (dead) return;
            var vp0 = pg.getViewport({ scale: 1 }), sc = width() / vp0.width, dpr = Math.min(window.devicePixelRatio || 1, 2);
            var vp = pg.getViewport({ scale: sc * dpr });
            var c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; c.className = 'sv-page';
            c.style.width = Math.round(vp.width / dpr) + 'px';
            return pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise.then(function () {
              var s = slots[i - 1]; s.innerHTML = ''; s.style.minHeight = ''; s.appendChild(c);
            });
          });
        };
        var io = new IntersectionObserver(function (ents) {
          ents.forEach(function (e) {
            var i = Number(e.target.getAttribute('data-p'));
            if (e.isIntersecting) {
              draw(i); if (i < n) draw(i + 1);
              if (e.intersectionRatio >= 0.35) {
                cur.textContent = i;
                if (!seen[i]) { seen[i] = 1; cnt++; }
                prog(cnt / n * 100, 'Dibaca ' + cnt + ' dari ' + n + ' halaman');
                if (i === n) end();
              }
            }
          });
        }, { root: pages, threshold: [0, 0.35, 0.6] });
        slots.forEach(function (s) { io.observe(s); });
        timers.push(setInterval(function () { if (dead) io.disconnect(); }, 2000));
        draw(1);
        prog(n === 1 ? 100 : 0, n === 1 ? 'Dibaca' : 'Baca sampai halaman terakhir (' + n + ' hal)');
        if (n === 1) timers.push(setTimeout(end, 4000));
      });
    }).catch(function (e) { if (!dead) box.innerHTML = '<div class="err-box" style="margin:20px">' + esc(e.message || 'Materi tidak dapat dibuka.') + '</div>'; });
    return api;
  };

  // ---------- Halaman materi peserta (ringkas: baca → otomatis tercatat → Lanjut ke Post-Test) ----------
  Router.routes.unshift({ re: /^me\/material\/([\w-]+)$/, fn: function (asg) {
    view('<div class="viewer"><div class="viewer-h"><button class="btn ghost sm" onclick="Router.go(\'me/learning\')">' + ic('back') + '</button><div class="b small">Memuat materi…</div></div><div class="viewer-b">' + loadingHtml() + '</div></div>');
    call('me.openMaterial', { assignment_id: asg }).then(function (d) {
      var v = d.view || {};
      view('<div class="viewer"><div class="viewer-h"><button class="btn ghost sm" id="vBack">' + ic('back') + '</button><div style="flex:1;min-width:0"><div class="xs muted">' + esc(d.label) + ' · ' + esc(d.program || '') + '</div><div class="b small" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(d.material.name) + '</div></div>' +
        '<span class="sv-lock" title="Materi rahasia — dilindungi">' + ic('lock') + '<span>Terlindungi</span></span><button class="btn ghost sm" id="info">' + ic('file') + '</button></div>' +
        '<div class="viewer-b" id="vb"></div><div class="viewer-f"><div class="sv-prog"><div class="bar"><i id="vpf" style="width:0"></i></div><div class="xs muted" id="vpl">Memuat…</div></div><div id="vft"></div></div></div>');
      var sv;
      $('#vBack').onclick = function () { if (sv) sv.destroy(); Router.go('me/learning'); };
      $('#info').onclick = function () { modal({ title: d.material.name, body: '<dl class="kv"><dt>Program</dt><dd>' + esc(d.program) + '</dd><dt>Kategori</dt><dd>' + esc(d.material.category || '–') + '</dd></dl>' + (d.material.objective ? '<div class="section-t">Tujuan pembelajaran</div><p class="small">' + esc(d.material.objective) + '</p>' : '') + '<div class="info-box" style="margin-top:10px">Materi ini rahasia perusahaan. Dilarang memotret, merekam, atau menyebarkan. Setiap tampilan diberi tanda nama & NIK Anda.</div>' }); };
      var foot = $('#vft');
      var read = !!d.read_at;
      var showGo = function () {
        foot.innerHTML = '<button class="btn primary block lg" id="goTest">' + ic('check') + 'Lanjut ke Post-Test</button>';
        $('#goTest').onclick = function () { if (sv) sv.destroy(); Router.go('me/test/' + asg); };
      };
      var confirming = false;
      var doConfirm = function () {
        if (read || confirming) return;
        confirming = true;
        foot.innerHTML = '<div class="xs muted" style="text-align:center">Mencatat materi selesai dipelajari…</div>';
        call('me.confirmRead', { assignment_id: asg }).then(function () {
          read = true; confirming = false; Me.data = null; showGo();
          toast('Materi selesai dipelajari. Silakan kerjakan post-test.', 'ok');
        }, function (e) {
          confirming = false;
          var m = String(e.message).match(/minimal (\d+) detik/);
          if (m) {
            var left = Number(d.min_seconds) || Number(m[1]);
            var t0 = Date.now();
            var iv = setInterval(function () {
              var r = Math.max(0, left - Math.floor((Date.now() - t0) / 1000));
              if (!$('#vft')) return clearInterval(iv);
              foot.innerHTML = '<button class="btn primary block lg" disabled>Post-test terbuka dalam ' + r + ' detik</button>';
              if (r <= 0) { clearInterval(iv); doConfirm(); }
            }, 1000);
          } else { foot.innerHTML = '<button class="btn primary block lg" id="cf">Tandai selesai dipelajari</button>'; $('#cf').onclick = doConfirm; fail(e); }
        });
      };
      if (read) showGo();
      else if (!v.protected) { foot.innerHTML = '<button class="btn primary block lg" id="cf">Saya sudah selesai mempelajari</button>'; $('#cf').onclick = doConfirm; }
      else foot.innerHTML = '<div class="xs muted" style="text-align:center">Post-test terbuka otomatis setelah materi selesai ' + (String(v.type).toUpperCase() === 'VIDEO' ? 'ditonton' : 'dibaca') + '.</div>';
      sv = SecureView($('#vb'), v, {
        onProgress: function (p, l) { var f = $('#vpf'); if (f) { f.style.width = p + '%'; $('#vpl').textContent = l; } },
        onEnd: function () { if (!read) doConfirm(); }
      });
      if (read) { var f = $('#vpf'); if (f) { f.style.width = '100%'; } }
    }, function (e) { view('<div class="viewer"><div class="viewer-h"><button class="btn ghost sm" onclick="Router.go(\'me/learning\')">' + ic('back') + '</button></div><div style="padding:20px"><div class="err-box">' + esc(e.message) + '</div></div></div>'); });
  } });

  // tutup viewer saat pindah halaman
  window.addEventListener('hashchange', function () { if (active && !/^#\/me\/material\//.test(location.hash)) active.destroy(); });

  // ---------- Pratinjau materi (admin) memakai viewer yang sama ----------
  window.previewMaterial = function (id) {
    call('lib.preview', { id: id }).then(function (r) {
      var md = modal({ title: r.material.name, size: 'xl', body: '<div class="sv-modal" id="pvb"></div><div class="xs muted" style="margin-top:8px">' + ic('lock') + ' Pratinjau terlindungi · watermark nama & NIK · tanpa unduhan</div>', onClose: function () { if (sv) sv.destroy(); } });
      var sv = SecureView($('#pvb', md.el), r.view || {}, {});
    }, fail);
  };
})();
