// =====================================================================
// TDES — API utama (semua fitur aplikasi).
// Browser → POST { action, payload } dengan header Authorization: Bearer <token login Supabase>.
// Mesin aplikasi (tdes_core.js) adalah logika TDES yang sama dengan versi Apps Script.
// Penjadwal (TDES Sync Agent) → header x-tdes-sync-key, body { system: "seed" | "cron" | "backup" | "backup_done" }.
// =====================================================================
import postgres from "npm:postgres@3.4.5";
import { createClient } from "npm:@supabase/supabase-js@2";
import { createHash } from "node:crypto";
import { createTDES } from "./tdes_core.js";
import { TABLE_MAP } from "./table_map.js";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-tdes-sync-key",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 4, idle_timeout: 20, connect_timeout: 15 });
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// ---------------- pengganti layanan Google untuk mesin aplikasi ----------------
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const p2 = (n: number) => String(n).padStart(2, "0");
const Utilities = {
  formatDate(d: Date, _tz: string, pattern: string) {
    const x = new Date(new Date(d).getTime() + 7 * 3600000); // WIB (UTC+7, tanpa DST)
    return pattern.replace(/yyyy|MMMM|MMM|MM|M|dd|d|HH|mm|ss|EEEE|u/g, (t) => String(({
      yyyy: x.getUTCFullYear(), MMMM: MONL[x.getUTCMonth()], MMM: MON[x.getUTCMonth()], MM: p2(x.getUTCMonth() + 1), M: x.getUTCMonth() + 1,
      dd: p2(x.getUTCDate()), d: x.getUTCDate(), HH: p2(x.getUTCHours()), mm: p2(x.getUTCMinutes()), ss: p2(x.getUTCSeconds()),
      EEEE: DAY[x.getUTCDay()], u: (x.getUTCDay() || 7),
    } as Record<string, unknown>)[t]));
  },
  getUuid: () => crypto.randomUUID(),
  sleep() {},
  DigestAlgorithm: { SHA_256: "sha256", MD5: "md5" },
  Charset: { UTF_8: "utf8" },
  computeDigest(alg: string, s: string) {
    return Array.from(createHash(alg === "md5" ? "md5" : "sha256").update(String(s), "utf8").digest()).map((b: number) => (b > 127 ? b - 256 : b));
  },
  base64Encode(x: string | number[]) {
    const bytes = typeof x === "string" ? new TextEncoder().encode(x) : Uint8Array.from(x.map((b) => b & 255));
    let bin = ""; bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin);
  },
};
const memCache = new Map<string, { v: string; exp: number }>();
const CacheService = { getScriptCache: () => ({
  get: (k: string) => { const e = memCache.get(k); if (!e || e.exp < Date.now()) return null; return e.v; },
  put: (k: string, v: string, ttl = 600) => { memCache.set(k, { v: String(v), exp: Date.now() + ttl * 1000 }); },
  remove: (k: string) => { memCache.delete(k); },
}) };
const notHere = (what: string) => () => { throw new Error(what); };
const SYNC_MSG = "Sinkron Bank Data berjalan otomatis setiap jam lewat TDES Sync Agent (Apps Script). Untuk sinkron segera: buka TDES Sync Agent → jalankan sinkronSekarang.";
const staticEnv = {
  Utilities, CacheService,
  LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {} }) },
  ScriptApp: { getService: () => ({ getUrl: () => Deno.env.get("TDES_APP_URL") ?? "" }), getOAuthToken: notHere("Tidak tersedia") },
  UrlFetchApp: { fetch: notHere("Panggilan jaringan langsung tidak tersedia di mesin aplikasi.") },
  SpreadsheetApp: { openById: notHere(SYNC_MSG), create: notHere("Tidak tersedia"), flush() {}, BorderStyle: { SOLID: "SOLID" }, getUi: notHere("Tidak tersedia") },
  DriveApp: { getFileById: notHere("Google Drive tidak dipakai lagi — file disimpan di Supabase Storage."), getFolderById: notHere("Tidak tersedia"),
    createFolder: notHere("Tidak tersedia"), Access: {}, Permission: {} },
  HtmlService: {},
  console: { log: console.log, warn: console.warn, error: (...a: unknown[]) => { if (!String(a[0]).includes("NEED_TABLE")) console.error(...a); } },
};

