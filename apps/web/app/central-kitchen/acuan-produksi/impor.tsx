"use client";

import { useRef, useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../gaya/b/_ui/dialog";
import { namaiPenjagaFokus } from "../_bersama/fokus";
import { PesanInduk } from "../_bersama/induk";
import { mutasiAcuan, type RingkasanImpor, type Sumber } from "./data-acuan";
import type { Produk } from "./resep";
import type { bacaResepImpor } from "@ssn/domain/impor";

const ringkas = (r: RingkasanImpor) =>
  "Dibuat " + r.dibuat + " · Dilewati " + r.dilewati + " · Perlu ditinjau " + r.perlu_tinjau;

type Hasil = ReturnType<typeof bacaResepImpor>;
export function DialogImporResep({ katalog, produk, tutup, selesai }: {
  katalog: { bahan: Sumber[]; produk: { id: string; nama: string; satuan_hasil: string; produk_induk_id: string | null }[] };
  produk: Produk[]; tutup: () => void; selesai: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [berkas, setBerkas] = useState<File>();
  const [pratinjau, setPratinjau] = useState<Hasil>();
  const [hasil, setHasil] = useState<RingkasanImpor>();
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const nama = new Map(katalog.produk.map((p) => [p.id, p.nama]));
  const kunci = (nilai: string) => nilai.trim().replace(/\s+/g, " ").toLowerCase();
  const jumlahNama = new Map<string, number>();
  for (const item of produk) {
    const nama = kunci(item.nama);
    jumlahNama.set(nama, (jumlahNama.get(nama) ?? 0) + 1);
  }
  const tersedia = (nama: string) => jumlahNama.get(kunci(nama)) === 1;
  const terpakai = new Set(produk.filter((p) => p.versi.length || p.pernahImpor).map((p) => kunci(p.nama)));
  const draf = pratinjau?.draf.filter((d) => tersedia(d.nama) && !terpakai.has(kunci(d.nama))) ?? [];
  const masalah = [...new Set([
    ...(pratinjau?.draf.filter((d) => d.perluTinjau || !tersedia(d.nama)).map((d) => d.nama) ?? []),
    ...([...(pratinjau?.laporan.masalah ?? []), ...(pratinjau?.laporan.ditolak ?? []),
      ...(pratinjau?.laporan.pertanyaan ?? []), ...(pratinjau?.laporan.peringatan ?? [])]
      .map((m) => [m.produk, m.sumber].filter(Boolean).join(" · ")).filter(Boolean)),
  ])];

  async function periksa() {
    if (!berkas || sibuk) return;
    setSibuk(true);
    setGalat("");
    try {
      const [{ read, utils }, { bacaResepImpor }] = await Promise.all([import("xlsx"), import("@ssn/domain/impor")]);
      const buku = read(await berkas.arrayBuffer(), { sheets: "HPP Database" });
      const tab = buku.Sheets["HPP Database"];
      if (!tab) throw new Error("Tab HPP Database tidak ditemukan.");
      setPratinjau(bacaResepImpor({
        baris: utils.sheet_to_json<(string | number | null)[]>(tab, { header: 1, range: 0, raw: true, defval: null, blankrows: true }),
        bahan: katalog.bahan.map((b) => ({ nama: b.nama, sku: b.sku, satuanDasar: b.satuan })),
        produk: katalog.produk.map((p) => ({ nama: p.nama, satuanDasar: p.satuan_hasil,
          produkInduk: p.produk_induk_id ? nama.get(p.produk_induk_id) : undefined })),
      }));
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Berkas resep tidak bisa dibaca.");
    } finally {
      setSibuk(false);
    }
  }
  async function simpan() {
    if (!pratinjau || sibuk) return;
    setSibuk(true);
    setGalat("");
    try {
      const calon = pratinjau.draf.filter((d) => tersedia(d.nama));
      const hasil = await mutasiAcuan("ck_impor_resep_draf", { draf: calon, usulanAcuanPacking: pratinjau.usulanAcuanPacking });
      setHasil({ ...hasil, dilewati: hasil.dilewati + pratinjau.draf.length - calon.length });
      selesai();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Impor resep gagal.");
    } finally {
      setSibuk(false);
    }
  }

  return <Dialog open onOpenChange={(open) => { if (!open && !sibuk) tutup(); }}>
    <DialogContent ref={namaiPenjagaFokus} className="max-h-[85dvh] overflow-y-auto">
      <DialogTitle>Impor Resep</DialogTitle>
      <DialogDescription>{hasil ? "Hasil penyimpanan draf resep." : "Periksa laporan berkas sebelum menyimpan resep sebagai draf."}</DialogDescription>
      {galat && <PesanInduk gagal>{galat}</PesanInduk>}
      {hasil ? <PesanInduk>{ringkas(hasil)}</PesanInduk> : <>
        <Field className="min-w-0">
          <FieldLabel htmlFor="pilih-resep">Berkas resep (.xlsx)</FieldLabel>
          <input hidden ref={input} aria-label="Berkas resep (.xlsx)" type="file" accept=".xlsx" disabled={sibuk}
            onChange={(e) => { setBerkas(e.target.files?.[0]); setPratinjau(undefined); setGalat(""); }} />
          <div className="flex min-w-0 items-center gap-2">
            <Button id="pilih-resep" variant="outline" disabled={sibuk} onClick={() => input.current?.click()}>Pilih berkas</Button>
            <span aria-live="polite" className="min-w-0 break-all text-sm text-muted-foreground">{berkas?.name || "Belum ada berkas"}</span>
          </div>
        </Field>
        {pratinjau && <>
          <PesanInduk>{ringkas({ dibuat: draf.length, dilewati: pratinjau.draf.length - draf.length,
            perlu_tinjau: draf.filter((d) => d.perluTinjau).length })}</PesanInduk>
          {!!masalah.length && <ul className="list-disc space-y-1 pl-5 text-sm">{masalah.map((item) => <li key={item}>{item}</li>)}</ul>}
        </>}
      </>}
      <div className="flex justify-end gap-2">
        <Button variant="outline" disabled={sibuk} onClick={tutup}>{hasil ? "Selesai" : "Batal"}</Button>
        {!hasil && (pratinjau
          ? <Button disabled={sibuk} onClick={() => void simpan()}>Impor</Button>
          : <Button disabled={!berkas || sibuk} onClick={() => void periksa()}>Periksa</Button>)}
      </div>
    </DialogContent>
  </Dialog>;
}
