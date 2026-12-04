"use client";

import { useState } from "react";
import { Eye } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import { useAkses } from "../../masuk/sesi";
import { TabelCK } from "../../central-kitchen/_bersama/tabel";
import { KartuBarangHP } from "../../central-kitchen/_bersama/kartu-barang-hp";
import { Status } from "../../central-kitchen/_bersama/status";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { daftarJabatan, hrd, labelPengajuan, namaOutlet } from "./data";
import { DetailKaryawan } from "./detail";
import { Persetujuan } from "./persetujuan";
import { ImporKaryawan } from "./impor";
import styles from "./kartu-hp.module.css";

const muatDaftar = async () => {
  const [daftar, outlet] = await Promise.all([hrd("hrd_daftar_karyawan"), hrd("hrd_outlet")]);
  return { ...daftar, outlet };
};
type Dipilih = { jenis: "karyawan" | "pengajuan"; id: string } | { jenis: "impor" };
type KolomFilter = "Outlet" | "Jabatan" | "Status" | "Akun";
const zona = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", dateStyle: "short" });

function Nama({ nama, ringkas, jenis }: { nama: string; ringkas: string; jenis?: string }) {
  return <span data-hrd-nama className="block whitespace-normal">
    <span className="font-medium">{nama}</span>
    {jenis && <span className="block text-xs text-muted-foreground">{jenis}</span>}
    <span className="hidden text-xs text-muted-foreground max-sm:block">{ringkas}</span>
  </span>;
}
function InfoHP({ label, nilai }: { label: string; nilai: React.ReactNode }) {
  return <span data-hrd-info className="max-sm:flex max-sm:items-center max-sm:justify-between max-sm:gap-2">
    <span className="hidden text-xs text-muted-foreground max-sm:block">{label}</span>{nilai}
  </span>;
}

