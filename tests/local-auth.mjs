// Alat QA Node untuk Supabase CLI di loopback. Tidak diimpor aplikasi.
import { execFileSync } from "node:child_process";
import { portJalur } from "../scripts/lokal/port.mjs";
import { randomBytes, randomUUID } from "node:crypto";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const apiKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const lane = portJalur();
const stacks = {
  ...(lane.id && { ["http://127.0.0.1:" + lane.api]: "supabase_db_" + lane.id }),
  "http://127.0.0.1:57321": "supabase_db_ssn-platform-p1b",
  "http://127.0.0.1:54321": "supabase_db_ssn-platform-local",
  "http://127.0.0.1:55321": "supabase_db_ssn-platform-p1",
};
function sql(query) {
  if (!Object.hasOwn(stacks, url) || !apiKey) throw new Error("QA memerlukan Supabase CLI lokal.");
  return execFileSync(
    "docker",
    ["exec", "-i", stacks[url], "psql", "-XqAt", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres"],
    { input: query, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] },
  ).trim();
}
export function alamatUji(alias) {
  if (!/^qa-[a-z0-9-]{1,64}$/.test(alias)) throw new Error("Gunakan alias QA fiktif.");
  return [alias, "example.test"].join("@");
}
export function hapusAkunSkenario(alias) {
  if (!/^qa-[a-f0-9]{8}$/.test(alias)) throw new Error("Hanya akun sementara milik skenario ini.");
  const alamat = alamatUji(alias);
  sql(`begin;
    delete from auth.users where id=md5('${alamat}')::uuid and email='${alamat}';
    delete from public.undangan where alamat='${alamat}' and peran <> 'owner';
    commit;`);
}
export function penolakan(alias) {
  const alamat = alamatUji(alias);
  return sql(`select public.periksa_undangan_baru(jsonb_build_object('user',jsonb_build_object(
    'email','${alamat}','app_metadata',jsonb_build_object('provider','google')))) #>> '{error,message}';`);
}
export async function sesiUji(alias, role, bootstrap = false) {
  const alamat = alamatUji(alias);
  if (!["owner", "manager", "hrd", "logistik", "inventory", "purchasing", "finance"].includes(role))
    throw new Error("Peran QA tidak dikenal.");
  const refresh = randomBytes(8).toString("hex").slice(0, 12);
  const sessionId = randomUUID();
  // Identitas fiktif dan sesi awal hanya dibuat lewat Docker. Supabase Auth menerbitkan token asli.
  sql(`begin;
    select pg_advisory_xact_lock(hashtext('${alamat}'));
    ${bootstrap ? `insert into public.undangan(alamat,peran) values('${alamat}','${role}') on conflict(alamat) do nothing;` : ""}
    insert into auth.users(id,instance_id,aud,role,email,email_confirmed_at,created_at,updated_at,raw_app_meta_data,raw_user_meta_data,confirmation_token,recovery_token,email_change,email_change_token_new)
    values(md5('${alamat}')::uuid,'00000000-0000-0000-0000-000000000000','authenticated','authenticated','${alamat}',now(),now(),now(),
      '{"provider":"google","providers":["google"]}',jsonb_build_object('full_name','Tim ${role.toUpperCase()}'),'','','','') on conflict(id) do update set confirmation_token='', recovery_token='', email_change='', email_change_token_new='';
    insert into auth.sessions(id,user_id,aal,created_at,updated_at) values('${sessionId}',md5('${alamat}')::uuid,'aal1',now(),now());
    insert into auth.refresh_tokens(instance_id,token,user_id,session_id,revoked,created_at,updated_at)
      values('00000000-0000-0000-0000-000000000000','${refresh}',md5('${alamat}')::uuid,'${sessionId}',false,now(),now());
    commit;`);
  const response = await fetch(url + "/auth/v1/token?grant_type=refresh_token", {
    method: "POST",
    headers: { apikey: apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refresh }),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(
      "Supabase Auth gagal membuat sesi QA lokal (" + response.status + ", " + error.error_code + ").",
    );
  }
  const session = await response.json();
  session.expires_at = Math.floor(Date.now() / 1000) + session.expires_in;
  return session;
}
export function storageUji(session) {
  return {
    cookies: [],
    origins: [
      {
        origin: "http://127.0.0.1:" + lane.tes,
        localStorage: [{ name: "sb-127-auth-token", value: JSON.stringify(session) }],
      },
    ],
  };
}

export async function storagePeran(peran) {
  return storageUji(await sesiUji("qa-p3a-" + peran, peran, true));
}
