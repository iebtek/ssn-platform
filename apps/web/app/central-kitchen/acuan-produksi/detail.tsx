"use client";

import { useState } from "react";
import { ArrowLeft, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { Button } from "@ssn/ui/components/button";
import { formatNumber, formatRupiah, parseNonNegativeNumber } from "@ssn/domain";
import { Card } from "../../gaya/b/_ui/card";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { Input } from "../../gaya/b/_ui/input";
import { KepalaDetail } from "../_bersama/kepala-detail";
import { TeksSel, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../_bersama/tabel-dasar";
import { formHalaman, tombolUtamaHP } from "../_bersama/tabel";
import { Status } from "../_bersama/status";
import { formatTanggal } from "../_bersama/isian";
import { PilihTanggal } from "../_bersama/pilih-tanggal";
import type { BarisResep, Biaya, Produk, Versi } from "./resep";

export type BarangResep = { id: string; nama: string; satuan?: string; kemasan?: boolean; harga?: number; jenis?: Produk["jenis"] };
export const kotak = "min-w-0 gap-4 rounded-lg border bg-card p-4 md:p-6";
export const tandaPrototipe = (
  <p className="w-fit rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
    Prototipe · data contoh, belum tersimpan
  </p>
);

export function Angka({ label, nilai, ubah }: { label: string; nilai: number; ubah: (n: number) => void }) {
  const [teks, setTeks] = useState(() => Number.isFinite(nilai) ? formatNumber(nilai) : "");
  return (
    <Input className="bg-background" aria-label={label} inputMode="decimal" value={teks}
      onBlur={() => {
        const angka = parseNonNegativeNumber(teks);
        if (angka !== undefined) setTeks(formatNumber(angka));
      }}
      onChange={(e) => {
        setTeks(e.target.value);
        ubah(parseNonNegativeNumber(e.target.value) ?? Number.NaN);
      }} />
  );
}

function uang(n?: number) {
  return n == null ? "—" : formatRupiah(n);
}

const awalBaris = "sticky left-0 z-[1] min-w-36 max-w-36 bg-card md:min-w-52";
export function DetailResep({
  produk, versi, barang, edit, biaya, bolehUkur, hppLama, versiLain, kembali, bukaVersi, ubahResep,
  ubahBaris, atur, masukEdit, simpan, aktifkan,
}: {
  produk: Produk;
  versi: Versi;
  barang: Map<string, BarangResep>;
  edit: boolean;
  biaya: boolean;
  bolehUkur: boolean;
  hppLama?: Biaya;
  versiLain: Versi[];
  kembali: () => void;
  bukaVersi: (v: Versi) => void;
  ubahResep: (patch: Partial<Versi>) => void;
  ubahBaris: (id: string, patch: Partial<BarisResep>) => void;
  atur: () => void;
  masukEdit: () => void;
  simpan: () => void;
  aktifkan: () => void;
}) {
  const satuan = produk.satuan ?? "";
  const selisih = versi.hpp && hppLama?.batch
    ? (versi.hpp.batch / hppLama.batch - 1) * 100 : undefined;
  const kolom = ["Barang", "Jenis", "Takaran", "Satuan", ...(biaya ? ["Harga dasar (Rp)"] : []), "Susut proses"];
  return (
    <section className={formHalaman + " min-w-0"}>
      {tandaPrototipe}
      <KepalaDetail judul="Acuan Produksi" status={versi.status}
        identitas={produk.nama + " · Versi " + versi.nomor}
        kembali={<Link href="/central-kitchen/acuan-produksi/" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          onClick={(e) => { e.preventDefault(); kembali(); }}>
          <ArrowLeft className="size-4" /> Kembali ke Acuan Produksi
        </Link>} />
      <Card className={kotak}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Informasi resep</h2>
          {!edit && versi.status !== "Diganti" && (
            <Button variant="outline" className={tombolUtamaHP} onClick={masukEdit}>
              <Pencil /> Ubah resep
            </Button>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field>
            <span className="font-medium">Hasil standar per batch</span>
            {edit ? <Angka label="Hasil standar per batch" nilai={versi.hasil} ubah={(hasil) => ubahResep({ hasil })} />
              : <p>{formatNumber(versi.hasil)} {satuan}</p>}
          </Field>
          {edit && <div><p className="font-medium">Satuan hasil</p><p>{satuan}</p></div>}
          <div><p className="font-medium">Takaran per porsi</p><p>{produk.ukuranPorsi ? formatNumber(produk.ukuranPorsi) + " " + satuan : "—"}</p></div>
          <div><p className="font-medium">Isi per kemasan</p><p>{produk.isiKemasan ? formatNumber(produk.isiKemasan) + " porsi" : "—"}</p></div>
          {produk.simpanStok && <div><p className="font-medium">Disimpan sebagai stok</p><p>Ya</p></div>}
          {biaya && <Field>
            <span className="font-medium">Add cost (%)</span>
            {edit ? <Angka label="Add cost (%)" nilai={versi.addCost} ubah={(addCost) => ubahResep({ addCost })} />
              : <p>{formatNumber(versi.addCost)}%</p>}
          </Field>}
        </div>
        {produk.realAwal != null && versi.hasil > produk.realAwal &&
          <p role="status" className="rounded-md bg-warning p-3 text-sm text-warning-foreground">
            Hasil standar melebihi hasil real awal ({formatNumber(produk.realAwal)} {satuan}).
          </p>}
      </Card>
      <Card className={kotak}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Bahan dan sub-resep</h2>
          {edit && <Button variant="outline" className={tombolUtamaHP} onClick={atur}><Plus /> Atur bahan dan sub-resep</Button>}
        </div>
        <div className="min-w-0 overflow-hidden rounded-lg border">
          <Table aria-label="Bahan dan sub-resep" tabIndex={0}>
            <TableHeader><TableRow>{kolom.map((k, i) =>
              <TableHead key={k} scope="col" angka={k === "Takaran" || k === "Harga dasar (Rp)"} className={i === 0 ? awalBaris + " bg-muted" : undefined}>{k}</TableHead>
            )}</TableRow></TableHeader>
            <TableBody>
              {!versi.baris.length && <TableRow><TableCell colSpan={kolom.length}>Belum ada bahan atau sub-resep.</TableCell></TableRow>}
              {versi.baris.map((r) => {
                const item = barang.get(r.id);
                if (!item) return null;
                const sub = item.jenis === "Produksi";
                const ukur = edit && bolehUkur && !sub;
                return (
                  <TableRow key={r.id}>
                    <TableCell className={awalBaris}><TeksSel className="block max-w-full font-medium">{item.nama}</TeksSel></TableCell>
                    <TableCell>{sub ? "Sub-resep" : item.kemasan ? "Kemasan" : "Bahan baku"}</TableCell>
                    <TableCell angka className="min-w-24">{edit
                      ? <Angka label={"Takaran " + item.nama} nilai={r.takaran} ubah={(takaran) => ubahBaris(r.id, { takaran })} />
                      : formatNumber(r.takaran)}</TableCell>
                    <TableCell>{item.satuan ?? "—"}</TableCell>
                    {biaya && <TableCell angka>{uang(item.harga)}</TableCell>}
                    <TableCell>
                      {ukur && <label className="inline-flex items-center gap-2">
                        <input type="checkbox" className="size-4 accent-primary" checked={!!r.ditimbang} onChange={(e) => ubahBaris(r.id, { ditimbang: e.target.checked })} />
                        Ditimbang proses<span className="sr-only"> {item.nama}</span>
                      </label>}
                      {r.ditimbang ? (
                        <div className="grid min-w-52 gap-1">
                          {ukur ? <>
                            <div className="grid grid-cols-2 gap-2">
                              <div><span className="text-xs">Sebelum</span><Angka label={"Berat sebelum " + item.nama} nilai={r.sebelum ?? NaN} ubah={(sebelum) => ubahBaris(r.id, { sebelum })} /></div>
                              <div><span className="text-xs">Sesudah</span><Angka label={"Berat sesudah " + item.nama} nilai={r.sesudah ?? NaN} ubah={(sesudah) => ubahBaris(r.id, { sesudah })} /></div>
                            </div>
                            <div className="grid gap-1">
                              <label className="text-xs" htmlFor={"ukur-" + r.id}>Tanggal pengukuran<span className="sr-only"> {item.nama}</span></label>
                              <PilihTanggal id={"ukur-" + r.id} nilai={r.tanggalUkur ?? ""} ubah={(tanggalUkur) => ubahBaris(r.id, { tanggalUkur })} />
                            </div>
                          </> : <>
                            <span>{Number.isFinite(r.sebelum) ? formatNumber(r.sebelum!) : "—"} → {Number.isFinite(r.sesudah) ? formatNumber(r.sesudah!) : "—"} {item.satuan}</span>
                            {r.tanggalUkur && <span className="text-xs text-muted-foreground">Diukur {formatTanggal(r.tanggalUkur)}</span>}
                          </>}
                          <span className="text-xs text-muted-foreground">Faktor hasil bersih {r.sebelum && r.sesudah != null && Number.isFinite(r.sesudah)
                            ? formatNumber(r.sesudah / r.sebelum * 100) + "%" : "—"}</span>
                        </div>
                      ) : !ukur && "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </Card>
      {biaya && <Card className={kotak}>
        <h2 className="font-semibold">HPP standar</h2>
        <dl className="grid gap-3 sm:grid-cols-3">
          {([["Per batch", versi.hpp?.batch], ["Per porsi", versi.hpp?.porsi], ["Per kemasan", versi.hpp?.kemasan]] as const).map(([label, nilai]) =>
            <div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="font-semibold tabular-nums">{uang(nilai)}</dd></div>
          )}
        </dl>
        {edit && selisih !== undefined && <p className="text-sm text-muted-foreground">Selisih dari versi aktif {formatNumber(selisih)}%</p>}
      </Card>}
      {!edit && <Card className={kotak}>
        <h2 className="font-semibold">Riwayat versi</h2>
        <div className="min-w-0 overflow-hidden rounded-lg border">
          <Table aria-label="Riwayat versi" tabIndex={0}>
            <TableHeader><TableRow>{["Versi", "Status", "Berlaku sejak", "Berlaku sampai", "Alasan"].map((k, i) =>
              <TableHead key={k} scope="col" className={i === 0 ? "sticky left-0 z-[1] bg-muted" : undefined}>{k}</TableHead>
            )}</TableRow></TableHeader>
            <TableBody>{versiLain.filter((v) => v.status !== "Draf").map((v) =>
              <TableRow key={v.nomor}>
                <TableCell className="sticky left-0 z-[1] bg-card">
                  <Button variant="link" className="h-auto p-0 text-foreground underline" onClick={() => bukaVersi(v)}>Versi {v.nomor}</Button>
                </TableCell>
                <TableCell><Status nilai={v.status} /></TableCell>
                <TableCell>{v.dari ? formatTanggal(v.dari) : "—"}</TableCell>
                <TableCell>{v.sampai ? formatTanggal(v.sampai) : "—"}</TableCell>
                <TableCell>{v.alasan ?? "—"}</TableCell>
              </TableRow>
            )}</TableBody>
          </Table>
        </div>
      </Card>}
      {edit && <div className="sticky bottom-0 z-10 flex flex-wrap justify-end gap-2 border-t bg-card p-3">
        <Button variant={biaya ? "outline" : "default"} className={tombolUtamaHP} onClick={simpan}>Simpan Draf</Button>
        {biaya && <Button className={tombolUtamaHP} onClick={aktifkan}>Aktifkan</Button>}
      </div>}
    </section>
  );
}

export function LabelIsian({ id, children }: { id: string; children: string }) {
  return <FieldLabel htmlFor={id} className="font-medium">{children}</FieldLabel>;
}
