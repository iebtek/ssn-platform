"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { bulanSlaMaintenance, formatRupiah, lewatSlaMaintenance, rekapMaintenance, selesaiMaintenance, tunjanganMaintenance } from "@ssn/domain";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { KartuRingkasHariIni } from "../../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { KartuRingkasBertab, AksiKartuRingkas, TabelKartuRingkas } from "../../central-kitchen/_bersama/kartu-ringkas-bertab";
import { ikonAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { Status } from "../../central-kitchen/_bersama/status";
import { DaftarLaporan } from "../maintenance/daftar";
import { daftarMaintenance, jamMaintenance, tanggalMaintenance, type Laporan } from "../maintenance/data";
import { StatusLaporan } from "../maintenance/tampilan";
import { RincianTugas } from "./rincian";

const bisaDikerjakan = (r: Laporan) => ["Belum dikerjakan", "Ditangani", "Belum sesuai", "Belum selesai"].includes(r.status);
const namaBulan = new Intl.DateTimeFormat("id-ID", { month: "short", year: "numeric", timeZone: "Asia/Jakarta" });

export default function TugasMaintenance() {
  return <Suspense fallback={<p role="status">Memuat Tugas maintenance…</p>}><LayarTugas /></Suspense>;
}

function LayarTugas() {
  const dariLonceng = useSearchParams().get("laporan") ?? "";
  const [tautanTerakhir, setTautanTerakhir] = useState(dariLonceng);
  const daftar = useMuatDaftar(daftarMaintenance);
  const laporan = daftar.data?.laporan ?? [];
  const [detail, setDetail] = useState(dariLonceng);
  if (tautanTerakhir !== dariLonceng) {
    setTautanTerakhir(dariLonceng);
    if (dariLonceng) setDetail(dariLonceng);
  }
  function tutupDetail() {
    setDetail("");
    if (dariLonceng) window.history.replaceState(null, "", location.pathname);
  }
  const [pesan, setPesan] = useState("");
  const memuat = !daftar.data && daftar.menyegarkan;
  const tugas = laporan.filter(bisaDikerjakan).sort((a, b) => (a.jatuh_tempo ?? "").localeCompare(b.jatuh_tempo ?? ""));
  const sekarang = Date.parse(daftar.data?.sekarang ?? "");
  const lewat = tugas.filter((r) => lewatSlaMaintenance(r, sekarang)).length;
  const kembali = tugas.filter((r) => r.status === "Belum sesuai" && !lewatSlaMaintenance(r, sekarang)).length;
  const bulan = daftar.data ? bulanSlaMaintenance(daftar.data.sekarang) : "";
  const laporanBulan = laporan.filter((r) => r.jatuh_tempo && bulanSlaMaintenance(r.jatuh_tempo) === bulan);
  const selesai = laporanBulan.filter(selesaiMaintenance);
  const terlambat = selesai.filter((r) => lewatSlaMaintenance(r, sekarang)).length;
  const belumDihitung = laporanBulan.filter((r) => r.status === "Perlu verifikasi" && !lewatSlaMaintenance(r, sekarang))
    .reduce((total, r) => total + (r.nominal ?? 0), 0);
  const aturan = daftar.data?.aturan;
  const rekap = daftar.data?.bulan.find((b) => b.bulan === bulan + "-01")?.ringkasan
    ?? (aturan ? rekapMaintenance(laporan, bulan, bulan, aturan.maks_pokok, aturan.pembulatan) : undefined);

  function buka(id: string) { setPesan(""); setDetail(id); }

  if (detail) return <RincianTugas key={detail} id={detail} kembali={tutupDetail} simpan={(teks) => {
    setPesan(teks); tutupDetail(); daftar.segarkan();
  }} />;
  const kartuTugas = <KartuRingkasHariIni kunci="tugas-maintenance" judul="Perlu dikerjakan"
    ikon={<ikonAksi.ubah />} keterangan="urut jatuh tempo" nilai={tugas.length} satuan="laporan"
    memuat={memuat} diam={!memuat && !tugas.length} kepalaSeragamHP
    segmen={[
      { label: "lewat SLA", jumlah: lewat, warna: "destructive" },
      { label: "belum sesuai", jumlah: kembali, warna: "warning" },
      { label: "berjalan", jumlah: tugas.length - lewat - kembali, warna: "blue" },
    ]}>
    <TabelKartuRingkas judul="Tugas perlu dikerjakan" kolomStatusHP="Status"
      kolom={["Nomor", "Outlet", "Aset", "Status", "Tunjangan", "Jatuh tempo"]} kolomAngka={["Tunjangan"]}
      rows={tugas.map((r) => ({ id: r.id, nama: r.nomor, sel: [
        r.outlet ?? r.outlet_id, r.aset, <StatusLaporan key="status" status={r.status} />, formatRupiah(r.nominal ?? 0), tanggalMaintenance(r.jatuh_tempo),
      ], aksi: <AksiKartuRingkas ikon="ubah" label={"Kerjakan " + r.nomor} jalankan={() => buka(r.id)}>Kerjakan</AksiKartuRingkas> }))} />
  </KartuRingkasHariIni>;
  const kartuTunjangan = <KartuRingkasHariIni kunci="tunjangan-maintenance" judul={bulan ? "Tunjangan " + namaBulan.format(sekarang) : "Tunjangan bulan ini"}
    ikon={<ikonAksi.bayar />} keterangan={rekap?.menunggu ? "Menunggu verifikasi (" + rekap.menunggu + ")" : rekap?.status ?? "berdasarkan bulan jatuh tempo"}
    nilai={rekap?.tunjangan ?? 0} satuan="" formatNilai={formatRupiah} memuat={memuat} kepalaSeragamHP diam={!memuat && !selesai.length}
    segmen={[
      { label: "tepat waktu", jumlah: selesai.length - terlambat, warna: "blue" },
      { label: "lewat SLA", jumlah: terlambat, warna: "destructive" },
    ]} tambahanLegenda={rekap && <>
      <Status nilai={rekap.status} varian={rekap.status === "Final" ? "Final" : "Menunggu"} />
      {rekap.menunggu > 0 && <span>{formatRupiah(belumDihitung)} belum masuk hitungan</span>}
      <span>Pokok {formatRupiah(rekap.pokok)}</span>
      <span>Skor {rekap.skor === null ? "—" : new Intl.NumberFormat("id-ID", { style: "percent" }).format(rekap.skor)}</span>
    </>}>
    <TabelKartuRingkas judul="Rincian tunjangan Maintenance" kolomStatusHP="Terhadap SLA"
      kolom={["Nomor", "Aset", "Selesai", "Terhadap SLA", "Tunjangan"]} kolomAngka={["Tunjangan"]}
      rows={selesai.map((r) => {
        const lewatSla = lewatSlaMaintenance(r, sekarang);
        return { id: r.id, nama: r.nomor, sel: [
          r.aset, jamMaintenance(r.selesai), r.selesai
            ? <Status key="sla" nilai={lewatSla ? "Lewat SLA" : "Tepat waktu"} varian={lewatSla ? "Lewat 5 hari" : "Selesai"} /> : "—",
          formatRupiah(tunjanganMaintenance(r)),
        ], aksi: <AksiKartuRingkas ikon="lihat" label={"Lihat " + r.nomor} jalankan={() => buka(r.id)}>Lihat</AksiKartuRingkas> };
      })} />
  </KartuRingkasHariIni>;

  return <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 [&>section]:shrink-0 has-[>section_[aria-expanded=true]]:min-h-max">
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
