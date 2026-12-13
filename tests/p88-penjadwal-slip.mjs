import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { copyFileSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout } from "node:timers/promises";
import { portJalur } from "../scripts/lokal/port.mjs";
import { bekukanRekapGaji, siapkanRekapGaji, tampilkanRekap } from "../packages/domain/src/hrd/rekap-gaji.ts";
import { bekukanPayslip } from "../packages/domain/src/hrd/payslip.ts";

const jalur = portJalur();
assert.match(jalur.id ?? "", /^ssn-ck-jalur-[1-6]$/, "Gunakan Supabase lokal jalur agent.");
const folder = mkdtempSync(join(tmpdir(), "p88-penjadwal-"));
const cli = resolve("node_modules/.bin/supabase");
const keluar = "pipe";
const bulanBuka = "2025-05-01";
const bulanTutup = "2025-06-01";
const kode = randomUUID().slice(0, 8);
const pegawai = ["P88-JADWAL-A-" + kode, "P88-JADWAL-B-" + kode];
const akunUji = pegawai.map(() => randomUUID());
const kunciPenjadwal = randomBytes(24).toString("hex");
const namaVault = ["p54_project_url", "p54_retensi_anon_jwt", "p54_retensi_scheduler"];
const sqlLiteral = (teks) => "'" + teks.replaceAll("'", "''") + "'";
const daftarSql = (nilai) => nilai.map(sqlLiteral).join(", ");
const urlLokal = `http://127.0.0.1:${jalur.api}`;
const endpoint = urlLokal + "/functions/v1/periode-gaji";
let edge;
let vaultUji = false;
let dataUji = false;
let hapusSesiHrd;
let idHrd;

function sql(input) {
  try {
    return execFileSync("docker", ["exec", "-i", "supabase_db_" + jalur.id,
      "psql", "-XqAt", "-U", "postgres", "-v", "ON_ERROR_STOP=1"], {
      stdio: [keluar, keluar, keluar], input, encoding: "utf8", timeout: 20000,
    }).trim();
  } catch (error) {
    const pesan = error.stderr?.toString().split("\n").find((baris) => /^ERROR:/.test(baris));
    throw new Error(pesan ?? "SQL fixture penjadwal gagal.");
  }
}

function sumberPeriode(bulan) {
  return JSON.parse(sql(`select jsonb_build_object(
    'sumber',hrd.p54_masukan('${bulan}'),'overlay',hrd.p54_overlay('${bulan}'));`));
}

function isiLama(bulan) {
  const sumber = sumberPeriode(bulan);
  const snapshot = siapkanRekapGaji(bulan, sumber.sumber, sumber.overlay, "pembanding-slip-lama");
  return tampilkanRekap(snapshot, sumber.overlay, null, null).orang.filter((orang) => pegawai.includes(orang.id))
    .map((orang) => {
      const isi = bekukanPayslip(orang);
      assert.ok(isi?.hasil.komponen.dendaAtribut > 0, "Fixture harus memakai denda atribut lama nonnol.");
      assert.ok(isi.hasil.komponen.dendaTelat > 0, "Fixture juga harus memiliki denda telat.");
      return isi;
    });
}

function bacaSlip() {
  return JSON.parse(sql(`select coalesce(json_agg(json_build_object(
    'bulan',bulan,'karyawan',karyawan_id,'versi',versi,'terbit',terbit_pada,'isi',isi)
    order by bulan,karyawan_id,versi),'[]') from hrd.p54_slip_resmi where karyawan_id in (${daftarSql(pegawai)});`));
}

function bacaLonceng() {
  return Number(sql(`select count(*) from hrd.pemberitahuan where penerima in (${daftarSql(akunUji)})
    and judul like 'Payslip%';`));
}

