import Image from "next/image";
import { Clock } from "lucide-react";
import { formatNamaOrang, formatNumber } from "@ssn/domain";
import { Card, CardTitle } from "@ssn/ui/components/card";
import { labelHari, labelMenit } from "../../head-office/periksa-foto/data";
import { labelBulan } from "../../head-office/rekap-absen/data";
import { TabelKartuRingkas } from "../../central-kitchen/_bersama/kartu-ringkas-bertab";
import { Status } from "../../central-kitchen/_bersama/status";
import { rupiahGaji, type HasilPegawai } from "./data";
import type { IsiPayslip } from "../../../../../packages/domain/src/hrd/payslip";
import { periodeGaji } from "../../../../../packages/domain/src/hrd/periode-gaji";
import type { HasilGajiBulanan } from "../../../../../packages/domain/src/hrd/rumus-gaji";

export const waktuTerbit = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta",
});
const hariCetak = new Intl.DateTimeFormat("id-ID", {
  weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta",
});

const statusSkema: Record<HasilGajiBulanan["skema"], string> = {
  normal: "Normal", probation: "Probation", resign_baik_baik: "Resign baik-baik", dikeluarkan: "Dikeluarkan",
  resign_mendadak_tanpa_hak: "Resign mendadak tanpa hak",
  resign_mendadak_sampai_sebulan: "Resign mendadak, sampai 1 bulan",
  resign_mendadak_lebih_sebulan: "Resign mendadak, lebih 1 bulan",
};

type Baris = [label: string, nilai: number, keterangan?: string];

// Tarif hanya ditampilkan bila angka beku habis dibagi; tidak pernah membaca tarif sekarang.
function kali(nominal: number, jumlah: number, satuan: string) {
  const tarif = nominal / jumlah;
  return formatNumber(jumlah) + " " + satuan + (jumlah >= 1 && tarif > 0 && Number.isInteger(tarif) ? " × " + rupiahGaji(tarif) : "");
}

function Label({ teks }: { teks: string }) {
  return <span className="rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap text-foreground">{teks}</span>;
}

function Judul({ teks, catatan }: { teks: string; catatan?: string }) {
  return <div className="flex flex-wrap items-baseline justify-between gap-x-2">
    <h3 data-kapital className="text-sm font-bold tracking-wide text-primary uppercase">{teks}</h3>
    {catatan && <small className="text-xs text-muted-foreground">{catatan}</small>}
  </div>;
}

function Isian({ label, nilai }: { label: string; nilai: string }) {
  return <div className="min-w-0">
    <dt className="text-xs text-muted-foreground">{label}</dt>
    <dd className="font-semibold break-words">{nilai}</dd>
  </div>;
}

function BagianTransfer({ tahap, baris, total, tanggal, beku, catatan }: {
  tahap: number; baris: Baris[]; total: number | null; tanggal?: string | null; beku?: boolean; catatan?: string;
}) {
  return <section className="grid gap-2 px-4 pt-4 @lg:px-5">
    <Judul teks={"Transfer " + tahap} catatan={tanggal ? "dibayar " + labelHari(tanggal) + " " + tanggal.slice(0, 4) : undefined} />
    {beku && <p className="text-sm text-muted-foreground">Nominal transfer sudah dibekukan.</p>}
    {!beku && <dl className="text-sm">
      {baris.filter(([, nilai]) => nilai !== 0).map(([label, nilai, keterangan]) =>
        <div key={label} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 border-t border-dashed py-2">
          <dt className="min-w-0 font-medium">{label}
            {keterangan && <span className="block text-xs font-normal break-words text-muted-foreground">{keterangan}</span>}</dt>
          <dd className={"self-center text-right font-semibold whitespace-nowrap tabular-nums " +
            (nilai < 0 ? "text-primary" : "text-success-foreground")}>{(nilai > 0 ? "+" : "") + rupiahGaji(nilai)}</dd>
        </div>)}
    </dl>}
    {total !== null && <div className="rounded-lg bg-primary/5 px-3 py-2">
      <dl className="flex justify-between gap-2 font-bold tabular-nums">
        <dt>{"Total transfer " + tahap}</dt><dd className="text-right">{rupiahGaji(total)}</dd>
      </dl>
      {!beku && catatan && <p className="text-xs text-muted-foreground">{catatan}</p>}
    </div>}
  </section>;
}

