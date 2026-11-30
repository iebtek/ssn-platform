"use client";

import { KartuBarangHP, LabelBarangHP } from "../_bersama/kartu-barang-hp";

import { DialogHapus, DialogVoid } from "../_bersama/dialog-konfirmasi";

import { useCallback, useState } from "react";
import { useJejakDetail } from "../../_kerangka/workspace-shell";
import { useAkses } from "../../masuk/sesi";
import { bolehUbahHargaBaris, hargaAwalPenjualan, siapkanPenjualan } from "@ssn/domain";
import { labelPeran } from "@ssn/domain/peran";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Ban, Eye, Pencil, Plus, Printer, Save, Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { cn } from "@ssn/ui/utils";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@ssn/ui/components/alert-dialog";
import { Card } from "../../gaya/b/_ui/card";
import { Input } from "../../gaya/b/_ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../gaya/b/_ui/dialog";
import { AksiBaris } from "../_bersama/aksi-baris";
import { GalatMuat, useMuatDaftar } from "../_bersama/muat";
import { daftarPembeli } from "../data-pembeli/data";
import { ProductFilter } from "../_bersama/filter";
import { JudulKelompok } from "../_bersama/kelompok-tabel";
import { TindakanCetak } from "../_bersama/kirim-wa";
import { KepalaDetail, nomorOtomatis } from "../_bersama/kepala-detail";
import { kartuIsian, latarIsian } from "../_bersama/kartu-catatan";
import { formatNumber, formatRupiah } from "../_bersama/isian";
import { Pilihan } from "../_bersama/pilihan";
import { PilihTanggal } from "../_bersama/pilih-tanggal";
import { RentangTanggal, type Periode } from "../_bersama/rentang-tanggal";
import { RiwayatStatus, Status } from "../_bersama/status";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksSel } from "../_bersama/tabel-dasar";
import { formHalaman, judulHalaman, ringkasanKelas, TabelCK, tombolUtamaHP } from "../_bersama/tabel";
import { hariIni } from "../_bersama/tanggal-ck";
import { usePagingDetail } from "../_bersama/paging-detail";
import { Angka } from "../bahan-baku/angka";
import { Kembali } from "../inventori-stok/tampilan";
import { CetakNota } from "./cetak";
import { angka, barangBaris, barangJual, hargaManual, cekStok, jenisBarang, kategoriBarang, katalogJual, kelompokJual, stokTersedia, subtotal, total, type BahanOutlet, type Baris, type Barang, type Nota } from "./contoh";

import { hargaJual, simpanDaftarNota, useBahanOutlet, usePenjualanContoh } from "./sesi";

const judul = "Penjualan";
const alamat = "/central-kitchen/penjualan-ke-outlet/";
const merah = "text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]";
const beku = "sticky left-0 z-[1]";
const tandaPrototipe = <p className="w-fit rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
  Prototipe · transaksi belum tersimpan di database
</p>;
const statusNota = ["Draf", "Final", "Void"];
type Aksi = "final" | "hapus" | "void" | "cetak";

