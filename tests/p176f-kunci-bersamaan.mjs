import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createInterface } from "node:readline";
import { setTimeout as tunggu } from "node:timers/promises";
import { koneksiDockerLokal } from "./p92-docker-lokal.mjs";

const jalur = process.env.SSN_JALUR;
const kontainer = process.argv[2] || (jalur ? `supabase_db_ssn-ck-jalur-${jalur}` : "");
assert.match(kontainer, /^supabase_db_ssn-ck-jalur-(?:[1-6]|ci2?)$/, "Pilih kontainer jalur lokal 1-6 atau CI aktif.");
const proyek = kontainer.slice("supabase_db_".length);
const { docker, env, idKontainer } = koneksiDockerLokal(kontainer, proyek);
const argumen = [...docker, "exec", "-i", idKontainer, "psql", "-XAtq", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres"];
const sql = (nilai) => "'" + String(nilai).replaceAll("'", "''") + "'";
const json = (nilai) => sql(JSON.stringify(nilai)) + "::jsonb";
const jalankan = (input) => execFileSync("docker", argumen, { input, encoding: "utf8", env }).trim();

function koneksi() {
  const proses = spawn("docker", argumen, { env, stdio: ["pipe", "pipe", "pipe"] });
  const selesai = once(proses, "close");
  const keluaran = createInterface({ input: proses.stdout })[Symbol.asyncIterator]();
  let galat = "";
  proses.stderr.on("data", (isi) => { galat += isi; });
  proses.stdin.on("error", () => {});
  return {
    async jalan(query) {
      const tanda = randomUUID();
      proses.stdin.write(query + ";\n\\echo " + tanda + "\n");
      const hasil = [];
      for (;;) {
        const baris = await keluaran.next();
        if (baris.done) {
          await selesai;
          throw new Error(galat || "Koneksi transaksi P176-F berhenti.");
        }
        if (baris.value === tanda) return hasil.join("\n");
        hasil.push(baris.value);
      }
    },
    async lepas() { proses.stdin.end(); await selesai; },
  };
}

const aktor = randomUUID();
const kode = "F176C-" + aktor.slice(0, 6).toUpperCase();
const asal = kode + "A";
const tujuan = kode + "B";
const alamat = sql(kode.toLowerCase()) + "||chr(64)||'example.test'";
const bahanId = randomUUID();
const satuanId = randomUUID();
const awalId = randomUUID();
const hari = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());

const sesi = (tab) =>
  "begin; set local application_name=" + sql(kode + "-" + tab) +
  "; set local statement_timeout='12s'; set local idle_in_transaction_session_timeout='15s'" +
  "; set local request.jwt.claim.sub=" + sql(aktor) + "; set local role authenticated";

const muatanFinal = (permintaan) => json({
  permintaan,
  asal_id: asal,
  tujuan_id: tujuan,
  tanggal: hari,
  catatan: "Uji balap Final P176-F",
  final: true,
  baris: [{ bahan_id: bahanId, satuan_id: satuanId, satuan: "kg", konversi: 1, qty: 4 }],
});

async function tungguKunci() {
  for (let i = 0; i < 80; i++) {
    const tertahan = jalankan(`select exists(
      select from pg_stat_activity b join pg_stat_activity a on a.pid=any(pg_blocking_pids(b.pid))
      where b.application_name=${sql(kode + "-B")} and a.application_name=${sql(kode + "-A")}
        and b.wait_event_type='Lock')`);
    if (tertahan === "t") return;
    await tunggu(30);
  }
  throw new Error("Koneksi B belum menunggu kunci stok_saldo yang dipegang Koneksi A.");
}

