"use client";

import Link from "next/link";
import { useCallback, useId, useState } from "react";
import { db } from "@ssn/db";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@ssn/ui/components/dialog";
import { Card } from "../../gaya/b/_ui/card";
import { Switch } from "@ssn/ui/components/switch";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { useAkses } from "../../masuk/sesi";
import { bucketFotoLogistik } from "../../head-office/checkpoint/bukti";
import { pesanLogistik, rpcLogistik } from "../../head-office/checkpoint/rpc";
import { kartuIsian } from "../_bersama/kartu-catatan";
import { useBatalUbah } from "../_bersama/dialog-konfirmasi";
import { formatTanggal } from "../_bersama/isian";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../_bersama/muat";
import { PilihTanggal } from "../_bersama/pilih-tanggal";
import { Pilihan } from "../_bersama/pilihan";
import { Status } from "../_bersama/status";
import { TombolAksi } from "../_bersama/tombol-aksi";

export type IsianAmbil = { tanggal: string; tujuan: string; alamat: string | null; catatan: string };
export type BarangAmbil = { nama: string; jumlah: number; satuan: string };
type DokumenAmbil = IsianAmbil & {
  id: string; faktur_id: string | null; po_id: string | null; nomor: string; supplier: string | null; barang: BarangAmbil[];
  status: string; perlu_dicek: boolean; alasan: string | null; alasan_lokasi: string | null; keterangan: string | null; dilaporkan_pada: string;
  foto: string | null; lintang: number | null; bujur: number | null;
};
export type OpsiAmbil = {
  boleh_atur: boolean;
  boleh_putus: boolean;
  hari_ini: string;
  tanggal_otomatis: string | null;
  hari: number[];
  tujuan: { id: string; nama: string }[];
  pengecualian: Record<string,string>;
  pengambilan: DokumenAmbil | null;
};

const waktuWib = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" });
const muatPengambilan = (faktur: boolean, id?: string, po?: string) =>
  rpcLogistik<OpsiAmbil>(faktur ? "hrd_pengambilan_faktur" : "hrd_pengambilan_po", { id, po_id: po });

const pesanJadwalKosong = "Jadwal rute Logistik kosong. Atur rute terlebih dahulu.";

function galatTanggalAmbil(tanggal: string, opsi: OpsiAmbil) {
  if (!tanggal) return "Pilih tanggal pengambilan.";
  if (tanggal < opsi.hari_ini) return "Tanggal pengambilan sudah lewat. Pilih hari rute mulai hari ini.";
  const pengecualian = opsi.pengecualian[tanggal];
  if (pengecualian === "Tidak jalan") return "Tanggal pengambilan dibatalkan oleh Jadwal Khusus (Tidak jalan).";
  if (pengecualian === "Diganti") return "Tanggal pengambilan diganti oleh Jadwal Khusus (Diganti).";
  const hari = new Date(tanggal + "T00:00:00Z").getUTCDay() || 7;
  if (pengecualian === "Tambah rute" || opsi.hari.includes(hari)) return "";
  return opsi.tanggal_otomatis === null ? pesanJadwalKosong : "Tanggal ini bukan hari rute Logistik.";
}

function galatPengambilan(nilai: IsianAmbil, opsi: OpsiAmbil) {
  const tanggal = galatTanggalAmbil(nilai.tanggal,opsi);
  if (tanggal) return tanggal;
  if (nilai.tujuan === "lain") return nilai.alamat?.trim() ? "" : "Isi alamat tujuan pengambilan.";
  return opsi.tujuan.some((t) => t.id === nilai.tujuan) ? "" : "Pilih tujuan pengantaran.";
}

export function usePengambilan(faktur: boolean, aktif: boolean, id: string, bacaSaja: boolean, po?: string) {
  const rujukan = aktif ? id : "";
  const ambil = useCallback(() => aktif ? muatPengambilan(faktur, rujukan || undefined, po) : Promise.resolve(undefined), [faktur,aktif,rujukan,po]);
  const hasil = useMuatDaftar(ambil);
  const dialogBatal = useBatalUbah();
  const asal = aktif ? id + (bacaSaja ? ":detail" : ":form") : "";
  const [edit, setEdit] = useState<{ asal: string; nilai?: IsianAmbil | null }>({ asal });
  if (edit.asal !== asal) setEdit({ asal });
  const tersimpan = hasil.data?.pengambilan ?? null;
  const nilaiEdit = aktif && !bacaSaja && edit.asal === asal ? edit.nilai : undefined;
  const sama = nilaiEdit === null ? tersimpan === null && !!hasil.data : nilaiEdit && tersimpan &&
    nilaiEdit.tanggal === tersimpan.tanggal && nilaiEdit.tujuan === tersimpan.tujuan &&
    nilaiEdit.alamat === tersimpan.alamat && nilaiEdit.catatan === tersimpan.catatan;
  const perubahan = sama ? undefined : nilaiEdit;
  return { aktif, hasil, bacaSaja, perubahan, faktur,
    nilai: perubahan === undefined ? tersimpan : perubahan,
    ubah: (nilai: IsianAmbil | null) => setEdit({ asal, nilai }),
    batal: (lanjut: () => void) => dialogBatal.batal(perubahan !== undefined,lanjut),
    dialogBatal: aktif && dialogBatal.dialog,
    galatSimpan: perubahan === undefined ? "" : !hasil.data ? "Tunggu pengaturan rute dimuat sebelum menyimpan." :
      !hasil.data.boleh_atur ? "Pengambilan barang tidak dapat diubah." : perubahan ? galatPengambilan(perubahan,hasil.data) : "",
  };
}

