"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { areaPeran, centralKitchen, menuItems, menuPath } from "../../gaya/workspaces";
import { useAkses } from "../../masuk/sesi";
import styles from "./muat.module.css";

type Koneksi = EventTarget & { saveData?: boolean; effectiveType?: string };
const prioritas = ["Rencana Produksi", "Log Produksi", "Penjualan", "Inventori Stok", "Acuan Produksi", "Harga Produk"];
const jedaRute = 350;

export function SiapkanKodeMenuCK() {
  const router = useRouter();
  const akses = useAkses();
  const peran = akses.status === "aktif" ? akses.peran : undefined;

  useEffect(() => {
    const ck = areaPeran(peran).find(({ slug }) => slug === centralKitchen.slug);
    if (!ck) return;
    const menu = menuItems(ck, false).filter(({ group }) => !group.legacy);
    const berikutnya = [...new Set([
      ...prioritas.flatMap((nama) => menu.filter((i) => i.name === nama).map((i) => i.path)),
      menuPath(ck, ck.home),
      ...menu.map(({ path }) => path),
    ])];
    const koneksi = (navigator as Navigator & { connection?: Koneksi }).connection;
    const boleh = () => !document.hidden && navigator.onLine && !koneksi?.saveData &&
      koneksi?.effectiveType !== "slow-2g" && koneksi?.effectiveType !== "2g";
    let timer: number | undefined;
    let idle: number | undefined;
    function jadwalkan(jeda: number) {
      if (!boleh() || document.readyState !== "complete" || !berikutnya.length || timer !== undefined || idle !== undefined) return;
      timer = window.setTimeout(() => {
        timer = undefined;
        if (window.requestIdleCallback) idle = window.requestIdleCallback(muat);
        else muat();
      }, jeda);
    }
    function muat() {
      idle = undefined;
      if (!boleh()) return;
      const utama = document.querySelector("main");
      if (!utama?.querySelector("h1") || utama.querySelector('[aria-busy="true"], .' + styles.jalur)) {
        jadwalkan(jedaRute);
        return;
      }
      const sekarang = location.pathname.replace(/\/?$/, "/");
      while (berikutnya[0] === sekarang) berikutnya.shift();
      const rute = berikutnya.shift();
      // Rute statis menyiapkan kode dan payload navigasi. Efek layar dan RPC baru berjalan setelah dibuka.
      if (rute) router.prefetch(rute);
      jadwalkan(jedaRute);
    }
    const mulai = () => jadwalkan(jedaRute);
    window.addEventListener("load", mulai);
    window.addEventListener("online", mulai);
    document.addEventListener("visibilitychange", mulai);
    koneksi?.addEventListener("change", mulai);
    mulai();
    return () => {
      window.removeEventListener("load", mulai);
      window.removeEventListener("online", mulai);
      document.removeEventListener("visibilitychange", mulai);
      koneksi?.removeEventListener("change", mulai);
      window.clearTimeout(timer);
      if (idle !== undefined) window.cancelIdleCallback(idle);
    };
  }, [peran, router]);

  return null;
}
