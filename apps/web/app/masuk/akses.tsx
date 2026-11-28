"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { db, galatKoneksiCK, LoginBelumDisiapkan, type Peran } from "@ssn/db";
import Link from "next/link";
import { areaPeran, centralKitchen, menuItems, menuPath, outlet, type Workspace } from "../gaya/workspaces";
import { WorkspaceShell } from "../_kerangka/workspace-shell";
import { WorkspaceShell as KerangkaPrototipe } from "../gaya/workspace-shell";
import { GalatMuat } from "../central-kitchen/_bersama/muat";

import { AksesContext, tujuan, type Akses } from "./sesi";

function areaHalaman(areas: Workspace[], pathname: string) {
  const path = pathname.endsWith("/") ? pathname : pathname + "/";
  if (path === "/gaya/" || path === "/gaya/b/") return areas.find((a) => a.slug === centralKitchen.slug);
  return areas.find((a) => menuPath(a, a.home) === path || menuItems(a).some((i) => i.path === path));
}

const semuaArea = areaPeran("owner");

function galatSementara(error: unknown) {
  if (!(error instanceof Error)) return false;
  return error.name === "AuthRetryableFetchError" ||
    error.name === "AbortError" ||
    error.name === "TimeoutError" ||
    error.message === galatKoneksiCK ||
    ("status" in error && typeof error.status === "number" && error.status >= 500 && error.status < 600);
}

function kembali(peran: Peran) {
  const areas = areaPeran(peran);
  const pertama = areas[1] ?? outlet;
  let href = menuPath(pertama, pertama.home);
  const path = sessionStorage.getItem(tujuan);
  sessionStorage.removeItem(tujuan);
  if (path?.startsWith("/") && URL.canParse(path, location.origin)) {
    const url = new URL(path, location.origin);
    if (url.origin === location.origin && areaHalaman(areas, url.pathname)) href = url.href;
  }
  location.replace(href);
}