export function PanelPengambilan({ pengambilan, sibuk, sukses, memuatRingkas }: {
  pengambilan: ReturnType<typeof usePengambilan>; sibuk: boolean; sukses: (pesan: string) => void; memuatRingkas?: boolean;
}) {
  const { aktif, hasil, bacaSaja, nilai, ubah } = pengambilan;
  const [konfirmasiId, setKonfirmasi] = useState<string>();
  if (!aktif) return null;
  if (!hasil.data) return hasil.galat
    ? <section className={kartuIsian} aria-label="Pengambilan barang">
      <h2 className="font-semibold">Pengambilan barang</h2>
      <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa />
    </section>
    : pengambilan.faktur
      ? <p role="status" className={memuatRingkas ? "sr-only" : "text-sm text-muted-foreground"}>Memuat pengambilan barang…</p>
      : <GarisMemuat />;
  if (!bacaSaja && !hasil.data.boleh_atur) return null;
  const laporan = hasil.data.pengambilan;
  const bolehKonfirmasi = hasil.data.boleh_putus && bacaSaja && !!laporan?.id;
  return <>
    <PengambilanFaktur opsi={hasil.data} nilai={nilai} ubah={ubah} bacaSaja={bacaSaja} disabled={sibuk} faktur={pengambilan.faktur}
      konfirmasi={bolehKonfirmasi && laporan ? () => setKonfirmasi(laporan.id) : undefined}
      aturUlang={bolehKonfirmasi && bacaSaja && laporan?.status === "Perlu atur ulang" &&
        <JadwalkanUlang key={laporan.id} opsi={hasil.data} laporan={laporan} selesai={() => {
          hasil.muat();
          sukses("Tanggal pengambilan diperbarui.");
        }} />} />
    {bolehKonfirmasi && bacaSaja && laporan?.status === "Menunggu konfirmasi" && konfirmasiId === laporan.id &&
      <KonfirmasiPengambilan data={laporan} tutup={() => setKonfirmasi(undefined)} selesai={() => {
        setKonfirmasi(undefined);
        hasil.muat();
        sukses("Konfirmasi pengambilan tersimpan.");
      }} />}
  </>;
}

