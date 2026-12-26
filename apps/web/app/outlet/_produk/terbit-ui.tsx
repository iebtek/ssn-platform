"use client";

import { useState, type ReactNode } from "react";
import { CalendarClock, CalendarX, ChevronDown } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ssn/ui/components/tooltip";
import { cn } from "@ssn/ui/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../gaya/b/_ui/dialog";
import { Isian, Sakelar } from "../../central-kitchen/_bersama/induk";
import { PilihJam } from "../../central-kitchen/_bersama/pilih-jam";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { Status } from "../../central-kitchen/_bersama/status";
import { DialogKonfirmasi } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import type { CaraSimpan, JadwalItem } from "../_bersama/data-produk";
import { formatWaktuWIB, sekarangWIB, waktuWIBValid } from "../_bersama/produk-logika";

const kuning = "bg-warning text-warning-foreground";
const merah = "bg-destructive/10 text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]";

export type KataTerbit = "tampil" | "terapkan";

export function IkonJadwal({ jadwal, kata }: { jadwal: JadwalItem<unknown>; kata: KataTerbit }) {
  const [buka, setBuka] = useState(false);
  const gagal = !!jadwal.gagal;
  const teks = gagal
    ? `Jadwal gagal ${formatWaktuWIB(jadwal.waktu)}: ${jadwal.gagal}`
    : `${kata === "tampil" ? "Tampil" : "Diterapkan"} terjadwal ${formatWaktuWIB(jadwal.waktu)}`;
  const Ikon = gagal ? CalendarX : CalendarClock;

  return (
    <Tooltip open={buka} onOpenChange={setBuka}>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={teks}
          data-ikon-jadwal={gagal ? "gagal" : "menunggu"}
          className="size-6 shrink-0"
          onClick={() => setBuka((v) => !v)}
        >
          <span className={cn("inline-flex size-5 items-center justify-center rounded-full", gagal ? merah : kuning)}>
            <Ikon aria-hidden="true" className="size-3.5" />
          </span>
        </Button>
      </TooltipTrigger>
      <TooltipContent className="max-w-64 whitespace-normal">{teks}</TooltipContent>
    </Tooltip>
  );
}

export function NamaJadwal({
  jadwal,
  kata,
  children,
}: {
  jadwal: JadwalItem<unknown> | null;
  kata: KataTerbit;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-center gap-1">
      {children}
      {jadwal && <IkonJadwal jadwal={jadwal} kata={kata} />}
    </div>
  );
}

export const varianStatusTerbit = {
  Tampil: "Tampil",
  Diterapkan: "Tampil",
  Terjadwal: "Direncanakan",
  "Tidak tampil": "Nonaktif",
  "Belum diterapkan": "Nonaktif",
} as const;

export function StatusTerbit({
  tayang,
  punyaDraf,
  jadwal,
  kata,
}: {
  tayang: boolean;
  punyaDraf: boolean;
  jadwal: JadwalItem<unknown> | null;
  kata: KataTerbit;
}) {
  const [ya, tidak] = kata === "tampil" ? ["Tampil", "Tidak tampil"] as const : ["Diterapkan", "Belum diterapkan"] as const;
  const nilai = tayang ? ya : jadwal && !jadwal.gagal ? "Terjadwal" : tidak;
  return (
    <div className="space-y-1">
      <Status nilai={nilai} varian={varianStatusTerbit[nilai]} />
      {punyaDraf && (
        <span className="block text-xs whitespace-normal text-muted-foreground">
          Ada perubahan belum {kata === "tampil" ? "ditampilkan" : "diterapkan"}
        </span>
      )}
    </div>
  );
}

