import { useId, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { BadgeDollarSign, Check, ChevronDown, ChevronRight, CircleAlert, Clock3, Users } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { formatNumber, formatRupiah } from "@ssn/domain";
import { bolehTutupGaji, langkahGaji, periodeGaji } from "../../../../../packages/domain/src/hrd/periode-gaji";
import { peranTransfer } from "../../../../../packages/domain/src/hrd/transfer-karyawan";
import { alamatTransfer, statusPerOrang, urlPeriode, type PeriodeGajiTersaji } from "../../_hrd/gaji/data";
import { warnaLangkah } from "../../_kerangka/warna-langkah";
import { useAkses } from "../../masuk/sesi";
import { gradasiKartuRingkas } from "../../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { AksiKartuRingkas, TabelKartuRingkas } from "../../central-kitchen/_bersama/kartu-ringkas-bertab";
import { Status } from "../../central-kitchen/_bersama/status";
import { PilihBulan, opsiBulanKalender } from "../../central-kitchen/_bersama/pilih-bulan";
import { hariIni } from "../../central-kitchen/_bersama/tanggal-ck";
import { judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { labelHari, labelJamWIB } from "../periksa-foto/data";
import { bulanValid, labelBulan } from "../rekap-absen/data";
import { TutupPeriode } from "./tutup";

const rentangHari = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
const labelRentang = (awal: string, akhir: string) =>
  rentangHari.formatRange(new Date(awal + "T00:00:00Z"), new Date(akhir + "T00:00:00Z"));

type RingkasanProps = {
  data: PeriodeGajiTersaji; aksesAbsen: boolean; aksesTransfer: boolean; batasBanding: string;
};
function RingkasanPeriode({ data, aksesAbsen, aksesTransfer, batasBanding }: RingkasanProps) {
  const bayar = data.orang.map((k) => statusPerOrang(data, k.id));
  const { perluDicek, absenKosong, fotoBelum, bandingMenunggu, izinMenunggu } = data.temuan;
  const b = data.bulan.slice(0, 7);
  const periode = periodeGaji(data.bulan);
  const hari = hariIni();
  const akhirFoto = periode.akhir > hari ? hari : periode.akhir;
  const rekap = "/head-office/rekap-absen/?bulan=" + b;
  const belum = bayar.filter((t) => t.status === "menunggu").length;
  const temuan = [
    { nama: "Absen perlu dicek", jumlah: perluDicek, href: aksesAbsen ? rekap + "&tab=perlu-dicek" : null },
    { nama: "Absen kosong", jumlah: absenKosong, href: aksesAbsen ? rekap : null },
    { nama: "Foto belum dicek", jumlah: fotoBelum,
      href: aksesAbsen ? "/head-office/periksa-foto/?sejak=" + periode.bulan + "&sampai=" + akhirFoto : null },
    { nama: "Banding menunggu", jumlah: bandingMenunggu, href: aksesAbsen ? "/head-office/verifikasi-pengajuan/?jenis=banding&status=menunggu&bulan=" + b : null },
    { nama: "Izin menunggu", jumlah: izinMenunggu, href: aksesAbsen ? "/head-office/verifikasi-pengajuan/?jenis=izin&status=menunggu&bulan=" + b : null },
    { nama: "Pembayaran menunggu", jumlah: data.bayar.length ? belum : null, href: aksesTransfer ? alamatTransfer + "?bulan=" + b : null },
    { nama: "Karyawan tanpa absen", jumlah: data.tidakTampil.length, href: aksesAbsen ? "/head-office/data-karyawan/" : null },
  ];
  const sumber = [
    { label: "Rekap absen · Perlu dicek", ket: "Belum terhitung sampai disahkan HRD", satuan: "absen" },
    { label: "Rekap absen", ket: "Jam masuk atau pulang kosong tanpa banding aktif · batas banding reguler " + batasBanding, satuan: "orang" },
    { label: "Periksa foto", ket: "Foto absen belum diperiksa HRD", satuan: "foto" },
    { label: "Verifikasi pengajuan", ket: "Banding belum diverifikasi HRD", satuan: "pengajuan" },
    { label: "Verifikasi pengajuan", ket: "Izin belum diverifikasi HRD", satuan: "pengajuan" },
    { label: "Pembayaran karyawan", ket: "Pembayaran berstatus menunggu", satuan: "orang" },
    { label: "Data Karyawan", ket: "Otomatis Tidak tampil saat periode ditutup · pemulihan oleh HRD belum tersedia di Data Karyawan", satuan: "orang" },
  ];
  const jenisTemuan = temuan.filter((t) => t.jumlah).length;
  const adaAngka = data.orang.every((o) => o.nominal?.tf1 != null);
  const jumlahTf1 = data.orang.reduce((n, o) => n + (o.nominal?.tf1 ?? 0), 0);
  const jumlahDibayar = bayar.filter((t) => t.tf1?.status === "dibayar").length;
  const kartu = [
    { judul: "Total TF 1", nilai: jumlahTf1, format: adaAngka ? formatRupiah : () => "—", satuan: "", ikon: BadgeDollarSign,
      catatan: "Dibayar " + labelHari(periode.tf1) },
    { judul: "Karyawan dibayar", nilai: jumlahDibayar, format: data.bayar.length ? formatNumber : () => "—",
      satuan: "", ikon: Users, catatan: data.bayar.length ? "TF 1 · dari " + data.orang.length + " orang" : "Status TF belum tersedia" },
    { judul: "Ditahan", nilai: belum, format: data.bayar.length ? formatNumber : () => "—",
      satuan: "orang", ikon: Clock3, catatan: "Pembayaran menunggu" },
    { judul: "Temuan", nilai: jenisTemuan, format: formatNumber, satuan: "jenis",
      ikon: CircleAlert, catatan: "Tidak menahan langkah" },
  ];
  return <>
    <section aria-label="Ringkasan periode" className={"rounded-xl border p-2 shadow-sm sm:p-3 " + gradasiKartuRingkas}>
      <div className="grid min-w-0 grid-cols-2 gap-y-2 md:grid-cols-4">
        {kartu.map(({ judul, nilai, format, satuan, ikon: Ikon, catatan }) => <section key={judul}
          aria-label={judul} className="min-w-0 px-2 even:border-l md:border-l md:first:border-0 md:px-3">
          <h2 className="flex items-start gap-1.5 text-xs font-semibold sm:text-sm">
            <Ikon aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />{judul}
          </h2>
          <p className="break-words text-xl font-bold tabular-nums sm:text-2xl">
            {format(nilai)}{satuan && <span className="ml-1 text-xs font-medium text-muted-foreground">{satuan}</span>}
          </p>
          <p className="text-xs text-muted-foreground">{catatan}</p>
        </section>)}
      </div>
    </section>
    <section aria-labelledby="temuan-periode" className="grid min-w-0 gap-2 rounded-xl border bg-card p-2 sm:p-3">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="temuan-periode" className="flex items-center gap-2 font-semibold">
          Temuan <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{formatNumber(jenisTemuan)}</span>
        </h2>
        <p className="text-xs text-muted-foreground">Peringatan, tidak menahan langkah · dihitung ulang tiap dibuka</p>
      </header>
      <TabelKartuRingkas judul="Temuan periode" kolom={["Temuan", "Jumlah"]} kolomAngka={["Jumlah"]} namaSebaris
        rows={temuan.map(({ nama, jumlah, href }, i) => {
          const { label, ket, satuan } = sumber[i]!;
          return { id: nama, nama, tambahanNama: <TeksSel className="block max-w-20 text-xs font-normal text-muted-foreground md:max-w-[min(34vw,32rem)]" bukaSaatDiketuk>{ket}</TeksSel>,
            sel: [jumlah === null ? "Belum tersedia"
              : <Status nilai={formatNumber(jumlah) + " " + satuan} varian={jumlah ? "Menunggu" : "Selesai"} />],
            aksi: href ? <AksiKartuRingkas href={href} label={label === "Pembayaran karyawan" ? "Buka Pembayaran karyawan untuk pembayaran menunggu" : "Buka sumber " + nama}>
              {label}<ChevronRight aria-hidden className="size-3.5" />
            </AksiKartuRingkas> : undefined };
        })} />
    </section>
  </>;
}

export function Periode({ bulan, data, segarkan }: { bulan: string; data?: PeriodeGajiTersaji; segarkan: () => void }) {
  const router = useRouter();
  const akses = useAkses();
  const [bukaTutup, aturBukaTutup] = useState(false);
  const [tahapanTerbuka, aturTahapan] = useState(false);
  const idTahapan = useId();
  const riwayat = useSearchParams().get("ditutup");
  const peran = akses.status === "aktif" ? akses.peran : "";
  const aksesTransfer = peranTransfer(peran).baca;
  const aksesAbsen = peran !== "finance";
  const hari = hariIni();
  const bulanKini = hari.slice(0, 7);
  const periode = periodeGaji(bulan);
  const batasBanding = labelHari(periode.batasBanding.slice(0, 10)) + " · " + labelJamWIB(periode.batasBanding) + " WIB";
  const semuaDibayar = (tahap: 1 | 2) => !!data?.orang.length && data.orang.every((o) => {
    const transfer = data.bayar.find((t) => t.karyawan_id === o.id && t.tahap === tahap);
    if (transfer) return transfer.status === "dibayar";
    const nominal = tahap === 1 ? o.nominal?.tf1 : o.nominal?.tf2;
    return nominal != null && nominal <= 0;
  });
  const sekarang = new Date();
  const langkah = langkahGaji(periode, sekarang, !!data?.ditutup, semuaDibayar(1), semuaDibayar(2));
  const bolehTutup = !!data && bolehTutupGaji(peran, periode, sekarang, !!data.ditutup);
  const tujuan = alamatTransfer + "?bulan=" + bulan.slice(0, 7) + "&tahap=" + (langkah === 2 ? "2" : "1");
  const langkahIsi = [
    { judul: "Batas banding", keterangan: batasBanding,
      penjelasan: "Banding absensi ditutup otomatis " + batasBanding + "." },
    { judul: "TF 1", keterangan: "Dibayar " + labelHari(periode.tf1),
      penjelasan: "Finance mencatat pembayaran per karyawan di Pembayaran karyawan. Setelah dibayar, TF 1 dibekukan. Selisih dikoreksi lewat Potongan lain di Tunjangan/Penyesuaian." },
    { judul: "TF 2", keterangan: "Dibayar " + labelHari(periode.tf2) + " · Payslip terbit per orang",
      penjelasan: "Finance mencatat pembayaran TF 2 per karyawan di Pembayaran karyawan. Payslip terbit setelah pembayaran tiap karyawan dicatat." },
    { judul: "Tutup periode · angka dikunci", keterangan: "Manual · disarankan sekitar " + labelHari(periode.anjuranTutup),
      penjelasan: "Owner, Manager, atau HRD dapat menutup periode dan mengunci angka." },
  ];
  const aktif = langkahIsi[langkah];
  const sedangTransfer = langkah === 1 || langkah === 2;
  function pindah(b: string) {
    router.replace(urlPeriode(b + "-01"));
  }
  const aksi = <section aria-label="Langkah aktif" className="grid min-w-0 gap-2 rounded-xl border bg-card p-3">
      <div className="flex items-center justify-between gap-2 sm:hidden">
        <span className="flex min-w-0 items-center gap-2 text-sm font-semibold">
          <span aria-hidden className={"grid size-6 shrink-0 place-items-center rounded-full text-xs " + warnaLangkah[aktif ? "sekarang" : "selesai"]}>
            {aktif ? langkah + 1 : <Check className="size-4" />}
          </span>{aktif?.judul ?? "Ditutup"}
        </span>
        <button type="button" aria-controls={idTahapan} aria-expanded={tahapanTerbuka}
          onClick={() => aturTahapan(!tahapanTerbuka)}
          className="inline-flex min-h-8 shrink-0 items-center gap-1 text-sm font-medium text-primary">
          4 tahap <ChevronDown aria-hidden className={tahapanTerbuka ? "size-4 rotate-180" : "size-4"} />
        </button>
      </div>
      <ol id={idTahapan} aria-label="Tahapan periode gaji"
        className={(tahapanTerbuka ? "grid " : "hidden ") + "gap-2 sm:grid sm:grid-cols-4 sm:gap-0 sm:divide-x"}>
        {langkahIsi.map(({ judul, keterangan }, i) => <li key={judul} aria-current={i === langkah ? "step" : undefined}
          className="flex min-w-0 items-center gap-2 sm:px-3 sm:first:ps-0 sm:last:pe-0">
          <span className={"grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold " +
            warnaLangkah[i < langkah ? "selesai" : i === langkah ? "sekarang" : "belum"]}>
            {i < langkah ? <Check aria-label="Selesai" className="size-4" /> : i + 1}
          </span>
          <span className="min-w-0 text-xs">
            <strong>{judul}</strong>
            <span className="block text-muted-foreground">{keterangan}</span>
          </span>
        </li>)}
      </ol>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t pt-2">
        <div className="grid min-w-0 flex-1 basis-52 gap-1">
          <h2 className="sr-only">{aktif?.judul ?? "Riwayat periode"}{sedangTransfer && " · dibayar " +
            labelHari(langkah === 1 ? periode.tf1 : periode.tf2)}</h2>
          {aktif && <p className="text-xs text-muted-foreground">
            <strong className="text-foreground">Langkah {langkah + 1} dari {langkahIsi.length}</strong>
            {" · "}{aktif.penjelasan}
          </p>}
          {sedangTransfer && <span><Status nilai="Menunggu · Finance" varian="Menunggu" /></span>}
          {data?.ditutup && <span><Status nilai="Angka dikunci" varian="Final" /></span>}
        </div>
        <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:[&>*]:flex-1">
          <Button variant={(sedangTransfer && aksesTransfer) || (langkah === 3 && bolehTutup) ? "outline" : "default"} asChild>
            <Link href={urlPeriode(bulan, "rekap")}>Buka Rekap gaji</Link>
          </Button>
          {langkah > 0 && aksesTransfer && <Button variant={sedangTransfer ? "default" : "outline"} asChild>
            <Link href={tujuan}>Buka Pembayaran karyawan</Link>
          </Button>}
          {langkah === 0 && aksesAbsen && <Button variant="outline" asChild>
            <Link href={"/head-office/rekap-absen/?bulan=" + bulan.slice(0, 7) + "&tab=perlu-dicek"}>Buka Perlu dicek</Link>
          </Button>}
          {bolehTutup && <Button variant={langkah === 3 ? "default" : "outline"} onClick={() => aturBukaTutup(true)}>Tutup periode</Button>}
        </div>
      </div>
    </section>;
  return <>
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className={judulHalaman}>Periode gaji</h1>
        {data?.ditutup && <Status nilai="Ditutup" varian="Final" />}
      </div>
      <PilihBulan label="Bulan periode" nilai={bulan} opsi={opsiBulanKalender("1900-01", bulanKini)}
        ubah={(nilai) => pindah(nilai.slice(0, 7))} align="end" />
      <p className="col-span-full text-xs text-muted-foreground sm:text-sm">Absen {labelRentang(periode.bulan, periode.akhir)} · langkah gaji{" "}
        {labelRentang(periode.berikutnya, periode.tf2)}{data && " · " + formatNumber(data.orang.length) + " karyawan"}</p>
    </header>
    {bulanValid(riwayat) && <p role="status" className="rounded-lg border p-3">
      Periode {labelBulan(riwayat)} ditutup. <Link href={urlPeriode(riwayat + "-01")} className="text-primary underline">Buka riwayat</Link>
    </p>}
    {data && <>
      {aksi}
      <RingkasanPeriode data={data} aksesAbsen={aksesAbsen} aksesTransfer={aksesTransfer} batasBanding={batasBanding} />
    </>}
    {data && bolehTutup && <TutupPeriode data={data} buka={bukaTutup} ubah={aturBukaTutup} segarkan={segarkan}
      selesai={() => {
        aturBukaTutup(false);
        router.push(urlPeriode(periode.berikutnya) + "&ditutup=" + bulan.slice(0, 7));
      }} />}
  </>;
}
