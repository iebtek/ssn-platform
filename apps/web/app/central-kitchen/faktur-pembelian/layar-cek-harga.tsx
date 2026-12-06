"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, RotateCw, TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { bolehKelolaPembelian, labelPeran, type Peran } from "@ssn/domain/peran";
import { formatNumber, hargaDasar, hargaDipakai, parseNonNegativeNumber, perluAlasanHarga, selisihHargaRupiah } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { useAkses } from "../../masuk/sesi";
import { useJejakDetail } from "../../_kerangka/workspace-shell";
import { AngkaBilah } from "../_bersama/angka-bilah";
import { BilahAksi } from "../_bersama/bilah-aksi";
import { TombolAksi } from "../_bersama/tombol-aksi";
import { InputAngka } from "../_bersama/input-angka";
import { formHalaman } from "../_bersama/kelas-tabel";
import { formatRupiah } from "../_bersama/isian";
import { GalatMuat, GarisMemuat } from "../_bersama/muat";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../_bersama/tabel-dasar";
import { GaleriNota } from "./foto-nota";
import { LencanaPembayaran, LencanaTanpaNota } from "./lencana-pembayaran";
import { ProgresNota } from "./progres-nota";
import { TambahanNota } from "./barang-luar-po";
import { useBatalUbah } from "../_bersama/dialog-konfirmasi";
import { bacaNota, nilaiSelisih, rpcNota, type RincianCekNota } from "./data-nota";

const daftar = "/central-kitchen/faktur-pembelian/";
const waktu = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const tanggalSingkat = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short" });
const jumlah = (nilai: number | null, satuan: string) => nilai == null ? "—" : formatNumber(nilai) + " " + satuan;
const rupiah = (nilai: number | null) => nilai == null ? "—" : formatRupiah(nilai);
const angkaTabel = (nilai: number | null) => nilai == null ? "—" : formatNumber(nilai);
type Baris = RincianCekNota["baris"][number];
const hargaNota = (b: Baris) => b.nota?.hargaNota ?? null;
const jumlahNota = (b: Baris) => b.nota?.jumlahNota ?? null;
const hargaPembandingNota = (b: Baris) => b.nota?.satuanBeda ? null : hargaNota(b);
const jumlahBeda = (b: Baris) => b.luarPO !== "menunggu" && !b.nota?.satuanBeda && jumlahNota(b) !== null && jumlahNota(b) !== b.jumlah;
const tandaNota = (b: Baris) => [
  b.luarPO === "menunggu" ? "Di luar PO · menunggu konfirmasi Inventory" : b.luarPO ? "Di luar PO" : null,
  b.nota?.tidakAdaDiNota ? "Tidak ada di nota" : b.nota?.tidakTerbaca ? "Tidak terbaca" : null,
  jumlahBeda(b) ? "Nota " + jumlah(jumlahNota(b), b.satuan) + " · diterima " + jumlah(b.jumlah, b.satuan) : null,
  b.nota?.satuanBeda ? "Satuan nota beda" + (b.nota.satuanNota ? " (" + b.nota.satuanNota + ")" : "") : null,
  (b.nota?.jumlahBarisNota ?? 0) > 1 ? b.nota!.jumlahBarisNota + " baris di nota, digabung" : null,
].filter((tanda): tanda is string => tanda !== null);
const pesanBaca = {
  kunci_kosong: "AI belum aktif: kunci AI belum dipasang.",
  foto_gagal: "Foto nota tidak bisa dibuka. Unggah ulang fotonya.",
  ai_ditolak: "AI gagal membaca nota (kode: ai_ditolak). Coba Baca ulang.",
  ai_terpotong: "AI gagal membaca nota (kode: ai_terpotong). Coba Baca ulang.",
  json_rusak: "AI gagal membaca nota (kode: json_rusak). Coba Baca ulang.",
  kosong: "AI tidak menemukan baris barang di foto.",
  yakin_rendah: "AI kurang yakin, cek manual",
  berhasil: null,
};

