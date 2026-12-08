"use client";

import Link from "next/link";
import { WalletTerputus } from "../../_finance/status-wallet";
import { KartuJatuhTempo } from "../../_finance/kartu-jatuh-tempo";
import { useEffect, useState } from "react";
import { Wallet } from "lucide-react";
import { Input } from "../../gaya/b/_ui/input";
import { Card } from "../../gaya/b/_ui/card";
import { useAkses } from "../../masuk/sesi";
import { bolehBayarSupplier } from "@ssn/domain/peran";
import { AngkaBilah } from "../../central-kitchen/_bersama/angka-bilah";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { formHalaman } from "../../central-kitchen/_bersama/kelas-tabel";
import { BilahFilter } from "../../central-kitchen/_bersama/bilah-filter";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { formatRupiah, formatTanggal, formatNumber } from "../../central-kitchen/_bersama/isian";
import { GalatMuat, KerangkaMuat } from "../../central-kitchen/_bersama/muat";
import { Pagination } from "../../central-kitchen/_bersama/pagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../central-kitchen/_bersama/tabel-dasar";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { LencanaTanpaNota } from "../../central-kitchen/faktur-pembelian/lencana-pembayaran";
import { katalog, type Dok, type Katalog } from "../../central-kitchen/purchase-order/data";
import { ringkasanWallet } from "./data";
import { DialogBayar } from "./dialog-bayar";

