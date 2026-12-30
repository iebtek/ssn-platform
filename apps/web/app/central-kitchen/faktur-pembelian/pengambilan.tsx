"use client";

import Link from "next/link";
import { useCallback, useId, useState } from "react";
import { CalendarDays } from "lucide-react";
import { db } from "@ssn/db";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@ssn/ui/components/dialog";
import { Card } from "../../gaya/b/_ui/card";
import { Switch } from "@ssn/ui/components/switch";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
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
import { RiwayatStatus, Status } from "../_bersama/status";
import { TombolAksi } from "../_bersama/tombol-aksi";

type ModeJadwal = "manual" | "otomatis";
type JadwalAmbil = { mode?: ModeJadwal; tanggal: string };
export type IsianAmbil = JadwalAmbil & { tujuan: string; alamat: string | null; catatan: string };
export type BarangAmbil = { nama: string; jumlah: number; satuan: string };
export type PercobaanAmbil = {
  id: number | null; tanggal: string; waktu: string; hasil: string; status: string;
  peran_penolak: "owner" | "manager" | "purchasing" | null; ditolak: boolean; penutup?: string | null;
};
type DokumenAmbil = Omit<IsianAmbil,"tanggal"> & {
  percobaan?: PercobaanAmbil[];
  tanggal: string | null; tertunda_dari?: string | null; boleh_jadwal_ulang?: boolean;
  boleh_konfirmasi?: boolean; dilaporkan_oleh?: string | null; tanpa_bukti_serah?: boolean;
  diserahkan_pada?: string | null; versi_alur?: number;
  id: string; faktur_id: string | null; po_id: string | null; po_outlet_id?: string | null; nomor: string; supplier: string | null; barang: BarangAmbil[];
  status: string; perlu_dicek: boolean; alasan: string | null; alasan_lokasi: string | null; keterangan: string | null; dilaporkan_pada: string | null;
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
const tanggalLengkap = new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", dateStyle: "full" });
const formatTanggalAmbil = (tanggal: string) => tanggalLengkap.format(new Date(tanggal + "T00:00:00Z"));
const muatPengambilan = (faktur: boolean, id?: string, po?: string) =>
  rpcLogistik<OpsiAmbil>(faktur ? "hrd_pengambilan_faktur" : "hrd_pengambilan_po", { id, po_id: po });

const pesanTanggal = {
  kosong: "Jadwal rute Logistik kosong. Atur rute terlebih dahulu.",
  pilih: "Pilih tanggal pengambilan.",
  lewat: "Tanggal pengambilan sudah lewat. Pilih hari rute mulai hari ini.",
  batal: "Tanggal pengambilan dibatalkan oleh Jadwal Khusus (Tidak jalan).",
  diganti: "Tanggal pengambilan diganti oleh Jadwal Khusus (Diganti).",
  bukanRute: "Tanggal ini bukan hari rute Logistik.",
};

export function pesanGalatTanggalAmbil(galat?: { code?: string; message?: string }) {
  if (galat?.code === "P0001" && Object.values(pesanTanggal).includes(galat.message ?? "")) return galat.message;
}

function galatTanggalAmbil(tanggal: string, opsi: OpsiAmbil) {
  if (!tanggal) return pesanTanggal.pilih;
  if (tanggal < opsi.hari_ini) return pesanTanggal.lewat;
  const pengecualian = opsi.pengecualian[tanggal];
  if (pengecualian === "Tidak jalan") return pesanTanggal.batal;
  if (pengecualian === "Diganti") return pesanTanggal.diganti;
  const hari = new Date(tanggal + "T00:00:00Z").getUTCDay() || 7;
  if (pengecualian === "Tambah rute" || opsi.hari.includes(hari)) return "";
  return opsi.tanggal_otomatis === null ? pesanTanggal.kosong : pesanTanggal.bukanRute;
}

function galatJadwalAmbil(nilai: JadwalAmbil, opsi: OpsiAmbil) {
  return nilai.mode === "otomatis" ? (opsi.tanggal_otomatis ? "" : pesanTanggal.kosong) : galatTanggalAmbil(nilai.tanggal,opsi);
}

function galatPengambilan(nilai: IsianAmbil, opsi: OpsiAmbil) {
  const tanggal = galatJadwalAmbil(nilai,opsi);
  if (tanggal) return tanggal;
  if (nilai.tujuan === "lain") return nilai.alamat?.trim() ? "" : "Isi alamat tujuan pengambilan.";
  return opsi.tujuan.some((t) => t.id === nilai.tujuan) ? "" : "Pilih tujuan pengantaran.";
}

export function usePengambilan(faktur: boolean, aktif: boolean, id: string, bacaSaja: boolean, po?: string, outletTujuan?: string) {
  const rujukan = aktif ? id : "";
  const ambil = useCallback(() => {
    if (!aktif) return Promise.resolve(undefined);
    return outletTujuan !== undefined
      ? rpcLogistik<OpsiAmbil>("outlet_pengambilan_po", { id: rujukan || undefined })
      : muatPengambilan(faktur, rujukan || undefined, po);
  }, [faktur,aktif,rujukan,po,outletTujuan]);
  const hasil = useMuatDaftar(ambil);
  const dialogBatal = useBatalUbah();
  const asal = aktif ? id + (bacaSaja ? ":detail" : ":form") : "";
  const [edit, setEdit] = useState<{ asal: string; nilai?: IsianAmbil | null }>({ asal });
  if (edit.asal !== asal) setEdit({ asal });
  const pengambilan = hasil.data?.pengambilan;
  const tersimpan = pengambilan ? { ...pengambilan, tanggal: pengambilan.tanggal ?? "" } : null;
  const nilaiEdit = aktif && !bacaSaja && edit.asal === asal ? edit.nilai : undefined;
  const sama = nilaiEdit === null ? tersimpan === null && !!hasil.data : nilaiEdit && tersimpan &&
    (nilaiEdit.mode ?? "manual") === (tersimpan.mode ?? "manual") &&
    (nilaiEdit.mode === "otomatis" || nilaiEdit.tanggal === tersimpan.tanggal) && nilaiEdit.tujuan === tersimpan.tujuan &&
    nilaiEdit.alamat === tersimpan.alamat && nilaiEdit.catatan === tersimpan.catatan;
  const perubahan = sama ? undefined : nilaiEdit;
  return { aktif, hasil, bacaSaja, perubahan, faktur, outletTujuan,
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
  const bisaPutusLaporan = bolehKonfirmasi && laporan?.boleh_konfirmasi !== false;
  return <>
    <PengambilanFaktur opsi={hasil.data} nilai={nilai} ubah={ubah} bacaSaja={bacaSaja} disabled={sibuk} faktur={pengambilan.faktur} tujuanAwal={pengambilan.outletTujuan}
      konfirmasi={bisaPutusLaporan && laporan ? () => setKonfirmasi(laporan.id) : undefined}
      aturUlang={bolehKonfirmasi && laporan?.boleh_jadwal_ulang &&
        <JadwalkanUlang key={laporan.id} opsi={hasil.data} laporan={laporan} selesai={() => {
          hasil.muat();
          sukses("Tanggal pengambilan diperbarui.");
        }} />} />
    {bisaPutusLaporan && bacaSaja && laporan?.status === "Menunggu konfirmasi" && konfirmasiId === laporan.id &&
      <KonfirmasiPengambilan data={laporan} tutup={() => setKonfirmasi(undefined)} selesai={() => {
        setKonfirmasi(undefined);
        hasil.muat();
        sukses("Konfirmasi pengambilan tersimpan.");
      }} />}
  </>;
}

export function PengambilanFaktur({ opsi, nilai, ubah, bacaSaja, disabled, faktur, konfirmasi, aturUlang, tujuanAwal = "00" }: {
  opsi: OpsiAmbil;
  nilai: IsianAmbil | null;
  ubah: (v: IsianAmbil | null) => void;
  bacaSaja?: boolean;
  disabled?: boolean;
  faktur: boolean;
  konfirmasi?: () => void;
  aturUlang?: React.ReactNode;
  tujuanAwal?: string;
}) {
  const id = useId();
  const akses = useAkses();
  const bisaPantau = akses.status === "aktif" && ["owner","manager","purchasing"].includes(akses.peran);
  const idTugas = opsi.pengambilan?.id;
  const tautanTugas = bisaPantau && idTugas ? "/head-office/pengantaran-barang/?id=" + encodeURIComponent(idTugas) :
    faktur && opsi.pengambilan?.po_id ? "/central-kitchen/purchase-order/?id=" + opsi.pengambilan.po_id : undefined;
  if (bacaSaja && !nilai) return null;
  const tujuan = opsi.tujuan.map((v) => ({ value:v.id,label:v.id === "00" ? v.nama : v.id + "-" + v.nama }));
  return <Card className={kartuIsian} role="region" aria-label="Pengambilan barang">
    <h2 className="font-semibold">Pengambilan barang</h2>
    {!bacaSaja && <div className="grid gap-1">
      <label className="flex items-center gap-2 text-sm font-medium">
        <Switch checked={nilai !== null} disabled={disabled || !opsi.boleh_atur} onCheckedChange={(aktif) => {
          ubah(aktif ? { mode:"manual", tanggal:"", tujuan:tujuanAwal, alamat:null, catatan:"" } : null);
        }} />Diambil tim Logistik
      </label>
      <p className="text-sm text-muted-foreground">Aktif bila Logistik yang menjemput dari supplier.</p>
    </div>}
    {nilai && (bacaSaja ? <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <div><dt className="text-sm text-muted-foreground">Ambil kapan</dt>
        <dd>{nilai.tanggal ? formatTanggalAmbil(nilai.tanggal) : "Belum ada rute Logistik"}</dd>
      </div>
      {(!faktur || opsi.pengambilan?.po_id) && <div>
        <dt className="text-sm text-muted-foreground">Mode</dt>
        <dd>{nilai.mode === "otomatis" ? "Otomatis" : "Manual"}</dd>
      </div>}
      <div className="max-sm:col-span-full"><dt className="text-sm text-muted-foreground">Diantar ke</dt><dd className="wrap-anywhere">
        {nilai.tujuan === "lain" ? nilai.alamat : tujuan.find((t) => t.value === nilai.tujuan)?.label}
      </dd></div>
      {nilai.catatan && <div className="col-span-full"><dt className="text-sm text-muted-foreground">Catatan untuk Logistik</dt><dd className="whitespace-pre-wrap wrap-anywhere">{nilai.catatan}</dd></div>}
    </dl> : <>
      <PilihanModeJadwal mode={nilai.mode} disabled={disabled} ubah={(mode) => ubah({ ...nilai, mode, tanggal:"" })} />
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <IsianJadwalAmbil key={nilai.mode ?? "manual"} opsi={opsi} nilai={nilai} disabled={disabled}
          ubah={(jadwal) => ubah({ ...nilai, ...jadwal })} />
        <div className="grid gap-1">
          <label htmlFor={id + "-tujuan"} className="text-sm font-medium">Diantar ke</label>
          <Pilihan cari id={id + "-tujuan"} label="Diantar ke" value={nilai.tujuan} disabled={disabled}
            opsi={[...tujuan, { value: "lain", label: "Alamat lain…", selaluTampil: true }]}
            ubah={(v) => ubah({...nilai,tujuan:v})} />
          {nilai.tujuan === "lain" && <label className="grid gap-1 text-sm">Alamat tujuan (wajib)
            <Textarea maxLength={500} placeholder="Contoh: Alamat tujuan lengkap…" disabled={disabled} value={nilai.alamat ?? ""}
              onChange={(e) => ubah({...nilai,alamat:e.target.value})} />
          </label>}
        </div>
      </div>
      <label className="grid gap-1 text-sm">Catatan untuk Logistik
        <Textarea maxLength={500} placeholder="Contoh: Tambahkan catatan untuk Logistik…" disabled={disabled} value={nilai.catatan}
          onChange={(e) => ubah({...nilai,catatan:e.target.value})} />
      </label>
    </>)}
    {bacaSaja && opsi.pengambilan?.id && <div className="flex flex-wrap items-center gap-2 border-t pt-3">
      <Status nilai={opsi.pengambilan.tertunda_dari ? "Tertunda dari " + formatTanggal(opsi.pengambilan.tertunda_dari) : opsi.pengambilan.status}
        varian={opsi.pengambilan.status === "Terambil" || opsi.pengambilan.status === "Diserahkan" ? "Selesai" :
          opsi.pengambilan.status === "Dalam perjalanan" ? "Diproses" :
          opsi.pengambilan.status === "Dibatalkan" ? "Void" :
          opsi.pengambilan.status === "Terlewat" ? "Gagal" : "Menunggu"} />
      {opsi.pengambilan.tanpa_bukti_serah && <Status nilai="Tanpa bukti serah" varian="Perlu dicek" />}
      {opsi.pengambilan.perlu_dicek && <Status nilai="Perlu dicek" />}
      {tautanTugas && <Link className="text-sm text-action-primary hover:underline" href={tautanTugas}>Lihat tugas</Link>}
    </div>}
    {bacaSaja && opsi.pengambilan?.status === "Menunggu konfirmasi" && konfirmasi &&
      <TombolAksi aksi="setujui" onClick={konfirmasi}>Konfirmasi Tidak bisa diambil</TombolAksi>}
    {aturUlang}
    {bacaSaja && <RiwayatPercobaanAmbil percobaan={opsi.pengambilan?.percobaan} />}
  </Card>;
}

export function RiwayatPercobaanAmbil({ percobaan }: { percobaan?: PercobaanAmbil[] }) {
  if (!percobaan?.length) return null;
  const baris = percobaan.map((laporan) => {
    const penolak = laporan.peran_penolak === "owner" ? "Owner" :
      laporan.peran_penolak === "manager" ? "Manager" :
      laporan.peran_penolak === "purchasing" ? "Purchasing" : "";
    const status = laporan.ditolak ? "Ditolak" :
      laporan.status === "Terambil" || laporan.status === "Diserahkan" ? "Selesai" :
      laporan.status === "Dalam perjalanan" ? "Diproses" :
      laporan.status === "Menunggu konfirmasi" ? "Menunggu" : laporan.status;
    return {
      id: laporan.id ?? "laporan-aktif",
      waktu: laporan.waktu,
      status,
      catatan: [
        laporan.hasil,
        "Percobaan " + formatTanggal(laporan.tanggal),
        laporan.ditolak && laporan.status,
        penolak && "Ditolak oleh " + penolak,
        laporan.penutup,
      ].filter(Boolean).join(" · "),
    };
  });
  return <section aria-label="Riwayat percobaan pengambilan"><RiwayatStatus baris={baris} /></section>;
}

function PilihanModeJadwal({ mode, ubah, disabled }: {
  mode?: ModeJadwal; ubah: (mode: ModeJadwal) => void; disabled?: boolean;
}) {
  return <ToggleGroup type="single" variant="outline" aria-label="Cara menjadwalkan pengambilan"
    value={mode ?? "manual"} disabled={disabled} className="flex-wrap" onValueChange={(mode) => {
      if (mode === "manual" || mode === "otomatis") ubah(mode);
    }}>
    <ToggleGroupItem value="otomatis">Otomatis</ToggleGroupItem>
    <ToggleGroupItem value="manual">Manual</ToggleGroupItem>
  </ToggleGroup>;
}

function IsianJadwalAmbil({ opsi, nilai, ubah, label = "Ambil kapan", disabled }: {
  opsi: OpsiAmbil; nilai: JadwalAmbil; ubah: (nilai: JadwalAmbil) => void;
  label?: string; disabled?: boolean;
}) {
  const id = useId();
  const [galat, setGalat] = useState("");
  const otomatis = nilai.mode === "otomatis";
  return <div className="grid gap-1">
    {otomatis ? <>
      <p className="text-sm font-medium">{label}</p>
      {opsi.tanggal_otomatis
        ? <>
          <div className="rupa-isian flex h-9 min-w-0 items-center gap-2 bg-card px-2.5 font-medium">
            <CalendarDays className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            <span className="truncate">{formatTanggalAmbil(opsi.tanggal_otomatis)}</span>
          </div>
          <p className="text-sm text-muted-foreground">Dihitung dari hari rute Logistik.</p>
        </>
        : <p role="alert" className="flex min-h-9 items-center gap-2 rounded-lg bg-warning px-2.5 py-2 text-sm text-warning-foreground"><CalendarDays className="size-3.5 shrink-0" aria-hidden />{pesanTanggal.kosong}</p>
      }
    </> : <>
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      <PilihTanggal id={id} nilai={nilai.tanggal} disabled={disabled} ubah={(tanggal) => {
        const pesan = galatTanggalAmbil(tanggal,opsi);
        setGalat(pesan);
        if (!pesan) ubah({ ...nilai, tanggal });
      }} />
      <p className="text-sm text-muted-foreground">Hari rute Logistik atau hari tambahan dari Atur rute.</p>
      {galat && <p role="alert" className="text-sm text-warning-foreground">{galat}</p>}
    </>}
  </div>;
}

function JadwalkanUlang({ opsi, laporan, selesai }: { opsi: OpsiAmbil; laporan: DokumenAmbil; selesai: () => void }) {
  const perluAtur = laporan.status === "Perlu atur ulang";
  const [terbuka,setTerbuka] = useState(perluAtur);
  const [jadwal,setJadwal] = useState<JadwalAmbil>({ mode: "manual", tanggal: "" });
  const [galat,setGalat] = useState("");
  const [sibuk,setSibuk] = useState(false);
  const manualSaja = !(laporan.po_id || laporan.po_outlet_id) || laporan.status === "Tidak terambil";
  if (!terbuka) return <TombolAksi aksi="ubah" onClick={() => setTerbuka(true)}>Jadwalkan ulang</TombolAksi>;
  return <div className="grid gap-2">
    {perluAtur && <p className="rounded-lg bg-warning p-3 text-sm text-warning-foreground">Jadwal pengambilan perlu diatur ulang.</p>}
    {!manualSaja && <PilihanModeJadwal mode={jadwal.mode} disabled={sibuk} ubah={(mode) => {
      setJadwal({ mode, tanggal:"" }); setGalat("");
    }} />}
    <IsianJadwalAmbil key={jadwal.mode} opsi={opsi} nilai={jadwal} label="Tanggal ambil baru" disabled={sibuk}
      ubah={(nilai) => { setJadwal(nilai); setGalat(""); }} />
    {galat && <p role="alert" className="text-sm text-warning-foreground">{galat}</p>}
    <TombolAksi aksi="simpan" className="w-fit" disabled={sibuk || !!galatJadwalAmbil(jadwal,opsi)} onClick={async () => {
      setSibuk(true); setGalat("");
      try { await rpcLogistik("hrd_jadwalkan_ulang_ambil",{id:laporan.id,dari_po:!!(laporan.po_id || laporan.po_outlet_id),...jadwal}); selesai(); }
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
      await rpcLogistik("hrd_konfirmasi_ambil",{
        id:data.id,dari_po:!!(data.po_id || data.po_outlet_id),keputusan,dilaporkan_pada:data.dilaporkan_pada,
      });
      selesai();
    } catch (e) { setGalat(pesanLogistik(e)); }
    finally { setSibuk(false); }
  }
  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent className="max-h-[85dvh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Konfirmasi · {data.nomor}</DialogTitle>
        <DialogDescription>{data.mode === "otomatis"
          ? "Jika laporan ditolak, pengambilan dijadwalkan lagi pada hari rute berikutnya."
          : "Terima laporan atau tandai pengambilan gagal."}</DialogDescription>
      </DialogHeader>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
        <dt>Supplier</dt><dd>{data.supplier ?? "—"}</dd>
        <dt>Barang</dt><dd>{data.barang.map((b) => b.nama).join(", ") || "—"}</dd>
        <dt>Alasan</dt><dd>{data.alasan || "—"}</dd>
        {data.alasan_lokasi && <><dt>Alasan lokasi</dt><dd className="break-words">{data.alasan_lokasi}</dd></>}
        <dt>Keterangan</dt><dd className="break-words">{data.keterangan || "—"}</dd>
        {data.dilaporkan_pada && <><dt>Dilaporkan</dt><dd>{waktuWib.format(new Date(data.dilaporkan_pada))}</dd></>}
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
