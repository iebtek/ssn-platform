"use client";

import { useRef, useState } from "react";
import { db } from "@ssn/db";
import { formatNamaOrang, formatRupiah, parseNonNegativeNumber } from "@ssn/domain";
import { biayaAdminTransfer, tabTransfer } from "../../../../../packages/domain/src/hrd/transfer-karyawan";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { Isian, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { PilihBerkas } from "../../central-kitchen/_bersama/pilih-berkas";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { kecilkanFoto } from "../../central-kitchen/stok-terbuang/kompres-foto";
import { hariIni } from "../../central-kitchen/_bersama/tanggal-ck";
import { galatTransfer, GalatTransferTersimpan, rpcTransfer, type BarisTransfer } from "./data";
import { labelBulan } from "../rekap-absen/data";

export const bucketBuktiTransfer = "hrd-bukti-transfer";
export const bucketBuktiKompensasi = "hrd-bukti-pengajuan";
const ekstensi: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

async function siapkanBukti(file: File) {
  if (!ekstensi[file.type]) throw new Error("Pilih bukti dalam format JPG, PNG, WebP, atau PDF.");
  const isi = file.type === "application/pdf" ? file : await kecilkanFoto(file).catch(() => {
    throw new Error("Foto bukti belum bisa diproses. Pilih foto lain.");
  });
  if (isi.size > 4_194_304) throw new Error("Ukuran bukti maksimal 4 MB.");
  return isi;
}

async function unggahBukti(isi: Blob, kompensasi: boolean) {
  const { data } = await db().auth.getUser();
  if (!data.user) throw new Error("Sesi berakhir. Masuk lagi.");
  const jalur = (kompensasi ? "transfer/" : "") + data.user.id + "/" + crypto.randomUUID() + "." + ekstensi[isi.type];
  const hasil = await db().storage.from(kompensasi ? bucketBuktiKompensasi : bucketBuktiTransfer).upload(jalur, isi, { upsert: false });
  if (hasil.error) throw new Error("Bukti belum bisa diunggah.");
  return jalur;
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
  const buktiSiap = useRef<Blob | undefined>(undefined);
  const terkunci = useRef(false);
  const biayaAdmin = parseNonNegativeNumber(biaya || "0");
  const sah = biayaAdmin !== undefined && biayaAdminTransfer(biayaAdmin);
  const judul = ganti ? "Ganti bukti" : "Bayar";
  async function simpan() {
    if (!file || !buktiSiap.current || !tanggal || !sah || tersimpan || terkunci.current) return;
    terkunci.current = true;
    setSibuk(true); setGalat("");
    try {
      idKiriman.current ??= crypto.randomUUID();
      if (buktiKiriman.current?.file !== file) buktiKiriman.current = { file, jalur: await unggahBukti(buktiSiap.current, kompensasi) };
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
    if (terkunci.current) return;
    terkunci.current = true;
    setSibuk(true); setGalat("");
    try { await bukaGanti(); }
    catch (e) { setGalat(e instanceof Error ? e.message : "Transfer tersimpan belum bisa dimuat. Coba lagi."); }
    finally { terkunci.current = false; setSibuk(false); }
  }

  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={!sibuk} className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0" aria-busy={sibuk || undefined}>
      <DialogHeader className="shrink-0 p-4 pb-0">
        <DialogTitle>{judul}</DialogTitle>
        <DialogDescription>{tabTransfer.find(({ id }) => id === baris.jenis)?.label} · {labelBulan(bulan.slice(0, 7))}
          {baris.nomor && " · " + baris.nomor}</DialogDescription>
      </DialogHeader>
      <div className="grid min-h-0 gap-4 overflow-y-auto p-4">
        <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-lg border bg-muted/50 p-3">
          <div><dt className="text-xs text-muted-foreground">Penerima</dt><dd className="font-semibold wrap-anywhere">{formatNamaOrang(baris.nama)}</dd></div>
          <div className="text-right"><dt className="text-xs text-muted-foreground">Nominal</dt><dd className="font-semibold">{formatRupiah(baris.nominal ?? 0)}</dd></div>
        </dl>
        {kompensasi && <p className="text-sm">Wallet · {baris.akun ?? "Belum diatur"}</p>}
        <Isian label="Tanggal TF"><PilihTanggal id="p57-tanggal-tf" nilai={tanggal} ubah={setTanggal} disabled={sibuk || !!tersimpan} /></Isian>
        <Isian label="Biaya admin"><InputAngka aria-label="Biaya admin" value={biaya} ubah={setBiaya}
          uang desimal={0} disabled={sibuk || !!tersimpan} /></Isian>
        <PilihBerkas value={file} ubah={(pilihan) => { setFile(pilihan); setGalat(""); }} label="Berkas bukti"
          petunjuk="JPG, PNG, WebP, atau PDF · Maksimal 4 MB"
          accept={Object.keys(ekstensi).join(",")} validasi={async (pilihan) => { buktiSiap.current = await siapkanBukti(pilihan); }}
          disabled={sibuk || !!tersimpan} />
        {tersimpan && <PesanInduk menunggu>
          {tersimpan.message} Tanggal TF tersimpan {formatTanggal(tersimpan.tersimpan.tanggal)} · Biaya admin {formatRupiah(tersimpan.tersimpan.biaya_admin)}.
        </PesanInduk>}
        {galat && <PesanInduk gagal>{galat}</PesanInduk>}
      </div>
      <DialogFooter className="m-0 shrink-0 flex-row justify-end max-sm:[&>*]:flex-1">
        <TombolAksi aksi="batal" type="button" className="max-sm:min-h-9" disabled={sibuk} onClick={tutup}>Batal</TombolAksi>
        {tersimpan
          ? <TombolAksi aksi="ubah" utama type="button" className="max-sm:min-h-9" disabled={sibuk} onClick={() => void pulihkan()}>Buka Ganti bukti</TombolAksi>
          : <TombolAksi aksi={ganti ? "simpan" : "bayar"} utama type="button" className="max-sm:min-h-9" disabled={sibuk || !file || !sah || !tanggal}
              onClick={() => void simpan()}>{ganti ? "Simpan" : "Bayar"}</TombolAksi>}
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