// ---------------- akses database ----------------
class NeedTable extends Error { constructor(public table: string) { super("NEED_TABLE " + table); } }
const learned = new Map<string, Set<string>>();
const BASE = ["users", "employees", "roles", "user_role_assignments", "system_settings", "app_properties", "positions", "outlets", "areas"];
const SAFE = /^[a-z_]+$/;

// deno-lint-ignore no-explicit-any
async function loadTable(tx: any, t: string) {
  if (!SAFE.test(t)) throw new Error("Nama tabel tidak valid");
  const r = await tx.unsafe(`select coalesce(json_agg(x order by x._seq), '[]'::json) as j from public."${t}" x`);
  const j = r[0].j;
  return typeof j === "string" ? JSON.parse(j) : j;
}

type Req = { authId: string | null; after: Array<Record<string, string>>; storageUploads: Array<{ path: string; base64: string; mime: string }>;
  waOutbox: Array<{ url: string; auth: string; data: unknown[]; logIds: string[]; batch: string }> };

/** Jalankan satu aksi mesin aplikasi; ulangi otomatis bila butuh tabel yang belum dimuat. */
// deno-lint-ignore no-explicit-any
async function execute(key: string, invoke: (core: any) => unknown, authId: string | null, write: boolean) {
  // deno-lint-ignore no-explicit-any
  return await sql.begin(async (tx: any) => {
    if (write) await tx`select pg_advisory_xact_lock(424242)`;
    const cache: Record<string, unknown[]> = {};
    const need = new Set<string>([...BASE, ...((TABLE_MAP as Record<string, string[]>)[key] ?? []), ...(learned.get(key) ?? [])]);
    for (let attempt = 0; attempt < 60; attempt++) {
      for (const t of need) if (!(t in cache)) cache[t] = await loadTable(tx, t);
      const REQ: Req = { authId, after: [], storageUploads: [], waOutbox: [] };
      let missing: string | null = null;
      let pending: unknown[] = [];
      // deno-lint-ignore no-explicit-any
      const core: any = createTDES({
        ...staticEnv, REQ,
        PGIO: {
          load(t: string) { if (!(t in cache)) { missing = missing ?? t; throw new NeedTable(t); } return cache[t]; },
          flush(ops: unknown[]) { pending = pending.concat(ops); },
        },
        STORAGE: null,
      });
      let out: unknown;
      try { out = invoke(core); } catch (e) { if (!(e instanceof NeedTable) && !missing) throw e; }
      if (missing) { need.add(missing); continue; }
      if (pending.length) {
        if (!write) await tx`select pg_advisory_xact_lock(424242)`;
        for (const st of core.buildSqlBatches(pending)) await tx.unsafe(st.sql, st.params);
      }
      // file base64 kecil → Storage (sebelum transaksi selesai: gagal = semua dibatalkan)
      for (const u of REQ.storageUploads) {
        const bin = Uint8Array.from(atob(u.base64), (c) => c.charCodeAt(0));
        const { error } = await admin.storage.from("materials").upload(u.path, bin, { contentType: u.mime, upsert: false });
        if (error) throw new Error("Upload ke Storage gagal: " + error.message);
      }
      const s = learned.get(key) ?? new Set<string>(); need.forEach((t) => s.add(t)); learned.set(key, s);
      return { out, REQ };
    }
    throw new Error("Aksi membutuhkan terlalu banyak tabel: " + key);
  });
}