function Pemeriksaan({ id }: { id: string }) {
  const router = useRouter();
  const detail = daftar + "?id=" + id;
  const kembaliKeDaftar = useCallback(() => router.push(daftar), [router]);
  const [data, setData] = useState<RincianCekNota>();
  useJejakDetail(data?.nomor, kembaliKeDaftar, "Cek harga", detail);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [harga, isiHarga] = useState<Record<string, string>>({});
  const [alasan, isiAlasan] = useState("");
  const [alasanTersimpan, isiAlasanTersimpan] = useState<string | null>(null);
  const [pesan, setPesan] = useState("");
  const [pesanTambahan, isiPesanTambahan] = useState("");
  const [galatSimpan, setGalatSimpan] = useState("");
  const batalUbah = useBatalUbah();
  const versi = useRef({ saat: 0 });
  const muat = useCallback(async (simpanIsian = false) => {
    const saat = ++versi.current.saat;
    try {
      const cek = await rpcNota("ck_rincian_cek_nota", { id }) as RincianCekNota;
      if (versi.current.saat === saat) {
        setData(cek);
        setGalat("");
        if (!simpanIsian) {
          isiHarga({});
          isiAlasan("");
          isiAlasanTersimpan(null);
        }
        return cek;
      }
    } catch (error) {
      if (versi.current.saat === saat) setGalat(error instanceof Error ? error.message : "Faktur tidak dapat dibuka.");
    }
  }, [id]);
  useEffect(() => {
    let aktif = true;
    const pelacak = versi.current;
    void Promise.resolve().then(() => { if (aktif) void muat(); });
    return () => { aktif = false; pelacak.saat++; };
  }, [muat]);
  useEffect(() => {
    if (data?.status !== "menunggu_baca") return;
    const interval = window.setInterval(() => { if (!document.hidden) void muat(); }, 3000);
    return () => window.clearInterval(interval);
  }, [data?.status, muat]);

  if (!data) return <>{galat ? <GalatMuat galat={galat} coba={() => void muat()} ulangGalatBiasa /> : <GarisMemuat />}
    <Link href={daftar} className="w-fit text-sm">Kembali ke Faktur Pembelian</Link></>;

  const dapatCek = data.status === "perlu_cek";
  const menunggu = data.status === "menunggu_baca";
  const kurangYakin = !data.contoh && data.penyebab === "yakin_rendah";
  const tandai = (b: Baris) => kurangYakin && (hargaNota(b) !== null || jumlahNota(b) !== null);
  const ulang = dapatCek && (kurangYakin || data.alasan === "Nota belum terbaca");
  const belumCocok = data.baris.filter((b) => b.nota?.tidakAdaDiNota || b.nota?.tidakTerbaca).length + (data.barangLuar?.length ?? 0);
  const pesanStatus = data.contoh
    ? "Mode Contoh: hasil baca dibuat otomatis, bukan dari foto. AI sungguhan aktif setelah kunci AI dipasang."
    : kurangYakin ? pesanBaca.yakin_rendah
      : ulang ? (data.penyebab && pesanBaca[data.penyebab]) || "Nota belum terbaca."
        : data.penyebab === "berhasil" && belumCocok ? "Nota terbaca. " + belumCocok + " barang belum cocok dengan Faktur, cek manual." : null;
  const siap = data.status === "siap_bayar";
  const bisaEdit = dapatCek || siap;
  const tanpaNota = !!data.alasanTanpaNota;
  const diterima = data.baris.filter((b) => b.luarPO !== "menunggu");
  const barangMenunggu = data.baris.filter((b) => b.luarPO === "menunggu");
  const labelHarga = data.po ? "Harga PO" : "Harga Faktur";
  const dasar = (b: Baris) => b.luarPO ? null : hargaDasar(b.harga, b.hargaPO);
  const bawaan = (b: Baris) => b.luarPO ? b.harga
    : hargaDipakai(b.harga, b.hargaPO, hargaPembandingNota(b), siap || alasanTersimpan !== null);
  const isian = (b: Baris) => harga[b.id] ?? (bawaan(b) == null ? "" : formatNumber(bawaan(b)!));
  const nilai = (b: Baris) => parseNonNegativeNumber(isian(b)) ?? null;
  const diubah = data.baris.some((b) => nilai(b) !== bawaan(b)) || alasan !== (alasanTersimpan ?? "");
  const tampilkanFaktur = siap && !diubah;
  const selisih = (b: Baris) => selisihHargaRupiah(nilai(b), dasar(b), b.jumlah);
  const total = (harga: (b: Baris) => number | null, qty: (b: Baris) => number | null = (b) => b.jumlah,
    baris = diterima) => baris.every((b) => harga(b) !== null && qty(b) !== null)
      ? baris.reduce((sum, b) => sum + Math.round(harga(b)! * qty(b)!), 0) : null;
  const totalDipakai = total(nilai);
  const barisDasar = diterima.filter((b) => !b.luarPO);
  const totalSelisih = barisDasar.every((b) => selisih(b) !== null)
    ? barisDasar.reduce((sum, b) => sum + selisih(b)!, 0) : null;
  const ralat = (b: Baris, ambilPO = false) => {
    if (ambilPO) return jumlahBeda(b) || b.nota?.satuanBeda === true;
    const harga = nilai(b);
    if (harga === null) return false;
    return perluAlasanHarga(harga, dasar(b), hargaPembandingNota(b), { jumlahBeda: jumlahBeda(b), satuanBeda: b.nota?.satuanBeda });
  };
  const selisihJumlah = data.baris.filter(jumlahBeda).map((b) => {
    const delta = jumlahNota(b)! - b.jumlah;
    const nilai = hargaNota(b);
    return "Nota menagih " + jumlah(Math.abs(delta), b.satuan) + " " + b.nama +
      (delta > 0 ? " lebih banyak" : " lebih sedikit") + " dari yang diterima" +
      (nilai === null ? "." : " (" + rupiah(Math.abs(delta * nilai)) + ").");
  });
  const totalNota = data.totalNota ?? total(hargaNota, jumlahNota);
  const tandaBaris = (b: Baris) => tandaNota(b).map((tanda) =>
    <span key={tanda} className="w-fit rounded bg-warning px-1.5 py-0.5 text-xs text-warning-foreground">{tanda}</span>);
  const sel = (angka: number | null) => <span className={angka === null ? undefined : angka === 0
    ? "text-success-foreground" : angka < 0 ? "font-semibold text-success-foreground" : "font-semibold text-destructive"}>
    {angka === 0 ? "cocok" : nilaiSelisih(angka)}</span>;
  function mulaiUbah() {
    setPesan("");
    setGalatSimpan("");
  }
  function isianHarga(b: Baris) {
    return <InputAngka aria-label={"Penyesuaian Harga " + b.nama} desimal={3} disabled={sibuk || !bisaEdit}
      className={"w-full text-right tabular-nums sm:ml-auto sm:w-24 " + (nilai(b) !== bawaan(b) ? "border-primary" : "")}
      value={isian(b)} ubah={(isi) => { isiHarga((lama) => ({ ...lama, [b.id]: isi })); mulaiUbah(); }} />;
  }
  function batalEdit() {
    batalUbah.batal(diubah, () => {
      if (!siap) { router.push(detail); return; }
      isiHarga({});
      isiAlasan(alasanTersimpan ?? "");
      mulaiUbah();
    });
  }
  async function tambahBarang(indeks: number, bahanId: string) {
    if (!data || sibuk) return;
    if (!alasan.trim()) {
      setGalatSimpan("Isi alasan menambahkan barang di luar PO.");
      document.getElementById("alasan-cek-harga")?.focus();
      return;
    }
    setSibuk(true);
    setGalatSimpan("");
    try {
      await rpcNota("ck_tambah_barang_luar_po", { id, upaya: data.upaya, indeks, bahan_id: bahanId, alasan });
      setPesan("");
      isiPesanTambahan("Barang ditambahkan dari nota. Faktur menunggu Inventory mengonfirmasi jumlah yang diterima.");
      await muat(true);
    } catch (error) {
      setGalatSimpan(error instanceof Error ? error.message : "Barang belum ditambahkan.");
    } finally { setSibuk(false); }
  }
  async function simpan(keputusan: "setujui" | "ubah") {
    if (!data || sibuk) return;
    const ubah = keputusan === "ubah";
    if (ubah && data.baris.some((b) => nilai(b) === null)) {
      setGalatSimpan("Isi harga yang benar untuk setiap barang.");
      return;
    }
    if (data.baris.some((b) => ralat(b, !ubah)) && !alasan.trim()) {
      setGalatSimpan(tanpaNota ? "Isi alasan jika harga berbeda dari " + (data.po ? "PO." : "Faktur.")
        : data.baris.some((b) => jumlahBeda(b) || b.nota?.satuanBeda)
          ? "Isi alasan jika jumlah atau satuan nota berbeda." : "Isi alasan jika harga berbeda dari nota.");
      return;
    }
    setSibuk(true);
    mulaiUbah();
    try {
      await rpcNota("ck_putuskan_harga_nota", { id, upaya: data.upaya, revisi: data.revisi,
        keputusan, harga: Object.fromEntries(data.baris.map((b) => [b.id, nilai(b)])), alasan });
      window.dispatchEvent(new Event("ssn:mutasi-ck"));
      isiPesanTambahan("");
      const hasil = await muat(true);
      if (hasil) {
        isiHarga({});
        isiAlasan(alasan.trim());
        isiAlasanTersimpan(alasan.trim());
        const tersimpan = siap ? "Perubahan harga tersimpan." : "Harga Faktur tersimpan.";
        setPesan(hasil.status === "siap_bayar" ? (siap ? tersimpan : tersimpan + " Faktur siap dibayar.")
          : hasil.status === "perlu_cek" && hasil.baris.some((b) => b.luarPO === "menunggu")
            ? tersimpan + " Menunggu konfirmasi Inventory." : tersimpan);
      }
    } catch (error) {
      setGalatSimpan(error instanceof Error ? error.message : "Keputusan belum tersimpan.");
    } finally { setSibuk(false); }
  }

  async function bacaUlang() {
    setSibuk(true);
    try {
      await bacaNota({ id, ulang: true });
      await muat();
    } catch {
      setGalat("Nota belum terbaca.");
    } finally { setSibuk(false); }
  }

  return (
    <article className={formHalaman + " min-w-0"}>
      <Link href={detail} className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft size={14} />Kembali ke {data.nomor}</Link>
      <header className="grid gap-1 max-sm:rounded-lg max-sm:border max-sm:bg-card max-sm:p-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight max-sm:sr-only">Cek harga {data.nomor}</h1>
          <p className="mr-auto font-semibold sm:hidden">{data.nomor}</p>
          <LencanaPembayaran nilai={data.status} />{tanpaNota && <LencanaTanpaNota />}{data.contoh && <span className="rounded-full bg-warning px-2 py-0.5 text-xs font-semibold text-warning-foreground">Contoh</span>}
        </div>
        <p className="text-sm text-muted-foreground sm:hidden">{data.supplier} · {tanggalSingkat.format(new Date(data.tanggal + "T00:00:00+07:00"))}</p>
        <p className="text-sm text-muted-foreground max-sm:hidden">{data.supplier} · {data.po ?? "Tanpa PO"} · diterima
          {data.peran ? " " + labelPeran[data.peran as Peran] : ""} {waktu.format(new Date(data.dibuat))}
          {data.selesai && " · dibaca " + waktu.format(new Date(data.selesai))}</p>
        {tanpaNota && <p className="text-sm text-muted-foreground">Alasan: {data.alasanTanpaNota}</p>}
      </header>
      {galat && <GalatMuat galat={galat} coba={() => void muat()} ulangGalatBiasa />}
      {pesan && <p role="status" className={"rounded-lg border p-3 " + (siap
        ? "bg-success text-success-foreground" : "bg-warning text-warning-foreground")}>{pesan}</p>}
      {pesanTambahan && <p role="status" className="rounded-lg bg-warning p-3 text-warning-foreground">{pesanTambahan}</p>}
      {!!data.barangDitolak?.length && <p className="rounded-lg border bg-muted p-3">
        Tidak diterima Inventory: {data.barangDitolak.map((nama, i) => <span key={nama + i} className="block">{nama}</span>)}
      </p>}
      {pesanStatus && <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-warning p-3 text-warning-foreground">
        <p>{pesanStatus}</p>
        {ulang &&
          <Button type="button" variant="outline" disabled={sibuk} onClick={() => void bacaUlang()}><RotateCw />Baca ulang</Button>}
      </div>}
      {tanpaNota && dapatCek && <p className="rounded-lg border bg-warning p-3 text-warning-foreground">
        {data.po ? "Faktur tanpa nota. Periksa harga dengan PO, lalu Simpan harga."
          : "Faktur tanpa nota dan tanpa PO: harga diketik Inventory. Cek dengan harga pasar, lalu Simpan harga."}
      </p>}
      <div className="grid min-w-0 items-start gap-4 max-sm:contents lg:grid-cols-[calc(var(--spacing)*64)_minmax(0,1fr)]">
        <GaleriNota foto={data.foto} besar barang={tanpaNota} />
        {menunggu ? <ProgresNota id={id} foto={data.foto.length} /> : <div className="min-w-0 sm:overflow-hidden sm:rounded-lg sm:border sm:bg-card">
          <div className="hidden sm:block">
            <Table aria-label="Perbandingan harga nota">
              <TableHeader className="bg-muted"><TableRow>
                {["Barang", "Diterima", ...(!tanpaNota ? ["Jml di Nota"] : []), labelHarga, "Harga nota", "Penyesuaian Harga", "Selisih dari " + (data.po ? "PO" : "Faktur") + " (Rp)"].map((label, i) =>
                  <TableHead key={label} scope="col" angka={i > 0}>{label}</TableHead>)}
              </TableRow></TableHeader>
              <TableBody>{data.baris.map((b) => <TableRow key={b.id}
                className={b.nota?.hargaBeda ? "bg-destructive/10" : tandaNota(b).length ? "bg-warning/60" : undefined}>
                <TableCell className="font-medium"><div className="grid gap-1">{b.nama}{tandaBaris(b)}</div></TableCell>
                <TableCell angka>{jumlah(b.luarPO === "menunggu" ? null : b.jumlah, b.satuan)}</TableCell>
                {!tanpaNota && <TableCell angka>{jumlah(jumlahNota(b), b.nota?.satuanNota ?? b.satuan)}</TableCell>}
                <TableCell angka>{angkaTabel(dasar(b))}</TableCell>
                <TableCell angka>{tanpaNota ? "Tanpa nota" : angkaTabel(hargaNota(b))}
                  {b.nota?.satuanBeda && hargaNota(b) !== null && "/" + b.nota.satuanNota}
                  {tandai(b) && <span className="block text-xs text-muted-foreground">Cek manual</span>}
                  {!tanpaNota && hargaNota(b) === null && !b.nota?.tidakAdaDiNota && !b.nota?.tidakTerbaca &&
                    <span className="block text-xs text-muted-foreground">Tidak terbaca</span>}
                </TableCell>
                <TableCell angka>{isianHarga(b)}</TableCell><TableCell angka>{sel(selisih(b))}</TableCell>
              </TableRow>)}
                <TableRow className="font-semibold"><TableCell colSpan={tanpaNota ? 2 : 3}>Total</TableCell>
                  <TableCell angka>{angkaTabel(total(dasar, undefined, barisDasar))}</TableCell><TableCell angka>{tanpaNota ? null : angkaTabel(totalNota)}</TableCell>
                  <TableCell angka>{angkaTabel(totalDipakai)}</TableCell><TableCell angka>{sel(totalSelisih)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
          <ul aria-label="Perbandingan harga nota" className="divide-y border-y sm:hidden">
            {data.baris.map((b) => <li key={b.id} className="grid gap-1.5 py-3">
              <div className="flex items-start justify-between gap-2 text-sm">
                <strong>{b.nama} · {jumlah(b.luarPO === "menunggu" ? null : b.jumlah, b.satuan)}</strong>{sel(selisih(b))}
              </div>
              <p className="text-sm text-muted-foreground">{data.po ? "PO" : "Faktur"} {rupiah(dasar(b))} · {tanpaNota
                ? "Tanpa nota" : b.nota?.tidakAdaDiNota ? "Tidak ada harga nota" : hargaNota(b) === null ? "Nota tidak terbaca"
                  : "nota " + rupiah(hargaNota(b)) + "/" + (b.nota?.satuanNota ?? b.satuan)}</p>
              {tandaBaris(b)}
              {tandai(b) && <p className="text-xs text-muted-foreground">Cek manual</p>}
              <label className="grid gap-1 text-xs text-muted-foreground">Penyesuaian Harga · Rp/{b.satuan}{isianHarga(b)}</label>
            </li>)}
          </ul>
          {!tanpaNota && totalNota !== null && totalDipakai !== null && totalNota !== totalDipakai && <div
            className="m-3 flex items-start gap-2 rounded-lg border bg-card p-3 text-sm">
            <TriangleAlert aria-hidden className="size-4 shrink-0 text-warning-foreground" />
            <div><strong>Total nota {rupiah(totalNota)} · Total bayar {rupiah(totalDipakai)}.</strong>
              {selisihJumlah.length > 0 && <p>{selisihJumlah.join(" ")} Yang dibayar tetap jumlah diterima.</p>}</div>
          </div>}
          {dapatCek && !!data.barangLuar?.length &&
            <TambahanNota baris={data.barangLuar} sibuk={sibuk} tambah={(indeks, bahanId) => void tambahBarang(indeks, bahanId)} />}
          {bisaEdit && <label className="mt-3 grid gap-1.5 text-sm font-medium sm:px-4 sm:pb-3">
            <span>Alasan {data.baris.some((b) => ralat(b)) && <span className="text-destructive" aria-hidden>* </span>}
              <span id="petunjuk-alasan-cek-harga" className="font-normal text-muted-foreground">(wajib bila Penyesuaian Harga beda dari {tanpaNota ? data.po ? "PO" : "harga Faktur" : "harga nota, atau jumlah di nota beda"})</span></span>
            <Textarea id="alasan-cek-harga" aria-label="Alasan" aria-describedby="petunjuk-alasan-cek-harga"
              rows={3} className="field-sizing-fixed min-h-0 bg-background dark:bg-background"
              required={data.baris.some((b) => ralat(b))} value={alasan} disabled={sibuk}
              onChange={(e) => { isiAlasan(e.target.value); mulaiUbah(); }}
              placeholder="Contoh: supplier salah tulis, sudah konfirmasi" />
            {galatSimpan && <span role="alert" className="text-destructive">{galatSimpan}</span>}
          </label>}
        </div>}
      </div>
      {(menunggu || bisaEdit) && (
        <BilahAksi
          ringkasan={<div className="min-w-0">
            <AngkaBilah label="Total bayar" nilai={rupiah(menunggu ? null : totalDipakai)} />
            {barangMenunggu.map((b) => <p key={b.id} className="text-xs text-muted-foreground">
              {b.nama} dihitung setelah dikonfirmasi Inventory
            </p>)}
          </div>}
          sekunder={[
            !menunggu && !tampilkanFaktur && { aksi: "batal", label: "Batal", disabled: sibuk, jalankan: batalEdit },
            !siap && { aksi: "pakai-po", label: data.po ? "Pakai Harga PO" : "Pakai Harga Faktur",
              disabled: sibuk || menunggu, jalankan: () => void simpan("setujui"),
            },
          ]}
          utama={tampilkanFaktur
            ? <TombolAksi type="button" aksi="lihat" utama disabled={sibuk} onClick={() => router.push(detail)}>Lihat Faktur</TombolAksi>
            : <TombolAksi type="button" aksi="setujui" utama disabled={sibuk || menunggu} onClick={() => void simpan("ubah")}>
                {siap ? "Simpan perubahan" : "Pakai Penyesuaian Harga"}
              </TombolAksi>}
        />
      )}
      {batalUbah.dialog}
    </article>
  );
}

export default function AksesCekHarga({ id }: { id: string }) {
  const akses = useAkses();
  if (akses.status !== "aktif") return <GarisMemuat />;
  if (!bolehKelolaPembelian(akses.peran)) return <div><h1 className="text-2xl font-bold">Halaman ini bukan untuk peranmu</h1>
    <Link href={daftar}>Kembali ke Faktur Pembelian</Link></div>;
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return <div><h1>Faktur tidak ditemukan</h1><Link href={daftar}>Kembali ke Faktur Pembelian</Link></div>;
  return <Pemeriksaan key={id} id={id} />;
}
