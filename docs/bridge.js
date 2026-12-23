/*
 * TDES — jembatan aplikasi ke Supabase.
 * Aplikasi TDES memanggil server lewat google.script.run.api(token, action, payload) (warisan versi Apps Script).
 * File ini menyediakan objek yang sama, tetapi meneruskannya ke Supabase:
 *   - login, aktivasi, ganti password → Supabase Auth + Edge Function auth-activate
 *   - semua aksi lain → Edge Function "api" dengan token login yang selalu diperbarui otomatis
 */
(function () {
  var C = window.TDES_CONFIG || {};
  if (!C.url || !C.key || /ISI_/.test(C.key)) {
    document.addEventListener('DOMContentLoaded', function () {
      document.body.innerHTML = '<div style="font-family:Poppins,sans-serif;max-width:520px;margin:80px auto;padding:24px;border-radius:14px;background:#fff;box-shadow:0 6px 24px rgba(0,0,0,.08)">' +
        '<h2 style="margin-top:0;color:#D82C27">Konfigurasi belum lengkap</h2><p>File <b>config.js</b> belum berisi URL & publishable key Supabase. Jalankan <b>TDES-Supabase-Push.bat</b> sekali lagi.</p></div>';
    });
    return;
  }
  var SB = window.TDES_SB = supabase.createClient(C.url, C.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'tdes_sb_session' } });
  var FN = C.url.replace(/\/+$/, '') + '/functions/v1/';
  var DOMAIN = C.emailDomain || 'tdes.local';
  var emailOf = function (id) { return String(id || '').trim().toLowerCase() + '@' + DOMAIN; };

  function post(fn, body, token) {
    var h = { 'Content-Type': 'application/json', apikey: C.key };
    if (token) h.Authorization = 'Bearer ' + token;
    return fetch(FN + fn, { method: 'POST', headers: h, body: JSON.stringify(body) }).then(function (r) {
      return r.text().then(function (t) {
        var j; try { j = JSON.parse(t); } catch (e) { j = { ok: false, error: 'Server tidak merespons dengan benar (HTTP ' + r.status + ').' }; }
        j._status = r.status; return j;
      });
    }, function () { return { ok: false, error: 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.' }; });
  }
  function session() { return SB.auth.getSession().then(function (r) { return r.data && r.data.session; }); }
  var ok = function (d) { return { ok: true, data: d }; };
  var err = function (m, auth) { return { ok: false, error: m, auth: !!auth }; };

  // ---------- penyesuaian tampilan file Storage (PDF di HP, PPT/Word/Excel) ----------
  var mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  function fixViews(o, depth) {
    if (!o || typeof o !== 'object' || depth > 8) return;
    if (Array.isArray(o)) { o.forEach(function (x) { fixViews(x, depth + 1); }); return; }
    // materi terlindungi (o.protected) TIDAK PERNAH dikirim ke viewer pihak ketiga — dibuka di SecureView
    if (o.storage_path && o.signed_url && o.embed === o.signed_url && !o.protected) {
      var mime = String(o.mime || ''), name = String(o.file_name || o.storage_path).toLowerCase();
      var enc = encodeURIComponent(o.signed_url);
      if (/officedocument|msword|ms-powerpoint|ms-excel/.test(mime) || /\.(pptx?|docx?|xlsx?)$/.test(name)) o.embed = 'https://view.officeapps.live.com/op/embed.aspx?src=' + enc;
      else if ((mime === 'application/pdf' || /\.pdf$/.test(name)) && mobile) o.embed = 'https://docs.google.com/viewer?embedded=true&url=' + enc;
    }
    Object.keys(o).forEach(function (k) { fixViews(o[k], depth + 1); });
  }

  function dispatch(action, p) {
    switch (action) {
      case 'auth.check':
        return post('auth-activate', { identifier: p.identifier, check: true }).then(function (r) {
          if (r._status === 404) return ok({ exists: false });
          if (!r.ok) return err(r.error || 'Gagal memeriksa akun.');
          return ok({ exists: true, needsSetup: !r.activated, verification: r.needs, displayName: String(p.identifier).trim() });
        });
      case 'auth.activate':
        return post('auth-activate', { identifier: p.identifier, verification: p.verification, password: p.password }).then(function (r) {
          if (!r.ok) return err(r.error || 'Aktivasi gagal.');
          return SB.auth.signInWithPassword({ email: r.email, password: p.password }).then(function (s) {
            return s.error ? err('Akun aktif, tetapi login gagal: ' + s.error.message) : ok({ token: 'sb' });
          });
        });
      case 'auth.login':
        return SB.auth.signInWithPassword({ email: emailOf(p.identifier), password: p.password }).then(function (s) {
          if (s.error) return err(/Invalid login/i.test(s.error.message) ? 'NIK/username atau password salah.' : s.error.message);
          return ok({ token: 'sb' });
        });
      case 'auth.logout':
        return SB.auth.signOut().then(function () { return ok({ ok: true }); }, function () { return ok({ ok: true }); });
      case 'auth.changePassword':
        return session().then(function (s) {
          if (!s) return err('Sesi berakhir. Silakan login kembali.', true);
          var pw = String(p.new_password || '');
          if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return err('Password minimal 8 karakter dan harus berisi huruf & angka.');
          return SB.auth.signInWithPassword({ email: s.user.email, password: p.old_password }).then(function (v) {
            if (v.error) return err('Password lama salah.');
            return SB.auth.updateUser({ password: pw }).then(function (u) { return u.error ? err(u.error.message) : ok({ ok: true }); });
          });
        });
      default:
        return session().then(function (s) {
          if (!s) return err('Sesi berakhir. Silakan login kembali.', true);
          return post('api', { action: action, payload: p }, s.access_token).then(function (r) {
            if (r.ok) fixViews(r.data, 0);
            delete r._status; return r;
          });
        });
    }
  }
  window.TDES_dispatch = dispatch;

  // ---------- pengganti google.script.run ----------
  function runner() {
    var okFn = null, failFn = null;
    var r = {
      withSuccessHandler: function (f) { okFn = f; return r; },
      withFailureHandler: function (f) { failFn = f; return r; },
      api: function (token, action, payloadJson) {
        var p = {}; try { p = payloadJson ? JSON.parse(payloadJson) : {}; } catch (e) { p = {}; }
        dispatch(action, p).then(function (res) { if (okFn) okFn(JSON.stringify(res)); }, function (e) { if (failFn) failFn(e); });
      }
    };
    return r;
  }
  window.google = { script: { get run() { return runner(); } } };
})();
