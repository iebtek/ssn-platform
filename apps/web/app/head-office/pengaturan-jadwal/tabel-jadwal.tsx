"use client";

import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Tabs, TabsList, TabsTrigger } from "@ssn/ui/components/tabs";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { TabelCK } from "../../central-kitchen/_bersama/tabel";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import type { PengaturanJadwal } from "./data";

const TAB = [
  ["jam", "Jam kerja"],
  ["denda", "Denda telat"],
  ["kebutuhan", "Kebutuhan orang"],
  ["omzet", "Omzet Majoo"],
  ["butuh", "Butuh per hari"],
  ["merah", "Tanggal merah"],
] as const;
export type TabJadwal = typeof TAB[number][0];

export type LayarTab = {
  tab: TabJadwal;
  pilihTab: (tab: TabJadwal) => void;
  data: PengaturanJadwal;
  menyegarkan: boolean;
  segarkan: () => void;
};

export type PesanJadwal = { teks: string; gagal?: boolean };

export function TabelJadwal({
  layar, tabel, pesan, sibuk, edit, children, tinggiSesuaiIsi, bungkusIsi, kunciHalaman = "",
}: {
  layar: LayarTab;
  tabel: Omit<ComponentProps<typeof TabelCK>, "page" | "setPage" | "tab" | "menyegarkan">;
  pesan?: PesanJadwal;
  sibuk?: boolean;
  edit?: { berubah: boolean; buang: () => void; simpan: () => void };
  children?: ReactNode;
  tinggiSesuaiIsi?: boolean;
  bungkusIsi?: (isi: ReactNode) => ReactNode;
  kunciHalaman?: string;
}) {
  const [paging, aturPaging] = useState({ kunci: kunciHalaman, halaman: 1 });
  const halaman = paging.kunci === kunciHalaman ? paging.halaman : 1;
  const setHalaman = (nilai: number) => aturPaging({ kunci: kunciHalaman, halaman: nilai });
  const navigasi = useRef<HTMLDivElement>(null);
  const { batal, dialog } = useBatalUbah();
  const blokir = sibuk || layar.menyegarkan;
  const reset = tabel.kosong?.reset;

  useEffect(() => {
    const wadah = navigasi.current;
    const aktif = wadah?.querySelector('[data-state="active"]');
    if (!wadah || !aktif) return;
    const batas = wadah.getBoundingClientRect();
    const tab = aktif.getBoundingClientRect();
    if (tab.right > batas.right) wadah.scrollLeft += tab.right - batas.right;
  }, [layar.tab]);

  return <>
    {pesan && <PesanInduk gagal={pesan.gagal}>{pesan.teks}</PesanInduk>}
    <Tabs value={layar.tab} activationMode="manual" className={"min-h-0 min-w-0 gap-4 " + (tinggiSesuaiIsi ? "" : "flex-1")}
      onValueChange={(nilai) => {
        if (!blokir) batal(edit?.berubah ?? false, () => layar.pilihTab(nilai as TabJadwal));
      }}>
      <TabelCK {...tabel} kosong={reset ? { ...tabel.kosong, reset: () => { reset(); setHalaman(1); } } : tabel.kosong}
        page={halaman} setPage={setHalaman} menyegarkan={layar.menyegarkan}
        tab={{ aktif: layar.tab, bungkusIsi, navigasi: <div ref={navigasi} className="overflow-x-auto border-b">
          <TabsList variant="line" aria-label="Pengaturan jadwal">
            {TAB.map(([id, label]) => <TabsTrigger key={id} value={id} disabled={blokir}>{label}</TabsTrigger>)}
          </TabsList>
        </div> }} />
      {children}
    </Tabs>
    {edit && <BilahAksi sekunder={[{
      aksi: "batal", label: "Batal", disabled: blokir, jalankan: () => batal(edit.berubah, edit.buang),
    }]} utama={<TombolAksi aksi="simpan" utama disabled={blokir || !edit.berubah} onClick={edit.simpan}>Simpan</TombolAksi>} />}
    {dialog}
  </>;
}