// ---------------- pasca-proses ----------------
// deno-lint-ignore no-explicit-any
async function afterCommit(REQ: Req, data: any) {
  for (const a of REQ.after) if (a.deleteAuthUser) { try { await admin.auth.admin.deleteUser(a.deleteAuthUser); } catch (_) { /* abaikan */ } }
  for (const a of REQ.after) if (a.deleteStorage && a.deleteStorage.length) {
    try { await admin.storage.from("materials").remove(a.deleteStorage.map((x: string) => String(x).replace(/^materials\//, ""))); } catch (_) { /* file mungkin sudah tidak ada */ }
  }
  // Tombol "Sinkron sekarang": jalankan TDES Sync Agent (Apps Script Web App) → baca sheet DATA CREW ALL TEAM → sync-bank-data
  for (const a of REQ.after) if (a.agentSync) {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 120000);
    try {
      const r = await fetch(a.agentSync, { method: "POST", redirect: "follow", signal: ctl.signal, headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ key: Deno.env.get("TDES_SYNC_KEY") ?? "", by: a.by }) });
      const text = await r.text();
      let j: any = null; try { j = JSON.parse(text); } catch (_) { /* bukan JSON */ }
      if (!j) data.error = /accounts\.google|ServiceLogin|<html/i.test(text) ? "Web App agent belum bisa diakses publik. Deploy ulang dengan Who has access: Anyone." : "Agent tidak merespons dengan benar (HTTP " + r.status + ").";
      else if (!j.ok) data.error = String(j.error ?? "Sinkron gagal.") + (/kunci tidak cocok/i.test(String(j.error)) ? " — Web App agent kemungkinan masih versi lama. Di Apps Script: Deploy → Manage deployments → ✎ (Edit) → Version: New version → Deploy, lalu jalankan pasangOtomatis." : "");
      else data.result = j.result;
    } catch (e) { data.error = (e as Error).name === "AbortError" ? "Agent terlalu lama merespons (>2 menit). Sinkron mungkin tetap berjalan — cek Import Log sebentar lagi." : "Tidak bisa menghubungi agent: " + String((e as Error).message ?? e).slice(0, 200); }
    finally { clearTimeout(tm); }
  }
  // WhatsApp: kirim setelah data tersimpan, lalu perbarui status log
  for (const box of REQ.waOutbox) {
    let status = "FAILED", resp = "";
    let per: string[] = [];
    try {
      const r = await fetch(box.url, { method: "POST", headers: { "Content-Type": "application/json", Authorization: box.auth }, body: JSON.stringify({ data: box.data }) });
      const text = await r.text();
      let j: any = {}; try { j = JSON.parse(text); } catch (_) { /* bukan JSON */ }
      const ok = r.ok && j.status === true;
      status = ok ? "SENT" : "FAILED";
      resp = ok ? "queued" : ("HTTP " + r.status + " " + String(j.message ?? text).slice(0, 300));
      per = box.logIds.map((_, k) => (ok && j.data?.messages?.[k] ? String(j.data.messages[k].status) + " " + String(j.data.messages[k].id ?? "") : resp));
    } catch (e) { resp = String((e as Error).message ?? e).slice(0, 300); per = box.logIds.map(() => resp); }
    const rows = box.logIds.map((id, k) => ({ id, status, response: per[k] ?? resp }));
    await sql`update public.wa_logs w set status = x.status, response = x.response
              from json_to_recordset(${JSON.stringify(rows)}::text::json) as x(id text, status text, response text) where w.id = x.id`;
    if (data && typeof data === "object" && data.batch_id === box.batch) {
      const n = rows.length;
      data.queued = Math.max(0, (data.queued ?? 0) - n);
      if (status === "SENT") data.sent = (data.sent ?? 0) + n; else data.failed = (data.failed ?? 0) + n;
    }
  }
  // URL bertanda tangan untuk file di Storage
  const found: any[] = [];
  const walk = (o: any, depth: number) => {
    if (!o || typeof o !== "object" || depth > 8) return;
    if (Array.isArray(o)) { o.forEach((x) => walk(x, depth + 1)); return; }
    if ((typeof o.storage_path === "string" && o.storage_path) || (o.need_signed_upload && typeof o.path === "string")) found.push(o);
    Object.values(o).forEach((x) => walk(x, depth + 1));
  };
  walk(data, 0);
  for (const o of found) {
    if (o.need_signed_upload) {
      const { data: su, error } = await admin.storage.from("materials").createSignedUploadUrl(o.path);
      if (error) throw new Error("Gagal menyiapkan upload: " + error.message);
      o.signed_url = su.signedUrl; o.token = su.token;
    } else {
      const { data: sg } = await admin.storage.from("materials").createSignedUrl(o.storage_path, Math.min(Math.max(Number(o.ttl) || 7200, 60), 21600));
      if (sg?.signedUrl) { o.signed_url = sg.signedUrl; if (o.embed === "@storage") o.embed = sg.signedUrl; if (o.open === "@storage") o.open = sg.signedUrl; if (o.protected) o.expires_in = Number(o.ttl) || 7200; }
    }
  }
}

function safeEqual(a: string, b: string) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  if (x.length !== y.length) return false;
  let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ ok: false, error: "Metode tidak diizinkan." }, 405);
  let body: any;
  try { body = await req.json(); } catch { return reply({ ok: false, error: "Permintaan tidak valid." }, 400); }

  // ---- jalur sistem (setup & jadwal) ----
  const syncKey = req.headers.get("x-tdes-sync-key");
  if (syncKey !== null) {
    const key = Deno.env.get("TDES_SYNC_KEY") ?? "";
    if (key.length < 32) return reply({ ok: false, error: "TDES_SYNC_KEY belum di-set di Supabase. Jalankan TDES-Supabase-Push.bat." }, 500);
    if (!safeEqual(syncKey, key)) return reply({ ok: false, error: "Kunci sistem salah: kunci di server berakhiran ..." + key.slice(-6) + ", kunci di Apps Script berakhiran ..." + String(syncKey).slice(-6) + ". Samakan CONFIG.SYNC_KEY dengan kunci yang ditampilkan TDES-Supabase-Push.bat." }, 401);
    const what = String(body.system ?? "");
    if (what === "ping") return reply({ ok: true, data: { pong: true, key_end: key.slice(-6) } });
    if (["seed", "cron", "enroll", "backup", "backup_done", "agent_url"].indexOf(what) < 0) return reply({ ok: false, error: "Perintah sistem tidak dikenal." }, 400);
    try {
      const run = (core: any) => what === "seed" ? core.systemSeed() : what === "cron" ? core.systemCron() : what === "enroll" ? core.systemEnroll(body) : what === "backup" ? core.systemBackup() : what === "agent_url" ? core.systemAgentUrl(body) : core.systemBackupDone(body);
      const { out, REQ } = await execute("system." + what, run, null, what !== "backup");
      await afterCommit(REQ, out);
      return reply({ ok: true, data: out });
    } catch (e) { return reply({ ok: false, error: (e as Error).message }, 500); }
  }

  // ---- jalur aplikasi ----
  const action = String(body.action ?? "");
  if (!/^[a-zA-Z]+\.[a-zA-Z]+$/.test(action)) return reply({ ok: false, error: "Aksi tidak valid." }, 400);
  if (action.startsWith("auth.")) return reply({ ok: false, error: "Login & aktivasi memakai Supabase Auth." }, 400);
  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!jwt) return reply({ ok: false, error: "Sesi berakhir. Silakan login kembali.", auth: true }, 401);
  let { data: who, error: authErr } = await admin.auth.getUser(jwt);
  // Gangguan sementara di layanan Auth (5xx / jaringan / batas permintaan) BUKAN berarti sesi habis → ulangi sekali
  const transient = (e: any) => !!e && (!e.status || e.status >= 500 || e.status === 429);
  if (transient(authErr)) {
    await new Promise((r) => setTimeout(r, 400));
    ({ data: who, error: authErr } = await admin.auth.getUser(jwt));
    if (transient(authErr)) return reply({ ok: false, error: "Server sedang sibuk. Coba lagi beberapa detik lagi." }, 503);
  }
  if (authErr || !who?.user) return reply({ ok: false, error: "Sesi berakhir. Silakan login kembali.", auth: true }, 401);

  const payload = body.payload ?? {};
  try {
    // catat waktu masuk terakhir (maks. 1x per 30 menit) — tampil di User & Role Management
    sql`update users set last_login = now() where auth_id = ${who.user.id} and (last_login is null or last_login < now() - interval '30 minutes')`.catch(() => {});
    const { out, REQ } = await execute(action, (core) => core.api("jwt", action, JSON.stringify(payload)), who.user.id, isWrite(action));
    const res = JSON.parse(String(out));
    if (res.ok) await afterCommit(REQ, res.data);
    return reply(res);
  } catch (e) {
    console.error(action, e);
    return reply({ ok: false, error: (e as Error).message }, 500);
  }
});

// Aksi yang mengubah data dijalankan berurutan (kunci tunggal) seperti LockService di Apps Script
const WRITE = new Set<string>();
function isWrite(action: string) {
  if (!WRITE.size) {
    const core = createTDES({ ...staticEnv, REQ: null, PGIO: { load() { return []; }, flush() {} }, STORAGE: null });
    // deno-lint-ignore no-explicit-any
    const routes = (core as any).routes ?? {};
    Object.keys(routes).forEach((k) => { if (routes[k].write) WRITE.add(k); });
    WRITE.add("__init__");
  }
  return WRITE.has(action);
}
