"use client";

import { PilihJam } from "../../central-kitchen/_bersama/pilih-jam";
import { useState } from "react";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { hariWib as hariIniWib } from "../../../../../packages/domain/src/karyawan-validasi";
import { galatTujuanRute, type TujuanRute } from "../../../../../packages/domain/src/logistik";
import { Tabs, TabsList, TabsTrigger } from "@ssn/ui/components/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { DialogHapus } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { TabelCK, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { pesanLogistik, rpcLogistik } from "../checkpoint/rpc";

const hari = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
const jenis = ["Tidak jalan", "Diganti", "Tambah rute"];
const jam = (nilai?: string | null) => nilai?.slice(0, 5).replace(":", ".") || "—";
type Lokasi = { id: string; nama: string };
type JamRute = { outlet: string[]; tiba: string[] };
type HariRute = JamRute & { hari: number };
// tiba_efektif: jam yang benar-benar berlaku bagi Jadwal Khusus lama yang kolom tiba-nya kosong (dihitung server).
type Pengecualian = JamRute & { tanggal: string; jenis: string; keterangan: string; tiba_efektif?: string[] };
type Data = { rutin: HariRute[]; pengecualian: Pengecualian[]; lokasi: Lokasi[] };
type Editor = { mode: "rutin"; asal?: HariRute } | { mode: "pengecualian"; asal?: Pengecualian };
const ambil = () => rpcLogistik<Data>("hrd_atur_rute");
const barisRute = (rute?: JamRute & { tiba_efektif?: string[] }): TujuanRute[] => {
  const jamRute = rute?.tiba_efektif?.length ? rute.tiba_efektif : rute?.tiba ?? [];
  return (rute?.outlet ?? []).map((outlet, i) => ({ outlet, tiba: (jamRute[i] ?? jamRute.at(-1) ?? "").slice(0, 5) }));
};
const hariWib = (tanggal: string) => new Date(tanggal + "T00:00:00Z").getUTCDay() || 7;
const judulJadwal = (rutin: boolean) => rutin ? "Jadwal Reguler" : "Jadwal Khusus";

