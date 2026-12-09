"use client";

import { useId, useState } from "react";
import { db } from "@ssn/db";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@ssn/ui/components/dialog";
import { Switch } from "@ssn/ui/components/switch";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { bucketFotoLogistik } from "../../head-office/checkpoint/bukti";
import { pesanLogistik, rpcLogistik } from "../../head-office/checkpoint/rpc";
import { kartuIsian } from "../_bersama/kartu-catatan";
import { formatTanggal } from "../_bersama/isian";
import { PilihTanggal } from "../_bersama/pilih-tanggal";
import { Pilihan } from "../_bersama/pilihan";
import { TombolAksi } from "../_bersama/tombol-aksi";

export type IsianAmbil = { tanggal: string; tujuan: string; alamat: string | null; catatan: string };
export type BarangAmbil = { nama: string; jumlah: number; satuan: string };
type AmbilFaktur = IsianAmbil & {
  faktur_id: string; nomor: string; supplier: string | null; barang: BarangAmbil[];
  status: string; alasan: string | null; keterangan: string | null; dilaporkan_pada: string;
  foto: string | null; lintang: number | null; bujur: number | null;
};
export type OpsiAmbil = {
  boleh_atur: boolean;
  hari: number[];
  tujuan: { id: string; nama: string }[];
  pengecualian: Record<string,string>;
  pengambilan: AmbilFaktur | null;
};

const waktuWib = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" });
export const muatPengambilan = (id?: string) => rpcLogistik<OpsiAmbil>("hrd_pengambilan_faktur",{ id });

export function galatPengambilan(nilai: IsianAmbil, opsi: OpsiAmbil) {
  const pengecualian = opsi.pengecualian[nilai.tanggal];
  const hari = new Date(nilai.tanggal + "T00:00:00Z").getUTCDay() || 7;
  if (!nilai.tanggal || pengecualian === "Tidak jalan" || pengecualian === "Diganti" ||
    (pengecualian !== "Tambah rute" && !opsi.hari.includes(hari))) return "Pilih tanggal hari rute Logistik.";
  if (nilai.tujuan === "lain") return nilai.alamat?.trim() ? "" : "Isi alamat tujuan pengambilan.";
  return opsi.tujuan.some((t) => t.id === nilai.tujuan) ? "" : "Pilih tujuan pengantaran.";
}

export function PengambilanFaktur({ opsi, nilai, ubah, bacaSaja, disabled, konfirmasi }: {
  opsi: OpsiAmbil;
  nilai: IsianAmbil | null;
  ubah: (v: IsianAmbil | null) => void;
  bacaSaja?: boolean;
  disabled?: boolean;
  konfirmasi?: () => void;
}) {
  const id = useId();
  if (bacaSaja && !nilai) return null;
  const galat = nilai?.tanggal && !bacaSaja ? galatPengambilan(nilai,opsi) : "";
  const tujuan = opsi.tujuan.map((v) => ({ value:v.id,label:v.id === "00" ? v.nama : v.id + "-" + v.nama }));
  return <section className={kartuIsian} aria-label="Pengambilan barang">
    <h2 className="font-semibold">Pengambilan barang</h2>
    {!bacaSaja && <div className="grid gap-1">
      <label className="flex items-center gap-2 text-sm font-medium">
        <Switch checked={nilai !== null} disabled={disabled || !opsi.boleh_atur} onCheckedChange={(aktif) => {
          ubah(aktif ? { tanggal:"", tujuan:"00", alamat:null, catatan:"" } : null);
        }} />Diambil tim Logistik
      </label>
      <p className="text-sm text-muted-foreground">Aktif bila Logistik yang menjemput dari supplier.</p>
    </div>}
    {nilai && (bacaSaja ? <dl className="grid gap-3 sm:grid-cols-2">
      <div><dt className="text-sm text-muted-foreground">Ambil kapan</dt><dd>{formatTanggal(nilai.tanggal)}</dd></div>
      <div><dt className="text-sm text-muted-foreground">Diantar ke</dt><dd className="break-words">
        {nilai.tujuan === "lain" ? nilai.alamat : tujuan.find((t) => t.value === nilai.tujuan)?.label}
      </dd></div>
      {nilai.catatan && <div><dt className="text-sm text-muted-foreground">Catatan untuk Logistik</dt><dd className="break-words">{nilai.catatan}</dd></div>}
    </dl> : <>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1">
          <label htmlFor={id} className="text-sm font-medium">Ambil kapan</label>
          <PilihTanggal id={id} nilai={nilai.tanggal} disabled={disabled} ubah={(tanggal) => ubah({...nilai,tanggal})} />
          <p className="text-sm text-muted-foreground">Hari rute Logistik atau hari tambahan dari Atur rute.</p>
        </div>
        <div className="grid gap-3">
          <Pilihan label="Diantar ke" value={nilai.tujuan} disabled={disabled} opsi={[...tujuan,{value:"lain",label:"Alamat lain…"}]}
            ubah={(v) => ubah({...nilai,tujuan:v})} />
          {nilai.tujuan === "lain" && <label className="grid gap-1 text-sm">Alamat tujuan (wajib)
            <Textarea maxLength={500} disabled={disabled} value={nilai.alamat ?? ""}
              onChange={(e) => ubah({...nilai,alamat:e.target.value})} />
          </label>}
        </div>
      </div>
      {galat && <p className="text-sm text-warning-foreground">{galat}</p>}
      <label className="grid gap-1 text-sm">Catatan untuk Logistik
        <Textarea maxLength={500} disabled={disabled} value={nilai.catatan}
          onChange={(e) => ubah({...nilai,catatan:e.target.value})} />
      </label>
    </>)}
    {bacaSaja && opsi.pengambilan?.status === "Menunggu konfirmasi" && konfirmasi &&
      <TombolAksi aksi="setujui" onClick={konfirmasi}>Konfirmasi Tidak bisa diambil</TombolAksi>}
  </section>;
}

