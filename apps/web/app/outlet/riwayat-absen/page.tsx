"use client";

import { CalendarCheck, Clock3, FilePenLine, LockKeyhole, ShieldAlert, Timer } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState, type ComponentProps } from "react";
import { formatNumber } from "@ssn/domain";
import { AksesKomunikasi } from "../../_hrd/komunikasi-ui";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { KartuRingkasHariIni } from "../../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { judulHalaman, Status, TabelCK } from "../../central-kitchen/_bersama/tabel";
import { opsiBandingHari } from "../../../../../packages/domain/src/hrd/pengajuan";
import { angkaHari, riwayatAbsen, type BarisAbsen, type KalenderAbsen } from "./data";

const judul = "Riwayat absen";
const tanggalID = new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const bulanID = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
const bulanPendek = new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "UTC" });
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

function AksiBanding({ baris, hariIni }: { baris: BarisAbsen; hariIni: string }) {
  const rincian = opsiBandingHari(baris, hariIni)[0];
  if (!rincian) return null;
  if (baris.fase_banding === "lewat" || baris.fase_banding === "periode_tutup") {
    const label = baris.fase_banding === "lewat" ? "Lewat batas banding" : "Periode gaji sudah ditutup";
    return <span className="inline-flex items-center gap-1 text-xs text-muted-foreground" role="img" aria-label={label}
      title={label + " · " + batasWIB.format(new Date(baris.batas_banding)) + " WIB"}>
      <LockKeyhole className="size-4" aria-hidden /><span className="hidden md:inline">{label}</span>
    </span>;
  }
  const query = new URLSearchParams({ tanggal: baris.tanggal, dari: "riwayat", rincian });
  return <AksiBaris nama={labelTanggal(baris.tanggal)} jumlahMaks={1}
    tindakan={[{ nama: "Banding", ikon: FilePenLine, href: "/outlet/banding/?" + query }]} />;
}

function keteranganPeriode({ bulan, hari_ini }: KalenderAbsen) {
  const akhir = new Date(bulan + "-01T00:00:00Z");
  akhir.setUTCMonth(akhir.getUTCMonth() + 1, 0);
  const hariAkhir = hari_ini.startsWith(bulan) ? Number(hari_ini.slice(-2)) : akhir.getUTCDate();
  return "periode 1–" + hariAkhir + " " + bulanPendek.format(akhir);
}

function Ringkasan({ daftar, kalender, memuat }: {
  daftar: { baris: BarisAbsen; angka: AngkaHari }[];
  kalender?: KalenderAbsen;
  memuat: boolean;
}) {
  const total = daftar.reduce((r, { baris, angka: { hitungan } }) => {
    r.atribut += baris.atribut.length;
    if (!hitungan?.hadir) return r;
    r.hadir++;
    if (hitungan.menitTelat > 0) r.telat++;
    r.menitTelat += hitungan.menitTelat;
    r.hariLembur += hitungan.hariLembur;
    r.menitLembur += hitungan.menitLembur;
    r.menitDihitung += hitungan.jamDihitung * 60;
    return r;
  }, { hadir: 0, telat: 0, menitTelat: 0, hariLembur: 0, menitLembur: 0, atribut: 0, menitDihitung: 0 });
  const lemburHari = total.hariLembur > 0 || !daftar.some(({ baris }) => baris.jam?.mode_lembur === "per_jam");
  // Kalender dari server sudah diurutkan dari tanggal terbaru.
  const lemburTerakhir = daftar.find(({ angka: { hitungan } }) => hitungan?.hariLembur || hitungan?.menitLembur)?.baris;
  const atributTerakhir = daftar.find(({ baris }) => baris.atribut.length > 0)?.baris;
  const keteranganLembur = [
    lemburTerakhir && labelTanggal(lemburTerakhir.tanggal),
    lemburHari && total.menitLembur > 0 && formatNumber(total.menitLembur) + " mnt CK",
  ].filter(Boolean).join(" · ");
  const metrik = [
    { judul: "Hadir", ikon: CalendarCheck, nilai: total.hadir, satuan: "hari",
      keterangan: kalender && keteranganPeriode(kalender) },
    { judul: "Telat", ikon: Clock3, nilai: total.telat, satuan: "kali", keterangan: formatNumber(total.menitTelat) + " mnt seluruhnya" },
    { judul: "Lembur", ikon: Timer, nilai: lemburHari ? total.hariLembur : total.menitLembur, satuan: lemburHari ? "hari" : "mnt",
      keterangan: keteranganLembur },
    { judul: "Pelanggaran atribut", ikon: ShieldAlert, nilai: total.atribut, satuan: "kali",
      keterangan: atributTerakhir && <span className="whitespace-normal">
        {labelTanggal(atributTerakhir.tanggal)} · {atributTerakhir.atribut.join(", ")}
      </span> },
    { judul: "Total jam", ikon: Clock3, nilai: Math.round(total.menitDihitung), satuan: "", formatNilai: durasi, keterangan: "yang sudah dihitung" },
  ];
  return <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 [&>*:last-child]:col-span-2" aria-label="Ringkasan absensi">
    {metrik.map(({ judul, ikon: Ikon, keterangan, ...isi }) => <KartuRingkasHariIni key={judul} kunci={"riwayat-absen:" + judul}
      judul={judul} ikon={<Ikon />} memuat={memuat} diam segmen={[]} keterangan={isi.nilai > 0 ? keterangan : undefined} {...isi} />)}
  </div>;
}