export function FormatPayslip({ orang, bulan, terbit, revisi, terbitPada }: {
  orang: HasilPegawai & Partial<IsiPayslip>; bulan: string; terbit: boolean; revisi?: number; terbitPada?: string;
}) {
  const c = orang.hasil?.komponen;
  const nominal = orang.nominalTercatat ?? c;
  const rincianTf1 = orang.rincianTf1Beku?.tf1 === nominal?.tf1 ? orang.rincianTf1Beku ?? c : c;
  const rincianTf1Berubah = orang.tf1Dibekukan && nominal?.tf1 !== rincianTf1?.tf1;
  const ck = (orang.mode ?? (orang.outlet_id === "00" ? "CK" : "Outlet")) === "CK";
  const mode = "Mode " + (ck ? "CK" : "Outlet");
  // Slip yang terbit sebelum P58-B tidak punya rincianSlip: jangan dihitung ulang, tampilkan yang tersimpan.
  const slip = orang.rincianSlip;
  const aturan = slip && slip.aturanTelat.pengali > 1 ? slip.aturanTelat : undefined;
  let ketTelat = "";
  if (c) {
    const denda = slip?.telat.flatMap((t) => t.denda ? [t.denda] : []) ?? [];
    const berlipat = !!aturan && c.kejadianTelat > aturan.lebihDari;
    ketTelat = formatNumber(c.kejadianTelat) + " kali";
    if (denda.length && denda.reduce((a, b) => a + b, 0) * (berlipat ? aturan.pengali : 1) === c.dendaTelat) {
      ketTelat += " · " + denda.map(rupiahGaji).join(" + ") + (!aturan ? "" : berlipat
        ? " · ×" + aturan.pengali + " (lebih dari " + aturan.lebihDari + " kali)"
        : " · tidak ×" + aturan.pengali + " (maks. " + aturan.lebihDari + " kali)");
    }
  }
  // Slip terbit hanya menyebut tanggal yang tercatat; draf menampilkan jadwal.
  const jadwal = terbit ? { tf1: orang.tanggalTf1, tf2: orang.tanggalTf2 } : periodeGaji(bulan);
  const tanggalPita = [jadwal.tf1 && "TF 1 " + labelHari(jadwal.tf1), jadwal.tf2 && "TF 2 " + labelHari(jadwal.tf2)]
    .filter(Boolean).join(" · ");

  // shrink-0: overflow-hidden membuat kartu boleh digencet induk flex sampai terpotong.
  return <Card role="region" aria-label="Format gaji" data-merek="seblak" className="@container min-w-0 shrink-0 gap-0 overflow-hidden py-0">
    <section>
      {terbit ? <div className="flex items-center justify-between gap-3 p-4 @lg:px-5">
        <Image src="/brand/logo.png" alt="Seblak Ngambek" width={920} height={470} unoptimized loading="eager"
          className="h-auto w-20 shrink-0 @lg:w-26" />
        <div className="grid min-w-0 justify-items-end gap-1 text-right">
          <CardTitle className="text-base font-extrabold text-primary @lg:text-lg">SLIP GAJI KARYAWAN</CardTitle>
          <p className="text-xs text-muted-foreground italic">Dokumen rahasia · tidak untuk disebarluaskan</p>
          <Label teks={mode} />
        </div>
      </div> : <div className="flex flex-wrap items-center gap-2 border-b bg-muted px-4 py-3 text-sm text-muted-foreground @lg:px-5">
        <Clock className="size-4 shrink-0" aria-hidden />
        <b className="min-w-44 flex-1">Draf perhitungan · belum terbit · tidak terlihat karyawan</b>
        <Label teks={mode} />
      </div>}
      <div className={"flex flex-wrap justify-between gap-x-3 px-4 py-2 font-semibold @lg:px-5 " +
        (terbit ? "bg-primary text-primary-foreground" : "border-b")}>
        <p data-periode>{"Periode gaji " + labelBulan(bulan.slice(0, 7)) + (revisi && revisi > 1 ? " · Revisi " + (revisi - 1) : "")}</p>
        {tanggalPita && <p className="text-sm font-medium">{tanggalPita}</p>}
      </div>
    </section>
    <section className="border-b px-4 py-4 @lg:px-5">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 @lg:grid-cols-3">
        <Isian label="Nama" nilai={formatNamaOrang(orang.nama)} />
        <Isian label="ID" nilai={orang.id} />
        <Isian label="Outlet" nilai={orang.outlet} />
        <Isian label="Jabatan" nilai={orang.jabatan} />
        {orang.hasil && <Isian label="Status gaji" nilai={statusSkema[orang.hasil.skema]} />}
        {!!slip?.jamKerja.length && <Isian label="Jam kerja" nilai={slip.jamKerja.join(", ")} />}
      </dl>
    </section>
    {c && rincianTf1 ? <>
      <section className="grid gap-2 px-4 pt-4 @lg:px-5">
        <Judul teks="Kehadiran" />
        <dl className="grid grid-cols-2 gap-2 @lg:grid-cols-4">
          {[["Hari hadir", formatNumber(c.hadir) + " hari"], ["Jam dibayar", formatNumber(c.jamReguler) + " jam"],
            ["Telat didenda", formatNumber(c.kejadianTelat) + " kali"],
            ck ? ["Jam lembur", labelMenit(c.menitLemburCK)] : ["Hari lembur", formatNumber(c.hariLembur) + " hari"],
          ].map(([label, nilai]) => <div key={label} className="rounded-lg bg-muted px-3 py-2">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-lg font-bold tabular-nums">{nilai}</dd>
          </div>)}
        </dl>
      </section>
      <BagianTransfer tahap={1} tanggal={orang.tanggalTf1} total={nominal?.tf1 ?? null} beku={rincianTf1Berubah}
        catatan={rincianTf1.tf1 !== rincianTf1.gajiPokokBersih ? (rincianTf1 === c && c.fraksiTf1 > 0 && c.fraksiTf1 < 1
          ? formatNumber(Math.round(c.fraksiTf1 * 100)) + "% dari" : "Dari") + " gaji pokok bersih " +
          rupiahGaji(rincianTf1.gajiPokokBersih) : undefined}
        baris={[
          ["Gaji pokok", rincianTf1.gajiBruto,
            rincianTf1.gajiBruto === c.gajiBruto ? kali(c.gajiBruto, c.jamReguler, "jam") : undefined],
          ["Potongan denda telat", -rincianTf1.dendaTelat, rincianTf1.dendaTelat === c.dendaTelat ? ketTelat : undefined],
          // Di atas 5 pelanggaran tarifnya berlipat, jadi pembagian tidak lagi berarti.
          ["Potongan denda atribut", -rincianTf1.dendaAtribut,
            rincianTf1.dendaAtribut !== c.dendaAtribut ? undefined : c.kejadianAtribut <= 5
              ? kali(c.dendaAtribut, c.kejadianAtribut, "pelanggaran") : formatNumber(c.kejadianAtribut) + " pelanggaran"],
        ]} />
      <BagianTransfer tahap={2} tanggal={orang.tanggalTf2} total={nominal?.tf2 ?? null} baris={[
        ["Sisa gaji pokok", c.sisaGajiPokok],
        ["Transport", c.transport, kali(c.transport, c.hadir, "hari")],
        ["Uang makan", c.makan, kali(c.makan, c.hadir, "hari")],
        [orang.hasil?.labelTunjangan || "Tunjangan jabatan", c.tunjanganJabatan, orang.jabatan],
        ["Tunjangan lembur", c.tunjanganLembur, !ck ? kali(c.tunjanganLembur, c.hariLembur, "hari")
          : labelMenit(c.menitLemburCK) + (!c.hariLembur && c.menitLemburCK >= 60 &&
            Number.isInteger(c.tunjanganLembur * 60 / c.menitLemburCK)
            ? " × " + rupiahGaji(c.tunjanganLembur * 60 / c.menitLemburCK) + " per jam" : "")],
        ["Setor tunai", c.setorTunai], ["Reward Checkpoint", c.rewardCheckpoint], ["Tunjangan loyalitas", c.loyalitas],
        // Satu catatan HRD untuk Bonus dan Potongan lain.
        ["Bonus / penyesuaian", c.bonus, slip?.catatan], ["Koreksi banding TF 2", orang.koreksiTf2 ?? 0],
        ["Potongan selisih stok", -c.selisihStok, slip?.selisihDibagi ? "dibagi tim outlet sesuai hari masuk" : undefined],
        ["Potongan lain", -c.potonganLain, slip?.catatan],
      ]} />
      <section className="px-4 pt-4 @lg:px-5">
        <dl className="grid items-center gap-x-3 rounded-xl bg-primary px-4 py-3 text-primary-foreground @lg:grid-cols-[minmax(0,1fr)_auto]">
          <dt data-kapital className="text-sm font-bold tracking-wide uppercase">Total gaji diterima</dt>
          <dd className="text-2xl font-bold tabular-nums @lg:col-start-2 @lg:row-span-2 @lg:row-start-1">{rupiahGaji(nominal?.total)}</dd>
          {nominal?.tf1 != null && nominal.tf2 != null &&
            <dd className="text-xs">{"TF 1 " + rupiahGaji(nominal.tf1) + " + TF 2 " + rupiahGaji(nominal.tf2)}</dd>}
        </dl>
      </section>
      {!!(slip?.telat ?? orang.terlambat).length && <section data-payslip-keterlambatan
        className="grid min-w-0 gap-2 px-4 pt-4 @lg:px-5">
        <Judul teks="Rincian keterlambatan" catatan={aturan &&
          "lebih dari " + aturan.lebihDari + " kali sebulan = semua denda ×" + aturan.pengali} />
        <TabelKartuRingkas judul="Rincian keterlambatan" kolomAngka={["Telat", "Denda"]}
          kolom={slip ? ["Tanggal", "Status", "Jam masuk", "Telat", "Denda"] : ["Tanggal", "Telat"]}
          rows={slip ? slip.telat.map((t) => ({ id: t.tanggal, nama: labelHari(t.tanggal), sel: [
            <Status key="status" {...t.dibatalkan ? { nilai: "Dibatalkan banding", varian: "Sudah keluar" as const }
              : t.denda ? { nilai: "Dikenakan", varian: "Menipis" as const }
              : { nilai: "Tanpa denda", varian: "Belum diisi" as const }} />,
            t.masuk ?? "—", formatNumber(t.menit) + " mnt", rupiahGaji(t.denda),
          ] })) : orang.terlambat.map((h) => ({ id: h.tanggal, nama: labelHari(h.tanggal), sel: [formatNumber(h.menit) + " mnt"] }))} />
      </section>}
    </> : <section className="grid gap-3 px-4 pt-4 @lg:px-5">
      <p className="rounded-lg border p-3 text-sm">{orang.alasan ?? "Perhitungan belum tersedia"}.</p>
      {nominal && <dl className="grid grid-cols-3 gap-2">
        <Isian label="TF 1" nilai={rupiahGaji(nominal.tf1)} />
        <Isian label="TF 2" nilai={rupiahGaji(nominal.tf2)} />
        <Isian label="Total" nilai={rupiahGaji(nominal.total)} />
      </dl>}
    </section>}
    {terbit ? <footer className="px-4 py-4 text-xs text-muted-foreground @lg:px-5">
      {(terbitPada ? "Terbit " + waktuTerbit.format(new Date(terbitPada)) + " WIB · " : "") +
        "Dicetak " + hariCetak.format(new Date()) + " · pertanyaan soal slip ke HRD lewat Pengajuan › Banding."}
    </footer> : <div className="pb-4" />}
  </Card>;
}
