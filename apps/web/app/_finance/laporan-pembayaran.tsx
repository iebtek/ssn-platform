"use client";

import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronDown, Wallet } from "lucide-react";
import { labelPeran, type Peran } from "@ssn/domain/peran";
import { DialogBukti, type BuktiPembayaran } from "./dialog-bukti";
import { Button } from "@ssn/ui/components/button";
import { Popover, PopoverContent, PopoverTrigger } from "@ssn/ui/components/popover";
import { Input } from "../gaya/b/_ui/input";
import { AksiBaris } from "../central-kitchen/_bersama/aksi-baris";
import { ikonAksi } from "../central-kitchen/_bersama/tombol-aksi";
import { TeksSel } from "../central-kitchen/_bersama/tabel-dasar";
import { TabelCK, judulHalaman } from "../central-kitchen/_bersama/tabel";
import { RentangTanggal, pilihanCepatTanggal, type Periode } from "../central-kitchen/_bersama/rentang-tanggal";
import { ProductFilter } from "../central-kitchen/_bersama/filter";
import { formatRupiah } from "../central-kitchen/_bersama/isian";
import { hariIni } from "../central-kitchen/_bersama/tanggal-ck";
import { GalatMuat, useMuatDaftar } from "../central-kitchen/_bersama/muat";
import { KartuRingkasHariIni } from "../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { rpcPembayaran } from "./rpc";
import { aksiUntukWallet, DialogTindakanWallet, labelAksiWallet, type AksiWallet } from "./dialog-tindakan-wallet";
import { StatusWallet, labelStatusWallet as status, varianFilterWallet } from "./status-wallet";
import { alamatLaporanPembayaran, kueriLaporanPembayaran } from "./alamat-pembayaran-supplier";
import { PesanInduk } from "../central-kitchen/_bersama/induk";

const metode = { qris: "QRIS", transfer: "Transfer", tunai: "Tunai" };
const kolom = ["Nomor", "Tanggal bayar", "Supplier", "Faktur", "Metode", "Akun", "Total bayar", "Biaya admin", "Oleh", "Status Wallet"];
type Faktur = { id: string; nomor: string };
type Pembayaran = {
  id: string; nomor: string; tanggal: string; supplier: string; faktur: string[]; faktur_rincian?: Faktur[] | null;
  metode: keyof typeof metode; akun: string; total: number; peran?: Peran | null;
  nama_pembayar?: string | null;
  status_wallet: keyof typeof status; pesan_wallet?: string | null; bukti: string;
  akun_id?: string; kategori_id?: string; biaya_admin?: number; batal_pada?: string | null; alasan_batal?: string | null;
};
const bulan = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
const muat = () => rpcPembayaran<Pembayaran[]>("fin_laporan_pembayaran");

function tanggalFilter(nilai: string | null) {
  if (!nilai || !/^\d{4}-\d{2}-\d{2}$/.test(nilai)) return "";
  const tanggal = new Date(nilai + "T00:00:00Z");
  return Number.isFinite(tanggal.getTime()) && tanggal.toISOString().slice(0, 10) === nilai ? nilai : "";
}

function SelFaktur({ pembayaran, laporan }: { pembayaran: Pembayaran; laporan: string }) {
  const { faktur, faktur_rincian, nomor } = pembayaran;
  if (!faktur.length) return "—";
  const idPerNomor = new Map(faktur_rincian?.map((f) => [f.nomor, f.id]));
  function isi(nomorFaktur: string) {
    const id = idPerNomor.get(nomorFaktur);
    if (!id) return nomorFaktur;
    const params = new URLSearchParams({ asal: "bayar", id, laporan });
    return <Link className="text-[color-mix(in_srgb,var(--primary)_65%,var(--foreground))] hover:underline"
      href={"/central-kitchen/faktur-pembelian/?" + params}>{nomorFaktur}</Link>;
  }
  if (faktur.length === 1) return isi(faktur[0]);
  return <Popover>
    <PopoverTrigger asChild>
      <Button type="button" variant="ghost" size="sm">{faktur.length} Faktur <ChevronDown aria-hidden /></Button>
    </PopoverTrigger>
    <PopoverContent align="start" aria-label={"Faktur " + nomor}
      onOpenAutoFocus={(event) => {
        const tautan = (event.currentTarget as HTMLElement | null)?.querySelector("a");
        if (tautan) {
          event.preventDefault();
          tautan.focus();
        }
      }}
      className="max-h-(--radix-popover-content-available-height) w-64 max-w-[calc(100vw-2rem)] overflow-y-auto">
      <ul className="grid gap-2">
        {faktur.map((nomorFaktur) => <li key={nomorFaktur}>{isi(nomorFaktur)}</li>)}
      </ul>
    </PopoverContent>
  </Popover>;
}

