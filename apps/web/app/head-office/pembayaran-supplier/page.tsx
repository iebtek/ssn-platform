"use client";

import { BantuanSambunganWallet, WalletTerputus } from "../../_finance/status-wallet";
import { KartuJatuhTempo } from "../../_finance/kartu-jatuh-tempo";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Tabs, TabsList, TabsTrigger } from "@ssn/ui/components/tabs";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { Status } from "../../central-kitchen/_bersama/status";
import { ikonAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { GarisMemuat } from "../../central-kitchen/_bersama/muat";
import { alamatPembayaranSupplier } from "../../gaya/workspaces";
import { alamatLaporanPembayaran } from "../../_finance/alamat-pembayaran-supplier";
import { LaporanPembayaran } from "../../_finance/laporan-pembayaran";
import { Input } from "../../gaya/b/_ui/input";
import { Card } from "../../gaya/b/_ui/card";
import { useAkses } from "../../masuk/sesi";
import { hariTerhadapJatuhTempo } from "../../../../../packages/domain/src/termin-supplier";
import { hariIni } from "../../central-kitchen/_bersama/tanggal-ck";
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
const kolom = ["Faktur", "Jatuh tempo", "Tanggal", "Total bayar (Rp)"];
function SiapBayar({ navigasi, banner }: { navigasi: ReactNode; banner: ReactNode }) {
  const [hasilMuat, setHasilMuat] = useState<{ indeks: number; data?: Katalog; galat?: string }>();
  const [muat, setMuat] = useState(0);
  const [cari, setCari] = useState("");
  const [supplierFilter, setSupplierFilter] = useState<string[]>([]);
  const [pilihan, setPilihan] = useState<string[]>([]);
  const [halaman, setHalaman] = useState(1);
  const [bayar, setBayar] = useState(false);
  const [pesan, setPesan] = useState("");

  useEffect(() => {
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
  }, [muat]);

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
  const sekarang = hariIni();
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
  const galatMuat = galat !== undefined && <GalatMuat galat={galat} coba={muatUlang} ulangGalatBiasa />;
  return <section className={(terpilih.length ? formHalaman : "flex flex-1 flex-col gap-4") + " min-h-0 min-w-0"}>
    <TabelCK judul="Pembayaran Supplier" kolom={kolom} aksi
      tab={{ aktif: "siap", navigasi, bungkusIsi: (tabel) => <>
        {(data || !galat) && <KartuJatuhTempo faktur={data ? siap : undefined} />}
        {pesan && <p role="status" className="rounded-lg border border-green-300 bg-green-50 p-3 text-sm text-green-900 dark:border-green-900 dark:bg-green-950 dark:text-green-200">{pesan}</p>}
        {banner}
        {!!grup.size && galatMuat}
        {tabel}
      </> }} kolomAngka={["Total bayar (Rp)"]}
      page={halaman} setPage={setHalaman} memuat={!data && sedangMuat} menyegarkan={!!data && sedangMuat}
      pesan={!grup.size && galatMuat}
      kosong={{ judul: "Belum ada Faktur Siap dibayar.",
        reset: !!(cari || supplierFilter.length) && (() => { setCari(""); setSupplierFilter([]); setHalaman(1); }) }}
      cari={<Input aria-label="Cari supplier atau nomor" placeholder="Cari faktur…"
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
        return faktur.map((d) => {
          const hari = d.jatuhTempo ? hariTerhadapJatuhTempo(d.jatuhTempo, sekarang) : undefined;
          const jatuhTempo = hari === undefined ? "—" : hari < 0 ? <Status nilai="Lewat jatuh tempo" varian="Gagal" />
            : hari === 0 ? <Status nilai="Hari ini" varian="Menunggu" />
              : hari === 1 ? <Status nilai="Besok" varian="Menipis" /> : formatTanggal(d.jatuhTempo!);
          return {
          id: d.id, kelompok,
          aksi: <AksiBaris nama={d.nomor} jumlahMaks={1} tindakan={[{ nama: "Lihat", ikon: ikonAksi.lihat,
            href: "/central-kitchen/faktur-pembelian/?asal=bayar&id=" + encodeURIComponent(d.id) }]} />,
          sel: [
            <div key="faktur" className="inline-flex items-center gap-2">{centang(d, nonaktif)}
              {d.nomor}{d.alasanTanpaNota && <LencanaTanpaNota />}</div>,
            jatuhTempo,
            formatTanggal(d.tanggal),
            formatNumber(d.total),
          ],
          };
        });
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

function BannerSupplierWallet({ owner, tampil }: { owner: boolean; tampil: boolean }) {
  const [wallet, setWallet] = useState<Awaited<ReturnType<typeof ringkasanWallet>>>();
  useEffect(() => {
    if (!tampil) return;
    let hidup = true;
    function periksa() {
      if (document.visibilityState !== "visible") return;
      void ringkasanWallet().then((hasil) => { if (hidup) setWallet(hasil); }, () => {});
    }
    periksa();
    const interval = window.setInterval(periksa, 15_000);
    return () => { hidup = false; window.clearInterval(interval); };
  }, [tampil]);
  if (!tampil || !wallet) return null;
  const bantuan = owner && !wallet.tersambung && <BantuanSambunganWallet />;
  if (wallet.terputus_pada) return <WalletTerputus sejak={wallet.terputus_pada} menunggu={wallet.menunggu} bantuan={bantuan} />;
  if (wallet.tersambung) return <div role="status"><Status nilai="Tersambung" varian="Final" />
    {!!wallet.menunggu && <p className="text-sm">{wallet.menunggu} pembayaran menunggu.</p>}</div>;
  return <Card role="status" className="flex-row items-start gap-3 bg-warning p-3 text-sm text-warning-foreground">
    <TriangleAlert aria-hidden className="size-5 shrink-0" />
    <div className="min-w-0 flex-1">
      <strong>Wallet belum tersambung. Pembayaran tetap bisa disimpan.</strong>
      <p>Faktur langsung Lunas dan tercatat ke Wallet otomatis setelah sambungan dipasang.</p>
      {!!wallet.menunggu && <p>{wallet.menunggu} pembayaran menunggu.</p>}
    </div>
    {bantuan}
  </Card>;
}

function HalamanSupplier() {
  const akses = useAkses();
  const params = useSearchParams();
  const bolehSiap = akses.status === "aktif" && bolehBayarSupplier(akses.peran);
  const fokusTab = useRef(false);
  const tabAktif = useRef<HTMLButtonElement>(null);
  const purchasing = akses.status === "aktif" && akses.peran === "purchasing";
  const laporan = purchasing || params.get("tab") === "laporan";
  useEffect(() => {
    if (purchasing && params.get("tab") !== "laporan") {
      window.history.replaceState(null, "", alamatLaporanPembayaran(new URLSearchParams(window.location.search)));
    }
  }, [purchasing, params]);
  useEffect(() => {
    if (!fokusTab.current) return;
    fokusTab.current = false;
    tabAktif.current?.focus({ preventScroll: true });
  }, [laporan]);
  if (akses.status !== "aktif") return <GarisMemuat />;
  if (!bolehSiap && !purchasing) return <h1 className="text-2xl font-bold">Halaman ini bukan untuk peranmu</h1>;
  const navigasi = bolehSiap && <TabsList aria-label="Pembayaran Supplier" variant="line">
    <TabsTrigger value="siap" ref={laporan ? undefined : tabAktif} className="after:bg-primary">Siap dibayar</TabsTrigger>
    <TabsTrigger value="laporan" ref={laporan ? tabAktif : undefined} className="after:bg-primary">Laporan</TabsTrigger>
  </TabsList>;
  const owner = akses.peran === "owner";
  const banner = <BannerSupplierWallet owner={owner} tampil={!laporan || owner} />;
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <header>
      <h1 className="text-2xl font-bold tracking-tight">Pembayaran Supplier</h1>
      <p className="text-muted-foreground">{laporan ? "Pembayaran supplier yang sudah disimpan" : "Faktur yang harganya sudah dicek, siap dibayar"}</p>
    </header>
    <Tabs className="min-h-0 min-w-0 flex-1" value={laporan ? "laporan" : "siap"} onValueChange={(tab) => {
      fokusTab.current = document.activeElement?.getAttribute("role") === "tab";
      const kueri = new URLSearchParams(window.location.search);
      kueri.delete("tab");
      const alamat = tab === "laporan" ? alamatLaporanPembayaran(kueri)
        : alamatPembayaranSupplier + (kueri.size ? "?" + kueri : "");
      if (alamat !== window.location.pathname + window.location.search) {
        window.history.pushState(null, "", alamat);
      }
    }}>
      {laporan ? <LaporanPembayaran navigasi={navigasi} banner={banner}
        bolehUlang={!purchasing} bolehBatal={owner || akses.peran === "manager"} />
        : <SiapBayar navigasi={navigasi} banner={banner} />}
    </Tabs>
  </section>;
}

export default function PembayaranSupplier() {
  return <Suspense fallback={<GarisMemuat />}><HalamanSupplier /></Suspense>;
}