function Riwayat() {
  const query = useSearchParams();
  const parameterBulan = query.get("bulan") ?? "";
  const [bulan, setBulan] = useState(/^\d{4}-(0[1-9]|1[0-2])$/.test(parameterBulan) ? parameterBulan : "");
  const [page, setPage] = useState(1);
  const [pilihanBulan, setPilihanBulan] = useState<string[]>([]);
  const [nomor] = useState(() => query.get("terkirim"));
  useEffect(() => {
    if (nomor === null) return;
    const alamat = new URL(window.location.href);
    if (!alamat.searchParams.has("terkirim")) return;
    alamat.searchParams.delete("terkirim");
    window.history.replaceState(null, "", alamat);
  }, [nomor]);
  const ambil = useCallback(() => riwayatAbsen(bulan || undefined), [bulan]);
  const data = useMuatDaftar(ambil);
  const kalender = data.data;
  // Simpan opsi saat pengguna memilih, supaya pilihan tetap tersedia selama kalender dimuat.
  const bulanTersedia = kalender?.pilihan_bulan ?? pilihanBulan;
  const opsiBulan = useMemo(() => bulanTersedia.map((value) => ({
    value, label: bulanID.format(new Date(value + "-01T00:00:00Z")),
  })), [bulanTersedia]);
  const daftar = (kalender?.baris ?? []).map((baris) => ({ baris, angka: angkaHari(baris) }));
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <h1 className={judulHalaman}>{judul}</h1>
    {nomor && /^BD-\d{8}-\d{3,}$/.test(nomor) && <PesanInduk>Banding terkirim · {nomor}</PesanInduk>}
    <Ringkasan daftar={daftar} kalender={kalender} memuat={data.menyegarkan && !kalender} />
    <TabelCK judul={judul} kolom={["Tanggal", "Status", "Masuk", "Pulang", "Jam aktual", "Atribut"]} kolomAngka={["Jam aktual"]}
      kosong={{ judul: "Belum ada riwayat absen", catatan: "Riwayat absen pada periode ini akan muncul di sini.",
        reset: !!bulan && bulan !== bulanTersedia[0] && (() => { setBulan(""); setPage(1); }) }}
      aksi page={page} setPage={setPage} memuat={data.menyegarkan}
      toolbar={<Pilihan label="Periode" value={bulan || kalender?.bulan || bulanTersedia[0] || ""} className="w-auto"
        disabled={!bulanTersedia.length} ubah={(pilihan) => {
          if (!bulanTersedia.includes(pilihan)) return;
          setPilihanBulan(bulanTersedia);
          setPage(1);
          setBulan(pilihan);
        }}
        opsi={opsiBulan} />}
      pesan={data.galat && <GalatMuat galat={data.galat} coba={() => { if (bulan) setBulan(""); else data.muat(); }} />}
      rows={daftar.map(({ baris, angka }) => {
        const aktual = angka.hitungan?.menitAktual;
        return { id: baris.tanggal,
          sel: [labelTanggal(baris.tanggal), <Status key="status" {...statusHari(baris, angka)} />,
            jamTampil(baris.masuk), jamTampil(baris.pulang), aktual == null ? "—" : durasi(aktual),
            baris.atribut.length ? baris.atribut.join(", ") : "—"],
          aksi: kalender && <AksiBanding baris={baris} hariIni={kalender.hari_ini} />,
        };
      })} />
  </section>;
}

export default function Page() {
  return <AksesKomunikasi peran={["crew"]}><Suspense><Riwayat /></Suspense></AksesKomunikasi>;
}
