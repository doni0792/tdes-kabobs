// =====================================================================
// TDES — Terima data Bank Data dari "TDES Sync Agent" (Apps Script) dan sinkronkan.
// Dilindungi kunci rahasia TDES_SYNC_KEY (header x-tdes-sync-key), bukan login user.
// Logika sinkron ada di fungsi database public.sync_bank_data (migrasi 2).
// =====================================================================
import { createClient } from "npm:@supabase/supabase-js@2";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function safeEqual(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  if (x.length !== y.length) return false;
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ ok: false, error: "Metode tidak diizinkan." }, 405);
  const key = Deno.env.get("TDES_SYNC_KEY") ?? "";
  if (key.length < 32) return json({ ok: false, error: "TDES_SYNC_KEY belum di-set di Supabase (jalankan TDES-Supabase-Push.bat)." }, 500);
  const sent = req.headers.get("x-tdes-sync-key") ?? "";
  if (!safeEqual(sent, key)) return json({ ok: false, error: "Kunci sinkron salah: kunci di server berakhiran ..." + key.slice(-6) + ", kunci di Apps Script berakhiran ..." + sent.slice(-6) + ". Samakan CONFIG.SYNC_KEY dengan kunci yang ditampilkan TDES-Supabase-Push.bat." }, 401);

  const text = await req.text();
  if (text.length > 8_000_000) return json({ ok: false, error: "Data terlalu besar." }, 413);
  let body: any;
  try { body = JSON.parse(text); } catch { return json({ ok: false, error: "JSON tidak valid." }, 400); }
  if (!Array.isArray(body.records)) return json({ ok: false, error: "records wajib berupa array." }, 400);

  const { data, error } = await db.rpc("sync_bank_data", {
    p: { records: body.records, outlets: Array.isArray(body.outlets) ? body.outlets : [], authoritative: body.authoritative === true, meta: body.meta && typeof body.meta === 'object' ? body.meta : {} },
    p_apply: body.apply !== false,
    p_label: String(body.label ?? "Auto-sync Bank Data").slice(0, 100),
    p_by: "SYNC_AGENT",
  });
  if (error) return json({ ok: false, error: error.message }, 400);
  // karyawan baru / aktif kembali → otomatis masuk program Self Learning yang sedang berjalan
  if (body.apply !== false && data && (data as any).importLogId) {
    try {
      const r = await fetch(Deno.env.get("SUPABASE_URL") + "/functions/v1/api", {
        method: "POST", headers: { "Content-Type": "application/json", "x-tdes-sync-key": key },
        body: JSON.stringify({ system: "enroll", import_log_id: (data as any).importLogId }),
      });
      const j = await r.json().catch(() => ({}));
      (data as any).enrolled = j?.data?.enrolled ?? j?.enrolled ?? [];
      if (!r.ok || j?.ok === false) (data as any).enrollError = j?.error || ("HTTP " + r.status);
    } catch (e) { (data as any).enrollError = String((e as Error)?.message || e); }
  }
  return json({ ok: true, result: data });
});
