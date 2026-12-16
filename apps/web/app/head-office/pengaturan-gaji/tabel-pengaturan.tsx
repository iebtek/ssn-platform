"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import { Tabs, TabsList, TabsTrigger } from "@ssn/ui/components/tabs";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { TabelCK } from "../../central-kitchen/_bersama/tabel";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { simpanPengaturanGaji, type SimpanTarif } from "./data";

export type TabGaji = SimpanTarif["tab"];
export type PropertiPengaturan = {
  aktif: boolean; tab: TabGaji; pilihTab: (tab: TabGaji) => void; bolehUbah: boolean;
  menyegarkan: boolean; segarkan: () => void;
};

export function TabelPengaturan({
  aktif, tab, pilihTab, bolehUbah, menyegarkan, segarkan, berubah, ringkasan, buang, siapkanSimpan, tabel,
}: PropertiPengaturan & {
  berubah: boolean; ringkasan: ReactNode; buang: () => void; siapkanSimpan: () => SimpanTarif;
  tabel: (sibuk: boolean) => Omit<ComponentProps<typeof TabelCK>, "tab">;
}) {
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState<{ teks: string; gagal?: boolean }>();
  const konfirmasi = useBatalUbah();
  const blokir = sibuk || menyegarkan;

  async function simpan() {
    setSibuk(true);
    setPesan(undefined);
    try {
      await simpanPengaturanGaji(siapkanSimpan());
      buang();
      segarkan();
      setPesan({ teks: "Pengaturan gaji tersimpan." });
    } catch (error) {
      setPesan({ teks: error instanceof Error ? error.message : "Pengaturan gaji belum tersimpan.", gagal: true });
    } finally {
      setSibuk(false);
    }
  }

  function batal() {
    konfirmasi.batal(berubah, () => {
      buang();
      if (pesan?.gagal) segarkan();
      setPesan(undefined);
    });
  }

  return <>
    {pesan && <PesanInduk gagal={pesan.gagal}>{pesan.teks}</PesanInduk>}
    <Tabs value={tab} activationMode="manual" onValueChange={(nilai) => {
      if (nilai !== tab && !blokir) konfirmasi.batal(berubah, () => pilihTab(nilai as TabGaji));
    }} className={"min-h-0 min-w-0 flex-1 " + (tab === "umum" ? "[&_[role=toolbar]]:hidden" : "[&_[data-slot=table-container]]:max-h-[47dvh]!")}>
      <TabelCK {...tabel(blokir)} menyegarkan={menyegarkan} tab={{ aktif: tab, navigasi:
        <div className="border-b">
          <TabsList variant="line" aria-label="Tarif gaji">
            <TabsTrigger value="umum" disabled={blokir}>Tarif umum</TabsTrigger>
            <TabsTrigger value="karyawan" disabled={blokir}>Per karyawan</TabsTrigger>
          </TabsList>
        </div>,
      }} />
    </Tabs>
    {aktif && bolehUbah && <BilahAksi ringkasan={<p className="text-sm text-muted-foreground">{ringkasan}</p>}
      sekunder={[{ aksi: "batal", label: "Batal", disabled: blokir || !berubah, jalankan: batal }]}
      utama={<TombolAksi aksi="simpan" utama disabled={blokir || !berubah} onClick={() => void simpan()}>Simpan</TombolAksi>} />}
    {aktif && konfirmasi.dialog}
  </>;
}
