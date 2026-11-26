"use client";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { db, LoginBelumDisiapkan } from "@ssn/db";
import { WorkspaceShell } from "../gaya/workspace-shell";

import { AksesContext, tujuan, type Akses } from "./sesi";

function kembali() {
  const path = sessionStorage.getItem(tujuan) ?? "/";
  sessionStorage.removeItem(tujuan);
  const url = new URL(path, location.origin);
  location.replace(url.origin === location.origin && url.pathname !== "/masuk/" ? url.href : "/");
}

export function Pintu({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const login = pathname === "/masuk/" || pathname === "/masuk";
  const [akses, setAkses] = useState<Akses>({ status: "memeriksa" });

  useEffect(() => {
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
    if (error && !login) {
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
    if (error) history.replaceState({ ...history.state, ssnMasuk: callbackStatus }, "", location.pathname);
    const saved = history.state?.ssnMasuk;
    const callback = saved === "belum" || saved === "dicabut" || saved === "gagal" ? saved : null;
    let checking = false;
    async function periksa() {
      if (checking) return;
      checking = true;
      try {
        const client = db();
        const { data, error: sessionError } = await client.auth.getSession();
        if (!alive) return;
        if (sessionError) throw sessionError;
        if (!data.session || callback) {
          if (!login) {
            sessionStorage.setItem(tujuan, location.pathname + location.search + location.hash);
            location.replace("/masuk/");
          } else {
            setAkses({ status: callback ?? "masuk" });
          }
          return;
        }
        const { data: peran, error: roleError } = await client.rpc("peran_saya");
        if (!alive) return;
        if (roleError) throw roleError;
        if (!peran) {
          if (!login) location.replace("/masuk/");
          else setAkses({ status: "dicabut" });
        } else if (login) {
          kembali();
        } else {
          setAkses({ status: "aktif", nama: data.session.user.user_metadata.full_name || "Pengguna", peran });
        }
      } catch (error) {
        if (alive) {
          if (!login) {
            sessionStorage.setItem(tujuan, location.pathname + location.search);
            location.replace("/masuk/");
          } else setAkses({ status: error instanceof LoginBelumDisiapkan ? "konfigurasi" : "gagal" });
        }
      } finally {
        checking = false;
      }
    }
    try {
      const { data } = db().auth.onAuthStateChange(() => {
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
      unsubscribe?.();
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [login]);

  let content: ReactNode = (
    <main aria-label="Memeriksa sesi" aria-busy="true" className="min-h-dvh animate-pulse bg-muted/30" />
  );
  if (login && akses.status !== "aktif" && akses.status !== "memeriksa") content = children;
  if (!login && akses.status === "aktif") content = <WorkspaceShell>{children}</WorkspaceShell>;
  return <AksesContext.Provider value={akses}>{content}</AksesContext.Provider>;
}
