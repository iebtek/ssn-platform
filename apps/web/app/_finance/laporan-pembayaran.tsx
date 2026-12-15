"use client";

import { Suspense, useEffect, useEffectEvent, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Wallet } from "lucide-react";
import { labelPeran, type Peran } from "@ssn/domain/peran";
import { DialogBukti, type BuktiPembayaran } from "./dialog-bukti";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../gaya/b/_ui/input";
import { useAkses } from "../masuk/sesi";
import { AksiBaris } from "../central-kitchen/_bersama/aksi-baris";
import { ikonAksi } from "../central-kitchen/_bersama/tombol-aksi";
import { TabelCK, judulHalaman } from "../central-kitchen/_bersama/tabel";
import { RentangTanggal, pilihanCepatTanggal, type Periode } from "../central-kitchen/_bersama/rentang-tanggal";
import { ProductFilter } from "../central-kitchen/_bersama/filter";
import { formatRupiah } from "../central-kitchen/_bersama/isian";
import { hariIni } from "../central-kitchen/_bersama/tanggal-ck";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../central-kitchen/_bersama/muat";
import { KartuRingkasHariIni } from "../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { rpcPembayaran } from "./rpc";
import { aksiUntukWallet, DialogTindakanWallet, labelAksiWallet, type AksiWallet } from "./dialog-tindakan-wallet";
import { StatusWallet, labelStatusWallet as status } from "./status-wallet";
import { PesanInduk } from "../central-kitchen/_bersama/induk";

const metode = { qris: "QRIS", transfer: "Transfer", tunai: "Tunai" };
const kolom = ["Nomor", "Status Wallet", "Tanggal bayar", "Supplier", "Faktur", "Metode", "Akun", "Total bayar", "Biaya admin", "Oleh"];
type Pembayaran = {
  id: string; nomor: string; tanggal: string; supplier: string; faktur: string[];
  metode: keyof typeof metode; akun: string; total: number; peran?: Peran | null;
  nama_pembayar?: string | null;
  status_wallet: keyof typeof status; pesan_wallet?: string | null; bukti: string;
  akun_id?: string; kategori_id?: string; biaya_admin?: number; batal_pada?: string | null; alasan_batal?: string | null;
};
const bulan = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
const muat = () => rpcPembayaran<Pembayaran[]>("fin_laporan_pembayaran");

