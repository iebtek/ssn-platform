"use client";

import { FilePenLine, LockKeyhole } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState, type ComponentProps } from "react";
import { formatNumber } from "@ssn/domain";
import { kodeKantorPusat, periksaKantorPusat } from "../akses-absensi";
import { useAkses } from "../../masuk/sesi";
import { AksesKaryawanCrew } from "../akses-karyawan";
import { Card } from "../../gaya/b/_ui/card";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { KartuRingkasKehadiran } from "../../central-kitchen/_bersama/kartu-ringkas-kehadiran";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { PilihBulan } from "../../central-kitchen/_bersama/pilih-bulan";
import { IsiTabelKosong, judulHalaman, Status, TabelCK } from "../../central-kitchen/_bersama/tabel";
import { PopupPengajuan, type RujukanBanding } from "../pengajuan-saya/formulir";
import { opsiBandingHari, type RincianBanding } from "../../../../../packages/domain/src/hrd/pengajuan";
import { ringkasBulanAbsen } from "../../../../../packages/domain/src/hrd/rekap-absen";
import { angkaHari, riwayatAbsen, type BarisAbsen } from "./data";

const judul = "Riwayat absen";
const tanggalID = new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const batasWIB = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });
const durasi = (menit: number) => formatNumber(Math.floor(menit / 60)) + " j " + formatNumber(menit % 60) + " m";
const labelTanggal = (tanggal: string) => tanggalID.format(new Date(tanggal + "T00:00:00Z"));
const jamTampil = (waktu: string | null) => waktu ? waktu.slice(0, 5).replace(":", ".") : "—";
type AngkaHari = ReturnType<typeof angkaHari>;

function statusHari(baris: BarisAbsen, angka: AngkaHari): ComponentProps<typeof Status> {
  if (baris.banding.some((a) => a.status === "Menunggu HRD")) return { nilai: "Menunggu banding", varian: "Menunggu" };
  if (baris.penolakan && !angka.penolakan) return {
    nilai: baris.penolakan === "foto_ditolak" ? "Foto ditolak" : "Ditolak HRD", varian: "Void",
  };
  if (!angka.hitungan?.hadir) {
    if (baris.bagian_kosong === "masuk") return { nilai: "Masuk kosong", varian: "Minus" };
    if (baris.bagian_kosong === "pulang") return { nilai: "Pulang kosong", varian: "Minus" };
    if (baris.bagian_kosong === "keduanya") return { nilai: "Alpa", varian: "Void" };
    if (baris.perlu_dicek) return { nilai: "Perlu dicek" };
    if (baris.izin_hari) return { nilai: baris.izin_hari === "sakit" ? "Sakit" : "Izin", varian: "Direncanakan" };
    if (baris.jadwal === "libur") return { nilai: "Libur", varian: "Nonaktif" };
    return { nilai: "Belum dicatat" };
  }
  if (baris.izin_sebagian) return { nilai: "Masuk sebagian", varian: "Direncanakan" };
  if (baris.lembur || angka.hitungan.menitLembur) return { nilai: "Lembur", varian: "Direncanakan" };
  if (baris.jadwal === "libur") return { nilai: "Di luar jadwal", varian: "Menunggu" };
  if (angka.hitungan.pulangCepat) return { nilai: "Pulang cepat", rincian: baris.sebab_cepat ?? undefined, varian: "Menunggu" };
  if (angka.hitungan.menitTelat && !angka.bandingTelat) return {
    nilai: "Telat " + formatNumber(angka.hitungan.menitTelat) + " mnt", varian: "Menunggu",
  };
  return { nilai: "Hadir", varian: "Selesai" };
}

function AksiBanding({ baris, hariIni, onBanding }: {
  baris: BarisAbsen;
  hariIni: string;
  onBanding: (tanggal: string, rincian: RincianBanding, pemicu?: HTMLButtonElement) => void;
}) {
  const rincian = opsiBandingHari(baris, hariIni)[0];
  if (!rincian) return null;
  if (baris.fase_banding === "lewat" || baris.fase_banding === "periode_tutup") {
    const label = baris.fase_banding === "lewat" ? "Lewat batas banding" : "Periode gaji sudah ditutup";
    return <span className="inline-flex items-center gap-1 text-xs text-muted-foreground" role="img" aria-label={label}
      title={label + " · " + batasWIB.format(new Date(baris.batas_banding)) + " WIB"}>
      <LockKeyhole className="size-4" aria-hidden /><span className="hidden md:inline">{label}</span>
    </span>;
  }
  return <AksiBaris nama={labelTanggal(baris.tanggal)} jumlahMaks={1}
    tindakan={[{ nama: "Banding", ikon: FilePenLine, jalankan: (pemicu) => onBanding(baris.tanggal, rincian, pemicu) }]} />;
}