jalankan(`begin;
  insert into public.undangan(id,alamat,peran) values (${sql(aktor)},${alamat},'owner');
  insert into auth.users(id,email,raw_app_meta_data) values (${sql(aktor)},${alamat},'{"provider":"google"}');
  insert into hrd.outlet(id,nama,aktif,ditutup) values (${sql(asal)},'Outlet Balap A',true,false),(${sql(tujuan)},'Outlet Balap B',true,false);
  insert into outlet.bahan(id,sku,nama,status) values (${sql(bahanId)},${sql(kode + "-SKU")},'Bahan Balap P176F','aktif');
  insert into outlet.bahan_satuan(id,bahan_id,urutan,satuan,konversi_ke_dasar) values (${sql(satuanId)},${sql(bahanId)},1,'kg',1);
  insert into outlet.bahan_outlet(bahan_id,outlet_id,berlaku) values (${sql(bahanId)},${sql(asal)},true),(${sql(bahanId)},${sql(tujuan)},true);
  insert into outlet.stok_saldo(bahan_id,outlet_id,saldo,harga_modal) values (${sql(bahanId)},${sql(asal)},5,10000),(${sql(bahanId)},${sql(tujuan)},0,null);
  insert into outlet.kartu_stok(outlet_id,bahan_id,tanggal,jenis_mutasi,kolom_daftar,perubahan,stok_setelah,jenis_dokumen,dokumen_id,dibuat_oleh)
  values (${sql(asal)},${sql(bahanId)},${sql(hari)}::date-1,'Awal','Awal',5,5,'Awal',${sql(awalId)},${sql(aktor)});
  commit;`);

const a = koneksi();
const b = koneksi();
try {
  const hasilA = JSON.parse(await a.jalan(sesi("A") + "; select public.outlet_simpan_kirim_mutasi(" + muatanFinal(randomUUID()) + ")"));
  assert.equal(hasilA.status, "Final", "Transaksi A harus Final.");

  const upayaB = b.jalan(sesi("B") + "; select public.outlet_simpan_kirim_mutasi(" + muatanFinal(randomUUID()) + "); commit");
  upayaB.catch(() => {});

  await tungguKunci();
  await a.jalan("commit");
  await assert.rejects(upayaB, /Periksa barang yang ditandai./);

  const ringkas = JSON.parse(jalankan(`select jsonb_build_object(
    'saldo',(select saldo from outlet.stok_saldo where outlet_id=${sql(asal)} and bahan_id=${sql(bahanId)}),
    'dok_final',(select count(*) from outlet.kirim_mutasi where asal_id=${sql(asal)} and status='Final'),
    'kartu_mutasi',(select count(*) from outlet.kartu_stok where outlet_id=${sql(asal)} and bahan_id=${sql(bahanId)} and kolom_daftar='Kirim Mutasi'),
    'tugas',(select count(*) from hrd.ambil_barang a join outlet.kirim_mutasi k on k.id=a.kirim_mutasi_id where k.asal_id=${sql(asal)})
  )`));

  assert.equal(Number(ringkas.saldo), 1, "Saldo akhir harus 1 (5 - 4).");
  assert.equal(Number(ringkas.dok_final), 1, "Hanya satu dokumen Final yang berhasil.");
  assert.equal(Number(ringkas.kartu_mutasi), 1, "Hanya satu baris kartu stok Kirim Mutasi.");
  assert.equal(Number(ringkas.tugas), 1, "Hanya satu tugas pengantaran yang dibuat.");
  console.log("P176-F kunci bersamaan: 2 Final paralel melebihi stok -> hanya 1 berhasil, saldo=1, tugas=1.");
} finally {
  await Promise.all([a.lepas(), b.lepas()]);
  jalankan(`begin;
    set local session_replication_role = 'replica';
    delete from hrd.ambil_barang where kirim_mutasi_id in (select id from outlet.kirim_mutasi where asal_id=${sql(asal)});
    delete from outlet.aksi_kirim_mutasi where pelaku=${sql(aktor)};
    delete from outlet.kirim_mutasi where asal_id=${sql(asal)};
    delete from outlet.nomor_kirim_mutasi where asal_id=${sql(asal)};
    delete from outlet.kartu_stok where bahan_id=${sql(bahanId)};
    delete from outlet.stok_saldo where bahan_id=${sql(bahanId)};
    delete from outlet.bahan_outlet where bahan_id=${sql(bahanId)};
    delete from outlet.bahan_satuan where bahan_id=${sql(bahanId)};
    delete from outlet.bahan where id=${sql(bahanId)};
    delete from hrd.outlet where id in (${sql(asal)},${sql(tujuan)});
    delete from public.profil where id=${sql(aktor)} and undangan_id=${sql(aktor)};
    delete from auth.users where id=${sql(aktor)};
    delete from public.undangan where id=${sql(aktor)} and alamat=${alamat};
    delete from public.hrd_riwayat_akses where undangan_id=${sql(aktor)};
    commit;`);
}
