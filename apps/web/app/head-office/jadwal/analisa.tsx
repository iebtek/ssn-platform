"use client";

import Link from "next/link";
import { Settings2, Users } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { formatNumber } from "@ssn/domain";
import { Status } from "../../central-kitchen/_bersama/status";
import { KartuRingkasHariIni } from "../../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { TabelKartuRingkas } from "../../central-kitchen/_bersama/kartu-ringkas-bertab";
import { bulanAcuanJadwal, kebutuhanPadaTanggal, kebutuhanPerHari } from "../../../../../packages/domain/src/hrd/kebutuhan-jadwal";
import { hitungJadwal, indeksHariJadwal, statusPerbandinganJadwal, type AnggotaJadwal, type pekanDrafJadwal } from "../../../../../packages/domain/src/hrd/jadwal";
import type { AturanKebutuhan } from "../pengaturan-jadwal/data";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { tanggalJadwal, type bacaOmzetDraf } from "./data";

const kolom = ["Hari", "Status", "Rata-rata omzet", "Kebutuhan", "Terjadwal", "Acuan omzet", "Cakupan"];
const kolomAngka = kolom.slice(2, 5);
const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
const bulanID = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
export const labelBulanJadwal = (bulan: string) => bulanID.format(new Date(bulan.slice(0, 7) + "-01T00:00:00Z"));

export function bandingkanJadwal(
  pekan: ReturnType<typeof pekanDrafJadwal>,
  omzet: Awaited<ReturnType<typeof bacaOmzetDraf>>,
  aturan: AturanKebutuhan | undefined,
  outlet: string,
) {
  const perBulan = new Map(omzet.map(({ bulan, data }) => {
    const tanggalMerah = data?.tanggal_merah.map((baris) => baris.tanggal) ?? [];
    const hari = data ? kebutuhanPerHari({
      bulanTarget: bulan, outlet: [outlet], omzet: data.omzet, abaikan: data.abaikan,
      tanggalMerah, tangga: aturan?.tangga ?? [],
    })[0]?.hari ?? [] : [];
    return [bulan, { hari, tanggalMerah, gagal: !data }];
  }));
  const hari = pekan.map((baris) => {
    const bulan = baris.tanggal.slice(0, 7) + "-01";
    const data = perBulan.get(bulan);
    return {
      ...baris, bulan, gagal: data?.gagal ?? false,
      rataOmzet: data?.hari[indeksHariJadwal(baris.tanggal)]?.rataOmzet ?? null,
      merah: data?.tanggalMerah.includes(baris.tanggal) ?? false,
      butuh: data && aturan ? kebutuhanPadaTanggal({
        tanggal: baris.tanggal, hari: data.hari, tanggalMerah: data.tanggalMerah,
        tangga: aturan.tangga, pengali: aturan.pengali_merah,
      }) : null,
    };
  });
  const bulanAcuan = [...new Set(hari.filter((baris) => baris.rataOmzet !== null).map((baris) => baris.bulan))]
    .sort().map(bulanAcuanJadwal);
  return { hari, butuh: hari.map((baris) => baris.butuh), bulanAcuan };
}

export function AnalisaJadwal({ outlet, anggota, analisa, memuat, aturanGagal, bulanGagal, bolehBukaOmzet }: {
  outlet: string;
  anggota: AnggotaJadwal[];
  analisa: ReturnType<typeof bandingkanJadwal>;
  memuat: boolean;
  aturanGagal: boolean;
  bulanGagal: boolean;
  bolehBukaOmzet: boolean;
}) {
  const { aktif, terjadwal, ideal } = hitungJadwal(anggota, analisa.butuh);
  const hari = analisa.hari.map((baris, i) => {
    const jumlah = terjadwal[i];
    const perbandingan = statusPerbandinganJadwal(jumlah, baris.butuh);
    const status = perbandingan ?? (baris.gagal ? "Omzet gagal dimuat"
      : aturanGagal ? "Aturan belum tersedia" : baris.rataOmzet === null ? "Omzet belum tersedia" : "Belum dapat dibandingkan");
    return { ...baris, jumlah, status, perbandingan };
  });
  const jumlahHari = (status: string) => hari.filter((baris) => baris.status === status).length;
  const dibandingkan = hari.filter((baris) => baris.perbandingan !== null).length;
  const { bulanAcuan } = analisa;
  const keterangan = bulanAcuan.length
    ? "Acuan omzet " + bulanAcuan.map(labelBulanJadwal).join(" dan ")
    : memuat ? undefined : bulanGagal ? "Omzet acuan belum berhasil dimuat" : "Belum ada data omzet pada periode ini.";

  const bukaOmzet = !memuat && !bulanGagal && !bulanAcuan.length && bolehBukaOmzet;

  return <KartuRingkasHariIni kunci={"p49-analisa-" + outlet} judul="Analisa kebutuhan tim"
    ikon={<Users aria-hidden />}
    keterangan={keterangan && <span className="whitespace-normal">{keterangan}</span>}
    keteranganBolehTurun={bulanAcuan.length !== 1}
    memuat={memuat} nilai={aktif} satuan="orang aktif"
    aksi={bukaOmzet && <Button asChild size="sm" className="w-full lg:w-auto">
      <Link href="/head-office/pengaturan-jadwal/?tab=omzet"><Settings2 aria-hidden />Buka Omzet Majoo</Link>
    </Button>}
    tambahanLegenda={<span>{dibandingkan} dari {hari.length} hari dibandingkan
      {ideal !== null && " · Ideal " + formatNumber(ideal) + " orang untuk 5 hari kerja"}</span>}
    segmen={dibandingkan ? [
      { label: "Kurang", jumlah: jumlahHari("Kurang"), warna: "destructive" },
      { label: "Pas", jumlah: jumlahHari("Pas"), warna: "success" },
      { label: "Lebih", jumlah: jumlahHari("Lebih"), warna: "warning" },
    ] : []}>
    <TabelKartuRingkas judul="Kebutuhan tim" kolom={kolom} kolomAngka={kolomAngka} kolomStatusHP="Status"
      rows={hari.map((baris) => ({ id: baris.tanggal, nama: baris.hari,
        tambahanNama: <span className="block text-xs text-muted-foreground">{tanggalJadwal(baris.tanggal)}{baris.merah && " · Tanggal merah"}</span>,
        sel: [
          <Status key="status" nilai={baris.status} varian={baris.status === "Kurang" ? "Minus"
            : baris.status === "Lebih" ? "Menunggu" : baris.status === "Pas" ? "Aktif" : "Nonaktif"} />,
          baris.rataOmzet === null ? "—" : rupiah.format(baris.rataOmzet), baris.butuh === null ? "—" : formatNumber(baris.butuh),
          formatNumber(baris.jumlah),
          baris.rataOmzet === null ? "—" : <TeksSel key="acuan" bukaSaatDiketuk>{labelBulanJadwal(bulanAcuanJadwal(baris.bulan))}</TeksSel>,
          baris.diLuarDraf ? "Hanya simulasi" : "Jika disimpan",
        ],
      }))} />
  </KartuRingkasHariIni>;
}
