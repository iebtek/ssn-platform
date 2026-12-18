"use client";

import { useEffect, useRef, useState } from "react";
import { db, type Peran } from "@ssn/db";
import { formatNumber } from "@ssn/domain";
import { idSesi } from "../../masuk/aktivitas-sesi";
import { hariIni } from "../../central-kitchen/_bersama/tanggal-ck";
import { alamatCheckPoint } from "../../gaya/workspaces";
import type { DaftarMaintenance } from "../maintenance/data";
import type { Pengajuan } from "../../outlet/pengajuan-saya/data";

const jalurTransfer = "/head-office/transfer-karyawan/";

export const kartuHO = [
  { id: "hrd", judul: "HRD", label: "Verifikasi", path: "/head-office/verifikasi-pengajuan/", query: "?status=menunggu",
    deskripsi: "Menunggu HRD", satuan: "pengajuan" },
  { id: "maintenance", judul: "Maintenance", label: "Buka laporan", path: "/head-office/maintenance/", query: "",
    deskripsi: "Perlu validasi", satuan: "laporan" },
  { id: "logistik", judul: "Logistik", label: "Pantau rute", path: alamatCheckPoint, query: "?tab=pantau",
    deskripsi: "Catatan rute hari ini", satuan: "outlet" },
  { id: "finance", judul: "Finance", label: "Buka pembayaran", path: jalurTransfer, query: "?tab=kompensasi",
    deskripsi: "Belum dibayar", satuan: "kompensasi" },
] as const;

type IdKartu = (typeof kartuHO)[number]["id"];
type Angka = { jumlah: number; total?: number; tanggal?: string };
type HasilKartu = Angka | "gagal";
type Hasil = { kunci: string; kartu: Partial<Record<IdKartu, HasilKartu>>; waktu?: number };
type DataRute = { tanggal: string; rute: { outlet: string[] }; catatan: { jenis: string; outlet_id: string }[] };
type Sesi = { access_token: string; user: { id: string } };

const kunciSesi = (sesi: Sesi | null) => sesi && (idSesi(sesi.access_token) ?? sesi.user.id);

async function bacaAngka(id: IdKartu, sesi: Sesi, signal: AbortSignal): Promise<Angka> {
  const client = db();
  function baca<T>(permintaan: {
    setHeader(name: string, value: string): { abortSignal(signal: AbortSignal): PromiseLike<{ data: unknown; error: unknown }> };
  }) {
    // Pertahankan sesi yang dipakai saat memeriksa izin, termasuk jika akun berganti sebelum fetch dimulai.
    return Promise.resolve(permintaan.setHeader("Authorization", "Bearer " + sesi.access_token).abortSignal(signal))
      .then(({ data, error }) => {
        if (error || data == null) throw new Error("Ringkasan belum bisa dimuat.");
        return data as T;
      });
  }
  switch (id) {
    case "hrd": {
      const data = await baca<Pick<Pengajuan, "status">[]>(client.rpc("hrd_m2_daftar", { data: {} }));
      return { jumlah: data.filter((ajuan) => ajuan.status === "Menunggu HRD").length };
    }
    case "maintenance": {
      const { laporan } = await baca<DaftarMaintenance>(client.rpc("hrd_daftar_maintenance"));
      return { jumlah: laporan.filter((item) => item.status === "Perlu validasi").length };
    }
    case "logistik": {
      const data = await baca<DataRute>(client.rpc("hrd_checkpoint_hari", { data: {} }));
      const tiba = new Set(data.catatan.filter((catatan) => catatan.jenis === "Tiba").map((catatan) => catatan.outlet_id));
      return { jumlah: data.rute.outlet.filter((outlet) => tiba.has(outlet)).length,
        total: data.rute.outlet.length, tanggal: data.tanggal };
    }
    case "finance": {
      const bulan = hariIni().slice(0, 7) + "-01";
      const data = await baca<{ dibayar_pada: string | null }[]>(
        client.rpc("hrd_p57_kompensasi", { data: { bulan } }),
      );
      return { jumlah: data.filter((tagihan) => !tagihan.dibayar_pada).length };
    }
  }
}

export function formatAngka({ jumlah, total }: Angka) {
  return formatNumber(jumlah) + (total === undefined ? "" : " / " + formatNumber(total));
}

export function useAngkaHO(peran: Peran, tujuan: ReadonlySet<string>) {
  const [sesi, setSesi] = useState<string | null>(null);
  const [hasil, setHasil] = useState<Hasil>({ kunci: "gagal", kartu: {} });
  const kunci = sesi && sesi + ":" + peran;
  const berjalan = useRef<AbortController>(null);

  useEffect(() => {
    let terakhir: string | null = null;
    const { data: { subscription } } = db().auth.onAuthStateChange((_, aktif) => {
      const berikutnya = kunciSesi(aktif);
      if (berikutnya === terakhir) return;
      terakhir = berikutnya;
      berjalan.current?.abort();
      setHasil({ kunci: "gagal", kartu: {} });
      setSesi(berikutnya);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const boleh = kartuHO.filter(({ path }) => tujuan.has(path));
    if (!boleh.length || !kunci) return;

    const controller = new AbortController();
    berjalan.current = controller;
    const kunciAktif = kunci;
    const { signal } = controller;
    async function muat() {
      const client = db();
      const { data } = await client.auth.getSession();
      const aktif = data.session;
      if (signal.aborted) return;
      if (!aktif || kunciSesi(aktif) !== sesi) {
        setHasil({ kunci: kunciAktif, kartu: Object.fromEntries(boleh.map(({ id }) => [id, "gagal"])) });
        return;
      }

      // PintuSesi memeriksa peran secara asinkron. Cocokkan akses dengan sesi yang akan dipakai membaca angka.
      const periksa = await client.rpc("peran_saya").setHeader("Authorization", "Bearer " + aktif.access_token)
        .abortSignal(signal);
      if (signal.aborted) return;
      if (periksa.error) throw periksa.error;
      if (periksa.data !== peran) throw new Error("Sesi dan peran berubah.");

      await Promise.all(boleh.map(async ({ id }) => {
        const nilai = await bacaAngka(id, aktif, signal).catch(() => "gagal" as const);
        if (signal.aborted) return;
        const waktu = nilai === "gagal" ? undefined : Date.now();
        setHasil((lama) => ({
          kunci: kunciAktif,
          kartu: { ...(lama?.kunci === kunci ? lama.kartu : {}), [id]: nilai },
          waktu: waktu ?? (lama?.kunci === kunci ? lama.waktu : undefined),
        }));
      }));
    }
    void muat().catch(() => {
      if (!signal.aborted) setHasil({ kunci, kartu: Object.fromEntries(boleh.map(({ id }) => [id, "gagal"])) });
    });
    return () => controller.abort();
  }, [kunci, peran, sesi, tujuan]);

  return hasil?.kunci === kunci || (kunci === null && hasil?.kunci === "gagal") ? hasil : undefined;
}
