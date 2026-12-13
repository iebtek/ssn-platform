"use client";

import Link from "next/link";
import { useCallback, useState, type ComponentProps, type ReactNode } from "react";
import { db } from "@ssn/db";
import { formatNumber } from "@ssn/domain";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../gaya/b/_ui/card";
import { AksesKomunikasi } from "../../_hrd/komunikasi-ui";
import { Angka, gridAngka, Kosong, teksMerah } from "../../central-kitchen/beranda/kartu";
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

type OutletHari = AbsensiOutletHari & {
  id: string; nama: string; masuk: number; telat: number; berikutnya: string | null;
  jam_masuk: string | null; jam_pulang: string | null;
};
type Dashboard = {
  hari: string; dimuat: string; outlet: OutletHari[];
  foto: { jumlah: number; sejak: string | null };
  pengajuan: Record<string, number>;
  freelance: number; aktif: number; pengganti: number;
  onboarding: { berjalan: number; menunggu_hrd: number };
  gaji: { bulan: string; ditutup: boolean; temuan: number; tf1: number; tf2: number };
  celah: { outlet: string; mulai: string; sampai: string | null }[];
};

const tanggalLengkap = new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeZone: "UTC" });
const tanggalSedang = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "UTC" });
const bulan = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
const jamWIB = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Jakarta" });
const judulTabel = "Absensi hari ini per Outlet";
const jadwal = "/head-office/jadwal/";
const verifikasi = "/head-office/verifikasi-pengajuan/?status=menunggu";
const karyawan = "/head-office/data-karyawan/";
const nilai = (angka: number | undefined) => angka === undefined ? "—" : formatNumber(angka);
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

function Panel({ judul, catatan, children }: { judul: string; catatan: string; children: ReactNode }) {
  return <Card className="min-w-0" data-kartu-daftar>
    <CardHeader><CardTitle><h2>{judul}</h2></CardTitle><CardDescription>{catatan}</CardDescription></CardHeader>
    <CardContent>{children}</CardContent>
  </Card>;
}

