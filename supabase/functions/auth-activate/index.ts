// =====================================================================
// TDES — Aktivasi akun (pertama kali login)
// Peserta: NIK + 4 digit terakhir No. HP (atau kode aktivasi dari admin) → buat password.
// Admin tanpa NIK (mis. superadmin): username + kode aktivasi.
// Lupa password (forgot: true): NIK + 4 digit terakhir No. HP → password baru (akun yang sudah aktif).
// Berjalan dengan service role (aman, tidak terlihat di browser).
// File ini mandiri (tanpa import lokal) agar bisa ditempel langsung di editor Edge Functions dashboard.
// Setelan fungsi: matikan "Verify JWT" (fungsi ini dipanggil SEBELUM login).
// =====================================================================
import { createClient } from "npm:@supabase/supabase-js@2";

// CORS: boleh dipanggil dari GitHub Pages
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const EMAIL_DOMAIN = Deno.env.get("TDES_EMAIL_DOMAIN") ?? "tdes.local";
const MAX_FAILS = 5;          // percobaan gagal per 15 menit per akun
const WINDOW_MIN = 15;

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const digits = (s: unknown) => String(s ?? "").replace(/\D/g, "");

async function audit(action: string, entityId: string, detail: unknown, userId = "SYSTEM") {
  await db.from("audit_logs").insert({ user_id: userId, action, entity: "users", entity_id: entityId, detail });
}

async function recentFails(identifier: string): Promise<number> {
  const since = new Date(Date.now() - WINDOW_MIN * 60000).toISOString();
  const { count } = await db.from("audit_logs").select("id", { count: "exact", head: true })
    .eq("action", "ACTIVATE_FAILED").eq("entity_id", identifier).gte("at", since);
  return count ?? 0;
}

