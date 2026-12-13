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
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { formatRupiah, formatTanggal, formatNumber } from "../../central-kitchen/_bersama/isian";
import { GalatMuat } from "../../central-kitchen/_bersama/muat";
import { TabelCK } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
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
  const [hasilMuat, setHasilMuat] = useState<{ indeks: number; data?: Katalog; galat?: string }>();
  const [muat, setMuat] = useState(0);
  const [cari, setCari] = useState("");
  const [supplierFilter, setSupplierFilter] = useState<string[]>([]);
  const [pilihan, setPilihan] = useState<string[]>([]);
  const [halaman, setHalaman] = useState(1);
  const [bayar, setBayar] = useState(false);
  const [pesan, setPesan] = useState("");

  useEffect(() => {
    if (!boleh) return;
    let hidup = true;
    void katalog("faktur").then((hasil) => {
      if (!hidup) return;
      setHasilMuat({ indeks: muat, data: hasil });
      try {
        const tersimpan: unknown = JSON.parse(sessionStorage.getItem(kunciPilihan) ?? "[]");
        if (Array.isArray(tersimpan)) setPilihan(tersimpan.filter((id): id is string => typeof id === "string"));
      } catch { /* Pilihan sementara boleh hilang saat storage tidak tersedia. */ }
    }, (e: unknown) => {
      if (hidup) setHasilMuat((lama) => ({ indeks: muat, data: lama?.data,
        galat: e instanceof Error ? e.message : "Gagal memuat Faktur." }));
    });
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
  const data = hasilMuat?.data;
  const sedangMuat = hasilMuat?.indeks !== muat;
  const galat = sedangMuat ? undefined : hasilMuat?.galat;
  const aksiTerkunci = sedangMuat || galat !== undefined;
  const muatUlang = () => setMuat((indeks) => indeks + 1);
  const siap = data?.daftar.filter((d) => d.status === "Diterima" && d.statusBayar === "siap_bayar") ?? [];
  const perluCek = data?.daftar.filter((d) => d.status === "Diterima" && d.statusBayar === "perlu_cek").length ?? 0;
  const terpilih = siap.filter((d) => pilihan.includes(d.id));
  const supplierAktif = terpilih[0]?.supplier;
  const nama = (id: string) => data?.supplier.find((s) => s.id === id)?.nama ?? "Supplier terhapus";
  const total = terpilih.reduce((sum, d) => sum + d.total, 0);
  const nilaiCari = cari.trim().toLowerCase();
  const hasil = siap.filter((d) => (!supplierFilter.length || supplierFilter.includes(nama(d.supplier)))
    && [nama(d.supplier), d.nomor].some((s) => s.toLowerCase().includes(nilaiCari)));
  const grup = new Map<string, Dok[]>();
  for (const d of hasil) {
    const baris = grup.get(d.supplier) ?? [];
    baris.push(d);
    grup.set(d.supplier, baris);
  }

  function centang(d: Dok, nonaktif: boolean) {
    return <input type="checkbox" className="size-4 shrink-0 accent-foreground" aria-label={"Pilih " + d.nomor}
      disabled={aksiTerkunci || nonaktif} checked={pilihan.includes(d.id)}
      onChange={(e) => pilih(e.target.checked ? [...pilihan, d.id] : pilihan.filter((id) => id !== d.id))} />;
  }
  function centangSupplier(supplier: string) {
    const ids = siap.filter((d) => d.supplier === supplier).map((d) => d.id);
    return <input type="checkbox" className="size-4 shrink-0 accent-foreground"
      aria-label={"Pilih semua Faktur " + nama(supplier)} disabled={aksiTerkunci || (!!supplierAktif && supplierAktif !== supplier)}
      checked={ids.every((id) => pilihan.includes(id))} onChange={(e) => pilih(e.target.checked ? ids : [])} />;
  }
  function tautan(d: Dok) {
    return <Link className="text-[color-mix(in_srgb,var(--primary)_65%,var(--foreground))] hover:underline"
      href={"/central-kitchen/faktur-pembelian/?asal=bayar&id=" + encodeURIComponent(d.id)}>{d.nomor}</Link>;
  }

  if (!boleh) return null;
  const galatMuat = galat !== undefined && <GalatMuat galat={galat} coba={muatUlang} ulangGalatBiasa />;
  const tautanWallet = wallet && !wallet.tersambung && akses.peran === "owner" && <Link className="text-[color-mix(in_srgb,var(--primary)_65%,var(--foreground))] underline" href="/head-office/pengaturan-wallet/">Cara menyambungkan →</Link>;
  return <section className={(terpilih.length ? formHalaman : "flex flex-1 flex-col gap-4") + " min-h-0 min-w-0"}>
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
    {!!grup.size && galatMuat}
    <TabelCK judul="Pembayaran Supplier" kolom={kolom} kolomAngka={["Total bayar (Rp)"]}
      page={halaman} setPage={setHalaman} memuat={!data && sedangMuat} menyegarkan={!!data && sedangMuat}
      pesan={!grup.size && galatMuat}
      kosong={{ judul: "Belum ada Faktur Siap dibayar.",
        reset: !!(cari || supplierFilter.length) && (() => { setCari(""); setSupplierFilter([]); setHalaman(1); }) }}
      cari={<Input aria-label="Cari supplier atau nomor" placeholder="Cari supplier atau nomor…"
        value={cari} onChange={(e) => { setCari(e.target.value); setHalaman(1); }} />}
      toolbar={<ProductFilter label="Supplier" values={[...new Set(siap.map((d) => nama(d.supplier)))]}
        selected={supplierFilter} onChange={(v) => { setSupplierFilter(v); setHalaman(1); }} />}
      rows={[...grup].flatMap(([supplier, faktur]) => {
        const subtotal = siap.filter((d) => d.supplier === supplier).reduce((sum, d) => sum + d.total, 0);
        const kelompok = {
          id: supplier,
          judul: <span className="inline-flex items-center gap-2">{centangSupplier(supplier)}
            <TeksSel bukaSaatDiketuk>{nama(supplier)}</TeksSel>
            <span>{formatRupiah(subtotal)}</span></span>,
        };
        const nonaktif = !!supplierAktif && supplierAktif !== supplier;
        return faktur.map((d) => ({
          id: d.id, kelompok,
          sel: [
            <div key="faktur" className="inline-flex items-center gap-2">{centang(d, nonaktif)}
              {tautan(d)}{d.alasanTanpaNota && <LencanaTanpaNota />}</div>,
            formatTanggal(d.tanggal),
            formatNumber(d.total),
          ],
        }));
      })} />
    {!!perluCek && <p className="rounded-lg bg-amber-100 p-3 text-sm text-amber-950 dark:bg-amber-950 dark:text-amber-100">
      <strong>{perluCek} Faktur lain</strong> belum muncul karena masih menunggu cek harga oleh Purchasing.
    </p>}
    {!!terpilih.length && <BilahAksi ringkasan={<AngkaBilah label={nama(supplierAktif!) + " · " + terpilih.length + " Faktur · Total bayar"}
      nilai={formatRupiah(total)} />} sekunder={[{ aksi: "batal", label: "Batal pilih", jalankan: () => pilih([]) }]}
      utama={<TombolAksi utama aksi="bayar" disabled={aksiTerkunci} onClick={() => setBayar(true)}>Bayar</TombolAksi>} />}
    {!aksiTerkunci && bayar && supplierAktif && <DialogBayar dokumen={terpilih} nama={nama(supplierAktif)} tutup={() => setBayar(false)}
      selesai={(info) => {
        setBayar(false);
        setPesan(info);
        setHasilMuat((lama) => lama?.data ? { ...lama,
          data: { ...lama.data, daftar: lama.data.daftar.filter((d) => !pilihan.includes(d.id)) },
        } : lama);
        pilih([]);
        muatUlang();
      }} />}
  </section>;
}
