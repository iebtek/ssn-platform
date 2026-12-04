"use client";
import Link from "next/link";
import { useState } from "react";
import Image from "next/image";
import { db, masukGoogle, LoginBelumDisiapkan } from "@ssn/db";
import { Button } from "@ssn/ui/components/button";
import { TooltipProvider } from "@ssn/ui/components/tooltip";
import { ThemeToggle } from "../gaya/theme-toggle";
import { useAkses } from "./sesi";

const pesan = {
  "sesi-berakhir": "Sesi berakhir karena tidak dipakai 24 jam. Silakan masuk lagi.",
  belum: "Akun Google ini belum diundang. Minta Management mengundangmu.",
  dicabut: "Akses kamu sudah dicabut",
  konfigurasi: "Login Google belum disiapkan di lingkungan ini. Hubungi PM.",
  gagal: "Gagal masuk. Coba lagi atau hubungi Management.",
};
export default function Masuk() {
  const akses = useAkses();
  const [galat, setGalat] = useState<"konfigurasi" | "gagal" | null>(null);
  const [busy, setBusy] = useState(false);
  const pesanAkun = akses.status !== "sesi-berakhir" || !!galat;
  const message = galat ? pesan[galat] : pesan[akses.status as keyof typeof pesan];
  async function masuk() {
    setBusy(true);
    try {
      const auth = db().auth;
      if (message) {
        const { error } = await auth.signOut({ scope: "local" });
        if (error && error.name !== "AuthSessionMissingError") throw error;
      }
      await masukGoogle(location.origin + "/masuk/");
    } catch (error) {
      setGalat(error instanceof LoginBelumDisiapkan ? "konfigurasi" : "gagal");
      setBusy(false);
    }
  }
  return (
    <main className="relative grid min-h-dvh place-items-center bg-background p-4">
      <div className="absolute right-4 top-4">
        <TooltipProvider>
          <ThemeToggle />
        </TooltipProvider>
      </div>
      <section className="flex w-full max-w-sm flex-col items-center gap-5 text-center">
        <Image
          src="/brand/logo.png"
          alt="Seblak Ngambek"
          width={920}
          height={470}
          className="h-auto w-40"
          unoptimized
          priority
        />
        <h1 className="text-2xl font-semibold tracking-tight">Masuk ke SN System</h1>
        <p className="text-sm text-muted-foreground">Pakai akun Google yang sudah diundang Management.</p>
        {message && (
          <p role="alert" className="w-full rounded-md bg-warning p-3 text-sm text-warning-foreground">
            {message}
          </p>
        )}
        <Button className="w-full" onClick={masuk} disabled={busy}>
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
            <path d="M21.35 12.22c0-.68-.06-1.34-.17-1.98H12v3.75h5.24a4.48 4.48 0 0 1-1.94 2.94v2.44h3.14c1.84-1.69 2.91-4.19 2.91-7.15ZM12 21.75c2.62 0 4.82-.87 6.44-2.38l-3.14-2.44c-.87.59-1.98.94-3.3.94-2.54 0-4.69-1.72-5.46-4.03H3.3v2.52A9.74 9.74 0 0 0 12 21.75ZM6.54 13.84a5.85 5.85 0 0 1 0-3.68V7.64H3.3a9.75 9.75 0 0 0 0 8.72l3.24-2.52ZM12 6.13c1.43 0 2.71.49 3.72 1.46l2.79-2.79A9.37 9.37 0 0 0 12 2.25a9.74 9.74 0 0 0-8.7 5.39l3.24 2.52C7.31 7.85 9.46 6.13 12 6.13Z" />
          </svg>
          {busy ? "Membuka Google…" : "Masuk dengan Google"}
        </Button>
        {message && pesanAkun && (
          <button className="text-sm underline" disabled={busy} onClick={masuk}>
            Keluar dan coba akun lain
          </button>
        )}
        <Link href="/privasi/" className="inline-block text-sm text-muted-foreground underline">
          Kebijakan Privasi
        </Link>
      </section>
    </main>
  );
}
