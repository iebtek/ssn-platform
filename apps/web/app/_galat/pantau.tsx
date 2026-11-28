"use client";

import { Component, useEffect, type ReactNode } from "react";
import { db, pantauGalatCK, type Peran } from "@ssn/db";

type Laporan = {
  galat: unknown;
  asal: "browser" | "react" | "ck";
  level?: "warning";
};

let lapor: ((laporan: Laporan) => void) | undefined;
let galatAwal: Error | undefined;

function MulaiPantau({ dsn, release }: { dsn: string; release?: string }) {
  useEffect(() => {
    let hidup = true;
    let id: string | undefined;
    let peran: Peran | null = null;
    let perubahan = 0;
    let siapPeran: Promise<unknown> | undefined;
    let sdk: ReturnType<typeof muat> | undefined;
    let waktuPutus: number | undefined;
    const sudah = new WeakSet<Error>();

    function muat() {
      return import("./sentry").then((modul) => modul.mulaiSentry(dsn, release));
    }

    function kirim({ galat, asal, level }: Laporan) {
      const error = galat instanceof Error ? galat
        : new Error(typeof galat === "string" ? galat : "Galat tanpa pesan");
      if (sudah.has(error)) return;
      sudah.add(error);
      void (sdk ??= muat()).then(async (tangkap) => {
        await siapPeran;
        if (!hidup) return;
        tangkap(error, {
          level,
          user: id ? { id } : undefined,
          tags: { asal, peran: peran ?? undefined },
        });
      }).catch(() => {});
    }

    lapor = kirim;
    const errorBrowser = (e: ErrorEvent) => kirim({ galat: e.error ?? e.message, asal: "browser" });
    const janjiDitolak = (e: PromiseRejectionEvent) => kirim({ galat: e.reason, asal: "browser" });
    window.addEventListener("error", errorBrowser);
    window.addEventListener("unhandledrejection", janjiDitolak);
    const berhentiPantau = pantauGalatCK(({ operasi, status }) => {
      if (!status) {
        const kini = Date.now();
        if (waktuPutus !== undefined && kini - waktuPutus < 5 * 60 * 1000) return;
        waktuPutus = kini;
      }
      const galat = new Error(status ? "Permintaan CK gagal · " + operasi + " · HTTP " + status : "Koneksi CK terputus");
      kirim({ galat, asal: "ck", level: status ? undefined : "warning" });
    });

    let unsubscribe: (() => void) | undefined;
    try {
      const client = db();
      const { data: { subscription } } = client.auth.onAuthStateChange((_event, sesi) => {
        const pengguna = sesi?.user.id;
        if (id === pengguna) return;
        id = pengguna;
        peran = null;
        const giliran = ++perubahan;
        siapPeran = pengguna ? new Promise<void>((selesai) => {
          setTimeout(() => {
            if (!hidup || giliran !== perubahan) return selesai();
            void Promise.resolve(client.rpc("peran_saya")).then(({ data }) => {
              if (hidup && giliran === perubahan) peran = data;
            }).finally(selesai).catch(() => {});
          }, 0);
        }) : undefined;
      });
      unsubscribe = () => subscription.unsubscribe();
    } catch {
      // Halaman publik juga dapat dipantau ketika Supabase belum dikonfigurasi.
    }
    if (galatAwal) {
      kirim({ galat: galatAwal, asal: "react" });
      galatAwal = undefined;
    }

    return () => {
      hidup = false;
      unsubscribe?.();
      berhentiPantau();
      window.removeEventListener("error", errorBrowser);
      window.removeEventListener("unhandledrejection", janjiDitolak);
      if (lapor === kirim) lapor = undefined;
    };
  }, [dsn, release]);
  return null;
}

class BatasGalat extends Component<{ children: ReactNode }, { gagal: boolean }> {
  state = { gagal: false };

  static getDerivedStateFromError() {
    return { gagal: true };
  }

  componentDidCatch(galat: Error) {
    if (lapor) lapor({ galat, asal: "react" });
    else galatAwal = galat;
  }

  render() {
    if (!this.state.gagal) return this.props.children;
    return (
      <main className="mx-auto max-w-lg space-y-3 p-6">
        <h1 className="text-xl font-semibold">Halaman gagal dibuka</h1>
        <p role="alert">Muat ulang halaman untuk mencoba lagi.</p>
        <button type="button" className="rounded-md border px-4 py-2" onClick={() => location.reload()}>
          Muat ulang
        </button>
      </main>
    );
  }
}

export function PantauGalat({ dsn, release, children }: {
  dsn: string;
  release?: string;
  children: ReactNode;
}) {
  if (!dsn) return children;
  return (
    <>
      <MulaiPantau dsn={dsn} release={release} />
      <BatasGalat>{children}</BatasGalat>
    </>
  );
}
