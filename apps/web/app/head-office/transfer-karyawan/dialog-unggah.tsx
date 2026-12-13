"use client";

import { useRef, useState } from "react";
import { db } from "@ssn/db";
import { formatRupiah, parseNonNegativeNumber } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { biayaAdminTransfer } from "../../../../../packages/domain/src/hrd/transfer-karyawan";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { Input } from "../../gaya/b/_ui/input";
import { Isian, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { kecilkanFoto } from "../../central-kitchen/stok-terbuang/kompres-foto";
import { hariIni } from "../../central-kitchen/_bersama/tanggal-ck";
import { rpcTransfer, type BarisTransfer } from "./data";

export const bucketBuktiTransfer = "hrd-bukti-transfer";
export const bucketBuktiKompensasi = "hrd-bukti-pengajuan";
const ekstensi: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

async function unggahBukti(file: File, kompensasi: boolean) {
  if (!ekstensi[file.type]) throw new Error("Pilih bukti dalam format JPG, PNG, WebP, atau PDF.");
  const isi = file.type === "application/pdf" ? file : await kecilkanFoto(file);
  if (isi.size > 4_194_304) throw new Error("Ukuran bukti maksimal 4 MB.");
  const { data } = await db().auth.getUser();
  if (!data.user) throw new Error("Sesi berakhir. Masuk lagi.");
  const jalur = (kompensasi ? "transfer/" : "") + data.user.id + "/" + crypto.randomUUID() + "." + ekstensi[isi.type];
  const hasil = await db().storage.from(kompensasi ? bucketBuktiKompensasi : bucketBuktiTransfer).upload(jalur, isi, { upsert: false });
  if (hasil.error) throw new Error("Bukti belum bisa diunggah.");
  return jalur;
}

export function DialogUnggah({ baris, bulan, ganti, tutup, selesai }: {
  baris: BarisTransfer; bulan: string; ganti: boolean; tutup: () => void; selesai: () => void;
}) {
  const kompensasi = baris.jenis === "kompensasi";
  const sebelum = ganti ? baris.pembayaran : undefined;
  const [file, setFile] = useState<File>();
  const [tanggal, setTanggal] = useState(sebelum?.tanggal ?? hariIni());
  const [biaya, setBiaya] = useState(String(sebelum?.biaya_admin ?? 0));
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const kiriman = useRef<{ id: string; bukti: string } | undefined>(undefined);
  const terkunci = useRef(false);
  const biayaAdmin = parseNonNegativeNumber(biaya || "0");
  const sah = biayaAdmin !== undefined && biayaAdminTransfer(biayaAdmin);
  const judul = ganti ? "Ganti bukti" : "Unggah bukti";
  async function simpan() {
    if (!file || !tanggal || !sah || terkunci.current) return;
    terkunci.current = true;
    setSibuk(true); setGalat("");
    try {
      kiriman.current ??= { id: crypto.randomUUID(), bukti: await unggahBukti(file, kompensasi) };
      const { id, bukti } = kiriman.current;
      const isian = { bukti, tanggal, biaya_admin: biayaAdmin };
      if (sebelum) {
        await rpcTransfer(kompensasi ? "hrd_p57_ganti_bukti_kompensasi" : "hrd_p57_ganti_bukti", { id: sebelum.id, versi_bukti: sebelum.bukti, ...isian });
      } else if (kompensasi) {
        await rpcTransfer("hrd_m2_transfer", { id: baris.kompensasi_id, nominal_tampil: baris.nominal, ...isian });
      } else {
        const data = { id, bulan, jenis: baris.jenis, karyawan_id: baris.karyawan_id,
          voucher_id: baris.voucher_id, shift_id: baris.shift_id, nominal_tampil: baris.nominal, ...isian };
        if (baris.jenis === "seblak_berkah") await rpcTransfer("hrd_p57_bayar_voucher", data);
        else if (baris.jenis === "freelance") await rpcTransfer("hrd_p57_bayar_freelance", data);
        else {
          const hasil = await db().functions.invoke("wallet-kirim", { body: { aksi: "bayar_gaji", ...data } });
          if (hasil.error) {
            const respons = "context" in hasil.error && hasil.error.context instanceof Response ? hasil.error.context : null;
            const galatServer = await respons?.json().catch(() => null);
            throw new Error(typeof galatServer?.pesan === "string" ? galatServer.pesan : "Pembayaran belum bisa diproses.");
          }
        }
      }
      selesai();
    } catch (error) {
      setGalat(error instanceof Error ? error.message : "Bukti belum bisa disimpan.");
    } finally {
      terkunci.current = false;
      setSibuk(false);
    }
  }

  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={false}>
      <DialogHeader>
        <DialogTitle>{judul}</DialogTitle>
        <DialogDescription>{baris.nomor && baris.nomor + " · "}{baris.nama} · {formatRupiah(baris.nominal ?? 0)}</DialogDescription>
      </DialogHeader>
      {kompensasi && <p className="text-sm">Wallet · {baris.akun ?? "Belum diatur"}</p>}
      <Isian label="Berkas bukti"><Input type="file" aria-label="Berkas bukti"
        accept="application/pdf,image/jpeg,image/png,image/webp" disabled={sibuk}
        onChange={(e) => { kiriman.current = undefined; setFile(e.target.files?.[0]); }} /></Isian>
      <Isian label="Tanggal TF"><PilihTanggal id="p57-tanggal-tf" nilai={tanggal} ubah={setTanggal} disabled={sibuk} /></Isian>
      <Isian label="Biaya admin"><InputAngka aria-label="Biaya admin" value={biaya} ubah={setBiaya}
        uang desimal={0} disabled={sibuk} /></Isian>
      {galat && <PesanInduk gagal>{galat}</PesanInduk>}
      <DialogFooter>
        <Button type="button" variant="outline" disabled={sibuk} onClick={tutup}>Batal</Button>
        <Button type="button" disabled={sibuk || !file || !sah || !tanggal} onClick={() => void simpan()}>Simpan</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
