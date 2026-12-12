import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BadgeDollarSign, CircleAlert, Clock3, Users } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { formatNumber, formatRupiah } from "@ssn/domain";
import { bolehTutupGaji, langkahGaji, periodeGaji } from "../../../../../packages/domain/src/hrd/periode-gaji";
import { Stepper } from "../../_hrd/absensi/stepper";
import { JudulGaji } from "../../_hrd/gaji/bagian";
import { alamatTransfer, statusPerOrang, urlPeriode, type PeriodeGajiTersaji } from "../../_hrd/gaji/data";
import { useAkses } from "../../masuk/sesi";
import { KartuRingkasHariIni } from "../../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { AksiKartuRingkas, TabelKartuRingkas } from "../../central-kitchen/_bersama/kartu-ringkas-bertab";
import { Status } from "../../central-kitchen/_bersama/status";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { hariIni } from "../../central-kitchen/_bersama/tanggal-ck";
import { labelHari } from "../periksa-foto/data";
import { labelBulan } from "../rekap-absen/data";

type RingkasanProps = { data: PeriodeGajiTersaji; aksesAbsen: boolean; children: ReactNode };
export function RingkasanPeriode({ data, aksesAbsen, children }: RingkasanProps) {
  const bayar = data.orang.map((k) => statusPerOrang(data, k.id));
  const { perluDicek, absenKosong, fotoBelum, bandingMenunggu, izinMenunggu } = data.temuan;
  const b = data.bulan.slice(0, 7);
  const rekap = "/head-office/rekap-absen/?bulan=" + b;
  const belum = bayar.filter((t) => t.status === "menunggu").length;
  const temuan = [
    { nama: "Absen perlu dicek", jumlah: perluDicek, href: aksesAbsen ? rekap + "&tab=perlu-dicek" : null },
    { nama: "Absen kosong", jumlah: absenKosong, href: aksesAbsen ? rekap : null },
    { nama: "Foto belum dicek", jumlah: fotoBelum, href: aksesAbsen ? "/head-office/periksa-foto/?sejak=" + b + "-01" : null },
    { nama: "Banding menunggu", jumlah: bandingMenunggu, href: aksesAbsen ? "/head-office/verifikasi-pengajuan/?jenis=banding&bulan=" + b : null },
    { nama: "Izin menunggu", jumlah: izinMenunggu, href: aksesAbsen ? "/head-office/verifikasi-pengajuan/?jenis=izin&bulan=" + b : null },
    { nama: "Pembayaran menunggu", jumlah: data.bayar.length ? belum : null, href: "/head-office/transfer-karyawan/?bulan=" + b },
    { nama: "Karyawan tanpa absen", jumlah: data.tidakTampil.length, href: aksesAbsen ? "/head-office/data-karyawan/" : null },
  ];
  const adaAngka = data.orang.every((o) => o.nominal !== null);
  const jumlahTf1 = data.orang.reduce((n, o) => n + (o.nominal?.tf1 ?? 0), 0);
  const jumlahDibayar = bayar.filter((t) => t.tf1?.status === "dibayar").length;
  const kartu = [
    { judul: "Total TF 1", nilai: jumlahTf1, format: adaAngka ? formatRupiah : () => "—", satuan: "", ikon: BadgeDollarSign,
      catatan: labelHari(periodeGaji(data.bulan).tf1) },
    { judul: "Karyawan dibayar", nilai: jumlahDibayar, format: data.bayar.length ? formatNumber : () => "—",
      satuan: "", ikon: Users, catatan: data.bayar.length ? "TF 1 · dari " + data.orang.length + " orang" : "Status TF belum tersedia" },
    { judul: "Ditahan", nilai: belum, format: data.bayar.length ? formatNumber : () => "—",
      satuan: "orang", ikon: Clock3, catatan: "Pembayaran menunggu" },
    { judul: "Temuan", nilai: temuan.filter((t) => t.jumlah).length, format: formatNumber, satuan: "jenis",
      ikon: CircleAlert, catatan: "Peringatan sebelum membayar" },
  ];
  return <>
    <div className="grid min-w-0 grid-cols-2 gap-3 xl:grid-cols-4">
      {kartu.map(({ judul, nilai, format, satuan, ikon: Ikon, catatan }) => <KartuRingkasHariIni
        key={judul} kunci={"periode-gaji:" + judul} nilai={nilai} formatNilai={format} satuan={satuan}
        judul={judul} keterangan={catatan} ikon={<Ikon />} segmen={[]} diam />)}
    </div>
    {children}
    <section aria-label="Temuan" className="grid min-w-0 gap-2">
      <h2 className="font-semibold">Temuan</h2>
      <TabelKartuRingkas judul="Temuan periode" kolom={["Temuan", "Jumlah"]} kolomAngka={["Jumlah"]}
        rows={temuan.map(({ nama, jumlah, href }) => ({ id: nama, nama,
          sel: [jumlah === null ? "Belum tersedia" : formatNumber(jumlah)],
          aksi: href ? <AksiKartuRingkas href={href} label={"Buka sumber " + nama}>Buka</AksiKartuRingkas> : undefined }))} />
    </section>
  </>;
}

