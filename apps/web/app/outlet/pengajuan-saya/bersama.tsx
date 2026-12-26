"use client";

import { formatNamaOrang } from "@ssn/domain";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { db } from "@ssn/db";
import { cn } from "@ssn/ui/utils";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@ssn/ui/components/dialog";
import { Input } from "../../gaya/b/_ui/input";
import { PilihBulan } from "../../central-kitchen/_bersama/pilih-bulan";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { AksiBaris, type TindakanBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { ikonAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { Status, TabelCK, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { formatTanggal, formatRupiah } from "../../central-kitchen/_bersama/isian";
import { StatusWallet, labelStatusWallet, varianFilterWallet } from "../../_finance/status-wallet";
import { hariIni } from "../../central-kitchen/_bersama/tanggal-ck";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { isiKeputusan, kakiKeputusan, kepalaKeputusan, wadahKeputusan } from "../../central-kitchen/_bersama/dialog-keputusan";
import { bucketPengajuan, daftarPengajuan, daftarPengajuanSendiri, labelJenisPengajuan, namaRincian, rpcPengajuan, statusPengajuan, type Pengajuan } from "./data";

const bulanWIB = new Intl.DateTimeFormat("sv-SE", { year: "numeric", month: "2-digit", timeZone: "Asia/Jakarta" });
export const judulInfoPengajuan = "Informasi pengajuan";

export function StatusPengajuan({ nilai }: { nilai: Pengajuan["status"] }) {
  const varian = { "Menunggu HRD": "Menunggu HRD", Disetujui: "Selesai", Ditolak: "Void", Ditransfer: "Selesai" } as const;
  return <Status nilai={nilai} varian={varian[nilai]} />;
}

export function DetailPengajuan({ ajuan, tutup, judul, children, kaki, keputusan, pemicu }: {
  ajuan: Pengajuan; tutup: () => void; judul: string; children?: ReactNode; kaki?: ReactNode;
  keputusan?: { pemicu: HTMLElement | null };
  pemicu?: HTMLElement | null;
}) {
  const [galatBukti, setGalatBukti] = useState("");
  const bukti = [...ajuan.bukti, ...(ajuan.bukti_tf ? [ajuan.bukti_tf] : [])];
  async function lihatBukti(berkas: string) {
    setGalatBukti("");
    const tab = window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    const { data, error } = await db().storage.from(bucketPengajuan).createSignedUrl(berkas, 90);
    if (error || !tab) {
      tab?.close();
      setGalatBukti("Bukti belum bisa dibuka. Coba lagi.");
    } else tab.location.replace(data.signedUrl);
  }
  const jenis = labelJenisPengajuan[ajuan.jenis] + " · " + namaRincian(ajuan);
  const fokusKembali = keputusan?.pemicu ?? pemicu;
  const identitas = ajuan.nomor + " · " + formatNamaOrang(ajuan.nama) + " · " + formatTanggal(ajuan.tanggal);
  return <Dialog open onOpenChange={(buka) => { if (!buka) tutup(); }}>
    <DialogContent
      onCloseAutoFocus={fokusKembali ? (event) => {
        event.preventDefault();
        fokusKembali.focus();
      } : undefined}
      className={wadahKeputusan}>
      <DialogHeader className={kepalaKeputusan}>
        <DialogTitle>{judul}</DialogTitle>
        <StatusPengajuan nilai={ajuan.status} />
        <DialogDescription className="sr-only">{identitas}</DialogDescription>
      </DialogHeader>
      <div className={isiKeputusan}>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm">
          <dt className="text-muted-foreground">Pengaju</dt><dd className="wrap-anywhere font-semibold">{formatNamaOrang(ajuan.nama)}</dd>
          <dt className="text-muted-foreground">No. pengajuan</dt><dd className="wrap-anywhere">{ajuan.nomor}</dd>
          <dt className="text-muted-foreground">Tanggal</dt><dd>{formatTanggal(ajuan.tanggal)}</dd>
          <dt className="text-muted-foreground">Jenis</dt><dd className="wrap-anywhere">{jenis}</dd>
          {ajuan.masuk && ajuan.pulang && <><dt className="text-muted-foreground">Jam</dt><dd>{ajuan.masuk.slice(0, 5)}–{ajuan.pulang.slice(0, 5)}</dd></>}
          {ajuan.nama_absen && <><dt className="text-muted-foreground">Yang tidak masuk</dt><dd className="wrap-anywhere">{formatNamaOrang(ajuan.nama_absen)}</dd></>}
          {ajuan.nama_penerima && <><dt className="text-muted-foreground">Penerima</dt><dd className="wrap-anywhere">{formatNamaOrang(ajuan.nama_penerima)}</dd></>}
          {ajuan.nominal !== null && <><dt className="text-muted-foreground">Nominal</dt><dd>{formatRupiah(ajuan.nominal)}</dd></>}
        </dl>
        <div className="rounded-lg bg-muted p-3">
          <p className="font-semibold">Alasan pengaju</p>
          <p className="mt-1 wrap-anywhere whitespace-pre-wrap">{ajuan.alasan}</p>
        </div>
        {ajuan.info && <div className="rounded-lg border p-3">
          <p className="font-semibold">{judulInfoPengajuan}</p>
          <p className="mt-1 wrap-anywhere whitespace-pre-wrap">{ajuan.info}</p>
        </div>}
        {ajuan.wallet_galat && <PesanInduk gagal>{ajuan.wallet_galat}</PesanInduk>}
        {ajuan.catatan && (keputusan ? <p className="whitespace-pre-wrap break-words">Catatan · {ajuan.catatan}</p> : <div className="rounded-lg border p-3">
          <p className="font-semibold">Catatan pemeriksa</p>
          <p className="mt-1 wrap-anywhere whitespace-pre-wrap">{ajuan.catatan}</p>
        </div>)}
        {!keputusan && bukti.length > 0 && <section aria-labelledby="kelompok-bukti" className="space-y-2">
          <h3 id="kelompok-bukti" className="font-semibold">Bukti</h3>
          <div className="flex flex-wrap gap-2">
            {bukti.map((berkas, i) => <Button variant="outline" key={berkas} onClick={() => void lihatBukti(berkas)}>
              {berkas === ajuan.bukti_tf ? "Lihat bukti transfer" : "Lihat bukti " + (i + 1)}
            </Button>)}
          </div>
        </section>}
        {keputusan && bukti.map((berkas, i) => <Button variant="outline" key={berkas} onClick={() => void lihatBukti(berkas)}>
          {berkas === ajuan.bukti_tf ? "Lihat bukti transfer" : "Lihat bukti " + (i + 1)}
        </Button>)}
        {galatBukti && <PesanInduk gagal>{galatBukti}</PesanInduk>}
        {children}
      </div>
      {kaki && <DialogFooter className={kakiKeputusan}>{kaki}</DialogFooter>}
    </DialogContent>
  </Dialog>;
}

function BandingDariLonceng({ semua, judul, tindakan }: {
  semua: Pengajuan[];
  judul: string;
  tindakan: (a: Pengajuan) => TindakanBaris[];
}) {
  const query = useSearchParams();
  const router = useRouter();
  const jalur = usePathname();
  const id = query.get("banding");
  const ajuan = semua.find((a) => a.jenis === "banding" && a.id === id);
  if (!ajuan) return null;
  const aksi = tindakan(ajuan);
  function tutup() {
    const params = new URLSearchParams(query);
    params.delete("banding");
    router.replace(jalur + (params.size ? "?" + params : ""), { scroll: false });
  }
  return <DetailPengajuan ajuan={ajuan} judul={judul} tutup={tutup}
    kaki={aksi.length ? <>
      {aksi.map((item) => <Button key={item.nama} variant="outline" disabled={item.disabled} onClick={() => {
        tutup();
        item.jalankan();
      }}><item.ikon aria-hidden />{item.nama}</Button>)}
    </> : undefined} />;
}

async function daftarFinance() {
  const [ajuan,wallet] = await Promise.all([
    rpcPengajuan<Pengajuan[]>("hrd_m2_daftar",{ lingkup:"finance" }),
    rpcPengajuan<Record<string,Partial<Pengajuan>>>("hrd_m2_wallet_status"),
  ]);
  return ajuan.map((a) => ({ ...a,...wallet[a.id] }));
}

export function DaftarM2({ mode, judul, kepala, aksi, filterAwal, jenisPribadi, versiSegar }: {
  mode: "crew" | "verifikasi" | "finance"; judul: string; kepala?: ReactNode; jenisPribadi?: string[];
  aksi?: (ajuan: Pengajuan, segarkan: () => void) => TindakanBaris[];
  filterAwal?: { jenis: string[]; status: string[]; bulan: string };
  versiSegar?: number;
}) {
  const data = useMuatDaftar(mode === "finance" ? daftarFinance : mode === "crew" ? daftarPengajuanSendiri : daftarPengajuan);
  const [lihat, setLihat] = useState<{ ajuan: Pengajuan; pemicu?: HTMLButtonElement }>();
  const [cari, setCari] = useState("");
  const [page, setPage] = useState(1);
  const [jenis, setJenis] = useState<string[]>(filterAwal?.jenis ?? []);
  const [rincian, setRincian] = useState<string[]>([]);
  const [status, setStatus] = useState<string[]>(filterAwal?.status ?? []);
  const [wallet, setWallet] = useState<string[]>([]);
  const [outlet, setOutlet] = useState<string[]>([]);
  const [bulan, setBulan] = useState(filterAwal?.bulan ?? "");
  const crew = mode === "crew";
  const finance = mode === "finance";
  const semua = data.data ?? [];
  const sedangDikirim = finance && semua.some((a) => a.wallet_status === "belum_tercatat" || a.wallet_status === "menghapus");
  const segarkanWallet = useEffectEvent(() => { if (document.visibilityState === "visible") data.segarkan(); });
  useEffect(() => {
    if (!sedangDikirim) return;
    const interval = window.setInterval(() => segarkanWallet(), 10_000);
    return () => window.clearInterval(interval);
  }, [sedangDikirim]);
  const segarkanDaftar = useEffectEvent(() => data.segarkan());
  useEffect(() => {
    if (!versiSegar) return;
    segarkanDaftar();
  }, [versiSegar]);
  const statusBayar = (a: Pengajuan) => a.status === "Ditransfer" ? "Sudah dibayar" : "Belum dibayar";
  const statusWallet = (a: Pengajuan) => a.wallet_status === "belum" ? "belum_tercatat" : a.wallet_status;
  const periodeAdmin = bulan || hariIni().slice(0, 7);
  const totalAdmin = semua.reduce((jumlah, a) => {
    const dibayar = a.dibayar_pada ?? a.ditransfer;
    return a.status === "Ditransfer" && dibayar && bulanWIB.format(new Date(dibayar)) === periodeAdmin
      ? jumlah + (a.biaya_admin ?? 0) : jumlah;
  }, 0);
  const filterRincian = semua.filter((a) => !jenis.length || jenis.includes(labelJenisPengajuan[a.jenis]));
  const bulanAda = [...new Set([bulan, ...semua.map((a) => a.tanggal.slice(0, 7))])].filter(Boolean).sort().reverse();
  const rows = semua.filter((a) =>
    (crew ? a.nomor : [a.nomor,a.nama,a.nama_penerima].join(" ")).toLowerCase().includes(cari.trim().toLowerCase())
    && (!jenis.length || jenis.includes(labelJenisPengajuan[a.jenis]))
    && (!rincian.length || rincian.includes(namaRincian(a)))
    && (!status.length || status.includes(finance ? statusBayar(a) : a.status))
    && (!wallet.length || (a.wallet_status && wallet.includes(labelStatusWallet[statusWallet(a)!])))
    && (!outlet.length || outlet.includes(a.outlet))
    && (!bulan || a.tanggal.startsWith(bulan)));
  const aksiPerBaris = new Map(semua.map((a) => [a.id, [
    { nama: "Lihat", ikon: ikonAksi.lihat, jalankan: (pemicu?: HTMLButtonElement) => setLihat({ ajuan: a, pemicu }) }, ...(aksi?.(a, data.segarkan) ?? []),
  ]]));
  const jumlahMaks = [...aksiPerBaris.values()].reduce((maks, tindakan) => Math.max(maks, tindakan.length), 0);
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <header className={cn("flex flex-wrap items-end justify-between gap-3", crew && "items-center max-sm:gap-2")}>
      <h1 className={cn(judulHalaman, crew && "max-sm:text-xl max-sm:leading-tight")}>{judul}</h1>
      {kepala}
    </header>
    {finance && <p className="text-sm text-muted-foreground">Total biaya admin {bulan || "bulan ini"} <strong>{formatRupiah(totalAdmin)}</strong></p>}
    <TabelCK judul={judul} page={page} setPage={setPage} aksi
      kosong={{
        judul: finance ? "Belum ada kompensasi" : "Belum ada pengajuan",
        catatan: crew ? "Pengajuan yang dikirim dan hasilnya akan muncul di sini."
          : finance ? "Kompensasi yang siap ditangani Finance akan muncul di sini."
            : "Pengajuan dari Crew akan muncul di sini untuk diperiksa.",
        reset: !!(cari.trim() || jenis.length || rincian.length || status.length || wallet.length || outlet.length || bulan) && (() => {
          setCari(""); setJenis([]); setRincian([]); setStatus([]); setWallet([]); setOutlet([]); setBulan(""); setPage(1);
        }),
      }}
      kolom={crew ? ["Nomor","Jenis","Tanggal","Hasil","Status"] : finance
        ? ["Nomor","Penerima","Outlet","Tanggal","Nominal","Biaya admin","Status bayar","Status Wallet"]
        : ["Nomor","Jenis","Karyawan","Tanggal","Cek sistem","Status"]}
      kolomAngka={finance ? ["Nominal","Biaya admin"] : []}
      memuat={!data.data && data.menyegarkan} menyegarkan={!!data.data && data.menyegarkan}
      pesan={data.galat && <GalatMuat galat={data.galat} coba={data.muat} />}
      cari={<Input type="search" aria-label={crew ? "Cari nomor" : "Cari nama atau nomor"} placeholder="Cari…"
        value={cari} onChange={(e) => { setCari(e.target.value); setPage(1); }} />}
      toolbar={<>
        {!finance && <ProductFilter label="Jenis" values={jenisPribadi ?? Object.values(labelJenisPengajuan)} selected={jenis}
          onChange={(v) => { setJenis(v); setRincian([]); setPage(1); }} />}
        {mode === "verifikasi" && <ProductFilter label="Rincian" values={[...new Set(filterRincian.map(namaRincian))]}
          selected={rincian} onChange={(v) => { setRincian(v); setPage(1); }} />}
        {!crew && <ProductFilter label="Outlet" values={[...new Set(semua.map((a) => a.outlet))]} selected={outlet}
          onChange={(v) => { setOutlet(v); setPage(1); }} />}
        <ProductFilter label={finance ? "Status bayar" : "Status"} values={finance ? ["Belum dibayar","Sudah dibayar"] : statusPengajuan} selected={status} statusBaris={semua.map((a) => finance ? statusBayar(a) : a.status)}
          onChange={(v) => { setStatus(v); setPage(1); }} />
        {finance && <ProductFilter label="Status Wallet" varianStatus={varianFilterWallet} values={Object.values(labelStatusWallet)} selected={wallet}
          onChange={(v) => { setWallet(v); setPage(1); }} />}
        <PilihBulan label="Bulan" semuaBulan nilai={bulan ? bulan + "-01" : ""}
          ubah={(v) => { setBulan(v.slice(0, 7)); setPage(1); }} opsi={bulanAda.map((b) => b + "-01")} />
      </>}
      rows={rows.map((a) => {
        const tindakan = aksiPerBaris.get(a.id) ?? [];
        const tipe = <div className="grid"><strong>{labelJenisPengajuan[a.jenis]}</strong>
          <span className="text-xs text-muted-foreground">{namaRincian(a)}</span></div>;
        const statusUtama = finance
          ? <Status key="status" nilai={statusBayar(a)} varian={a.status === "Ditransfer" ? "Selesai" : "Menunggu HRD"} />
          : <StatusPengajuan key="status" nilai={a.status} />;
        const labelWallet = statusWallet(a);
        const tanggal = formatTanggal(a.tanggal);
        return { id: a.id, sel: [a.nomor, ...(crew ? [tipe,tanggal,a.catatan ?? a.info ?? "—"] : finance
          ? [a.nama_penerima && formatNamaOrang(a.nama_penerima),a.outlet,tanggal,a.nominal === null ? "—" : formatRupiah(a.nominal),
            a.status === "Ditransfer" ? formatRupiah(a.biaya_admin ?? 0) : "—"]
          : [tipe,<div key="karyawan" className="grid"><strong>{formatNamaOrang(a.nama)}</strong><span className="text-xs text-muted-foreground">{a.outlet}</span></div>,
            tanggal,a.info ?? a.cek_sistem]), statusUtama,
          ...(finance ? [labelWallet ? <div key="wallet" className="grid gap-1"><StatusWallet status={labelWallet} />
            {a.wallet_galat && <span className="max-w-56 truncate text-xs text-muted-foreground" title={a.wallet_galat}>{a.wallet_galat}</span>}</div> : "—"] : [])],
          aksi: <AksiBaris nama={a.nomor} tindakan={tindakan} jumlahMaks={jumlahMaks} /> };
      })} />
    {!finance && <Suspense><BandingDariLonceng semua={semua} judul={judul} tindakan={(a) => aksi?.(a, data.segarkan) ?? []} /></Suspense>}
    {lihat && <DetailPengajuan ajuan={lihat.ajuan} pemicu={lihat.pemicu} judul={judul} tutup={() => setLihat(undefined)} />}
  </section>;
}
