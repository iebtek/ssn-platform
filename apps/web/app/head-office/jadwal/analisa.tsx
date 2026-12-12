"use client";

import { Users } from "lucide-react";
import { formatNumber } from "@ssn/domain";
import { Status } from "../../central-kitchen/_bersama/status";
import { KartuRingkasHariIni } from "../../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { TabelKartuRingkas } from "../../central-kitchen/_bersama/kartu-ringkas-bertab";
import { HARI_JADWAL, bulanAcuanJadwal, kebutuhanPadaTanggal, kebutuhanPerHari } from "../../../../../packages/domain/src/hrd/kebutuhan-jadwal";
import { hitungJadwal, indeksHariJadwal, type AnggotaJadwal } from "../../../../../packages/domain/src/hrd/jadwal";
import { type bacaDukunganJadwal } from "./data";

const kolom = ["Hari", "Status", "Rata-rata omzet", "Butuh", "Terjadwal"];
const kolomAngka = kolom.slice(2);
const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
const bulanID = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });

export function bandingkanJadwal(dukungan: Awaited<ReturnType<typeof bacaDukunganJadwal>> | undefined, outlet: string) {
  if (!dukungan) return;
  const { pekan, acuan, aturan } = dukungan;
  const perBulan = new Map(acuan.map((data) => {
    const tanggalMerah = data.tanggal_merah.map((baris) => baris.tanggal);
    const hari = kebutuhanPerHari({
      bulanTarget: data.bulan, outlet: [outlet], omzet: data.omzet, abaikan: data.abaikan,
      tanggalMerah, tangga: aturan.tangga,
    })[0]?.hari ?? [];
    return [data.bulan, { hari, tanggalMerah }];
  }));
  const hari = pekan.map((tanggal) => {
    const bulan = tanggal.slice(0, 7) + "-01";
    const data = perBulan.get(bulan);
    const rataOmzet = data?.hari[indeksHariJadwal(tanggal)]?.rataOmzet ?? null;
    return {
      rataOmzet, bulan, merah: data?.tanggalMerah.includes(tanggal) ?? false,
      butuh: data ? kebutuhanPadaTanggal({
        tanggal, hari: data.hari, tanggalMerah: data.tanggalMerah,
        tangga: aturan.tangga, pengali: aturan.pengali_merah,
      }) : null,
    };
  });
  const bulanAcuan = [...new Set(hari.filter((baris) => baris.rataOmzet !== null).map((baris) => baris.bulan))]
    .sort().map(bulanAcuanJadwal);
  if (!bulanAcuan.length) return;
  return { hari, butuh: hari.map((baris) => baris.butuh), bulanAcuan };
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
      merah: analisa?.hari[i]?.merah };
  });
  const jumlahHari = (banding: string) => hari.filter((baris) => baris.banding === banding).length;
  const keterangan = analisa ? "Acuan omzet " + analisa.bulanAcuan.map((bulan) => bulanID.format(new Date(bulan + "-01T00:00:00Z"))).join(" dan ")
    : memuat ? undefined : "Belum ada data omzet";
  return <KartuRingkasHariIni kunci={"p49-analisa-" + outlet} judul="Analisa kebutuhan tim"
    ikon={<Users aria-hidden />} keterangan={keterangan} keteranganBolehTurun={Boolean(analisa && analisa.bulanAcuan.length > 1)} memuat={memuat} nilai={aktif} satuan="orang aktif"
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
