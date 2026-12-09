"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { formatRupiah } from "@ssn/domain";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { KartuRingkasHariIni } from "../../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { KartuRingkasBertab, AksiKartuRingkas, TabelKartuRingkas } from "../../central-kitchen/_bersama/kartu-ringkas-bertab";
import { ikonAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { Status } from "../../central-kitchen/_bersama/status";
import { DaftarLaporan } from "../maintenance/daftar";
import { daftarMaintenance, jamMaintenance, type Laporan } from "../maintenance/data";
import { StatusLaporan } from "../maintenance/tampilan";
import { RincianTugas } from "./rincian";
import { bulanSlaMaintenance, rekapMaintenance, selesaiMaintenance, tunjanganMaintenance } from "../../../../../packages/domain/src/hrd/maintenance";

const bisaDikerjakan = (r: Laporan) => ["Belum dikerjakan", "Ditangani", "Belum sesuai", "Belum selesai"].includes(r.status);

export default function TugasMaintenance() {
  return <Suspense fallback={<p role="status">Memuat Tugas maintenance…</p>}><LayarTugas /></Suspense>;
}

function LayarTugas() {
  const dariLonceng = useSearchParams().get("laporan") ?? "";
  const daftar = useMuatDaftar(daftarMaintenance);
  const laporan = daftar.data?.laporan ?? [];
  const [detail, setDetail] = useState(dariLonceng);
  const [pesan, setPesan] = useState("");
  const memuat = !daftar.data && daftar.menyegarkan;
  const tugas = laporan.filter(bisaDikerjakan);
  const bulan = daftar.data ? bulanSlaMaintenance(daftar.data.sekarang) : "";
  const selesai = laporan.filter((r) => r.jatuh_tempo && bulanSlaMaintenance(r.jatuh_tempo) === bulan && selesaiMaintenance(r));
  const aturan = daftar.data?.aturan;
  const rekap = daftar.data?.bulan.find((b) => b.bulan === bulan + "-01")?.ringkasan
    ?? (aturan ? rekapMaintenance(laporan, bulan, bulan, aturan.maks_pokok, aturan.pembulatan) : undefined);

  function buka(id: string) { setPesan(""); setDetail(id); }

  if (detail) return <RincianTugas key={detail} id={detail} kembali={() => setDetail("")} simpan={(teks) => {
    setPesan(teks); setDetail(""); daftar.segarkan();
  }} />;
  const kartuTugas = <KartuRingkasHariIni kunci="tugas-maintenance" judul="Perlu dikerjakan"
    ikon={<ikonAksi.ubah />} keterangan="laporan untuk pelaksana" nilai={tugas.length} satuan="laporan"
    memuat={memuat} diam={!memuat && !tugas.length} kepalaSeragamHP
    segmen={[{ label: "perlu dikerjakan", jumlah: tugas.length, warna: "warning" }]}>
    <TabelKartuRingkas judul="Tugas perlu dikerjakan" kolomStatusHP="Status"
      kolom={["Nomor", "Outlet", "Aset", "Status", "Tunjangan", "Jatuh tempo"]} kolomAngka={["Tunjangan"]}
      rows={tugas.map((r) => ({ id: r.id, nama: r.nomor, sel: [
        r.outlet ?? r.outlet_id, r.aset, <StatusLaporan key="status" status={r.status} />, formatRupiah(r.nominal ?? 0), jamMaintenance(r.jatuh_tempo),
      ], aksi: <AksiKartuRingkas ikon="ubah" label={"Kerjakan " + r.nomor} jalankan={() => buka(r.id)}>Kerjakan</AksiKartuRingkas> }))} />
  </KartuRingkasHariIni>;
  const kartuTunjangan = <KartuRingkasHariIni kunci="tunjangan-maintenance" judul="Tunjangan bulan ini"
    ikon={<ikonAksi.bayar />} keterangan={rekap?.status ?? "berdasarkan bulan jatuh tempo"}
    nilai={rekap?.tunjangan ?? 0} formatNilai={formatRupiah} memuat={memuat} kepalaSeragamHP diam={!memuat && !selesai.length}
    segmen={[
      { label: "selesai", jumlah: rekap?.selesai ?? 0, warna: "success" },
      { label: "menunggu verifikasi", jumlah: rekap?.menunggu ?? 0, warna: "warning" },
    ]} tambahanLegenda={rekap && <>
      <Status nilai={rekap.status} varian={rekap.status === "Final" ? "Final" : "Menunggu"} />
      <span>Pokok {formatRupiah(rekap.pokok)}</span>
      <span>Skor {rekap.skor === null ? "—" : new Intl.NumberFormat("id-ID", { style: "percent" }).format(rekap.skor)}</span>
    </>}>
    <TabelKartuRingkas judul="Rincian tunjangan Maintenance" kolomStatusHP="Status"
      kolom={["Nomor", "Aset", "Status", "Selesai", "Tunjangan"]} kolomAngka={["Tunjangan"]}
      rows={selesai.map((r) => ({ id: r.id, nama: r.nomor, sel: [
        r.aset, <StatusLaporan key="status" status={r.status} />, jamMaintenance(r.selesai), formatRupiah(tunjanganMaintenance(r)),
      ], aksi: <AksiKartuRingkas ikon="lihat" label={"Lihat " + r.nomor} jalankan={() => buka(r.id)}>Lihat</AksiKartuRingkas> }))} />
  </KartuRingkasHariIni>;

  return <div className="flex min-w-0 flex-1 flex-col gap-4">
    <h1 className="text-2xl font-bold tracking-tight">Tugas maintenance</h1>
    {pesan && <PesanInduk>{pesan}</PesanInduk>}
    {daftar.galat && <GalatMuat galat={daftar.galat} coba={daftar.muat} />}
    <KartuRingkasBertab judul="Ringkasan Tugas maintenance" kunci="ssn:tugas-maintenance:tab"
      acuan={{ judul: "Tunjangan bulan ini", keterangan: "berdasarkan bulan jatuh tempo" }}
      tabs={[
        { id: "tugas", label: "Perlu dikerjakan", singkat: "Perlu dikerjakan", jumlah: memuat ? undefined : tugas.length, isi: kartuTugas },
        { id: "tunjangan", label: "Tunjangan bulan ini", singkat: "Tunjangan", jumlah: memuat ? undefined : selesai.length, isi: kartuTunjangan },
      ]} />
    <DaftarLaporan judul="Tugas maintenance" laporan={laporan} memuat={memuat} sekarang={daftar.data?.sekarang}
      aksi={(r) => <AksiBaris nama={r.nomor} jumlahMaks={1} tindakan={[{
        nama: bisaDikerjakan(r) ? "Kerjakan" : "Lihat", ikon: bisaDikerjakan(r) ? ikonAksi.ubah : ikonAksi.lihat, jalankan: () => buka(r.id),
      }]} />} />
  </div>;
}
