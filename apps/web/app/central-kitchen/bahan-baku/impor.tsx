"use client";
import { namaiPenjagaFokus } from "../_bersama/fokus";
import { useId, useRef, useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "../../gaya/b/_ui/dialog";
import { db, pesanGalatCK } from "@ssn/db";
import type { bacaImpor } from "./baca-impor";
import { formatUangP3 } from "./uang";
import { formatNumber } from "@ssn/domain";
import { galat, PesanInduk } from "../_bersama/induk";

function PilihanBerkas({
  label,
  accept,
  file,
  disabled,
  pilih,
}: {
  label: string;
  accept: string;
  file?: File;
  disabled: boolean;
  pilih: (file?: File) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  return (
    <Field className="min-w-0">
      <FieldLabel id={id + "-label"} htmlFor={id}>
        {label}
      </FieldLabel>
      <input
        hidden
        ref={input}
        type="file"
        accept={accept}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => pilih(e.target.files?.[0])}
      />
      <div className="flex min-w-0 items-center gap-2">
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          aria-labelledby={id + "-aksi " + id + "-label"}
          aria-describedby={id + "-nama"}
          onClick={() => input.current?.click()}
        >
          <span id={id + "-aksi"}>Pilih berkas</span>
        </Button>
        <span
          id={id + "-nama"}
          aria-live="polite"
          className="min-w-0 break-all text-sm text-muted-foreground"
        >
          {file?.name || "Belum ada berkas"}
        </span>
      </div>
    </Field>
  );
}

export function DialogImpor({
  selesai,
  terbuka,
  aturTerbuka,
}: {
  selesai: () => void;
  terbuka: boolean;
  aturTerbuka: (nilai: boolean) => void;
}) {
  const [excel, setExcel] = useState<File>(),
    [csv, setCsv] = useState<File>();
  const [lap, setLap] = useState<ReturnType<typeof bacaImpor>>(),
    [error, setError] = useState("");
  const [hasil, setHasil] = useState(""),
    [sibuk, setSibuk] = useState(false);
  async function periksa() {
    if (!excel || !csv || sibuk) return;
    setSibuk(true);
    setError("");
    try {
      const { bacaImpor } = await import("./baca-impor");
      setLap(bacaImpor(await excel.arrayBuffer(), await csv.text()));
    } catch (e) {
      setError(galat(e));
    } finally {
      setSibuk(false);
    }
  }
  async function simpan() {
    if (!lap || sibuk) return;
    setSibuk(true);
    setError("");
    try {
      const { data, error } = await db().rpc("ck_impor_awal", { data: lap.data });
      if (error) throw new Error(pesanGalatCK(error));
      if (!data || typeof data !== "object" || Array.isArray(data))
        throw new Error("Ringkasan impor tidak terbaca.");
      setHasil(
        "Dibuat " +
          formatNumber(Number(data.dibuat)) +
          " · Diperbarui " +
          formatNumber(Number(data.diperbarui)) +
          " · Dilewati " +
          formatNumber(Number(data.dilewati)),
      );
      selesai();
    } catch (e) {
      setError(galat(e));
    } finally {
      setSibuk(false);
    }
  }
  return (
    <Dialog
      open={terbuka}
      onOpenChange={(v) => {
        if (sibuk) return;
        if (v) {
          setExcel(undefined);
          setCsv(undefined);
          setLap(undefined);
          setHasil("");
          setError("");
        }
        aturTerbuka(v);
      }}
    >
      <DialogTrigger render={<Button variant="outline" />}>Impor data awal</DialogTrigger>
      <DialogContent ref={namaiPenjagaFokus} className="max-h-[85dvh] overflow-y-auto">
        <DialogTitle>Impor data awal</DialogTitle>
        <DialogDescription>
          {hasil ? "Hasil penyimpanan data induk." : "Periksa laporan kedua berkas sebelum menyimpan."}
        </DialogDescription>
        {error && <PesanInduk gagal>{error}</PesanInduk>}
        {hasil ? (
          <PesanInduk>{hasil}</PesanInduk>
        ) : (
          <>
            <PilihanBerkas
              label="Berkas stok (.xlsx)"
              accept=".xlsx"
              file={excel}
              disabled={sibuk}
              pilih={(file) => {
                setExcel(file);
                setLap(undefined);
              }}
            />
            <PilihanBerkas
              label="Berkas supplier (.csv)"
              accept=".csv"
              file={csv}
              disabled={sibuk}
              pilih={(file) => {
                setCsv(file);
                setLap(undefined);
              }}
            />
            {lap ? (
              <>
                <p role="status">
                  {formatNumber(lap.data.bahan.length)} bahan · {formatNumber(lap.data.produk.length)} produk
                  · {formatNumber(lap.data.supplier.length)} supplier
                </p>
                <details>
                  <summary>Catatan pemeriksaan ({formatNumber(lap.laporan.length)})</summary>
                  <ul className="space-y-2 py-2 text-sm">
                    {lap.laporan.map((r, i) => (
                      <li key={i}>
                        {r.sumber} · baris {formatNumber(r.baris)} {r.nama} · {r.jenis} · {r.alasan}{" "}
                        {r.alasan.startsWith("Harga modal") && r.nilai
                          ? formatUangP3(Number(r.nilai))
                          : r.nilai}
                      </li>
                    ))}
                  </ul>
                </details>
                <Button disabled={sibuk} onClick={simpan}>
                  Konfirmasi impor
                </Button>
              </>
            ) : (
              <Button disabled={!excel || !csv || sibuk} onClick={periksa}>
                Periksa berkas
              </Button>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
