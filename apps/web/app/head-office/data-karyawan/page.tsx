"use client";

import { useState } from "react";
import { Ellipsis, Eye, Plus } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@ssn/ui/components/dropdown-menu";
import { Input } from "@ssn/ui/components/input";
import { useAkses } from "../../masuk/sesi";
import { TabelCK } from "../../central-kitchen/_bersama/tabel";
import { KartuBarangHP } from "../../central-kitchen/_bersama/kartu-barang-hp";
import { Status } from "../../central-kitchen/_bersama/status";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { daftarJabatan, hrd, labelPengajuan, namaOutlet, namaPeran, statusKaryawan } from "./data";
import { perluPengganti, ringkasanOnboarding } from "../../_hrd/onboarding-data";
import { RingkasanKaryawan } from "./ringkasan-onboarding";
import { DetailKaryawan } from "./detail";
import { Persetujuan } from "./persetujuan";
import { KelolaAkun, type AksiPengelola } from "../pengguna/kelola";
import styles from "./kartu-hp.module.css";

const muatDaftar = async () => {
  const [daftar, outlet] = await Promise.all([hrd("hrd_daftar_karyawan"), hrd("hrd_outlet")]);
  return { ...daftar, outlet };
};
const muatRingkasan = async () => {
  const [onboarding, pengganti] = await Promise.all([ringkasanOnboarding(), perluPengganti()]);
  return { onboarding, pengganti };
};
type Dipilih = { jenis: "karyawan" | "pengajuan"; id: string };
type KolomFilter = "Outlet" | "Jabatan" | "Status" | "Akun" | "Jenis";

