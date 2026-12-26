"use client";

import { AngkaBilah } from "../_bersama/angka-bilah";
import { CentangHP, TabelGeser, useHP } from "../_bersama/tabel-geser";

import { DialogHapus, DialogVoid } from "../_bersama/dialog-konfirmasi";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useJejakDetail } from "../../_kerangka/workspace-shell";
import { useAkses } from "../../masuk/sesi";
import { bolehUbahHargaBaris } from "@ssn/domain";
import { labelPeran } from "@ssn/domain/peran";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { BilahAksi } from "../_bersama/bilah-aksi";
import { TombolAksi, ikonAksi } from "../_bersama/tombol-aksi";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@ssn/ui/components/alert-dialog";
import { Card } from "../../gaya/b/_ui/card";
import { Input } from "../../gaya/b/_ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../gaya/b/_ui/dialog";
import { AksiBaris } from "../_bersama/aksi-baris";
import { segarkanCacheDaftar } from "../_bersama/cache-ck";
import { GalatMuat, useMuatDaftar } from "../_bersama/muat";
import { daftarPembeli } from "../data-pembeli/data";
import { ProductFilter } from "../_bersama/filter";
import { KotakCari } from "../_bersama/kotak-cari";
import { JudulKelompok } from "../_bersama/kelompok-tabel";
import { tanggalPesanWA, LampiranWhatsApp } from "../_bersama/kirim-wa";
import { KepalaDetail, nomorOtomatis } from "../_bersama/kepala-detail";
import { kartuIsian, latarIsian } from "../_bersama/kartu-catatan";
import { formatNumber, formatRupiah } from "../_bersama/isian";
import { Pilihan } from "../_bersama/pilihan";
import { PilihTanggal } from "../_bersama/pilih-tanggal";
import { RentangTanggal, type Periode } from "../_bersama/rentang-tanggal";
import { RiwayatStatus, Status } from "../_bersama/status";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksSel } from "../_bersama/tabel-dasar";
import { formHalaman, judulHalaman, TabelCK } from "../_bersama/tabel";
import { hariIni } from "../_bersama/tanggal-ck";
import { usePagingDetail } from "../_bersama/paging-detail";
import { Angka } from "../bahan-baku/angka";
import { Kembali } from "../inventori-stok/tampilan";
import { CetakNota } from "./cetak";
import { CetakSuratJalan, dataSuratJalan, logoSuratJalan, pengukurSuratJalan } from "./cetak-surat-jalan";
import { PilihCetakan, type JenisCetakPenjualan } from "./pilih-cetakan";
import { KartuPengantaran } from "./pengantaran";
import { mmKePt, tataSuratJalan, type LembarSJ } from "./surat-jalan";
import { angka, barangBaris, hargaManual, cekStok, jenisBarang, kategoriBarang, kelompokJual, subtotal, total, type Baris, type Barang, type Nota } from "./nota";

import { kunciKatalogPenjualan, useKatalogPenjualan } from "./sesi";
import { bacaNota, daftarKatalog, daftarNota, isianNota, mutasiPenjualan, type KepalaNota } from "./data";

const judul = "Penjualan";
const alamat = "/central-kitchen/penjualan-ke-outlet/";
const merah = "text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]";
const beku = "sticky left-0 z-[1]";
const statusNota = ["Draf", "Final", "Void"];
type Aksi = "final" | "hapus" | "void" | "cetak" | "wa";