function Pekerjaan({ judul, href, jumlah, status }: { judul: string; href: string; jumlah: number; status: string }) {
  return <li className="flex min-h-9 flex-wrap items-center justify-between gap-x-3 gap-y-1">
    <Link href={href} className={"text-sm font-medium hover:underline " + teksMerah}>{judul}</Link>
    <Status nilai={formatNumber(jumlah)} rincian={status} varian={jumlah ? "Menunggu" : "Nonaktif"} />
  </li>;
}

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
  const foto = "/head-office/periksa-foto/" + (data?.foto.sejak ? "?sejak=" + data.foto.sejak : "");
  const rekap = "/head-office/rekap-absen/";
  const gaji = "/head-office/periode-gaji/" + (data ? "?bulan=" + data.gaji.bulan.slice(0, 7) + "#temuan-periode" : "");
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <header>
      <h1 className={judulHalaman}>Beranda HRD</h1>
      {data && <p className="text-sm text-muted-foreground">{tanggalLengkap.format(tanggal(data.hari))}
        {" · diperbarui " + jamWIB.format(new Date(data.dimuat)) + " WIB"}</p>}
    </header>
    {hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.muat} />}
    {data?.celah.map((celah) => {
      const tempat = outlet.find((o) => o.id === celah.outlet);
      return <PesanInduk key={celah.outlet + celah.mulai} menunggu>
        {tempat ? namaOutlet(tempat) : celah.outlet} · Belum ada jadwal {celah.sampai
          ? tanggalSedang.format(tanggal(celah.mulai)) + "–" + tanggalSedang.format(tanggal(celah.sampai))
          : "mulai " + tanggalSedang.format(tanggal(celah.mulai))}.{" "}
        <Link className="underline" href={jadwal + "?outlet=" + encodeURIComponent(celah.outlet) + "&riwayat=1"}>Lihat riwayat versi</Link>
      </PesanInduk>;
    })}
    <div className={gridAngka} data-kisi-angka>
      <TautanAngka href={rekap + (data ? "?belum=" + data.hari : "")} judul="Absensi hari ini"
        nilai={data ? nilai(total("masuk")) + "/" + nilai(total("terjadwal")) : "—"} unit="masuk sah" badge={null}
        baris1={data ? nilai(belum) + " belum masuk · " + nilai(total("lokasi")) + " cek lokasi" : ""}
        baris2={data ? nilai(total("telat")) + " telat · " + nilai(nanti) + " belum waktunya" : ""} />
      <TautanAngka href={verifikasi} judul="Verifikasi"
        nilai={data ? nilai(pengajuan + banding + data.foto.jumlah + data.freelance) : "—"} unit="menunggu" badge={null}
        baris1={data ? nilai(data.foto.jumlah) + " foto · " + nilai(pengajuan) + " pengajuan" : ""}
        baris2={data ? nilai(banding) + " banding · " + nilai(data.freelance) + " shift Freelance" : ""} />
      <TautanAngka href={jadwal} judul="Jadwal"
        nilai={cakupan ? nilai(kurang.length) : "—"} unit="Outlet kurang" badge={null}
        baris1={data ? nilai(tanpaJadwal.length) + " lokasi tanpa jadwal · " + nilai(rencana.length) + " punya rencana" : ""}
        baris2={kebutuhan.galat ? "Kebutuhan belum berhasil dimuat" : cakupan ? nilai(cakupan) + " Outlet punya acuan" : "Acuan kebutuhan belum tersedia"} />
      <TautanAngka href={karyawan} judul="Karyawan" nilai={nilai(data?.aktif)} unit="aktif" badge={null}
        baris1={data ? nilai(data.pengganti) + " posisi perlu pengganti" : ""}
        baris2={data ? nilai(data.onboarding.berjalan) + " onboarding berjalan" : ""} />
    </div>
    {kebutuhan.galat && <GalatMuat galat={kebutuhan.galat} coba={kebutuhan.muat} />}
    {data ? <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2 lg:gap-4">
      <Panel judul="Verifikasi HRD" catatan="Pekerjaan yang menunggu pemeriksaan">
        <ul className="space-y-2">
          <Pekerjaan judul="Periksa foto" href={foto} jumlah={data.foto.jumlah} status="foto" />
          <Pekerjaan judul="Perizinan" href={verifikasi + "&jenis=izin"} jumlah={data.pengajuan.izin ?? 0} status="pengajuan" />
          <Pekerjaan judul="Kompensasi" href={verifikasi + "&jenis=kompensasi"} jumlah={data.pengajuan.kompensasi ?? 0} status="pengajuan" />
          <Pekerjaan judul="Banding" href={verifikasi + "&jenis=banding"} jumlah={banding} status="banding" />
          <Pekerjaan judul="Freelance" href="/head-office/freelance/?status=menunggu" jumlah={data.freelance} status="shift" />
        </ul>
      </Panel>
      <Panel judul="Jadwal dan pengganti" catatan="Kesiapan tim per Outlet">
        <ul className="space-y-2">
          {kurang.map((o) => <Pekerjaan key={o.id} judul={"Jadwal kurang · " + namaOutlet(o)}
            href={jadwal + "?outlet=" + o.id} jumlah={(perlu.get(o.id) ?? 0) - o.terjadwal} status="orang" />)}
          <Pekerjaan judul="Belum tersedia" href={tanpaJadwal[0] ? jadwal + "?outlet=" + tanpaJadwal[0].id : jadwal}
            jumlah={tanpaJadwal.length} status="lokasi" />
          <Pekerjaan judul="Perubahan terencana" href={rencana[0] ? jadwal + "?outlet=" + rencana[0].id + "&riwayat=1" : jadwal}
            jumlah={rencana.length} status="lokasi" />
          <Pekerjaan judul="Perlu pengganti" href={karyawan + "?tab=pengganti"} jumlah={data.pengganti} status="posisi" />
        </ul>
      </Panel>
      <Panel judul="Rekap gaji" catatan={bulan.format(tanggal(data.gaji.bulan))}>
        <ul className="space-y-2">
          <Pekerjaan judul="Buka temuan gaji" href={gaji} jumlah={data.gaji.temuan} status="temuan" />
          <li className="text-sm text-muted-foreground">{data.gaji.ditutup ? "Periode ditutup"
            : "Periode terbuka · TF 1 dibayar " + nilai(data.gaji.tf1) + " · TF 2 dibayar " + nilai(data.gaji.tf2)}</li>
        </ul>
      </Panel>
      <Panel judul="Onboarding" catatan="Progres karyawan baru">
        <ul className="space-y-2">
          <Pekerjaan judul="Lihat tugas onboarding" href={karyawan + "?tab=onboarding"} jumlah={data.onboarding.berjalan} status="berjalan" />
          <Pekerjaan judul="Menunggu HRD" href={karyawan + "?tab=onboarding"} jumlah={data.onboarding.menunggu_hrd} status="karyawan" />
        </ul>
      </Panel>
    </div> : <Kosong>{hasil.galat ? "Ringkasan belum tersedia." : "Memuat ringkasan Beranda…"}</Kosong>}
    <TabelCK judul={judulTabel} kolom={["Outlet", "Status", "Terjadwal", "Masuk sah", "Telat", "Belum masuk", "Cek lokasi", "Jam Outlet", "Catatan"]}
      kolomAngka={["Terjadwal", "Masuk sah", "Telat", "Belum masuk", "Cek lokasi"]} page={page} setPage={setPage} aksi
      toolbar={<div><h2 className="font-semibold">{judulTabel}</h2><p className="text-sm text-muted-foreground">Telat termasuk dalam Masuk sah</p></div>}
      memuat={hasil.menyegarkan && !data}
      kosong={{ judul: hasil.galat ? "Absensi belum berhasil dimuat" : "Belum ada lokasi aktif" }}
      rows={outlet.map((o) => {
        const { status, kondisi } = statusAbsensiOutlet(o);
        const catatan = [status !== kondisi && kondisi !== "Lengkap" ? kondisi : "", o.lokasi ? nilai(o.lokasi) + " kendala lokasi" : ""]
          .filter(Boolean).join(" · ");
        return { id: o.id, sel: [
          <TeksSel key="outlet" bukaSaatDiketuk className="max-sm:max-w-25">{namaOutlet(o)}</TeksSel>,
          <Status key="status" nilai={status} varian={status === "Lengkap" ? "Selesai" : status === "Belum waktunya" ? "Diproses" : undefined} />,
          kondisi === "Belum ada jadwal" ? "—" : nilai(o.terjadwal), nilai(o.masuk), nilai(o.telat), nilai(o.belum), nilai(o.lokasi),
          o.jam_masuk && o.jam_pulang ? jamJadwal({ jam_masuk: o.jam_masuk, jam_pulang: o.jam_pulang }) : "—",
          <TeksSel key="catatan" bukaSaatDiketuk>{catatan || "—"}</TeksSel>,
        ], aksi: <AksiBaris nama={namaOutlet(o)} jumlahMaks={1} tindakan={[{
          nama: "Lihat absensi", ikon: ikonAksi.lihat, href: rekap + "?outlet=" + o.id + (o.lokasi ? "&tab=perlu-dicek" : ""),
        }]} /> };
      })} />
  </section>;
}

export default function Page() {
  return <AksesKomunikasi peran={["hrd","owner","manager"]}><DashboardHRD /></AksesKomunikasi>;
}