async function siklus() {
  const hasil = JSON.parse(sql(`
    begin;
    select hrd.p58_jadwalkan_revisi();
    select json_build_object('id',id,'bulan',convert_from(body,'UTF8')::jsonb->>'bulan') from net.http_request_queue
      where id=currval('net.http_request_queue_id_seq');
    commit;`));
  assert.equal(hasil.bulan, bulanBuka);
  assert.ok(Number.isSafeInteger(hasil.id));
  for (let i = 0; i < 60; i++) {
    const respons = sql(`select status_code from net._http_response where id=${hasil.id};`);
    if (respons) {
      assert.equal(respons, "204", "Pekerja penjadwal lokal harus mengembalikan HTTP 204.");
      return;
    }
    await setTimeout(500);
  }
  assert.fail("Penjadwal lokal tidak mendapat respons dari Edge Function dalam 30 detik.");
}

try {
  assert.equal(sql(`select count(*) from vault.secrets where name in (${daftarSql(namaVault)});`), "0",
    "Jalur lokal sudah memiliki konfigurasi Vault penjadwal.");
  assert.equal(sql(`select count(*) from hrd.p54_slip_resmi s where not exists (
    select from hrd.p54_periode_tutup t where t.bulan=s.bulan);`), "0",
    "Jalankan fixture penjadwal dari database lokal bersih.");
  assert.equal(sql("select count(*) from hrd.gaji_tarif_umum where berlaku_mulai='2025-04-01';"), "0",
    "Tanggal tarif fixture sudah dipakai.");
  assert.equal(sql("select count(*) from hrd.p54_periode_tutup where bulan='2025-06-01';"), "0",
    "Periode arsip fixture sudah dipakai.");
  assert.equal(sql("select count(*) from cron.job where jobname='hrd-p58-revisi-payslip';"), "1");
  const supabase = join(folder, "supabase");
  const fungsi = join(supabase, "functions");
  mkdirSync(supabase);
  const konfigurasi = readFileSync("supabase/config.jsonc", "utf8")
    .replace('"ssn-platform-local"', JSON.stringify(jalur.id))
    .replace(/\b5432\d\b/g, (port) => String(jalur.api + Number(port) - 54321));
  writeFileSync(join(supabase, "config.jsonc"), konfigurasi);
  for (const nama of ["periode-gaji", "nota-baca", "dokumen-sinkron"]) mkdirSync(join(fungsi, nama), { recursive: true });
  for (const nama of ["index.ts", "handler.ts", "deno.json"]) {
    copyFileSync(join("supabase/functions/periode-gaji", nama), join(fungsi, "periode-gaji", nama));
  }
  execFileSync(process.execPath, [resolve("scripts/supabase/siapkan-fungsi.mjs"), fungsi], { stdio: "ignore" });
  const envFile = join(folder, "fixture-penjadwal");
  writeFileSync(envFile, "P54_RETENSI_SCHEDULER=" + kunciPenjadwal + "\n", { mode: 0o600 });
  const status = JSON.parse(execFileSync(cli, ["status", "-o", "json"], {
    cwd: folder, encoding: "utf8", stdio: ["ignore", keluar, "ignore"],
  }));
  assert.ok(status.ANON_KEY, "JWT anonim untuk Supabase lokal belum tersedia.");
  const akses = { apikey: status.ANON_KEY, "content-type": "application/json" };
  async function mulaiEdge(versiLama) {
    if (edge?.exitCode === null) {
      const berhenti = once(edge, "exit");
      edge.kill();
      await berhenti;
    }
    const index = "supabase/functions/periode-gaji/index.ts";
    const rekap = "packages/domain/src/hrd/rekap-gaji.ts";
    const berkas = [[index, "index.ts"], [rekap, "domain/hrd/rekap-gaji.ts"]];
    for (const [asal, tujuan] of berkas) {
      const target = join(fungsi, "periode-gaji", tujuan);
      if (versiLama) {
        // P86 sudah ada di main dengan handler P58 sebelum P88.
        writeFileSync(target, execFileSync("git", ["show", "a555d17d:" + asal]));
      } else copyFileSync(asal, target);
    }
    edge = spawn(cli, ["functions", "serve", "periode-gaji", "--env-file", envFile],
      { cwd: folder, stdio: ["ignore", "ignore", "ignore"] });
    for (let i = 0; i < 90 && edge.exitCode === null; i++) {
      const respons = await fetch(endpoint + "?aksi=revisi-payslip", {
        method: "POST", signal: AbortSignal.timeout(1000),
        headers: { ...akses, authorization: "Bearer " + status.ANON_KEY },
        body: JSON.stringify({ bulan: bulanBuka }),
      }).catch(() => null);
      if (respons?.status === 403) return;
      await setTimeout(500);
    }
    assert.fail("Edge Function lokal belum siap atau tidak menolak permintaan tanpa izin penjadwal.");
  }
  process.env.NEXT_PUBLIC_SUPABASE_URL = urlLokal;
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = status.ANON_KEY;
  const { sesiUji, hapusAkunSkenario } = await import("./local-auth.mjs");
  const aliasHrd = "qa-" + kode;
  const sesiHrd = await sesiUji(aliasHrd, "hrd", true);
  hapusSesiHrd = () => hapusAkunSkenario(aliasHrd);
  idHrd = sesiHrd.user.id;
  const aksesHrd = { ...akses, authorization: "Bearer " + sesiHrd.access_token };
  function periode(aksi, bulan = bulanBuka, tanda) {
    return fetch(endpoint, { method: "POST", signal: AbortSignal.timeout(15000), headers: aksesHrd,
      body: JSON.stringify({ aksi, bulan, tanda, cekRevisi: true }) });
  }
  async function bacaPeriode(bulan = bulanBuka) {
    const respons = await periode("baca", bulan);
    assert.equal(respons.status, 200, "Pembacaan periode harus tetap berfungsi.");
    return respons.json();
  }
  await mulaiEdge(true);

  // Semua identitas dan tujuan HTTP dibuat khusus untuk jalur sintetis ini.
  const identitas = pegawai.map((id, i) => `(${sqlLiteral(id)},'${akunUji[i]}',${sqlLiteral(id+"-uji")}||chr(64)||'example.test')`).join(",\n");
  sql(`
    begin;
    with fixture(id,akun,alamat) as (values ${identitas})
    insert into public.undangan(alamat,peran) select alamat,'crew'::public.peran from fixture;
    with fixture(id,akun,alamat) as (values ${identitas})
    insert into auth.users(id,email,raw_app_meta_data)
      select akun::uuid,alamat,'{"provider":"google"}' from fixture;
    with fixture(id,akun,alamat) as (values ${identitas})
    insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat)
      select id,akun::uuid,'01','Crew Uji Penjadwal','Staff',true,true,date '2025-01-01' from fixture;
    insert into hrd.gaji_tarif_umum(berlaku_mulai,outlet,ck)
    values (date '2025-04-01',
      '{"tarif_jam":4000,"transport_harian":4000,"uang_makan_harian":10000,"lembur_harian":10000,"tunjangan_spv":250000,"tunjangan_wakil_spv":150000,"denda_atribut":5000}',
      '{"tarif_jam":5000,"transport_harian":7500,"lembur_jam":6500}');
    insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
      select gen_random_uuid(),jenis,k.id,k.id,'01',b+hari,((b+hari)+pukul) at time zone 'Asia/Jakarta',
        statement_timestamp(),false,'dalam_radius',k.akun_id||'/foto-uji-'||b||'-'||hari||'-'||jenis||'.jpg',false
      from hrd.karyawan k cross join (values (date '${bulanBuka}'),(date '${bulanTutup}')) bulan(b)
      cross join generate_series(1,3) hari cross join (values ('masuk',time '10:05'),('pulang',time '21:45')) jam(jenis,pukul)
      where k.id in (${daftarSql(pegawai)});
    insert into hrd.p48_putusan(jenis,sumber,subjek,tanggal,putusan,atribut,bukti,akun)
      select 'foto','crew',a.subjek_id,a.tanggal,'ok',array['Topi','Apron'],array_agg(a.id),k.akun_id
      from hrd.absen_kejadian a join hrd.karyawan k on k.id=a.subjek_id
      where a.subjek_id in (${daftarSql(pegawai)}) group by a.subjek_id,a.tanggal,k.akun_id;
    insert into hrd.p48_putusan(jenis,sumber,subjek,tanggal,putusan,akun)
      select distinct 'hari','crew',a.subjek_id,a.tanggal,'sah',k.akun_id
      from hrd.absen_kejadian a join hrd.karyawan k on k.id=a.subjek_id
      where a.subjek_id in (${daftarSql(pegawai)});
    insert into hrd.p54_tf1_beku(bulan,karyawan_id,nominal)
      select b,k.id,29000 from hrd.karyawan k cross join (values (date '${bulanBuka}'),(date '${bulanTutup}')) bulan(b)
      where k.id in (${daftarSql(pegawai)});
    commit;
  `);
  dataUji = true;
  for (const bulan of [bulanBuka, bulanTutup]) {
    const isi = isiLama(bulan);
    assert.equal(isi.length, 2);
    const values = isi.map((baris) => `('${bulan}',${sqlLiteral(baris.id)},1,statement_timestamp(),${sqlLiteral(JSON.stringify(baris))}::jsonb)`);
    sql(`insert into hrd.p54_slip_resmi(bulan,karyawan_id,versi,terbit_pada,isi) values ${values.join(",")};`);
  }
  const arsip = sumberPeriode(bulanTutup);
  const snapshotArsip = bekukanRekapGaji(
    siapkanRekapGaji(bulanTutup, arsip.sumber, arsip.overlay, "pembanding-slip-lama"), arsip.overlay.tf1Beku);
  sql(`insert into hrd.p54_periode_tutup(bulan,ditutup_oleh,tanda_sumber,snapshot,sumber)
    values ('${bulanTutup}','${akunUji[0]}','fixture-p88',
      ${sqlLiteral(JSON.stringify(snapshotArsip))},${sqlLiteral(JSON.stringify(arsip.sumber))});`);
  const awal = bacaSlip();
  const loncengAwal = bacaLonceng();
  const alamat = "http://supabase_kong_" + jalur.id + ":8000";
  sql(`begin;
    select vault.create_secret(${sqlLiteral(alamat)},'${namaVault[0]}');
    select vault.create_secret(${sqlLiteral(status.ANON_KEY)},'${namaVault[1]}');
    select vault.create_secret(${sqlLiteral(kunciPenjadwal)},'${namaVault[2]}');
    commit;`);
  vaultUji = true;

  await siklus();
  const bacaLama = await bacaPeriode();
  assert.equal(bacaLama.orang.find((o) => o.id === pegawai[0]).hasil.komponen.dendaAtribut, 0);
  assert.equal((await periode("tutup", bulanBuka, bacaLama.tanda)).status, 409);
  assert.equal(sql(`select count(*) from hrd.p54_periode_tutup where bulan='${bulanBuka}';`), "0");
  assert.deepEqual(bacaSlip(), awal, "Penjadwal, baca, dan tutup dari Edge lama mempertahankan slip.");
  assert.equal(bacaLonceng(), loncengAwal, "Penonaktifan atribut saja tidak memicu lonceng.");
  sql(`insert into hrd.p54_penyesuaian(bulan,karyawan_id,bonus,catatan)
    values ('${bulanBuka}',${sqlLiteral(pegawai[1])},1500,'Penyesuaian fixture penjadwal');`);
  await siklus();
  await bacaPeriode();
  assert.deepEqual(bacaSlip(), awal, "Perubahan sah menunggu pemanggil yang dapat menghitung pembanding.");
  assert.equal(bacaLonceng(), loncengAwal);

  await mulaiEdge(false);
  await siklus();
  const akhir = bacaSlip();
  assert.deepEqual(akhir.filter(({ versi }) => versi === 1), awal);
  const revisi = akhir.filter(({ versi }) => versi > 1);
  assert.equal(revisi.length, 1);
  assert.equal(revisi[0].bulan, bulanBuka);
  assert.equal(revisi[0].karyawan, pegawai[1]);
  assert.equal(revisi[0].isi.hasil.komponen.bonus, 1500);
  assert.equal(revisi[0].isi.hasil.komponen.dendaAtribut, 0);
  assert.equal(revisi[0].isi.nominalTercatat.tf1, 29000);
  assert.equal(revisi[0].isi.tf1Dibekukan, true);
  assert.equal(bacaLonceng(), loncengAwal + 1);
  await siklus();
  assert.deepEqual(bacaSlip(), akhir, "Siklus ulang tidak menambah revisi.");
  assert.equal(bacaLonceng(), loncengAwal + 1);
  const denganRevisi = await bacaPeriode();
  assert.equal(denganRevisi.slip[pegawai[1]].versi, 2);
  sql(`insert into hrd.p54_penyesuaian(bulan,karyawan_id,bonus,catatan)
    values ('${bulanBuka}',${sqlLiteral(pegawai[0])},2000,'Penyesuaian fixture baca');`);
  for (let i = 0; i < 2; i++) {
    const melaluiBaca = await bacaPeriode();
    const slip = melaluiBaca.slip[pegawai[0]];
    assert.equal(slip.versi, 2);
    assert.equal(slip.isi.hasil.komponen.bonus, 2000);
    assert.equal(bacaLonceng(), loncengAwal + 2);
  }
  sql(`update hrd.p54_penyesuaian set bonus=2500 where bulan='${bulanBuka}' and karyawan_id=${sqlLiteral(pegawai[1])};`);
  const tandaTutup = sql(`select hrd.p57_tanda_gaji('${bulanBuka}');`);
  const responsTutup = await periode("tutup", bulanBuka, tandaTutup);
  assert.equal(responsTutup.status, 200, "Edge baru menyimpan perubahan sah sebelum mengarsipkan.");
  const tertutup = await responsTutup.json();
  assert.ok(tertutup.ditutup);
  assert.equal(tertutup.slip[pegawai[1]].versi, 3);
  assert.equal(tertutup.slip[pegawai[1]].isi.hasil.komponen.bonus, 2500);
  assert.equal(bacaLonceng(), loncengAwal + 3);
  const slipTertutup = bacaSlip();
  assert.equal((await periode("tutup", bulanBuka, tandaTutup)).status, 200);
  assert.equal((await bacaPeriode(bulanTutup)).slip[pegawai[0]].versi, 1);
  assert.deepEqual(bacaSlip(), slipTertutup);
  assert.equal(bacaLonceng(), loncengAwal + 3);
  console.log("Penjadwal P88 lulus: Edge lama lalu baru, cron, baca, tutup, arsip, TF 1 beku, versi dan lonceng.");
} finally {
  if (edge?.exitCode === null) edge.kill();
  if (vaultUji) sql(`delete from vault.secrets where name in (${daftarSql(namaVault)});`);
  if (dataUji) sql(`
    begin;
    delete from hrd.p54_periode_tutup where (bulan='${bulanTutup}' and tanda_sumber='fixture-p88')
      or (bulan='${bulanBuka}' and ditutup_oleh=${sqlLiteral(idHrd)});
    delete from hrd.p54_slip_resmi where karyawan_id in (${daftarSql(pegawai)});
    delete from hrd.p54_penyesuaian where karyawan_id in (${daftarSql(pegawai)});
    delete from hrd.p54_tf1_beku where karyawan_id in (${daftarSql(pegawai)});
    delete from hrd.p48_putusan where subjek in (${daftarSql(pegawai)});
    delete from hrd.absen_kejadian where subjek_id in (${daftarSql(pegawai)});
    delete from hrd.pemberitahuan where penerima in (${daftarSql(akunUji)});
    delete from hrd.karyawan where id in (${daftarSql(pegawai)});
    delete from auth.users where id in (${daftarSql(akunUji)});
    delete from public.undangan where alamat in (${pegawai.map((id) => sqlLiteral(id+"-uji")+"||chr(64)||'example.test'").join(",")});
    delete from hrd.gaji_tarif_umum where berlaku_mulai='2025-04-01';
    commit;`);
  hapusSesiHrd?.();
  rmSync(folder, { recursive: true, force: true });
}