export function Pintu({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/privasi/" || pathname === "/privasi") return children;
  return <PintuSesi pathname={pathname}>{children}</PintuSesi>;
}

function PintuSesi({ children, pathname }: { children: ReactNode; pathname: string }) {
  const login = pathname === "/masuk/" || pathname === "/masuk";
  const dikenal = areaHalaman(semuaArea, pathname);
  const hilang = !login && pathname !== "/" && !dikenal;
  const publikTanpaAkar = dikenal?.slug === outlet.slug || hilang;
  const publik = pathname === "/" || publikTanpaAkar;
  const [akses, setAkses] = useState<Akses | { status: "galat-periksa" }>({ status: "memeriksa" });
  const cobaLagi = useRef<(() => void) | null>(null);

  useEffect(() => {
    // Dokumen 404 statis juga memuat pintu ini. Pertahankan hasil OAuth sampai SDK membacanya.
    if (location.pathname !== "/masuk/" && /^\/+masuk(?:\/|,|%2c)*$/i.test(location.pathname)) {
      location.replace("/masuk/" + location.search + location.hash);
      return;
    }
    let alive = true;
    let unsubscribe: (() => void) | undefined;
    const params = [new URLSearchParams(location.search), new URLSearchParams(location.hash.slice(1))];
    const error = params.find((p) => p.has("error") || p.has("error_description") || p.has("error_code"));
    const message = error?.get("error_description") ?? "";
    const callbackStatus = message.includes("BELUM_DIUNDANG")
      ? "belum"
      : message.includes("AKSES_DICABUT")
        ? "dicabut"
        : "gagal";
    if (error && !login && !hilang) {
      location.replace(
        "/masuk/?error=access_denied&error_description=" +
          (callbackStatus === "belum"
            ? "BELUM_DIUNDANG"
            : callbackStatus === "dicabut"
              ? "AKSES_DICABUT"
              : "GAGAL"),
      );
      return;
    }
    // Simpan hanya kategori galat selama halaman hidup, termasuk saat efek React dijalankan ulang.
    if (error && !hilang) history.replaceState({ ...history.state, ssnMasuk: callbackStatus }, "", location.pathname);
    const saved = history.state?.ssnMasuk;
    const callback = saved === "belum" || saved === "dicabut" || saved === "gagal" ? saved : null;
    let checking = false;
    function keMasuk() {
      alive = false;
      sessionStorage.setItem(tujuan, location.pathname + location.search + location.hash);
      location.replace("/masuk/");
    }
    async function periksa() {
      if (!alive || checking) return;
      checking = true;
      try {
        const client = db();
        const { data, error: sessionError } = await client.auth.getSession();
        if (!alive) return;
        if (sessionError) throw sessionError;
        if (!data.session || callback) {
          if (publik && !callback) {
            setAkses({ status: "masuk" });
          } else if (!login) {
            keMasuk();
          } else {
            setAkses({ status: callback ?? "masuk" });
          }
          return;
        }
        const { data: peran, error: roleError, status } = await client.rpc("peran_saya");
        if (!alive) return;
        if (roleError) {
          // PostgREST memakai status 0 ketika fetch gagal sebelum ada respons HTTP.
          if (status === 0 || (status >= 500 && status < 600)) {
            throw new Error(galatKoneksiCK, { cause: roleError });
          }
          throw roleError;
        }
        if (!peran) {
          if (hilang) setAkses({ status: "masuk" });
          else if (!login) location.replace("/masuk/");
          else setAkses({ status: "dicabut" });
        } else if (login) {
          alive = false;
          kembali(peran);
        } else {
          setAkses({ status: "aktif", nama: data.session.user.user_metadata.full_name || "Pengguna", peran });
        }
      } catch (error) {
        if (!alive) return;
        if (login && callback) {
          setAkses({ status: callback });
        } else if (galatSementara(error)) {
          setAkses((sebelumnya) => sebelumnya.status === "aktif" ? sebelumnya : { status: "galat-periksa" });
        } else if (login) {
          setAkses({ status: error instanceof LoginBelumDisiapkan ? "konfigurasi" : "gagal" });
        } else if (publikTanpaAkar) {
          setAkses({ status: "masuk" });
        } else {
          keMasuk();
        }
      } finally {
        checking = false;
      }
    }
    cobaLagi.current = () => { void periksa(); };
    try {
      const { data } = db().auth.onAuthStateChange((event) => {
        if (event === "INITIAL_SESSION") return; // Sudah diperiksa saat efek dimulai.
        // Tunggu callback Auth melepas kunci sesi sebelum meminta peran.
        setTimeout(() => {
          if (alive) void periksa();
        }, 0);
      });
      unsubscribe = () => data.subscription.unsubscribe();
    } catch {
      /* periksa menampilkan kesalahan konfigurasi */
    }
    void periksa();
    const refresh = () => {
      if (!document.hidden) void periksa();
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    const timer = window.setInterval(refresh, 60_000);
    return () => {
      alive = false;
      cobaLagi.current = null;
      unsubscribe?.();
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [login, publik, publikTanpaAkar, hilang]);

  let content: ReactNode = (
    <main aria-label="Memeriksa sesi" aria-busy="true" className="min-h-dvh animate-pulse bg-muted/30" />
  );
  if (login && akses.status !== "aktif" && akses.status !== "memeriksa") content = children;
  const areas = areaPeran(akses.status === "aktif" ? akses.peran : undefined);
  const pertama = areas[1] ?? outlet;
  const awal = menuPath(pertama, pertama.home);
  useEffect(() => {
    if (pathname === "/" && (akses.status === "aktif" || akses.status === "masuk")) location.replace(awal);
  }, [pathname, akses.status, awal]);
  if (akses.status === "galat-periksa") {
    return (
      <main className="grid min-h-dvh place-items-center bg-background p-4">
        <section className="w-full max-w-lg space-y-4">
          <h1 className="text-2xl font-semibold">Akses belum berhasil diperiksa</h1>
          <GalatMuat galat={galatKoneksiCK} coba={() => cobaLagi.current?.()} />
        </section>
      </main>
    );
  }
  if (!login && pathname !== "/" && (akses.status === "aktif" || (publik && akses.status === "masuk"))) {
    const area = areaHalaman(areas, pathname);
    const Kerangka = /^\/gaya(?:\/|$)/.test(pathname) ? KerangkaPrototipe : WorkspaceShell;
    content = hilang ? (
      <main className="grid min-h-dvh place-content-center gap-3 bg-background p-4 text-center">
        <p className="text-sm text-muted-foreground">404</p>
        <h1 className="text-2xl font-semibold">Halaman tidak ditemukan</h1>
        <Link href={awal} className="underline">
          Kembali ke {pertama.name}
        </Link>
      </main>
    ) : (
      <Kerangka space={area ?? pertama} areas={areas}>
        {area ? (
          children
        ) : (
          <section className="space-y-3">
            <h1 className="text-2xl font-semibold">Halaman ini bukan untuk peranmu</h1>
            <Link href={awal} className="underline">
              Kembali ke {pertama.name}
            </Link>
          </section>
        )}
      </Kerangka>
    );
  }
  return <AksesContext.Provider value={akses}>{content}</AksesContext.Provider>;
}
