"use client";

import { useId, useRef, useState } from "react";
import { db } from "@ssn/db";
import { labelPeran, type Peran } from "@ssn/domain/peran";
import { Button } from "@ssn/ui/components/button";
import { Upload } from "lucide-react";
import { Card } from "../../gaya/b/_ui/card";
import { Dialog, DialogContent, DialogTitle } from "../../gaya/b/_ui/dialog";
import { Input } from "../../gaya/b/_ui/input";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { GalatMuat } from "../_bersama/muat";
import { Isian } from "../_bersama/induk";
import { Pilihan } from "../_bersama/pilihan";
import { kartuIsian } from "../_bersama/kartu-catatan";
import { kecilkanFoto } from "../stok-terbuang/kompres-foto";

export const labelMetode = { qris: "QRIS", transfer: "Transfer", tunai: "Tunai" };
type Jenis = keyof typeof labelMetode;
export type Metode = {
  id?: string; jenis: Jenis; penyedia?: string; nomor?: string; atas_nama?: string;
  nama_merchant?: string; foto_qris?: string; diubah_pada?: string;
};
export type RincianMetode = { revisi: number; metode: Metode[]; riwayat: {
  id: number; pelaku: string; peran: Peran; waktu: string; sebelum: Metode[]; sesudah: Metode[];
}[] };
const urutan = Object.keys(labelMetode) as Jenis[];
export const pesanMetodeGanda = "Pilih jenis metode pembayaran yang belum ada.";
export const pesanMetodeUsang = "Metode pembayaran sudah berubah. Muat ulang sebelum menyimpan.";
export function metodeGandaBaru(data: Metode[], awal: Metode[]) {
  return urutan.some((jenis) => {
    const kelompok = data.filter((m) => m.jenis === jenis);
    return kelompok.length > 1 && kelompok.some((m) => !m.id || !awal.some((lama) => lama.id === m.id && lama.jenis === jenis));
  });
}
const storage = () => db().storage.from("ck-supplier-qris");
const label = (m: Metode) => labelMetode[m.jenis] + (m.penyedia || m.nama_merchant ? " · " + (m.penyedia || m.nama_merchant) : "");
const tujuan = (m: Metode) => m.jenis === "transfer" ? [m.nomor, m.atas_nama].filter(Boolean).join(" · ")
  : m.jenis === "qris" ? "Foto QRIS terlampir" : "Tanpa isian";
