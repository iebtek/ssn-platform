"use client";

import { Suspense, useCallback, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Copy, Settings } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Tabs, TabsList, TabsTrigger } from "@ssn/ui/components/tabs";
import { formatNumber, formatRupiah } from "@ssn/domain";
import { perluTindakanTransfer, peranTransfer, tabTransfer } from "../../../../../packages/domain/src/hrd/transfer-karyawan";
import { DialogBukti } from "../../_finance/dialog-bukti";
import { AksesKomunikasi } from "../../_hrd/komunikasi-ui";
import { aksiUntukWallet, DialogTindakanWallet, labelAksiWallet, type AksiWallet } from "../../_finance/dialog-tindakan-wallet";
import { StatusWallet, labelStatusWallet } from "../../_finance/status-wallet";
import { AksiBaris, type TindakanBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { ikonAksi } from "../../central-kitchen/_bersama/tombol-aksi";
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
import { bucketBuktiTransfer, DialogUnggah } from "./dialog-unggah";
import { muatTransfer, rpcTransfer, type BarisTransfer, type Pembayaran } from "./data";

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
  const [unggah, setUnggah] = useState<{ baris: BarisTransfer; ganti: boolean }>();
  const [lihat, setLihat] = useState<{ pembayaran: Pembayaran; nama: string }>();
  const [pemulihan, setPemulihan] = useState<{ pembayaran: Pembayaran; nama: string; aksi: AksiWallet }>();
  const [pesan, setPesan] = useState("");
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

  function aksiBaris(b: BarisTransfer) {
    const tindakan: TindakanBaris[] = [];
    const bukaUnggah = (ganti: boolean) => { setPesan(""); setUnggah({ baris: b, ganti }); };
    const pembayaran = b.pembayaran;
    if (!b.resmi && b.lengkap && izin.catat && b.nominal && b.nominal > 0) {
      tindakan.push({ nama: "Unggah bukti", ikon: ikonAksi.import, jalankan: () => bukaUnggah(false) });
    }
    if (pembayaran?.bukti) {
      tindakan.push({ nama: "Lihat bukti", ikon: ikonAksi.lihat, jalankan: () => setLihat({ pembayaran, nama: b.nama }) });
      if (izin.catat) tindakan.push({ nama: "Ganti bukti", ikon: ikonAksi.ubah, jalankan: () => bukaUnggah(true) });
    }
    for (const p of [pembayaran, ...b.pemulihan]) {
      if (!p) continue;
      for (const aksi of aksiUntukWallet(p.status_wallet, p.batal, izin.catat, izin.batal)) {
        const nama = aksi === "batal" ? "Batalkan transfer" : aksi === "ulang" ? "Coba lagi catat Wallet" : labelAksiWallet[aksi];
        const ikon = aksi === "batal" ? ikonAksi.batal : aksi === "ulang" || aksi === "ulang_hapus" ? ikonAksi.kirim : ikonAksi.setujui;
        tindakan.push({ nama: p.batal && (pembayaran || b.pemulihan.length > 1) ? nama + " · " + p.nomor : nama,
          ikon, jalankan: () => { setPesan(""); setPemulihan({ pembayaran: p, nama: b.nama, aksi }); } });
      }
    }
    return <AksiBaris nama={b.nama} tindakan={tindakan} jumlahMaks={3} disabled={hasil.menyegarkan} />;
  }

  async function salin(b: BarisTransfer) {
    setPesan("");
    try {
      // Mulai penulisan saat klik agar Safari mengizinkan ClipboardItem
      // meski nomor baru dibuka oleh server setelah memeriksa akses.
      const nomor = rpcTransfer<string>("hrd_p57_salin_rekening", { karyawan_id: b.karyawan_id, voucher_id: b.voucher_id });
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": nomor.then((nilai) =>
        new Blob([nilai], { type: "text/plain" })) })]);
      setPesan("Tujuan transfer disalin.");
    } catch {
      setPesan("Tujuan transfer belum bisa disalin.");
    }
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
    {pesan && <PesanInduk>{pesan}</PesanInduk>}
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
            izin.catat && b.akhir ? <span key="rekening" className="inline-flex items-center gap-1">
              {[b.bank, "•••• " + b.akhir].filter(Boolean).join(" · ")}
              <Button type="button" variant="ghost" size="icon" className="size-8" aria-label={"Salin rekening " + b.nama}
                onClick={() => void salin(b)}><Copy aria-hidden /></Button>
            </span> : b.lengkap ? "—" : "Rekening kosong",
            b.pembayaran ? formatRupiah(b.pembayaran.biaya_admin) : "—",
            b.pembayaran ? formatTanggal(b.pembayaran.tanggal) : "—",
            p?.akun ?? b.akun ?? "—",
          ], aksi: aksiBaris(b) };
        })} />
    </Tabs>
    <p className="text-sm">Total biaya admin <strong>{formatRupiah(totalAdmin)}</strong></p>
    {unggah && <DialogUnggah {...unggah} bulan={bulan + "-01"} tutup={() => setUnggah(undefined)}
      selesai={() => { setUnggah(undefined); hasil.segarkan(); }} />}
    {pemulihan && <DialogTindakanWallet jenis="karyawan" aksi={pemulihan.aksi}
      sasaran={{ ...pemulihan.pembayaran, nama: pemulihan.nama, total: pemulihan.pembayaran.nominal }}
      tutup={() => setPemulihan(undefined)} selesai={() => { setPemulihan(undefined); hasil.segarkan(); }} />}
    {lihat?.pembayaran.bukti && <DialogBukti bucket={bucketBuktiTransfer} tutup={() => setLihat(undefined)}
      pembayaran={{ bukti: lihat.pembayaran.bukti, nomor: lihat.pembayaran.nomor, supplier: lihat.nama, total: lihat.pembayaran.nominal }} />}
  </section>;
}

export default function Page() {
  return <AksesKomunikasi peran={["owner", "finance", "manager"]}>
    <Suspense><LayarTransfer /></Suspense>
  </AksesKomunikasi>;
}
