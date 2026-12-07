"use client";

import { Suspense, useEffect, useEffectEvent, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Wallet } from "lucide-react";
import { db } from "@ssn/db";
import { labelPeran, type Peran } from "@ssn/domain/peran";
import { Dialog, DialogContent, DialogTitle } from "@ssn/ui/components/dialog";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../gaya/b/_ui/input";
import { useAkses } from "../masuk/sesi";
import { TabelCK, judulHalaman } from "../central-kitchen/_bersama/tabel";
import { RentangTanggal, pilihanCepatTanggal, type Periode } from "../central-kitchen/_bersama/rentang-tanggal";
import { ProductFilter } from "../central-kitchen/_bersama/filter";
import { formatRupiah } from "../central-kitchen/_bersama/isian";
import { hariIni } from "../central-kitchen/_bersama/tanggal-ck";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../central-kitchen/_bersama/muat";
import { KartuRingkasHariIni } from "../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { rpcPembayaran } from "./rpc";
import { StatusWallet, labelStatusWallet as status } from "./status-wallet";
import { PesanInduk } from "../central-kitchen/_bersama/induk";

const metode = { qris: "QRIS", transfer: "Transfer", tunai: "Tunai" };
const kolom = ["Nomor", "Tanggal bayar", "Supplier", "Faktur", "Metode", "Akun", "Total bayar", "Oleh", "Wallet", "Bukti"];
type Pembayaran = {
  id: string; nomor: string; tanggal: string; supplier: string; faktur: string[];
  metode: keyof typeof metode; akun: string; total: number; peran?: Peran | null;
  nama_pembayar?: string | null;
  status_wallet: keyof typeof status; pesan_wallet?: string | null; bukti: string;
};
const bulan = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
const muat = () => rpcPembayaran<Pembayaran[]>("fin_laporan_pembayaran");

