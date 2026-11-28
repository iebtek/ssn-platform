"use client";

import { useState } from "react";
import { Ban, Eye, Pencil, Plus, Printer, Save, Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@ssn/ui/components/alert-dialog";
import { Card } from "../../gaya/b/_ui/card";
import { Input } from "../../gaya/b/_ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../gaya/b/_ui/dialog";
import { AksiBaris } from "../_bersama/aksi-baris";
import { ProductFilter } from "../_bersama/filter";
import { KepalaDetail, nomorOtomatis } from "../_bersama/kepala-detail";
import { KartuCatatan, kartuIsian, latarIsian } from "../_bersama/kartu-catatan";
import { formatNumber, formatRupiah, formatTanggal } from "../_bersama/isian";
import { Pilihan } from "../_bersama/pilihan";
import { PilihTanggal } from "../_bersama/pilih-tanggal";
import { RentangTanggal, type Periode } from "../_bersama/rentang-tanggal";
import { RiwayatStatus, Status } from "../_bersama/status";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksSel } from "../_bersama/tabel-dasar";
import { formHalaman, judulHalaman, ringkasanKelas, TabelCK, tombolUtamaHP } from "../_bersama/tabel";
import { hariIni } from "../_bersama/tanggal-ck";
import { usePagingDetail } from "../_bersama/paging-detail";
import { Angka } from "../bahan-baku/angka";
import { Kembali } from "../daftar-stok/tampilan";
import { CetakNota } from "./cetak";
import { angka, barang, cekStok, notaContoh, outlet, katalogOutlet, subtotal, total, type Baris, type Barang, type Nota } from "./contoh";

const judul = "Penjualan ke Outlet";
const alamat = "/central-kitchen/penjualan-ke-outlet/";
const beku = "sticky left-0 z-[1]";
const labelPrototipe = <p className="w-fit rounded-full bg-muted px-2 py-1 text-xs text-muted-foreground">Prototipe · data contoh, belum tersimpan</p>;
const statusNota = ["Draf", "Tersimpan", "Void"];
type Aksi = "final" | "hapus" | "void" | "cetak";

