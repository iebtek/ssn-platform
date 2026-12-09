"use client";

import { useCallback, useId, useState } from "react";
import { db } from "@ssn/db";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@ssn/ui/components/dialog";
import { Switch } from "@ssn/ui/components/switch";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { bucketFotoLogistik } from "../../head-office/checkpoint/bukti";
import { pesanLogistik, rpcLogistik } from "../../head-office/checkpoint/rpc";
import { kartuIsian } from "../_bersama/kartu-catatan";
import { useBatalUbah } from "../_bersama/dialog-konfirmasi";
import { formatTanggal } from "../_bersama/isian";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../_bersama/muat";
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
  hari_ini: string;
  hari: number[];
  tujuan: { id: string; nama: string }[];
  pengecualian: Record<string,string>;
  pengambilan: AmbilFaktur | null;
};

const waktuWib = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" });
export const muatPengambilan = (id?: string) => rpcLogistik<OpsiAmbil>("hrd_pengambilan_faktur",{ id });

const pesanTanggal = "Pilih tanggal hari rute Logistik.";
function galatTanggalAmbil(tanggal: string, opsi: OpsiAmbil) {
  if (tanggal && tanggal < opsi.hari_ini) return "Tanggal pengambilan sudah lewat. Pilih hari rute mulai hari ini.";
  const pengecualian = opsi.pengecualian[tanggal];
  const hari = new Date(tanggal + "T00:00:00Z").getUTCDay();
  return !!tanggal && pengecualian !== "Tidak jalan" && pengecualian !== "Diganti" &&
    (pengecualian === "Tambah rute" || opsi.hari.includes(hari === 0 ? 7 : hari)) ? "" : pesanTanggal;
}

function galatPengambilan(nilai: IsianAmbil, opsi: OpsiAmbil) {
  const tanggal = galatTanggalAmbil(nilai.tanggal,opsi);
  if (tanggal) return tanggal;
  if (nilai.tujuan === "lain") return nilai.alamat?.trim() ? "" : "Isi alamat tujuan pengambilan.";
  return opsi.tujuan.some((t) => t.id === nilai.tujuan) ? "" : "Pilih tujuan pengantaran.";
}

export function usePengambilanFaktur(aktif: boolean, id: string, bacaSaja: boolean) {
  const rujukan = aktif ? id : "";
  const ambil = useCallback(() => aktif ? muatPengambilan(rujukan || undefined) : Promise.resolve(undefined), [aktif,rujukan]);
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
  return { aktif, hasil, bacaSaja, perubahan,
    nilai: perubahan === undefined ? tersimpan : perubahan,
    ubah: (nilai: IsianAmbil | null) => setEdit({ asal, nilai }),
    batal: (lanjut: () => void) => dialogBatal.batal(perubahan !== undefined,lanjut),
    dialogBatal: aktif && dialogBatal.dialog,
    galatSimpan: perubahan === undefined ? "" : !hasil.data ? "Tunggu pengaturan rute dimuat sebelum menyimpan." :
      !hasil.data.boleh_atur ? "Pengambilan barang tidak dapat diubah." : perubahan ? galatPengambilan(perubahan,hasil.data) : "",
  };
}

export function PanelPengambilanFaktur({ pengambilan, sibuk, sukses, bolehKonfirmasi }: {
  pengambilan: ReturnType<typeof usePengambilanFaktur>; sibuk: boolean; sukses: (pesan: string) => void; bolehKonfirmasi: boolean;
}) {
  const { aktif, hasil, bacaSaja, nilai, ubah } = pengambilan;
  const [konfirmasiId, setKonfirmasi] = useState<string>();
  if (!aktif) return null;
  if (!hasil.data) return hasil.galat
    ? <section className={kartuIsian} aria-label="Pengambilan barang">
      <h2 className="font-semibold">Pengambilan barang</h2>
      <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa />
    </section>
    : <GarisMemuat />;
  if (!bacaSaja && !hasil.data.boleh_atur) return null;
  const laporan = hasil.data.pengambilan;
  return <>
    <PengambilanFaktur opsi={hasil.data} nilai={nilai} ubah={ubah} bacaSaja={bacaSaja} disabled={sibuk}
      konfirmasi={bolehKonfirmasi && laporan ? () => setKonfirmasi(laporan.faktur_id) : undefined}
      aturUlang={bolehKonfirmasi && bacaSaja && laporan?.status === "Perlu atur ulang" &&
        <JadwalkanUlang key={laporan.faktur_id} opsi={hasil.data} idFaktur={laporan.faktur_id} selesai={() => {
          hasil.muat();
          sukses("Tanggal pengambilan diperbarui.");
        }} />} />
    {bolehKonfirmasi && bacaSaja && laporan?.status === "Menunggu konfirmasi" && konfirmasiId === laporan.faktur_id &&
      <KonfirmasiPengambilan data={laporan} tutup={() => setKonfirmasi(undefined)} selesai={() => {
        setKonfirmasi(undefined);
        hasil.muat();
        sukses("Konfirmasi pengambilan tersimpan.");
      }} />}
  </>;
}

export function PengambilanFaktur({ opsi, nilai, ubah, bacaSaja, disabled, konfirmasi, aturUlang }: {
  opsi: OpsiAmbil;
  nilai: IsianAmbil | null;
  ubah: (v: IsianAmbil | null) => void;
  bacaSaja?: boolean;
  disabled?: boolean;
  konfirmasi?: () => void;
  aturUlang?: React.ReactNode;
}) {
  const id = useId();
  const [galatTanggal, setGalatTanggal] = useState("");
  if (bacaSaja && !nilai) return null;
  const tujuan = opsi.tujuan.map((v) => ({ value:v.id,label:v.id === "00" ? v.nama : v.id + "-" + v.nama }));
  return <section className={kartuIsian} aria-label="Pengambilan barang">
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
      <div className="grid gap-4 sm:grid-cols-2">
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
        <div className="grid gap-3">
          <Pilihan label="Diantar ke" value={nilai.tujuan} disabled={disabled} opsi={[...tujuan,{value:"lain",label:"Alamat lain…"}]}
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
    {bacaSaja && opsi.pengambilan?.status === "Menunggu konfirmasi" && konfirmasi &&
      <TombolAksi aksi="setujui" onClick={konfirmasi}>Konfirmasi Tidak bisa diambil</TombolAksi>}
    {aturUlang}
  </section>;
}

function JadwalkanUlang({ opsi, idFaktur, selesai }: { opsi: OpsiAmbil; idFaktur: string; selesai: () => void }) {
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
      try { await rpcLogistik("hrd_jadwalkan_ulang_ambil",{id:idFaktur,tanggal}); selesai(); }
      catch (e) { setGalat(pesanLogistik(e)); }
      finally { setSibuk(false); }
    }}>Simpan tanggal</TombolAksi>
  </div>;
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