export function Periode({ bulan, data }: { bulan: string; data?: PeriodeGajiTersaji }) {
  const router = useRouter();
  const akses = useAkses();
  const peran = akses.status === "aktif" ? akses.peran : "";
  const aksesAbsen = peran !== "finance";
  const hari = hariIni();
  const bulanKini = hari.slice(0, 7);
  const tahun = bulan.slice(0, 4);
  const periode = periodeGaji(bulan);
  const semuaDibayar = (tahap: 1 | 2) => !!data?.orang.length && data.orang.every((o) =>
    data.bayar.some((t) => t.karyawan_id === o.id && t.tahap === tahap && t.status === "dibayar"));
  const langkah = langkahGaji(periode, new Date(), !!data?.ditutup, semuaDibayar(1), semuaDibayar(2));
  const bolehTutup = !!data && bolehTutupGaji(peran, periode, hari, !!data.ditutup);
  const tujuan = alamatTransfer + "?bulan=" + bulan.slice(0, 7) + "&tahap=" + (langkah === 2 ? "2" : "1");
  const langkahIsi = [
    { judul: "Batas banding", keterangan: labelHari(periode.batasBanding.slice(0, 10)) + " · 23.59 WIB" },
    { judul: "TF 1", keterangan: labelHari(periode.tf1) },
    { judul: "TF 2", keterangan: labelHari(periode.tf2) + " · Payslip terbit per orang" },
    { judul: "Tutup periode", keterangan: "Manual · disarankan sekitar " + labelHari(periode.anjuranTutup) },
  ];
  function pindah(b: string) { router.replace(urlPeriode(b + "-01")); }
  const aksi = <section className="grid min-w-0 gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-semibold">{langkahIsi[langkah]?.judul ?? "Riwayat periode"}</h2>
        {data?.ditutup && <Status nilai="Angka dikunci" varian="Final" />}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button asChild><Link href={urlPeriode(bulan, "rekap")}>Buka Rekap gaji</Link></Button>
        {langkah > 0 && <Button variant="outline" asChild><Link href={tujuan}>Buka Transfer karyawan</Link></Button>}
        {langkah === 0 && aksesAbsen && <Button variant="outline" asChild>
          <Link href={"/head-office/rekap-absen/?bulan=" + bulan.slice(0, 7) + "&tab=perlu-dicek"}>Buka Perlu dicek</Link>
        </Button>}
        {bolehTutup && <Button variant="outline" disabled>Tutup periode</Button>}
      </div>
    </section>;
  return <>
    <JudulGaji judul="Periode gaji" bulan={bulan} status={data?.ditutup ? "Ditutup" : undefined} />
    <div className="flex flex-wrap gap-2">
      <Pilihan label="Bulan periode" className="w-auto" value={bulan.slice(0, 7)} ubah={pindah}
        opsi={Array.from({ length: 12 }, (_, i) => tahun + "-" + String(i + 1).padStart(2, "0"))
          .filter((b) => b <= bulanKini).reverse().map((b) => ({ value: b, label: labelBulan(b) }))} />
      <Pilihan label="Tahun periode" className="w-auto" value={tahun}
        ubah={(t) => pindah(t === bulanKini.slice(0, 4) ? bulanKini : t + bulan.slice(4, 7))}
        opsi={Array.from({ length: Number(bulanKini.slice(0, 4)) - 1899 }, (_, i) => String(Number(bulanKini.slice(0, 4)) - i))
          .map((t) => ({ value: t, label: t }))} />
    </div>
    <Stepper langkah={langkahIsi} aktif={langkah} />
    {data ? <RingkasanPeriode data={data} aksesAbsen={aksesAbsen}>{aksi}</RingkasanPeriode> : aksi}
  </>;
}
