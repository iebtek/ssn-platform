"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@ssn/ui/components/button";
import { Card } from "../../gaya/b/_ui/card";
import { kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { judulHalaman, Status } from "../../central-kitchen/_bersama/tabel";
import { AksesKomunikasi } from "../../_hrd/komunikasi-ui";
import { namaLangkah, onboardingSaya, tanggalOnboarding } from "../../_hrd/onboarding-data";
import { ProgresOnboarding } from "../../_hrd/progres-onboarding";

import { PratinjauSPK } from "./pratinjau-spk";

const alamatLangkah: Record<number, string> = {
  1: "/outlet/data-diri/", 2: "/outlet/panduan/", 3: "/outlet/panduan/", 4: "/outlet/onboarding/?spk=1",
};

function Onboarding() {
  const hasil = useMuatDaftar(onboardingSaya);
  if (hasil.galat) return <GalatMuat galat={hasil.galat} coba={hasil.muat} />;
  if (hasil.menyegarkan) return <GarisMemuat />;
  if (!hasil.data) return <p>Belum ada onboarding.</p>;
  const { nama, outlet, jabatan, langkah } = hasil.data;
  return <section className="grid gap-4">
    <header>
      <h1 className={judulHalaman}>Selamat bergabung, {nama}</h1>
      <p className="text-muted-foreground">{outlet} · {jabatan} · mulai {tanggalOnboarding.format(new Date(langkah[0].mulai))}</p>
    </header>
    <ProgresOnboarding langkah={langkah} />
    <Card className={kartuIsian}>
      <ol aria-label="Langkah onboarding" className="divide-y">
        {langkah.map((item) => {
          const nama = namaLangkah[item.langkah - 1];
          const alamat = alamatLangkah[item.langkah];
          return <li className="flex flex-wrap items-center justify-between gap-2 py-3" key={item.langkah}>
            <div>
              <p className="font-medium">{nama}</p>
              {item.selesai && <p className="text-sm text-muted-foreground">{tanggalOnboarding.format(new Date(item.selesai))}</p>}
              {!item.tuntas && !!item.total && <p className="text-sm text-muted-foreground">{item.dibaca ?? 0}/{item.total} dokumen dikonfirmasi</p>}
            </div>
            {item.langkah === 4 && item.tuntas ? <Button variant="outline" asChild><Link href={alamat}>Lihat SPK</Link></Button>
            : !item.tuntas && alamat
              ? <Button variant="outline" asChild><Link href={alamat}>{nama}</Link></Button>
              : <Status nilai={item.tuntas ? "Selesai" : "Menunggu"} />}
          </li>;
        })}
      </ol>
    </Card>
  </section>;
}

function Layar() {
  return useSearchParams().has("spk") ? <PratinjauSPK /> : <Onboarding />;
}

export default function OnboardingPage() {
  return <AksesKomunikasi teamOutlet peran={["owner", "manager", "hrd", "crew"]}><Suspense fallback={<GarisMemuat />}><Layar /></Suspense></AksesKomunikasi>;
}
