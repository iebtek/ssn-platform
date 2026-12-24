"use client";

import Link from "next/link";
import { useCallback, useState, type ComponentProps } from "react";
import { db } from "@ssn/db";
import { formatNumber } from "@ssn/domain";
import { AksesKomunikasi } from "../../_hrd/komunikasi-ui";
import { Angka, Daftar, gridAngka, gridDaftar, Kosong, type Baris } from "../../central-kitchen/beranda/kartu";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { Status, TabelCK, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { ikonAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { tanggal } from "../../central-kitchen/_bersama/tanggal-ck";
import { statusAbsensiOutlet, type AbsensiOutletHari } from "../../../../../packages/domain/src/hrd/beranda";
import { kebutuhanPadaTanggal, kebutuhanPerHari } from "../../../../../packages/domain/src/hrd/kebutuhan-jadwal";
import { bacaAturanDraf, jamJadwal } from "../jadwal/data";
import { bacaBulan } from "../pengaturan-jadwal/data";
import { namaLangkah } from "../../_hrd/onboarding-data";
import { periodeGaji } from "../../../../../packages/domain/src/hrd/periode-gaji";

type OutletHari = AbsensiOutletHari & {
  id: string; nama: string; masuk: number; telat: number; berikutnya: string | null;
  jam_masuk: string | null; jam_pulang: string | null;
};
type JumlahOutlet = { outlet_id: string; nama: string; jumlah: number };
type VarianStatus = NonNullable<ComponentProps<typeof Status>["varian"]>;
type Dashboard = {
  hari: string; dimuat: string; outlet: OutletHari[];
  foto: { jumlah: number; sejak: string | null };
  pengajuan: Record<string, number>;
  freelance: number; aktif: number; pengganti: number;
  onboarding: { berjalan: number; menunggu_hrd: number };
  gaji: { bulan: string; ditutup: boolean; temuan: number; tf1: number; tf2: number };
  celah: { outlet: string; mulai: string; sampai: string | null }[];
  rincian?: { foto: JumlahOutlet[]; batas_banding: string; pengganti: JumlahOutlet[];
    gaji: JumlahOutlet[]; onboarding: (JumlahOutlet & { langkah: number })[] };
};

const tanggalLengkap = new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeZone: "UTC" });
const tanggalSedang = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "UTC" });
const bulan = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
const jamWIB = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Jakarta" });
const tanggalSingkat = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
const judulTabel = "Absensi hari ini per Outlet";
const jadwal = "/head-office/jadwal/";
const verifikasi = "/head-office/verifikasi-pengajuan/?status=menunggu";
const karyawan = "/head-office/data-karyawan/";
const nilai = (angka: number | undefined) => angka === undefined ? "—" : formatNumber(angka);
const statusJumlah = (jumlah: number, positif: VarianStatus): VarianStatus => jumlah === 0 ? "Selesai" : positif;
const namaOutlet = (o: OutletHari) => o.nama.startsWith(o.id + "-") ? o.nama : o.id + "-" + o.nama;

async function bacaDashboard() {
  const hasil = await db().rpc("hrd_p86_beranda");
  if (hasil.error || !hasil.data) throw new Error("Beranda HRD belum bisa dimuat.");
  const dashboard = hasil.data as unknown as Dashboard;
  return dashboard;
}

async function bacaKebutuhan(data: Dashboard) {
  const bulanTarget = data.hari.slice(0, 7) + "-01";
  const [sumber, aturan] = await Promise.all([bacaBulan(bulanTarget), bacaAturanDraf(data.hari)]);
  const tanggalMerah = sumber.tanggal_merah.map(({ tanggal }) => tanggal);
  return kebutuhanPerHari({
    bulanTarget, outlet: data.outlet.map(({ id }) => id), omzet: sumber.omzet,
    abaikan: sumber.abaikan, tanggalMerah, tangga: aturan.tangga,
  }).map(({ outlet_id, hari }) => ({
    outlet: outlet_id,
    orang: kebutuhanPadaTanggal({
      tanggal: data.hari, hari, tanggalMerah, tangga: aturan.tangga, pengali: aturan.pengali_merah,
    }),
  }));
}