const tanggal = (teks: string) => new Intl.DateTimeFormat("id-ID", { dateStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(teks));

export function MetodeSupplier({ data, ubah, siap, riwayat, boleh, sibuk }: {
  data: Metode[]; ubah: (data: Metode[]) => void; siap: boolean; riwayat: RincianMetode["riwayat"];
  boleh: boolean; sibuk: boolean;
}) {
  const [sekarang] = useState(Date.now);
  const [edit, aturEdit] = useState<number>();
  const [draf, aturDraf] = useState<Metode>({ jenis: "qris" });
  const [galat, aturGalat] = useState("");
  const [unggah, aturUnggah] = useState(false);
  const [pratinjau, aturPratinjau] = useState("");
  const inputFoto = useRef<HTMLInputElement>(null);
  const labelFoto = useId();
  function buka(i: number) {
    const kosong = urutan.find((jenis) => !data.some((m) => m.jenis === jenis));
    aturDraf(data[i] ?? { jenis: kosong ?? "qris" });
    aturEdit(i);
    aturGalat("");
  }
  const sudahAda = (jenis: Jenis) => data[edit ?? -1]?.jenis !== jenis && data.some((m) => m.jenis === jenis);
  function terap() {
    if (edit === undefined) return;
    if (sudahAda(draf.jenis)) {
      aturGalat(pesanMetodeGanda);
      return;
    }
    if (draf.jenis === "transfer" && ![draf.penyedia, draf.nomor, draf.atas_nama].every((x) => x?.trim())) {
      aturGalat("Isi penyedia, nomor, dan atas nama untuk Transfer.");
      return;
    }
    if (draf.jenis === "qris" && !draf.foto_qris) { aturGalat("Unggah foto QRIS terlebih dahulu."); return; }
    const hasil = [...data];
    hasil[edit] = draf;
    ubah(hasil.sort((a, b) => urutan.indexOf(a.jenis) - urutan.indexOf(b.jenis)));
    aturEdit(undefined);
  }
  async function pilihFoto(file: File) {
    aturUnggah(true);
    aturGalat("");
    try {
      const { data: sesi } = await db().auth.getSession();
      if (!sesi.session) throw Error();
      const jalur = sesi.session.user.id + "/" + crypto.randomUUID() + ".jpg";
      const foto = await kecilkanFoto(file);
      const { error } = await storage().upload(jalur, foto, { contentType: "image/jpeg" });
      if (error) throw error;
      aturDraf((m) => ({ ...m, foto_qris: jalur }));
    } catch { aturGalat("Foto QRIS belum berhasil diunggah. Coba lagi."); }
    finally { aturUnggah(false); }
  }
  async function lihat(jalur: string) {
    try {
      const { data, error } = await storage().createSignedUrl(jalur, 120);
      if (error || !data) throw Error();
      aturPratinjau(data.signedUrl);
    } catch { aturGalat("Foto QRIS belum bisa dibuka. Coba lagi."); }
  }
  return <>
    <Card className={kartuIsian}>
      <h2 className="font-semibold">Metode pembayaran supplier</h2>
      {siap && !data.length && <p className="text-sm text-muted-foreground">Belum diisi</p>}
      {data.map((m, i) => <div key={m.id ?? i} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3">
        <div className="min-w-0"><p className="font-semibold">{label(m)}</p>
          {m.foto_qris ? <button type="button" className="text-sm underline" onClick={() => void lihat(m.foto_qris!)}>Foto QRIS terlampir</button>
            : <p className="text-sm text-muted-foreground">{tujuan(m)}</p>}
        </div>
        {data.filter((baris) => baris.jenis === m.jenis).length > 1 &&
          <span className="rounded-full bg-warning px-2 py-0.5 text-xs font-medium text-warning-foreground">Ganda, hapus salah satu</span>}
        {boleh && <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={sibuk} onClick={() => buka(i)}>{m.jenis === "qris" ? "Ganti gambar" : "Ubah"}</Button>
          <Button type="button" variant="outline" aria-label={"Hapus " + label(m)} disabled={sibuk}
            onClick={() => ubah(data.filter((_, n) => n !== i))}>Hapus</Button>
        </div>}
      </div>)}
      {boleh && <Button type="button" variant="outline" className="w-fit" disabled={!siap || sibuk} onClick={() => buka(data.length)}>Tambah metode</Button>}
      <p className="text-sm text-muted-foreground">Transfer wajib penyedia, nomor, dan atas nama. QRIS wajib foto. Urutan otomatis saat bayar adalah QRIS, Transfer, lalu Tunai.</p>
      {galat && edit === undefined && <GalatMuat galat={galat} coba={() => aturGalat("")} />}
      {data.some((m) => m.jenis !== "tunai" && m.diubah_pada && sekarang - Date.parse(m.diubah_pada) < 604_800_000) &&
        <p role="status" className="rounded-lg bg-warning p-3 text-sm text-warning-foreground">Tujuan pembayaran diubah dalam 7 hari terakhir.</p>}
      {!!riwayat.length && <div className="grid gap-2">
        <h3 className="font-semibold">Riwayat perubahan metode</h3>
        {riwayat.map((r) => <div key={r.id} className="grid gap-1 rounded-lg border bg-card p-3 text-sm">
          <p className="font-medium">{tanggal(r.waktu)} · {labelPeran[r.peran]}</p>
          <p>Sebelum · {r.sebelum.map((m) => label(m) + " " + tujuan(m)).join("; ") || "—"}</p>
          <p>Sesudah · {r.sesudah.map((m) => label(m) + " " + tujuan(m)).join("; ") || "—"}</p>
        </div>)}
      </div>}
    </Card>
    <Dialog open={edit !== undefined} onOpenChange={(buka) => { if (!buka && !unggah) aturEdit(undefined); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogTitle>{edit === data.length ? "Tambah metode" : "Ubah metode"}</DialogTitle>
        <Isian label="Metode bayar"><Pilihan label="Metode bayar" value={sudahAda(draf.jenis) ? "" : draf.jenis}
          placeholder="Pilih jenis metode"
          opsi={urutan.map((value) => ({ value, disabled: sudahAda(value),
            label: labelMetode[value] + (sudahAda(value) ? " · Sudah ada" : "") }))}
          ubah={(jenis) => aturDraf({ id: draf.id, jenis: jenis as Jenis })} disabled={unggah} /></Isian>
        {draf.jenis === "transfer" && ([["penyedia","Penyedia"],["nomor","Nomor"],["atas_nama","Atas nama"]] as const).map(([k, nama]) =>
          <Isian key={k} label={nama}><Input value={draf[k] ?? ""} onChange={(e) => aturDraf({ ...draf, [k]: e.target.value })} /></Isian>)}
        {draf.jenis === "qris" && <>
          <Isian label="Nama merchant"><Input value={draf.nama_merchant ?? ""} onChange={(e) => aturDraf({ ...draf, nama_merchant: e.target.value })} /></Isian>
          <Field className="min-w-0">
            <FieldLabel id={labelFoto} htmlFor={labelFoto + "-pemicu"}>Foto QRIS</FieldLabel>
            <input ref={inputFoto} aria-labelledby={labelFoto} hidden type="file" accept="image/jpeg,image/png" disabled={unggah}
              onChange={(e) => { const file = e.target.files?.[0]; e.currentTarget.value = ""; if (file) void pilihFoto(file); }} />
            <div className="flex min-w-0 items-center gap-2">
              <Button id={labelFoto + "-pemicu"} type="button" variant="outline" className="rupa-isian" aria-label="Pilih foto QRIS"
                disabled={unggah} onClick={() => inputFoto.current?.click()}><Upload aria-hidden className="size-3.5" />Pilih foto</Button>
              <span className="min-w-0 truncate text-sm text-muted-foreground">{draf.foto_qris ? "Foto QRIS terlampir" : "Belum ada foto"}</span>
            </div>
          </Field>
        </>}
        {galat && <p role="alert">{galat}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={unggah} onClick={() => aturEdit(undefined)}>Batal</Button>
          <Button type="button" disabled={unggah || sudahAda(draf.jenis)} onClick={terap}>Terapkan</Button>
        </div>
      </DialogContent>
    </Dialog>
    <Dialog open={!!pratinjau} onOpenChange={(buka) => { if (!buka) aturPratinjau(""); }}>
      <DialogContent><DialogTitle>Foto QRIS</DialogTitle>
        {/* Storage sementara memakai URL bertanda tangan. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {pratinjau && <img src={pratinjau} alt="Foto QRIS supplier" className="mx-auto max-h-[65dvh] w-auto max-w-full" />}
      </DialogContent>
    </Dialog>
  </>;
}