export function PengambilanFaktur({ opsi, nilai, ubah, bacaSaja, disabled, faktur, konfirmasi, aturUlang }: {
  opsi: OpsiAmbil;
  nilai: IsianAmbil | null;
  ubah: (v: IsianAmbil | null) => void;
  bacaSaja?: boolean;
  disabled?: boolean;
  faktur: boolean;
  konfirmasi?: () => void;
  aturUlang?: React.ReactNode;
}) {
  const id = useId();
  const [galatTanggal, setGalatTanggal] = useState("");
  const akses = useAkses();
  const bisaPantau = akses.status === "aktif" && ["owner","manager"].includes(akses.peran);
  const idTugas = opsi.pengambilan?.id;
  const tautanTugas = bisaPantau && idTugas ? "/head-office/checkpoint/?tab=pantau&ambil=" + idTugas :
    faktur && opsi.pengambilan?.po_id ? "/central-kitchen/purchase-order/?id=" + opsi.pengambilan.po_id : undefined;
  if (bacaSaja && !nilai) return null;
  const tujuan = opsi.tujuan.map((v) => ({ value:v.id,label:v.id === "00" ? v.nama : v.id + "-" + v.nama }));
  return <Card className={kartuIsian} role="region" aria-label="Pengambilan barang">
    <h2 className="font-semibold">Pengambilan barang</h2>
    {!bacaSaja && <div className="grid gap-1">
      <label className="flex items-center gap-2 text-sm font-medium">
        <Switch checked={nilai !== null} disabled={disabled || !opsi.boleh_atur} onCheckedChange={(aktif) => {
          setGalatTanggal("");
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
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <div className="grid gap-1">
          <label htmlFor={id} className="text-sm font-medium">Ambil kapan</label>
          <PilihTanggal id={id} nilai={nilai.tanggal} disabled={disabled} ubah={(tanggal) => {
            const galat = galatTanggalAmbil(tanggal,opsi);
            setGalatTanggal(galat);
            if (!galat) ubah({...nilai,tanggal});
          }} />
          <p className="text-sm text-muted-foreground">Hari rute Logistik atau hari tambahan dari Atur rute.</p>
          {galatTanggal && <p role="alert" className="text-sm text-warning-foreground">{galatTanggal}</p>}
        </div>
        <div className="grid gap-1">
          <label htmlFor={id + "-tujuan"} className="text-sm font-medium">Diantar ke</label>
          <Pilihan id={id + "-tujuan"} label="Diantar ke" value={nilai.tujuan} disabled={disabled} opsi={[...tujuan,{value:"lain",label:"Alamat lain…"}]}
            ubah={(v) => ubah({...nilai,tujuan:v})} />
          {nilai.tujuan === "lain" && <label className="grid gap-1 text-sm">Alamat tujuan (wajib)
            <Textarea maxLength={500} disabled={disabled} value={nilai.alamat ?? ""}
              onChange={(e) => ubah({...nilai,alamat:e.target.value})} />
          </label>}
        </div>
      </div>
      <label className="grid gap-1 text-sm">Catatan untuk Logistik
        <Textarea maxLength={500} disabled={disabled} value={nilai.catatan}
          onChange={(e) => ubah({...nilai,catatan:e.target.value})} />
      </label>
    </>)}
    {bacaSaja && opsi.pengambilan?.id && <div className="flex flex-wrap items-center gap-2">
      <Status nilai={opsi.pengambilan.status} varian={opsi.pengambilan.status === "Terambil" ? "Selesai" :
        opsi.pengambilan.status === "Dibatalkan" ? "Void" : "Menunggu"} />
      {opsi.pengambilan.perlu_dicek && <Status nilai="Perlu dicek" />}
      {tautanTugas && <Link className="text-sm text-primary hover:underline" href={tautanTugas}>Lihat tugas</Link>}
    </div>}
    {bacaSaja && opsi.pengambilan?.status === "Menunggu konfirmasi" && konfirmasi &&
      <TombolAksi aksi="setujui" onClick={konfirmasi}>Konfirmasi Tidak bisa diambil</TombolAksi>}
    {aturUlang}
  </Card>;
}

function JadwalkanUlang({ opsi, laporan, selesai }: { opsi: OpsiAmbil; laporan: DokumenAmbil; selesai: () => void }) {
  const id = useId();
  const [tanggal,setTanggal] = useState("");
  const [galat,setGalat] = useState("");
  const [sibuk,setSibuk] = useState(false);
  return <div className="grid gap-2">
    <p className="rounded-lg bg-warning p-3 text-sm text-warning-foreground">Jadwal pengambilan perlu diatur ulang.</p>
    <label htmlFor={id} className="text-sm font-medium">Tanggal ambil baru</label>
    <PilihTanggal id={id} nilai={tanggal} disabled={sibuk} ubah={(nilai) => {
      const pesan = galatTanggalAmbil(nilai,opsi);
      setGalat(pesan);
      if (!pesan) setTanggal(nilai);
    }} />
    {galat && <p role="alert" className="text-sm text-warning-foreground">{galat}</p>}
    <TombolAksi aksi="simpan" className="w-fit" disabled={sibuk || !tanggal} onClick={async () => {
      setSibuk(true); setGalat("");
      try { await rpcLogistik("hrd_jadwalkan_ulang_ambil",{id:laporan.id,dari_po:!!laporan.po_id,tanggal}); selesai(); }
      catch (e) { setGalat(pesanLogistik(e)); }
      finally { setSibuk(false); }
    }}>Simpan tanggal</TombolAksi>
  </div>;
}

export function KonfirmasiPengambilan({ data, tutup, selesai }: {
  data: DokumenAmbil; tutup: () => void; selesai: () => void;
}) {
  const [sibuk,setSibuk] = useState(false);
  const [galat,setGalat] = useState("");
  const [tautan,setTautan] = useState("");
  async function putuskan(keputusan: "Terima" | "Tolak") {
    setGalat(""); setSibuk(true);
    try {
      await rpcLogistik("hrd_konfirmasi_ambil",{ id:data.id,dari_po:!!data.po_id,keputusan });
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
        {data.alasan_lokasi && <><dt>Alasan lokasi</dt><dd className="break-words">{data.alasan_lokasi}</dd></>}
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
