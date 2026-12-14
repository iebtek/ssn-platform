import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { copyFileSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout } from "node:timers/promises";
import { portJalur } from "../scripts/lokal/port.mjs";
import { siapkanImageEdge } from "../scripts/lokal/image-edge.mjs";
import { bekukanRekapGaji, siapkanRekapGaji, tampilkanRekap } from "../packages/domain/src/hrd/rekap-gaji.ts";
import { bekukanPayslip } from "../packages/domain/src/hrd/payslip.ts";

const jalur = portJalur();
assert.ok(jalur.id, "Pilih jalur Supabase lokal agent atau runner CI.");
const folder = mkdtempSync(join(tmpdir(), "p88-penjadwal-"));
const cli = resolve("node_modules/.bin/supabase");
const keluar = "pipe";
const bandingBaru = process.argv.includes("--banding-baru");
const ubahHariKoreksi = process.argv.includes("--hari-koreksi-berubah");
const pindahOutlet = process.argv.includes("--pindah-outlet");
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
let jamUji = false;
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
      assert.ok(isi);
      if (pindahOutlet && orang.id === pegawai[0]) {
        assert.equal(isi.hasil.komponen.dendaAtribut, 0, "Slip CK asli tanpa denda atribut.");
      } else {
        assert.ok(isi.hasil.komponen.dendaAtribut > 0, "Fixture harus memakai denda atribut lama nonnol.");
        assert.ok(isi.hasil.komponen.dendaTelat > 0, "Fixture juga harus memiliki denda telat.");
      }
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
  siapkanImageEdge(cli, folder);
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
  async function simpanPenyesuaian(id, revisi, bonus, catatan) {
    const respons = await fetch(urlLokal + "/rest/v1/rpc/hrd_p55_simpan", {
      method: "POST", signal: AbortSignal.timeout(15000), headers: aksesHrd,
      body: JSON.stringify({ p_bulan: bulanBuka, p_perubahan: { [id]: { revisi, bonus, catatan } } }),
    });
    assert.equal(respons.status, 200, "Penyesuaian resmi harus tersimpan melalui RPC P55.");
    return (await respons.json()).nilai[id].revisi;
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
    update hrd.karyawan set skema_manual='probation',jabatan=${sqlLiteral(pindahOutlet ? "SPV" : "Staff")}
      where id=${sqlLiteral(pegawai[1])};
    ${pindahOutlet ? `update hrd.karyawan set outlet_id='00' where id=${sqlLiteral(pegawai[0])};` : ""}
    insert into hrd.gaji_tarif_umum(berlaku_mulai,outlet,ck)
    values (date '2025-04-01',
      '{"tarif_jam":4000,"transport_harian":4000,"uang_makan_harian":10000,"lembur_harian":10000,"tunjangan_spv":250000,"tunjangan_wakil_spv":150000,"denda_atribut":5000}',
      '{"tarif_jam":5000,"transport_harian":7500,"lembur_jam":6500}');
    insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
      select gen_random_uuid(),jenis,k.id,k.id,k.outlet_id,b+hari,((b+hari)+pukul) at time zone 'Asia/Jakarta',
        ((b+hari)+pukul) at time zone 'Asia/Jakarta',false,'dalam_radius',k.akun_id||'/foto-uji-'||b||'-'||hari||'-'||jenis||'.jpg',false
      from hrd.karyawan k cross join (values (date '${bulanBuka}'),(date '${bulanTutup}')) bulan(b)
      cross join generate_series(1,3) hari cross join (values ('masuk',time '10:05'),('pulang',time '21:45')) jam(jenis,pukul)
      where k.id in (${daftarSql(pegawai)});
    insert into hrd.p48_putusan(jenis,sumber,subjek,tanggal,putusan,atribut,bukti,akun,dibuat)
      select 'foto','crew',a.subjek_id,a.tanggal,'ok',array['Topi','Apron'],array_agg(a.id),k.akun_id,
        (a.tanggal+time '22:00') at time zone 'Asia/Jakarta'
      from hrd.absen_kejadian a join hrd.karyawan k on k.id=a.subjek_id
      where a.subjek_id in (${daftarSql(pegawai)}) group by a.subjek_id,a.tanggal,k.akun_id;
    insert into hrd.p48_putusan(jenis,sumber,subjek,tanggal,putusan,akun,dibuat)
      select distinct 'hari','crew',a.subjek_id,a.tanggal,'sah',k.akun_id,
        (a.tanggal+time '22:15') at time zone 'Asia/Jakarta'
      from hrd.absen_kejadian a join hrd.karyawan k on k.id=a.subjek_id
      where a.subjek_id in (${daftarSql(pegawai)});
    commit;
  `);
  dataUji = true;
  sql(`update hrd.p48_putusan set putusan='tolak',alasan='Bukti sintetis untuk Banding',dibuat='${bulanBuka} 12:00+07'
    where (jenis,sumber,subjek,tanggal)=('hari','crew',${sqlLiteral(pegawai[1])},date '${bulanBuka}'+3);
    insert into hrd.p54_tf1_beku(bulan,karyawan_id,nominal,dibekukan_pada)
      values ('${bulanBuka}',${sqlLiteral(pegawai[1])},49901,'${bulanBuka} 13:00+07');
    insert into hrd.pengajuan(nomor,jenis,rincian,pengaju,outlet_id,tanggal,kelompok,alasan,status,dibuat,diperiksa,banding_tf2,banding_ditolak_pada)
      values ('P88-BANDING-${kode}','banding','penolakan_absen',${sqlLiteral(pegawai[1])},'01',
        date '${bulanBuka}'+3,gen_random_uuid(),'Banding lokal',${sqlLiteral(bandingBaru ? "Menunggu HRD" : "Disetujui")},'${bulanBuka} 13:30+07',
        ${bandingBaru ? "null" : sqlLiteral(bulanBuka + " 14:00+07")},true,'${bulanBuka} 12:00+07');`);
  const sumberBanding = sumberPeriode(bulanBuka).sumber.orang.find((orang) => orang.id === pegawai[1]);
  assert.equal(sumberBanding.hari.filter((hari) => hari.koreksi_tf2).length, bandingBaru ? 0 : 1, "Fixture memakai Banding yang masuk TF 2.");
  // Nominal fixture mengikuti komponen historis agar rincian TF 1 dapat
  // dibandingkan langsung. Waktu pembekuan tetap sebelum putusan Banding.
  const isiBanding = isiLama(bulanBuka).find((orang) => orang.id === pegawai[1]);
  sql(`update hrd.p54_tf1_beku set nominal=${isiBanding.hasil.komponen.tf1}
    where bulan='${bulanBuka}' and karyawan_id=${sqlLiteral(pegawai[1])};`);
  for (const bulan of [bulanBuka, bulanTutup]) {
    const isi = isiLama(bulan);
    assert.equal(isi.length, 2);
    for (const baris of isi) {
      const karyawan = sqlLiteral(baris.id);
      const { tf1, tf2 } = baris.nominalTercatat;
      const tanggalTf1 = bulan.slice(0, 8) + "19";
      const tanggalTf2 = bulan.slice(0, 8) + "20";
      sql(`insert into hrd.p54_tf1_beku(bulan,karyawan_id,nominal) values ('${bulan}',${karyawan},${tf1}) on conflict do nothing;
        insert into hrd.p54_transfer_resmi(bulan,karyawan_id,tahap,status,pada,nominal)
          values ('${bulan}',${karyawan},1,'dibayar','${tanggalTf1} 12:00+07',${tf1});`);
      if (baris.id === pegawai[1] || pindahOutlet) {
        sql(`insert into hrd.p54_transfer_resmi(bulan,karyawan_id,tahap,status,pada,nominal)
          values ('${bulan}',${karyawan},2,'dibayar','${tanggalTf2} 12:00+07',${tf2});`);
      }
      const slip = { ...baris, tanggalTf1, tanggalTf2, tf1Dibekukan: true };
      sql(`insert into hrd.p54_slip_resmi(bulan,karyawan_id,versi,terbit_pada,isi)
        values ('${bulan}',${karyawan},1,statement_timestamp(),${sqlLiteral(JSON.stringify(slip))}::jsonb);`);
    }
  }
  const arsip = sumberPeriode(bulanTutup);
  const snapshotArsip = bekukanRekapGaji(
    siapkanRekapGaji(bulanTutup, arsip.sumber, arsip.overlay, "pembanding-slip-lama"), arsip.overlay.tf1Beku);
  sql(`insert into hrd.p54_periode_tutup(bulan,ditutup_oleh,tanda_sumber,snapshot,sumber)
    values ('${bulanTutup}','${akunUji[0]}','fixture-p88',
      ${sqlLiteral(JSON.stringify(snapshotArsip))},${sqlLiteral(JSON.stringify(arsip.sumber))});`);
  const awal = bacaSlip();
  const loncengAwal = bacaLonceng();
  const slipAwal = (id) => awal.find(({ bulan, karyawan }) => bulan === bulanBuka && karyawan === id).isi;
  const bayar = () => sql(`select jsonb_agg(to_jsonb(t) order by bulan,karyawan_id,tahap)
    from hrd.p54_transfer_resmi t where karyawan_id in (${daftarSql(pegawai)});`);
  const bayarAwal = bayar();
  const awalBayar = slipAwal(pegawai[1]);
  const historis = awalBayar.hasil.komponen;
  assert.equal(historis.dendaAtribut, bandingBaru ? 20000 : 60000);
  assert.equal(awalBayar.koreksiTf2 === undefined, bandingBaru);
  sql(`update hrd.gaji_tarif_umum set outlet=jsonb_set(outlet,'{denda_atribut}','7000')
    where berlaku_mulai='2025-04-01';`);
  const pembandingKini = isiLama(bulanBuka).find((orang) => orang.id === pegawai[1]);
  assert.equal(pembandingKini.hasil.komponen.dendaAtribut, bandingBaru ? 28000 : 84000);
  if (!bandingBaru) assert.notEqual(pembandingKini.koreksiTf2, awalBayar.koreksiTf2);
  const alamat = "http://supabase_kong_" + jalur.id + ":8000";
  sql(`begin;
    select vault.create_secret(${sqlLiteral(alamat)},'${namaVault[0]}');
    select vault.create_secret(${sqlLiteral(status.ANON_KEY)},'${namaVault[1]}');
    select vault.create_secret(${sqlLiteral(kunciPenjadwal)},'${namaVault[2]}');
    commit;`);
  vaultUji = true;

  if (pindahOutlet) {
    await mulaiEdge(false);
    await bacaPeriode();
    assert.deepEqual(bacaSlip(), awal);
    const ckKeOutlet = sqlLiteral(pegawai[0]);
    const outletKeCk = sqlLiteral(pegawai[1]);
    sql(`update hrd.karyawan set outlet_id='02',jabatan='SPV' where id=${ckKeOutlet};
      update hrd.karyawan set outlet_id='00',jabatan='Staff' where id=${outletKeCk};`);
    // Buat jam historis tidak cocok hanya untuk slip Outlet lama. Jam CK
    // aktif dan jam Outlet tujuan masih valid bagi kedua karyawan.
    sql(`insert into hrd.jam_kerja_outlet(outlet_id,berlaku_mulai,jam_masuk,jam_pulang,
      toleransi_telat_menit,batas_pulang_cepat_menit,mode_lembur,nominal_lembur)
      select '01',date '${bulanBuka}',jam_masuk,jam_pulang,toleransi_telat_menit,
        batas_pulang_cepat_menit,'per_jam',nominal_lembur
      from hrd.jam_kerja_efektif('01',date '${bulanBuka}');`);
    jamUji = true;
    const hapusJam = () => sql(`delete from hrd.jam_kerja_outlet where (outlet_id,berlaku_mulai)=('01','${bulanBuka}');`);
    assert.equal(await simpanPenyesuaian(pegawai[0], 0, 2000, "Bonus uji CK ke Outlet"), 1);
    const bacaSaatGalat = await bacaPeriode();
    assert.equal(bacaSaatGalat.slip[pegawai[0]].versi, 2);
    assert.equal(bacaSaatGalat.slip[pegawai[0]].isi.outlet_id, "02");
    assert.equal(bacaSaatGalat.slip[pegawai[0]].isi.hasil.komponen.bonus, 2000);
    assert.equal(bacaSaatGalat.slip[pegawai[1]].versi, 1);
    assert.equal(await simpanPenyesuaian(pegawai[0], 1, 3000, "Bonus uji cron"), 2);
    await siklus();
    const hasilCron = bacaSlip().filter(({ bulan, versi }) => bulan === bulanBuka && versi > 1);
    assert.deepEqual(hasilCron.map(({ karyawan, versi }) => [karyawan, versi]), [[pegawai[0], 2], [pegawai[0], 3]]);
    const saatGalat = await bacaPeriode();
    assert.equal(saatGalat.slip[pegawai[0]].versi, 3);
    assert.equal(saatGalat.slip[pegawai[0]].isi.hasil.komponen.bonus, 3000);
    assert.equal(saatGalat.slip[pegawai[1]].versi, 1);
    assert.equal(bacaLonceng(), loncengAwal + 2);
    hapusJam();
    jamUji = false;
    const aktif = await bacaPeriode();
    const slipPindah = aktif.slip[pegawai[1]];
    assert.equal(slipPindah.versi, 2, "Slip Outlet lama harus bisa diverifikasi sesudah pindah ke CK.");
    assert.equal(slipPindah.isi.outlet_id, "00");
    assert.equal(slipPindah.isi.jabatan, "Staff");
    assert.equal(slipPindah.isi.hasil.komponen.dendaAtribut, historis.dendaAtribut);
    assert.equal(slipPindah.isi.dasarKoreksiTf2, aktif.orang.find(({ id }) => id === pegawai[1]).koreksiTf2);
    assert.equal(slipPindah.isi.rincianTf1Beku.dendaAtribut, historis.dendaAtribut);
    assert.equal(slipPindah.isi.nominalTercatat.tf1, awalBayar.nominalTercatat.tf1);
    assert.equal(bacaLonceng(), loncengAwal + 3);
    const setelahPindah = bacaSlip();
    await siklus();
    assert.deepEqual(bacaSlip(), setelahPindah);
    assert.deepEqual(setelahPindah.filter(({ versi }) => versi === 1), awal);
    assert.equal(bayar(), bayarAwal);
    assert.equal((await periode("tutup", bulanBuka, aktif.tanda)).status, 200);
    assert.deepEqual(bacaSlip(), setelahPindah);
    console.log("P88 lulus: perpindahan CK ↔ Outlet, bukti historis dan isolasi galat pada baca serta cron.");
  } else if (bandingBaru || ubahHariKoreksi) {
    await mulaiEdge(false);
    const sebelumBanding = await bacaPeriode();
    assert.deepEqual(bacaSlip(), awal);
    const calon = sebelumBanding.orang.find((o) => o.id === pegawai[1]);
    if (bandingBaru) {
      const idBanding = sql(`select id from hrd.pengajuan where nomor='P88-BANDING-${kode}';`);
      const keputusan = await fetch(urlLokal + "/rest/v1/rpc/hrd_m2_putuskan", {
        method: "POST", headers: aksesHrd, signal: AbortSignal.timeout(15000),
        body: JSON.stringify({ data: { id: idBanding, putusan: "Disetujui" } }),
      });
      assert.equal(keputusan.status, 204, "Banding disetujui HRD setelah slip terbit dan TF 2 dibayar.");
    } else {
      sql(`insert into hrd.p48_putusan(jenis,sumber,subjek,tanggal,putusan,alasan,akun)
        values ('hari','crew',${sqlLiteral(pegawai[1])},date '${bulanBuka}'+3,'tolak',
          'Putusan hari baru pada fixture Banding',${sqlLiteral(idHrd)});`);
    }
    const data = sumberPeriode(bulanBuka);
    const hitung = tampilkanRekap(siapkanRekapGaji(bulanBuka, data.sumber, data.overlay), data.overlay, null, null);
    const baru = hitung.orang.find((o) => o.id === pegawai[1]);
    if (bandingBaru) assert.ok(baru.koreksiTf2 > 0);
    else assert.equal(baru.koreksiTf2, undefined);
    const tanda = sql(`select hrd.p57_tanda_gaji('${bulanBuka}');`);
    const respons = await periode("tutup", bulanBuka, tanda);
    assert.equal(respons.status, 200, "Penutupan harus menerbitkan revisi akibat Banding setelah slip terbit.");
    const tutup = await respons.json();
    const revisi = tutup.slip[pegawai[1]];
    assert.equal(revisi.versi, 2);
    assert.equal(revisi.isi.hasil.komponen.dendaAtribut, historis.dendaAtribut);
    assert.equal(revisi.isi.koreksiTf2,
      (awalBayar.koreksiTf2 ?? 0) + (baru.koreksiTf2 ?? 0) - (calon.koreksiTf2 ?? 0));
    assert.equal(revisi.isi.nominalTercatat.tf2, awalBayar.nominalTercatat.tf2 + baru.nominal.tf2 - calon.nominal.tf2);
    assert.equal(revisi.isi.nominalTercatat.tf1, awalBayar.nominalTercatat.tf1);
    assert.equal(revisi.isi.rincianTf1Beku.dendaAtribut, historis.dendaAtribut);
    assert.equal(bacaLonceng(), loncengAwal + 1);
    assert.equal(bayar(), bayarAwal);
    assert.deepEqual(bacaSlip().filter(({ versi }) => versi === 1), awal);
    assert.equal((await periode("tutup", bulanBuka, tanda)).status, 200);
    assert.equal(bacaLonceng(), loncengAwal + 1);
    console.log(bandingBaru ? "P88 lulus: Banding setelah slip resmi terbit direvisi sekali saat Tutup."
      : "P88 lulus: perubahan hari koreksi direvisi sekali saat Tutup dari keadaan historis.");
  } else {
    await siklus();
    const bacaLama = await bacaPeriode();
    assert.equal(bacaLama.orang.find((o) => o.id === pegawai[0]).hasil.komponen.dendaAtribut, 0);
    assert.equal((await periode("tutup", bulanBuka, bacaLama.tanda)).status, 409);
    assert.equal(sql(`select count(*) from hrd.p54_periode_tutup where bulan='${bulanBuka}';`), "0");
    assert.deepEqual(bacaSlip(), awal, "Penjadwal, baca, dan tutup dari Edge lama mempertahankan slip.");
    assert.equal(bacaLonceng(), loncengAwal, "Penonaktifan atribut saja tidak memicu lonceng.");
    await mulaiEdge(false);
    await siklus();
    await bacaPeriode();
    assert.deepEqual(bacaSlip(), awal, "Tarif atribut berbeda saja tidak mengubah slip terbayar atau belum dibayar.");
    assert.equal(bacaLonceng(), loncengAwal);
    await mulaiEdge(true);
    assert.equal(await simpanPenyesuaian(pegawai[1], 0, 1500, "Bonus uji penjadwal"), 1);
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
    const hasil = revisi[0].isi;
    assert.equal(hasil.hasil.komponen.dendaAtribut, historis.dendaAtribut);
    assert.equal(hasil.atributHistorisTf2, 18000);
    assert.equal(hasil.koreksiTf2, awalBayar.koreksiTf2);
    assert.equal(hasil.nominalTercatat.tf2, awalBayar.nominalTercatat.tf2 + 1500);
    assert.equal(hasil.nominalTercatat.tf1, awalBayar.nominalTercatat.tf1);
    assert.equal(hasil.rincianTf1Beku.dendaAtribut, historis.dendaAtribut);
    assert.equal(hasil.rincianTf1Beku.gajiPokokBersih, historis.gajiPokokBersih);
    assert.equal(hasil.tf1Dibekukan, true);
    assert.equal(bacaLonceng(), loncengAwal + 1);
    await siklus();
    assert.deepEqual(bacaSlip(), akhir, "Siklus ulang tidak menambah revisi.");
    assert.equal(bacaLonceng(), loncengAwal + 1);
    const denganRevisi = await bacaPeriode();
    assert.equal(denganRevisi.slip[pegawai[1]].versi, 2);
    const bonusDanPengembalian = 1500 + historis.dendaAtribut;
    const catatan = "Pengembalian denda atribut lewat Penyesuaian uji";
    assert.equal(await simpanPenyesuaian(pegawai[1], 1, bonusDanPengembalian, catatan), 2);
    assert.equal(await simpanPenyesuaian(pegawai[1], 1, bonusDanPengembalian, catatan), 2);
    assert.equal(await simpanPenyesuaian(pegawai[0], 0, 2000, "Bonus uji TF 2 terbuka"), 1);
    for (let i = 0; i < 2; i++) {
      const melaluiBaca = await bacaPeriode();
      const resmiBayar = melaluiBaca.slip[pegawai[1]];
      assert.equal(resmiBayar.versi, 3);
      assert.equal(resmiBayar.isi.nominalTercatat.tf2, hasil.nominalTercatat.tf2 + historis.dendaAtribut);
      assert.equal(resmiBayar.isi.hasil.komponen.dendaAtribut, historis.dendaAtribut);
      const slip = melaluiBaca.slip[pegawai[0]];
      assert.equal(slip.versi, 2);
      assert.equal(slip.isi.hasil.komponen.bonus, 2000);
      assert.equal(slip.isi.hasil.komponen.dendaAtribut, 0);
      assert.equal(slip.isi.nominalTercatat.tf1, slipAwal(pegawai[0]).nominalTercatat.tf1);
      assert.equal(slip.isi.rincianTf1Beku.dendaAtribut, slipAwal(pegawai[0]).hasil.komponen.dendaAtribut);
      assert.equal(slip.isi.nominalTercatat.tf2, melaluiBaca.orang.find((o) => o.id === pegawai[0]).nominal.tf2);
      assert.equal(bacaLonceng(), loncengAwal + 3);
    }
    assert.equal(sql(`select count(*) from hrd.p55_riwayat_penyesuaian where
      bulan='${bulanBuka}' and karyawan_id=${sqlLiteral(pegawai[1])} and sesudah->>'catatan'=${sqlLiteral(catatan)};`), "1");
    assert.equal(bayar(), bayarAwal, "Cron dan baca tidak mengubah transaksi transfer.");
    // pgTAP menguji pembatalan dan bayar ulang lewat P57. Di sini ubah hanya
    // proyeksi pembayaran sintetis, lalu jalankan jalur P58, cron, baca dan tutup.
    const riwayatSebelumGanti = bacaSlip();
    const sebelumGanti = await bacaPeriode();
    const pengganti = bekukanPayslip(sebelumGanti.orang.find((orang) => orang.id === pegawai[1]));
    const idGanti = sqlLiteral(pegawai[1]);
    sql(`begin;
      update hrd.p54_transfer_resmi set status='belum_dibayar',pada=null,nominal=null
        where (bulan,karyawan_id,tahap)=('${bulanBuka}',${idGanti},2);
      update hrd.p54_transfer_resmi set status='dibayar',pada='${bulanBuka.slice(0, 8)}21 12:00+07',
        nominal=${pengganti.nominalTercatat.tf2}
        where (bulan,karyawan_id,tahap)=('${bulanBuka}',${idGanti},2);
      select hrd.p58_terbit('${bulanBuka}',${idGanti},${sqlLiteral(JSON.stringify(pengganti))}::jsonb,false);
      commit;`);
    const sesudahGanti = bacaSlip();
    const resmiGanti = sesudahGanti.find(({ bulan, karyawan, versi }) => bulan === bulanBuka && karyawan === pegawai[1] && versi === 4);
    assert.equal(resmiGanti.isi.hasil.komponen.dendaAtribut, 0);
    assert.deepEqual(resmiGanti.isi.nominalTercatat, pengganti.nominalTercatat);
    assert.deepEqual(resmiGanti.isi.rincianTf1Beku, hasil.rincianTf1Beku);
    assert.deepEqual(sesudahGanti.filter(({ versi }) => versi < 4), riwayatSebelumGanti);
    assert.equal(bacaLonceng(), loncengAwal + 4);
    const bayarPengganti = bayar();
    await siklus();
    await siklus();
    assert.equal((await bacaPeriode()).slip[pegawai[1]].versi, 4);
    assert.deepEqual(bacaSlip(), sesudahGanti);
    assert.equal(bacaLonceng(), loncengAwal + 4);
    assert.equal(await simpanPenyesuaian(pegawai[1], 2, bonusDanPengembalian + 500, "Bonus berikutnya"), 3);
    const tandaTutup = sql(`select hrd.p57_tanda_gaji('${bulanBuka}');`);
    const responsTutup = await periode("tutup", bulanBuka, tandaTutup);
    assert.equal(responsTutup.status, 200, "Edge baru menyimpan perubahan sah sebelum mengarsipkan.");
    const tertutup = await responsTutup.json();
    assert.ok(tertutup.ditutup);
    assert.equal(tertutup.slip[pegawai[1]].versi, 5);
    assert.equal(tertutup.slip[pegawai[1]].isi.nominalTercatat.tf2, pengganti.nominalTercatat.tf2 + 500);
    assert.equal(tertutup.slip[pegawai[1]].isi.hasil.komponen.dendaAtribut, 0);
    assert.deepEqual(tertutup.slip[pegawai[1]].isi.rincianTf1Beku, hasil.rincianTf1Beku);
    assert.equal(bacaLonceng(), loncengAwal + 5);
    assert.equal(bayar(), bayarPengganti, "Tutup tidak mengubah transfer pengganti.");
    const slipTertutup = bacaSlip();
    assert.equal((await periode("tutup", bulanBuka, tandaTutup)).status, 200);
    assert.equal((await bacaPeriode(bulanTutup)).slip[pegawai[0]].versi, 1);
    assert.deepEqual(bacaSlip(), slipTertutup);
    assert.deepEqual(slipTertutup.filter(({ versi }) => versi === 1), awal);
    assert.equal(bacaLonceng(), loncengAwal + 5);
    console.log("Penjadwal P88 lulus: Edge lama dan baru, cron, baca, tutup, arsip, denda historis TF 2, TF 1 beku dan Penyesuaian sekali.");
  }
} finally {
  if (edge?.exitCode === null) {
    const berhenti = once(edge, "exit");
    edge.kill();
    await berhenti;
  }
  if (jamUji) sql(`delete from hrd.jam_kerja_outlet where (outlet_id,berlaku_mulai)=('01','${bulanBuka}');`);
  if (vaultUji) sql(`delete from vault.secrets where name in (${daftarSql(namaVault)});`);
  if (dataUji) sql(`
    begin;
    delete from hrd.p54_periode_tutup where (bulan='${bulanTutup}' and tanda_sumber='fixture-p88')
      or (bulan='${bulanBuka}' and ditutup_oleh=${sqlLiteral(idHrd)});
    delete from hrd.p54_slip_resmi where karyawan_id in (${daftarSql(pegawai)});
    delete from hrd.p55_riwayat_penyesuaian where karyawan_id in (${daftarSql(pegawai)});
    delete from hrd.p54_transfer_resmi where karyawan_id in (${daftarSql(pegawai)});
    delete from hrd.p54_penyesuaian where karyawan_id in (${daftarSql(pegawai)});
    delete from hrd.p54_tf1_beku where karyawan_id in (${daftarSql(pegawai)});
    delete from hrd.pengajuan_riwayat where pengajuan_id in (select id from hrd.pengajuan where pengaju in (${daftarSql(pegawai)}));
    delete from hrd.pengajuan where pengaju in (${daftarSql(pegawai)});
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