export function LabelJadwalKepala({
  jadwal,
  punyaDraf,
  tayang,
  kata,
  boleh,
  beda,
  batalJadwal,
  ubahWaktu,
}: {
  jadwal: JadwalItem<unknown> | null;
  punyaDraf: boolean;
  tayang: boolean;
  kata: KataTerbit;
  boleh: boolean;
  beda?: string[];
  batalJadwal?: () => Promise<void>;
  ubahWaktu?: (waktu: string) => Promise<void>;
}) {
  const [buka, setBuka] = useState(false);
  const [modeUbah, setModeUbah] = useState(false);
  const [tanggal, setTanggal] = useState("");
  const [jam, setJam] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);

  if (!jadwal && !punyaDraf) return null;
  const gagal = !!jadwal?.gagal;
  const jadi = kata === "tampil" ? "ditampilkan" : "diterapkan";
  const berlaku = kata === "tampil" ? "tampil" : "dipakai";
  const Ikon = gagal ? CalendarX : CalendarClock;
  const label = jadwal
    ? `${gagal ? "Jadwal gagal" : "Terjadwal"} ${formatWaktuWIB(jadwal.waktu).replace(" WIB", "")}`
    : `Ada perubahan belum ${jadi}`;

  return (
    <>
      <button
        type="button"
        data-label-terbit
        onClick={() => {
          setGalat("");
          setModeUbah(false);
          setTanggal(jadwal?.waktu.slice(0, 10) ?? "");
          setJam(jadwal?.waktu.slice(11, 16) ?? "08:00");
          setBuka(true);
        }}
        className={cn(
          "inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
          gagal ? merah : kuning,
        )}
      >
        <Ikon aria-hidden="true" className="size-3 shrink-0" />
        {label}
        <ChevronDown aria-hidden="true" className="size-3 shrink-0" />
      </button>
      <Dialog open={buka} onOpenChange={setBuka}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] min-w-0 overflow-y-auto sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {!jadwal ? `Belum ${jadi}` : gagal ? "Jadwal gagal" : `${kata === "tampil" ? "Tampil" : "Diterapkan"} terjadwal`}
            </DialogTitle>
            <DialogDescription>
              {jadwal ? `${formatWaktuWIB(jadwal.waktu)}. ` : ""}
              {!jadwal
                ? tayang
                  ? `${kata === "tampil" ? "Kasir" : "Menu"} tetap memakai versi lama.`
                  : `Perubahan ini belum ${berlaku}.`
                : gagal
                  ? `${jadwal.gagal} Versi lama tetap ${berlaku}. Isian formulir adalah versi yang dijadwalkan.`
                  : tayang
                    ? `Versi lama tetap ${berlaku} sampai waktunya.`
                    : `Belum ${berlaku} sampai waktunya.`}
            </DialogDescription>
          </DialogHeader>
          {jadwal && !gagal && !modeUbah && (!tayang ? (
            <p className="text-sm font-medium">{kata === "tampil" ? "Produk rilis" : "Resep rilis"}</p>
          ) : !!beda?.length && (
            <div className="space-y-1 text-sm">
              <p className="font-medium">Yang akan berubah</p>
              <ul className="list-disc pl-5">{beda.map((b) => <li key={b}>{b}</li>)}</ul>
            </div>
          ))}
          {galat && <p role="alert" className="text-sm text-destructive">{galat}</p>}
          {modeUbah && (
            <div className="grid grid-cols-2 gap-3">
              <Isian label="Tanggal">
                <PilihTanggal nilai={tanggal} ubah={(v) => { setTanggal(v); setGalat(""); }} min={sekarangWIB().slice(0, 10)} />
              </Isian>
              <Isian label="Jam (WIB)">
                <PilihJam label="Jam WIB" value={jam} ubah={(v) => { setJam(v); setGalat(""); }} />
              </Isian>
            </div>
          )}
          {boleh && jadwal && (
            <DialogFooter className="flex-wrap gap-2">
              {modeUbah ? (
                <>
                  <Button type="button" variant="outline" onClick={() => setModeUbah(false)}>
                    Batal
                  </Button>
                  <Button
                    type="button"
                    disabled={sibuk}
                    onClick={async () => {
                      const waktu = `${tanggal}T${jam}`;
                      const salah = waktuWIBValid(waktu);
                      if (salah) return setGalat(salah);
                      setSibuk(true);
                      try {
                        await ubahWaktu?.(waktu);
                        setBuka(false);
                      } catch (e) {
                        setGalat(e instanceof Error ? e.message : "Gagal mengubah jadwal.");
                      } finally {
                        setSibuk(false);
                      }
                    }}
                  >
                    Simpan jadwal
                  </Button>
                </>
              ) : (
                <>
                  {!gagal && ubahWaktu && (
                    <Button type="button" variant="outline" onClick={() => setModeUbah(true)}>
                      Ubah jadwal
                    </Button>
                  )}
                  {batalJadwal && (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={sibuk}
                      onClick={async () => {
                        setSibuk(true);
                        try {
                          await batalJadwal();
                          setBuka(false);
                        } catch (e) {
                          setGalat(e instanceof Error ? e.message : "Gagal membatalkan jadwal.");
                        } finally {
                          setSibuk(false);
                        }
                      }}
                    >
                      Batalkan jadwal
                    </Button>
                  )}
                </>
              )}
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Keterangan versi terjadwal dihapus (Owner 27 Des): sudah ada di label status kepala formulir. */
export function CatatanJadwal(_: {
  kata: KataTerbit;
  sudahTayang: boolean;
  waktu: string;
  boleh: boolean;
}) {
  return null;
}

export function SakelarKasir({
  aktif,
  ubah,
  disabled,
  keterangan,
}: {
  aktif: boolean;
  ubah: (v: boolean) => void;
  disabled?: boolean;
  keterangan?: string;
}) {
  return (
    <fieldset
      data-tampil-kasir
      disabled={disabled}
      className="min-w-0 rounded-lg border bg-background p-3 disabled:opacity-60"
    >
      <Isian label="Tampil di kasir">
        <Sakelar
          label="Tampil di kasir"
          aktif={aktif}
          ubah={(v) => {
            if (!disabled) ubah(v);
          }}
        />
      </Isian>
      <p className="mt-2 text-xs text-muted-foreground">
        {keterangan ?? (aktif ? "Muncul di kasir outlet yang dipilih." : "Tidak muncul di kasir outlet mana pun.")}
      </p>
    </fieldset>
  );
}

export function DialogTerbit({
  kata,
  nama,
  sudahTayang,
  jadwalWaktu,
  masalah,
  masalahSimpan,
  tutup,
  perbaiki,
  kirim,
  lebar,
  children,
}: {
  kata: KataTerbit;
  nama: string;
  sudahTayang: boolean;
  jadwalWaktu?: string;
  masalah?: string;
  masalahSimpan?: string;
  tutup: () => void;
  perbaiki?: () => void;
  kirim: (cara: CaraSimpan) => void;
  lebar?: boolean;
  children?: ReactNode;
}) {
  type Mode = "sekarang" | "simpan" | "jadwal" | "tetap";
  const [mode, setMode] = useState<Mode>(jadwalWaktu ? "tetap" : masalah || masalahSimpan ? "simpan" : "sekarang");
  const [tanggal, setTanggal] = useState(jadwalWaktu?.slice(0, 10) ?? "");
  const [jam, setJam] = useState(jadwalWaktu?.slice(11, 16) ?? "");
  const [galat, setGalat] = useState("");
  const tampil = kata === "tampil";
  const perintah = tampil ? "Tampilkan" : "Terapkan";
  const jadi = tampil ? "ditampilkan" : "diterapkan";
  const tolak = masalahSimpan ?? masalah;
  const opsi: { nilai: Mode; judul: string; ket: string; mati: boolean }[] = jadwalWaktu
    ? [
        { nilai: "tetap", judul: "Tetap sesuai jadwal", ket: formatWaktuWIB(jadwalWaktu), mati: !!tolak },
        { nilai: "jadwal", judul: "Ganti waktu", ket: "Pilih tanggal dan jam WIB yang belum lewat.", mati: !!tolak },
        { nilai: "sekarang", judul: `${perintah} sekarang`, ket: "Jadwal selesai, versi ini langsung berlaku.", mati: !!tolak },
      ]
    : [
        {
          nilai: "sekarang",
          judul: `${perintah} sekarang`,
          ket: tampil ? "Langsung berlaku di kasir." : "Langsung dipakai semua menu yang memakainya.",
          mati: !!tolak,
        },
        { nilai: "jadwal", judul: "Jadwalkan", ket: "Pilih tanggal dan jam WIB yang belum lewat.", mati: !!tolak },
        {
          nilai: "simpan",
          judul: `Simpan tanpa ${jadi}`,
          ket: !sudahTayang
            ? "Untuk isian yang belum selesai."
            : tampil
              ? "Kasir tetap memakai versi lama."
              : "Menu tetap memakai versi lama.",
          mati: !!masalahSimpan,
        },
      ];

  function konfirmasi() {
    if (mode === "tetap") return kirim({ mode: "tetap" });
    if (mode === "sekarang") return kirim({ mode: "sekarang" });
    if (mode === "simpan") return kirim({ mode: "simpan" });
    const waktu = `${tanggal}T${jam}`;
    const salah = waktuWIBValid(waktu);
    if (salah) return setGalat(salah);
    kirim({ mode: "jadwal", waktu });
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) tutup(); }}>
      <DialogContent className={cn("max-h-[calc(100dvh-2rem)] min-w-0 overflow-y-auto", lebar ? "sm:max-w-2xl" : "sm:max-w-lg")}>
        <DialogHeader>
          <DialogTitle className="wrap-anywhere">{perintah} {nama || "data ini"}?</DialogTitle>
          <DialogDescription>Pilih kapan isian ini mulai berlaku.</DialogDescription>
        </DialogHeader>
        {children}
        {tolak && (
          <div role="alert" className="space-y-2 rounded-lg bg-destructive/10 p-3 text-sm">
            <p className="font-semibold">
              {masalahSimpan || jadwalWaktu ? "Belum bisa disimpan" : `Belum bisa ${jadi} sekarang atau dijadwalkan`}
            </p>
            <p>{tolak}</p>
            {perbaiki && (
              <Button type="button" variant="outline" size="sm" onClick={perbaiki}>
                Perbaiki
              </Button>
            )}
          </div>
        )}
        <ToggleGroup
          type="single"
          bentuk="kartu"
          aria-label="Waktu berlaku"
          className="sm:flex-col"
          value={mode}
          onValueChange={(v) => {
            if (v) {
              setMode(v as Mode);
              setGalat("");
            }
          }}
        >
          {opsi.map((o) => (
            <ToggleGroupItem key={o.nilai} value={o.nilai} disabled={o.mati} className="min-h-0 disabled:opacity-50 sm:flex-none">
              <span className="font-semibold">{o.judul}</span>
              <span className="text-xs font-normal text-muted-foreground">{o.ket}</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {mode === "jadwal" && (
          <div className="grid grid-cols-2 gap-3">
            <Isian label="Tanggal">
              <PilihTanggal nilai={tanggal} ubah={(v) => { setTanggal(v); setGalat(""); }} min={sekarangWIB().slice(0, 10)} />
            </Isian>
            <Isian label="Jam (WIB)">
              <PilihJam label="Jam WIB" value={jam} ubah={(v) => { setJam(v); setGalat(""); }} />
            </Isian>
          </div>
        )}
        {galat && <p role="alert" className="text-sm text-destructive">{galat}</p>}
        <DialogFooter className="flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={tutup}>
            Batal
          </Button>
          <Button type="button" disabled={opsi.find((o) => o.nilai === mode)?.mati} onClick={konfirmasi}>
            {mode === "simpan" || mode === "tetap" ? "Simpan" : mode === "jadwal" ? "Jadwalkan" : `${perintah} sekarang`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function KonfirmasiMatikanKasir({
  open,
  nama,
  jadwalWaktu,
  keterangan,
  tutup,
  konfirmasi,
}: {
  open: boolean;
  nama: string;
  jadwalWaktu?: string;
  keterangan?: string;
  tutup: () => void;
  konfirmasi: () => void;
}) {
  const ikut = jadwalWaktu ? ` Jadwal ${formatWaktuWIB(jadwalWaktu)} ikut dibatalkan.` : "";
  return (
    <DialogKonfirmasi
      open={open}
      judul={`Matikan Tampil di kasir untuk ${nama}?`}
      deskripsi={(keterangan ?? `${nama} berhenti dijual di semua outlet. Isinya tidak dihapus.`) + ikut}
      labelAksi="Simpan"
      tutup={tutup}
      konfirmasi={konfirmasi}
      fokusKembali={() => undefined}
    />
  );
}