export function KonfirmasiPengambilan({ data, tutup, selesai }: {
  data: AmbilFaktur; tutup: () => void; selesai: () => void;
}) {
  const [sibuk,setSibuk] = useState(false);
  const [galat,setGalat] = useState("");
  const [tautan,setTautan] = useState("");
  async function putuskan(keputusan: "Terima" | "Tolak") {
    setGalat(""); setSibuk(true);
    try {
      await rpcLogistik("hrd_konfirmasi_ambil",{ id:data.faktur_id,keputusan });
      selesai();
    } catch (e) { setGalat(pesanLogistik(e)); }
    finally { setSibuk(false); }
  }
  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent className="max-h-[85dvh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Konfirmasi · {data.nomor}</DialogTitle>
        <DialogDescription>Terima laporan atau tandai pengambilan gagal.</DialogDescription>
      </DialogHeader>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
        <dt>Supplier</dt><dd>{data.supplier ?? "—"}</dd>
        <dt>Barang</dt><dd>{data.barang.map((b) => b.nama).join(", ") || "—"}</dd>
        <dt>Alasan</dt><dd>{data.alasan || "—"}</dd>
        <dt>Keterangan</dt><dd className="break-words">{data.keterangan || "—"}</dd>
        <dt>Dilaporkan</dt><dd>{waktuWib.format(new Date(data.dilaporkan_pada))}</dd>
        {data.lintang !== null && data.bujur !== null && <><dt>Lokasi</dt><dd>{data.lintang}, {data.bujur}</dd></>}
      </dl>
      {data.foto && (tautan ? <a href={tautan} target="_blank" rel="noreferrer" className="underline">Buka foto bukti</a> :
        <TombolAksi aksi="lihat" onClick={async () => {
          const { data: foto } = await db().storage.from(bucketFotoLogistik).createSignedUrl(data.foto!,60);
          if (foto) setTautan(foto.signedUrl);
          else setGalat("Foto belum bisa dibuka.");
        }}>Siapkan foto bukti</TombolAksi>)}
      {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galat}</p>}
      <DialogFooter>
        <TombolAksi aksi="batal" disabled={sibuk} onClick={() => void putuskan("Tolak")}>Tolak</TombolAksi>
        <TombolAksi aksi="setujui" utama disabled={sibuk} onClick={() => void putuskan("Terima")}>Terima</TombolAksi>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
