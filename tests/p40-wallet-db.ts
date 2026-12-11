import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { createInterface } from "node:readline";
import { portJalur } from "../scripts/lokal/port.mjs";

const argumen = () => {
  const { id, api } = portJalur();
  if (!id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + api) {
    throw new Error("P40 memerlukan Supabase lokal pada jalur tes.");
  }
  return ["exec", "-i", "supabase_db_" + id, "psql", "-XqAt", "-v", "ON_ERROR_STOP=1", "-U", "postgres"];
};

const literal = (nilai: string) => "'" + nilai.replaceAll("'", "''") + "'";

export function sqlP40(query: string) {
  return execFileSync("docker", argumen(), {
    input: query, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"], timeout: 10_000,
  }).trim();
}

const fungsiPekerja = new Set([
  "fin_wallet_p44_ambil", "fin_wallet_p44_selesai", "fin_wallet_kuota", "fin_wallet_selesai",
]);

// Pekerja memakai transaksi lokal sendiri. Konfigurasi uji dan penundaan
// antrean lain dipulihkan sebelum commit, sehingga worker Playwright lain
// hanya bisa melihat perubahan pada pengajuan P40.
export async function transaksiWalletP40<T>(
  id: string, akun: string, kerjakan: (rpc: (nama: string, body: string) => Promise<Response>) => Promise<T>,
) {
  const psql = spawn("docker", argumen(), { stdio: ["pipe", "pipe", "pipe"] });
  const selesai = once(psql, "close");
  const baris = createInterface({ input: psql.stdout })[Symbol.asyncIterator]();
  // Hindari mencetak hasil klaim atau data permintaan RPC.
  psql.stderr.resume();
  async function jalan(sql: string) {
    psql.stdin.write(sql + "\n\\echo p40_selesai\n");
    const hasil: string[] = [];
    for (;;) {
      const berikut = await baris.next();
      if (berikut.done) throw new Error("Transaksi SQL pekerja Wallet P40 berhenti.");
      if (berikut.value === "p40_selesai") return hasil.join("\n");
      hasil.push(berikut.value);
    }
  }
  const pengajuan = literal(id);
  const akunUji = literal(akun);
  try {
    await jalan(`
      begin;
      set local statement_timeout = '8s';
      set local idle_in_transaction_session_timeout = '12s';
      do $$ begin
        if exists (select from vault.secrets where name in ('wallet_project_url','wallet_cron_secret')) then
          raise exception 'Gunakan basis data tanpa pemicu jaringan Wallet.';
        end if;
      end $$;
      select tunggal from fin.pengaturan_wallet where tunggal for update;
      lock table fin.pembayaran, hrd.wallet_kompensasi in share row exclusive mode;
      create temporary table lama_pengaturan on commit drop as select * from fin.pengaturan_wallet;
      create temporary table lama_outlet on commit drop as select * from hrd.wallet_outlet where outlet_id='01';
      create temporary table lama_supplier on commit drop as
        select id,wallet_coba_pada from fin.pembayaran
        where status_wallet='belum_tercatat' and transaksi_wallet_id is null and wallet_coba_pada<=now();
      create temporary table lama_kompensasi on commit drop as
        select id,coba_pada from hrd.wallet_kompensasi where id<>${pengajuan} and status='belum' and coba_pada<=now();
      update fin.pembayaran set wallet_coba_pada='infinity' where id in (select id from lama_supplier);
      update hrd.wallet_kompensasi set coba_pada='infinity' where id in (select id from lama_kompensasi);
      insert into fin.wallet_akun_diizinkan(id_akun,nama) values (${akunUji},'Wallet Outlet P40');
      insert into hrd.wallet_outlet(outlet_id,akun) values ('01',${akunUji})
        on conflict(outlet_id) do update set akun=excluded.akun;
      update fin.pengaturan_wallet
        set token_id=vault.create_secret('wallet-tiruan-p40',${akunUji}),terputus_pada=null,pekerja=null,
          pekerja_sampai=null,pembayaran_aktif=null,tahan_sampai=null,permintaan='{}' where tunggal;
      update fin.pengaturan_wallet set generasi_daftar=generasi,ambil_daftar_pada=now()+interval '1 hour' where tunggal;
      create temporary table lama_wallet_bayar on commit drop as select id from fin.wallet_bayar;
      select fin.wallet_salin_bayar(p) from fin.pembayaran p
        where not exists(select from fin.wallet_bayar b where b.pembayaran=p.id);
      select fin.wallet_salin_kompensasi(c.id) from hrd.pengajuan_kompensasi c where c.ditransfer is not null
        and not exists(select from fin.wallet_bayar b where b.kompensasi=c.id and b.batal_pada is null);
      create temporary table lama_wallet_jadwal on commit drop as
        select c.bayar,c.admin,c.mulai,c.coba_pada from fin.wallet_catatan c join fin.wallet_bayar b on b.id=c.bayar
        where b.kompensasi is distinct from ${pengajuan};
      update fin.wallet_catatan c set mulai='infinity',coba_pada='infinity' from lama_wallet_jadwal l
        where c.bayar=l.bayar and c.admin=l.admin;
      set local role service_role;
    `);
    const hasil = await kerjakan(async (nama, body) => {
      if (!fungsiPekerja.has(nama)) throw new Error("RPC pekerja Wallet P40 tidak dikenal.");
      // Fungsi void menghasilkan SQL NULL. Handler Edge mengharapkan status 204 untuk keduanya.
      const pilih = nama.endsWith("_selesai") ? "" : "to_jsonb";
      const panggil = `public.${nama}((${literal(body)}::jsonb)->'data')`;
      const nilai = await jalan(pilih ? `select coalesce(${pilih}(${panggil})::text,'null');` : `select ${panggil};`);
      return pilih ? new Response(nilai, { headers: { "content-type": "application/json" } })
        : new Response(null, { status: 204 });
    });
    await jalan(`
      reset role;
      update fin.pengaturan_wallet w set token_id=l.token_id,terputus_pada=l.terputus_pada,pekerja=l.pekerja,
        pekerja_sampai=l.pekerja_sampai,pembayaran_aktif=l.pembayaran_aktif,tahan_sampai=l.tahan_sampai,
        permintaan=l.permintaan,protokol_p44=l.protokol_p44 from lama_pengaturan l where w.tunggal;
      -- Pemicu perubahan token mengubah dua kolom ini. Pulihkan sesudah token.
      update fin.pengaturan_wallet w set generasi=l.generasi,generasi_daftar=l.generasi_daftar,
        ambil_daftar_pada=l.ambil_daftar_pada from lama_pengaturan l where w.tunggal;
      delete from vault.secrets where name=${akunUji};
      delete from hrd.wallet_outlet where outlet_id='01';
      insert into hrd.wallet_outlet select * from lama_outlet;
      delete from fin.wallet_akun_diizinkan where id_akun=${akunUji};
      update fin.pembayaran p set wallet_coba_pada=l.wallet_coba_pada from lama_supplier l where p.id=l.id;
      update hrd.wallet_kompensasi q set coba_pada=l.coba_pada from lama_kompensasi l where q.id=l.id;
      update fin.wallet_catatan c set mulai=l.mulai,coba_pada=l.coba_pada from lama_wallet_jadwal l
        where c.bayar=l.bayar and c.admin=l.admin;
      delete from fin.wallet_catatan c using fin.wallet_bayar b where b.id=c.bayar and b.kompensasi is distinct from ${pengajuan}
        and not exists(select from lama_wallet_bayar l where l.id=b.id);
      delete from fin.wallet_bayar b where b.kompensasi is distinct from ${pengajuan}
        and not exists(select from lama_wallet_bayar l where l.id=b.id);
      commit;
    `);
    return hasil;
  } finally {
    psql.stdin.end();
    await selesai;
  }
}
