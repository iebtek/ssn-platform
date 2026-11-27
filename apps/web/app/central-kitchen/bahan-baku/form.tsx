"use client";
import { KepalaDetail } from "../_bersama/kepala-detail";
import { Pilihan } from "../_bersama/pilihan";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { LockKeyhole, Plus, Trash2 } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksSel } from "../_bersama/tabel-dasar";
import { Status as LencanaStatus } from "../_bersama/status";
import { latarIsian } from "../_bersama/kartu-catatan";
import { Card } from "../../gaya/b/_ui/card";
import { formHalaman, ringkasanKelas, tombolUtamaHP } from "../_bersama/tabel";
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
  galatDaftar,
}: {
  bahan: Bahan | null;
  kategori: { id: string; nama: string }[];
  harga: boolean;
  kembali: (simpan: boolean) => void;
  galatDaftar?: ReactNode;
}) {
  const petunjukNama = useId();
  const [aktif, setAktif] = useState(bahan?.status !== "nonaktif");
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
      <KepalaDetail judul="Bahan Baku" status={aktif ? "Aktif" : "Nonaktif"}
        identitas={bahan ? bahan.sku + " · " + bahan.nama : "Data baru"}
        kembali={<KembaliInduk judul="Bahan Baku" kembali={() => kembali(false)} />} />
      {galatDaftar}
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
            <StatusInduk nilai={bahan?.status} onUbah={setAktif} />
          </div>
          {kat === "baru" && (
            <Isian label="Kategori baru">
              <Input name="kategori_baru" required />
            </Isian>
          )}
        </Card>
        <Card className={kartu}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Satuan bahan</h2>
            {units.length < 3 && (
              <Button
                variant="outline"
                type="button"
                onClick={() => setUnits([...units, { ...kosong(), faktor: "" }])}
              >
                <Plus className="size-4" aria-hidden="true" />
                Tambah satuan
              </Button>
            )}
          </div>
          <div className="min-w-0 overflow-hidden rounded-lg border">
            <Table aria-label="Satuan bahan" className="bg-background [&_input]:text-ellipsis">
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead scope="col" className="sticky left-0 z-10 w-full bg-muted">
                    Nama Satuan
                  </TableHead>
                  <TableHead scope="col" angka>
                    Konversi ke {units[0]?.nama || "dasar"}
                  </TableHead>
                  <TableHead scope="col">SKU Satuan</TableHead>
                  {harga && (
                    <>
                      <TableHead scope="col" angka>Harga Beli (Rp)</TableHead>
                      <TableHead scope="col" angka>Harga Modal (Rp)</TableHead>
                    </>
                  )}
                  <TableHead scope="col">Status</TableHead>
                  <TableHead scope="col"><span className="sr-only">Aksi</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {units.map((s, i) => {
                  const dasar = i === 0;
                  const konversi = "Konversi ke " + (units[0]?.nama || "dasar");
                  const modal = bahan?.modal != null && s.faktor
                    ? formatUangP3(bahan.modal * Number(s.faktor))
                    : "—";
                  return (
                    <TableRow key={s.key} aria-label={dasar ? "Satuan dasar" : "Satuan " + (i + 1)}
                      className={dasar ? "bg-muted" : undefined}>
                      <TableCell className={"sticky left-0 z-10 min-w-40 " + (dasar ? "bg-muted" : "bg-background")}>
                        <div className="relative max-w-90">
                          <label htmlFor={s.key + "-nama"} className="sr-only">Nama satuan</label>
                          <Input
                            id={s.key + "-nama"}
                            className={(dasar ? "pr-22 text-ellipsis " : "text-ellipsis ") + latarIsian}
                            required
                            disabled={!!bahan && dasar}
                            title={s.nama}
                            value={s.nama}
                            onChange={(e) => ubah(i, "nama", e.target.value)}
                          />
                          {dasar && (
                            <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 whitespace-nowrap text-xs text-muted-foreground">
                              · satuan dasar
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell angka className="min-w-28 [&_input]:text-right">
                        <label htmlFor={s.key + "-faktor"} className="sr-only">{konversi}</label>
                        <Angka
                          id={s.key + "-faktor"}
                          wajib
                          positif
                          disabled={dasar}
                          value={s.faktor}
                          ubah={(v) => ubah(i, "faktor", v)}
                        />
                      </TableCell>
                      <TableCell className="min-w-28">
                        <label htmlFor={s.key + "-sku"} className="sr-only">SKU satuan</label>
                        <Input id={s.key + "-sku"} className={latarIsian} placeholder="Opsional"
                          title={s.sku} value={s.sku} onChange={(e) => ubah(i, "sku", e.target.value)} />
                      </TableCell>
                      {harga && (
                        <>
                          <TableCell angka className="min-w-28 [&_input]:text-right [&_input]:placeholder:text-muted-foreground">
                            <label htmlFor={s.key + "-harga"} className="sr-only">Harga beli</label>
                            <Angka id={s.key + "-harga"} uang placeholder="0" value={s.harga}
                              ubah={(v) => ubah(i, "harga", v)} />
                          </TableCell>
                          <TableCell angka>
                            <div className="flex h-9 items-center justify-end tabular-nums">
                              <TeksSel>{modal}</TeksSel>
                            </div>
                          </TableCell>
                        </>
                      )}
                      <TableCell><LencanaStatus nilai={s.status === "aktif" ? "Aktif" : "Nonaktif"} /></TableCell>
                      <TableCell className="text-right">
                        {dasar ? (
                          <span
                            role="img"
                            aria-label="Satuan dasar tidak bisa dihapus"
                            title="Satuan dasar tidak bisa dihapus"
                            className="inline-flex size-9 items-center justify-center text-muted-foreground"
                          >
                            <LockKeyhole className="size-4" aria-hidden="true" />
                          </span>
                        ) : (
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            className="invoice-remove"
                            aria-label={"Hapus satuan " + (i + 1)}
                            title={s.nama ? "Hapus " + s.nama : "Hapus satuan " + (i + 1)}
                            onClick={() => setUnits((lama) => lama.filter((item) => item.key !== s.key))}
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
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
            <Button className={tombolUtamaHP} disabled={sibuk}>Simpan</Button>
          </div>
        </section>
      </form>
    </section>
  );
}
