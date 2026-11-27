"use client";
import { useState, type FormEvent } from "react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import { jalankanCK } from "@ssn/db";
import { formatRupiah } from "../_bersama/isian";
import { galat, identitas, Isian, kartu, nilai, pilihan, StatusInduk, type Status } from "../_bersama/induk";
import type { Bahan } from "./data";
import { Frekuensi } from "./jadwal";

const kosong = () => ({
  key: crypto.randomUUID(),
  nama: "",
  sku: "",
  faktor: "1",
  harga: "",
  status: "aktif" as Status,
});
export function FormBahan({
  bahan,
  kategori,
  harga,
  kembali,
}: {
  bahan: Bahan | null;
  kategori: { id: string; nama: string }[];
  harga: boolean;
  kembali: (simpan: boolean) => void;
}) {
  const [units, setUnits] = useState(() =>
    bahan ? bahan.satuan.map((s) => ({ ...s, key: s.sku })) : [kosong()],
  );
  const [kat, setKat] = useState(bahan?.kategori_id ?? ""),
    [monitor, setMonitor] = useState(bahan?.monitor ?? false);
  const [error, setError] = useState(""),
    [sibuk, setSibuk] = useState(false);
  function ubah(idx: number, k: "nama" | "sku" | "faktor" | "harga", v: string) {
    setUnits((prev) => prev.map((s, i) => (i === idx ? { ...s, [k]: v } : s)));
  }
  async function simpan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sibuk) return;
    const f = new FormData(e.currentTarget);
    setSibuk(true);
    setError("");
    try {
      await jalankanCK("ck_simpan_bahan", {
        id: bahan?.id,
        nama: nilai(f, "nama"),
        sku: nilai(f, "sku"),
        status: nilai(f, "status") as Status,
        kategori_id: kat === "baru" ? undefined : kat || undefined,
        kategori_baru: kat === "baru" ? nilai(f, "kategori_baru") : undefined,
        min_stok: Number(nilai(f, "min")),
        monitor,
        frekuensi_opname: JSON.parse(nilai(f, "jadwal")),
        satuan: units.map((s) => ({
          satuan: s.nama.trim(),
          sku: s.sku.trim(),
          konversi_ke_dasar: Number(s.faktor),
          harga_beli: harga && s.harga !== "" ? Number(s.harga) : undefined,
          status: s.status,
        })),
      });
      kembali(true);
    } catch (e) {
      setError(galat(e));
    } finally {
      setSibuk(false);
    }
  }
  return (
    <section className="min-w-0 space-y-4">
      <h1 className="text-2xl font-semibold">Bahan Baku</h1>
      <form onSubmit={simpan} className="space-y-4">
        <div className={kartu}>
          <h2 className="text-lg font-semibold">{bahan ? "Ubah" : "Buat"} bahan baku</h2>
          <div className={identitas}>
            <Isian label="Nama bahan">
              <Input name="nama" defaultValue={bahan?.nama} required />
            </Isian>
            <Isian label="SKU bahan">
              <Input name="sku" defaultValue={bahan?.sku} required />
            </Isian>
            <Isian label="Kategori">
              <select className={pilihan} value={kat} onChange={(e) => setKat(e.target.value)}>
                <option value="">Pilih kategori</option>
                {kategori.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.nama}
                  </option>
                ))}
                <option value="baru">+ Kategori baru</option>
              </select>
            </Isian>
            <StatusInduk nilai={bahan?.status} />
          </div>
          {kat === "baru" && (
            <Isian label="Kategori baru">
              <Input name="kategori_baru" required />
            </Isian>
          )}
        </div>
        <div className={kartu}>
          <h2 className="text-lg font-semibold">Satuan bahan</h2>
          {units.map((s, i) => (
            <fieldset className="grid min-w-0 gap-3 border-t pt-3 sm:grid-cols-2 xl:grid-cols-4" key={s.key}>
              <legend className="font-medium">{i === 0 ? "Satuan dasar" : "Satuan " + (i + 1)}</legend>
              <Isian label="Nama satuan">
                <Input
                  required
                  disabled={!!bahan && i === 0}
                  value={s.nama}
                  onChange={(e) => ubah(i, "nama", e.target.value)}
                />
              </Isian>
              <Isian label={"Konversi ke " + (units[0]?.nama || "dasar")}>
                <Input
                  required
                  disabled={i === 0}
                  type="number"
                  step="any"
                  min="0.000000000001"
                  value={s.faktor}
                  onChange={(e) => ubah(i, "faktor", e.target.value)}
                />
              </Isian>
              <Isian label="SKU satuan">
                <Input required value={s.sku} onChange={(e) => ubah(i, "sku", e.target.value)} />
              </Isian>
              {harga && (
                <>
                  <Isian label="Harga beli">
                    <Input
                      type="number"
                      step="any"
                      min="0"
                      value={s.harga}
                      onChange={(e) => ubah(i, "harga", e.target.value)}
                    />
                  </Isian>
                  <p className="text-sm">
                    Harga modal ·{" "}
                    {bahan?.modal != null && s.faktor ? formatRupiah(bahan.modal * Number(s.faktor)) : "—"}
                  </p>
                </>
              )}
              {i > 0 && (
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => setUnits(units.filter((_, idx) => i !== idx))}
                >
                  Hapus satuan
                </Button>
              )}
            </fieldset>
          ))}
          {units.length < 3 && (
            <Button
              variant="outline"
              type="button"
              onClick={() => setUnits([...units, { ...kosong(), faktor: "" }])}
            >
              Tambah satuan
            </Button>
          )}
        </div>
        <div className={kartu}>
          <h2 className="text-lg font-semibold">Persediaan</h2>
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-1">
              <p>Monitor</p>
              <Button
                aria-label="Monitor"
                role="switch"
                aria-checked={monitor}
                type="button"
                variant="outline"
                className={
                  monitor ? "rounded-full bg-success text-success-foreground" : "rounded-full bg-muted"
                }
                onClick={() => setMonitor(!monitor)}
              >
                {monitor ? "ON" : "OFF"}
              </Button>
            </div>
            <Isian label={"Min (" + (units[0]?.nama || "satuan dasar") + ")"}>
              <Input
                name="min"
                type="number"
                min="0"
                step="0.001"
                defaultValue={bahan?.min_stok ?? 0}
                required
              />
            </Isian>
          </div>
          <Frekuensi tersimpan={bahan?.frekuensi_opname} />
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={sibuk} onClick={() => kembali(false)}>
            Batal
          </Button>
          <Button disabled={sibuk}>Simpan</Button>
        </div>
      </form>
    </section>
  );
}
