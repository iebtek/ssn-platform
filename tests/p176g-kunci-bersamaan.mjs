import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createInterface } from "node:readline";
import { setTimeout as tunggu } from "node:timers/promises";
import { koneksiDockerLokal } from "./p92-docker-lokal.mjs";

const jalur = process.env.SSN_JALUR;
const kontainer = process.argv[2] || (jalur ? `supabase_db_ssn-ck-jalur-${jalur}` : "");
assert.match(kontainer, /^supabase_db_ssn-ck-jalur-(?:[1-6]|ci2?)$/, "Pilih kontainer lokal jalur uji.");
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
          throw new Error(galat || "Koneksi uji P176-G berhenti.");
        }
        if (baris.value === tanda) return hasil.join("\n");
        hasil.push(baris.value);
      }
    },
    async lepas() { proses.stdin.end(); await selesai; },
  };
}

const aktor = randomUUID();
const pengelola = randomUUID();
const kode = "G176R-" + aktor.slice(0, 6).toUpperCase();
const asal = kode + "A";
const tujuan = kode + "B";
const bahanId = randomUUID();
const satuanId = randomUUID();
const awalId = randomUUID();
const hari = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
const sesi = (tab) => "begin; set local application_name=" + sql(kode + "-" + tab) + "; set local statement_timeout='12s'; set local idle_in_transaction_session_timeout='15s'; set local request.jwt.claim.sub=" + sql(aktor) + "; set local role authenticated";
const alamatPengelola = sql(kode.toLowerCase() + "-owner") + "||chr(64)||'example.invalid'";
const alamatCrew = sql(kode.toLowerCase() + "-crew") + "||chr(64)||'example.invalid'";

jalankan(`begin;
  insert into public.undangan(id,alamat,peran) values (${sql(pengelola)},${alamatPengelola},'owner'),(${sql(aktor)},${alamatCrew},'crew');
  insert into auth.users(id,email,raw_app_meta_data) values (${sql(pengelola)},${alamatPengelola},'{"provider":"google"}'),(${sql(aktor)},${alamatCrew},'{"provider":"google"}');
  insert into hrd.outlet(id,nama,aktif,ditutup) values (${sql(asal)},${sql('Outlet Balap G Asal ' + kode)},true,false),(${sql(tujuan)},${sql('Outlet Balap G Tujuan ' + kode)},true,false);
  insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat)
    values (${sql("K-" + kode)},${sql(aktor)},${sql(tujuan)},'Crew Balap G','Kasir',true,true,${sql(hari)}::date-10);
  insert into outlet.bahan(id,sku,nama,status) values (${sql(bahanId)},${sql(kode + "-SKU")},'Bahan Balap G','aktif');
  insert into outlet.bahan_satuan(id,bahan_id,urutan,satuan,konversi_ke_dasar) values (${sql(satuanId)},${sql(bahanId)},1,'kg',1);
  insert into outlet.bahan_outlet(bahan_id,outlet_id,berlaku,harga_modal_awal) values (${sql(bahanId)},${sql(asal)},true,10),(${sql(bahanId)},${sql(tujuan)},true,20);
  insert into outlet.stok_saldo(bahan_id,outlet_id,saldo,harga_modal) values (${sql(bahanId)},${sql(asal)},10,10),(${sql(bahanId)},${sql(tujuan)},0,20);
  insert into outlet.kartu_stok(outlet_id,bahan_id,tanggal,jenis_mutasi,kolom_daftar,perubahan,stok_setelah,jenis_dokumen,dokumen_id,dibuat_oleh)
    values (${sql(asal)},${sql(bahanId)},${sql(hari)}::date-1,'Awal','Awal',10,10,'Awal',${sql(awalId)},${sql(pengelola)});
  commit;`);

