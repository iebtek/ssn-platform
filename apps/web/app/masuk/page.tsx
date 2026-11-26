"use client";
import { useState } from "react";
import Image from "next/image";
import { db, masukGoogle, LoginBelumDisiapkan } from "@ssn/db";
import { Button } from "@ssn/ui/components/button";
import { Card, CardContent } from "@ssn/ui/components/card";
import { TooltipProvider } from "@ssn/ui/components/tooltip";
import { ThemeToggle } from "../gaya/theme-toggle";
import { useAkses } from "./sesi";

const pesan = {
  belum: "Akun Google ini belum diundang. Minta Owner mengundangmu.",
  dicabut: "Akses kamu sudah dicabut",
  konfigurasi: "Login Google belum disiapkan di lingkungan ini. Hubungi PM.",
  gagal: "Gagal masuk. Coba lagi atau hubungi Owner.",
};
export default function Masuk() {
  const akses = useAkses();
  const [galat, setGalat] = useState<"konfigurasi" | "gagal" | null>(null);
  const [busy, setBusy] = useState(false);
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
    <main className="relative grid min-h-dvh place-items-center bg-muted/40 p-4">
      <div className="absolute right-4 top-4">
        <TooltipProvider>
          <ThemeToggle />
        </TooltipProvider>
      </div>
      <Card className="w-full max-w-sm">
        <CardContent className="flex flex-col items-center gap-5 py-6 text-center">
          <Image
            src="/brand/logo.png"
            alt="Seblak Ngambek"
            width={920}
            height={470}
            className="h-auto w-40"
            unoptimized
            priority
          />
          <h1 className="text-2xl font-semibold tracking-tight">Masuk ke SSN Platform</h1>
          {message && (
            <p role="alert" className="text-sm">
              {message}
            </p>
          )}
          <Button className="w-full" onClick={masuk} disabled={busy}>
            {busy ? "Membuka Google…" : "Masuk dengan Google"}
          </Button>
          {message && (
            <button className="text-sm underline" disabled={busy} onClick={masuk}>
              Keluar dan coba akun lain
            </button>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
