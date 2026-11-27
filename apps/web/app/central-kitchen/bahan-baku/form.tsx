"use client";
import { Pilihan } from "../_bersama/pilihan";
import { useId, useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import { FieldSet } from "../../gaya/b/_ui/field";
import { Card } from "../../gaya/b/_ui/card";
import { formHalaman, judulHalaman, ringkasanKelas } from "../_bersama/tabel";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import { jalankanCK } from "@ssn/db";
import { formatUangP3 } from "./uang";
import {
  galat,
  KembaliInduk,
  PesanInduk,
  periksaForm,
  Sakelar,
  identitas,
  Isian,
  kartu,
  nilai,
  StatusInduk,
  type Status,
} from "../_bersama/induk";
import type { Bahan } from "./data";
import { Angka } from "./angka";
import { maksNama, panjangNama, pesanBatasNama } from "./batas-nama";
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
  const petunjukNama = useId();
  const [nama, setNama] = useState(bahan?.nama ?? "");
  const jumlahKarakter = panjangNama(nama);
  const namaKepanjangan = jumlahKarakter > maksNama && nama.trim() !== bahan?.nama;
  const [units, setUnits] = useState(() =>
    bahan ? bahan.satuan.map((s) => ({ ...s, key: crypto.randomUUID() })) : [kosong()],
  );
  const [min, setMin] = useState(String(bahan?.min_stok ?? 0));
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
    const masalah = periksaForm(e.currentTarget);
    if (masalah) {
      setError(masalah);
      return;
    }
    if (namaKepanjangan) {
      setError(pesanBatasNama);
      e.currentTarget.querySelector<HTMLInputElement>("[name=nama]")?.focus();
      return;
    }
    const f = new FormData(e.currentTarget);
    if (!nilai(f, "sku")) {
      setError("SKU bahan wajib diisi.");
      return;
    }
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
        min_stok: Number(min),
        monitor,
        frekuensi_opname: JSON.parse(nilai(f, "jadwal")),
        satuan: units.map((s) => ({
          satuan: s.nama.trim(),
          sku: s.sku.trim() || null,
          konversi_ke_dasar: Number(s.faktor),
          harga_beli: harga && s.harga !== "" ? Number(s.harga) : undefined,
          status: s.status,
        })),
      });
      kembali(true);
    } catch (e) {
      setError(e instanceof Error && e.cause && typeof e.cause === "object" && "message" in e.cause && e.cause.message === pesanBatasNama ? pesanBatasNama : galat(e));
    } finally {
      setSibuk(false);
    }
  }
  return (
    <section className={formHalaman}>
      <KembaliInduk judul="Bahan Baku" kembali={() => kembali(false)} />
      <h1 className={judulHalaman}>Bahan Baku</h1>
      {error && <PesanInduk gagal>{error}</PesanInduk>}
      <form noValidate onSubmit={simpan} className="flex flex-1 flex-col gap-4">
        <Card className={kartu}>
          <h2 className="text-base font-semibold">{bahan ? "Ubah" : "Buat"} bahan baku</h2>
          <div className={identitas}>
            <div className="min-w-0 space-y-1">
              <Isian label="Nama bahan">
                <Input name="nama" value={nama} required onChange={(e) => setNama(e.target.value)}
                  aria-invalid={namaKepanjangan} aria-describedby={petunjukNama} />
              </Isian>
              <p id={petunjukNama} className="text-sm text-muted-foreground">
                {jumlahKarakter}/{maksNama}{namaKepanjangan && " · " + pesanBatasNama}
              </p>
            </div>
            <Isian label="SKU bahan">
              <Input name="sku" defaultValue={bahan?.sku} required />
            </Isian>
            <Isian label="Kategori">
              <Pilihan
                value={kat}
                ubah={setKat}
                opsi={[
                  { label: "Pilih kategori", value: "" },
                  ...kategori.map((k) => ({ label: k.nama, value: k.id })),
                  { label: "+ Kategori baru", value: "baru" },
                ]}
              />
            </Isian>
            <StatusInduk nilai={bahan?.status} />
          </div>
          {kat === "baru" && (
            <Isian label="Kategori baru">
              <Input name="kategori_baru" required />
            </Isian>
          )}
        </Card>
        <Card className={kartu}>
          <h2 className="text-base font-semibold">Satuan bahan</h2>
          {units.map((s, i) => (
            <FieldSet
              key={s.key}
              aria-labelledby={"satuan-" + i}
              className="min-w-0 rounded-lg border bg-background p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 id={"satuan-" + i} className="font-semibold leading-6">
                  {i === 0 ? "Satuan dasar" : "Satuan " + (i + 1)}
                </h3>
                {i > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    className="invoice-remove mt-2"
                    aria-label={"Hapus satuan " + (i + 1)}
                    onClick={() => setUnits(units.filter((_, idx) => i !== idx))}
                  >
                    <Trash2 className="size-4" />
                    Hapus
                  </Button>
                )}
              </div>
              <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Isian label="Nama satuan">
                  <Input
                    required
                    disabled={!!bahan && i === 0}
                    value={s.nama}
                    onChange={(e) => ubah(i, "nama", e.target.value)}
                  />
                </Isian>
                <Isian label={"Konversi ke " + (units[0]?.nama || "dasar")}>
                  <Angka
                    wajib
                    positif
                    disabled={i === 0}
                    value={s.faktor}
                    ubah={(v) => ubah(i, "faktor", v)}
                  />
                </Isian>
                <Isian label="SKU satuan">
                  <Input value={s.sku} onChange={(e) => ubah(i, "sku", e.target.value)} />
                </Isian>
                {harga && (
                  <>
                    <Isian label="Harga beli">
                      <Angka uang value={s.harga} ubah={(v) => ubah(i, "harga", v)} />
                    </Isian>
                    <p className="text-sm">
                      Harga modal ·{" "}
                      {bahan?.modal != null && s.faktor ? formatUangP3(bahan.modal * Number(s.faktor)) : "—"}
                    </p>
                  </>
                )}
              </div>
            </FieldSet>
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
        </Card>
        <Card className={kartu}>
          <h2 className="text-base font-semibold">Persediaan</h2>
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-1">
              <p>Monitor</p>
              <Sakelar label="Monitor" aktif={monitor} ubah={setMonitor} />
            </div>
            <Isian label={"Min (" + (units[0]?.nama || "satuan dasar") + ")"}>
              <Angka value={min} ubah={setMin} wajib desimal={3} />
            </Isian>
          </div>
          <Frekuensi tersimpan={bahan?.frekuensi_opname} />
        </Card>
        <section aria-label="Ringkasan" className={ringkasanKelas}>
          <p className="text-sm md:text-base">Jumlah satuan · {units.length}</p>
          <div className="grid grid-cols-2 gap-2 md:flex md:justify-end">
            <Button type="button" variant="outline" disabled={sibuk} onClick={() => kembali(false)}>
              Batal
            </Button>
            <Button disabled={sibuk}>Simpan</Button>
          </div>
        </section>
      </form>
    </section>
  );
}
