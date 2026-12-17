"use client";

import { useRef, useState } from "react";
import { db } from "@ssn/db";
import { formatNamaOrang, formatRupiah, parseNonNegativeNumber } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { biayaAdminTransfer } from "../../../../../packages/domain/src/hrd/transfer-karyawan";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { Isian, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { PilihBerkas } from "../../central-kitchen/_bersama/pilih-berkas";
import { kecilkanFoto } from "../../central-kitchen/stok-terbuang/kompres-foto";
import { hariIni } from "../../central-kitchen/_bersama/tanggal-ck";
import { galatTransfer, GalatTransferTersimpan, rpcTransfer, type BarisTransfer } from "./data";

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

async function validasiBukti(file: File) {
  if (!ekstensi[file.type]) return "Pilih bukti dalam format JPG, PNG, WebP, atau PDF.";
  if (file.type === "application/pdf") return file.size > 4_194_304 ? "Ukuran bukti maksimal 4 MB." : undefined;
  try {
    await kecilkanFoto(file);
  } catch {
    return "Foto bukti belum bisa diproses. Pilih foto lain.";
  }
  return undefined;
}

export function DialogUnggah({ baris, bulan, ganti, tutup, selesai, bukaGanti }: {
  baris: BarisTransfer; bulan: string; ganti: boolean; tutup: () => void; selesai: () => void; bukaGanti: () => Promise<void>;
}) {
  const kompensasi = baris.jenis === "kompensasi";
  const sebelum = ganti ? baris.pembayaran : undefined;
  const [file, setFile] = useState<File>();
  const [tanggal, setTanggal] = useState(sebelum?.tanggal ?? hariIni());
  const [biaya, setBiaya] = useState(String(sebelum?.biaya_admin ?? 0));
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const [tersimpan, setTersimpan] = useState<GalatTransferTersimpan>();
  const idKiriman = useRef<string | undefined>(undefined);
  const buktiKiriman = useRef<{ file: File; jalur: string } | undefined>(undefined);
  const terkunci = useRef(false);
  const biayaAdmin = parseNonNegativeNumber(biaya || "0");
  const sah = biayaAdmin !== undefined && biayaAdminTransfer(biayaAdmin);
  const judul = ganti ? "Ganti bukti" : "Bayar";
  async function simpan() {
    if (!file || !tanggal || !sah || tersimpan || terkunci.current) return;
    terkunci.current = true;
    setSibuk(true); setGalat("");
    try {
      idKiriman.current ??= crypto.randomUUID();
      if (buktiKiriman.current?.file !== file) buktiKiriman.current = { file, jalur: await unggahBukti(file, kompensasi) };
      const id = idKiriman.current;
      const isian = { bukti: buktiKiriman.current.jalur, tanggal, biaya_admin: biayaAdmin, nominal_tampil: baris.nominal };
      if (sebelum) {
        await rpcTransfer(kompensasi ? "hrd_p57_ganti_bukti_kompensasi" : "hrd_p57_ganti_bukti", { id: sebelum.id, versi_bukti: sebelum.bukti, ...isian });
      } else if (kompensasi) {
        await rpcTransfer("hrd_m2_transfer", { id: baris.kompensasi_id, ...isian });
      } else {
        const data = { id, bulan, jenis: baris.jenis, karyawan_id: baris.karyawan_id,
          voucher_id: baris.voucher_id, shift_id: baris.shift_id, ...isian };
        if (baris.jenis === "seblak_berkah") await rpcTransfer("hrd_p57_bayar_voucher", data);
        else if (baris.jenis === "freelance") await rpcTransfer("hrd_p57_bayar_freelance", data);
        else {
          const hasil = await db().functions.invoke("wallet-kirim", { body: { aksi: "bayar_gaji", ...data } });
          if (hasil.error) {
            const respons = "context" in hasil.error && hasil.error.context instanceof Response ? hasil.error.context : null;
            const galatServer = await respons?.json().catch(() => null);
            throw galatTransfer(typeof galatServer?.pesan === "string" ? galatServer.pesan : "Pembayaran belum bisa diproses.",
              galatServer?.tersimpan);
          }
        }
      }
      selesai();
    } catch (error) {
      if (error instanceof GalatTransferTersimpan) setTersimpan(error);
      else setGalat(error instanceof Error ? error.message : "Bukti belum bisa disimpan.");
    } finally {
      terkunci.current = false;
      setSibuk(false);
    }
  }

  async function pulihkan() {
    setSibuk(true); setGalat("");
    try { await bukaGanti(); }
    catch (e) { setGalat(e instanceof Error ? e.message : "Transfer tersimpan belum bisa dimuat. Coba lagi."); }
    finally { setSibuk(false); }
  }

  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={false}>
      <DialogHeader>
        <DialogTitle>{judul}</DialogTitle>
        <DialogDescription>{baris.nomor && baris.nomor + " · "}{formatNamaOrang(baris.nama)} · {formatRupiah(baris.nominal ?? 0)}</DialogDescription>
      </DialogHeader>
      {kompensasi && <p className="text-sm">Wallet · {baris.akun ?? "Belum diatur"}</p>}
      <PilihBerkas value={file} ubah={setFile} label="Berkas bukti"
        accept="application/pdf,image/jpeg,image/png,image/webp" validasi={validasiBukti} disabled={sibuk || !!tersimpan} />
      <Isian label="Tanggal TF"><PilihTanggal id="p57-tanggal-tf" nilai={tanggal} ubah={setTanggal} disabled={sibuk || !!tersimpan} /></Isian>
      <Isian label="Biaya admin"><InputAngka aria-label="Biaya admin" value={biaya} ubah={setBiaya}
        uang desimal={0} disabled={sibuk || !!tersimpan} /></Isian>
      {tersimpan && <PesanInduk menunggu>
        {tersimpan.message} Tanggal TF tersimpan {formatTanggal(tersimpan.tersimpan.tanggal)} · Biaya admin {formatRupiah(tersimpan.tersimpan.biaya_admin)}.
      </PesanInduk>}
      {galat && <PesanInduk gagal>{galat}</PesanInduk>}
      <DialogFooter>
        <Button type="button" variant="outline" disabled={sibuk} onClick={tutup}>Batal</Button>
        {tersimpan
          ? <Button type="button" disabled={sibuk} onClick={() => void pulihkan()}>Buka Ganti bukti</Button>
          : <Button type="button" disabled={sibuk || !file || !sah || !tanggal} onClick={() => void simpan()}>{ganti ? "Simpan" : "Bayar"}</Button>}
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