/** Buat baris users + role otomatis untuk karyawan aktif yang belum punya akun. */
async function ensureUserForEmployee(nik: string) {
  const { data: emp } = await db.from("employees")
    .select("id, employment_status, outlet_id, positions(sl_category)").eq("id", nik).maybeSingle();
  if (!emp || emp.employment_status !== "ACTIVE") return null;
  const cat = (emp as any).positions?.sl_category;
  const role = cat === "LEADER" ? ["STORE_LEADER", "OWN_OUTLET"] : cat === "CREW" ? ["CREW", "SELF"] : null;
  if (!role) return null; // jabatan non-peserta: akun dibuat admin
  const { data: u, error } = await db.from("users").insert({ employee_id: nik, username: nik, status: "ACTIVE" }).select().single();
  if (error) throw error;
  await db.from("user_role_assignments").insert({ user_id: u.id, role_id: role[0], scope_type: role[1], auto: true, created_by: "SYSTEM" });
  return u;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ok: false, error: "Metode tidak diizinkan." }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const identifier = String(body.identifier ?? "").trim().toLowerCase();
    const verification = String(body.verification ?? "").trim();
    const password = String(body.password ?? "");
    const check = body.check === true; // hanya cek status akun (untuk layar login)
    const forgot = body.forgot === true; // lupa password (akun sudah aktif)

    if (!identifier) return json({ ok: false, error: "Masukkan NIK / username." }, 400);
    if (!/^[a-z0-9._-]{3,40}$/.test(identifier)) return json({ ok: false, error: "Format NIK / username tidak valid." }, 400);

    // cari akun
    let { data: user } = await db.from("users").select("*, employees(id, name, phone, employment_status)")
      .eq("username", identifier).maybeSingle();
    if (!user && /^\d+$/.test(identifier)) {
      await ensureUserForEmployee(identifier);
      ({ data: user } = await db.from("users").select("*, employees(id, name, phone, employment_status)").eq("username", identifier).maybeSingle());
    }
    const emp = (user as any)?.employees;
    if (!user || user.status !== "ACTIVE" || (emp && emp.employment_status !== "ACTIVE")) {
      return json({ ok: false, error: "NIK / username tidak terdaftar atau akun tidak aktif. Hubungi admin Talent Development." }, 404);
    }

    const { data: setting } = await db.from("system_settings").select("value").eq("id", "activation_verification").maybeSingle();
    const mode = setting?.value ?? "PHONE_LAST4";
    const needs = !emp ? "CODE" : mode === "NONE" ? "NONE" : "PHONE_LAST4";

    const phoneOnFile = digits(emp?.phone).length >= 4;
    // Lupa password SELALU butuh verifikasi No. HP (pengaturan "tanpa verifikasi" tidak berlaku di sini)
    const forgotBy = emp && phoneOnFile ? "PHONE_LAST4" : "ADMIN";
    if (check) {
      return json({ ok: true, activated: !!user.auth_id, email: `${user.username}@${EMAIL_DOMAIN}`, needs, forgot: forgotBy });
    }

    if (forgot) {
      if (await recentFails(identifier) >= MAX_FAILS) {
        return json({ ok: false, error: `Terlalu banyak percobaan. Coba lagi dalam ${WINDOW_MIN} menit.` }, 429);
      }
      if (forgotBy !== "PHONE_LAST4") {
        return json({ ok: false, error: emp ? "No. HP Anda belum terdaftar di Bank Data. Minta reset password ke Admin Talent Development." : "Akun admin: minta reset password ke Super Admin." }, 400);
      }
      if (digits(verification) !== digits(emp.phone).slice(-4)) {
        await audit("ACTIVATE_FAILED", identifier, { reason: "forgot_verification" });
        return json({ ok: false, error: "Verifikasi salah. Masukkan 4 digit terakhir No. HP yang terdaftar." }, 401);
      }
      if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
        return json({ ok: false, error: "Password minimal 8 karakter dan harus berisi huruf & angka." }, 400);
      }
      const email = `${user.username}@${EMAIL_DOMAIN}`;
      let done = false;
      if (user.auth_id) {
        const { error: upErr } = await db.auth.admin.updateUserById(user.auth_id, { password });
        if (!upErr) done = true;
        else if ((upErr as any).status !== 404) throw upErr;
      }
      if (!done) { // akun belum pernah aktif / akun login hilang → buat baru
        const { data: created, error: cErr } = await db.auth.admin.createUser({
          email, password, email_confirm: true, user_metadata: { tdes_user_id: user.id, name: emp?.name ?? user.username },
        });
        if (cErr || !created.user) throw cErr ?? new Error("Gagal membuat akun.");
        await db.from("users").update({ auth_id: created.user.id, activated_at: new Date().toISOString(), activation_code: null }).eq("id", user.id);
      }
      await audit("PASSWORD_FORGOT_RESET", identifier, { by: "PHONE_LAST4" }, user.id);
      return json({ ok: true, email });
    }

    if (user.auth_id) return json({ ok: false, error: "Akun sudah aktif. Silakan login dengan password Anda." }, 409);

    if (await recentFails(identifier) >= MAX_FAILS) {
      return json({ ok: false, error: `Terlalu banyak percobaan. Coba lagi dalam ${WINDOW_MIN} menit.` }, 429);
    }

    const codeOk = !!user.activation_code && verification.toUpperCase() === String(user.activation_code).toUpperCase();
    const phone = digits(emp?.phone);
    const phoneOk = needs === "PHONE_LAST4" && phone.length >= 4 && digits(verification) === phone.slice(-4);
    const verified = needs === "NONE" || codeOk || phoneOk;
    if (!verified) {
      await audit("ACTIVATE_FAILED", identifier, { reason: "verification" });
      return json({ ok: false, error: needs === "CODE" ? "Kode aktivasi salah." : "Verifikasi salah. Masukkan 4 digit terakhir No. HP yang terdaftar." }, 401);
    }

    if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
      return json({ ok: false, error: "Password minimal 8 karakter dan harus berisi huruf & angka." }, 400);
    }

    const email = `${user.username}@${EMAIL_DOMAIN}`;
    const { data: created, error: cErr } = await db.auth.admin.createUser({
      email, password, email_confirm: true, user_metadata: { tdes_user_id: user.id, name: emp?.name ?? user.username },
    });
    if (cErr || !created.user) throw cErr ?? new Error("Gagal membuat akun.");

    const { error: uErr } = await db.from("users").update({ auth_id: created.user.id, activated_at: new Date().toISOString(), activation_code: null })
      .eq("id", user.id);
    if (uErr) { await db.auth.admin.deleteUser(created.user.id); throw uErr; }

    await audit("ACTIVATE", identifier, { by: needs === "NONE" ? "NIK" : codeOk ? "CODE" : "PHONE_LAST4" }, user.id);
    return json({ ok: true, email });
  } catch (e) {
    console.error(e);
    return json({ ok: false, error: "Terjadi kesalahan server: " + (e instanceof Error ? e.message : String(e)) }, 500);
  }
});
