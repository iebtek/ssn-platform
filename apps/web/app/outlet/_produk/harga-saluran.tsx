"use client";

import { useId, type ReactNode } from "react";
import { Switch } from "@ssn/ui/components/switch";
import { cn } from "@ssn/ui/utils";
import { formatIsianAngka } from "../../central-kitchen/_bersama/format-isian-angka";
import { Isian } from "../../central-kitchen/_bersama/induk";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { latarIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../central-kitchen/_bersama/tabel-dasar";
import { formatRupiahProduk, hargaKeTeks, saluranTambahan, teksKeHarga, type HargaSaluran as HargaSaluranData } from "../_bersama/produk-logika";

const tabelPutih = "bg-background [&_tbody_td]:bg-background [&_thead_th]:bg-muted";

function IsianRupiah({
  id,
  value,
  ubah,
  wajib,
  disabled,
  placeholder,
  rataKanan,
  ariaLabel,
}: {
  id?: string;
  value: string;
  ubah: (nilai: string) => void;
  wajib?: boolean;
  disabled?: boolean;
  placeholder?: string;
  rataKanan?: boolean;
  ariaLabel?: string;
}) {
  const pecahan = value.split(".")[1];
  const teks = value.replace(".", ",");
  const tampil = formatIsianAngka(teks, teks.length)?.tampil ?? teks;
  const sah =
    !value ||
    (/^\d+(\.\d*)?$/.test(value) &&
      Number.isFinite(Number(value)) &&
      (pecahan?.length ?? 0) <= 2);

  return (
    <div className="relative min-w-0">
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-y-0 flex items-center text-muted-foreground select-none",
          rataKanan ? "left-2 text-xs sm:left-2.5 sm:text-sm" : "left-2.5 text-sm",
          disabled && "opacity-50",
        )}
      >
        Rp
      </span>
      <InputAngka
        id={id}
        aria-label={ariaLabel}
        className={cn(
          latarIsian,
          "h-9 tabular-nums",
          rataKanan ? "pl-7 pr-2 text-right sm:pl-8 sm:pr-2.5" : "pl-8 text-left",
        )}
        desimal={2}
        placeholder={placeholder}
        value={tampil}
        required={wajib}
        disabled={disabled}
        ref={(el) => {
          el?.setCustomValidity(sah ? "" : "Periksa nilai dan jumlah angka desimal.");
        }}
        onPaste={(e) => {
          e.preventDefault();
          if (disabled) return;
          const bersih = (e.clipboardData?.getData("text") ?? "").trim().replace(/^Rp\s*/i, "").trim();
          if (!/\d/.test(bersih)) return;
          const input = e.currentTarget;
          const awal = input.selectionStart ?? input.value.length;
          const akhir = input.selectionEnd ?? input.value.length;
          const gabungan = input.value.slice(0, awal) + bersih + input.value.slice(akhir);
          const hasil = formatIsianAngka(gabungan, awal + bersih.length, { desimal: 2 });
          if (!hasil) return;
          ubah(hasil.nilai.replaceAll(".", "").replace(",", "."));
        }}
        onBlur={() => {
          if (value && Number(value) === 0) ubah("0");
        }}
        ubah={(nilai) => ubah(nilai.replaceAll(".", "").replace(",", "."))}
      />
    </div>
  );
}

export function HargaSaluran({
  harga,
  aktif,
  boleh,
  ubah,
  ubahAktif,
  sebelum,
  labelTabel = "Harga saluran",
}: {
  harga: HargaSaluranData;
  aktif: boolean;
  boleh: boolean;
  ubah: (baru: HargaSaluranData) => void;
  ubahAktif: (aktif: boolean) => void;
  sebelum?: ReactNode;
  labelTabel?: string;
}) {
  const idSakelar = useId();
  const idPanel = useId();

  return (
    <div className="min-w-0 space-y-3">
      <div
        className={
          sebelum
            ? "grid min-w-0 gap-3.5 md:grid-cols-[minmax(0,1fr)_minmax(9.5rem,12rem)_auto] md:items-end"
            : "flex flex-col gap-2.5 md:flex-row md:flex-wrap md:items-end md:gap-x-5 md:gap-y-3"
        }
      >
        {sebelum}
        <div className={sebelum ? "min-w-0" : "w-full min-w-0 md:w-64"}>
          <Isian label="Harga Kasir *">
            <IsianRupiah
              wajib
              disabled={!boleh}
              value={hargaKeTeks(harga.kasir)}
              ubah={(v) => ubah({ ...harga, kasir: teksKeHarga(v) })}
            />
          </Isian>
        </div>
        <div className="flex min-h-9 items-center gap-2.5">
          <Switch
            id={idSakelar}
            className="h-9"
            aria-label="Harga saluran"
            aria-controls={aktif ? idPanel : undefined}
            checked={aktif}
            disabled={!boleh}
            onCheckedChange={ubahAktif}
          />
          <label
            htmlFor={idSakelar}
            className={cn(
              "text-sm font-medium whitespace-nowrap select-none",
              boleh ? "cursor-pointer" : "opacity-50",
            )}
          >
            Harga saluran
          </label>
        </div>
      </div>
      {aktif && (
        <div id={idPanel} className="overflow-hidden rounded-lg border">
          <Table aria-label={labelTabel} className={tabelPutih}>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead className="w-full">Saluran</TableHead>
                <TableHead angka className="w-40 min-w-40 sm:w-52 sm:min-w-48">
                  Harga
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {saluranTambahan.map((kanal) => {
                const kunci = kanal.toLowerCase() as keyof Omit<HargaSaluranData, "kasir">;
                const nilai = harga[kunci];
                return (
                  <TableRow key={kanal}>
                    <TableCell className="font-medium">{kanal}</TableCell>
                    <TableCell angka className="w-40 min-w-40 sm:w-52 sm:min-w-48">
                      {boleh ? (
                        <IsianRupiah
                          rataKanan
                          ariaLabel={"Harga " + kanal}
                          placeholder="Ikuti Kasir"
                          value={hargaKeTeks(nilai)}
                          ubah={(baru) => ubah({ ...harga, [kunci]: teksKeHarga(baru) })}
                        />
                      ) : nilai === null || nilai === undefined ? (
                        <span className="text-muted-foreground">Ikuti Kasir</span>
                      ) : (
                        <span className="font-medium tabular-nums">{formatRupiahProduk(nilai)}</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

export const DialogHargaSaluran = HargaSaluran;
