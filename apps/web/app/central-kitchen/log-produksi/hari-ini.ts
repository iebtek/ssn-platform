"use client";

import { useEffect, useEffectEvent } from "react";
import { ambilBeranda, selisihHari } from "../beranda/data";
import { useMuatDaftar } from "../_bersama/muat";
import { segarkanCacheDaftar } from "../_bersama/cache-ck";
import { daftarRencana, kunciKatalogProduksi, logPadaTanggal, muatKatalog, resepProduksi } from "./data";
import { susunProduksiHariIni } from "./ringkasan-harian";
import { hariIni, statusLog, tahapLog } from "./sesi";

export const jarakSegarProduksi = 15 * 60_000;
const pukul = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
export const jamProduksi = (ms: number) => pukul.format(ms);

async function ambilProduksiHariIni() {
  const hari = hariIni();
  const [beranda, rencana, log, katalog] = await Promise.all([
    ambilBeranda(), daftarRencana(hari), logPadaTanggal(hari), segarkanCacheDaftar(kunciKatalogProduksi, muatKatalog),
  ]);
  // Tanggal server menghindari campuran hari saat permintaan melintasi tengah malam WIB.
  const [rencanaHari, logHari] = hari === beranda.hari ? [rencana, log]
    : await Promise.all([daftarRencana(beranda.hari), logPadaTanggal(beranda.hari)]);
  const barisRencanaHari = rencanaHari.filter((r) => r.status === "Aktif" || r.status === "Selesai").flatMap((r) => r.baris);
  const nama = (id: string) => katalog.barang[id]?.nama ?? katalog.versi.find((r) => r.produk_id === id)?.nama ?? "—";
  return {
    hari: beranda.hari, waktu: Date.now(),
    ...susunProduksiHariIni(barisRencanaHari, logHari.flatMap((l) => {
      const asli = statusLog(l);
      const resep = resepProduksi(katalog, l.produk, l.versiId);
      const status = tahapLog(l, resep?.jenis);
      // Log tersimpan tidak pernah Belum dicatat/Dimasak; syarat ini menyempitkan tipe.
      if (status === "Belum dicatat" || status === "Dimasak") return [];
      return [{ id: l.id, nomor: l.nomor ?? "—", produk: l.produk, rencanaId: l.rencanaId, status, batch: l.masak.batch,
        bisaPacking: (asli === "Dimasak" || asli === "Dipacking") && resep?.jenis === "Produk" && (l.sisa ?? 0) > 0 }];
    }), nama),
    sisa: beranda.produksi.belumDikemas.map((b) => {
      const versi = katalog.versi.find((r) => nama(r.produk_id) === b.nama);
      return { ...b, umur: selisihHari(b.tanggal, beranda.hari), bisaPacking: versi?.jenis !== "Sub Produk" };
    }),
  };
}

export type ProduksiHariIni = Awaited<ReturnType<typeof ambilProduksiHariIni>>;

export function useProduksiHariIni() {
  const hasil = useMuatDaftar(ambilProduksiHariIni, "produksi:hari-ini");
  const segarkan = useEffectEvent(hasil.segarkan);
  const waktu = hasil.data?.waktu;
  useEffect(() => {
    const timer = window.setInterval(() => segarkan(), jarakSegarProduksi);
    return () => window.clearInterval(timer);
  }, [waktu]);
  return hasil;
}
