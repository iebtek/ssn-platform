"use client";

import { Suspense, useCallback, useEffect, useEffectEvent, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Copy, Info, Settings } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Tabs, TabsList, TabsTrigger } from "@ssn/ui/components/tabs";
import { formatNamaOrang, formatNumber, formatRupiah } from "@ssn/domain";
import { isiTemplatPayslip } from "../../../../../packages/domain/src/hrd/payslip";
import { perluTindakanTransfer, peranTransfer, tabTransfer } from "../../../../../packages/domain/src/hrd/transfer-karyawan";
import { DialogBukti } from "../../_finance/dialog-bukti";
import { AksesKomunikasi } from "../../_hrd/komunikasi-ui";
import { aksiUntukWallet, DialogTindakanWallet, labelAksiWallet, type AksiWallet } from "../../_finance/dialog-tindakan-wallet";
import { BantuanSambunganWallet, StatusWallet, WalletTerputus, labelStatusWallet, varianFilterWallet } from "../../_finance/status-wallet";
import { AksiBaris, type TindakanBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { ikonAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { LampiranWhatsApp, type DokumenWA } from "../../central-kitchen/_bersama/kirim-wa";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { PilihBulan, opsiBulanKalender } from "../../central-kitchen/_bersama/pilih-bulan";
import { judulHalaman, Status, TabelCK } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { hariIni } from "../../central-kitchen/_bersama/tanggal-ck";
import { Input } from "../../gaya/b/_ui/input";
import { DetailPengajuan } from "../../outlet/pengajuan-saya/bersama";
import { rpcPengajuan, type Pengajuan } from "../../outlet/pengajuan-saya/data";
import { useAkses } from "../../masuk/sesi";
import { ringkasanWallet } from "../pembayaran-supplier/data";
import { bulanValid, labelBulan } from "../rekap-absen/data";
import { bucketBuktiKompensasi, bucketBuktiTransfer, DialogUnggah } from "./dialog-unggah";
import { muatKirimPayslip, muatKompensasiAktif, muatTagihanGajiBulanLalu, muatTransfer, penerimaPayslip, rpcTransfer, tanggalWIB,
  type BarisTransfer, type Pembayaran } from "./data";

const semuaKolom = ["Nama", "Nominal", "Rekening", "Biaya admin", "Tgl TF", "Akun Wallet", "Status bayar", "Status Wallet"];
const labelBayar = (b: BarisTransfer) => b.resmi ? "Sudah dibayar" : "Belum dibayar";
const catatanWallet = (b: BarisTransfer) => b.pembayaran ?? b.pemulihan[0];
const labelWallet = (b: BarisTransfer) => {
  const p = catatanWallet(b);
  return p?.status_wallet ? labelStatusWallet[p.status_wallet] : "—";
};
const nomorVoucher = (b: BarisTransfer) => b.voucher ? "Voucher " + b.voucher : "";
const namaBulan = new Intl.DateTimeFormat("id-ID", { month: "long", timeZone: "UTC" });

function LayarTransfer() {
  const status = useSearchParams().get("status") === "belum_dibayar";
  return <DaftarPembayaran key={String(status)} saringBelumDibayar={status} />;
}

function DaftarPembayaran({ saringBelumDibayar }: { saringBelumDibayar: boolean }) {
  const query = useSearchParams();
  const router = useRouter();
  const akses = useAkses();
  const peran = akses.status === "aktif" ? akses.peran : undefined;
  const izin = peranTransfer(peran);
  const kini = hariIni().slice(0, 7);
  const bulanQuery = query.get("bulan");
  const tab = tabTransfer.find(({ id }) => id === query.get("tab"))?.id ?? (query.get("tahap") === "2" ? "tf2" : "tf1");
  const bulanPilihan = bulanValid(bulanQuery) && bulanQuery >= "1900-01" && bulanQuery <= kini ? bulanQuery : undefined;
  const bulan = bulanPilihan ?? kini;
  const bulanLalu = new Date(Date.UTC(Number(kini.slice(0, 4)), Number(kini.slice(5, 7)) - 2, 1)).toISOString().slice(0, 7);
  const [kata, setKata] = useState("");
  const [outlet, setOutlet] = useState<string[]>([]);
  const [bayar, setBayar] = useState<string[]>(() => saringBelumDibayar ? ["Belum dibayar"] : []);
  const [wallet, setWallet] = useState<string[]>([]);
  const [voucher, setVoucher] = useState<string[]>([]);
  const [halaman, setHalaman] = useState(1);
  const [unggah, setUnggah] = useState<{ baris: BarisTransfer; ganti: boolean }>();
  const [detail, setDetail] = useState<Pengajuan>();
  const [memuatDetail, setMemuatDetail] = useState(false);
  const [lihat, setLihat] = useState<{ pembayaran: Pembayaran; nama: string }>();
  const [pemulihan, setPemulihan] = useState<{ pembayaran: Pembayaran; nama: string; aksi: AksiWallet }>();
  const [pesan, setPesan] = useState("");
  const [wa, setWA] = useState<DokumenWA>();
  const [memuatWA, setMemuatWA] = useState(false);
  const [galatSalin, setGalatSalin] = useState(false);
  const ambil = useCallback(() => muatTransfer(bulan + "-01"), [bulan]);
  const hasil = useMuatDaftar(ambil);
  const ambilBulanLalu = useCallback(() => bulan === kini ? muatTagihanGajiBulanLalu(bulanLalu + "-01") : Promise.resolve(undefined),
    [bulan, kini, bulanLalu]);
  const hasilBulanLalu = useMuatDaftar(ambilBulanLalu);
  const sambungan = useMuatDaftar(ringkasanWallet);
  const adaTf2 = hasil.data?.daftar.some((b) => b.jenis === "tf2" && b.resmi);
  const ambilWA = useCallback(() => tab === "tf2" && izin.catat && adaTf2
    ? muatKirimPayslip(bulan + "-01") : Promise.resolve([]), [bulan, tab, izin.catat, adaTf2]);
  const siapWA = useMuatDaftar(ambilWA);
  const ambilUlang = useEffectEvent(() => {
    if (document.visibilityState !== "visible") return;
    hasil.segarkan();
    hasilBulanLalu.segarkan();
    sambungan.segarkan();
  });
  const antre = hasil.data?.daftar.some((b) => [b.pembayaran, ...b.pemulihan]
    .some((p) => p?.status_wallet === "belum_tercatat" || p?.status_wallet === "menghapus"));
  const terputus = sambungan.data?.terputus_pada;
  useEffect(() => {
    if (!antre && !terputus) return;
    const interval = window.setInterval(() => ambilUlang(), 10_000);
    return () => window.clearInterval(interval);
  }, [antre, terputus]);
  const daftar = hasil.data?.daftar ?? [];
  const baris = daftar.filter((b) => [b.nama, b.nomor].some((teks) => teks?.toLocaleLowerCase("id-ID").includes(kata.trim().toLocaleLowerCase("id-ID")))
    && (!outlet.length || outlet.includes(b.outlet))
    && (!bayar.length || bayar.includes(labelBayar(b)))
    && (!wallet.length || wallet.includes(labelWallet(b)))
    && (tab !== "seblak_berkah" || b.jenis !== tab || !voucher.length || voucher.includes(nomorVoucher(b))));
  const tampil = baris.filter((b) => b.jenis === tab);
  const tagihanBulanLalu = hasilBulanLalu.galat ? undefined : hasilBulanLalu.data;
  const bannerTab = tab === "tf2" && tagihanBulanLalu?.tf2 ? "tf2" : tagihanBulanLalu?.tf1 ? "tf1" : "tf2";
  const totalAdmin = tampil.reduce((total, b) => total + (b.pembayaran?.biaya_admin ?? 0), 0);

  function pindah(tujuanBulan: string | undefined, tujuanTab: string) {
    setHalaman(1);
    const params = new URLSearchParams({ tab: tujuanTab });
    if (tujuanBulan) params.set("bulan", tujuanBulan);
    if (saringBelumDibayar && tujuanBulan === bulan) params.set("status", "belum_dibayar");
    router.replace("/head-office/transfer-karyawan/?" + params);
  }

  function reset() {
    setKata(""); setOutlet([]); setBayar([]); setWallet([]); setVoucher([]); setHalaman(1);
  }

  async function lihatPengajuan(id: string) {
    setPesan(""); setMemuatDetail(true);
    try {
      const daftar = await rpcPengajuan<Pengajuan[]>("hrd_m2_daftar", { lingkup: "finance", id });
      const ajuan = daftar.find((a) => a.id === id && a.jenis === "kompensasi");
      if (!ajuan) throw new Error();
      setDetail(ajuan);
    } catch {
      setGalatSalin(true); setPesan("Detail pengajuan belum bisa dimuat. Coba lagi.");
    } finally {
      setMemuatDetail(false);
    }
  }

  async function bukaWA(karyawan: string) {
    setPesan("");
    setMemuatWA(true);
    try {
      const penerima = await penerimaPayslip(bulan + "-01", karyawan);
      const tautan = new URL("/outlet/payslip-saya/?bulan=" + bulan, window.location.origin).href;
      setWA({ tanpaLampiran: true, judul: "Kirim payslip ke WA", namaPenerima: formatNamaOrang(penerima.nama),
        telepon: penerima.telepon,
        pesan: isiTemplatPayslip(penerima.templat, { nama: formatNamaOrang(penerima.panggilan), periode: labelBulan(bulan), tautan }) });
    } catch {
      setGalatSalin(true);
      setPesan("Penerima WA belum bisa dimuat. Coba lagi.");
    } finally {
      setMemuatWA(false);
    }
  }

  function aksiBaris(b: BarisTransfer) {
    const tindakan: TindakanBaris[] = [];
    const bukaUnggah = (ganti: boolean) => { setPesan(""); setUnggah({ baris: b, ganti }); };
    const pembayaran = b.pembayaran;
    if (b.kompensasi_id) {
      const id = b.kompensasi_id;
      tindakan.push({ nama: "Lihat detail pengajuan", ikon: ikonAksi.lihat, disabled: memuatDetail,
        jalankan: () => void lihatPengajuan(id) });
    }
    if (!b.resmi && b.lengkap && izin.catat && b.nominal !== null && b.nominal > 0) {
      tindakan.push({ nama: "Bayar", ikon: ikonAksi.bayar, jalankan: () => bukaUnggah(false) });
    }
    if (pembayaran?.bukti) {
      tindakan.push({ nama: "Lihat bukti", ikon: ikonAksi.lihat, jalankan: () => setLihat({ pembayaran, nama: formatNamaOrang(b.nama) }) });
      if (izin.catat) tindakan.push({ nama: "Ganti bukti", ikon: ikonAksi.ubah, jalankan: () => bukaUnggah(true) });
    }
    for (const p of [pembayaran, ...b.pemulihan]) {
      if (!p) continue;
      for (const aksi of aksiUntukWallet(p.status_wallet ?? undefined, p.batal, izin.catat, izin.batal)) {
        const nama = aksi === "batal" ? "Batalkan transfer" : aksi === "ulang" ? "Coba lagi catat Wallet" : labelAksiWallet[aksi];
        const ikon = aksi === "batal" ? ikonAksi.batal : aksi === "ulang" || aksi === "ulang_hapus" ? ikonAksi.kirim : ikonAksi.setujui;
        tindakan.push({ nama: p.batal && (pembayaran || b.pemulihan.length > 1) ? nama + " · " + p.nomor : nama,
          ikon, jalankan: () => { setPesan(""); setPemulihan({ pembayaran: p, nama: formatNamaOrang(b.nama), aksi }); } });
      }
    }
    const id = b.karyawan_id;
    if (b.jenis === "tf2" && b.resmi && id && siapWA.data?.includes(id)) {
      tindakan.push({ nama: "Kirim ke WA", ikon: ikonAksi.wa, disabled: memuatWA, jalankan: () => void bukaWA(id) });
    }
    const menu = <AksiBaris nama={b.nomor ?? b.nama} tindakan={tindakan} jumlahMaks={3} disabled={hasil.menyegarkan} />;
    if (b.jenis !== "freelance" || b.resmi || b.nominal !== 0 || !izin.catat) return menu;
    const alasan = "nominal-nol-" + b.id;
    return <div className="flex items-center gap-2">
      <div className="grid justify-items-center gap-1">
        <Button type="button" variant="ghost" size="icon" className="sm:w-auto sm:px-3" disabled
          aria-label={"Bayar " + b.nama} aria-describedby={alasan}>
          <ikonAksi.bayar aria-hidden /><span className="hidden sm:inline">Bayar</span>
        </Button>
        <span id={alasan} className="text-xs text-muted-foreground">Nominal Rp0</span>
      </div>
      {menu}
    </div>;
  }

  async function bukaGantiTersimpan(lama: BarisTransfer) {
    const baris = lama.kompensasi_id
      ? await muatKompensasiAktif(lama.kompensasi_id)
      : (await muatTransfer(bulan + "-01")).daftar.find((b) => b.id === lama.id);
    if (!baris?.pembayaran?.bukti) throw new Error("Bukti tersimpan belum bisa dimuat. Coba lagi.");
    hasil.segarkan();
    setUnggah({ baris, ganti: true });
  }

  async function salin(b: BarisTransfer) {
    setPesan("");
    try {
      // Mulai penulisan saat klik agar Safari mengizinkan ClipboardItem
      // meski nomor baru dibuka oleh server setelah memeriksa akses.
      if (!navigator.clipboard || typeof ClipboardItem === "undefined") throw new Error();
      setGalatSalin(false);
      const nomor = rpcTransfer<string>("hrd_p57_salin_rekening", { karyawan_id: b.karyawan_id, voucher_id: b.voucher_id, shift_id: b.shift_id });
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": nomor.then((nilai) =>
        new Blob([nilai], { type: "text/plain" })) })]);
      setPesan("Tujuan transfer disalin.");
    } catch {
      setGalatSalin(true);
      setPesan("Tujuan transfer belum bisa disalin.");
    }
  }

  if (!izin.baca) return null;
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
      <h1 className={judulHalaman}>Pembayaran karyawan</h1>
      {peran === "owner" && <Button asChild variant="outline">
        <Link href="/head-office/pengaturan-wallet/"><Settings aria-hidden />Pengaturan Wallet</Link>
      </Button>}
    </div>
    <div className="flex flex-wrap gap-2">
      <PilihBulan label="Bulan periode" nilai={bulan + "-01"} opsi={opsiBulanKalender("1900-01", kini)}
        ubah={(nilai) => pindah(nilai.slice(0, 7), tab)} />
    </div>
    {hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa />}
    {siapWA.galat && <GalatMuat galat={siapWA.galat} coba={siapWA.muat} ulangGalatBiasa />}
    {(tab === "tf1" || tab === "tf2") && hasil.data?.galatGaji && <GalatMuat galat={hasil.data.galatGaji} coba={hasil.muat} ulangGalatBiasa />}
    {terputus && <WalletTerputus sejak={terputus} menunggu={sambungan.data?.menunggu}
      bantuan={peran === "owner" && <BantuanSambunganWallet />} />}
    {hasilBulanLalu.galat && <GalatMuat galat={hasilBulanLalu.galat} coba={hasilBulanLalu.muat} ulangGalatBiasa />}
    {tagihanBulanLalu?.total ? <div role="status" className="flex items-start gap-2 rounded-lg border bg-muted/50 px-3 py-2 text-sm">
      <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <strong>{formatNumber(tagihanBulanLalu.total)} tagihan gaji bulan lalu belum dibayar</strong>
        <Link className="w-fit shrink-0 font-semibold text-action-primary underline underline-offset-2"
          href={`/head-office/transfer-karyawan/?bulan=${bulanLalu}&tab=${bannerTab}&status=belum_dibayar`}>
          Lihat {namaBulan.format(new Date(bulanLalu + "-01"))}
        </Link>
      </div>
    </div> : null}
    {pesan && <PesanInduk gagal={galatSalin}>{pesan}</PesanInduk>}
    {tab === "kompensasi" && hasil.data?.galatKompensasi && <GalatMuat galat={hasil.data.galatKompensasi} coba={hasil.muat} ulangGalatBiasa />}
    <Tabs value={tab} onValueChange={(nilai) => {
      pindah(bulanPilihan, nilai);
    }} className="min-h-0 flex-1">
      <TabelCK judul={tab === "kompensasi" ? "Kompensasi" : "Pembayaran karyawan"} kolom={semuaKolom} kolomAngka={["Nominal", "Biaya admin"]}
        kolomTersembunyiAwal={["Akun Wallet"]} aksi page={halaman} setPage={setHalaman}
        memuat={!hasil.data && hasil.menyegarkan} menyegarkan={hasil.menyegarkan}
        kosong={{ judul: "Belum ada tagihan", reset: kata || outlet.length || bayar.length || wallet.length ||
          (tab === "seblak_berkah" && voucher.length) ? reset : false }}
        cari={<Input type="search" aria-label={tab === "kompensasi" ? "Cari nama atau nomor" : "Cari nama"}
          placeholder={tab === "kompensasi" ? "Cari nama atau nomor" : "Cari nama"} value={kata}
          onChange={(e) => { setKata(e.target.value); setHalaman(1); }} />}
        toolbar={<>
          <ProductFilter label="Outlet" values={[...new Set(daftar.map((b) => b.outlet))].sort()} selected={outlet}
            onChange={(v) => { setOutlet(v); setHalaman(1); }} />
          <ProductFilter label="Status bayar" values={["Belum dibayar", "Sudah dibayar"]} selected={bayar}
            onChange={(v) => { setBayar(v); setHalaman(1); }} />
          <ProductFilter label="Status Wallet" varianStatus={varianFilterWallet} values={Object.values(labelStatusWallet).filter((label) => label !== "Dibatalkan")}
            selected={wallet} onChange={(v) => { setWallet(v); setHalaman(1); }} />
          {tab === "seblak_berkah" && <ProductFilter label="Voucher" values={["Voucher 1", "Voucher 2"]} selected={voucher}
            onChange={(v) => { setVoucher(v); setHalaman(1); }} />}
        </>}
        tab={{ aktif: tab, navigasi: <div className="overflow-x-auto border-b">
          <TabsList variant="line" aria-label="Jenis Pembayaran karyawan">
            {tabTransfer.map(({ id, label }) => {
              const jumlah = baris.filter((b) => b.jenis === id && (perluTindakanTransfer(b.resmi, catatanWallet(b)?.status_wallet ?? null) ||
                b.pemulihan.some((p) => perluTindakanTransfer(true, p.status_wallet)))).length;
              return <TabsTrigger key={id} value={id}>{label} <span>{formatNumber(jumlah)}</span></TabsTrigger>;
            })}
          </TabsList>
        </div> }}
        rows={tampil.map((b) => {
          const p = catatanWallet(b);
          return { id: b.id, sel: [
            <div key="nama" className="grid w-20 min-w-0 sm:w-44">
              <TeksSel bukaSaatDiketuk className="min-w-0">{formatNamaOrang(b.nama)}</TeksSel>
              <div className="flex min-w-0 gap-1 text-xs font-normal text-muted-foreground">
                {b.nomor && <span className="shrink-0">{b.nomor}</span>}
                <TeksSel className="min-w-0">{[b.jabatan, b.outlet,
                  b.mulai && !b.nomor ? formatTanggal(tanggalWIB.format(new Date(b.mulai))) : nomorVoucher(b)].filter(Boolean).join(" · ")}</TeksSel>
              </div>
            </div>,
            b.nominal === null ? "—" : formatRupiah(b.nominal),
            izin.catat && b.akhir ? <span key="rekening" className="inline-flex items-center gap-1">
              {[b.bank, "•••• " + b.akhir].filter(Boolean).join(" · ")}
              <Button type="button" variant="ghost" size="icon" className="size-8" aria-label={"Salin rekening " + b.nama}
                onClick={() => void salin(b)}><Copy aria-hidden /></Button>
            </span> : b.lengkap ? "—" : "Rekening kosong",
            b.pembayaran ? formatRupiah(b.pembayaran.biaya_admin) : "—",
            b.pembayaran ? formatTanggal(b.pembayaran.tanggal) : "—",
            p?.akun ?? b.akun ?? "—",
            <Status key="bayar" nilai={labelBayar(b)} varian={b.resmi ? "Final" : "Menunggu"} />,
            p?.status_wallet ? <span key="wallet" title={p.pesan_wallet ?? undefined}><StatusWallet status={p.status_wallet} /></span> : "—",
          ], aksi: aksiBaris(b) };
        })} />
    </Tabs>
    <p className="text-sm">Total biaya admin <strong>{formatRupiah(totalAdmin)}</strong></p>
    {wa && <LampiranWhatsApp dokumen={wa} tutup={() => setWA(undefined)} />}
    {detail && <DetailPengajuan ajuan={detail} judul="Kompensasi" tutup={() => setDetail(undefined)} />}
    {unggah && <DialogUnggah key={unggah.ganti ? unggah.baris.pembayaran?.bukti : unggah.baris.id}
      {...unggah} bulan={bulan + "-01"} bukaGanti={() => bukaGantiTersimpan(unggah.baris)} tutup={() => setUnggah(undefined)}
      selesai={() => { if (unggah.ganti) { setGalatSalin(false); setPesan("Bukti transfer diganti."); } setUnggah(undefined); hasil.segarkan(); hasilBulanLalu.segarkan(); sambungan.segarkan(); siapWA.segarkan(); }} />}
    {pemulihan && <DialogTindakanWallet jenis={pemulihan.pembayaran.jenis === "kompensasi" ? "kompensasi" : "karyawan"} aksi={pemulihan.aksi}
      sasaran={{ ...pemulihan.pembayaran, status_wallet: pemulihan.pembayaran.status_wallet ?? undefined, nama: pemulihan.nama, total: pemulihan.pembayaran.nominal }}
      tutup={() => setPemulihan(undefined)} selesai={() => { setPemulihan(undefined); hasil.segarkan(); hasilBulanLalu.segarkan(); siapWA.segarkan(); }} />}
    {lihat?.pembayaran.bukti && <DialogBukti bucket={lihat.pembayaran.jenis === "kompensasi" ? bucketBuktiKompensasi : bucketBuktiTransfer} tutup={() => setLihat(undefined)}
      pembayaran={{ bukti: lihat.pembayaran.bukti, nomor: lihat.pembayaran.nomor, supplier: lihat.nama, total: lihat.pembayaran.nominal }} />}
  </section>;
}

export default function Page() {
  return <AksesKomunikasi peran={["owner", "finance", "manager"]}>
    <Suspense><LayarTransfer /></Suspense>
  </AksesKomunikasi>;
}
