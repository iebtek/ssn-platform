"use client";
import { useState } from "react";
import { RotateCw } from "lucide-react";
import { formatNumber, hargaDasar, hargaDipakai, invoiceSubtotal, parseNonNegativeNumber, perluAlasanHarga } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { AngkaBilah } from "../../central-kitchen/_bersama/angka-bilah";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { KembaliInduk, PesanInduk, galat as bacaGalat } from "../../central-kitchen/_bersama/induk";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { formatRupiah } from "../../central-kitchen/_bersama/isian";
import { formHalaman } from "../../central-kitchen/_bersama/kelas-tabel";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../central-kitchen/_bersama/tabel-dasar";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { TampilanProgresNota } from "../../central-kitchen/faktur-pembelian/progres-nota";
import { GaleriNota } from "../../central-kitchen/faktur-pembelian/foto-nota";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { LencanaPemeriksaan } from "./lencana";
import { storageNotaOutlet } from "./nota";
import { alamatFaktur, bacaUlangNota, rpcFaktur, type Baris, type Detail } from "./data";

const rupiah = (n: number | null) => n == null ? "—" : formatRupiah(n);
const beda = (n: number) => (n > 0 ? "+" : n < 0 ? "−" : "") + formatRupiah(Math.abs(n));
const tanggal = (t: string, tahun: boolean) => new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short",
  ...(tahun ? { year: "numeric" } : {}) }).format(new Date(t + "T00:00:00+07:00"));
const bacaTeks = (s: string) => parseNonNegativeNumber(s) ?? null;
// Sama dengan round() di SQL: perkalian tepat, setengah menjauhi nol (float biasa memberi 2,32 × 6,25 = 14).
const kali = (jumlah: number, harga: number) => Math.sign(harga) * invoiceSubtotal(formatNumber(jumlah), formatNumber(Math.abs(harga)));
const gagalBaca = ["Nota belum terbaca", "AI kurang yakin, cek manual"];