const kunciPilihan = "ssn:pembayaran-supplier:pilihan";
const kolom = ["Faktur", "Tanggal", "Total bayar (Rp)"];
export default function PembayaranSupplier() {
  const akses = useAkses();
  const boleh = akses.status === "aktif" && bolehBayarSupplier(akses.peran);
  const [wallet, setWallet] = useState<Awaited<ReturnType<typeof ringkasanWallet>>>();
  const [data, setData] = useState<Katalog>();
  const [galat, setGalat] = useState<string>();
  const [muat, setMuat] = useState(0);
  const [cari, setCari] = useState("");
  const [supplierFilter, setSupplierFilter] = useState<string[]>([]);
  const [pilihan, setPilihan] = useState<string[]>([]);
  const [halaman, setHalaman] = useState(1);
  const [ukuran, setUkuran] = useState(25);
  const [bayar, setBayar] = useState(false);
  const [pesan, setPesan] = useState("");

  useEffect(() => {
    if (!boleh) return;
    let hidup = true;
    void katalog("faktur").then((hasil) => {
      if (!hidup) return;
      setData(hasil);
      try {
        const tersimpan: unknown = JSON.parse(sessionStorage.getItem(kunciPilihan) ?? "[]");
        if (Array.isArray(tersimpan)) setPilihan(tersimpan.filter((id): id is string => typeof id === "string"));
      } catch { /* Pilihan sementara boleh hilang saat storage tidak tersedia. */ }
    }, (e: unknown) => { if (hidup) setGalat(e instanceof Error ? e.message : "Gagal memuat Faktur."); });
    return () => { hidup = false; };
  }, [boleh, muat]);

  useEffect(() => {
    if (!boleh) return;
    let hidup = true;
    function periksa() {
      if (document.visibilityState !== "visible") return;
      void ringkasanWallet().then((hasil) => { if (hidup) setWallet(hasil); }, () => {});
    }
    periksa();
    const interval = window.setInterval(periksa, 15_000);
    return () => { hidup = false; window.clearInterval(interval); };
  }, [boleh, muat]);

  function pilih(ids: string[]) {
    setPilihan(ids);
    try { sessionStorage.setItem(kunciPilihan, JSON.stringify(ids)); } catch { /* Centangan tetap dapat diubah. */ }
  }
  const siap = data?.daftar.filter((d) => d.status === "Diterima" && d.statusBayar === "siap_bayar") ?? [];
  const perluCek = data?.daftar.filter((d) => d.status === "Diterima" && d.statusBayar === "perlu_cek").length ?? 0;
  const terpilih = siap.filter((d) => pilihan.includes(d.id));
  const supplierAktif = terpilih[0]?.supplier;
  const nama = (id: string) => data?.supplier.find((s) => s.id === id)?.nama ?? "Supplier terhapus";
  const total = terpilih.reduce((sum, d) => sum + d.total, 0);
  const nilaiCari = cari.trim().toLowerCase();
  const hasil = siap.filter((d) => (!supplierFilter.length || supplierFilter.includes(nama(d.supplier)))
    && [nama(d.supplier), d.nomor].some((s) => s.toLowerCase().includes(nilaiCari)));
  const halamanMaks = Math.max(1, Math.ceil(hasil.length / ukuran));
  const halamanKini = Math.min(halaman, halamanMaks);
  const grup = new Map<string, Dok[]>();
  for (const d of hasil.slice((halamanKini - 1) * ukuran, halamanKini * ukuran)) {
    const baris = grup.get(d.supplier) ?? [];
    baris.push(d);
    grup.set(d.supplier, baris);
  }

  function centang(d: Dok, nonaktif: boolean) {
    return <input type="checkbox" className="size-4 shrink-0 accent-foreground" aria-label={"Pilih " + d.nomor}
      disabled={nonaktif} checked={pilihan.includes(d.id)}
      onChange={(e) => pilih(e.target.checked ? [...pilihan, d.id] : pilihan.filter((id) => id !== d.id))} />;
  }
  function centangSupplier(supplier: string) {
    const ids = siap.filter((d) => d.supplier === supplier).map((d) => d.id);
    return <input type="checkbox" className="size-4 shrink-0 accent-foreground"
      aria-label={"Pilih semua Faktur " + nama(supplier)} disabled={!!supplierAktif && supplierAktif !== supplier}
      checked={ids.every((id) => pilihan.includes(id))} onChange={(e) => pilih(e.target.checked ? ids : [])} />;
  }
  function tautan(d: Dok) {
    return <Link className="text-[color-mix(in_srgb,var(--primary)_65%,var(--foreground))] hover:underline"
      href={"/central-kitchen/faktur-pembelian/?asal=bayar&id=" + encodeURIComponent(d.id)}>{d.nomor}</Link>;
  }

  if (!boleh) return null;
  const tautanWallet = wallet && !wallet.tersambung && akses.peran === "owner" && <Link className="text-[color-mix(in_srgb,var(--primary)_65%,var(--foreground))] underline" href="/head-office/pengaturan-wallet/">Cara menyambungkan →</Link>;
  return <section className={(terpilih.length ? formHalaman : "flex flex-1 flex-col gap-4") + " min-w-0"}>
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Pembayaran Supplier</h1>
      <p className="text-muted-foreground">Faktur yang harganya sudah dicek, siap dibayar</p>
    </div>
    {(data || !galat) && <KartuJatuhTempo faktur={data ? siap : undefined} />}
    {pesan && <p role="status" className="rounded-lg border border-green-300 bg-green-50 p-3 text-sm text-green-900 dark:border-green-900 dark:bg-green-950 dark:text-green-200">{pesan}</p>}
    {wallet?.terputus_pada && <WalletTerputus sejak={wallet.terputus_pada} menunggu={wallet.menunggu} tautan={tautanWallet} />}
    {wallet && !wallet.terputus_pada && <Card className="flex-row items-start gap-3 p-3 text-sm">
      <Wallet aria-hidden className="size-5 shrink-0 text-muted-foreground" />
      <div><strong>{wallet.tersambung ? "Wallet tersambung." : "Wallet belum tersambung. Pembayaran tetap bisa disimpan."}</strong>
        {!wallet.tersambung && <p>Faktur langsung Lunas dan tercatat ke Wallet otomatis setelah sambungan dipasang.</p>}
        {!!wallet.menunggu && <p>{wallet.menunggu} pembayaran menunggu.</p>}
        {tautanWallet}
      </div>
    </Card>}
    <BilahFilter kolom={null} label="Pencarian dan filter pembayaran" cari={<Input aria-label="Cari supplier atau nomor"
      placeholder="Cari supplier atau nomor…" value={cari} onChange={(e) => { setCari(e.target.value); setHalaman(1); }} />}
      filter={<ProductFilter label="Supplier" values={[...new Set(siap.map((d) => nama(d.supplier)))]}
        selected={supplierFilter} onChange={(v) => { setSupplierFilter(v); setHalaman(1); }} />} />
    {galat != null ? <GalatMuat galat={galat} coba={() => { setGalat(undefined); setMuat(muat + 1); }} /> : !data ?
      <KerangkaMuat kolom={kolom} /> :
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="grid gap-3 sm:hidden">
          {!grup.size && <p className="text-sm text-muted-foreground">Belum ada Faktur Siap dibayar.</p>}
          {[...grup].map(([supplier, faktur]) => <section key={supplier} className="grid gap-2 text-sm">
            <div className="flex items-center gap-2 font-semibold">
              {centangSupplier(supplier)}
              <span className="min-w-0 flex-1">{nama(supplier)}</span>
              <span>{formatRupiah(siap.filter((d) => d.supplier === supplier).reduce((sum, d) => sum + d.total, 0))}</span>
            </div>
            {faktur.map((d) => <Card className="gap-2 p-3" key={d.id}>
              <div className="flex flex-wrap items-center gap-2">{centang(d, !!supplierAktif && supplierAktif !== supplier)}
                <div className="min-w-0 flex-1">{tautan(d)}</div><strong>{formatRupiah(d.total)}</strong>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span>{formatTanggal(d.tanggal)}</span>{d.alasanTanpaNota && <LencanaTanpaNota />}
              </div>
            </Card>)}
          </section>)}
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border max-sm:hidden">
        <div className="flex-1">
          <Table>
            <TableHeader><TableRow><TableHead><span className="sr-only">Pilih</span></TableHead>
              <TableHead>Faktur</TableHead><TableHead className="max-sm:hidden">Tanggal</TableHead>
              <TableHead angka>Total bayar (Rp)</TableHead></TableRow></TableHeader>
            <TableBody>
              {!grup.size && <TableRow><TableCell colSpan={4} className="text-muted-foreground">Belum ada Faktur Siap dibayar.</TableCell></TableRow>}
              {[...grup].flatMap(([supplier, faktur]) => {
                const semua = siap.filter((d) => d.supplier === supplier);
                const nonaktif = !!supplierAktif && supplierAktif !== supplier;
                return [
                  <TableRow key={supplier} className="bg-muted font-semibold">
                    <TableCell>{centangSupplier(supplier)}</TableCell>
                    <TableCell className="whitespace-normal">{nama(supplier)}</TableCell>
                    <TableCell className="max-sm:hidden" />
                    <TableCell angka>{formatNumber(semua.reduce((sum, d) => sum + d.total, 0))}</TableCell>
                  </TableRow>,
                  ...faktur.map((d) => <TableRow key={d.id}>
                    <TableCell>{centang(d, nonaktif)}</TableCell>
                    <TableCell>
                      {tautan(d)}
                      {d.alasanTanpaNota && <LencanaTanpaNota />}
                    </TableCell>
                    <TableCell className="max-sm:hidden">{formatTanggal(d.tanggal)}</TableCell>
                    <TableCell angka>{formatNumber(d.total)}</TableCell>
                  </TableRow>),
                ];
              })}
            </TableBody>
          </Table>
        </div>
        </div>
        <Pagination totalBaris={hasil.length} className="py-2" halaman={halamanKini} jumlah={halamanMaks} ukuran={ukuran} setHalaman={setHalaman}
          setUkuran={(v) => { setUkuran(v); setHalaman(1); }} />
      </div>}
    {!!perluCek && <p className="rounded-lg bg-amber-100 p-3 text-sm text-amber-950 dark:bg-amber-950 dark:text-amber-100">
      <strong>{perluCek} Faktur lain</strong> belum muncul karena masih menunggu cek harga oleh Purchasing.
    </p>}
    {!!terpilih.length && <BilahAksi ringkasan={<AngkaBilah label={nama(supplierAktif!) + " · " + terpilih.length + " Faktur · Total bayar"}
      nilai={formatRupiah(total)} />} sekunder={[{ aksi: "batal", label: "Batal pilih", jalankan: () => pilih([]) }]}
      utama={<TombolAksi utama aksi="bayar" onClick={() => setBayar(true)}>Bayar</TombolAksi>} />}
    {bayar && supplierAktif && <DialogBayar dokumen={terpilih} nama={nama(supplierAktif)} tutup={() => setBayar(false)}
      selesai={(info) => {
        setBayar(false);
        setPesan(info);
        setData((lama) => lama && { ...lama, daftar: lama.daftar.filter((d) => !pilihan.includes(d.id)) });
        pilih([]);
        setMuat(muat + 1);
      }} />}
  </section>;
}