function Riwayat() {
  const query = useSearchParams();
  const parameterBulan = query.get("bulan") ?? "";
  const [bulan, setBulan] = useState(/^\d{4}-(0[1-9]|1[0-2])$/.test(parameterBulan) ? parameterBulan : "");
  const [page, setPage] = useState(1);
  const [pilihanBulan, setPilihanBulan] = useState<string[]>([]);
  const [nomor] = useState(() => query.get("terkirim"));
  const [nomorTerkirim, setNomorTerkirim] = useState("");
  const [bandingPopup, setBandingPopup] = useState<{ rujukan: RujukanBanding; pemicu?: HTMLElement | null }>();
  const [rujukanTerakhir, setRujukanTerakhir] = useState<RujukanBanding>();
  useEffect(() => {
    if (nomor === null) return;
    const alamat = new URL(window.location.href);
    if (!alamat.searchParams.has("terkirim")) return;
    alamat.searchParams.delete("terkirim");
    window.history.replaceState(null, "", alamat);
  }, [nomor]);
  const periksaHO = periksaKantorPusat(useAkses());
  const ambil = useCallback(() => riwayatAbsen(bulan || undefined, periksaHO), [bulan, periksaHO]);
  const data = useMuatDaftar(ambil);
  const kalender = data.data;
  // Simpan opsi saat pengguna memilih, supaya pilihan tetap tersedia selama kalender dimuat.
  const bulanTersedia = kalender?.pilihan_bulan ?? pilihanBulan;
  const pilihan = bulan || kalender?.bulan || bulanTersedia[0];
  const daftar = (kalender?.baris ?? []).map((baris) => ({ baris, angka: angkaHari(baris) }));
  // Riwayat masih mengirim penolakan lama beserta banding yang mengesahkannya.
  const hariRekap = daftar.map(({ baris, angka }) => baris.penolakan && angka.penolakan
    ? { ...baris, penolakan: null, perlu_dicek: false }
    : baris);
  const total = ringkasBulanAbsen(hariRekap, kalender?.bulan ?? "", kalender?.hari_ini ?? "");
  const pesanNomor = nomorTerkirim || (nomor && /^BD-\d{8}-\d{3,}$/.test(nomor) ? nomor : "");
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <h1 className={judulHalaman}>{judul}</h1>
    {pesanNomor && <PesanInduk>Pengajuan terkirim · {pesanNomor}</PesanInduk>}
    {data.galat === kodeKantorPusat ? <Card className="@container flex-1 items-center justify-center"><IsiTabelKosong
      judul="Riwayat absen tidak tersedia"
      catatan="Akun ini tercatat sebagai karyawan Kantor Pusat. Riwayat absen di halaman ini hanya untuk tim Outlet dan Central Kitchen." /></Card> : <>
    <KartuRingkasKehadiran total={total} memuat={data.menyegarkan && !kalender} />
    <TabelCK judul={judul} kolom={["Tanggal", "Masuk", "Pulang", "Jam aktual", "Status"]} kolomAngka={["Jam aktual"]}
      kosong={{ judul: "Belum ada riwayat absen", catatan: "Riwayat absen pada periode ini akan muncul di sini.",
        reset: !!bulan && bulan !== bulanTersedia[0] && (() => { setBulan(""); setPage(1); }) }}
      aksi page={page} setPage={setPage} memuat={data.menyegarkan}
      toolbar={<PilihBulan label="Periode" nilai={pilihan ? pilihan + "-01" : ""}
        disabled={!bulanTersedia.length} ubah={(tanggal) => {
          const pilihan = tanggal.slice(0, 7);
          setPilihanBulan(bulanTersedia);
          setPage(1);
          setBulan(pilihan);
        }}
        opsi={bulanTersedia.map((bulan) => bulan + "-01")} />}
      pesan={data.galat && <GalatMuat galat={data.galat} coba={() => { if (bulan) setBulan(""); else data.muat(); }} />}
      rows={daftar.map(({ baris, angka }) => {
        const aktual = angka.hitungan?.menitAktual;
        return { id: baris.tanggal,
          sel: [labelTanggal(baris.tanggal),
            jamTampil(baris.masuk), jamTampil(baris.pulang), aktual == null ? "—" : durasi(aktual),
            <Status key="status" {...statusHari(baris, angka)} />],
          aksi: kalender && <AksiBanding baris={baris} hariIni={kalender.hari_ini}
            onBanding={(tanggal, rincian, pemicu) => {
              const rujukan = { tanggal, rincian };
              setRujukanTerakhir(rujukan);
              setBandingPopup({ rujukan, pemicu });
            }} />,
        };
      })} />
    </>}
    <PopupPengajuan
      jenis="banding"
      rujukan={bandingPopup?.rujukan ?? rujukanTerakhir}
      buka={!!bandingPopup}
      pemicu={bandingPopup?.pemicu}
      tutup={() => setBandingPopup(undefined)}
      terkirim={(hasil) => {
        setBandingPopup(undefined);
        setNomorTerkirim(hasil);
        data.segarkan();
      }}
    />
  </section>;
}

export default function Page() {
  return <AksesKaryawanCrew judul={judul}><Suspense><Riwayat /></Suspense></AksesKaryawanCrew>;
}
