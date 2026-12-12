"use client";

import { useState } from "react";
import { Input } from "@ssn/ui/components/input";
import { Tabs, TabsList, TabsTrigger } from "@ssn/ui/components/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { DialogHapus } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { TabelCK, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { pesanLogistik, rpcLogistik } from "../checkpoint/rpc";

const hari = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
const jenis = ["Tidak jalan", "Diganti", "Tambah rute"];
const jam = (nilai?: string | null) => nilai?.slice(0, 5).replace(":", ".") || "—";
type Lokasi = { id: string; nama: string };
type JamRute = { outlet: string[]; berangkat: string | null; tiba: string[] };
type HariRute = JamRute & { hari: number };
type Pengecualian = JamRute & { tanggal: string; jenis: string; keterangan: string };
type Data = { rutin: HariRute[]; pengecualian: Pengecualian[]; lokasi: Lokasi[] };
type Editor = { mode: "rutin"; asal?: HariRute } | { mode: "pengecualian"; asal?: Pengecualian };
const ambil = () => rpcLogistik<Data>("hrd_atur_rute");

function EditRute({ edit, data, tutup, selesai }: {
  edit: Editor; data: Data; tutup: () => void; selesai: () => void;
}) {
  const [hariDipilih, setHari] = useState(edit.mode === "rutin" && edit.asal ? String(edit.asal.hari) : "");
  const [tanggal, setTanggal] = useState(edit.mode === "pengecualian" ? edit.asal?.tanggal ?? "" : "");
  const [tipe, setTipe] = useState(edit.mode === "pengecualian" ? edit.asal?.jenis ?? jenis[0] : "");
  const [catatan, setCatatan] = useState(edit.mode === "pengecualian" ? edit.asal?.keterangan ?? "" : "");
  const [outlet, setOutlet] = useState(edit.asal?.outlet ?? []);
  const [berangkat, setBerangkat] = useState(edit.asal?.berangkat?.slice(0,5) ?? "");
  const [tiba, setTiba] = useState(Array.from({ length: 5 }, (_, i) => edit.asal?.tiba[i]?.slice(0,5) ?? ""));
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const perluOutlet = edit.mode === "rutin" || tipe === "Tambah rute";
  const hariTanggal = tanggal ? (new Date(tanggal + "T00:00:00Z").getUTCDay() || 7) : 0;
  const perluJam = edit.mode === "rutin" || (tipe === "Tambah rute" && !data.rutin.some((r) => r.hari === hariTanggal));
  const judul = (edit.asal ? "Ubah " : "Tambah ") + (edit.mode === "rutin" ? "hari rute" : "pengecualian");
  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={false} className="max-h-[85dvh] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden">
      <DialogHeader className="border-b pb-4 text-left">
        <DialogTitle>{judul}</DialogTitle>
        <DialogDescription>Atur outlet dan batas waktu yang dipakai CheckPoint.</DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 overflow-y-auto">
        {edit.mode === "rutin" ? <Pilihan label="Hari rute" placeholder="Pilih hari" value={hariDipilih} ubah={setHari}
          disabled={!!edit.asal || sibuk}
          opsi={hari.flatMap((label, i) => edit.asal?.hari === i+1 || !data.rutin.some((r) => r.hari === i+1)
            ? [{ label, value: String(i+1) }] : [])} /> : <>
          <label htmlFor="tanggal-pengecualian" className="text-sm font-medium">Tanggal</label>
          <PilihTanggal id="tanggal-pengecualian" nilai={tanggal} ubah={setTanggal} disabled={!!edit.asal || sibuk} />
          <Pilihan label="Jenis pengecualian" value={tipe} ubah={setTipe} opsi={jenis.map((label) => ({ label, value:label }))} />
          <label className="grid gap-1 text-sm">Keterangan<Textarea maxLength={500} value={catatan} onChange={(e) => setCatatan(e.target.value)} /></label>
        </>}
        {perluOutlet && <fieldset className="grid grid-cols-2 gap-2" disabled={sibuk}>
          <legend className="mb-2 text-sm font-medium">Outlet</legend>
          {data.lokasi.map(({id,nama}) => <label className="flex items-center gap-2 text-sm" key={id}>
            <input type="checkbox" className="size-4 accent-foreground" checked={outlet.includes(id)} onChange={(e) =>
              setOutlet((lama) => e.target.checked ? [...lama,id] : lama.filter((x) => x !== id))} />{id} · {nama}
          </label>)}
        </fieldset>}
        {perluJam && <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 text-sm">Batas berangkat<Input type="time" value={berangkat} onChange={(e) => setBerangkat(e.target.value)} /></label>
          {tiba.map((nilai,i) => <label key={i} className="grid gap-1 text-sm">Tiba {i+1}
            <Input type="time" value={nilai} onChange={(e) => setTiba((lama) => lama.map((v,j) => j === i ? e.target.value : v))} />
          </label>)}
        </div>}
        {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galat}</p>}
      </div>
      <DialogFooter className="border-t pt-4 max-sm:grid max-sm:grid-cols-2">
        <TombolAksi aksi="batal" onClick={tutup} disabled={sibuk}>Batal</TombolAksi>
        <TombolAksi aksi="simpan" utama disabled={sibuk || (edit.mode === "rutin" ? !hariDipilih : !tanggal) ||
          (perluOutlet && !outlet.length) || (perluJam && (!berangkat || !tiba[0]))}
          onClick={async () => {
            setSibuk(true); setGalat("");
            try {
              await rpcLogistik("hrd_simpan_rute", {
                mode: edit.mode, hari: hariDipilih || undefined, tanggal: tanggal || undefined,
                jenis: tipe || undefined, keterangan:catatan, outlet, berangkat, tiba: tiba.filter(Boolean),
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
  const tombolTambah = <TombolAksi aksi="tambah" disabled={!data || rutin && data.rutin.length === 7}
    onClick={() => buka(setEdit,{mode:rutin ? "rutin" : "pengecualian"})}>
    {rutin ? "Tambah hari" : "Tambah pengecualian"}
  </TombolAksi>;
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <h1 className={judulHalaman}>Atur rute</h1>
    {hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa />}
    {pesan && <p role="status" className="rounded-lg bg-success p-3 text-success-foreground">{pesan}</p>}
    {galat && !hapus && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galat}</p>}
    <Tabs value={tab} onValueChange={setTab} className="min-h-0 flex-1">
      <TabelCK judul={rutin ? "Hari rute" : "Pengecualian rute"}
        kosong={{ judul: rutin ? "Belum ada hari rute" : "Belum ada pengecualian rute",
          catatan: rutin ? "Tambah hari untuk menjadwalkan rute." : "Tambah pengecualian untuk tanggal tertentu.", aksi: tombolTambah }}
        kolom={rutin ? ["Hari","Outlet","Batas berangkat","Tiba 1","Tiba 2","Tiba 3","Tiba 4","Tiba 5"] : ["Tanggal","Jenis","Keterangan"]}
        rows={rutin
          ? (data?.rutin ?? []).map((r) => ({ id:String(r.hari), sel:[hari[r.hari-1],r.outlet.join(", "),jam(r.berangkat),
            ...Array.from({ length:5 },(_,i) => jam(r.tiba[i]))], aksi:tindakan(hari[r.hari-1],{mode:"rutin",asal:r}) }))
          : (data?.pengecualian ?? []).map((r) => ({ id:r.tanggal, sel:[formatTanggal(r.tanggal),r.jenis,
            [r.keterangan,r.jenis === "Tambah rute" ? "Outlet " + r.outlet.join(", ") + (r.berangkat ? " · " + jam(r.berangkat) : "") : ""]
              .filter(Boolean).join(" · ") || "—"], aksi:tindakan(formatTanggal(r.tanggal),{mode:"pengecualian",asal:r}) }))}
        aksi page={rutin ? halamanRutin : halamanKecuali} setPage={rutin ? setHalamanRutin : setHalamanKecuali}
        memuat={!data && hasil.menyegarkan}
        toolbar={tombolTambah}
        tab={{ aktif: tab, navigasi:
          <div className="border-b">
            <TabsList variant="line" aria-label="Daftar rute">
              <TabsTrigger value="rutin">Hari rute</TabsTrigger>
              <TabsTrigger value="pengecualian">Pengecualian rute</TabsTrigger>
            </TabsList>
          </div>,
        }} />
    </Tabs>
    {edit && data && <EditRute data={data} edit={edit} tutup={() => setEdit(undefined)} selesai={() => {
      setEdit(undefined); setPesan("Rute tersimpan."); hasil.segarkan();
    }} />}
    {hapus && <DialogHapus open nama={hapus.mode === "rutin" ? "hari rute" : "pengecualian rute"} deskripsi="Pengaturan ini tidak lagi berlaku untuk jadwal Logistik." sibuk={sibuk} tutup={() => setHapus(undefined)}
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
