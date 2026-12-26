"use client";

import { CalendarOff, ChevronDown, FilePenLine, Wallet } from "lucide-react";
import { Suspense, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger,
} from "@ssn/ui/components/dropdown-menu";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { AksesKaryawanCrew } from "../akses-karyawan";
import { useAkses } from "../../masuk/sesi";
import { DaftarM2 } from "./bersama";
import { PopupPengajuan } from "./formulir";
import { labelJenisPengajuan, type JenisPengajuan } from "./data";

const pilihanJenis: Record<JenisPengajuan, { ikon: typeof CalendarOff; keterangan: string }> = {
  izin: { ikon: CalendarOff, keterangan: "Tidak masuk, masuk sebagian, atau lembur" },
  banding: { ikon: FilePenLine, keterangan: "Lupa absen, telat, atau penolakan absensi" },
  kompensasi: { ikon: Wallet, keterangan: "Penggantian 1 orang tidak masuk" },
};
const polaNomor = /^(?:(?:IZ|BD|KP)-\d{8}-\d{3,}(?:, )?)+$/;

function Saya() {
  const akses = useAkses();
  const queryTerkirim = useSearchParams().get("terkirim");
  const [popupJenis, setPopupJenis] = useState<JenisPengajuan>();
  const [jenisTerakhir, setJenisTerakhir] = useState<JenisPengajuan>("izin");
  const [pemicuPopup, setPemicuPopup] = useState<HTMLElement | null>(null);
  const [nomorTerkirim, setNomorTerkirim] = useState("");
  const [versiSegar, setVersiSegar] = useState(0);
  const tombolBuat = useRef<HTMLButtonElement>(null);
  const jenis: JenisPengajuan[] = akses.status === "aktif" && ["crew","owner","manager","hrd"].includes(akses.peran)
    ? ["izin","banding"] : [];
  if (akses.status === "aktif" && akses.bolehKompensasi) jenis.push("kompensasi");
  const pesanTerkirim = nomorTerkirim || (queryTerkirim && polaNomor.test(queryTerkirim) ? queryTerkirim : "");
  return <>
    {pesanTerkirim && <PesanInduk>Pengajuan terkirim · {pesanTerkirim}</PesanInduk>}
    <DaftarM2 judul="Pengajuan saya" mode="crew" versiSegar={versiSegar} jenisPribadi={jenis.map((j) => labelJenisPengajuan[j])} kepala={<DropdownMenu>
      <DropdownMenuTrigger asChild><TombolAksi ref={tombolBuat} aksi="tambah" utama className="gap-1.5 rounded-lg px-[13px] text-[13.5px] whitespace-nowrap">Buat pengajuan<ChevronDown aria-hidden className="size-3.5" /></TombolAksi></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[min(19.25rem,calc(100vw-1.5rem))] rounded-xl p-1.5">
        <DropdownMenuLabel className="px-2.5 pt-1.5 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Pilih jenis</DropdownMenuLabel>
        {jenis.map((j) => {
          const { ikon: Ikon, keterangan } = pilihanJenis[j];
          const idJudul = "buat-jenis-" + j;
          const idKet = "buat-ket-" + j;
          return <DropdownMenuItem key={j} aria-labelledby={idJudul} aria-describedby={idKet}
            className="items-start gap-2.5 rounded-lg px-2.5 py-2"
            onSelect={() => {
              setPemicuPopup(tombolBuat.current);
              setJenisTerakhir(j);
              setPopupJenis(j);
            }}>
            <span className="mt-px grid size-8.5 shrink-0 place-items-center rounded-lg bg-sidebar-accent text-sidebar-accent-foreground">
              <Ikon aria-hidden className="size-4" />
            </span>
            <span className="grid min-w-0 gap-0.5">
              <span id={idJudul} className="text-[13.5px] font-semibold leading-tight">{labelJenisPengajuan[j]}</span>
              <span id={idKet} className="text-xs leading-snug text-muted-foreground">{keterangan}</span>
            </span>
          </DropdownMenuItem>;
        })}
      </DropdownMenuContent>
    </DropdownMenu>} />
    <PopupPengajuan
      jenis={popupJenis ?? jenisTerakhir}
      buka={!!popupJenis}
      pemicu={pemicuPopup}
      tutup={() => setPopupJenis(undefined)}
      terkirim={(nomor) => {
        setPopupJenis(undefined);
        setNomorTerkirim(nomor);
        setVersiSegar((v) => v + 1);
      }}
    />
  </>;
}

export default function Page() {
  return <AksesKaryawanCrew judul="Pengajuan saya" pribadi><Suspense><Saya /></Suspense></AksesKaryawanCrew>;
}
