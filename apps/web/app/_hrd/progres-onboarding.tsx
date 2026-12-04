"use client";

import Link from "next/link";
import { Card } from "../gaya/b/_ui/card";
import { gridAngka } from "../central-kitchen/beranda/kartu";
import { useMuatDaftar } from "../central-kitchen/_bersama/muat";
import { langkahBerikut, namaLangkah, onboardingSaya, type Langkah } from "./onboarding-data";

export function ProgresOnboarding({ langkah, beranda }: { langkah: Langkah[]; beranda?: boolean }) {
  const tuntas = langkah.filter((item) => item.tuntas).length;
  const berikut = langkahBerikut(langkah);
  return <div className={gridAngka + " md:grid-cols-1! lg:grid-cols-1!"}>
    <Card className="gap-3 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        {beranda && <Link href="/outlet/onboarding/" className="font-semibold underline">Onboarding</Link>}
        <p className="font-semibold">{tuntas} dari {langkah.length} langkah selesai</p>
        {berikut && <p className="text-sm text-muted-foreground">Berikutnya · {namaLangkah[berikut.langkah - 1]}</p>}
      </div>
      <progress className="h-2 w-full accent-primary" value={tuntas} max={langkah.length} aria-label="Kemajuan onboarding" />
    </Card>
  </div>;
}

export function OnboardingBeranda() {
  const { data } = useMuatDaftar(onboardingSaya);
  return data && langkahBerikut(data.langkah) ? <ProgresOnboarding langkah={data.langkah} beranda /> : null;
}
