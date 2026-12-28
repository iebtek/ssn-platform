import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { siapkanRekapGaji, tampilkanRekap } from "../../packages/domain/src/hrd/rekap-gaji.ts";

const idContoh = "P179-01";
const [sebelum, sesudah] = JSON.parse(readFileSync(0, "utf8"));

function punyaPembayaran(overlay) {
  return new Set([
    ...Object.keys(overlay.tf1Beku ?? {}),
    ...(overlay.bayar ?? []).map((baris) => baris.karyawan_id),
  ]);
}

function punyaAbsen(orang) {
  return (orang?.hari ?? []).some((h) => h.masuk != null || h.pulang != null || h.durasi != null);
}

function potret({ sumber, overlay, berkah, alpa, jadwal }) {
  const snapshot = siapkanRekapGaji("2026-12-01", sumber, overlay);
  const { orang } = tampilkanRekap(snapshot, overlay, null, null);
  const perOrang = new Map();
  function catat(id, jenis, nilai) {
    if (!perOrang.has(id)) perOrang.set(id, {});
    const data = perOrang.get(id);
    (data[jenis] ??= []).push(nilai);
  }
  for (const baris of orang) catat(baris.id, "rekap", baris);
  for (const id of snapshot.tidakTampil) catat(id, "tidakTampil", true);
  for (const baris of berkah) catat(baris.karyawan_id, "berkah", baris);
  for (const baris of alpa) catat(baris.karyawan_id, "alpa", baris);
  for (const baris of jadwal ?? []) catat(baris.karyawan_id, "jadwal", baris);
  return {
    orang,
    perOrang,
    sumberOrang: new Map((sumber.orang ?? []).map((baris) => [baris.id, baris])),
    pembayaran: punyaPembayaran(overlay),
    adaHadir: orang.some((baris) => (baris.ringkasanHadir ?? 0) > 0),
  };
}

function hanyaPindahTidakTampil(id, awal, akhir) {
  const a = awal.perOrang.get(id);
  const b = akhir.perOrang.get(id);
  const sumberAwal = awal.sumberOrang.get(id);
  const sumberAkhir = akhir.sumberOrang.get(id);
  return Boolean(
    !awal.adaHadir
    && a?.rekap?.length === 1 && !a.tidakTampil && !a.rekap[0].riwayatTransfer
    && (a.rekap[0].ringkasanHadir ?? 0) === 0
    && b && !b.rekap && isDeepStrictEqual(b.tidakTampil, [true])
    && isDeepStrictEqual(a.berkah, b.berkah)
    && isDeepStrictEqual(a.alpa, b.alpa)
    && isDeepStrictEqual(a.jadwal, b.jadwal)
    && sumberAwal?.wajib_absen === true && sumberAwal.tampil_di_web === true && sumberAwal.outlet_id !== "HO"
    && !punyaAbsen(sumberAwal) && !punyaAbsen(sumberAkhir)
    && !awal.pembayaran.has(id) && !akhir.pembayaran.has(id),
  );
}

const awal = potret(sebelum);
const akhir = sesudah ? potret(sesudah) : awal;
const id = new Set([...awal.perOrang.keys(), ...akhir.perOrang.keys()]);
id.delete(idContoh);
let karyawan_lama_terdampak = 0;
let karyawan_pindah_tidak_tampil = 0;
for (const k of id) {
  if (isDeepStrictEqual(awal.perOrang.get(k), akhir.perOrang.get(k))) continue;
  if (hanyaPindahTidakTampil(k, awal, akhir)) karyawan_pindah_tidak_tampil += 1;
  else karyawan_lama_terdampak += 1;
}
const contoh = akhir.orang.find((k) => k.id === idContoh);
const komponen = contoh?.hasil?.komponen;
console.log(JSON.stringify({
  rekap_sebelum: awal.orang.length,
  rekap_sesudah: akhir.orang.length,
  karyawan_lama_terdampak,
  karyawan_pindah_tidak_tampil,
  cakupan_tarif: sebelum.sumber.tarif.umum ? 0 : awal.orang.filter(({ id, riwayatTransfer }) =>
    id !== idContoh && !riwayatTransfer).length,
  alpa_contoh: akhir.perOrang.get(idContoh)?.alpa?.length ?? 0,
  gaji_contoh: komponen?.hadir === 6 && komponen.kejadianTelat === 6 && komponen.dendaTelat > 0
    && contoh.nominal?.tf1 > 0 && contoh.nominal?.tf2 > 0,
}));