const kirim = JSON.parse(jalankan(`set request.jwt.claim.sub=${sql(pengelola)}; set role authenticated; select public.outlet_simpan_kirim_mutasi(${json({
  permintaan: randomUUID(), asal_id: asal, tujuan_id: tujuan, tanggal: hari, catatan: "Uji balap Terima Mutasi P176-G", final: true,
  baris: [{ bahan_id: bahanId, satuan_id: satuanId, satuan: "kg", konversi: 1, qty: 4 }],
})})`));
const kirimId = kirim.id;
const kirimBarisId = jalankan(`select id from outlet.kirim_mutasi_baris where kirim_id=${sql(kirimId)}`);
const muatan = (permintaan) => json({ permintaan, kirim_id: kirimId, tujuan_id: tujuan, tanggal: hari, catatan: "Uji balap Terima Mutasi P176-G", final: true, baris: [{ kirim_baris_id: kirimBarisId, bahan_id: bahanId, qty: 3 }] });
const a = koneksi();
const b = koneksi();
async function tungguKunci() {
  for (let i = 0; i < 80; i++) {
    if (jalankan(`select exists(select from pg_stat_activity b join pg_stat_activity a on a.pid=any(pg_blocking_pids(b.pid)) where b.application_name=${sql(kode + "-B")} and a.application_name=${sql(kode + "-A")} and b.wait_event_type='Lock')`) === "t") return;
    await tunggu(30);
  }
  throw new Error("Koneksi B tidak menunggu kunci Kirim Mutasi.");
}

try {
  const hasilA = JSON.parse(await a.jalan(sesi("A") + "; select public.outlet_simpan_terima_mutasi(" + muatan(randomUUID()) + ")"));
  assert.equal(hasilA.status, "Final", "Transaksi A harus Final.");
  const upayaB = b.jalan(sesi("B") + "; select public.outlet_simpan_terima_mutasi(" + muatan(randomUUID()) + "); commit");
  upayaB.catch(() => {});
  await tungguKunci();
  await a.jalan("commit");
  await assert.rejects(upayaB, /Periksa barang yang ditandai./);
  const ringkas = JSON.parse(jalankan(`select jsonb_build_object(
    'saldo',(select saldo from outlet.stok_saldo where outlet_id=${sql(tujuan)} and bahan_id=${sql(bahanId)}),
    'final',(select count(*) from outlet.terima_mutasi where kirim_id=${sql(kirimId)} and status='Final'),
    'kartu',(select count(*) from outlet.kartu_stok where outlet_id=${sql(tujuan)} and bahan_id=${sql(bahanId)} and kolom_daftar='Terima Mutasi')
  )`));
  assert.equal(Number(ringkas.saldo), 3, "Saldo tujuan hanya bertambah sekali.");
  assert.equal(Number(ringkas.final), 1, "Hanya satu Terima Mutasi Final yang berhasil.");
  assert.equal(Number(ringkas.kartu), 1, "Hanya satu gerakan stok Terima Mutasi tercatat.");
  console.log("P176-G kunci bersamaan: 2 Final paralel melampaui sisa -> hanya 1 berhasil, saldo tujuan=3.");
} finally {
  await Promise.all([a.lepas(), b.lepas()]);
  jalankan(`begin;
    set local session_replication_role='replica';
    delete from hrd.ambil_barang where kirim_mutasi_id in (select id from outlet.kirim_mutasi where asal_id=${sql(asal)});
    delete from outlet.aksi_terima_mutasi where pelaku=${sql(aktor)};
    delete from outlet.terima_mutasi where kirim_id in (select id from outlet.kirim_mutasi where asal_id=${sql(asal)});
    delete from outlet.aksi_kirim_mutasi where pelaku=${sql(pengelola)};
    delete from outlet.kirim_mutasi where asal_id=${sql(asal)};
    delete from outlet.nomor_kirim_mutasi where asal_id=${sql(asal)};
    delete from outlet.kartu_stok where bahan_id=${sql(bahanId)};
    delete from outlet.stok_saldo where bahan_id=${sql(bahanId)};
    delete from outlet.bahan_outlet where bahan_id=${sql(bahanId)};
    delete from outlet.bahan_satuan where bahan_id=${sql(bahanId)};
    delete from outlet.bahan where id=${sql(bahanId)};
    delete from hrd.karyawan where akun_id=${sql(aktor)};
    delete from hrd.outlet where id in (${sql(asal)},${sql(tujuan)});
    delete from auth.users where id in (${sql(aktor)},${sql(pengelola)});
    delete from public.undangan where id in (${sql(aktor)},${sql(pengelola)});
    commit;`);
}