function TautanAngka({ href, ...isi }: ComponentProps<typeof Angka> & { href: string }) {
  return <Link href={href}
    className="block min-w-0 rounded-xl focus-visible:outline-2 focus-visible:outline-ring
      [&>[data-slot=card]]:h-full [&>[data-slot=card]]:bg-linear-to-t [&>[data-slot=card]]:from-primary/5 [&>[data-slot=card]]:to-card">
    <Angka bungkusCatatan {...isi} />
  </Link>;
}

function item(id: string, nama: string, inisial: string, catatan: Baris["catatan"], href: string,
  label: string, varian: VarianStatus): Baris {
  return { id, nama, inisial, catatan, href, nilai: <Status nilai={label} varian={varian} /> };
}

const ringkasOutlet = (daftar: JumlahOutlet[], satuan: string) =>
  daftar.map((o) => o.nama + " · " + nilai(o.jumlah) + " " + satuan).join(" · ");

function DashboardHRD() {
  const hasil = useMuatDaftar(bacaDashboard);
  const [page, setPage] = useState(1);
  const data = hasil.data;
  const outlet = data?.outlet ?? [];
  const ambilKebutuhan = useCallback(() => data ? bacaKebutuhan(data) : Promise.resolve([]), [data]);
  const kebutuhan = useMuatDaftar(ambilKebutuhan);
  const perlu = new Map(kebutuhan.data?.map(({ outlet, orang }) => [outlet, orang]));
  const kurang = outlet.filter((o) => o.versi && (perlu.get(o.id) ?? 0) > o.terjadwal);
  const cakupan = kebutuhan.data?.filter(({ orang }) => orang !== null).length;
  const tanpaJadwal = outlet.filter((o) => !o.versi || !o.anggota_jadwal);
  const rencana = outlet.filter((o) => o.berikutnya);
  const total = (kolom: "masuk" | "telat" | "terjadwal" | "lokasi") => outlet.reduce((jumlah, o) => jumlah + o[kolom], 0);
  const belum = outlet.filter((o) => !o.belum_jam_masuk).reduce((jumlah, o) => jumlah + o.belum, 0);
  const nanti = outlet.filter((o) => o.belum_jam_masuk).reduce((jumlah, o) => jumlah + o.belum, 0);
  const pengajuan = Object.entries(data?.pengajuan ?? {}).reduce((jumlah, [jenis, n]) => jumlah + (jenis === "banding" ? 0 : n), 0);
  const banding = data?.pengajuan.banding ?? 0;
  const jumlahVerifikasi = data ? pengajuan + banding + data.foto.jumlah + data.freelance : undefined;
  const foto = "/head-office/periksa-foto/" + (data?.foto.sejak ? "?sejak=" + data.foto.sejak : "");
  const rekap = "/head-office/rekap-absen/";
  const gaji = "/head-office/periode-gaji/" + (data ? "?bulan=" + data.gaji.bulan.slice(0, 7) + "#temuan-periode" : "");
  const rincian = data?.rincian;
  const hariBanding = rincian ? new Date(rincian.batas_banding) : undefined;
  const anjuran = data ? "Anjuran tutup " + tanggalSingkat.format(tanggal(periodeGaji(data.gaji.bulan).anjuranTutup)) : "";
  const fotoLokasi = rincian?.foto.reduce((n, outlet) => n + outlet.jumlah, 0);
  const jumlahTugas = rincian?.onboarding.reduce((n, tugas) => n + tugas.jumlah, 0);
  const jadwalCatatan = (daftar: OutletHari[]) => daftar.map(namaOutlet).join(" · ") || "—";
  return <section className="grid min-w-0 shrink-0 gap-4 pb-4">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h1 className={judulHalaman}>Beranda HRD</h1>
      {data && <p className="text-sm text-muted-foreground">{tanggalLengkap.format(tanggal(data.hari))}
        {" · diperbarui " + jamWIB.format(new Date(data.dimuat)) + " WIB"}</p>}
    </header>
    <h2 className="font-semibold">Perlu tindakan hari ini</h2>
    {hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.muat} />}
    {data?.celah.map((celah) => {
      const tempat = outlet.find((o) => o.id === celah.outlet);
      return <PesanInduk key={celah.outlet + celah.mulai} menunggu>
        {tempat ? namaOutlet(tempat) : celah.outlet} · Belum ada jadwal {celah.sampai
          ? tanggalSedang.format(tanggal(celah.mulai)) + "–" + tanggalSedang.format(tanggal(celah.sampai))
          : "mulai " + tanggalSedang.format(tanggal(celah.mulai))}.{" "}
        <Link className="text-action-primary underline" href={jadwal + "?outlet=" + encodeURIComponent(celah.outlet) + "&riwayat=1"}>Lihat riwayat versi</Link>
      </PesanInduk>;
    })}
    <div className={gridAngka} data-kisi-angka>
      <TautanAngka href={rekap + (data ? "?belum=" + data.hari : "")} judul="Absensi hari ini"
        nilai={data ? nilai(total("masuk")) + "/" + nilai(total("terjadwal")) : "—"} unit="masuk sah" badge={data && <Status nilai={tanggalSingkat.format(tanggal(data.hari))} varian="Nonaktif" />}
        baris1={data ? nilai(belum) + " belum masuk · " + nilai(total("lokasi")) + " cek lokasi" : ""}
        baris2={data ? nilai(total("telat")) + " telat · " + nilai(nanti) + " belum waktunya" : ""} />
      <TautanAngka href={verifikasi} judul="Verifikasi"
        nilai={nilai(jumlahVerifikasi)} unit="menunggu" badge={jumlahVerifikasi !== undefined &&
          <Status nilai="HRD" varian={statusJumlah(jumlahVerifikasi, "Menunggu")} />}
        baris1={data ? nilai(data.foto.jumlah) + " foto · " + nilai(pengajuan) + " pengajuan" : ""}
        baris2={data ? nilai(banding) + " banding · " + nilai(data.freelance) + " shift Freelance" : ""} />
      <TautanAngka href={jadwal} judul="Jadwal"
        nilai={cakupan ? nilai(kurang.length) : "—"} unit="Outlet kurang" badge={data &&
          <Status nilai={nilai(tanpaJadwal.length) + " kosong"} varian={statusJumlah(tanpaJadwal.length, "Gagal")} />}
        baris1={data ? nilai(tanpaJadwal.length) + " lokasi tanpa jadwal · " + nilai(rencana.length) + " punya rencana" : ""}
        baris2={kebutuhan.galat ? "Kebutuhan belum berhasil dimuat" : cakupan ? nilai(cakupan) + " Outlet punya acuan" : "Acuan kebutuhan belum tersedia"} />
      <TautanAngka href={karyawan} judul="Karyawan" nilai={nilai(data?.aktif)} unit="aktif" badge={data &&
        <Status nilai={nilai(data.onboarding.berjalan) + " baru"} varian={statusJumlah(data.onboarding.berjalan, "Diproses")} />}
        baris1={data ? nilai(data.pengganti) + " posisi perlu pengganti" : ""}
        baris2={data ? jumlahTugas === undefined ? "Jumlah tugas belum tersedia"
          : nilai(jumlahTugas) + " tugas onboarding belum selesai" : ""} />
    </div>
    {kebutuhan.galat && <GalatMuat galat={kebutuhan.galat} coba={kebutuhan.muat} />}
    {data ? <div className={gridDaftar + " md:grid-cols-2 lg:grid-cols-7"}>
      <Daftar isiUtuh judul="Verifikasi HRD" catatan="Antrean hari ini · banding dihitung terpisah" lebar="luas"
        tautan={[["Buka verifikasi", verifikasi]]} jumlahTeks={nilai(jumlahVerifikasi) + " pekerjaan"}
        grup={[{ baris: [
          item("foto", "Periksa foto", "FT",
            fotoLokasi === undefined ? "Rincian Outlet belum tersedia" : [
              nilai(data.foto.jumlah - fotoLokasi) + " foto rutin", ringkasOutlet(rincian?.foto ?? [], "kendala lokasi"),
            ].filter(Boolean).join(" · "), foto, nilai(data.foto.jumlah) + " foto", statusJumlah(data.foto.jumlah, "Menunggu")),
          item("pengajuan", "Pengajuan", "PJ", <>
            <Link className="text-action-primary underline underline-offset-2" href={verifikasi + "&jenis=izin"}>{nilai(data.pengajuan.izin ?? 0)} perizinan</Link>
            {" · "}<Link className="text-action-primary underline underline-offset-2" href={verifikasi + "&jenis=kompensasi"}>{nilai(data.pengajuan.kompensasi ?? 0)} kompensasi</Link>
          </>, verifikasi, nilai(pengajuan) + " pengajuan", statusJumlah(pengajuan, "Menunggu")),
          item("banding", "Banding", "BD", hariBanding
            ? "Batas pengajuan reguler " + tanggalSedang.format(hariBanding) + ", " + jamWIB.format(hariBanding) + " WIB"
            : "Batas pengajuan belum tersedia", verifikasi + "&jenis=banding", nilai(banding) + " banding", statusJumlah(banding, "Menunggu")),
          item("freelance", "Freelance", "FL", nilai(data.freelance) + " shift menunggu verifikasi",
            "/head-office/freelance/?status=menunggu", nilai(data.freelance) + " shift", statusJumlah(data.freelance, "Menunggu")),
        ] }]} />
      <Daftar isiUtuh judul="Jadwal dan pengganti" catatan="Kesiapan tim per Outlet" lebar="sempit"
        tautan={[["Buka Jadwal", jadwal]]} jumlahTeks={nilai(outlet.length) + " Outlet"}
        grup={[{ baris: [
          ...kurang.map((o) => item("kurang-" + o.id, "Jadwal kurang", "JD",
            namaOutlet(o) + " · " + nilai(o.terjadwal) + " terjadwal / " + nilai(perlu.get(o.id) ?? undefined) + " dibutuhkan",
            jadwal + "?outlet=" + o.id, "1 Outlet", "Gagal")),
          ...(!kurang.length ? [item("cukup", "Jadwal kurang", "JD", cakupan ? "Tidak ada kekurangan pada Outlet dengan acuan"
            : "Acuan kebutuhan belum tersedia", jadwal, cakupan ? "0 Outlet" : "Belum tersedia", cakupan ? "Selesai" : "Nonaktif")] : []),
          item("kosong", "Belum tersedia", "BJ", jadwalCatatan(tanpaJadwal),
            tanpaJadwal[0] ? jadwal + "?outlet=" + tanpaJadwal[0].id : jadwal,
            nilai(tanpaJadwal.length) + " Outlet", statusJumlah(tanpaJadwal.length, "Gagal")),
          item("rencana", "Perubahan terencana", "RP", jadwalCatatan(rencana),
            rencana[0] ? jadwal + "?outlet=" + rencana[0].id + "&riwayat=1" : jadwal,
            nilai(rencana.length) + " Outlet", statusJumlah(rencana.length, "Diproses")),
          item("pengganti", "Perlu pengganti", "PG", rincian ? ringkasOutlet(rincian.pengganti, "posisi") || "—" : "Rincian Outlet belum tersedia",
            karyawan + "?tab=pengganti", nilai(data.pengganti) + " posisi", statusJumlah(data.pengganti, "Menunggu")),
        ] }]} />
      <Daftar isiUtuh judul="Rekap gaji" catatan={bulan.format(tanggal(data.gaji.bulan)) + " · " + anjuran} lebar="luas"
        tautan={[["Buka temuan gaji", gaji]]} jumlahTeks={nilai(data.gaji.temuan) + " temuan"}
        tambahan={!rincian ? <Kosong>Rincian Outlet belum tersedia.</Kosong> : undefined}
        grup={[{ baris: (rincian?.gaji ?? []).map((o) => item(o.outlet_id, "Rekap " + o.nama, o.outlet_id,
          anjuran, rekap + "?bulan=" + data.gaji.bulan.slice(0, 7) + "&tab=perlu-dicek&outlet=" + encodeURIComponent(o.outlet_id),
          nilai(o.jumlah) + " temuan", statusJumlah(o.jumlah, "Perlu dicek"))) }]} />
      <Daftar isiUtuh judul="Onboarding" catatan={nilai(data.onboarding.berjalan) + " Crew baru · " + bulan.format(tanggal(data.hari))}
        lebar="sempit" tautan={[["Lihat tugas onboarding", karyawan + "?tab=onboarding"]]}
        jumlahTeks={jumlahTugas === undefined ? "Jumlah tugas belum tersedia" : nilai(jumlahTugas) + " tugas"}
        tambahan={!rincian ? <Kosong>Rincian tugas belum tersedia.</Kosong> : undefined}
        grup={[{ baris: (rincian?.onboarding ?? []).map((tugas) =>
          item(tugas.outlet_id + "-" + tugas.langkah, namaLangkah[tugas.langkah - 1] ?? "Langkah onboarding", tugas.outlet_id,
            tugas.nama, karyawan + "?tab=onboarding", nilai(tugas.jumlah) + " tugas belum selesai",
            statusJumlah(tugas.jumlah, "Nonaktif"))) }]} />
    </div> : <Kosong>{hasil.galat ? "Ringkasan belum tersedia." : "Memuat ringkasan Beranda…"}</Kosong>}
    <TabelCK judul={judulTabel} kolom={["Outlet", "Terjadwal", "Masuk sah", "Telat", "Belum masuk", "Cek lokasi", "Jam Outlet", "Catatan", "Status"]}
      kolomAngka={["Terjadwal", "Masuk sah", "Telat", "Belum masuk", "Cek lokasi"]} page={page} setPage={setPage} aksi
      toolbar={<div><h2 className="font-semibold">{judulTabel}</h2><p className="text-sm text-muted-foreground">Telat termasuk dalam Masuk sah<span className="md:hidden"> · Geser tabel untuk melihat angka</span></p></div>}
      memuat={hasil.menyegarkan && !data}
      kosong={{ judul: hasil.galat ? "Absensi belum berhasil dimuat" : "Belum ada lokasi aktif" }}
      rows={outlet.map((o) => {
        const { status, kondisi } = statusAbsensiOutlet(o);
        const catatan = [status !== kondisi && kondisi !== "Lengkap" ? kondisi : "", o.lokasi ? nilai(o.lokasi) + " kendala lokasi" : ""]
          .filter(Boolean).join(" · ");
        return { id: o.id, sel: [
          <TeksSel key="outlet" bukaSaatDiketuk className="max-sm:max-w-25">{namaOutlet(o)}</TeksSel>,
          kondisi === "Belum ada jadwal" ? "—" : nilai(o.terjadwal), nilai(o.masuk), nilai(o.telat), nilai(o.belum), nilai(o.lokasi),
          o.jam_masuk && o.jam_pulang ? jamJadwal({ jam_masuk: o.jam_masuk, jam_pulang: o.jam_pulang }) : "—",
          <TeksSel key="catatan" bukaSaatDiketuk>{catatan || "—"}</TeksSel>,
          <Status key="status" nilai={status} varian={status === "Lengkap" ? "Selesai" : status === "Belum waktunya" ? "Diproses" : undefined} />,
        ], aksi: <AksiBaris nama={namaOutlet(o)} jumlahMaks={1} tindakan={[{
          nama: "Lihat absensi", ikon: ikonAksi.lihat, href: rekap + "?outlet=" + o.id + (o.lokasi ? "&tab=perlu-dicek" : ""),
        }]} /> };
      })} />
  </section>;
}

export default function Page() {
  return <AksesKomunikasi peran={["hrd","owner","manager"]}><DashboardHRD /></AksesKomunikasi>;
}