export default function DataKaryawan() {
  const akses = useAkses();
  const peran = akses.status === "aktif" ? akses.peran : undefined;
  const hasil = useMuatDaftar(muatDaftar);
  const [pilih, setPilih] = useState<Dipilih>();
  const [cari, setCari] = useState("");
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<Partial<Record<KolomFilter, string[]>>>({});
  const kembali = () => { setPilih(undefined); hasil.segarkan(); };
  const daftar = hasil.data;
  const lokasi = (id: string) => namaOutlet(daftar?.outlet.find((l) => l.id === id));
  if (pilih?.jenis === "impor") return <ImporKaryawan kembali={kembali} outlet={daftar?.outlet ?? []} />;
  const hari = zona.format(new Date());
  const kolom = ["ID", "Nama", "Outlet", "Jabatan", "Status", "Akun", "Onboarding"];
  const aksi = (jenis: "karyawan" | "pengajuan", id: string, nama: string) =>
    <Button data-hrd-aksi type="button" variant="ghost" size="icon-sm"
      aria-label={(jenis === "pengajuan" ? "Periksa pengajuan " : "Lihat detail ") + nama}
      onClick={() => setPilih({ jenis, id })}><Eye aria-hidden /></Button>;
  const karyawan = (daftar?.karyawan ?? []).map((k) => {
    const status = k.tanggal_keluar && k.tanggal_keluar < hari ? "Nonaktif" : "Aktif";
    return { id: k.id, nama: k.nama_lengkap, outlet: lokasi(k.outlet_id), jabatan: k.jabatan, status, akun: k.akun,
      sel: [<span data-hrd-hanya-tabel key="id">{k.id}</span>,
        <Nama key="nama" nama={k.nama_lengkap} ringkas={[k.id, lokasi(k.outlet_id), k.jabatan].join(" · ")} />,
        <span data-hrd-hanya-tabel key="outlet">{lokasi(k.outlet_id)}</span>, <span data-hrd-hanya-tabel key="jabatan">{k.jabatan}</span>,
        <span data-hrd-status key="status"><Status nilai={status} /></span>,
        <InfoHP key="akun" label="Akun" nilai={<Status nilai={k.akun} />} />,
        <InfoHP key="onboarding" label="Onboarding" nilai={k.status_onboarding ?? "—"} />],
      aksi: aksi("karyawan", k.id, k.nama_lengkap) };
  });
  const pengajuan = (daftar?.pengajuan ?? []).map((p) => ({
    id: p.id, nama: p.nama_lengkap, outlet: lokasi(p.outlet_id), jabatan: p.jabatan ?? "—",
    status: "Menunggu persetujuan", akun: "—",
    sel: [<span data-hrd-hanya-tabel key="id">—</span>,
      <Nama key="nama" nama={p.nama_lengkap} jenis={labelPengajuan[p.jenis]} ringkas={[lokasi(p.outlet_id),p.jabatan].filter(Boolean).join(" · ")} />,
      <span data-hrd-hanya-tabel key="outlet">{lokasi(p.outlet_id)}</span>, <span data-hrd-hanya-tabel key="jabatan">{p.jabatan ?? "—"}</span>,
      <span data-hrd-status key="status"><Status nilai="Menunggu" /></span>,
      <InfoHP key="akun" label="Akun" nilai="—" />, <InfoHP key="onboarding" label="Onboarding" nilai="—" />],
    aksi: aksi("pengajuan", p.id, p.nama_lengkap), berubah: true,
  }));
  const opsi: Record<KolomFilter, string[]> = {
    Outlet: (daftar?.outlet ?? []).map(namaOutlet), Jabatan: daftarJabatan,
    Status: ["Aktif","Nonaktif","Menunggu persetujuan"], Akun: ["Aktif","Undangan siap","Perlu dicek HRD","Nonaktif"],
  };
  const kata = cari.trim().toLowerCase();
  const tersaring = [...pengajuan,...karyawan].filter((k) => [k.nama,k.id].some((v) => v?.toLowerCase().includes(kata)) &&
    ([[ "Outlet", k.outlet ],[ "Jabatan", k.jabatan ],[ "Status", k.status ],[ "Akun", k.akun ]] as const)
      .every(([f,v]) => !filter[f]?.length || filter[f]?.includes(v)));
  return <section className="flex min-h-0 flex-1 flex-col gap-4">
    {pilih?.jenis === "karyawan" ? <DetailKaryawan key={pilih.id} id={pilih.id} lokasi={daftar?.outlet ?? []}
      ubahAkses={peran === "owner" || peran === "hrd"} kembali={kembali} /> :
      <>
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold tracking-tight">Data Karyawan</h1>
          {peran === "owner" && daftar && !daftar.sudah_impor && <TombolAksi aksi="import"
            onClick={() => setPilih({ jenis: "impor" })}>Impor data karyawan</TombolAksi>}
        </header>
        {hasil.galat && <GalatMuat galat="Data karyawan belum bisa dimuat." coba={hasil.segarkan} />}
        <KartuBarangHP className={styles.daftar}><TabelCK judul="Data Karyawan" kolom={kolom} rows={tersaring} aksi
          memuat={!daftar && !hasil.galat} menyegarkan={hasil.menyegarkan} page={page} setPage={setPage}
          cari={<Input aria-label="Cari nama atau ID" placeholder="Cari nama atau ID" value={cari}
            onChange={(e) => { setCari(e.target.value); setPage(1); }} />}
          toolbar={(Object.keys(opsi) as KolomFilter[]).map((label) =>
            <ProductFilter key={label} label={label} values={opsi[label]} selected={filter[label] ?? []}
              onChange={(nilai) => { setFilter((f) => ({ ...f, [label]: nilai })); setPage(1); }} />)} /></KartuBarangHP>
        {pilih?.jenis === "pengajuan" && <Persetujuan id={pilih.id} kembali={kembali} />}
      </>}
  </section>;
}