function PilihBarang({ nilai, tutup, terapkan }: {
  nilai: Baris["barang"][]; tutup: () => void; terapkan: (pilihan: Baris["barang"][]) => void;
}) {
  const [pilihan, pilih] = useState(nilai);
  const [cari, setCari] = useState("");
  const hasil = katalogOutlet.filter((p) => p.nama.toLowerCase().includes(cari.trim().toLowerCase()));
  return (
    <Dialog open onOpenChange={(buka) => { if (!buka) tutup(); }}>
      <DialogContent className="max-h-[85dvh] max-w-xl min-w-0">
        <DialogTitle>Atur Barang</DialogTitle>
        <DialogDescription>Pilih barang yang akan dijual.</DialogDescription>
        <Input type="search" aria-label="Cari barang untuk dijual" placeholder="Cari barang untuk dijual…" value={cari} onChange={(e) => setCari(e.target.value)} />
        <div className="max-h-[40dvh] min-w-0 overflow-auto rounded-lg border">
          <Table aria-label="Pilihan barang">
            <TableHeader className="sticky top-0 bg-muted"><TableRow>
              <TableHead scope="col">Pilih</TableHead><TableHead scope="col">Barang</TableHead><TableHead scope="col">Satuan</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {hasil.map((p) => <TableRow key={p.id}>
                <TableCell><input type="checkbox" aria-label={p.nama} checked={pilihan.includes(p.id)}
                  onChange={(e) => pilih(e.target.checked ? [...pilihan, p.id] : pilihan.filter((id) => id !== p.id))} /></TableCell>
                <TableCell><TeksSel className="block">{p.nama}</TeksSel><span className="block text-xs text-muted-foreground">{p.jenis}</span></TableCell>
                <TableCell>{p.satuan}</TableCell>
              </TableRow>)}
              {!hasil.length && <TableRow><TableCell colSpan={3}>Tidak ada barang yang cocok.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm">{formatNumber(pilihan.length)} dipilih</span>
          <div className="flex gap-2"><Button variant="outline" onClick={tutup}>Batal</Button><Button onClick={() => terapkan(pilihan)}>Terapkan</Button></div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Rincian({ nota, edit, tambah, ubah, hapus, minus }: {
  nota: Nota; edit: boolean; tambah: () => void; ubah: (id: Barang["id"], nilai: Partial<Baris>) => void;
  hapus: (id: Barang["id"]) => void; minus: ReturnType<typeof cekStok>;
}) {
  const [cari, setCari] = useState("");
  const baris = nota.baris.filter((r) => edit || barang(r.barang).nama.toLowerCase().includes(cari.trim().toLowerCase()));
  const paging = usePagingDetail(baris);
  const kolom = ["Barang", "Jumlah", "Satuan", "Harga satuan", "Subtotal", ...(edit ? ["Aksi"] : [])];
  return (
    <Card className={kartuIsian}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Barang Dijual</h2>
        {edit && <Button variant="outline" onClick={tambah}><Plus />Atur Barang</Button>}
      </div>
      {!edit && <Input type="search" aria-label="Cari barang dijual" placeholder="Cari barang…" value={cari} onChange={(e) => setCari(e.target.value)} />}
      <div className="min-w-0 overflow-hidden rounded-lg border">
        <Table aria-label="Barang Dijual" tabIndex={0}>
          <TableHeader className="bg-muted"><TableRow>
            {kolom.map((k, i) => <TableHead scope="col" key={k} angka={i === 3 || i === 4} className={i === 0 ? beku + " bg-muted" : undefined}>{k}</TableHead>)}
          </TableRow></TableHeader>
          <TableBody>
            {(edit ? baris : paging.baris).map((r) => {
              const p = barang(r.barang);
              const gagal = minus.find((e) => e.item.id === p.id);
              return <TableRow key={p.id}>
                <TableCell className={beku + " bg-background"}>
                  <div className="w-28 lg:w-52">
                    <TeksSel className="block font-medium">{p.nama}</TeksSel>
                    {gagal && <p className="mt-1 border-l-2 border-destructive pl-2 text-xs whitespace-normal wrap-anywhere">
                      {formatTanggal(gagal.tanggal)} · tersedia {formatNumber(gagal.jumlah)} {p.satuan}, diminta {formatNumber(gagal.diminta)} {p.satuan}.
                    </p>}
                  </div>
                </TableCell>
                <TableCell>{edit ? <div className="w-20">
                  <label className="sr-only" htmlFor={"jumlah-" + p.id}>Jumlah {p.nama}</label>
                  <Angka id={"jumlah-" + p.id} value={r.jumlah} ubah={(jumlah) => ubah(p.id, { jumlah })} />
                </div> : r.jumlah ? formatNumber(angka(r.jumlah) ?? 0) : "—"}</TableCell>
                <TableCell>{p.satuan}</TableCell>
                <TableCell angka>{edit ? <div className="ml-auto w-28 [&_input]:text-right">
                  <label className="sr-only" htmlFor={"harga-" + p.id}>Harga satuan {p.nama}</label>
                  <Angka id={"harga-" + p.id} uang value={r.harga} ubah={(harga) => ubah(p.id, { harga })} />
                </div> : r.harga ? formatRupiah(angka(r.harga) ?? 0) : "—"}</TableCell>
                <TableCell angka>{formatRupiah(subtotal(r))}</TableCell>
                {edit && <TableCell><Button variant="ghost" size="icon" aria-label={"Hapus " + p.nama} onClick={() => hapus(p.id)}><Trash2 className="text-destructive" /></Button></TableCell>}
              </TableRow>;
            })}
            {!baris.length && <TableRow><TableCell colSpan={kolom.length} className="h-24 text-center">{edit ? "Belum ada barang. Pilih lewat Atur Barang." : "Tidak ada barang yang cocok."}</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
      {!edit && paging.paging}
    </Card>
  );
}

export default function Penjualan() {
  const [hari] = useState(hariIni);
  const [daftar, setDaftar] = useState(() => notaContoh(hari));
  const [nomor, setNomor] = useState(2);
  const [nota, setNota] = useState<Nota>();
  const [edit, setEdit] = useState(false);
  const [cari, setCari] = useState("");
  const [filter, setFilter] = useState<string[]>([]);
  const [periode, setPeriode] = useState<Periode>(["", ""]);
  const [page, setPage] = useState(1);
  const [pilih, setPilih] = useState(false);
  const [aksi, setAksi] = useState<Aksi>();
  const [alasan, setAlasan] = useState("");
  const [pesan, setPesan] = useState("");
  const [galat, setGalat] = useState("");
  const [minus, setMinus] = useState<ReturnType<typeof cekStok>>([]);

  function buka(berikut?: Nota, ubah = false) {
    setNota(berikut);
    setEdit(ubah);
    setPesan("");
    setGalat("");
    setMinus([]);
  }
  function ubah(patch: Partial<Nota>) {
    setNota((lama) => lama && { ...lama, ...patch });
    if (minus.length) {
      setMinus([]);
      setGalat("");
    }
  }
  function simpan(draf: boolean) {
    if (!nota) return;
    const stokKurang = draf ? [] : cekStok(nota, daftar, hari);
    const barisSalah = nota.baris.some((r) => !angka(r.jumlah) || angka(r.harga) === undefined);
    if (!nota.tanggal || !nota.outlet || (!draf && (!nota.baris.length || barisSalah))) {
      setGalat(!nota.tanggal || !nota.outlet ? "Isi tanggal dan pilih Outlet." : "Pilih barang dan isi jumlah serta harga pada setiap baris.");
      return;
    }
    if (stokKurang.length) {
      setMinus(stokKurang);
      setGalat("Transaksi ini akan membuat stok minus. " + stokKurang.map(({ item, tanggal, jumlah, diminta }) =>
        item.nama + " · " + formatTanggal(tanggal) + " tersedia " + formatNumber(jumlah) + " " + item.satuan + ", diminta " + formatNumber(diminta) + " " + item.satuan + ".").join(" "));
      return;
    }
    const id = nota.nomor || "PJ-CONTOH-" + String(nomor).padStart(3, "0");
    if (!nota.nomor) setNomor(nomor + 1);
    const status = draf ? "Draf" : "Tersimpan";
    const doc: Nota = {
      ...nota, nomor: id, status,
      riwayat: [...nota.riwayat, { id: nota.riwayat.length + 1, status, waktu: new Date().toISOString() }],
    };
    setDaftar((lama) => [doc, ...lama.filter((d) => d.nomor !== id)]);
    buka(doc);
    setPesan(id + (draf ? " tersimpan sebagai draf." : " tersimpan."));
  }
  function jalankan() {
    if (!nota) return;
    setAksi(undefined);
    setGalat("");
    setMinus([]);
    if (aksi === "final") simpan(false);
    if (aksi === "hapus") {
      setDaftar((lama) => lama.filter((d) => d.nomor !== nota.nomor));
      buka();
      setPesan(nota.nomor + " dihapus.");
    }
    if (aksi === "void") {
      const berikut: Nota = {
        ...nota, status: "Void",
        riwayat: [...nota.riwayat, { id: nota.riwayat.length + 1, status: "Void", waktu: new Date().toISOString(), catatan: alasan.trim() }],
      };
      setDaftar((lama) => lama.map((d) => d.nomor === berikut.nomor ? berikut : d));
      buka(berikut);
      setPesan(nota.nomor + " dibatalkan.");
    }
    if (aksi === "cetak") window.print();
  }
  const umpan = galat ? <p role="alert" className="rounded-lg border border-destructive bg-destructive/10 p-3">{galat}</p>
    : pesan ? <p role="status" className="rounded-lg bg-success p-3 text-success-foreground">{pesan}</p> : null;

  return nota ? (
    <section className={formHalaman}>
      {labelPrototipe}
      <KepalaDetail judul={judul} status={nota.status} identitas={nota.nomor || nomorOtomatis} kembali={
        <Kembali href={alamat} asal={edit && nota.nomor ? "Detail Penjualan" : judul}
          buka={() => buka(edit && nota.nomor ? daftar.find((d) => d.nomor === nota.nomor) : undefined)} />
      } />
      {umpan}
      <Card className={kartuIsian}>
        <h2 className="font-semibold">Informasi Dokumen</h2>
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          <label className="grid gap-2 text-sm" htmlFor="p8c-outlet">Outlet
            <Pilihan id="p8c-outlet" value={nota.outlet} ubah={(outlet) => ubah({ outlet })} disabled={!edit}
              opsi={outlet.map((nama) => ({ value: nama, label: nama }))} placeholder="Pilih outlet" />
          </label>
          <label className="grid gap-2 text-sm" htmlFor="p8c-tanggal">Tanggal
            <PilihTanggal id="p8c-tanggal" nilai={nota.tanggal} ubah={(tanggal) => ubah({ tanggal })} disabled={!edit} />
          </label>
          <label className="grid gap-2 text-sm">Nomor dokumen<Input className={latarIsian} value={nota.nomor} placeholder={nomorOtomatis} disabled /></label>
        </div>
      </Card>
      <Rincian key={nota.nomor + Number(edit)} nota={nota} edit={edit} minus={minus} tambah={() => setPilih(true)}
        ubah={(id, patch) => ubah({ baris: nota.baris.map((r) => r.barang === id ? { ...r, ...patch } : r) })}
        hapus={(id) => ubah({ baris: nota.baris.filter((r) => r.barang !== id) })} />
      {!edit && <Card className={kartuIsian}><RiwayatStatus baris={nota.riwayat} /></Card>}
      <KartuCatatan bacaSaja={!edit} value={nota.catatan} onChange={(e) => ubah({ catatan: e.target.value })} />
      <section className={ringkasanKelas} aria-label="Ringkasan">
        <p className="flex items-center justify-between gap-4 text-sm">Total <strong className="text-lg tabular-nums">{formatRupiah(total(nota))}</strong></p>
        <div className="grid grid-cols-2 gap-2 md:flex md:justify-end">
          {edit ? <>
            <Button variant="outline" className={tombolUtamaHP} onClick={() => simpan(true)}>Simpan Draf</Button>
            <Button className={tombolUtamaHP + " max-md:col-start-2"} onClick={() => setAksi("final")}>Simpan Final</Button>
          </> : nota.status === "Draf" ? <>
            <Button variant="outline" onClick={() => setAksi("hapus")}>Hapus</Button>
            <Button variant="outline" onClick={() => buka(nota, true)}>Ubah</Button>
            <Button className={tombolUtamaHP + " max-md:col-start-2"} onClick={() => setAksi("final")}>Simpan Final</Button>
          </> : nota.status === "Tersimpan" ? <>
            <Button variant="outline" onClick={() => { setAlasan(""); setAksi("void"); }}>Void</Button>
            <Button variant="outline" onClick={() => setAksi("cetak")}><Printer />Cetak</Button>
          </> : null}
        </div>
      </section>
      {pilih && <PilihBarang nilai={nota.baris.map((r) => r.barang)} tutup={() => setPilih(false)} terapkan={(daftar) => {
        ubah({ baris: daftar.map((id) => nota.baris.find((r) => r.barang === id) ?? {
          barang: id, jumlah: "", harga: barang(id).harga === null ? "" : String(barang(id).harga),
        }) });
        setPilih(false);
      }} />}
      <AlertDialog open={!!aksi} onOpenChange={(buka) => { if (!buka) setAksi(undefined); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{aksi === "void" ? "Void dokumen" : aksi === "hapus" ? "Hapus draf" : aksi === "cetak" ? "Cetak nota / surat jalan" : "Simpan Penjualan ke Outlet"}</AlertDialogTitle>
            <AlertDialogDescription>{aksi === "void" ? "Pembatalan dicatat di riwayat dan mengembalikan stok contoh."
              : aksi === "hapus" ? "Draf ini akan dihapus permanen."
              : aksi === "cetak" ? "Buka dialog cetak untuk nota ini."
              : "Dokumen final disimpan dan tidak bisa diubah lagi."}</AlertDialogDescription>
          </AlertDialogHeader>
          {aksi === "void" && <label className="grid gap-2 text-sm">Alasan Void<Input value={alasan} onChange={(e) => setAlasan(e.target.value)} /></label>}
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction disabled={aksi === "void" && !alasan.trim()} onClick={jalankan}>
              {aksi === "void" ? "Void dokumen" : aksi === "hapus" ? "Ya, hapus" : aksi === "cetak" ? "Ya, Lanjutkan" : "Ya, Simpan"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {!edit && nota.status === "Tersimpan" && <CetakNota nota={nota} />}
    </section>
  ) : (
    <section className="flex min-w-0 flex-col gap-4">
      {labelPrototipe}
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div><h1 className={judulHalaman}>{judul}</h1><p className="text-muted-foreground">Riwayat penjualan barang CK</p></div>
        <Button className={tombolUtamaHP} onClick={() => buka({
          nomor: "", outlet: "", tanggal: hari, baris: [], catatan: "", status: "Draf", riwayat: [],
        }, true)}><Plus />Buat dokumen</Button>
      </header>
      {umpan}
      <TabelCK judul={judul} aksi page={page} setPage={setPage} kolom={["Nomor", "Tanggal", "Outlet", "Status", "Total"]} kolomAngka={["Total"]}
        cari={<Input type="search" aria-label="Cari penjualan" placeholder="Cari nomor atau outlet…" value={cari} onChange={(e) => { setCari(e.target.value); setPage(1); }} />}
        toolbar={<>
          <RentangTanggal nilai={periode} semuaTanggal ubah={(awal, akhir) => { setPeriode([awal, akhir]); setPage(1); }} />
          <ProductFilter label="Status" selected={filter} values={statusNota} onChange={(nilai) => { setFilter(nilai); setPage(1); }} />
        </>}
        rows={daftar.filter((d) => (!filter.length || filter.includes(d.status)) &&
          (!periode[0] || d.tanggal >= periode[0]) && (!periode[1] || d.tanggal <= periode[1]) &&
          (d.nomor + " " + d.outlet).toLowerCase().includes(cari.trim().toLowerCase())).map((d) => {
          const detail = { nama: "Lihat detail", ikon: Eye, jalankan: () => buka(d) };
          return {
            id: d.nomor, sel: [d.nomor, formatTanggal(d.tanggal), d.outlet, <Status key="status" nilai={d.status} />, formatRupiah(total(d))],
            aksi: <AksiBaris nama={d.nomor} jumlahMaks={4} tindakan={d.status === "Draf" ? [
              detail,
              { nama: "Hapus", ikon: Trash2, jalankan: () => { buka(d); setAksi("hapus"); } },
              { nama: "Ubah", ikon: Pencil, jalankan: () => buka(d, true) },
              { nama: "Simpan Final", ikon: Save, jalankan: () => { buka(d); setAksi("final"); } },
            ] : d.status === "Tersimpan" ? [
              detail,
              { nama: "Void", ikon: Ban, jalankan: () => { buka(d); setAlasan(""); setAksi("void"); } },
              { nama: "Cetak", ikon: Printer, jalankan: () => { buka(d); setAksi("cetak"); } },
            ] : [detail]} />,
          };
        })} />
    </section>
  );
}