function EditRute({ edit, data, tutup, selesai }: {
  edit: Editor; data: Data; tutup: () => void; selesai: () => void;
}) {
  const [hariDipilih, setHari] = useState(edit.mode === "rutin" && edit.asal ? String(edit.asal.hari) : "");
  const [tanggal, setTanggal] = useState(edit.mode === "pengecualian" ? edit.asal?.tanggal ?? "" : "");
  const [tipe, setTipe] = useState(edit.mode === "pengecualian" ? edit.asal?.jenis ?? jenis[0] : "");
  const [catatan, setCatatan] = useState(edit.mode === "pengecualian" ? edit.asal?.keterangan ?? "" : "");
  const [tujuan, setTujuan] = useState<TujuanRute[]>(() => edit.asal?.outlet.length
    ? barisRute(edit.asal) : [{ outlet: "", tiba: "" }]);
  const [sudahValidasi, setSudahValidasi] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const perluOutlet = edit.mode === "rutin" || tipe === "Tambah rute";
  const rutin = edit.mode === "rutin";
  const reguler = !rutin && tanggal ? data.rutin.find((r) => r.hari === hariWib(tanggal)) : undefined;
  const hariIni = hariIniWib();
  const jadwalLain = rutin
    ? data.pengecualian
      .filter((r) => r.jenis === "Tambah rute" && r.tanggal >= hariIni && hariWib(r.tanggal) === Number(hariDipilih))
      .sort((a, b) => a.tanggal.localeCompare(b.tanggal))
      .flatMap((r) => barisRute(r).map((baris) => ({ ...baris, tanggal: formatTanggal(r.tanggal) })))
    : barisRute(reguler);
  const galatBaris = galatTujuanRute(tujuan, jadwalLain, rutin ? "khusus" : "reguler");
  const opsiOutlet = data.lokasi.map(({ id, nama }) => ({ value: id, label: id + " · " + nama }));
  const judul = (edit.asal ? "Ubah " : "Tambah ") + judulJadwal(edit.mode === "rutin").toLowerCase();
  const ubah = (i: number, perubahan: Partial<TujuanRute>) =>
    setTujuan((lama) => lama.map((baris, urut) => urut === i ? { ...baris, ...perubahan } : baris));
  function pindah(i: number, selisih: number) {
    setTujuan((lama) => {
      const baru = lama.slice();
      [baru[i], baru[i + selisih]] = [baru[i + selisih], baru[i]];
      return baru;
    });
  }
  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={!sibuk} className="max-h-[85dvh] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden sm:max-w-lg">
      <DialogHeader className="border-b pb-4 text-left">
        <DialogTitle>{judul}</DialogTitle>
        <DialogDescription>Atur outlet dan batas waktu yang dipakai CheckPoint.</DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 overflow-y-auto">
        {edit.mode === "rutin" ? <div className="grid gap-1">
          <label htmlFor="rute-hari" className="text-sm font-medium">Hari</label>
          <Pilihan id="rute-hari" label="Hari" placeholder="Pilih hari" value={hariDipilih} ubah={setHari}
            disabled={!!edit.asal || sibuk}
            opsi={hari.flatMap((label, i) => edit.asal?.hari === i+1 || !data.rutin.some((r) => r.hari === i+1)
              ? [{ label, value: String(i+1) }] : [])} />
        </div> : <>
          <label htmlFor="tanggal-pengecualian" className="text-sm font-medium">Tanggal</label>
          <PilihTanggal id="tanggal-pengecualian" nilai={tanggal} ubah={setTanggal} disabled={!!edit.asal || sibuk} />
          <Pilihan label="Jenis jadwal khusus" value={tipe} ubah={setTipe} opsi={jenis.map((label) => ({ label, value:label }))} />
          <label className="grid gap-1 text-sm">Keterangan<Textarea maxLength={500} placeholder="Contoh: Tambahkan keterangan rute…" value={catatan} onChange={(e) => setCatatan(e.target.value)} /></label>
        </>}
        {perluOutlet && <>
          {reguler && <p className="text-sm text-muted-foreground">Jadwal reguler tetap berjalan. Isi tujuan tambahan.</p>}
          <div className="grid gap-2 px-3 text-sm font-medium sm:grid-cols-[minmax(0,1fr)_auto]">
            <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2"><span>Outlet</span><span>Jam tiba</span></div>
            <span aria-hidden className="hidden w-26 sm:block" />
          </div>
          {tujuan.map((baris, i) => <div key={i} className="grid min-w-0 gap-2 rounded-lg border p-3 sm:grid-cols-[minmax(0,1fr)_auto]">
            <div className="grid min-w-0 grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2">
              <Pilihan cari label={"Outlet " + (i + 1)} placeholder="Pilih outlet" value={baris.outlet}
                ubah={(outlet) => ubah(i, { outlet })} disabled={sibuk} opsi={opsiOutlet} />
              <PilihJam id={"jam-tiba-" + i} label={"Jam tiba " + (i + 1)} value={baris.tiba}
                ubah={(tiba) => ubah(i, { tiba })} disabled={sibuk}
                deskripsi={sudahValidasi && galatBaris[i] ? "galat-tujuan-" + i : undefined} />
            </div>
            <div className="flex gap-1">
              <Button variant="ghost" size="icon-sm" type="button" aria-label={"Naik " + (i + 1)} disabled={sibuk || i === 0}
                onClick={() => pindah(i, -1)}><ArrowUp aria-hidden /></Button>
              <Button variant="ghost" size="icon-sm" type="button" aria-label={"Turun " + (i + 1)} disabled={sibuk || i === tujuan.length - 1}
                onClick={() => pindah(i, 1)}><ArrowDown aria-hidden /></Button>
              <Button variant="ghost" size="icon-sm" type="button" aria-label={"Hapus tujuan " + (i + 1)} disabled={sibuk || tujuan.length < 2}
                onClick={() => setTujuan((lama) => lama.filter((_, indeks) => indeks !== i))}><Trash2 aria-hidden /></Button>
            </div>
            {sudahValidasi && galatBaris[i] && <p role="alert" id={"galat-tujuan-" + i}
              className="text-sm text-warning-foreground sm:col-span-2">{galatBaris[i]}</p>}
          </div>)}
          <TombolAksi aksi="tambah" disabled={sibuk || tujuan.length >= opsiOutlet.length}
            onClick={() => setTujuan((lama) => [...lama, { outlet: "", tiba: "" }])}>Tambah tujuan</TombolAksi>
        </>}
        {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galat}</p>}
      </div>
      <DialogFooter className="border-t pt-4 max-sm:grid max-sm:grid-cols-2">
        <TombolAksi aksi="batal" onClick={tutup} disabled={sibuk}>Batal</TombolAksi>
        <TombolAksi aksi="simpan" utama disabled={sibuk || (edit.mode === "rutin" ? !hariDipilih : !tanggal)}
          onClick={async () => {
            setSudahValidasi(true); setGalat("");
            if (perluOutlet && galatBaris.some(Boolean)) return;
            setSibuk(true);
            try {
              await rpcLogistik("hrd_simpan_rute", {
                mode: edit.mode, hari: hariDipilih || undefined, tanggal: tanggal || undefined,
                jenis: tipe || undefined, keterangan:catatan,
                outlet: perluOutlet ? tujuan.map((baris) => baris.outlet) : [],
                tiba: perluOutlet ? tujuan.map((baris) => baris.tiba) : [],
              });
              selesai();
            } catch (e) { setGalat(pesanLogistik(e)); }
            finally { setSibuk(false); }
          }}>Simpan</TombolAksi>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}

