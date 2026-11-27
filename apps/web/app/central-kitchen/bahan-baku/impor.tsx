"use client";
import { namaiPenjagaFokus } from "../_bersama/fokus";
import { useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "../../gaya/b/_ui/dialog";
import { db, pesanGalatCK } from "@ssn/db";
import type { bacaImpor } from "./baca-impor";
import { galat, Isian } from "../_bersama/induk";

export function DialogImpor({ selesai }: { selesai: () => void }) {
  const [open, setOpen] = useState(false),
    [excel, setExcel] = useState<File>(),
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
      setHasil("Dibuat " + data.dibuat + " · Diperbarui " + data.diperbarui + " · Dilewati " + data.dilewati);
      selesai();
    } catch (e) {
      setError(galat(e));
    } finally {
      setSibuk(false);
    }
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (sibuk) return;
        if (v) {
          setExcel(undefined);
          setCsv(undefined);
          setLap(undefined);
          setHasil("");
          setError("");
        }
        setOpen(v);
      }}
    >
      <DialogTrigger render={<Button variant="outline" />}>Impor data awal</DialogTrigger>
      <DialogContent ref={namaiPenjagaFokus} className="max-h-[85dvh] overflow-y-auto">
        <DialogTitle>Impor data awal</DialogTitle>
        <DialogDescription>
          {hasil ? "Hasil penyimpanan data induk." : "Periksa laporan kedua berkas sebelum menyimpan."}
        </DialogDescription>
        {hasil ? (
          <p role="status">{hasil}</p>
        ) : (
          <>
            <Isian label="CK Stock (4).xlsx">
              <Input
                type="file"
                accept=".xlsx"
                disabled={sibuk}
                onChange={(e) => {
                  setExcel(e.target.files?.[0]);
                  setLap(undefined);
                }}
              />
            </Isian>
            <Isian label="supplier-awal.csv">
              <Input
                type="file"
                accept=".csv"
                disabled={sibuk}
                onChange={(e) => {
                  setCsv(e.target.files?.[0]);
                  setLap(undefined);
                }}
              />
            </Isian>
            {lap ? (
              <>
                <p role="status">
                  {lap.data.bahan.length} bahan · {lap.data.produk.length} produk · {lap.data.supplier.length}{" "}
                  supplier
                </p>
                <details>
                  <summary>Catatan pemeriksaan ({lap.laporan.length})</summary>
                  <ul className="space-y-2 py-2 text-sm">
                    {lap.laporan.map((r, i) => (
                      <li key={i}>
                        {r.sumber} · baris {r.baris} {r.nama} · {r.jenis} · {r.alasan} {r.nilai}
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
        {error && <p role="alert">{error}</p>}
      </DialogContent>
    </Dialog>
  );
}
