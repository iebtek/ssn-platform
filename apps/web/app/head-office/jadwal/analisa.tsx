"use client";

import { Users } from "lucide-react";
import { formatNumber } from "@ssn/domain";
import { Status } from "../../central-kitchen/_bersama/status";
import { KartuRingkasHariIni } from "../../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { TabelKartuRingkas } from "../../central-kitchen/_bersama/kartu-ringkas-bertab";
import { HARI_JADWAL, bulanAcuanJadwal, kebutuhanPadaTanggal, kebutuhanPerHari } from "../../../../../packages/domain/src/hrd/kebutuhan-jadwal";
import { hitungJadwal, type AnggotaJadwal } from "../../../../../packages/domain/src/hrd/jadwal";
import { type bacaDukunganJadwal } from "./data";

const kolom = ["Hari", "Status", "Rata-rata omzet", "Butuh", "Terjadwal"];
const kolomAngka = kolom.slice(2);
const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
const bulanID = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });

export function bandingkanJadwal(dukungan: Awaited<ReturnType<typeof bacaDukunganJadwal>> | undefined, outlet: string) {
  const { bulan, pekan, acuan, aturan } = dukungan ?? {};
  if (!acuan || !aturan || !bulan || !pekan) return;
  const hari = kebutuhanPerHari({
    bulanTarget: bulan, outlet: [outlet], omzet: acuan.omzet, abaikan: acuan.abaikan,
    tanggalMerah: acuan.tanggal_merah.map((baris) => baris.tanggal), tangga: aturan.tangga,
  })[0]?.hari;
  if (!hari?.some((baris) => baris.rataOmzet !== null)) return;
  const tanggalMerah = dukungan?.tanggalMerah.map((baris) => baris.tanggal) ?? [];
  const butuh = pekan.map((tanggal) => kebutuhanPadaTanggal({
    tanggal, hari, tanggalMerah, tangga: aturan.tangga, pengali: aturan.pengali_merah,
  }));
  return { hari, butuh, bulan, pekan, tanggalMerah };
}

export function AnalisaJadwal({ outlet, anggota, analisa, memuat }: {
  outlet: string;
  anggota: AnggotaJadwal[];
  analisa: ReturnType<typeof bandingkanJadwal>;
  memuat: boolean;
}) {
  const { aktif, terjadwal, ideal } = hitungJadwal(anggota, analisa?.butuh ?? []);
  const hari = HARI_JADWAL.map((label, i) => {
    const perlu = analisa?.butuh[i] ?? null;
    const jumlah = terjadwal[i];
    const banding = perlu === null ? "Belum ada data" : jumlah < perlu ? "Kurang" : jumlah > perlu ? "Lebih" : "Pas";
    return { label, perlu, jumlah, banding, omzet: analisa?.hari[i]?.rataOmzet,
      merah: analisa?.tanggalMerah.includes(analisa.pekan[i]) };
  });
  const jumlahHari = (banding: string) => hari.filter((baris) => baris.banding === banding).length;
  const keterangan = analisa ? "Acuan omzet " + bulanID.format(new Date(bulanAcuanJadwal(analisa.bulan) + "-01T00:00:00Z"))
    : memuat ? undefined : "Belum ada data omzet";
  return <KartuRingkasHariIni kunci={"p49-analisa-" + outlet} judul="Analisa kebutuhan tim"
    ikon={<Users aria-hidden />} keterangan={keterangan} memuat={memuat} nilai={aktif} satuan="orang aktif"
    tambahanLegenda={ideal === null ? undefined : <span>Ideal {formatNumber(ideal)} orang · 5 hari kerja</span>}
    segmen={[
      { label: "Kurang", jumlah: jumlahHari("Kurang"), warna: "destructive" },
      { label: "Pas", jumlah: jumlahHari("Pas"), warna: "success" },
      { label: "Lebih", jumlah: jumlahHari("Lebih"), warna: "warning" },
    ]}>
    {analisa && <TabelKartuRingkas judul="Kebutuhan tim" kolom={kolom} kolomAngka={kolomAngka} kolomStatusHP="Status"
      rows={hari.map((baris) => ({ id: baris.label, nama: baris.label,
        tambahanNama: baris.merah ? <span className="ml-1 text-xs text-muted-foreground">Tanggal merah</span> : undefined,
        sel: [
          <Status key="status" nilai={baris.banding} varian={baris.banding === "Kurang" ? "Minus"
            : baris.banding === "Lebih" ? "Menunggu" : baris.banding === "Pas" ? "Aktif" : "Nonaktif"} />,
          baris.omzet == null ? "—" : rupiah.format(baris.omzet), baris.perlu == null ? "—" : formatNumber(baris.perlu),
          formatNumber(baris.jumlah),
        ],
      }))} />}
  </KartuRingkasHariIni>;
}