export default function LayarAturRute() {
  const hasil = useMuatDaftar(ambil);
  const data = hasil.data;
  const [edit, setEdit] = useState<Editor>();
  const [hapus, setHapus] = useState<Editor>();
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState("");
  const [galat, setGalat] = useState("");
  const [tab, setTab] = useState("rutin");
  const rutin = tab === "rutin";
  const [halamanRutin, setHalamanRutin] = useState(1);
  const [halamanKecuali, setHalamanKecuali] = useState(1);
  const buka = (atur: typeof setEdit, nilai: Editor) => { setPesan(""); setGalat(""); atur(nilai); };
  const tindakan = (label: string, item: Editor) => <AksiBaris nama={label} jumlahMaks={2} tindakan={[
    { nama:"Ubah", ikon:ikonAksi.ubah, jalankan: () => buka(setEdit,item) },
    { nama:"Hapus", ikon:ikonAksi.hapus, jalankan: () => buka(setHapus,item) },
  ]} />;
  const rincianTujuan = (r: JamRute, daftarHP = false) => {
    const tujuan = barisRute(r).map(({ outlet, tiba }) => ({
      outlet, tiba, nama: data?.lokasi.find((l) => l.id === outlet)?.nama ?? outlet,
    }));
    const teks = tujuan.map(({ nama, tiba }) => nama + " " + jam(tiba)).join(" · ");
    return <>
      <TeksSel className={(daftarHP && tujuan.length ? "max-sm:hidden " : "") + "max-sm:max-w-40 md:max-w-80 lg:max-w-120"}
        bukaSaatDiketuk>{teks || "—"}</TeksSel>
      {daftarHP && tujuan.length > 0 && <ul role="list" aria-label="Outlet dan batas tiba" className="grid gap-1 sm:hidden">
        {tujuan.map(({ outlet, nama, tiba }) => <li key={outlet} className="flex items-baseline gap-2">
          <TeksSel className="max-w-32" bukaSaatDiketuk>{nama}</TeksSel>
          <span className="whitespace-nowrap font-semibold tabular-nums">{jam(tiba)}</span>
        </li>)}
      </ul>}
    </>;
  };
  const tombolTambah = <TombolAksi aksi="tambah" utama={rutin} disabled={!data || rutin && data.rutin.length === 7}
    onClick={() => buka(setEdit,{mode:rutin ? "rutin" : "pengecualian"})}>
    {"Tambah " + judulJadwal(rutin).toLowerCase()}
  </TombolAksi>;
  return <section data-pagination-dalam-viewport className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <h1 className={judulHalaman}>Atur rute</h1>
    {hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa />}
    {pesan && <p role="status" className="rounded-lg bg-success p-3 text-success-foreground">{pesan}</p>}
    {galat && !hapus && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galat}</p>}
    <Tabs value={tab} onValueChange={setTab} className="min-h-0 flex-1">
      <TabelCK judul={judulJadwal(rutin)}
        kosong={{ judul: "Belum ada " + judulJadwal(rutin).toLowerCase(),
          catatan: rutin ? "Tambah hari untuk menjadwalkan rute." : "Tambah pengecualian untuk tanggal tertentu.", aksi: tombolTambah }}
        kolom={rutin ? ["Hari","Outlet dan batas tiba"] : ["Tanggal","Jenis","Keterangan","Outlet dan batas tiba"]}
        rows={rutin
          ? (data?.rutin ?? []).map((r) => ({ id:String(r.hari), sel:[hari[r.hari-1],rincianTujuan(r, true)], aksi:tindakan(hari[r.hari-1],{mode:"rutin",asal:r}) }))
          : (data?.pengecualian ?? []).map((r) => ({ id:r.tanggal, sel:[formatTanggal(r.tanggal),r.jenis,
            r.keterangan || "—",rincianTujuan(r)], aksi:tindakan(formatTanggal(r.tanggal),{mode:"pengecualian",asal:r}) }))}
        aksi page={rutin ? halamanRutin : halamanKecuali} setPage={rutin ? setHalamanRutin : setHalamanKecuali}
        memuat={!data && hasil.menyegarkan}
        toolbar={tombolTambah}
        tab={{ aktif: tab, navigasi:
          <div className="border-b">
            <TabsList variant="line" aria-label="Daftar rute">
              <TabsTrigger value="rutin">Jadwal Reguler</TabsTrigger>
              <TabsTrigger value="pengecualian">Jadwal Khusus</TabsTrigger>
            </TabsList>
          </div>,
        }} />
    </Tabs>
    {edit && data && <EditRute data={data} edit={edit} tutup={() => setEdit(undefined)} selesai={() => {
      setEdit(undefined); setPesan("Rute tersimpan."); hasil.segarkan();
    }} />}
    {hapus && <DialogHapus open nama={judulJadwal(hapus.mode === "rutin").toLowerCase()}
      identitas={[{ label: hapus.mode === "rutin" ? "Hari" : "Tanggal", value: hapus.mode === "rutin" ? hari[(hapus.asal?.hari ?? 1) - 1] : hapus.asal?.tanggal && formatTanggal(hapus.asal.tanggal) }]}
      deskripsi="Pengaturan ini tidak lagi berlaku untuk jadwal Logistik." sibuk={sibuk} tutup={() => setHapus(undefined)}
      konfirmasi={async () => {
        setSibuk(true); setGalat("");
        try {
          await rpcLogistik("hrd_simpan_rute", { aksi:"hapus", mode:hapus.mode,
            ...(hapus.mode === "rutin" ? { hari:hapus.asal?.hari } : {tanggal:hapus.asal?.tanggal}) });
          setHapus(undefined); setPesan("Rute dihapus."); hasil.segarkan();
        } catch (e) { setGalat(pesanLogistik(e)); }
        finally { setSibuk(false); }
      }}>{galat && <p role="alert" className="text-warning-foreground">{galat}</p>}</DialogHapus>}
  </section>;
}