function PilihBarang({ nilai, tutup, terapkan, daftar, harga, katalog }: {
  katalog: ReturnType<typeof useBahanOutlet>;
  daftar: Nota[]; harga: ReturnType<typeof usePenjualanContoh>["harga"];
  nilai: Baris["barang"][]; tutup: () => void; terapkan: (pilihan: Baris["barang"][]) => void;
}) {
  const [pilihan, pilih] = useState(nilai);
  const [cari, setCari] = useState("");
  const [jenis, setJenis] = useState<string[]>([]);
  const [kategori, setKategori] = useState<string[]>([]);
  const hasil = kelompokJual(cari, jenis, kategori, katalog.data);
  return (
    <Dialog open onOpenChange={(buka) => { if (!buka) tutup(); }}>
      <DialogContent className="max-h-[85dvh] min-w-0 sm:max-w-[620px]">
        <DialogTitle>Atur Barang</DialogTitle>
        <DialogDescription className="sr-only">Pilih barang yang akan dijual.</DialogDescription>
        <div className="flex flex-wrap gap-2">
          <Input type="search" className="min-w-28 flex-1" aria-label="Cari barang untuk dijual" placeholder="Cari barang…" value={cari} onChange={(e) => setCari(e.target.value)} />
          <ProductFilter label="Jenis" values={jenisBarang} selected={jenis} onChange={setJenis} />
          <ProductFilter label="Kategori" values={kategoriBarang([...katalogJual, ...katalog.data])} selected={kategori} onChange={setKategori} />
        </div>
        {katalog.galat && <GalatMuat galat="Bahan Baku untuk Outlet belum bisa dimuat." coba={katalog.segarkan} ulangGalatBiasa />}
        <KartuBarangHP pemilih><div className="max-h-[40dvh] min-w-0 overflow-auto rounded-lg border">
          <Table aria-label="Pilihan barang" className="max-sm:[&_:is(td,th)]:px-1.5">
            <TableHeader className="sticky top-0 bg-muted"><TableRow>
              <TableHead scope="col"><span className="sr-only">Pilih</span></TableHead>
              <TableHead scope="col">Barang</TableHead><TableHead angka scope="col">Stok CK</TableHead>
              <TableHead scope="col">Satuan</TableHead><TableHead angka scope="col">Harga Jual</TableHead>
            </TableRow></TableHeader>
            {hasil.map((g) => <TableBody key={g.id}>
              <JudulKelompok kolom={5} kelompok={{ id: g.id, judul: g.kategori ? "[Contoh] " + g.id : g.id, keterangan: g.kategori }} />
              {g.barang.map((p) => {
                const stok = stokTersedia(p, daftar);
                const nominal = hargaJual(p.id, harga);
                return <TableRow key={p.id}>
                  <TableCell><input type="checkbox" aria-label={p.nama} checked={pilihan.includes(p.id)}
                    onChange={(e) => pilih(e.target.checked ? [...pilihan, p.id] : pilihan.filter((id) => id !== p.id))} /></TableCell>
                  <TableCell>
                    <span aria-hidden="true"><TeksSel className="block">{p.jenis === "Produk" ? p.varian : p.nama}</TeksSel></span>
                    <span className="sr-only">{p.nama} · {p.jenis}</span>
                  </TableCell>
                  <TableCell angka className={stok < 0 ? merah : undefined}><LabelBarangHP>Stok CK</LabelBarangHP><TeksSel>{formatNumber(stok)}</TeksSel></TableCell>
                  <TableCell><LabelBarangHP>Satuan</LabelBarangHP><TeksSel>{p.satuan}</TeksSel></TableCell>
                  <TableCell angka><LabelBarangHP>Harga Jual</LabelBarangHP>{nominal === null ? <span className="text-muted-foreground">Belum ada</span> : formatRupiah(nominal)}</TableCell>
                </TableRow>;
              })}
            </TableBody>)}
            {!hasil.length && <TableBody><TableRow><TableCell colSpan={5}>Tidak ada barang yang cocok.</TableCell></TableRow></TableBody>}
          </Table>
        </div></KartuBarangHP>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm">{formatNumber(pilihan.length)} dipilih</span>
          <div className="flex gap-2"><Button variant="outline" onClick={tutup}>Batal</Button><Button onClick={() => terapkan(pilihan)}>Terapkan</Button></div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Rincian({ nota, edit, bolehUbahHarga, tambah, ubah, hapus, minus, daftar, katalog }: {
  katalog: BahanOutlet[];
  nota: Nota; edit: boolean; bolehUbahHarga: boolean; tambah: () => void; ubah: (id: Barang["id"], nilai: Partial<Baris>) => void;
  hapus: (id: Barang["id"]) => void; minus: ReturnType<typeof cekStok>;
  daftar: Nota[];
}) {
  const [cari, setCari] = useState("");
  const baris = nota.baris.filter((r) => edit || barangBaris(r, katalog).nama.toLowerCase().includes(cari.trim().toLowerCase()));
  const paging = usePagingDetail(baris);
  const kolom = ["Barang", "Stok CK", "Jumlah", "Satuan", "Harga Jual", "Subtotal", ...(edit ? ["Aksi"] : [])];
  return (
    <Card className={kartuIsian}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Barang</h2>
        {edit && <Button variant="outline" onClick={tambah}><Plus />Atur Barang</Button>}
      </div>
      {!edit && <Input type="search" aria-label="Cari barang dijual" placeholder="Cari barang…" value={cari} onChange={(e) => setCari(e.target.value)} />}
      <KartuBarangHP><div className="min-w-0 overflow-hidden rounded-lg border max-sm:bg-background">
        <Table aria-label="Barang Dijual" tabIndex={0}>
          <TableHeader className="bg-muted"><TableRow>
            {kolom.map((k, i) => <TableHead scope="col" key={k} angka={[1, 2, 4, 5].includes(i)} className={i === 0 ? beku + " bg-muted" : undefined}>{k}</TableHead>)}
          </TableRow></TableHeader>
          <TableBody>
            {(edit ? baris : paging.baris).map((r) => {
              const p = barangBaris(r, katalog);
              const gagal = minus.find((e) => e.item.id === p.id);
              const stok = stokTersedia(p, daftar);
              return <TableRow key={p.id}>
                <TableCell className={beku + " bg-background"}>
                  <LabelBarangHP>Barang</LabelBarangHP>
                  <div className="w-28 max-sm:w-full lg:w-72">
                    <TeksSel className="block font-medium">{p.nama}</TeksSel>
                    <span className="block truncate text-xs text-muted-foreground">{p.jenis}
                      {r.hargaAwal && (hargaManual(r)
                        ? " · harga diubah dari " + formatRupiah(angka(r.hargaAwal) ?? 0)
                        : " · harga dari Harga Produk")}
                    </span>
                  </div>
                </TableCell>
                <TableCell angka className={gagal || stok < 0 ? merah : undefined}>
                  <LabelBarangHP>Stok CK</LabelBarangHP><span aria-label={"Stok CK " + p.nama}>{formatNumber(stok).replace(/^-/, "−")}</span>
                </TableCell>
                <TableCell angka><LabelBarangHP>Jumlah</LabelBarangHP>{edit ? <div className="ml-auto w-24 max-sm:w-full [&_input]:text-right">
                  <label className="sr-only" htmlFor={"jumlah-" + p.id}>Jumlah {p.nama}</label>
                  <Angka id={"jumlah-" + p.id} value={r.jumlah} ubah={(jumlah) => ubah(p.id, { jumlah })} />
                  {gagal && <p className="mt-0.5 whitespace-nowrap text-xs text-warning-foreground">⚠ stok kurang {formatNumber(-gagal.jadi)}</p>}
                </div> : r.jumlah ? formatNumber(angka(r.jumlah) ?? 0) : "—"}</TableCell>
                <TableCell><LabelBarangHP>Satuan</LabelBarangHP><TeksSel>{p.satuan}</TeksSel></TableCell>
                <TableCell angka><LabelBarangHP>Harga Jual</LabelBarangHP>{edit && bolehUbahHarga ? <div className="ml-auto w-28 max-sm:w-full [&_input]:text-right">
                  <label className="sr-only" htmlFor={"harga-" + p.id}>Harga Jual {p.nama}</label>
                  <Angka id={"harga-" + p.id} desimal={3} placeholder="Belum ada harga" value={r.harga} ubah={(harga) => ubah(p.id, { harga, hargaDiubah: harga !== r.hargaAwal })} />
                </div> : r.harga ? formatRupiah(angka(r.harga) ?? 0) : "—"}</TableCell>
                <TableCell angka><LabelBarangHP>Subtotal</LabelBarangHP><TeksSel>{formatRupiah(subtotal(r))}</TeksSel></TableCell>
                {edit && <TableCell className="max-sm:col-start-2 max-sm:text-right"><Button variant="ghost" size="icon" aria-label={"Hapus " + p.nama} onClick={() => hapus(p.id)}><Trash2 className="text-destructive" /></Button></TableCell>}
              </TableRow>;
            })}
            {!baris.length && <TableRow><TableCell colSpan={kolom.length} className="h-24 text-center">{edit ? "Belum ada barang. Pilih lewat Atur Barang." : "Tidak ada barang yang cocok."}</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div></KartuBarangHP>
      {!edit && paging.paging}
    </Card>
  );
}

export default function Penjualan() {
  const [hari] = useState(hariIni);
  const { nota: daftar, harga } = usePenjualanContoh();
  const bahan = useBahanOutlet();
  const masterPembeli = useMuatDaftar(daftarPembeli, "pembeli");
  const pembeliAktif = (masterPembeli.data ?? []).filter((p) => p.status === "aktif");
  const akses = useAkses();
  const bolehUbahHarga = akses.status === "aktif" && bolehUbahHargaBaris(akses.peran);
  const [nota, setNota] = useState<Nota>();
  const [edit, setEdit] = useState(false);
  const [cari, setCari] = useState("");
  const [filter, setFilter] = useState<string[]>([]);
  const [periode, setPeriode] = useState<Periode>(["", ""]);
  const [page, setPage] = useState(1);
  const [pilih, setPilih] = useState(false);
  const [aksi, setAksi] = useState<Aksi>();
  const [sasaran, setSasaran] = useState<Nota>();
  const [alasan, setAlasan] = useState("");
  const [pesan, setPesan] = useState("");
  const [galat, setGalat] = useState("");
  const [filterPembeli, setFilterPembeli] = useState<string[]>([]);
  const pembeliNota = masterPembeli.data?.find((p) => nota?.pembeliId ? p.id === nota.pembeliId : p.nama === nota?.pembeli);
  const nilaiPembeli = nota?.pembeliId ?? pembeliNota?.id ?? nota?.pembeli ?? "";
  const opsiPembeli = pembeliAktif.map((p) => ({ value: p.id, label: p.nama }));
  if (nota?.pembeli && !opsiPembeli.some((p) => p.value === nilaiPembeli))
    opsiPembeli.push({ value: nilaiPembeli, label: nota.pembeli });
  const minus = nota ? cekStok(nota, daftar, bahan.data) : [];
  const target = sasaran ?? nota;
  const minusKonfirmasi = sasaran && aksi === "final" ? cekStok(sasaran, daftar, bahan.data) : minus;

  const buka = useCallback((berikut?: Nota, ubah = false) => {
    setNota(berikut);
    setEdit(ubah);
    setPesan("");
    setGalat("");
  }, []);
  useJejakDetail(nota ? nota.nomor || nomorOtomatis : undefined, buka);
  function ubah(patch: Partial<Nota>) {
    setNota((lama) => lama && { ...lama, ...patch });
    setGalat("");
  }
  function siapkan(draf: boolean, nota?: Nota) {
    if (!nota) return;
    if (!nota.tanggal || !nota.pembeli) {
      setGalat("Isi tanggal dan pilih Pembeli.");
      return;
    }
    const pembeliTersimpan = daftar.find((d) => d.nomor === nota.nomor);
    const pembeliTetap = pembeliTersimpan?.pembeli === nota.pembeli && pembeliTersimpan?.pembeliId === nota.pembeliId;
    if (!pembeliTetap && !pembeliAktif.some((p) => p.id === nota.pembeliId)) {
      setGalat("Pilih Pembeli yang masih aktif.");
      return;
    }
    const drafTersimpan = daftar.find((d) => d.nomor === nota?.nomor && d.status === "Draf");
    const peran = akses.status === "aktif" ? akses.peran : undefined;
    const hasil = siapkanPenjualan(peran, !draf, nota.baris.map((r) => {
      const asal = drafTersimpan?.baris.find((b) => b.barang === r.barang);
      return {
        id: r.barang, barang: barangJual(barangBaris(r, bahan.data)), jumlah: angka(r.jumlah) ?? null,
        harga: angka(r.harga) ?? null, hargaJual: hargaJual(r.barang, harga), hargaDiubah: hargaManual(r),
        tersimpan: asal && { harga: angka(asal.harga) ?? null, hargaDiubah: hargaManual(asal) },
      };
    }));
    if (hasil.galat) { setGalat(hasil.galat); return; }
    return hasil;
  }

  function finalkan() {
    if (siapkan(false, nota)) setAksi("final");
  }
  function simpan(draf: boolean, nota = target) {
    if (!nota) return;
    const hasil = siapkan(draf, nota);
    if (!hasil) return;
    const awalan = "PJ-" + nota.tanggal.replaceAll("-", "") + "-";
    const urut = Math.max(0, ...daftar.filter((d) => d.nomor.startsWith(awalan)).map((d) => Number(d.nomor.slice(awalan.length))));
    const id = nota.nomor || awalan + String(urut + 1).padStart(3, "0");
    const status = draf ? "Draf" : "Final";
    const doc: Nota = {
      ...nota, nomor: id, status,
      baris: hasil.baris.map((r, i) => ({
        ...nota.baris[i], harga: String(r.harga ?? ""), hargaAwal: String(r.hargaJualMaster ?? ""), hargaDiubah: r.hargaDiubah,
      })),
      riwayat: [...nota.riwayat, { id: nota.riwayat.length + 1, status, waktu: new Date().toISOString() }],
    };
    simpanDaftarNota([doc, ...daftar.filter((d) => d.nomor !== id)]);
    if (!sasaran) buka(doc);
    const nominal = (nilai: number | string | null) => nilai === null ? "—" : formatRupiah(Number(nilai));
    const pembaruan = hasil.diperbarui.map(({ id, lama, baru }) =>
      barangBaris(nota.baris.find((r) => r.barang === id)!, bahan.data).nama + " " + nominal(lama) + " → " + nominal(baru));
    setPesan(id + (draf ? " tersimpan sebagai draf." : " tersimpan.") +
      (pembaruan.length ? " Harga diperbarui: " + pembaruan.join("; ") + "." : ""));
  }
  function tutupKonfirmasi() {
    setAksi(undefined);
    setSasaran(undefined);
  }
  function konfirmasiDaftar(dokumen: Nota, tindakan: Aksi) {
    setSasaran(dokumen);
    setAlasan("");
    setAksi(tindakan);
  }
  function jalankan() {
    const nota = target;
    if (!nota) return;
    tutupKonfirmasi();
    setGalat("");
    if (aksi === "final") simpan(false);
    if (aksi === "hapus") {
      simpanDaftarNota(daftar.filter((d) => d.nomor !== nota.nomor));
      if (!sasaran) buka();
      setPesan(nota.nomor + " dihapus.");
    }
    if (aksi === "void") {
      const berikut: Nota = {
        ...nota, status: "Void",
        riwayat: [...nota.riwayat, { id: nota.riwayat.length + 1, status: "Void", waktu: new Date().toISOString(), catatan: alasan.trim() }],
      };
      simpanDaftarNota(daftar.map((d) => d.nomor === berikut.nomor ? berikut : d));
      if (!sasaran) buka(berikut);
      setPesan(nota.nomor + " dibatalkan.");
    }
    if (aksi === "cetak") window.print();
  }
  const umpan = galat ? <p role="alert" className="rounded-lg border border-destructive bg-destructive/10 p-3">{galat}</p>
    : pesan ? <p role="status" className="rounded-lg bg-success p-3 text-success-foreground">{pesan}</p> : null;

  const dasarFilter = daftar.filter((d) =>
    (!filterPembeli.length || filterPembeli.includes(pembeliAktif.find((p) => d.pembeliId ? p.id === d.pembeliId : p.nama === d.pembeli)?.nama ?? d.pembeli)) &&
    (!periode[0] || d.tanggal >= periode[0]) && (!periode[1] || d.tanggal <= periode[1]) &&
    (d.nomor + " " + d.pembeli).toLowerCase().includes(cari.trim().toLowerCase()));

  const konfirmasi = target && (<>
    <DialogVoid open={aksi === "void"} nama="Nota Penjualan"
      deskripsi="Pembatalan dicatat di riwayat dan mengembalikan stok contoh."
      alasan={alasan} isiAlasan={setAlasan} tutup={tutupKonfirmasi} konfirmasi={jalankan} labelAksi="Void dokumen" />
    <DialogHapus open={aksi === "hapus"} nama="draf Nota Penjualan"
      deskripsi="Draf ini akan dihapus permanen." tutup={tutupKonfirmasi} konfirmasi={jalankan} />
    <AlertDialog open={aksi === "final" || aksi === "cetak"} onOpenChange={(buka) => { if (!buka) tutupKonfirmasi(); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{aksi === "cetak" ? "Cetak Nota Penjualan" : "Finalkan " + (target.nomor || "penjualan baru") + "?"}</AlertDialogTitle>
          <AlertDialogDescription>{aksi === "cetak" ? "Buka dialog cetak untuk nota ini."
            : "Stok CK berkurang sesuai jumlah." + (minusKonfirmasi.length ? " Ada barang yang stoknya tidak cukup:" : "")}</AlertDialogDescription>
        </AlertDialogHeader>
        {aksi === "final" && minusKonfirmasi.length > 0 && <>
          <div className="min-w-0 overflow-hidden rounded-lg border">
            <Table aria-label="Stok kurang" className="table-fixed">
              <TableHeader className="bg-muted"><TableRow>
                {["Barang", "Stok", "Dijual", "Jadi"].map((nama, i) => <TableHead key={nama} scope="col" angka={i > 0}
                  className={i > 0 ? "w-12 sm:w-16" : undefined}>{nama}</TableHead>)}
              </TableRow></TableHeader>
              <TableBody>{minusKonfirmasi.map(({ item, stok, dijual, jadi }) => <TableRow key={item.id}>
                <TableCell><span className="whitespace-normal wrap-anywhere">{item.nama.replace("[Contoh] ", "")}</span></TableCell>
                <TableCell angka>{formatNumber(stok)}</TableCell><TableCell angka>{formatNumber(dijual)}</TableCell>
                <TableCell angka className={merah}>{formatNumber(jadi).replace(/^-/, "−")}</TableCell>
              </TableRow>)}</TableBody>
            </Table>
          </div>
          <p className="rounded-lg bg-warning p-3 text-warning-foreground">Stok minus perlu dikoreksi lewat Log Produksi atau Stok Opname.</p>
        </>}
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction onClick={jalankan}>
            {aksi === "cetak" ? "Ya, Lanjutkan" : minusKonfirmasi.length ? "Tetap Final" : "Ya, Simpan"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>);

  return nota ? (
    <section className={cn(formHalaman, "max-w-none")}>
      {tandaPrototipe}
      <KepalaDetail judul={judul} status={nota.status} identitas={nota.nomor ? nota.nomor + " · " + nota.pembeli : nomorOtomatis} kembali={
        <Kembali href={alamat} asal={edit && nota.nomor ? "Detail Penjualan" : judul}
          buka={() => buka(edit && nota.nomor ? daftar.find((d) => d.nomor === nota.nomor) : undefined)} />
      } />
      {!edit && nota.status === "Final" && <div className="flex justify-end">
        <TindakanCetak cetak={() => setAksi("cetak")} voidDokumen={() => { setAlasan(""); setAksi("void"); }} dokumen={{
          judul: "Kirim Nota ke WhatsApp",
          namaPenerima: nota.pembeli,
          telepon: pembeliNota?.telepon,
          pesan: "Halo " + nota.pembeli + ",\nberikut Nota " + nota.nomor + " (" + nota.baris.length +
            " barang, total " + formatRupiah(total(nota)) + ").\n— Snara Food Central Kitchen",
          berkas: "Nota-" + nota.nomor + ".pdf",
          tampilanCetak: ".nota-outlet",
        }} />
      </div>}
      {umpan}
      <Card className={kartuIsian}>
        <h2 className="font-semibold">Informasi</h2>
        <div className="grid min-w-0 gap-4 sm:grid-cols-[1fr_1fr_2fr]">
          <label className="grid gap-2 text-sm" htmlFor="p8f-pembeli"><span>Pembeli <span className="text-destructive">*</span></span>
            <Pilihan id="p8f-pembeli" value={nilaiPembeli} ubah={(id) => {
              const p = pembeliAktif.find((p) => p.id === id);
              if (p) ubah({ pembeli: p.nama, pembeliId: p.id });
            }} disabled={!edit || !pembeliAktif.length}
              opsi={opsiPembeli} placeholder={masterPembeli.menyegarkan && !masterPembeli.data ? "Memuat pembeli…" : "Pilih pembeli"} />
          </label>
          <label className="grid gap-2 text-sm" htmlFor="p8f-tanggal"><span>Tanggal <span className="text-destructive">*</span></span>
            <PilihTanggal id="p8f-tanggal" nilai={nota.tanggal} ubah={(tanggal) => ubah({ tanggal })} disabled={!edit} />
          </label>
          <label className="grid gap-2 text-sm">Catatan
            <Textarea rows={1} className={latarIsian + " min-h-9"} value={nota.catatan} disabled={!edit}
              onChange={(e) => ubah({ catatan: e.target.value })} />
          </label>
        </div>
        {edit && masterPembeli.galat && <GalatMuat galat={masterPembeli.galat} coba={masterPembeli.segarkan} />}
        {edit && masterPembeli.data && !masterPembeli.galat && !pembeliAktif.length &&
          <p className="text-sm text-muted-foreground">Belum ada pembeli aktif. Tambahkan di menu Pembeli.</p>}
      </Card>
      <Rincian key={nota.nomor + Number(edit)} nota={nota} edit={edit} bolehUbahHarga={bolehUbahHarga} minus={nota.status === "Draf" ? minus : []} daftar={daftar} katalog={bahan.data} tambah={() => setPilih(true)}
        ubah={(id, patch) => ubah({ baris: nota.baris.map((r) => r.barang === id ? { ...r, ...patch } : r) })}
        hapus={(id) => ubah({ baris: nota.baris.filter((r) => r.barang !== id) })} />
      {!edit && <Card className={kartuIsian}><RiwayatStatus baris={nota.riwayat} /></Card>}
      <section className={ringkasanKelas} aria-label="Ringkasan">
        <p className="flex items-center justify-between gap-4 text-sm md:justify-start md:gap-6">Total <strong className="text-lg tabular-nums md:text-sm">{formatRupiah(total(nota))}</strong></p>
        <div className="grid grid-cols-2 gap-2 md:flex md:justify-end">
          {edit ? <>
            {nota.nomor && <Button variant="outline" className="border-destructive" onClick={() => setAksi("hapus")}>Hapus</Button>}
            <Button variant="outline" onClick={() => simpan(true)}>Simpan Draf</Button>
            <Button className={tombolUtamaHP + " max-md:col-start-2"} onClick={finalkan}>Final</Button>
          </> : nota.status === "Draf" ? <>
            <Button variant="outline" onClick={() => setAksi("hapus")}>Hapus</Button>
            <Button variant="outline" onClick={() => buka(nota, true)}>Ubah</Button>
            <Button className={tombolUtamaHP + " max-md:col-start-2"} onClick={finalkan}>Final</Button>
          </> : nota.status === "Final" ? <>
            <Button variant="outline" onClick={() => { setAlasan(""); setAksi("void"); }}>Void</Button>
            <Button variant="outline" onClick={() => setAksi("cetak")}><Printer />Cetak</Button>
          </> : null}
        </div>
      </section>
      {pilih && <PilihBarang daftar={daftar} harga={harga} katalog={bahan} nilai={nota.baris.map((r) => r.barang)} tutup={() => setPilih(false)} terapkan={(pilihan) => {
        const baris = pilihan.flatMap((id) => {
          const lama = nota.baris.find((r) => r.barang === id);
          if (lama) return [lama];
          const sumber = bahan.data.find((b) => b.id === id);
          if (!sumber && !katalogJual.some((b) => b.id === id)) return [];
          const nominal = hargaJual(id, harga);
          return [{ barang: id, bahanAsli: sumber && { ...sumber, modal: null }, jumlah: "",
            harga: String(hargaAwalPenjualan(nominal) ?? ""), hargaAwal: String(nominal ?? ""), hargaDiubah: false }];
        });
        ubah({ baris });
        setPilih(false);
      }} />}
      {konfirmasi}
      {!edit && nota.status === "Final" && <CetakNota nota={nota} />}
    </section>
  ) : (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="grid gap-1">{tandaPrototipe}<h1 className={judulHalaman}>{judul}</h1></div>
        <Button className={tombolUtamaHP} onClick={() => buka({
          nomor: "", pembeli: "", tanggal: hari, pencatat: akses.status === "aktif" ? labelPeran[akses.peran] : "Central Kitchen", baris: [], catatan: "", status: "Draf", riwayat: [],
        }, true)}><Plus />Buat dokumen</Button>
      </header>
      {umpan}
      <TabelCK judul={judul} aksi page={page} setPage={setPage} kolom={["Nomor", "Tanggal", "Pembeli", "Barang", "Total", "Status"]} kolomAngka={["Barang", "Total"]}
        cari={<Input type="search" aria-label="Cari penjualan" placeholder="Cari nomor atau pembeli…" value={cari} onChange={(e) => { setCari(e.target.value); setPage(1); }} />}
        toolbar={<>
          <RentangTanggal nilai={periode} semuaTanggal ubah={(awal, akhir) => { setPeriode([awal, akhir]); setPage(1); }} />
          <ProductFilter label="Pembeli" selected={filterPembeli} values={pembeliAktif.map((p) => p.nama)} onChange={(v) => { setFilterPembeli(v); setPage(1); }} />
          <ProductFilter label="Status" selected={filter} values={statusNota} statusBaris={dasarFilter.map((d) => d.status)}
            onChange={(nilai) => { setFilter(nilai); setPage(1); }} />
        </>}
        rows={dasarFilter.filter((d) => !filter.length || filter.includes(d.status)).map((d) => {
          const detail = { nama: "Lihat detail", ikon: Eye, jalankan: () => buka(d) };
          return {
            id: d.nomor, sel: [d.nomor, d.tanggal.split("-").reverse().join("/"), d.pembeli, formatNumber(d.baris.length), formatRupiah(total(d)), <Status key="status" nilai={d.status} />],
            aksi: <AksiBaris nama={d.nomor} jumlahMaks={d.status === "Void" ? 1 : 4} tindakan={d.status === "Draf" ? [
              detail,
              { nama: "Hapus", ikon: Trash2, jalankan: () => konfirmasiDaftar(d, "hapus") },
              { nama: "Ubah", ikon: Pencil, jalankan: () => buka(d, true) },
              { nama: "Simpan Final", ikon: Save, jalankan: () => konfirmasiDaftar(d, "final") },
            ] : d.status === "Final" ? [
              detail,
              { nama: "Void", ikon: Ban, jalankan: () => konfirmasiDaftar(d, "void") },
              { nama: "Cetak", ikon: Printer, jalankan: () => konfirmasiDaftar(d, "cetak") },
            ] : [detail]} />,
          };
        })} />
      {konfirmasi}
      {aksi === "cetak" && sasaran && <CetakNota nota={sasaran} />}
    </section>
  );
}
