import { useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { BadgeDollarSign, ChevronDown, ChevronRight, CircleAlert, Clock3, Users } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { formatNumber, formatRupiah } from "@ssn/domain";
import { bolehTutupGaji, langkahGaji, periodeGaji } from "../../../../../packages/domain/src/hrd/periode-gaji";
import { peranTransfer } from "../../../../../packages/domain/src/hrd/transfer-karyawan";
import { Stepper } from "../../_hrd/absensi/stepper";
import { alamatTransfer, statusPerOrang, urlPeriode, type PeriodeGajiTersaji } from "../../_hrd/gaji/data";
import { useAkses } from "../../masuk/sesi";
import { Popover, PopoverContent, PopoverTrigger } from "../../gaya/b/_ui/popover";
import { KartuRingkasHariIni } from "../../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { AksiKartuRingkas, TabelKartuRingkas } from "../../central-kitchen/_bersama/kartu-ringkas-bertab";
import { Status } from "../../central-kitchen/_bersama/status";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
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
  data: PeriodeGajiTersaji; aksesAbsen: boolean; aksesTransfer: boolean; batasBanding: string; children: ReactNode;
};
function RingkasanPeriode({ data, aksesAbsen, aksesTransfer, batasBanding, children }: RingkasanProps) {
  const bayar = data.orang.map((k) => statusPerOrang(data, k.id));
  const { perluDicek, absenKosong, fotoBelum, bandingMenunggu, izinMenunggu } = data.temuan;
  const b = data.bulan.slice(0, 7);
  const rekap = "/head-office/rekap-absen/?bulan=" + b;
  const belum = bayar.filter((t) => t.status === "menunggu").length;
  const temuan = [
    { nama: "Absen perlu dicek", jumlah: perluDicek, href: aksesAbsen ? rekap + "&tab=perlu-dicek" : null },
    { nama: "Absen kosong", jumlah: absenKosong, href: aksesAbsen ? rekap : null },
    { nama: "Foto belum dicek", jumlah: fotoBelum, href: aksesAbsen ? "/head-office/periksa-foto/?sejak=" + b + "-01" : null },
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
    { label: "Transfer karyawan", ket: "Pembayaran berstatus menunggu", satuan: "orang" },
    { label: "Data Karyawan", ket: "Otomatis Tidak tampil saat periode ditutup · pemulihan oleh HRD belum tersedia di Data Karyawan", satuan: "orang" },
  ];
  const jenisTemuan = temuan.filter((t) => t.jumlah).length;
  const adaAngka = data.orang.every((o) => o.nominal?.tf1 != null);
  const jumlahTf1 = data.orang.reduce((n, o) => n + (o.nominal?.tf1 ?? 0), 0);
  const jumlahDibayar = bayar.filter((t) => t.tf1?.status === "dibayar").length;
  const kartu = [
    { judul: "Total TF 1", nilai: jumlahTf1, format: adaAngka ? formatRupiah : () => "—", satuan: "", ikon: BadgeDollarSign,
      catatan: "Dibayar " + labelHari(periodeGaji(data.bulan).tf1) },
    { judul: "Karyawan dibayar", nilai: jumlahDibayar, format: data.bayar.length ? formatNumber : () => "—",
      satuan: "", ikon: Users, catatan: data.bayar.length ? "TF 1 · dari " + data.orang.length + " orang" : "Status TF belum tersedia" },
    { judul: "Ditahan", nilai: belum, format: data.bayar.length ? formatNumber : () => "—",
      satuan: "orang", ikon: Clock3, catatan: "Pembayaran menunggu" },
    { judul: "Temuan", nilai: jenisTemuan, format: formatNumber, satuan: "jenis",
      ikon: CircleAlert, catatan: "Tidak menahan langkah" },
  ];
  return <>
    <div className="grid min-w-0 grid-cols-2 gap-3 xl:grid-cols-4
      [&_[role=img]]:hidden [&_p.tabular-nums]:flex-wrap [&_p.tabular-nums]:whitespace-normal
      [&_p.tabular-nums]:wrap-anywhere max-sm:[&_p.tabular-nums]:text-lg">
      {kartu.map(({ judul, nilai, format, satuan, ikon: Ikon, catatan }) => <KartuRingkasHariIni
        key={judul} kunci={"periode-gaji:" + judul} nilai={nilai} formatNilai={format} satuan={satuan}
        judul={judul} ikon={<Ikon />} segmen={[]} diam selaluTerbuka>
        <span className="block text-xs text-muted-foreground">{catatan}</span>
      </KartuRingkasHariIni>)}
    </div>
    {children}
    <section aria-labelledby="temuan-periode" className="grid min-w-0 gap-3 rounded-xl border bg-card p-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="temuan-periode" className="flex items-center gap-2 font-semibold">
          Temuan <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{formatNumber(jenisTemuan)}</span>
        </h2>
        <p className="text-sm text-muted-foreground">Peringatan, tidak menahan langkah · dihitung ulang tiap dibuka</p>
      </header>
      <TabelKartuRingkas judul="Temuan periode" kolom={["Temuan", "Jumlah"]} kolomAngka={["Jumlah"]}
        rows={temuan.map(({ nama, jumlah, href }, i) => {
          const { label, ket, satuan } = sumber[i]!;
          return { id: nama, nama, tambahanNama: <TeksSel className="block max-w-32 text-xs text-muted-foreground md:max-w-80" bukaSaatDiketuk>{ket}</TeksSel>,
            sel: [jumlah === null ? "Belum tersedia"
              : <Status nilai={formatNumber(jumlah) + " " + satuan} varian={jumlah ? "Menunggu" : "Selesai"} />],
            aksi: href ? <AksiKartuRingkas href={href} label={"Buka sumber " + nama}>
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
  const [pilihPeriode, aturPilihPeriode] = useState(false);
  const riwayat = useSearchParams().get("ditutup");
  const peran = akses.status === "aktif" ? akses.peran : "";
  const aksesTransfer = peranTransfer(peran).baca;
  const aksesAbsen = peran !== "finance";
  const hari = hariIni();
  const bulanKini = hari.slice(0, 7);
  const tahun = bulan.slice(0, 4);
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
      penjelasan: "Banding absensi ditutup otomatis pada batas waktu periode ini." },
    { judul: "TF 1", keterangan: "Dibayar " + labelHari(periode.tf1),
      penjelasan: "Finance mengunggah bukti per karyawan di Transfer karyawan. Setelah dibayar, TF 1 dibekukan. Selisih dikoreksi lewat Potongan lain di Tunjangan/Penyesuaian." },
    { judul: "TF 2", keterangan: "Dibayar " + labelHari(periode.tf2) + " · Payslip terbit per orang",
      penjelasan: "Finance mengunggah bukti TF 2 per karyawan di Transfer karyawan. Payslip terbit setelah pembayaran tiap karyawan dicatat." },
    { judul: "Tutup periode · angka dikunci", keterangan: "Manual · disarankan sekitar " + labelHari(periode.anjuranTutup),
      penjelasan: "Owner, Manager, atau HRD dapat menutup periode dan mengunci angka." },
  ];
  const aktif = langkahIsi[langkah];
  const sedangTransfer = langkah === 1 || langkah === 2;
  function pindah(b: string) {
    aturPilihPeriode(false);
    router.replace(urlPeriode(b + "-01"));
  }
  const aksi = <section aria-label="Langkah aktif" className="flex min-w-0 flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-4">
      <div className="grid min-w-0 flex-1 basis-72 gap-2">
        {aktif && <p className="text-xs font-semibold uppercase text-primary">
          Langkah {langkah + 1} dari {langkahIsi.length} · sekarang
        </p>}
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-semibold">{aktif?.judul ?? "Riwayat periode"}{sedangTransfer && " · dibayar " +
            labelHari(langkah === 1 ? periode.tf1 : periode.tf2)}</h2>
          {sedangTransfer && <Status nilai="Menunggu · Finance" varian="Menunggu" />}
          {data?.ditutup && <Status nilai="Angka dikunci" varian="Final" />}
        </div>
        {aktif && <p className="text-sm text-muted-foreground">{aktif.penjelasan}</p>}
      </div>
      <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:[&>*]:flex-1">
        <Button variant={(sedangTransfer && aksesTransfer) || (langkah === 3 && bolehTutup) ? "outline" : "default"} asChild>
          <Link href={urlPeriode(bulan, "rekap")}>Buka Rekap gaji</Link>
        </Button>
        {langkah > 0 && aksesTransfer && <Button variant={sedangTransfer ? "default" : "outline"} asChild>
          <Link href={tujuan}>Buka Transfer karyawan</Link>
        </Button>}
        {langkah === 0 && aksesAbsen && <Button variant="outline" asChild>
          <Link href={"/head-office/rekap-absen/?bulan=" + bulan.slice(0, 7) + "&tab=perlu-dicek"}>Buka Perlu dicek</Link>
        </Button>}
        {bolehTutup && <Button variant={langkah === 3 ? "default" : "outline"} onClick={() => aturBukaTutup(true)}>Tutup periode</Button>}
      </div>
    </section>;
  return <>
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="grid gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className={judulHalaman}>Periode {labelBulan(bulan.slice(0, 7))}</h1>
          {data?.ditutup && <Status nilai="Ditutup" varian="Final" />}
        </div>
        <p className="text-sm text-muted-foreground">Absen {labelRentang(periode.bulan, periode.akhir)} · langkah gaji{" "}
          {labelRentang(periode.berikutnya, periode.tf2)}{data && " · " + formatNumber(data.orang.length) + " karyawan"}</p>
      </div>
      <Popover open={pilihPeriode} onOpenChange={aturPilihPeriode}>
        <PopoverTrigger render={<Button variant="outline">Periode lain <ChevronDown aria-hidden /></Button>} />
        <PopoverContent align="end" aria-label="Pilih periode gaji">
          <Pilihan label="Bulan periode" value={bulan.slice(0, 7)} ubah={pindah}
            opsi={Array.from({ length: 12 }, (_, i) => tahun + "-" + String(i + 1).padStart(2, "0"))
              .filter((b) => b <= bulanKini).reverse().map((b) => ({ value: b, label: labelBulan(b) }))} />
          <Pilihan label="Tahun periode" value={tahun}
            ubah={(t) => pindah(t === bulanKini.slice(0, 4) ? bulanKini : t + bulan.slice(4, 7))}
            opsi={Array.from({ length: Number(bulanKini.slice(0, 4)) - 1899 }, (_, i) => String(Number(bulanKini.slice(0, 4)) - i))
              .map((t) => ({ value: t, label: t }))} />
        </PopoverContent>
      </Popover>
    </header>
    {bulanValid(riwayat) && <p role="status" className="rounded-lg border p-3">
      Periode {labelBulan(riwayat)} ditutup. <Link href={urlPeriode(riwayat + "-01")} className="text-primary underline">Buka riwayat</Link>
    </p>}
    <Stepper langkah={langkahIsi} aktif={langkah} />
    {data ? <RingkasanPeriode data={data} aksesAbsen={aksesAbsen} aksesTransfer={aksesTransfer} batasBanding={batasBanding}>{aksi}</RingkasanPeriode> : aksi}
    {data && bolehTutup && <TutupPeriode data={data} buka={bukaTutup} ubah={aturBukaTutup} segarkan={segarkan}
      selesai={() => {
        aturBukaTutup(false);
        router.push(urlPeriode(periode.berikutnya) + "&ditutup=" + bulan.slice(0, 7));
      }} />}
  </>;
}
