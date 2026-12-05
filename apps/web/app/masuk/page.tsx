"use client";
import Link from "next/link";
import { useState } from "react";
import Image from "next/image";
import panel from "./panel-merek.module.css";
import { db, masukGoogle, LoginBelumDisiapkan } from "@ssn/db";
import { Button } from "@ssn/ui/components/button";
import { TooltipProvider } from "@ssn/ui/components/tooltip";
import { ThemeToggle } from "../gaya/theme-toggle";
import { tujuanDaftar, useAkses } from "./sesi";

const pesan = {
  "sesi-berakhir": "Sesi berakhir karena tidak dipakai 24 jam. Silakan masuk lagi.",
  belum: "Akun Google ini belum diundang. Minta HRD mengundangmu.",
  dicabut: "Akses kamu sudah dicabut",
  konfigurasi: "Login Google belum disiapkan di lingkungan ini. Hubungi PM.",
  gagal: "Gagal masuk. Coba lagi atau hubungi HRD.",
};
export default function Masuk() {
  const akses = useAkses();
  const [galat, setGalat] = useState<"konfigurasi" | "gagal" | null>(null);
  const [busy, setBusy] = useState(false);
  const pesanAkun = akses.status !== "sesi-berakhir" || !!galat;
  const message = galat ? pesan[galat] : pesan[akses.status as keyof typeof pesan];
  async function masuk(daftar = false) {
    setBusy(true);
    try {
      const auth = db().auth;
      if (message) {
        const { error } = await auth.signOut({ scope: "local" });
        if (error && error.name !== "AuthSessionMissingError") throw error;
      }
      if (daftar) sessionStorage.setItem(tujuanDaftar, "baru");
      else sessionStorage.removeItem(tujuanDaftar);
      await masukGoogle(location.origin + "/masuk/");
    } catch (error) {
      setGalat(error instanceof LoginBelumDisiapkan ? "konfigurasi" : "gagal");
      setBusy(false);
    }
  }
  return (
    <main className="relative grid min-h-dvh content-start justify-items-center gap-5 bg-muted px-4 pt-14 pb-6 md:content-center">
      <div className="absolute right-4 top-4">
        <TooltipProvider>
          <ThemeToggle />
        </TooltipProvider>
      </div>
      <section className="grid w-full max-w-[55rem] overflow-hidden rounded-xl border bg-card shadow-sm md:grid-cols-2">
      <div className="flex flex-col items-center justify-center gap-6 px-6 py-8 text-center sm:p-9">
        <Image
          src="/brand/logo.png"
          alt="Seblak Ngambek"
          width={920}
          height={470}
          className="h-auto w-30"
          unoptimized
          priority
        />
        <div className="space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight">Selamat datang</h1>
          <p className="text-sm text-muted-foreground">Masuk ke SN System</p>
        </div>
        {message && (
          <p role="alert" className="w-full rounded-md bg-warning p-3 text-sm text-warning-foreground">
            {message}
          </p>
        )}
        <Button className="h-11 w-full" onClick={() => void masuk()} disabled={busy}>
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
            <path d="M21.35 12.22c0-.68-.06-1.34-.17-1.98H12v3.75h5.24a4.48 4.48 0 0 1-1.94 2.94v2.44h3.14c1.84-1.69 2.91-4.19 2.91-7.15ZM12 21.75c2.62 0 4.82-.87 6.44-2.38l-3.14-2.44c-.87.59-1.98.94-3.3.94-2.54 0-4.69-1.72-5.46-4.03H3.3v2.52A9.74 9.74 0 0 0 12 21.75ZM6.54 13.84a5.85 5.85 0 0 1 0-3.68V7.64H3.3a9.75 9.75 0 0 0 0 8.72l3.24-2.52ZM12 6.13c1.43 0 2.71.49 3.72 1.46l2.79-2.79A9.37 9.37 0 0 0 12 2.25a9.74 9.74 0 0 0-8.7 5.39l3.24 2.52C7.31 7.85 9.46 6.13 12 6.13Z" />
          </svg>
          {busy ? "Membuka Google…" : "Masuk dengan Google"}
        </Button>
        {message && pesanAkun && (
          <button className="text-sm underline" disabled={busy} onClick={() => void masuk()}>
            Keluar dan coba akun lain
          </button>
        )}
        <p className="text-sm text-muted-foreground">Belum terdaftar?{" "}
          <button type="button" className="font-medium text-foreground underline" disabled={busy} onClick={() => void masuk(true)}>Klik di sini</button>
        </p>
      </div>
      <div data-panel-merek className="relative hidden min-h-105 overflow-hidden bg-primary text-primary-foreground md:block">
        <div aria-hidden="true" className={panel.pola + " absolute inset-0 opacity-[.07]"} />
        <Image src="/brand/maskot.png" alt="" width={320} height={320}
          className="absolute top-[46%] left-1/2 h-auto w-[46%] -translate-1/2" unoptimized />
        <div className="absolute inset-x-7 bottom-6 text-left leading-snug">
          <p className="text-xl font-bold tracking-tight">Seblak Ngambek</p>
          <p className="text-sm">Everything behind every bowl, in one system.</p>
        </div>
      </div>
      </section>
      <p className="text-center text-xs text-muted-foreground">Dengan masuk, kamu setuju dengan{" "}
        <Link href="/privasi/" className="text-foreground underline">Kebijakan Privasi</Link> SN System.
      </p>
    </main>
  );
}