function Laporan({ bolehUlang, bolehBatal }: { bolehUlang: boolean; bolehBatal: boolean }) {
  const hasil = useMuatDaftar(muat);
  const nomor = useSearchParams().get("nomor") ?? "";
  const [periode, aturPeriode] = useState<Periode>(() => nomor ? ["", ""] : pilihanCepatTanggal(hariIni())["Bulan Ini"]);
  const [cari, aturCari] = useState(nomor);
  const [supplier, aturSupplier] = useState<string[]>([]);
  const [pilihMetode, aturMetode] = useState<string[]>([]);
  const [pilihStatus, aturStatus] = useState<string[]>([]);
  const [halaman, aturHalaman] = useState(1);
  const [bukti, aturBukti] = useState<BuktiPembayaran>();
  const [tindakan, aturTindakan] = useState<{ aksi: AksiWallet; sasaran?: Pembayaran }>();
  const [pesanUlang, aturPesanUlang] = useState<{ teks: string; gagal?: boolean }>();
  const segarkanStatus = useEffectEvent(() => {
    if (document.visibilityState === "visible") hasil.segarkan();
  });
  const menunggu = hasil.data?.some((r) => r.status_wallet === "belum_tercatat" || r.status_wallet === "menghapus");
  useEffect(() => {
    if (!menunggu) return;
    const interval = window.setInterval(() => segarkanStatus(), 10_000);
    return () => window.clearInterval(interval);
  }, [menunggu]);
  const semua = hasil.data ?? [];
  const dalamPeriode = semua.filter((r) => (!periode[0] || r.tanggal >= periode[0]) && (!periode[1] || r.tanggal <= periode[1]));
  const kata = cari.trim().toLowerCase();
  const rows = dalamPeriode.filter((r) => [r.nomor, r.supplier, ...r.faktur].some((v) => v.toLowerCase().includes(kata))
    && (!supplier.length || supplier.includes(r.supplier)) && (!pilihMetode.length || pilihMetode.includes(metode[r.metode]))
    && (!pilihStatus.length || pilihStatus.includes(status[r.status_wallet])));
  function filter(ubah: (pilih: string[]) => void) {
    return (nilai: string[]) => { ubah(nilai); aturHalaman(1); };
  }
  const dibayar = dalamPeriode.filter((r) => !r.batal_pada);
  const belum = dibayar.filter((r) => !["tercatat", "manual"].includes(r.status_wallet)).length;
  const biaya = dibayar.reduce((jumlah, r) => jumlah + (r.biaya_admin ?? 0), 0);
  const target = tindakan?.sasaran;
  const ikonStatus = { ulang: ikonAksi.kirim, manual: ikonAksi.setujui, batal: ikonAksi.batal,
    ulang_hapus: ikonAksi.kirim, hapus_manual: ikonAksi.setujui, ulang_semua: ikonAksi.kirim };
  const aksiPerBaris = new Map(semua.map((r) => [r.id, [
    { nama: "Lihat bukti", ikon: ikonAksi.lihat, jalankan: () => aturBukti(r) },
    ...aksiUntukWallet(r.status_wallet, !!r.batal_pada, bolehUlang, bolehBatal).map((aksi) => ({
      nama: labelAksiWallet[aksi], ikon: ikonStatus[aksi],
      jalankan: () => { aturPesanUlang(undefined); aturTindakan({ aksi, sasaran: r }); },
    })),
  ]]));
  const jumlahMaks = [...aksiPerBaris.values()].reduce((maks, aksi) => Math.max(maks, aksi.length), 0);
  return <section className="flex min-h-0 flex-1 flex-col gap-4">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h1 className={judulHalaman}>Laporan Pembayaran</h1>
        <p className="text-muted-foreground">Pembayaran supplier yang sudah disimpan</p>
      </div>
      {bolehUlang && semua.some((r) => !r.batal_pada && r.status_wallet === "gagal") &&
        <Button variant="outline" onClick={() => aturTindakan({ aksi: "ulang_semua" })}>Coba lagi semua yang gagal</Button>}
    </header>
    <KartuRingkasHariIni kunci="laporan-pembayaran" judul="Dibayar" ikon={<Wallet />} diam memuat={!hasil.data && !hasil.galat}
      keterangan={periode[0] && periode[1] && periode[0].slice(0, 7) === periode[1].slice(0, 7)
        ? bulan.format(new Date(periode[0] + "T00:00:00Z")) : undefined}
      formatNilai={formatRupiah} nilai={dibayar.reduce((total, r) => total + r.total, 0)} satuan={dibayar.length + " pembayaran"}
      segmen={[{ label: "belum tercatat di Wallet", jumlah: belum, warna: "warning" }]} />
    {pesanUlang && <PesanInduk gagal={pesanUlang.gagal}>{pesanUlang.teks}</PesanInduk>}
    <p className="text-sm text-muted-foreground">Total biaya admin periode ini <strong>{formatRupiah(biaya)}</strong></p>
    {tindakan && <DialogTindakanWallet jenis="supplier" aksi={tindakan.aksi}
      sasaran={target && { ...target, nama: target.supplier, jumlah: target.faktur.length }}
      tutup={() => aturTindakan(undefined)} selesai={(teks) => {
        aturTindakan(undefined); aturPesanUlang({ teks }); hasil.segarkan();
      }} />}
    {bukti && <DialogBukti pembayaran={bukti} tutup={() => aturBukti(undefined)} />}
    <TabelCK judul="Laporan Pembayaran" kolom={kolom} aksi kolomAngka={["Total bayar", "Biaya admin"]} page={halaman} setPage={aturHalaman}
      kosong={{ judul: "Belum ada pembayaran", catatan: "Pembayaran yang dicatat akan muncul di sini.",
        reset: !!(cari.trim() || periode[0] || periode[1] || supplier.length || pilihMetode.length || pilihStatus.length) && (() => {
          aturCari(""); aturPeriode(["", ""]); aturSupplier([]); aturMetode([]); aturStatus([]); aturHalaman(1);
        }) }}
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
      rows={rows.map((r) => ({
        id: r.id,
        sel: [
          r.nomor,
          <div key="wallet" className="grid gap-1">
            <StatusWallet status={r.status_wallet} />
            {(r.pesan_wallet || r.alasan_batal) &&
              <span className="max-w-56 truncate text-xs text-muted-foreground" title={r.pesan_wallet || r.alasan_batal || undefined}>
                {r.pesan_wallet || r.alasan_batal}
              </span>}
          </div>,
          r.tanggal.split("-").reverse().join("/"), r.supplier,
          <span key="faktur" title={r.faktur.join(", ")}>{r.faktur.length} Faktur</span>, metode[r.metode], r.akun,
          formatRupiah(r.total), formatRupiah(r.biaya_admin ?? 0),
          [r.nama_pembayar, r.peran && (labelPeran[r.peran] ?? r.peran)].filter(Boolean).join(" · ") || "—",
        ],
        aksi: <AksiBaris nama={r.nomor} jumlahMaks={jumlahMaks} tindakan={aksiPerBaris.get(r.id) ?? []} />,
      }))} />
  </section>;
}

export default function LaporanPembayaran() {
  const akses = useAkses();
  if (akses.status !== "aktif") return <GarisMemuat />;
  if (!["owner", "manager", "finance", "purchasing"].includes(akses.peran)) {
    return <h1 className={judulHalaman}>Halaman ini bukan untuk peranmu</h1>;
  }
  return <Suspense fallback={<GarisMemuat />}><Laporan bolehUlang={akses.peran !== "purchasing"} bolehBatal={["owner", "manager"].includes(akses.peran)} /></Suspense>;
}
