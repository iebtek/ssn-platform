import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { siapkanRekapGaji, tampilkanRekap } from "../../packages/domain/src/hrd/rekap-gaji.ts";

const idContoh = "P179-01";
const [sebelum, sesudah] = JSON.parse(readFileSync(0, "utf8"));

function potret({ bulan, sumber, overlay, berkah, alpa, jadwal }) {
  const snapshot = siapkanRekapGaji(bulan, sumber, overlay);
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
  return { orang, perOrang };
}

const awal = potret(sebelum);
const akhir = sesudah ? potret(sesudah) : awal;
const id = new Set([...awal.perOrang.keys(), ...akhir.perOrang.keys()]);
id.delete(idContoh);
let karyawan_lama_terdampak = 0;
let karyawan_pindah_tidak_tampil = 0;
for (const k of id) {
  const a = awal.perOrang.get(k);
  const b = akhir.perOrang.get(k);
  if (isDeepStrictEqual(a, b)) continue;
  karyawan_lama_terdampak += 1;
  if (a?.rekap && !b?.rekap && b?.tidakTampil) karyawan_pindah_tidak_tampil += 1;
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
