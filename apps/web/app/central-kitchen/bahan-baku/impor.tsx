"use client";
import { TombolTemplateImport } from "../_bersama/tombol-template-import";
import { namaiPenjagaFokus } from "../_bersama/fokus";
import { useId, useRef, useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { Trash2 } from "lucide-react";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "../../gaya/b/_ui/dialog";
import { db, pesanGalatCK } from "@ssn/db";
import type { bacaImpor } from "./baca-impor";
import { panjangNama, maksNama, pesanBatasNama, periksaNamaImpor } from "./batas-nama";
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
        onChange={(e) => { pilih(e.target.files?.[0]); e.currentTarget.value = ""; }}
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
        {file && <Button type="button" variant="ghost" size="icon" disabled={disabled} aria-label={"Hapus " + label} onClick={() => pilih(undefined)}>
          <Trash2 aria-hidden />
        </Button>}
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
  const [namaDitolak, setNamaDitolak] = useState<{ jenis: string; nama: string; baris: number }[]>([]);
  const [lap, setLap] = useState<ReturnType<typeof bacaImpor>>(),
    [error, setError] = useState("");
  const [hasil, setHasil] = useState(""),
    [sibuk, setSibuk] = useState(false);
  async function bacaBatas(hasil: ReturnType<typeof bacaImpor>) {
    const jenisBarang = ["bahan", "produk"] as const;
    const adaNamaPanjang = jenisBarang.some((jenis) =>
      hasil.data[jenis].some(({ nama }) => panjangNama(nama) > maksNama),
    );
    const ditolak = adaNamaPanjang ? await periksaNamaImpor(hasil.data) : { bahan: [], produk: [] };
    setNamaDitolak(jenisBarang.flatMap((jenis) => ditolak[jenis].map((nama) => ({
      jenis, nama, baris: hasil.cariBarisNama(jenis, nama),
    }))));
  }
  async function periksa() {
    if (!excel || sibuk) return;
    setSibuk(true);
    setError("");
    try {
      const { bacaImpor } = await import("./baca-impor");
      const hasil = bacaImpor(await excel.arrayBuffer(), await csv?.text());
      await bacaBatas(hasil);
      setLap(hasil);
    } catch (e) {
      setError(galat(e).replace(/\bimpor\b/g, "import"));
    } finally {
      setSibuk(false);
    }
  }
  async function simpan() {
    if (!lap || sibuk || namaDitolak.length) return;
    setSibuk(true);
    setError("");
    try {
      const { data, error } = await db().rpc("ck_impor_awal", { data: lap.data });
      if (error) {
        if (error.message === pesanBatasNama) await bacaBatas(lap);
        throw new Error(error.message === pesanBatasNama ? pesanBatasNama : pesanGalatCK(error));
      }
      if (!data || typeof data !== "object" || Array.isArray(data))
        throw new Error("Ringkasan import tidak terbaca.");
      window.dispatchEvent(new Event("ssn:mutasi-ck"));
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
      setError(galat(e).replace(/\bimpor\b/g, "import"));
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
          setNamaDitolak([]);
          setHasil("");
          setError("");
        }
        aturTerbuka(v);
      }}
    >
      <DialogContent ref={namaiPenjagaFokus} className="max-h-[85dvh] overflow-y-auto">
        <DialogTitle>Import data awal</DialogTitle>
        <DialogDescription>
          {hasil ? "Hasil penyimpanan data induk." : "Periksa laporan berkas sebelum menyimpan."}
        </DialogDescription>
        {error && <PesanInduk gagal>{error}</PesanInduk>}
        {hasil ? (
          <PesanInduk>{hasil}</PesanInduk>
        ) : (
          <>
            <TombolTemplateImport jenis="data-awal" disabled={sibuk} gagal={setError} />
            <PilihanBerkas
              label="Berkas stok (.xlsx)"
              accept=".xlsx"
              file={excel}
              disabled={sibuk}
              pilih={(file) => {
                setExcel(file);
                setLap(undefined);
                setError("");
              }}
            />
            <p className="text-sm text-muted-foreground">
              Pakai tab Supplier di berkas stok, atau pilih berkas supplier (.csv) di bawah.
            </p>
            <PilihanBerkas
              label="Berkas supplier (.csv)"
              accept=".csv"
              file={csv}
              disabled={sibuk}
              pilih={(file) => {
                setCsv(file);
                setLap(undefined);
                setError("");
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
                {namaDitolak.length > 0 && (
                  <div>
                    <PesanInduk gagal>{pesanBatasNama}. Perbaiki nama berikut di berkas, lalu unggah ulang.</PesanInduk>
                    <ul className="space-y-2 py-2 text-sm">
                      {namaDitolak.map(({ jenis, nama, baris }, i) => (
                        <li key={i}>{jenis}{baris > 0 && " · baris " + formatNumber(baris)} · {nama} · {pesanBatasNama}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <Button disabled={sibuk || namaDitolak.length > 0} onClick={simpan}>
                  Konfirmasi import
                </Button>
              </>
            ) : (
              <Button disabled={!excel || sibuk} onClick={periksa}>
                Periksa berkas
              </Button>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
