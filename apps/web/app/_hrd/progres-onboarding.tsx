"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, FileSignature } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Card } from "../gaya/b/_ui/card";
import { useMuatDaftar } from "../central-kitchen/_bersama/muat";
import { pengingatOnboarding } from "./onboarding-data";

export function OnboardingBeranda() {
  const { data } = useMuatDaftar(pengingatOnboarding);
  if (!data?.spk_belum && !data?.panduan_belum) return null;
  return <div className="grid gap-3">
    {data.spk_belum && <Card className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 border-l-2 border-l-primary p-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:p-4">
      <FileSignature aria-hidden className="size-5 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">SPK belum ditandatangani</p>
        <p className="text-xs text-muted-foreground">Baca lalu tanda tangan dengan jari</p>
      </div>
      <Button size="sm" variant="outline" className="max-sm:col-span-full" asChild><Link href="/outlet/spk/">Tanda tangani <ArrowRight aria-hidden /></Link></Button>
    </Card>}
    {data.panduan_belum > 0 && <Card className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 border-l-2 border-l-primary p-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:p-4">
      <BookOpen aria-hidden className="size-5 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{data.panduan_belum} panduan belum kamu konfirmasi</p>
        <p className="text-xs text-muted-foreground">{data.nama_kategori?.join(", ") || "Bacaan onboarding"}</p>
      </div>
      <Button size="sm" variant="outline" className="max-sm:col-span-full" asChild><Link href="/outlet/panduan/">Baca <ArrowRight aria-hidden /></Link></Button>
    </Card>}
  </div>;
}
