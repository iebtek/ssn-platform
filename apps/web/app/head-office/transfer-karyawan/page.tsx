"use client";

import { Suspense, useCallback, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Settings } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Tabs, TabsList, TabsTrigger } from "@ssn/ui/components/tabs";
import { formatNumber, formatRupiah } from "@ssn/domain";
import { perluTindakanTransfer, peranTransfer, tabTransfer } from "../../../../../packages/domain/src/hrd/transfer-karyawan";
import { AksesKomunikasi } from "../../_hrd/komunikasi-ui";
import { StatusWallet, labelStatusWallet } from "../../_finance/status-wallet";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { judulHalaman, Status, TabelCK } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { hariIni } from "../../central-kitchen/_bersama/tanggal-ck";
import { Input } from "../../gaya/b/_ui/input";
import { useAkses } from "../../masuk/sesi";
import { bulanValid, labelBulan } from "../rekap-absen/data";
import { muatTransfer, type BarisTransfer } from "./data";

const tabTersedia = tabTransfer.filter(({ id }) => id === "tf1" || id === "tf2" || id === "seblak_berkah");
const semuaKolom = ["Nama", "Status bayar", "Status Wallet", "Nominal", "Rekening", "Biaya admin", "Tgl TF", "Akun Wallet"];
const labelBayar = (b: BarisTransfer) => b.resmi ? "Sudah dibayar" : "Belum dibayar";
const catatanWallet = (b: BarisTransfer) => b.pembayaran ?? b.pemulihan[0];
const labelWallet = (b: BarisTransfer) => {
  const p = catatanWallet(b);
  return p ? labelStatusWallet[p.status_wallet] : "—";
};
const nomorVoucher = (b: BarisTransfer) => b.voucher ? "Voucher " + b.voucher : "";