function Nama({ nama, ringkas, jenis }: { nama: string; ringkas: string; jenis?: string }) {
  return <span data-hrd-nama className="block whitespace-normal wrap-anywhere">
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
  const ringkasan = useMuatDaftar(muatRingkasan);
  const [pilih, setPilih] = useState<Dipilih>();
  const [kelola, setKelola] = useState<AksiPengelola>();
  const [cari, setCari] = useState("");
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<Partial<Record<KolomFilter, string[]>>>({});
  const kembali = () => { setPilih(undefined); hasil.segarkan(); ringkasan.segarkan(); };
  const daftar = hasil.data;
  const lokasi = (id: string) => namaOutlet(daftar?.outlet.find((l) => l.id === id));
  const kolom = ["ID", "Nama", "Outlet", "Jabatan", "Status", "Peran", "Akun", "Onboarding"];
  const aksi = (jenis: "karyawan" | "pengajuan", id: string, nama: string) =>
    <Button data-hrd-aksi type="button" variant="ghost" size="icon-sm"
      aria-label={(jenis === "pengajuan" ? "Periksa pengajuan " : "Lihat detail ") + nama}
      onClick={() => setPilih({ jenis, id })}><Eye aria-hidden /></Button>;
  const karyawan = (daftar?.karyawan ?? []).map((k) => {
    const status = statusKaryawan(k.tanggal_keluar);
    const onboarding = k.onboarding_jumlah == null ? "—"
      : (k.onboarding_selesai ? "Selesai" : "Berjalan") + " · " + k.onboarding_jumlah + "/7";
    return { id: k.id, nama: k.nama_lengkap, outlet: lokasi(k.outlet_id), jabatan: k.jabatan, status, akun: k.akun, jenis: "Karyawan",
      sel: [<span data-hrd-hanya-tabel key="id">{k.id}</span>,
        <Nama key="nama" nama={k.nama_lengkap} ringkas={[k.id, lokasi(k.outlet_id), k.jabatan].join(" · ")} />,
        <span data-hrd-hanya-tabel key="outlet">{lokasi(k.outlet_id)}</span>, <span data-hrd-hanya-tabel key="jabatan">{k.jabatan}</span>,
        <span data-hrd-status key="status"><Status nilai={status} /></span>,
        <InfoHP key="peran" label="Peran" nilai={namaPeran(k.peran)} />,
        <InfoHP key="akun" label="Akun" nilai={<Status nilai={k.akun} />} />,
        <InfoHP key="onboarding" label="Onboarding" nilai={onboarding} />],
      aksi: aksi("karyawan", k.id, k.nama_lengkap) };
  });
  const pengajuan = (daftar?.pengajuan ?? []).map((p) => ({
    id: p.id, nama: p.nama_lengkap, outlet: lokasi(p.outlet_id), jabatan: p.jabatan ?? "—",
    status: "Menunggu persetujuan", akun: "—", jenis: "Pengajuan",
    sel: [<span data-hrd-hanya-tabel key="id">—</span>,
      <Nama key="nama" nama={p.nama_lengkap} jenis={labelPengajuan[p.jenis]} ringkas={[lokasi(p.outlet_id),p.jabatan].filter(Boolean).join(" · ")} />,
      <span data-hrd-hanya-tabel key="outlet">{lokasi(p.outlet_id)}</span>, <span data-hrd-hanya-tabel key="jabatan">{p.jabatan ?? "—"}</span>,
      <span data-hrd-status key="status"><Status nilai="Menunggu" /></span>,
      <InfoHP key="peran" label="Peran" nilai="—" />,
      <InfoHP key="akun" label="Akun" nilai="—" />, <InfoHP key="onboarding" label="Onboarding" nilai="—" />],
    aksi: aksi("pengajuan", p.id, p.nama_lengkap), berubah: true,
  }));
  const pengelola = (peran === "owner" ? daftar?.pengelola ?? [] : []).map((u) => {
    const status = u.aktif ? "Aktif" : "Nonaktif";
    return { id: "akun-" + u.id, nama: u.alamat, outlet: "—", jabatan: "—", jenis: "Akun pengelola", status, akun: status,
      sel: [
        <span key="id" data-hrd-hanya-tabel>—</span>,
        <Nama key="nama" nama={u.alamat} jenis="Akun pengelola" ringkas="" />,
        <span key="outlet" data-hrd-hanya-tabel>—</span>,
        <span key="jabatan" data-hrd-hanya-tabel>—</span>,
        <span key="status" data-hrd-status><Status nilai={status} /></span>,
        <InfoHP key="peran" label="Peran" nilai={namaPeran(u.peran)} />,
        <InfoHP key="akun" label="Akun" nilai={<Status nilai={status} />} />,
        <InfoHP key="onboarding" label="Onboarding" nilai="—" />,
      ],
      aksi: <DropdownMenu>
        <DropdownMenuTrigger asChild><Button data-hrd-aksi type="button" variant="ghost" size="icon-sm" aria-label={"Kelola " + u.alamat}>
          <Ellipsis aria-hidden />
        </Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setKelola({ aksi: "Ganti peran", row: u })}>Ganti peran</DropdownMenuItem>
          <DropdownMenuItem variant={u.aktif ? "destructive" : "default"} onSelect={() => setKelola({ aksi: u.aktif ? "Cabut" : "Aktifkan", row: u })}>
            {u.aktif ? "Cabut" : "Aktifkan"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    };
  });
  const opsi: Record<KolomFilter, string[]> = {
    Jenis: ["Karyawan", ...(peran === "manager" ? [] : ["Pengajuan"]), ...(peran === "owner" ? ["Akun pengelola"] : [])],
    Outlet: (daftar?.outlet ?? []).map(namaOutlet), Jabatan: daftarJabatan,
    Status: ["Aktif","Nonaktif","Menunggu persetujuan"], Akun: ["Aktif","Undangan siap","Perlu dicek HRD","Nonaktif"],
  };
  const kata = cari.trim().toLowerCase();
  const tersaring = [...pengajuan,...karyawan,...pengelola].filter((k) => [k.nama,k.id].some((v) => v?.toLowerCase().includes(kata)) &&
    ([[ "Outlet", k.outlet ],[ "Jabatan", k.jabatan ],[ "Status", k.status ],[ "Akun", k.akun ],[ "Jenis", k.jenis ]] as const)
      .every(([f,v]) => !filter[f]?.length || filter[f]?.includes(v)));
  return <section className="flex min-h-0 flex-1 flex-col gap-4">
    {pilih?.jenis === "karyawan" ? <DetailKaryawan key={pilih.id} id={pilih.id} lokasi={daftar?.outlet ?? []}
      owner={peran === "owner"} ubahAkses={peran === "owner" || peran === "hrd"} kembali={kembali} /> :
      <>
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold tracking-tight">Data Karyawan</h1>
          {peran === "owner" && <Button className="max-sm:w-full" onClick={() => setKelola({ aksi: "Undang pengelola" })}><Plus />Undang pengelola</Button>}
        </header>
        {hasil.galat && <GalatMuat galat="Data karyawan belum bisa dimuat." coba={hasil.segarkan} />}
        {ringkasan.galat && <GalatMuat galat={ringkasan.galat} coba={ringkasan.segarkan} />}
        {(ringkasan.data || !ringkasan.galat) && <RingkasanKaryawan {...ringkasan.data} jabatan={new Map(daftar?.karyawan.map((k) => [k.id, k.jabatan]))} segarkan={ringkasan.segarkan}
          buka={(id) => setPilih({ jenis: "karyawan", id })} />}
        <KartuBarangHP className={styles.daftar}><TabelCK judul="Data Karyawan" kolom={kolom} rows={tersaring} aksi
          memuat={!daftar && !hasil.galat} menyegarkan={hasil.menyegarkan} page={page} setPage={setPage}
          cari={<Input aria-label="Cari nama atau ID" placeholder="Cari nama atau ID" value={cari}
            onChange={(e) => { setCari(e.target.value); setPage(1); }} />}
          toolbar={(Object.keys(opsi) as KolomFilter[]).map((label) =>
            <ProductFilter key={label} label={label} values={opsi[label]} selected={filter[label] ?? []}
              onChange={(nilai) => { setFilter((f) => ({ ...f, [label]: nilai })); setPage(1); }} />)} /></KartuBarangHP>
        {kelola && peran === "owner" && <KelolaAkun edit={kelola} tutup={() => setKelola(undefined)} selesai={() => { setKelola(undefined); hasil.segarkan(); }} />}
        {pilih?.jenis === "pengajuan" && <Persetujuan id={pilih.id} outlet={daftar?.outlet ?? []} kembali={kembali} />}
      </>}
  </section>;
}
