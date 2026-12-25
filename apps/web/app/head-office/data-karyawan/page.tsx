"use client";

import { formatNamaOrang } from "@ssn/domain";
import { Suspense, useCallback, useEffect, useState, type ComponentProps } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import { labelPeran } from "@ssn/domain/peran";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import { useAkses } from "../../masuk/sesi";
import { AksiBaris, type TindakanBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { ikonAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { TabelCK } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { Status } from "../../central-kitchen/_bersama/status";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { daftarJabatan, hrd, labelPengajuan, namaOutlet, namaPeran, statusKaryawan, waktuAkun } from "./data";
import { perluPengganti, ringkasanOnboarding } from "../../_hrd/onboarding-data";
import { RingkasanKaryawan } from "./ringkasan-onboarding";
import { DetailKaryawan } from "./detail";
import { Persetujuan } from "./persetujuan";
import { KelolaAkun, type AksiPengelola } from "../pengguna/kelola";

const muatDaftar = async () => {
  const [daftar, outlet] = await Promise.all([hrd("hrd_daftar_karyawan"), hrd("hrd_outlet")]);
  return { ...daftar, outlet };
};
const muatRingkasan = async () => {
  const [onboarding, pengganti] = await Promise.all([ringkasanOnboarding(), perluPengganti()]);
  return { onboarding, pengganti };
};
type Dipilih = { jenis: "karyawan" | "pengajuan"; id: string };
type KolomFilter = "Outlet" | "Jabatan" | "Status" | "Akun" | "Jenis" | "Peran";

function Nama({ nama, jenis }: { nama: string; jenis?: string }) {
  return <div>
    <TeksSel bukaSaatDiketuk className="font-medium max-sm:max-w-20">{nama}</TeksSel>
    {jenis && <span className="block text-xs text-muted-foreground">{jenis}</span>}
  </div>;
}

function RingkasanDariTautan(props: ComponentProps<typeof RingkasanKaryawan>) {
  const pilihan = useSearchParams().get("tab");
  const dariBeranda = pilihan === "onboarding" || pilihan === "pengganti" ? pilihan : null;
  const [terapkan, setTerapkan] = useState<string | null>(null);
  useEffect(() => {
    if (!dariBeranda) return;
    try { localStorage.setItem("ssn:hrd:tab-ringkasan-karyawan", dariBeranda); } catch {}
    const timer = window.setTimeout(() => setTerapkan(dariBeranda), 0);
    return () => window.clearTimeout(timer);
  }, [dariBeranda]);
  return !dariBeranda || terapkan === dariBeranda ? <RingkasanKaryawan key={dariBeranda} {...props} /> : null;
}

function LayarDataKaryawan() {
  const akses = useAkses();
  const router = useRouter();
  const idTautan = useSearchParams().get("id");
  const peran = akses.status === "aktif" ? akses.peran : undefined;
  const bolehLihatAkun = peran === "owner" || peran === "hrd";
  const ambilWaktuAkun = useCallback(() => bolehLihatAkun ? hrd("hrd_terakhir_masuk") : Promise.resolve([]), [bolehLihatAkun]);
  const akun = useMuatDaftar(ambilWaktuAkun);
  const hasil = useMuatDaftar(muatDaftar);
  const ringkasan = useMuatDaftar(muatRingkasan);
  const [pilihLokal, setPilih] = useState<Dipilih>();
  const pilih = pilihLokal ?? (idTautan ? { jenis: "karyawan", id: idTautan } as const : undefined);
  const [kelola, setKelola] = useState<AksiPengelola>();
  const [cari, setCari] = useState("");
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<Partial<Record<KolomFilter, string[]>>>({});
  const kembali = () => {
    setPilih(undefined);
    if (idTautan) router.replace("/head-office/data-karyawan/");
    hasil.segarkan(); ringkasan.segarkan(); akun.segarkan();
  };
  const daftar = hasil.data;
  const lokasi = (id: string) => namaOutlet(daftar?.outlet.find((l) => l.id === id));
  const akunKaryawan = new Map(akun.data?.flatMap((u) => u.karyawan_id ? [[u.karyawan_id, u] as const] : []));
  const akunUndangan = new Map(akun.data?.map((u) => [u.undangan_id, u]));
  const kolom = ["Nama", "ID", "Outlet", "Jabatan", "Peran", "Akun", "Onboarding",
    ...(bolehLihatAkun ? ["Terakhir masuk"] : []), "Status"];
  const undanganPengelola = peran === "owner" ? daftar?.pengelola ?? [] : [];
  const pakaiMenu = undanganPengelola.length > 0 || (daftar?.karyawan ?? []).some((k) => akunKaryawan.has(k.id));
  const jumlahMaks = pakaiMenu ? 3 : 1;
  // Bentuk tombol baru bisa ditentukan setelah daftar akun selesai dimuat.
  const menyiapkanAksi = bolehLihatAkun && akun.menyegarkan && !akun.data;
  const aksiBaris = (nama: string, tindakan: TindakanBaris[]) => menyiapkanAksi ? null :
    <div className="[&>button]:size-8"><AksiBaris nama={nama} jumlahMaks={jumlahMaks} tindakan={tindakan} /></div>;
  const aksi = (jenis: Dipilih["jenis"], id: string, nama: string, bukaAkses?: () => void) =>
    aksiBaris(nama, [
      { nama: jenis === "pengajuan" ? "Periksa pengajuan" : "Lihat detail", ikon: ikonAksi.lihat,
        jalankan: () => setPilih({ jenis, id }) },
      ...(bukaAkses ? [{ nama: "Akses akun", ikon: ikonAksi.ubah, jalankan: bukaAkses }] : []),
    ]);
  const karyawan = (daftar?.karyawan ?? []).map((k) => {
    const status = statusKaryawan(k.tanggal_keluar, k.outlet_ditutup);
    const resignEfektif = statusKaryawan(k.tanggal_keluar) === "Nonaktif";
    const infoAkun = akunKaryawan.get(k.id);
    const peranAkun = infoAkun?.peran ?? k.peran;
    const bukaAkses = infoAkun ? () => setKelola({
      aksi: "Akses akun", id: k.id, peran: infoAkun.peran, akun: infoAkun,
      bisaUbah: peran === "owner" && !resignEfektif && k.akun !== "Undangan siap",
    }) : undefined;
    const onboarding = k.onboarding_jumlah == null ? "—"
      : (k.onboarding_selesai ? "Selesai" : "Berjalan") + " · " + k.onboarding_jumlah + "/" + (k.onboarding_total ?? 7);
    return { id: k.id, nama: k.nama_lengkap, outlet: lokasi(k.outlet_id), jabatan: k.jabatan, status, akun: k.akun, jenis: "Karyawan", peran: namaPeran(peranAkun),
      sel: [<Nama key="nama" nama={formatNamaOrang(k.nama_lengkap)} />,
        k.id, <TeksSel key="outlet" bukaSaatDiketuk>{lokasi(k.outlet_id)}</TeksSel>, k.jabatan, namaPeran(peranAkun), <Status key="akun" nilai={k.akun} />, onboarding,
        ...(bolehLihatAkun ? [waktuAkun(akunKaryawan.get(k.id)?.terakhir_masuk)] : []), <Status key="status" nilai={status} />],
      aksi: aksi("karyawan", k.id, formatNamaOrang(k.nama_lengkap), bukaAkses) };
  });
  const pengajuan = (daftar?.pengajuan ?? []).map((p) => ({
    id: p.id, nama: p.nama_lengkap, outlet: lokasi(p.outlet_id), jabatan: p.jabatan ?? "—",
    status: "Menunggu persetujuan", akun: "—", jenis: "Pengajuan", peran: "—",
    sel: [<Nama key="nama" nama={formatNamaOrang(p.nama_lengkap)} jenis={labelPengajuan[p.jenis]} />,
      "—", <TeksSel key="outlet" bukaSaatDiketuk>{lokasi(p.outlet_id)}</TeksSel>, p.jabatan ?? "—", "—", "—", "—",
      ...(bolehLihatAkun ? ["—"] : []), <Status key="status" nilai="Menunggu" />],
    aksi: aksi("pengajuan", p.id, formatNamaOrang(p.nama_lengkap)), berubah: true,
  }));
  const pengelola = undanganPengelola.map((u) => {
    const status = u.aktif ? "Aktif" : "Nonaktif";
    const infoAkun = akunUndangan.get(u.id);
    return { id: "akun-" + u.id, nama: u.alamat, outlet: "—", jabatan: "—", jenis: "Akun pengelola", status, akun: status, peran: namaPeran(u.peran),
      sel: [<Nama key="nama" nama={u.alamat} jenis="Akun pengelola" />,
        "—", "—", "—", namaPeran(u.peran), <Status key="akun" nilai={status} />, "—",
        ...(bolehLihatAkun ? [waktuAkun(akunUndangan.get(u.id)?.terakhir_masuk)] : []), <Status key="status" nilai={status} />],
      aksi: aksiBaris(u.alamat, [
        { nama: "Akses akun", ikon: ikonAksi.ubah, jalankan: () => setKelola({ aksi: "Akses akun", row: u, akun: infoAkun,
          nama: daftar?.karyawan.find((k) => k.id === infoAkun?.karyawan_id)?.nama_lengkap }) },
      ]),
    };
  });
  const opsi: Record<KolomFilter, string[]> = {
    Jenis: ["Karyawan", ...(peran === "manager" ? [] : ["Pengajuan"]), ...(peran === "owner" ? ["Akun pengelola"] : [])],
    Outlet: (daftar?.outlet ?? []).map(namaOutlet), Jabatan: daftarJabatan,
    Status: ["Aktif","Nonaktif","Menunggu persetujuan"], Akun: ["Aktif","Undangan siap","Perlu dicek HRD","Nonaktif"],
    Peran: [namaPeran("crew"), ...Object.values(labelPeran)],
  };
  const kata = cari.trim().toLowerCase();
  const tersaring = [...pengajuan,...karyawan,...pengelola].filter((k) => [k.nama,k.id].some((v) => v?.toLowerCase().includes(kata)) &&
    ([[ "Outlet", k.outlet ],[ "Jabatan", k.jabatan ],[ "Status", k.status ],[ "Akun", k.akun ],[ "Jenis", k.jenis ],[ "Peran", k.peran ]] as const)
      .every(([f,v]) => !filter[f]?.length || filter[f]?.includes(v)));
  const tampilkanKelola = kelola && (peran === "owner" || (peran === "hrd" && "id" in kelola && kelola.peran === "crew"));
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    {pilih?.jenis === "karyawan" ? <DetailKaryawan key={pilih.id} id={pilih.id} lokasi={daftar?.outlet ?? []}
      owner={peran === "owner"} infoAkun={akunKaryawan.get(pilih.id)} segarkanAkun={akun.segarkan} ubahAkses={peran === "owner" || peran === "hrd"} kembali={kembali} /> :
      <>
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold tracking-tight">Data Karyawan</h1>
          {peran === "owner" && <Button className="max-sm:w-full" onClick={() => setKelola({ aksi: "Undang pengelola" })}><Plus />Undang pengelola</Button>}
        </header>
        {hasil.galat && <GalatMuat galat="Data karyawan belum bisa dimuat." coba={hasil.segarkan} />}
        {akun.galat && <GalatMuat galat="Waktu masuk terakhir belum bisa dimuat." coba={akun.segarkan} />}
        {ringkasan.galat && <GalatMuat galat={ringkasan.galat} coba={ringkasan.segarkan} />}
        {(ringkasan.data || !ringkasan.galat) && <Suspense>
          <RingkasanDariTautan {...ringkasan.data} jabatan={new Map(daftar?.karyawan.map((k) => [k.id, k.jabatan]))}
            segarkan={ringkasan.segarkan} buka={(id) => setPilih({ jenis: "karyawan", id })} />
        </Suspense>}
        <TabelCK judul="Data Karyawan" kolom={kolom} rows={tersaring} aksi
          kosong={{ judul: "Belum ada data karyawan", catatan: "Data muncul setelah pengajuan karyawan diproses.",
            reset: !!(cari.trim() || Object.values(filter).some((nilai) => nilai.length)) && (() => {
              setCari(""); setFilter({}); setPage(1);
            }) }}
          memuat={!daftar && !hasil.galat} menyegarkan={hasil.menyegarkan || menyiapkanAksi} page={page} setPage={setPage}
          cari={<Input aria-label="Cari nama atau ID" placeholder="Cari nama atau ID" value={cari}
            onChange={(e) => { setCari(e.target.value); setPage(1); }} />}
          toolbar={(Object.keys(opsi) as KolomFilter[]).map((label) =>
            <ProductFilter key={label} label={label} values={opsi[label]} selected={filter[label] ?? []}
              onChange={(nilai) => { setFilter((f) => ({ ...f, [label]: nilai })); setPage(1); }} />)} />
        {tampilkanKelola && <KelolaAkun edit={kelola} tutup={() => setKelola(undefined)} selesai={() => { setKelola(undefined); hasil.segarkan(); akun.segarkan(); }} />}
        {pilih?.jenis === "pengajuan" && <Persetujuan id={pilih.id} outlet={daftar?.outlet ?? []} kembali={kembali} />}
      </>}
  </section>;
}

export default function DataKaryawan() {
  return <Suspense><LayarDataKaryawan /></Suspense>;
}