export function CekHarga({ d, kembali, selesai, muatUlang }: { d: Detail; kembali: () => void; selesai: (pesan: string) => void; muatUlang: () => void }) {
  const [harga, setHarga] = useState<Record<string, string>>({});
  const [alasan, setAlasan] = useState("");
  const [salah, setSalah] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const batal = useBatalUbah();
  const tanpa = !!d.alasan_tanpa_nota;
  const menunggu = d.cek === "Menunggu baca" && !d.boleh_cek;
  const dibaca = d.cek === "Menunggu baca";
  const label = d.po_id ? "PO" : "Faktur";
  const cocok = (b: Baris) => tanpa ? undefined : d.kecocokan?.find((k) => k.id === b.id);
  const nota = (b: Baris) => cocok(b)?.hargaSatuanFaktur ?? cocok(b)?.hargaNota ?? null;
  const jumlahNota = (b: Baris) => cocok(b)?.jumlahNota ?? null;
  // Harga nota bersatuan lain tidak boleh jadi isian awal atau dijumlahkan.
  const setara = (b: Baris) => cocok(b)?.satuanBeda ? null : nota(b);
  const dasar = (b: Baris) => hargaDasar(b.harga_satuan, b.harga_po);
  const bawaan = (b: Baris) => hargaDipakai(b.harga_satuan, dasar(b), setara(b), false);
  const isian = (b: Baris) => harga[b.id] ?? (bawaan(b) == null ? "" : formatNumber(bawaan(b)!));
  const nilai = (b: Baris) => harga[b.id] === undefined ? bawaan(b) : bacaTeks(harga[b.id]);
  const qty = (b: Baris) => b.qty ?? 0;
  const selisih = (b: Baris) => { const n = nilai(b), d = dasar(b); return n === null || d === null ? null : kali(qty(b), n - d); };
  const wajibAlasan = d.baris.some((b) => { const n = nilai(b); return n !== null && perluAlasanHarga(n, dasar(b), nota(b), cocok(b)); });
  const pulang = () => batal.batal(Object.keys(harga).length > 0 || !!alasan, kembali);
  const jumlahkan = (ambil: (b: Baris) => number | null) =>
    d.baris.every((b) => ambil(b) !== null) ? d.baris.reduce((s, b) => s + ambil(b)!, 0) : null;
  const totalDasar = jumlahkan((b) => dasar(b) == null ? null : kali(qty(b), dasar(b)!));
  const totalNota = jumlahkan((b) => setara(b) == null ? null : kali(qty(b), setara(b)!));
  const totalSelisih = jumlahkan(selisih);
  const total = d.baris.reduce((s, b) => s + kali(qty(b), nilai(b) ?? 0), 0);

  async function terapkan(pakaiDasar: boolean) {
    if (sibuk || menunggu) return;
    if (d.baris.some((b) => (pakaiDasar ? dasar(b) : nilai(b)) === null)) { setSalah("Isi harga yang benar untuk setiap barang."); return; }
    if (!pakaiDasar && wajibAlasan && !alasan.trim()) {
      setSalah("Isi alasan jika harga berbeda dari " + (tanpa ? label + "." : "nota.")); return;
    }
    setSibuk(true); setGalat("");
    try {
      await rpcFaktur("outlet_aksi_faktur", { id: d.id, revisi: d.revisi, permintaan: crypto.randomUUID(), aksi: "cek", alasan: alasan.trim() || undefined,
        ...(pakaiDasar ? { pakai: "dasar" as const } : { harga: Object.fromEntries(d.baris.map((b) => [b.id, nilai(b)!])) }) });
      selesai("Harga sudah dicek. Total Faktur diperbarui.");
    } catch (e) { setGalat(bacaGalat(e)); }
    finally { setSibuk(false); }
  }
  async function bacaUlang() {
    setGalat("");
    try { await bacaUlangNota(d.id); muatUlang(); }
    catch (e) { setGalat(bacaGalat(e)); }
  }
  function isianHarga(b: Baris, hp: boolean) {
    const n = nilai(b), panjang = b.satuan.length > 3;
    return <div className="grid gap-1 text-right">
      <div className={"relative w-full sm:ml-auto " + (panjang ? "sm:w-32" : "sm:w-24")}>
        {hp && <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs text-muted-foreground">Rp</span>}
        <InputAngka aria-label={"Penyesuaian Harga Satuan " + b.nama} aria-description={"per " + b.satuan} desimal={3} value={isian(b)}
          ubah={(v) => { setHarga({ ...harga, [b.id]: v }); setSalah(""); }}
          className={"w-full pl-1 text-right tabular-nums " + (hp ? "pl-8 " : "") + (panjang ? "pr-16" : "pr-9") + (n !== bawaan(b) ? " border-primary" : "")} />
        <span aria-hidden className={"pointer-events-none absolute inset-y-0 right-2 flex items-center text-xs text-muted-foreground " + (panjang ? "max-w-14" : "max-w-7")}>
          <span className="truncate">/{b.satuan}</span></span>
      </div>
      <span className="text-xs text-muted-foreground">{n == null ? "—" : "= " + formatRupiah(kali(qty(b), n))}</span>
    </div>;
  }
  const sel = (n: number | null) => <span className={n === null ? undefined : n === 0 ? (tanpa ? "text-success-foreground" : "text-muted-foreground")
    : n < 0 ? "font-semibold text-success-foreground" : "font-semibold text-destructive"}>
    {n === null ? "—" : n === 0 ? (tanpa ? "cocok" : "sama dengan " + label) : beda(n)}</span>;
  const tanda = (b: Baris) => b.harga_satuan == null && <span className="block text-xs text-warning-foreground">Belum ditautkan</span>;
  const nilaiNota = (b: Baris) => tanpa ? "Tanpa nota" : nota(b) === null ? "Cek manual"
    : rupiah(nota(b)) + (cocok(b)?.satuanBeda && cocok(b)?.satuanNota ? "/" + cocok(b)!.satuanNota : "");
  const jumlahDiNota = (b: Baris) => jumlahNota(b) === null ? "—" : formatNumber(jumlahNota(b)!) + " " + (cocok(b)?.satuanNota ?? b.satuan);

  return <article className={formHalaman + " min-w-0 [&>*]:shrink-0"}>
    <KembaliInduk judul="Faktur Pembelian" href={alamatFaktur} kembali={pulang} />
    <header className="grid gap-1 max-sm:rounded-lg max-sm:border max-sm:bg-card max-sm:p-3">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-bold tracking-tight max-sm:sr-only">Cek harga {d.nomor}</h1>
        <p className="mr-auto font-semibold sm:hidden">{d.nomor}</p><LencanaPemeriksaan d={d} />
      </div>
      <p className="text-sm text-muted-foreground"><span className="sm:hidden">{d.supplier_nama} · {tanggal(d.tanggal, false)}</span>
        <span className="max-sm:hidden">{d.supplier_nama} · {d.nomor_po ?? "Tanpa PO"} · diterima {d.pencatat ?? "—"} {tanggal(d.tanggal, true)}</span></p>
      {tanpa && <p className="text-sm text-muted-foreground">Alasan · {d.alasan_tanpa_nota}</p>}
    </header>
    {tanpa && <PesanInduk menunggu>Faktur tanpa nota. Periksa harga dengan {d.po_id ? "PO" : "harga pasar"} sebelum menyimpan.</PesanInduk>}
    {!tanpa && !dibaca && !d.alasan_cek && !!d.kecocokan?.length && <p role="status" className="rounded-lg border bg-success p-3 text-success-foreground">AI selesai membaca nota. Periksa harga lalu simpan.</p>}
    {!tanpa && !menunggu && (dibaca || !!d.alasan_cek) && <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-warning p-3 text-warning-foreground">
      <p>{dibaca ? "Nota belum terbaca" : d.alasan_cek}</p>
      {(dibaca || gagalBaca.includes(d.alasan_cek!)) && <Button type="button" variant="outline" onClick={() => void bacaUlang()}><RotateCw aria-hidden />Baca ulang</Button>}
    </div>}
    {menunggu ? <div className="grid min-w-0 items-start gap-4 max-sm:contents lg:grid-cols-[calc(var(--spacing)*64)_minmax(0,1fr)]">
      <GaleriNota foto={d.foto} besar barang={tanpa} simpanan={storageNotaOutlet} />
      <TampilanProgresNota foto={d.foto.length} mulai={d.mulai_baca} po={d.nomor_po} />
    </div> : <div><GaleriNota foto={d.foto} barang={tanpa} simpanan={storageNotaOutlet} /></div>}
    {!menunggu && <div className="min-w-0 sm:overflow-hidden sm:rounded-lg sm:border sm:bg-card">
      <div className="hidden sm:block">
        <Table aria-label="Perbandingan harga nota">
          <TableHeader className="bg-muted"><TableRow>
            {["Barang", "Diterima", ...(!tanpa ? ["Jml di Nota"] : []), "Harga " + label, "Harga nota", "Penyesuaian Harga Satuan",
              "Selisih dari " + label + " (Rp)"].map((v, i) => <TableHead key={v} angka={i > 0} className="whitespace-normal">{v}</TableHead>)}
          </TableRow></TableHeader>
          <TableBody>{d.baris.map((b) => <TableRow key={b.id} className={cocok(b)?.satuanBeda || setara(b) !== null && dasar(b) !== null && setara(b) !== dasar(b) ? "bg-destructive/10" : undefined}>
            <TableCell className="font-medium">{b.nama}{tanda(b)}</TableCell>
            <TableCell angka>{formatNumber(qty(b))} {b.satuan}</TableCell>
            {!tanpa && <TableCell angka>{jumlahDiNota(b)}</TableCell>}
            <TableCell angka>{rupiah(dasar(b))}</TableCell><TableCell angka>{nilaiNota(b)}</TableCell>
            <TableCell angka>{isianHarga(b, false)}</TableCell><TableCell angka>{sel(selisih(b))}</TableCell>
          </TableRow>)}
          <TableRow className="font-semibold"><TableCell colSpan={tanpa ? 2 : 3}>Total</TableCell>
            <TableCell angka>{rupiah(totalDasar)}<span className="block text-xs font-normal text-muted-foreground">total {label}</span></TableCell>
            <TableCell angka>{rupiah(totalNota)}</TableCell>
            <TableCell angka>{formatRupiah(total)}<span className="block text-xs font-normal text-muted-foreground">total faktur</span></TableCell>
            <TableCell angka>{totalSelisih === null ? "—" : beda(totalSelisih)}</TableCell>
          </TableRow></TableBody>
        </Table>
      </div>
      <ul aria-label="Perbandingan harga nota di HP" className="divide-y border-y sm:hidden">
        {d.baris.map((b) => <li key={b.id} className="grid gap-1.5 py-3 text-sm">
          <div className="flex items-start justify-between gap-2"><strong>{b.nama} · {formatNumber(qty(b))} {b.satuan}</strong>{sel(selisih(b))}</div>
          <p className="text-muted-foreground">Harga {label} {rupiah(dasar(b))} · {tanpa ? "Tanpa nota" : "Nota " + nilaiNota(b)}</p>
          {tanda(b)}<span className="text-xs text-muted-foreground">Penyesuaian Harga Satuan · per {b.satuan}</span>{isianHarga(b, true)}
        </li>)}
        <li className="grid gap-1 py-3 text-sm"><strong>Total faktur {formatRupiah(total)}</strong>
          <span className="text-muted-foreground">Total {label} {rupiah(totalDasar)} · Selisih {totalSelisih === null ? "—" : beda(totalSelisih)}</span>
          {totalNota !== null && <span className="text-muted-foreground">Total nota {formatRupiah(totalNota)}</span>}</li>
      </ul>
      <label className="mt-3 grid gap-1.5 text-sm font-medium sm:px-4 sm:pb-3">
        <span>Alasan {wajibAlasan && <span className="text-destructive" aria-hidden>* </span>}
          <span className="font-normal text-muted-foreground">{tanpa ? "(wajib bila Penyesuaian Harga Satuan beda dari " + (d.po_id ? "PO)" : "harga Faktur)")
            : "(wajib bila Penyesuaian Harga Satuan beda dari harga nota, atau jumlah di nota beda)"}</span></span>
        <Textarea aria-label="Alasan" required={wajibAlasan} rows={3} className="field-sizing-fixed min-h-0 bg-background dark:bg-background" value={alasan}
          onChange={(e) => { setAlasan(e.target.value); setSalah(""); }} placeholder="Contoh: supplier salah tulis, sudah konfirmasi" />
        {salah && <span role="alert" className="font-normal text-destructive">{salah}</span>}
      </label>
    </div>}
    <BilahAksi ringkasan={<div>{galat && <PesanInduk gagal>{galat}</PesanInduk>}<AngkaBilah label="Total Faktur" nilai={menunggu ? "—" : formatRupiah(total)} /></div>}
      sekunder={[{ aksi: "batal", label: "Batal", disabled: sibuk, jalankan: pulang },
        { aksi: "pakai-po", label: "Pakai Harga " + label, disabled: menunggu || sibuk, jalankan: () => void terapkan(true) }]}
      utama={<TombolAksi type="button" aksi="setujui" utama disabled={menunggu || sibuk} onClick={() => void terapkan(false)}>Pakai Penyesuaian Harga</TombolAksi>} />
    {batal.dialog}
  </article>;
}
