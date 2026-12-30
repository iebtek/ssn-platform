"use client";

import { useCallback, useRef, useState } from "react";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@ssn/ui/components/alert-dialog";
import { Button } from "@ssn/ui/components/button";
import { labelOutlet, parseNonNegativeNumber } from "@ssn/domain";
import { Card } from "../../gaya/b/_ui/card";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { KartuCatatan, kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { Isian as Label, KembaliInduk, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { KepalaDetail } from "../../central-kitchen/_bersama/kepala-detail";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { formHalaman } from "../../central-kitchen/_bersama/tabel";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../central-kitchen/_bersama/tabel-dasar";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { hariIni } from "../../central-kitchen/inventori-stok/data";
import { rpcOutlet, type HasilPilihanOutlet } from "../_bersama/data-outlet";
import { alamatTerbuang, rincianGalatBaris, rpcTerbuang, type BarisTerbuang, type DetailTerbuang } from "./data";
import { bersihkanFoto, pathFoto, siapkanFoto, unggahFoto } from "./berkas";
import { FotoTerbuangOutlet } from "./foto";

type IsianBaris = BarisTerbuang & { qtyTeks: string; fotoBaru?: File };
const ambilOutlet = () => rpcOutlet("outlet_pilihan");

export function Formulir({ awal, outletAktif, crew, kembali, selesai }: {
  awal: DetailTerbuang | null; outletAktif: string; crew: boolean;
  kembali: () => void; selesai: (id: string, pesan: string) => void;
}) {
  const { batal, dialog: dialogBatal } = useBatalUbah();
  const [outlet, setOutlet] = useState(awal?.outlet_id ?? (outletAktif === "semua" ? "" : outletAktif));
  const [tanggal, setTanggal] = useState(awal?.tanggal ?? hariIni);
  const [catatan, setCatatan] = useState(awal?.catatan ?? "");
  const [baris, setBaris] = useState<IsianBaris[]>(() => awal?.baris.map((b) => ({ ...b, qtyTeks: String(b.qty) })) ?? []);
  const [dialog, setDialog] = useState<"barang" | "ajukan" | null>(null);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [tersimpan, setTersimpan] = useState<{ id: string; revisi: number; status: string } | null>(
    awal ? { id: awal.id, revisi: awal.revisi, status: awal.status } : null,
  );
  const semula = useRef(JSON.stringify([outlet, tanggal, catatan, baris]));
  const outletList = useMuatDaftar(ambilOutlet);
  const ambilOpsi = useCallback(() => outlet ? rpcTerbuang("outlet_opsi_terbuang", { outlet_id: outlet }) : Promise.resolve([]), [outlet]);
  const opsi = useMuatDaftar(ambilOpsi);
  const [pilihBarang, setPilihBarang] = useState("");
  const pilihanOutlet = ((outletList.data as HasilPilihanOutlet | null)?.pilihan ?? [])
    .filter((o) => o.id !== "00" && o.id !== "HO" && o.status !== "Tutup");
  const pilihan = opsi.data ?? [];
  const dipilih = new Set(baris.map((b) => b.bahan_id));
  const tambah = () => {
    const item = pilihan.find((b) => b.id === pilihBarang);
    if (!item || dipilih.has(item.id)) return;
    const unit = item.satuan[0];
    if (!unit) return;
    setBaris((lama) => [...lama, { id: item.id, bahan_id: item.id, nama: item.nama, satuan_id: unit.id,
      satuan_dasar: item.satuan_dasar, satuan: unit.nama, konversi: unit.faktor, qty: 0, qty_dasar: 0,
      alasan: "", catatan: "", foto_path: null, qtyTeks: "" }]);
    setPilihBarang("");
    setDialog(null);
  };
  const [galatBaris, setGalatBaris] = useState<Record<string, string>>({});
  const ubahBaris = (id: string, patch: Partial<IsianBaris>) => {
    setBaris((lama) => lama.map((b) => b.bahan_id === id ? { ...b, ...patch } : b));
    setGalatBaris((lama) => { const baru = { ...lama }; delete baru[id]; return baru; });
  };
  const gantiOutlet = (tujuanBaru: string) => {
    if (tujuanBaru === outlet) return;
    setOutlet(tujuanBaru);
    setBaris([]);
    setPilihBarang("");
    setGalat("");
    setGalatBaris({});
  };
  const keluar = () => batal(JSON.stringify([outlet, tanggal, catatan, baris]) !== semula.current, kembali);

  async function simpan(draf: boolean) {
    if (sibuk) return;
    if (!outlet) { setGalat("Pilih outlet terlebih dahulu."); return; }
    if (!tanggal) { setGalat("Isi tanggal dokumen."); return; }
    if (!draf && !baris.length) { setGalat("Pilih barang dahulu."); return; }
    if (!draf) {
      const tanpaFoto = baris.filter((b) => !b.fotoBaru && !b.foto_path);
      if (tanpaFoto.length) {
        setGalat("Foto wajib untuk setiap barang.");
        setGalatBaris(Object.fromEntries(tanpaFoto.map((b) => [b.bahan_id, "Foto wajib untuk barang ini."])));
        return;
      }
    }
    setSibuk(true); setGalat(""); setGalatBaris({}); setDialog(null);
    try {
      const dasar = tersimpan ?? (awal ? { id: awal.id, revisi: awal.revisi, status: awal.status } : null);
      const isiBaris = baris.map((b) => {
        const item = pilihan.find((o) => o.id === b.bahan_id);
        const unit = item?.satuan.find((s) => s.id === b.satuan_id) ?? item?.satuan.find((s) => s.nama === b.satuan);
        return {
          bahan_id: b.bahan_id, satuan_id: unit?.id ?? b.satuan_id,
          satuan: unit?.nama ?? b.satuan, satuan_dasar: item?.satuan_dasar ?? b.satuan_dasar,
          konversi: unit?.faktor ?? b.konversi,
          qty: parseNonNegativeNumber(b.qtyTeks) ?? 0, alasan: b.alasan ?? "", catatan: b.catatan ?? "",
        };
      });
      const maak = (statusDraf: boolean, id?: string, revisi?: number, perbaiki = false) => ({
        ...(id ? { id, revisi } : {}), permintaan: crypto.randomUUID(), outlet_id: outlet, tanggal, catatan,
        draf: statusDraf, perbaiki, baris: isiBaris,
      });
      const muatan = maak(draf, dasar?.id, dasar?.revisi, dasar?.status === "Ditolak");
      const adaFotoBaru = baris.some((b) => b.fotoBaru);
      const perluDraf = adaFotoBaru || (!draf && (!dasar || dasar.status === "Ditolak"));
      let hasil = await rpcTerbuang("outlet_simpan_terbuang", perluDraf ? maak(true, dasar?.id, dasar?.revisi, dasar?.status === "Ditolak") : muatan);
      setTersimpan(hasil);
      if (adaFotoBaru) {
        const tujuan = hasil.baris ?? [];
        await Promise.all(baris.filter((b) => b.fotoBaru).map(async (b) => {
          const barisTujuan = tujuan.find((x) => x.bahan_id === b.bahan_id);
          const foto = b.fotoBaru && await siapkanFoto(b.fotoBaru);
          if (!barisTujuan || !foto) throw new Error("Foto " + b.nama + " tidak bisa diproses. Pilih foto lain.");
          await unggahFoto(pathFoto(hasil.id, barisTujuan.id), foto);
        }));
        hasil = await rpcTerbuang("outlet_simpan_terbuang", maak(draf, hasil.id, hasil.revisi));
        setTersimpan(hasil);
      } else if (perluDraf && !draf) {
        hasil = await rpcTerbuang("outlet_simpan_terbuang", maak(false, hasil.id, hasil.revisi));
        setTersimpan(hasil);
      }
      if (hasil.status === "Draf") {
        await bersihkanFoto(hasil.id, (hasil.baris ?? []).flatMap((b) => b.foto_path ? [b.foto_path] : [])).catch(() => undefined);
      }
      selesai(hasil.id, draf ? "Draf disimpan." : "Dokumen diajukan.");
    } catch (error) {
      const rincian = rincianGalatBaris(error);
      if (Object.keys(rincian).length) setGalatBaris(rincian);
      setGalat(error instanceof Error ? error.message : "Dokumen gagal disimpan.");
    }
    finally { setSibuk(false); }
  }

  return <section className={formHalaman + " min-w-0 print:hidden"}>
    <KepalaDetail judul="Stok Terbuang" status="Draf" identitas={awal?.nomor}
      kembali={<KembaliInduk judul={awal ? "Detail Stok Terbuang" : "Stok Terbuang"} href={alamatTerbuang} kembali={keluar} />} />
    {galat && <PesanInduk gagal>{galat}</PesanInduk>}
    <Card className={kartuIsian}><h2 className="font-semibold">Informasi Dokumen</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <Label label="Outlet *">{crew || awal || tersimpan ? labelOutlet(outlet, outletList.data?.pilihan.find((o) => o.id === outlet)?.nama ?? "") :
          <Pilihan label="Outlet" value={outlet} ubah={gantiOutlet} disabled={sibuk || !outletList.data}
            opsi={pilihanOutlet.map((o) => ({ value: o.id, label: labelOutlet(o.id, o.nama) }))} />}</Label>
        <Label label="Tanggal *"><PilihTanggal nilai={tanggal} ubah={setTanggal} disabled={sibuk} /></Label>
      </div>
      {outletList.galat && <GalatMuat galat={outletList.galat} coba={outletList.muat} ulangGalatBiasa />}
    </Card>
    <Card className={kartuIsian + " min-w-0"}><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Barang Terbuang</h2>
      <TombolAksi aksi="tambah" disabled={!outlet || !opsi.data} onClick={() => setDialog("barang")}>Tambah barang</TombolAksi></div>
      {opsi.galat && <GalatMuat galat={opsi.galat} coba={opsi.muat} ulangGalatBiasa />}
      <div className="overflow-x-auto"><Table aria-label="Rincian Barang"><TableHeader><TableRow><TableHead>Barang</TableHead><TableHead>Satuan</TableHead><TableHead>Jumlah</TableHead><TableHead>Alasan</TableHead><TableHead>Catatan</TableHead><TableHead>Foto</TableHead><TableHead>Aksi</TableHead></TableRow></TableHeader><TableBody>
        {baris.map((b) => { const item = pilihan.find((o) => o.id === b.bahan_id); return <TableRow key={b.bahan_id}>
          <TableCell className="font-medium">{b.nama}{item?.sku && <span className="block text-xs text-muted-foreground">SKU {item.sku}</span>}{galatBaris[b.bahan_id] && <p role="alert" className="text-sm font-normal text-destructive">{galatBaris[b.bahan_id]}</p>}</TableCell>
          <TableCell><Pilihan label={`Satuan ${b.nama}`} value={b.satuan} disabled={sibuk || !item?.satuan.length} ubah={(s) => { const u = item?.satuan.find((x) => x.nama === s); if (u) ubahBaris(b.bahan_id, { satuan_id: u.id, satuan: u.nama, konversi: u.faktor }); }} opsi={(item?.satuan.length ? item.satuan : [{ id: b.satuan_id, nama: b.satuan, faktor: b.konversi }]).map((s) => ({ value: s.nama, label: s.nama }))} /></TableCell>
          <TableCell><InputAngka aria-label={`Jumlah ${b.nama}`} value={b.qtyTeks} ubah={(qtyTeks) => ubahBaris(b.bahan_id, { qtyTeks })} /></TableCell>
          <TableCell><input aria-label={`Alasan ${b.nama}`} className="h-9 w-40 rounded-md border bg-background px-2" value={b.alasan ?? ""} onChange={(e) => ubahBaris(b.bahan_id, { alasan: e.target.value })} /></TableCell>
          <TableCell><input aria-label={`Catatan ${b.nama}`} className="h-9 w-40 rounded-md border bg-background px-2" value={b.catatan ?? ""} onChange={(e) => ubahBaris(b.bahan_id, { catatan: e.target.value })} /></TableCell>
          <TableCell><FotoTerbuangOutlet nama={b.nama} file={b.fotoBaru} path={b.foto_path} pilih={(foto) => ubahBaris(b.bahan_id, { fotoBaru: foto })} sibuk={sibuk} /></TableCell>
          <TableCell><Button type="button" variant="ghost" size="icon" aria-label={`Hapus ${b.nama}`} onClick={() => setBaris((lama) => lama.filter((x) => x.bahan_id !== b.bahan_id))}>×</Button></TableCell>
        </TableRow>; })}
        {!baris.length && <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">Pilih barang untuk mulai mencatat stok terbuang.</TableCell></TableRow>}
      </TableBody></Table></div>
    </Card>
    <KartuCatatan value={catatan} onChange={(e) => setCatatan(e.target.value)} disabled={sibuk} />
    <BilahAksi label="Tombol bawah" sekunder={[{ aksi: "batal", label: "Batal", disabled: sibuk, jalankan: keluar }, { aksi: "draf", label: "Simpan Draf", disabled: sibuk, jalankan: () => void simpan(true) }]} utama={<TombolAksi aksi="simpan" utama disabled={sibuk} onClick={() => setDialog("ajukan")}>Ajukan</TombolAksi>} />
    {dialogBatal}
    <AlertDialog open={dialog === "barang"} onOpenChange={(buka) => !buka && setDialog(null)}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Tambah barang</AlertDialogTitle><AlertDialogDescription>Pilih bahan aktif yang berlaku di outlet.</AlertDialogDescription></AlertDialogHeader><Pilihan label="Barang" value={pilihBarang} ubah={setPilihBarang} cari opsi={pilihan.filter((b) => !dipilih.has(b.id)).map((b) => ({ value: b.id, label: `${b.nama} · ${b.sku}` }))} /><AlertDialogFooter><AlertDialogCancel>Batal</AlertDialogCancel><Button disabled={!pilihBarang} onClick={tambah}>Tambah</Button></AlertDialogFooter></AlertDialogContent></AlertDialog>
    <AlertDialog open={dialog === "ajukan"} onOpenChange={(buka) => !buka && setDialog(null)}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Ajukan dokumen?</AlertDialogTitle><AlertDialogDescription>Stok belum berkurang. Saldo akan diperiksa lagi saat Purchasing, Manager, atau Owner menyetujui pada tanggal dokumen.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={sibuk}>Batal</AlertDialogCancel><Button disabled={sibuk} onClick={() => void simpan(false)}>Ajukan</Button></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </section>;
}