function Laporan({ hanyaBaca }: { hanyaBaca: boolean }) {
  const hasil = useMuatDaftar(muat);
  const nomor = useSearchParams().get("nomor") ?? "";
  const [periode, aturPeriode] = useState<Periode>(() => nomor ? ["", ""] : pilihanCepatTanggal(hariIni())["Bulan Ini"]);
  const [cari, aturCari] = useState(nomor);
  const [supplier, aturSupplier] = useState<string[]>([]);
  const [pilihMetode, aturMetode] = useState<string[]>([]);
  const [pilihStatus, aturStatus] = useState<string[]>([]);
  const [halaman, aturHalaman] = useState(1);
  const [gagalBukti, aturGagalBukti] = useState<string>();
  const [bukti, aturBukti] = useState<string>();
  const [mengulang, aturMengulang] = useState<string>();
  const [pesanUlang, aturPesanUlang] = useState<{ teks: string; gagal?: boolean }>();
  const segarkanStatus = useEffectEvent(() => {
    if (document.visibilityState === "visible") hasil.segarkan();
  });
  const menunggu = hasil.data?.some((r) => r.status_wallet === "belum_tercatat");
  useEffect(() => {
    if (!menunggu) return;
    const interval = window.setInterval(() => segarkanStatus(), 10_000);
    return () => window.clearInterval(interval);
  }, [menunggu]);
  async function cobaLagi(id: string) {
    aturMengulang(id);
    aturPesanUlang(undefined);
    try {
      await rpcPembayaran("fin_coba_lagi_wallet", { id });
      aturPesanUlang({ teks: "Pembayaran masuk antrean Wallet." });
      hasil.segarkan();
    } catch (e) {
      const teks = e instanceof Error && e.message === "Sambungkan Wallet untuk mencoba lagi."
        ? e.message : "Pembayaran belum bisa dimasukkan ke antrean Wallet.";
      aturPesanUlang({ teks, gagal: true });
      hasil.segarkan();
    } finally {
      aturMengulang(undefined);
    }
  }
  const semua = hasil.data ?? [];
  const dalamPeriode = semua.filter((r) => (!periode[0] || r.tanggal >= periode[0]) && (!periode[1] || r.tanggal <= periode[1]));
  const kata = cari.trim().toLowerCase();
  const rows = dalamPeriode.filter((r) => [r.nomor, r.supplier, ...r.faktur].some((v) => v.toLowerCase().includes(kata))
    && (!supplier.length || supplier.includes(r.supplier)) && (!pilihMetode.length || pilihMetode.includes(metode[r.metode]))
    && (!pilihStatus.length || pilihStatus.includes(status[r.status_wallet])));
  function filter(ubah: (pilih: string[]) => void) {
    return (nilai: string[]) => { ubah(nilai); aturHalaman(1); };
  }
  async function bukaBukti(jalur: string) {
    aturGagalBukti(undefined);
    try {
      const { data, error } = await db().storage.from("fin-bukti-bayar").createSignedUrl(jalur, 90);
      if (error || !data) throw Error();
      aturBukti(data.signedUrl);
    } catch { aturGagalBukti(jalur); }
  }
  const belum = dalamPeriode.filter((r) => r.status_wallet !== "tercatat").length;
  return <section className="flex min-h-0 flex-1 flex-col gap-4">
    <header><h1 className={judulHalaman}>Laporan Pembayaran</h1>
      <p className="text-muted-foreground">Pembayaran supplier yang sudah disimpan</p></header>
    <KartuRingkasHariIni kunci="laporan-pembayaran" judul="Dibayar" ikon={<Wallet />}
      keterangan={periode[0] && periode[1] && periode[0].slice(0, 7) === periode[1].slice(0, 7)
        ? bulan.format(new Date(periode[0] + "T00:00:00Z")) : undefined}
      formatNilai={formatRupiah} nilai={dalamPeriode.reduce((total, r) => total + r.total, 0)} satuan={dalamPeriode.length + " pembayaran"}
      segmen={[{ label: "belum tercatat di Wallet", jumlah: belum, warna: "warning" }]} />
    {pesanUlang && <PesanInduk gagal={pesanUlang.gagal}>{pesanUlang.teks}</PesanInduk>}
    {gagalBukti && <GalatMuat galat="Bukti pembayaran belum bisa dibuka." coba={() => void bukaBukti(gagalBukti)} ulangGalatBiasa />}
    <Dialog open={!!bukti} onOpenChange={(terbuka) => { if (!terbuka) aturBukti(undefined); }}>
      <DialogContent>
        <DialogTitle>Bukti pembayaran</DialogTitle>
        <a className="w-fit underline" href={bukti} target="_blank" rel="noopener noreferrer">Buka bukti di tab baru</a>
      </DialogContent>
    </Dialog>
    <TabelCK judul="Laporan Pembayaran" kolom={kolom} kolomAngka={["Total bayar"]} page={halaman} setPage={aturHalaman}
      memuat={!hasil.data && !hasil.galat} menyegarkan={hasil.menyegarkan && !!hasil.data}
      pesan={hasil.galat ? <GalatMuat galat="Laporan Pembayaran belum bisa dimuat." coba={hasil.segarkan} ulangGalatBiasa /> : undefined}
      cari={<Input type="search" aria-label="Cari nomor, supplier, atau Faktur" placeholder="Cari nomor, supplier, atau Faktur…"
        value={cari} onChange={(e) => { aturCari(e.target.value); aturHalaman(1); }} />}
      toolbar={<>
        <RentangTanggal nilai={periode} ubah={(a, b) => { aturPeriode([a, b]); aturHalaman(1); }} semuaTanggal />
        <ProductFilter label="Supplier" values={[...new Set(semua.map((r) => r.supplier))].sort()}
          selected={supplier} onChange={filter(aturSupplier)} />
        <ProductFilter label="Metode" values={Object.values(metode)} selected={pilihMetode} onChange={filter(aturMetode)} />
        <ProductFilter label="Wallet" values={Object.values(status)} selected={pilihStatus} onChange={filter(aturStatus)} />
      </>}
      rows={rows.map((r) => ({ id: r.id, sel: [
          r.nomor, r.tanggal.split("-").reverse().join("/"), r.supplier,
          <span key="faktur" title={r.faktur.join(", ")}>{r.faktur.length} Faktur</span>, metode[r.metode], r.akun,
          formatRupiah(r.total), [r.nama_pembayar, r.peran && (labelPeran[r.peran] ?? r.peran)].filter(Boolean).join(" · ") || "—",
          <div key="wallet" className="grid gap-1">
            <div className="flex items-center gap-2">
              <StatusWallet status={r.status_wallet} />
              {!hanyaBaca && r.status_wallet === "gagal" &&
                <Button type="button" size="sm" variant="outline" disabled={!!mengulang}
                  onClick={() => void cobaLagi(r.id)}>Coba lagi</Button>}
            </div>
            {r.pesan_wallet && <p className="max-w-56 whitespace-normal text-xs text-muted-foreground">{r.pesan_wallet}</p>}
          </div>,
          <button key="bukti" type="button" className="cursor-pointer underline"
            onClick={() => void bukaBukti(r.bukti)}>Lihat bukti</button>,
        ] }))} />
  </section>;
}

export default function LaporanPembayaran() {
  const akses = useAkses();
  if (akses.status !== "aktif") return <GarisMemuat />;
  if (!["owner", "manager", "finance", "purchasing"].includes(akses.peran)) {
    return <h1 className={judulHalaman}>Halaman ini bukan untuk peranmu</h1>;
  }
  return <Suspense fallback={<GarisMemuat />}><Laporan hanyaBaca={akses.peran === "purchasing"} /></Suspense>;
}