function PilihBarang({ nilai, tutup, terapkan, katalog }: {
  katalog: ReturnType<typeof useKatalogPenjualan>;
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
          <KotakCari type="search" className="min-w-28 flex-1" aria-label="Cari barang untuk dijual" placeholder="Cari barang…" value={cari} onChange={(e) => setCari(e.target.value)} />
          <ProductFilter label="Jenis" values={jenisBarang} selected={jenis} onChange={setJenis} />
          <ProductFilter label="Kategori" values={kategoriBarang(katalog.data)} selected={kategori} onChange={setKategori} />
        </div>
        {katalog.galat && <GalatMuat galat="Barang untuk Penjualan belum bisa dimuat." coba={katalog.segarkan} ulangGalatBiasa />}
        <TabelGeser pemilih><div className="min-w-0 rounded-lg border max-sm:overflow-hidden max-sm:[&>[data-slot=table-container]]:max-h-[40dvh] sm:max-h-[40dvh] sm:overflow-auto">
          <Table aria-label="Pilihan barang">
            <TableHeader className="sticky top-0 bg-muted"><TableRow>
              <TableHead scope="col"><span className="sr-only">Pilih</span></TableHead>
              <TableHead scope="col">Barang</TableHead><TableHead angka scope="col">Stok CK</TableHead>
              <TableHead scope="col">Satuan</TableHead><TableHead angka scope="col">Harga Jual</TableHead>
            </TableRow></TableHeader>
            {hasil.map((g) => <TableBody key={g.id}>
              <JudulKelompok kolom={5} kelompok={{ id: g.id, judul: g.nama, keterangan: g.kategori }} />
              {g.barang.map((p) => {
                const stok = p.masuk;
                const nominal = p.harga;
                return <TableRow key={p.id}>
                  <TableCell><CentangHP><input type="checkbox" className="accent-primary" aria-label={p.nama} checked={pilihan.includes(p.id)}
                    onChange={(e) => pilih(e.target.checked ? [...pilihan, p.id] : pilihan.filter((id) => id !== p.id))} /></CentangHP></TableCell>
                  <TableCell>
                    <span aria-hidden="true"><TeksSel className="block">{p.jenis === "Produk" ? p.varian : p.nama}</TeksSel></span>
                    <span className="sr-only">{p.nama} · {p.jenis}</span>
                  </TableCell>
                  <TableCell angka className={stok < 0 ? merah : undefined}><TeksSel>{formatNumber(stok)}</TeksSel></TableCell>
                  <TableCell><TeksSel>{p.satuan}</TeksSel></TableCell>
                  <TableCell angka>{nominal === null ? <span className="text-muted-foreground">Belum ada</span> : formatRupiah(nominal)}</TableCell>
                </TableRow>;
              })}
            </TableBody>)}
            {!hasil.length && <TableBody><TableRow><TableCell colSpan={5}>Tidak ada barang yang cocok.</TableCell></TableRow></TableBody>}
          </Table>
        </div></TabelGeser>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm">{formatNumber(pilihan.length)} dipilih</span>
          <div className="flex gap-2"><Button variant="outline" onClick={tutup}>Batal</Button><Button onClick={() => terapkan(pilihan)}>Terapkan</Button></div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Rincian({ nota, edit, bolehUbahHarga, tambah, ubah, hapus, minus, katalog }: {
  katalog: Barang[];
  nota: Nota; edit: boolean; bolehUbahHarga: boolean; tambah: () => void; ubah: (id: Barang["id"], nilai: Partial<Baris>) => void;
  hapus: (id: Barang["id"]) => void; minus: ReturnType<typeof cekStok>;
}) {
  const [cari, setCari] = useState("");
  const jumlahDulu = useHP() && edit;
  const baris = nota.baris.filter((r) => edit || barangBaris(r, katalog).nama.toLowerCase().includes(cari.trim().toLowerCase()));
  const paging = usePagingDetail(baris);
  const kolom = ["Barang", ...(jumlahDulu ? ["Jumlah", "Stok CK"] : ["Stok CK", "Jumlah"]), "Satuan", "Harga Jual", "Subtotal", ...(edit ? ["Aksi"] : [])];
  return (
    <Card className={kartuIsian}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Barang</h2>
        {edit && <TombolAksi aksi="tambah" onClick={tambah}>Atur Barang</TombolAksi>}
      </div>
      {!edit && <KotakCari type="search" aria-label="Cari barang dijual" placeholder="Cari barang…" value={cari} onChange={(e) => setCari(e.target.value)} />}
      <TabelGeser hapus={edit}><div className="min-w-0 overflow-hidden rounded-lg border">
        <Table aria-label="Barang Dijual" tabIndex={0}>
          <TableHeader className="bg-muted"><TableRow>
            {kolom.map((k, i) => <TableHead scope="col" key={k} angka={!["Barang", "Satuan", "Aksi"].includes(k)} className={i === 0 ? beku + " bg-muted" : undefined}>{k}</TableHead>)}
          </TableRow></TableHeader>
          <TableBody>
            {(edit ? baris : paging.baris).map((r) => {
              const p = barangBaris(r, katalog);
              const gagal = minus.find((e) => e.item.id === p.id);
              const stok = p.masuk;
              const selStok = <TableCell key="stok" angka className={gagal || stok < 0 ? merah : undefined}>
                <span aria-label={"Stok CK " + p.nama}>{formatNumber(stok).replace(/^-/, "−")}</span>
              </TableCell>;
              const selJumlah = <TableCell key="jumlah" angka>{edit ? <div className="ml-auto w-24 [&_input]:text-right">
                <label className="sr-only" htmlFor={"jumlah-" + p.id}>Jumlah {p.nama}</label>
                <Angka id={"jumlah-" + p.id} value={r.jumlah} ubah={(jumlah) => ubah(p.id, { jumlah })} />
                {gagal && <p className="mt-0.5 whitespace-nowrap text-xs text-warning-foreground">⚠ stok kurang {formatNumber(-gagal.jadi)}</p>}
              </div> : r.jumlah ? formatNumber(angka(r.jumlah) ?? 0) : "—"}</TableCell>;
              return <TableRow key={p.id}>
                <TableCell className={beku + " bg-background"}>
                  <div className="w-28 lg:w-72">
                    <TeksSel className="block font-medium">{p.nama}</TeksSel>
                    <span className="block truncate text-xs text-muted-foreground">{p.jenis}
                      {hargaManual(r)
                        ? " · harga diubah" + (r.hargaAwal ? " dari " + formatRupiah(angka(r.hargaAwal) ?? 0) : "")
                        : r.hargaAwal && " · harga dari Harga Produk"}
                    </span>
                  </div>
                </TableCell>
                {jumlahDulu ? [selJumlah, selStok] : [selStok, selJumlah]}
                <TableCell><TeksSel>{p.satuan}</TeksSel></TableCell>
                <TableCell angka>{edit && bolehUbahHarga ? <div className="ml-auto w-28 [&_input]:text-right">
                  <label className="sr-only" htmlFor={"harga-" + p.id}>Harga Jual {p.nama}</label>
                  <Angka id={"harga-" + p.id} desimal={3} placeholder="Belum ada harga" value={r.harga} ubah={(harga) => ubah(p.id, { harga, hargaDiubah: harga !== r.hargaAwal })} />
                </div> : r.harga ? formatRupiah(angka(r.harga) ?? 0) : "—"}</TableCell>
                <TableCell angka><TeksSel>{formatRupiah(subtotal(r))}</TeksSel></TableCell>
                {edit && <TableCell><Button variant="ghost" size="icon" aria-label={"Hapus " + p.nama} onClick={() => hapus(p.id)}><Trash2 className="text-action-bahaya" /></Button></TableCell>}
              </TableRow>;
            })}
            {!baris.length && <TableRow><TableCell colSpan={kolom.length} className="h-24 text-center">{edit ? "Belum ada barang. Pilih lewat Atur Barang." : "Tidak ada barang yang cocok."}</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div></TabelGeser>
      {!edit && paging.paging}
    </Card>
  );
}

export default function Penjualan() {
  const [hari] = useState(hariIni);
  const dataNota = useMuatDaftar(daftarNota, "penjualan:nota");
  const daftar = dataNota.data ?? [];
  const bahan = useKatalogPenjualan();
  const masterPembeli = useMuatDaftar(daftarPembeli, "pembeli");
  const pembeliAktif = (masterPembeli.data ?? []).filter((p) => p.status === "aktif");
  const akses = useAkses();
  const finance = akses.status === "aktif" && akses.peran === "finance";
  const bolehUbahHarga = akses.status === "aktif" && bolehUbahHargaBaris(akses.peran);
  const [nota, setNota] = useState<Nota>();
  const [edit, setEdit] = useState(false);
  const [cari, setCari] = useState("");
  const [filter, setFilter] = useState<string[]>([]);
  const [periode, setPeriode] = useState<Periode>(["", ""]);
  const [page, setPage] = useState(1);
  const [pilih, setPilih] = useState(false);
  const [aksi, setAksi] = useState<Aksi>();
  const [jenisCetak, setJenisCetak] = useState<JenisCetakPenjualan>("nota");
  const [siapSurat, setSiapSurat] = useState<{ lembar: LembarSJ[]; berkas?: File; galat?: boolean }>();
  const [galatBagikan, setGalatBagikan] = useState("");
  const [sasaran, setSasaran] = useState<Nota>();
  const [alasan, setAlasan] = useState("");
  const [pesan, setPesan] = useState("");
  const [galat, setGalat] = useState("");
  const [peringatan, setPeringatan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [filterPembeli, setFilterPembeli] = useState<string[]>([]);
  const nilaiPembeli = nota?.pembeliId ?? "";
  const opsiPembeli = pembeliAktif.map((p) => ({
    value: p.id, label: !edit && nota?.pembeliId === p.id ? nota.pembeli : p.nama,
  }));
  if (nota?.pembeli && !opsiPembeli.some((p) => p.value === nilaiPembeli))
    opsiPembeli.push({ value: nilaiPembeli, label: nota.pembeli });
  const minus = nota ? cekStok(nota, bahan.data) : [];
  const target = sasaran ?? nota;
  // Sakelar antar hanya untuk pembeli beroutlet. Nota Final tanpa tugas tampil bila sakelarnya dimatikan.
  const outletPembeli = masterPembeli.data?.find((p) => p.id === nota?.pembeliId)?.outlet_id;
  const outletAntar = nota?.antar?.outlet ?? (nota?.status === "Draf" || nota?.diantar === false ? outletPembeli : undefined);
  const cetakSurat = aksi === "cetak" && jenisCetak === "surat";
  const katalogBelumSiap = bahan.menyegarkan && !bahan.data.length;
  const lembarSurat = useMemo(() => cetakSurat && target && !katalogBelumSiap
    ? tataSuratJalan(dataSuratJalan(target, bahan.data), pengukurSuratJalan()) : undefined,
  [cetakSurat, target, bahan.data, katalogBelumSiap]);
  const siapCetakSurat = siapSurat?.lembar === lembarSurat ? siapSurat : undefined;
  const notaWA = aksi === "wa" ? target : undefined;
  const buatLampiranSurat = useCallback(async () => {
    if (!notaWA) throw new Error("Nota belum bisa dimuat.");
    const { pdfSuratJalan } = await import("./pdf-surat-jalan");
    const katalog = katalogBelumSiap
      ? await segarkanCacheDaftar(kunciKatalogPenjualan, daftarKatalog).catch(() => bahan.data)
      : bahan.data;
    return pdfSuratJalan(tataSuratJalan(dataSuratJalan(notaWA, katalog), pengukurSuratJalan()), "Surat-Jalan-" + notaWA.nomor + ".pdf");
  }, [notaWA, bahan.data, katalogBelumSiap]);
  useEffect(() => {
    if (!lembarSurat || !target) return;
    let aktif = true;
    const gambar = new Image();
    gambar.src = logoSuratJalan;
    const hp = window.matchMedia("(pointer: coarse)").matches &&
      typeof navigator.share === "function" && typeof navigator.canShare === "function";
    const pdf = hp ? import("./pdf-surat-jalan").then(({ pdfSuratJalan }) =>
      pdfSuratJalan(lembarSurat, "Surat-Jalan-" + target.nomor + ".pdf")) : undefined;
    void Promise.all([gambar.decode(), pdf]).then(([, hasil]) => {
      if (aktif) setSiapSurat({ lembar: lembarSurat, berkas: hasil?.berkas });
    }).catch(() => {
      if (aktif) setSiapSurat({ lembar: lembarSurat, galat: true });
    });
    return () => { aktif = false; };
  }, [lembarSurat, target]);
  const minusKonfirmasi = sasaran && aksi === "final" ? cekStok(sasaran, bahan.data) : minus;

  const buka = useCallback((berikut?: Nota, ubah = false) => {
    if (!berikut) {
      const url = new URL(location.href);
      if (url.searchParams.has("id")) {
        url.searchParams.delete("id");
        history.replaceState(history.state, "", url);
      }
    }
    setNota(berikut);
    setEdit(ubah);
    setPesan("");
    setGalat("");
    setPeringatan("");
  }, []);
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("id");
    if (!id) return;
    let aktif = true;
    const muat = async () => {
      setSibuk(true);
      try {
        if (!/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(id)) throw new Error();
        const dokumen = await bacaNota(id);
        if (aktif) buka(dokumen);
      } catch {
        if (aktif) setGalat("Nota belum bisa dimuat. Periksa tautan atau cari Nota dari daftar.");
      } finally {
        if (aktif) setSibuk(false);
      }
    };
    void muat();
    return () => { aktif = false; };
  }, [buka]);
  useJejakDetail(nota ? nota.nomor || nomorOtomatis : undefined, buka);
  function ubah(patch: Partial<Nota>) {
    setNota((lama) => lama && { ...lama, ...patch });
    setGalat("");
  }
  function siapkan(draf: boolean, nota: Nota) {
    if (!nota.tanggal || !nota.pembeliId) {
      setGalat("Isi tanggal dan pilih Pembeli.");
      return false;
    }
    if (!draf && (!nota.baris.length || nota.baris.some((r) => (angka(r.jumlah) ?? 0) <= 0))) {
      setGalat("Pilih barang dan isi jumlah serta Harga Jual pada setiap baris.");
      return false;
    }
    return true;
  }

  async function proses(kerja: () => Promise<void>) {
    if (sibuk) return;
    setSibuk(true);
    setGalat("");
    try {
      await kerja();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Permintaan gagal. Muat ulang data dan coba lagi.");
    } finally {
      setSibuk(false);
    }
  }

  function bukaDaftar(dokumen: KepalaNota, ubah = false) {
    return proses(async () => buka(await bacaNota(dokumen.id), ubah));
  }

  function finalkan() {
    if (!nota || !siapkan(false, nota)) return;
    if (nota.baris.some((r) => hargaManual(r) && angka(r.harga) === undefined)) {
      setGalat("Pilih barang dan isi jumlah serta Harga Jual pada setiap baris.");
      return;
    }
    const belum = nota.baris.filter((r) => !hargaManual(r) && bahan.data.find((b) => b.id === r.barang)?.harga == null);
    if (!belum.length) { setAksi("final"); return; }
    return proses(async () => {
      const terkini = await daftarKatalog();
      if (belum.some((r) => terkini.find((b) => b.id === r.barang)?.harga == null)) {
        setGalat(bolehUbahHarga ? "Pilih barang dan isi jumlah serta Harga Jual pada setiap baris."
          : "Ada barang yang belum punya Harga Jual. Minta Owner mengisi Harga Produk, lalu tambahkan ulang barang itu.");
        return;
      }
      setAksi("final");
    });
  }

  function segarkan() {
    dataNota.segarkan();
    bahan.segarkan();
  }

  async function bukaHasil(id: string) {
    try {
      buka(await bacaNota(id));
    } catch {
      buka();
      setGalat("Nota tersimpan, tetapi rincian belum bisa dimuat. Buka kembali dari daftar.");
    }
  }

  function simpan(draf: boolean, dokumen = target) {
    if (!dokumen || !siapkan(draf, dokumen)) return;
    return proses(async () => {
      const data = isianNota(dokumen, bahan.data);
      const hasil = draf ? await mutasiPenjualan("ck_simpan_penjualan", data)
        : await mutasiPenjualan("ck_final_penjualan", dokumen.id && (!edit || sasaran) ? { id: dokumen.id } : data);
      segarkan();
      if (!sasaran) await bukaHasil(hasil.id);
      const nominal = (nilai: number | null) => nilai === null ? "—" : formatRupiah(nilai);
      const pembaruan = hasil.harga_diperbarui?.map(({ barang, lama, baru }) =>
        barang + " " + nominal(lama) + " → " + nominal(baru)) ?? [];
      setPesan(hasil.nomor + (draf ? " tersimpan sebagai draf." : " tersimpan.") +
        (hasil.tugas_antar ? " Tugas antar masuk daftar Logistik." : "") +
        (pembaruan.length ? " Harga diperbarui: " + pembaruan.join(", ") + "." : ""));
      const kurang = hasil.peringatan?.map(({ barang, satuan, kurang }) => barang + " " + formatNumber(kurang) + " " + satuan) ?? [];
      setPeringatan(kurang.length ? "Stok minus: " + kurang.join(", ") + ". Koreksi lewat Log Produksi atau Stok Opname." : "");
    });
  }

  function tutupKonfirmasi() {
    setAksi(undefined);
    setSasaran(undefined);
    setJenisCetak("nota");
    setGalatBagikan("");
  }
  useEffect(() => {
    if (aksi !== "cetak") return;
    function selesaiCetak() {
      setAksi(undefined);
      setSasaran(undefined);
      setJenisCetak("nota");
      setGalatBagikan("");
    }
    window.addEventListener("afterprint", selesaiCetak, { once: true });
    return () => window.removeEventListener("afterprint", selesaiCetak);
  }, [aksi]);
  function konfirmasiDaftar(dokumen: KepalaNota, tindakan: Aksi) {
    return proses(async () => {
      setSasaran(await bacaNota(dokumen.id));
      setAlasan("");
      setAksi(tindakan);
    });
  }
  function jalankan() {
    if (!target) return;
    const dokumen = target;
    if (aksi === "cetak") {
      const berkas = siapCetakSurat?.berkas;
      if (cetakSurat && berkas && navigator.canShare?.({ files: [berkas] }) && navigator.share) {
        setGalatBagikan("");
        void navigator.share({ files: [berkas] }).then(tutupKonfirmasi).catch((e: unknown) => {
          if (!(e instanceof DOMException && e.name === "AbortError")) setGalatBagikan("Menu bagikan tidak bisa dibuka. Coba lagi.");
        });
        return;
      }
      window.print();
      return;
    }
    tutupKonfirmasi();
    if (aksi === "final") return simpan(false, dokumen);
    if (!dokumen.id) return;
    const id = dokumen.id;
    return proses(async () => {
      if (aksi === "hapus") {
        await mutasiPenjualan("ck_hapus_penjualan_draf", { id });
        if (!sasaran) buka();
        setPesan(dokumen.nomor + " dihapus.");
      }
      if (aksi === "void") {
        await mutasiPenjualan("ck_void_penjualan", { id, alasan_void: alasan.trim() });
        if (!sasaran) await bukaHasil(id);
        setPesan(dokumen.nomor + " dibatalkan.");
      }
      segarkan();
    });
  }
  const umpan = <>
    {galat && <p role="alert" className="rounded-lg border border-destructive bg-destructive/10 p-3">{galat}</p>}
    {pesan && <p role="status" className="rounded-lg bg-success p-3 text-success-foreground">{pesan}</p>}
    {peringatan && <p role="status" className="rounded-lg bg-warning p-3 text-warning-foreground">{peringatan}</p>}
  </>;

  function tindakanBaris(d: KepalaNota) {
    const detail = { nama: "Lihat detail", ikon: ikonAksi.lihat, jalankan: () => bukaDaftar(d) };
    return d.status === "Draf" && !finance ? [
      detail,
      { nama: "Hapus", ikon: ikonAksi.hapus, jalankan: () => konfirmasiDaftar(d, "hapus") },
      { nama: "Ubah", ikon: ikonAksi.ubah, jalankan: () => bukaDaftar(d, true) },
      { nama: "Simpan Final", ikon: ikonAksi.simpan, jalankan: () => konfirmasiDaftar(d, "final") },
    ] : d.status === "Final" ? [
      detail,
      ...(!finance ? [{ nama: "Void", ikon: ikonAksi.void, jalankan: () => konfirmasiDaftar(d, "void") }] : []),
      { nama: "Cetak", ikon: ikonAksi.cetak, jalankan: () => konfirmasiDaftar(d, "cetak") },
      { nama: "Kirim ke WA", ikon: ikonAksi.wa, jalankan: () => konfirmasiDaftar(d, "wa") },
    ] : [detail];
  }
  const jumlahMaks = daftar.some((d) => tindakanBaris(d).length > 2) ? 3 : 2;

  const kueri = cari.trim().toLocaleLowerCase("id");
  const dasarFilter = daftar.filter((d) =>
    (!filterPembeli.length || filterPembeli.includes(d.pembeli)) &&
    (!periode[0] || d.tanggal >= periode[0]) && (!periode[1] || d.tanggal <= periode[1]) &&
    [d.nomor, d.pembeli, ...d.barang].some((nilai) => nilai.toLocaleLowerCase("id").includes(kueri)));

  const konfirmasi = target && (<>
    {notaWA && <><span data-lampiran-penjualan hidden /><LampiranWhatsApp tutup={tutupKonfirmasi} dokumen={{
          judul: "Kirim Nota ke WhatsApp",
          namaPenerima: notaWA.pembeli,
          telepon: notaWA.telepon,
          pesan: "Halo " + notaWA.pembeli + ",\nberikut Nota " + notaWA.nomor + " (" + notaWA.baris.length +
            " barang, total " + formatRupiah(total(notaWA)) + ").\n— Snara Food Central Kitchen",
          berkas: "Nota-" + notaWA.nomor + ".pdf",
          tampilanCetak: ".nota-outlet",
          pilihanLampiran: { utama: "Nota A4", label: "Surat Jalan", alternatif: {
            berkas: "Surat-Jalan-" + notaWA.nomor + ".pdf",
            pesan: "Surat Jalan " + notaWA.nomor + ", " + tanggalPesanWA(notaWA.tanggal) + ". " + notaWA.baris.length +
              " barang dikirim, mohon dicek saat diterima.\n— Snara Food Central Kitchen",
            buatPdf: buatLampiranSurat,
            format: "80 mm · isi 78 mm",
          } },
        }} /></>}
    <DialogVoid open={aksi === "void"} nama="Nota Penjualan"
      deskripsi="Pembatalan dicatat di riwayat dan mengembalikan stok."
      alasan={alasan} isiAlasan={setAlasan} tutup={tutupKonfirmasi} konfirmasi={jalankan} labelAksi="Void dokumen" />
    <DialogHapus open={aksi === "hapus"} nama="draf Nota Penjualan"
      identitas={[{ label: "Nomor", value: target.nomor }]}
      deskripsi="Draf ini akan dihapus permanen." tutup={tutupKonfirmasi} konfirmasi={jalankan} />
    <AlertDialog open={aksi === "final" || aksi === "cetak"} onOpenChange={(buka) => { if (!buka) tutupKonfirmasi(); }}>
      <AlertDialogContent className={aksi === "cetak" ? "max-h-[85dvh] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden" : undefined}>
        <AlertDialogHeader>
          <AlertDialogTitle>{aksi === "cetak" ? "Cetak " + target.nomor : "Finalkan " + (target.nomor || "penjualan baru") + "?"}</AlertDialogTitle>
          <AlertDialogDescription>{aksi === "cetak" ? "Pilih dokumen yang akan dicetak."
            : "Stok CK berkurang sesuai jumlah." + (minusKonfirmasi.length ? " Ada barang yang stoknya tidak cukup:" : "")}</AlertDialogDescription>
        </AlertDialogHeader>
        {aksi === "cetak" && <div className="grid content-start gap-2 overflow-y-auto p-1"><PilihCetakan nilai={jenisCetak} ubah={(jenis) => {
          setGalatBagikan("");
          setJenisCetak(jenis);
        }} panjang={lembarSurat?.[0] ? Math.round(lembarSurat[0].tinggi / mmKePt) : undefined} />
        {cetakSurat && (siapCetakSurat?.galat || galatBagikan) && <p role="alert" className="text-sm text-destructive">
          {galatBagikan || "Surat Jalan belum bisa disiapkan. Pilih ulang untuk mencoba lagi."}
        </p>}</div>}
        {aksi === "final" && minusKonfirmasi.length > 0 && <>
          <div className="min-w-0 overflow-hidden rounded-lg border">
            <Table aria-label="Stok kurang" className="table-fixed">
              <TableHeader className="bg-muted"><TableRow>
                {["Barang", "Stok", "Dijual", "Jadi"].map((nama, i) => <TableHead key={nama} scope="col" angka={i > 0}
                  className={i > 0 ? "w-12 sm:w-16" : undefined}>{nama}</TableHead>)}
              </TableRow></TableHeader>
              <TableBody>{minusKonfirmasi.map(({ item, stok, dijual, jadi }) => <TableRow key={item.id}>
                <TableCell><span className="whitespace-normal wrap-anywhere">{item.nama}</span></TableCell>
                <TableCell angka>{formatNumber(stok)}</TableCell><TableCell angka>{formatNumber(dijual)}</TableCell>
                <TableCell angka className={merah}>{formatNumber(jadi).replace(/^-/, "−")}</TableCell>
              </TableRow>)}</TableBody>
            </Table>
          </div>
          <p className="rounded-lg bg-warning p-3 text-warning-foreground">Stok minus perlu dikoreksi lewat Log Produksi atau Stok Opname.</p>
        </>}
        <AlertDialogFooter className={aksi === "cetak" ? "max-sm:grid max-sm:grid-cols-2" : undefined}>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction
            disabled={cetakSurat && (!siapCetakSurat || siapCetakSurat.galat)} onClick={(e) => {
              // Biarkan dialog Nota menutup seperti biasa agar portal cetak kembali terbaca.
              if (cetakSurat) e.preventDefault();
              jalankan();
            }}>
            {aksi === "cetak" ? "Ya, Lanjutkan" : minusKonfirmasi.length ? "Tetap Final" : "Ya, Simpan"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>);

  const tombolBuat = !finance && <TombolAksi aksi="tambah" utama disabled={sibuk || bahan.menyegarkan} onClick={() => buka({
    nomor: "", pembeli: "", tanggal: hari, pencatat: akses.status === "aktif" ? labelPeran[akses.peran] : "Central Kitchen", baris: [], catatan: "", status: "Draf", riwayat: [],
  }, true)}>Buat dokumen</TombolAksi>;

  return nota ? (
    <section className={formHalaman}>
      <KepalaDetail judul={judul} status={nota.status} identitas={nota.nomor ? nota.nomor + " · " + nota.pembeli : nomorOtomatis} kembali={
        <Kembali href={alamat} asal={edit && nota.nomor ? "Detail Penjualan" : judul}
          buka={() => { if (edit && nota.id) void proses(async () => buka(await bacaNota(nota.id!))); else buka(); }} />
      } />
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
            <Textarea rows={1} placeholder="Contoh: Tambahkan catatan penjualan…" className={latarIsian + " min-h-9"} value={nota.catatan} disabled={!edit}
              onChange={(e) => ubah({ catatan: e.target.value })} />
          </label>
        </div>
        {edit && masterPembeli.galat && <GalatMuat galat={masterPembeli.galat} coba={masterPembeli.segarkan} />}
        {edit && masterPembeli.data && !masterPembeli.galat && !pembeliAktif.length &&
          <p className="text-sm text-muted-foreground">Belum ada pembeli aktif. Tambahkan di menu Pembeli.</p>}
      </Card>
      <Rincian key={nota.nomor + Number(edit)} nota={nota} edit={edit} bolehUbahHarga={bolehUbahHarga} minus={nota.status === "Draf" ? minus : []} katalog={bahan.data} tambah={() => setPilih(true)}
        ubah={(id, patch) => ubah({ baris: nota.baris.map((r) => r.barang === id ? { ...r, ...patch } : r) })}
        hapus={(id) => ubah({ baris: nota.baris.filter((r) => r.barang !== id) })} />
      {outletAntar && <KartuPengantaran nota={nota} edit={edit} outletId={outletAntar} hari={hari} ubah={ubah} />}
      {!edit && <Card className={kartuIsian}><RiwayatStatus baris={nota.riwayat} /></Card>}
      <BilahAksi ringkasan={<AngkaBilah label="Total" nilai={formatRupiah(total(nota))} />}
        sekunder={edit ? [
          !!nota.id && nota.status === "Draf" && { aksi: "hapus", label: "Hapus", merusak: true, jalankan: () => setAksi("hapus") },
          { aksi: "batal", label: "Batal", disabled: sibuk, jalankan: () => {
            if (nota.id) void proses(async () => buka(await bacaNota(nota.id!))); else buka();
          } },
          { aksi: "draf", label: "Simpan Draf", disabled: sibuk, jalankan: () => simpan(true) },
        ] : nota.status === "Draf" && !finance ? [
          { aksi: "hapus", label: "Hapus", merusak: true, jalankan: () => setAksi("hapus") },
          { aksi: "ubah", label: "Ubah", jalankan: () => buka(nota, true) },
        ] : nota.status === "Final" ? [
          !finance && { aksi: "void", label: "Void", merusak: true, jalankan: () => { setAlasan(""); setAksi("void"); } },
          { aksi: "wa", label: "Kirim ke WA", jalankan: () => setAksi("wa") },
        ] : []}
        utama={!finance && (edit || nota.status === "Draf")
          ? <TombolAksi aksi="simpan" utama disabled={sibuk} onClick={finalkan}>Simpan Final</TombolAksi>
          : nota.status === "Final" && <TombolAksi aksi="cetak" utama onClick={() => setAksi("cetak")}>Cetak</TombolAksi>} />
      {pilih && <PilihBarang katalog={bahan} nilai={nota.baris.map((r) => r.barang)} tutup={() => setPilih(false)} terapkan={(pilihan) => {
        const baris = pilihan.flatMap((id) => {
          const lama = nota.baris.find((r) => r.barang === id);
          if (lama) return [lama];
          const sumber = bahan.data.find((b) => b.id === id);
          if (!sumber) return [];
          const harga = String(sumber.harga ?? "");
          return [{ barang: id, snapshot: sumber, jumlah: "", harga, hargaAwal: harga, hargaDiubah: false }];
        });
        ubah({ baris });
        setPilih(false);
      }} />}
      {konfirmasi}
      {!edit && nota.status === "Final" && (lembarSurat ? <CetakSuratJalan lembar={lembarSurat} /> : <CetakNota nota={nota} />)}
    </section>
  ) : (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="grid gap-1"><h1 className={judulHalaman}>{judul}</h1></div>
        {tombolBuat}
      </header>
      {umpan}
      {dataNota.galat && <GalatMuat galat="Nota Penjualan belum bisa dimuat." coba={dataNota.segarkan} ulangGalatBiasa />}
      <TabelCK judul={judul} aksi memuat={!dataNota.data && dataNota.menyegarkan} page={page} setPage={setPage} kolom={["Nomor", "Tanggal", "Pembeli", "Barang", "Total", "Status"]} kolomAngka={["Barang", "Total"]}
        kosong={{ judul: "Belum ada dokumen penjualan", catatan: "Buat dokumen penjualan pertama.", aksi: tombolBuat,
          reset: !!(cari.trim() || filterPembeli.length || filter.length || periode[0] || periode[1]) && (() => {
            setCari(""); setFilterPembeli([]); setFilter([]); setPeriode(["", ""]); setPage(1);
          }) }}
        cari={<Input type="search" aria-label="Cari penjualan" placeholder="Cari nomor atau pembeli…" value={cari} onChange={(e) => { setCari(e.target.value); setPage(1); }} />}
        toolbar={<>
          <RentangTanggal nilai={periode} semuaTanggal ubah={(awal, akhir) => { setPeriode([awal, akhir]); setPage(1); }} />
          <ProductFilter label="Pembeli" selected={filterPembeli} values={pembeliAktif.map((p) => p.nama)} onChange={(v) => { setFilterPembeli(v); setPage(1); }} />
          <ProductFilter label="Status" selected={filter} values={statusNota} statusBaris={dasarFilter.map((d) => d.status)}
            onChange={(nilai) => { setFilter(nilai); setPage(1); }} />
        </>}
        rows={dasarFilter.filter((d) => !filter.length || filter.includes(d.status)).map((d) => {
          return {
            id: d.nomor, sel: [d.nomor, d.tanggal.split("-").reverse().join("/"), d.pembeli, formatNumber(d.totalBarang), formatRupiah(d.total), <Status key="status" nilai={d.status} />],
            aksi: <AksiBaris nama={d.nomor} jumlahMaks={jumlahMaks} tindakan={tindakanBaris(d)} />,
          };
        })} />
      {konfirmasi}
      {(aksi === "cetak" || aksi === "wa") && sasaran && (lembarSurat ? <CetakSuratJalan lembar={lembarSurat} /> : <CetakNota nota={sasaran} />)}
    </section>
  );
}
