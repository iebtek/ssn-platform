"use client";

import Link from "next/link";
import { useState } from "react";
import { TriangleAlert } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { judulHalaman, Status, TabelCK } from "../../central-kitchen/_bersama/tabel";
import { useAkses } from "../../masuk/sesi";
import { DaftarHRD, InfoBarisHRD, JudulBarisHRD } from "../../_hrd/daftar-hrd";
import { komunikasi, teksGalat } from "../../_hrd/komunikasi-data";
import { daftarOnboarding, langkahBerikut, namaLangkah, tanggalOnboarding } from "../../_hrd/onboarding-data";

const kolom = ["Karyawan", "Outlet", "Mulai", "Data", "Peraturan", "SOP", "SPK", "Seragam", "Meeting", "Grup WA", "Status"];

export function DaftarOnboardingPetugas() {
  const akses = useAkses();
  const bisaAtur = akses.status === "aktif" && ["owner", "hrd"].includes(akses.peran);
  const hasil = useMuatDaftar(daftarOnboarding);
  const [page, setPage] = useState(1);
  const [cari, aturCari] = useState("");
  const [outlet, aturOutlet] = useState<string[]>([]);
  const [status, aturStatus] = useState<string[]>([]);
  const [sibuk, aturSibuk] = useState(false);
  const [galat, aturGalat] = useState("");
  const semua = hasil.data ?? [];

  async function centang(id: string, langkah: number) {
    aturSibuk(true);
    aturGalat("");
    try {
      await komunikasi("hrd_centang_onboarding", { id, langkah });
      hasil.segarkan();
    } catch (e) {
      aturGalat(teksGalat(e));
    } finally {
      aturSibuk(false);
    }
  }

  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <h1 className={judulHalaman}>Onboarding</h1>
      {bisaAtur && <Button variant="outline" asChild><Link href="/head-office/dokumen/">Template SPK</Link></Button>}
    </header>
    {galat && <p role="alert" className="rounded-lg border bg-warning p-3 text-warning-foreground">{galat}</p>}
    <DaftarHRD><TabelCK judul="Onboarding" kolom={kolom} page={page} setPage={setPage}
      memuat={!hasil.data && hasil.menyegarkan} menyegarkan={!!hasil.data && hasil.menyegarkan}
      pesan={hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.muat} />}
      cari={<Input type="search" aria-label="Cari nama" value={cari} onChange={(e) => { aturCari(e.target.value); setPage(1); }} />}
      toolbar={<>
        <ProductFilter label="Outlet" values={[...new Set(semua.map((r) => r.outlet))]} selected={outlet}
          onChange={(v) => { aturOutlet(v); setPage(1); }} />
        <ProductFilter label="Status" values={["Berjalan", "Selesai"]} selected={status}
          onChange={(v) => { aturStatus(v); setPage(1); }} />
      </>}
      rows={semua.flatMap((r) => {
        const berikut = langkahBerikut(r.langkah);
        const nilai = berikut ? "Berjalan" : "Selesai";
        if (!r.nama.toLowerCase().includes(cari.trim().toLowerCase()) ||
          (outlet.length && !outlet.includes(r.outlet)) || (status.length && !status.includes(nilai))) return [];
        return [{ id: r.id, sel: [
          <JudulBarisHRD key="judul" nama={r.nama} ringkas={r.outlet + " · " + tanggalOnboarding.format(new Date(r.langkah[0].mulai))} />,
          <span data-hrd-hanya-tabel key="outlet">{r.outlet}</span>,
          <span data-hrd-hanya-tabel key="mulai">{tanggalOnboarding.format(new Date(r.langkah[0].mulai))}</span>,
          ...r.langkah.map((item) => {
            const nama = namaLangkah[item.langkah - 1];
            const boleh = item.langkah === 5 || (bisaAtur && item.langkah > 5);
            return <InfoBarisHRD key={item.langkah} label={nama}>
              {item.tuntas ? <Status nilai="Selesai" />
                : boleh ? <Button size="sm" variant="outline" disabled={sibuk || hasil.menyegarkan}
                  aria-label={nama + " untuk " + r.nama} onClick={() => void centang(r.id, item.langkah)}>Centang</Button>
                : item.total ? `${item.dibaca ?? 0}/${item.total}` : "—"}
            </InfoBarisHRD>;
          }),
          <div data-hrd-info key="status" className="flex flex-wrap items-center gap-2">
            <Status nilai={nilai} />
            {berikut && namaLangkah[berikut.langkah - 1]}
            {r.pengingat && <span className="inline-flex items-center gap-1">
              <TriangleAlert className="size-4" aria-hidden /> Belum selesai setelah 5 hari
            </span>}
          </div>,
        ] }];
      })} /></DaftarHRD>
  </section>;
}