export function LaporanPembayaran({ bolehUlang, bolehBatal, navigasi, banner }: {
  bolehUlang: boolean; bolehBatal: boolean; navigasi: ReactNode; banner: ReactNode;
}) {
  const hasil = useMuatDaftar(muat);
  const params = useSearchParams();
  const cari = params.get("nomor") ?? "";
  const periode: Periode = params.has("mulai") || params.has("sampai")
    ? [tanggalFilter(params.get("mulai")), tanggalFilter(params.get("sampai"))]
    : cari ? ["", ""] : pilihanCepatTanggal(hariIni())["Bulan Ini"];
  const supplier = params.getAll("supplier");
  const pilihMetode = params.getAll("metode");
  const pilihStatus = params.getAll("wallet");
  const halamanKueri = Number(params.get("halaman"));
  const halaman = Number.isSafeInteger(halamanKueri) && halamanKueri > 0 ? halamanKueri : 1;

  function ubahKueri(ubah: (kueri: URLSearchParams) => void) {
    const kueri = new URLSearchParams(window.location.search);
    kueri.set("mulai", periode[0]);
    kueri.set("sampai", periode[1]);
    ubah(kueri);
    window.history.replaceState(null, "", alamatLaporanPembayaran(kueri));
  }
  function aturHalaman(nilai: number) {
    ubahKueri((kueri) => kueri.set("halaman", String(nilai)));
  }
  function filter(nama: string) {
    return (nilai: string[]) => ubahKueri((kueri) => {
      kueri.delete(nama);
      for (const pilihan of nilai) kueri.append(nama, pilihan);
      kueri.delete("halaman");
    });
  }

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
  const laporan = kueriLaporanPembayaran(new URLSearchParams(params.toString()));
  laporan.set("mulai", periode[0]);
  laporan.set("sampai", periode[1]);
  const jumlahMaks = [...aksiPerBaris.values()].reduce((maks, aksi) => Math.max(maks, aksi.length), 0);
  function isiRingkasan(tabel: ReactNode) {
    return <>
      {banner}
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
      {tabel}
    </>;
  }
  const tabel = <TabelCK judul="Laporan Pembayaran" kolom={kolom} aksi kolomAngka={["Total bayar", "Biaya admin"]} page={halaman} setPage={aturHalaman}
    tab={navigasi ? { aktif: "laporan", navigasi, bungkusIsi: isiRingkasan } : undefined}
      kosong={{ judul: "Belum ada pembayaran", catatan: "Pembayaran yang dicatat akan muncul di sini.",
        reset: !!(cari.trim() || periode[0] || periode[1] || supplier.length || pilihMetode.length || pilihStatus.length) && (() => {
          window.history.replaceState(null, "", alamatLaporanPembayaran(new URLSearchParams({ mulai: "", sampai: "" })));
        }) }}
      memuat={!hasil.data && !hasil.galat} menyegarkan={hasil.menyegarkan && !!hasil.data}
      pesan={hasil.galat ? <GalatMuat galat="Laporan Pembayaran belum bisa dimuat." coba={hasil.segarkan} ulangGalatBiasa /> : undefined}
      cari={<Input type="search" aria-label="Cari nomor, supplier, atau Faktur" placeholder="Cari pembayaran…"
        value={cari} onChange={(e) => ubahKueri((kueri) => {
          kueri.set("nomor", e.target.value);
          kueri.delete("halaman");
        })} />}
      toolbar={<>
        <RentangTanggal nilai={periode} ubah={(a, b) => ubahKueri((kueri) => {
          kueri.set("mulai", a);
          kueri.set("sampai", b);
          kueri.delete("halaman");
        })} semuaTanggal />
        <ProductFilter label="Supplier" values={[...new Set(semua.map((r) => r.supplier))].sort()}
          selected={supplier} onChange={filter("supplier")} />
        <ProductFilter label="Metode" values={Object.values(metode)} selected={pilihMetode} onChange={filter("metode")} />
        <ProductFilter label="Wallet" varianStatus={varianFilterWallet} values={Object.values(status)} selected={pilihStatus} onChange={filter("wallet")} />
      </>}
      rows={rows.map((r) => ({
        id: r.id,
        sel: [
          r.nomor,
          r.tanggal.split("-").reverse().join("/"),
          <TeksSel key="supplier" bukaSaatDiketuk>{r.supplier}</TeksSel>,
          <SelFaktur key="faktur" pembayaran={r} laporan={laporan.toString()} />, metode[r.metode],
          <TeksSel key="akun" bukaSaatDiketuk>{r.akun}</TeksSel>,
          formatRupiah(r.total), formatRupiah(r.biaya_admin ?? 0),
          [r.nama_pembayar, r.peran && (labelPeran[r.peran] ?? r.peran)].filter(Boolean).join(" · ") || "—",
          <div key="wallet" className="grid gap-1">
            <StatusWallet status={r.status_wallet} />
            {(r.pesan_wallet || r.alasan_batal) &&
              <TeksSel bukaSaatDiketuk className="text-xs text-muted-foreground">
                {r.pesan_wallet || r.alasan_batal || ""}
              </TeksSel>}
          </div>,
        ],
        aksi: <AksiBaris nama={r.nomor} jumlahMaks={jumlahMaks} tindakan={aksiPerBaris.get(r.id) ?? []} />,
      }))} />
  return <section className="flex min-h-0 flex-1 flex-col gap-4">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h1 className={judulHalaman}>Pembayaran Supplier</h1>
        <p className="text-muted-foreground">Pembayaran supplier yang sudah disimpan</p>
      </div>
      {bolehUlang && semua.some((r) => !r.batal_pada && r.status_wallet === "gagal") &&
        <Button variant="outline" onClick={() => aturTindakan({ aksi: "ulang_semua" })}>Coba lagi semua yang gagal</Button>}
    </header>
    {navigasi ? tabel : isiRingkasan(tabel)}
  </section>;
}