function LayarTransfer() {
  const query = useSearchParams();
  const router = useRouter();
  const akses = useAkses();
  const peran = akses.status === "aktif" ? akses.peran : undefined;
  const izin = peranTransfer(peran);
  const kini = hariIni().slice(0, 7);
  const bulanQuery = query.get("bulan");
  const bulan = bulanValid(bulanQuery) && bulanQuery >= "1900-01" && bulanQuery <= kini ? bulanQuery : kini;
  const tab = tabTersedia.find(({ id }) => id === query.get("tab"))?.id ?? (query.get("tahap") === "2" ? "tf2" : "tf1");
  const [kata, setKata] = useState("");
  const [outlet, setOutlet] = useState<string[]>([]);
  const [bayar, setBayar] = useState<string[]>([]);
  const [wallet, setWallet] = useState<string[]>([]);
  const [voucher, setVoucher] = useState<string[]>([]);
  const [halaman, setHalaman] = useState(1);
  const ambil = useCallback(() => muatTransfer(bulan + "-01"), [bulan]);
  const hasil = useMuatDaftar(ambil);
  const daftar = hasil.data?.daftar ?? [];
  const baris = daftar.filter((b) => b.nama.toLocaleLowerCase("id-ID").includes(kata.trim().toLocaleLowerCase("id-ID"))
    && (!outlet.length || outlet.includes(b.outlet))
    && (!bayar.length || bayar.includes(labelBayar(b)))
    && (!wallet.length || wallet.includes(labelWallet(b)))
    && (tab !== "seblak_berkah" || b.jenis !== tab || !voucher.length || voucher.includes(nomorVoucher(b))));
  const tampil = baris.filter((b) => b.jenis === tab);
  const totalAdmin = tampil.reduce((total, b) => total + (b.pembayaran?.biaya_admin ?? 0), 0);
  const tahun = bulan.slice(0, 4);

  function pindah(tujuanBulan: string, tujuanTab: string) {
    setHalaman(1);
    router.replace("/head-office/transfer-karyawan/?" + new URLSearchParams({ bulan: tujuanBulan, tab: tujuanTab }));
  }

  function reset() {
    setKata(""); setOutlet([]); setBayar([]); setWallet([]); setVoucher([]); setHalaman(1);
  }

  if (!izin.baca) return null;
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
      <h1 className={judulHalaman}>Transfer karyawan</h1>
      {peran === "owner" && <Button asChild variant="outline">
        <Link href="/head-office/pengaturan-wallet/"><Settings aria-hidden />Pengaturan Wallet</Link>
      </Button>}
    </div>
    <div className="flex flex-wrap gap-2">
      <Pilihan label="Bulan periode" className="w-auto" value={bulan} ubah={(nilai) => pindah(nilai, tab)}
        opsi={Array.from({ length: 12 }, (_, i) => tahun + "-" + String(i + 1).padStart(2, "0"))
          .filter((b) => b <= kini).reverse().map((b) => ({ value: b, label: labelBulan(b) }))} />
      <Pilihan label="Tahun periode" className="w-auto" value={tahun}
        ubah={(nilai) => pindah(nilai === kini.slice(0, 4) ? kini : nilai + bulan.slice(4), tab)}
        opsi={[...new Set([kini.slice(0, 4), String(Number(kini.slice(0, 4)) - 1), tahun])]
          .map((nilai) => ({ value: nilai, label: nilai }))} />
    </div>
    {hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa />}
    {tab !== "seblak_berkah" && hasil.data?.galatGaji && <GalatMuat galat={hasil.data.galatGaji} coba={hasil.muat} ulangGalatBiasa />}
    <Tabs value={tab} onValueChange={(nilai) => pindah(bulan, nilai)} className="min-h-0 flex-1">
      <TabelCK judul="Transfer karyawan" kolom={semuaKolom} kolomAngka={["Nominal", "Biaya admin"]}
        kolomTersembunyiAwal={["Akun Wallet"]} aksi page={halaman} setPage={setHalaman}
        memuat={!hasil.data && hasil.menyegarkan} menyegarkan={hasil.menyegarkan}
        kosong={{ judul: "Belum ada tagihan", reset: kata || outlet.length || bayar.length || wallet.length ||
          (tab === "seblak_berkah" && voucher.length) ? reset : false }}
        cari={<Input type="search" aria-label="Cari nama" placeholder="Cari nama" value={kata}
          onChange={(e) => { setKata(e.target.value); setHalaman(1); }} />}
        toolbar={<>
          <ProductFilter label="Outlet" values={[...new Set(daftar.map((b) => b.outlet))].sort()} selected={outlet}
            onChange={(v) => { setOutlet(v); setHalaman(1); }} />
          <ProductFilter label="Status bayar" values={["Belum dibayar", "Sudah dibayar"]} selected={bayar}
            onChange={(v) => { setBayar(v); setHalaman(1); }} />
          <ProductFilter label="Status Wallet" values={Object.values(labelStatusWallet).filter((label) => label !== "Dibatalkan")}
            selected={wallet} onChange={(v) => { setWallet(v); setHalaman(1); }} />
          {tab === "seblak_berkah" && <ProductFilter label="Voucher" values={["Voucher 1", "Voucher 2"]} selected={voucher}
            onChange={(v) => { setVoucher(v); setHalaman(1); }} />}
        </>}
        tab={{ aktif: tab, navigasi: <div className="overflow-x-auto border-b">
          <TabsList variant="line" aria-label="Jenis Transfer karyawan">
            {tabTersedia.map(({ id, label }) => {
              const jumlah = baris.filter((b) => b.jenis === id && perluTindakanTransfer(b.resmi, catatanWallet(b)?.status_wallet ?? null)).length;
              return <TabsTrigger key={id} value={id}>{label} <span>{formatNumber(jumlah)}</span></TabsTrigger>;
            })}
          </TabsList>
        </div> }}
        rows={tampil.map((b) => {
          const p = catatanWallet(b);
          return { id: b.id, sel: [
            <div key="nama" className="max-sm:max-w-28">
              <TeksSel bukaSaatDiketuk>{b.nama}</TeksSel>
              <TeksSel className="text-xs font-normal text-muted-foreground">{[b.jabatan, b.outlet, nomorVoucher(b)].filter(Boolean).join(" · ")}</TeksSel>
            </div>,
            <Status key="bayar" nilai={labelBayar(b)} varian={b.resmi ? "Final" : "Menunggu"} />,
            p ? <StatusWallet key="wallet" status={p.status_wallet} /> : "—",
            b.nominal === null ? "—" : formatRupiah(b.nominal),
            izin.catat && b.akhir ? [b.bank, "•••• " + b.akhir].filter(Boolean).join(" · ") : b.lengkap ? "—" : "Rekening kosong",
            b.pembayaran ? formatRupiah(b.pembayaran.biaya_admin) : "—",
            b.pembayaran ? formatTanggal(b.pembayaran.tanggal) : "—",
            p?.akun ?? b.akun ?? "—",
          ] };
        })} />
    </Tabs>
    <p className="text-sm">Total biaya admin <strong>{formatRupiah(totalAdmin)}</strong></p>
  </section>;
}

export default function Page() {
  return <AksesKomunikasi peran={["owner", "finance", "manager"]}>
    <Suspense><LayarTransfer /></Suspense>
  </AksesKomunikasi>;
}
