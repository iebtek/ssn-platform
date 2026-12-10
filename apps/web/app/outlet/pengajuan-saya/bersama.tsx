"use client";

import { useState, type ReactNode } from "react";
import { db } from "@ssn/db";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@ssn/ui/components/dialog";
import { Input } from "../../gaya/b/_ui/input";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { AksiBaris, type TindakanBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { ikonAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { Status, TabelCK, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { formatTanggal, formatRupiah } from "../../central-kitchen/_bersama/isian";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { bucketPengajuan, daftarPengajuan, labelJenisPengajuan, namaRincian, rpcPengajuan, statusPengajuan, type Pengajuan } from "./data";

export function StatusPengajuan({ nilai }: { nilai: Pengajuan["status"] }) {
  const varian = { "Menunggu HRD": "Menunggu HRD", Disetujui: "Selesai", Ditolak: "Void", Ditransfer: "Selesai" } as const;
  return <Status nilai={nilai} varian={varian[nilai]} />;
}

export function DetailPengajuan({ ajuan, tutup, judul, children, kaki }: {
  ajuan: Pengajuan; tutup: () => void; judul: string; children?: ReactNode; kaki?: ReactNode;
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
  return <Dialog open onOpenChange={(buka) => { if (!buka) tutup(); }}>
    <DialogContent showCloseButton={false} className="max-h-[85dvh] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden">
      <DialogHeader className="border-b pb-4 text-left">
        <DialogTitle>{judul}</DialogTitle>
        <DialogDescription>{ajuan.nomor} · {ajuan.nama} · {formatTanggal(ajuan.tanggal)}</DialogDescription>
      </DialogHeader>
      <div className="min-w-0 space-y-3 overflow-y-auto">
        <StatusPengajuan nilai={ajuan.status} />
        <p>{labelJenisPengajuan[ajuan.jenis]} · {namaRincian(ajuan)}</p>
        {ajuan.masuk && ajuan.pulang && <p>{ajuan.masuk.slice(0, 5)}–{ajuan.pulang.slice(0, 5)}</p>}
        {ajuan.nama_absen && <p>Yang tidak masuk · {ajuan.nama_absen}</p>}
        {ajuan.nama_penerima && <p>Penerima · {ajuan.nama_penerima}</p>}
        {ajuan.nominal !== null && <p>Nominal · {formatRupiah(ajuan.nominal)}</p>}
        <p className="whitespace-pre-wrap break-words">{ajuan.alasan}</p>
        {ajuan.info && <p>{ajuan.info}</p>}
        {ajuan.wallet_galat && <PesanInduk gagal>{ajuan.wallet_galat}</PesanInduk>}
        {ajuan.catatan && <p className="whitespace-pre-wrap break-words">Catatan · {ajuan.catatan}</p>}
        {bukti.map((berkas, i) => <Button variant="outline" key={berkas} onClick={() => void lihatBukti(berkas)}>
          {berkas === ajuan.bukti_tf ? "Lihat bukti transfer" : "Lihat bukti " + (i + 1)}
        </Button>)}
        {galatBukti && <PesanInduk gagal>{galatBukti}</PesanInduk>}
        {children}
      </div>
      <DialogFooter className="border-t pt-4">{kaki ?? <Button variant="outline" onClick={tutup}>Tutup</Button>}</DialogFooter>
    </DialogContent>
  </Dialog>;
}

async function daftarFinance() {
  const [ajuan,wallet] = await Promise.all([
    rpcPengajuan<Pengajuan[]>("hrd_m2_daftar",{ lingkup:"finance" }),
    rpcPengajuan<Record<string,Pick<Pengajuan,"wallet_status" | "wallet_galat" | "akun_wallet">>>("hrd_m2_wallet_status"),
  ]);
  return ajuan.map((a) => ({ ...a,...wallet[a.id] }));
}

export function DaftarM2({ mode, judul, kepala, aksi }: {
  mode: "crew" | "verifikasi" | "finance"; judul: string; kepala?: ReactNode;
  aksi?: (ajuan: Pengajuan, segarkan: () => void) => TindakanBaris[];
}) {
  const data = useMuatDaftar(mode === "finance" ? daftarFinance : daftarPengajuan);
  const [lihat, setLihat] = useState<Pengajuan>();
  const [cari, setCari] = useState("");
  const [page, setPage] = useState(1);
  const [jenis, setJenis] = useState<string[]>([]);
  const [rincian, setRincian] = useState<string[]>([]);
  const [status, setStatus] = useState<string[]>([]);
  const [outlet, setOutlet] = useState<string[]>([]);
  const [bulan, setBulan] = useState("");
  const crew = mode === "crew";
  const finance = mode === "finance";
  const semua = data.data ?? [];
  const jumlahMaks = !finance && semua.some((a) => (aksi?.(a, data.segarkan).length ?? 0) > 1) ? 3 : 2;
  const filterRincian = semua.filter((a) => !jenis.length || jenis.includes(labelJenisPengajuan[a.jenis]));
  const bulanAda = [...new Set(semua.map((a) => a.tanggal.slice(0, 7)))].sort().reverse();
  const rows = semua.filter((a) =>
    (crew ? a.nomor : [a.nomor,a.nama,a.nama_penerima].join(" ")).toLowerCase().includes(cari.trim().toLowerCase())
    && (!jenis.length || jenis.includes(labelJenisPengajuan[a.jenis]))
    && (!rincian.length || rincian.includes(namaRincian(a)))
    && (!status.length || status.includes(a.status))
    && (!outlet.length || outlet.includes(a.outlet))
    && (!bulan || a.tanggal.startsWith(bulan)));
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <header className="flex flex-wrap items-end justify-between gap-3"><h1 className={judulHalaman}>{judul}</h1>{kepala}</header>
    <TabelCK judul={judul} page={page} setPage={setPage} aksi
      kolom={crew ? ["Nomor","Status","Jenis","Tanggal","Hasil"] : finance
        ? ["Nomor","Status","Penerima","Outlet","Tanggal","Nominal","Wallet"]
        : ["Nomor","Status","Jenis","Karyawan","Tanggal","Cek sistem"]}
      kolomAngka={finance ? ["Nominal"] : []}
      memuat={!data.data && data.menyegarkan} menyegarkan={!!data.data && data.menyegarkan}
      pesan={data.galat && <GalatMuat galat={data.galat} coba={data.muat} />}
      cari={<Input type="search" aria-label={crew ? "Cari nomor" : "Cari nama atau nomor"} placeholder="Cari…"
        value={cari} onChange={(e) => { setCari(e.target.value); setPage(1); }} />}
      toolbar={<>
        {!finance && <ProductFilter label="Jenis" values={Object.values(labelJenisPengajuan)} selected={jenis}
          onChange={(v) => { setJenis(v); setRincian([]); setPage(1); }} />}
        {mode === "verifikasi" && <ProductFilter label="Rincian" values={[...new Set(filterRincian.map(namaRincian))]}
          selected={rincian} onChange={(v) => { setRincian(v); setPage(1); }} />}
        {!crew && <ProductFilter label="Outlet" values={[...new Set(semua.map((a) => a.outlet))]} selected={outlet}
          onChange={(v) => { setOutlet(v); setPage(1); }} />}
        <ProductFilter label="Status" values={statusPengajuan} selected={status} statusBaris={semua.map((a) => a.status)}
          onChange={(v) => { setStatus(v); setPage(1); }} />
        <Pilihan label="Bulan" value={bulan} ubah={(v) => { setBulan(v); setPage(1); }} className="w-auto"
          opsi={[{ value: "", label: "Semua bulan" }, ...bulanAda.map((value) => ({ value, label: new Intl.DateTimeFormat("id-ID",
            { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(value + "-01T00:00:00Z")) }))]} />
      </>}
      rows={rows.map((a) => {
        const tindakan = [{ nama: "Lihat", ikon: ikonAksi.lihat, jalankan: () => setLihat(a) }, ...(aksi?.(a, data.segarkan) ?? [])];
        const tipe = <div className="grid"><strong>{labelJenisPengajuan[a.jenis]}</strong>
          <span className="text-xs text-muted-foreground">{namaRincian(a)}</span></div>;
        const dasar = [a.nomor,<StatusPengajuan key="status" nilai={a.status} />];
        const tanggal = formatTanggal(a.tanggal);
        return { id: a.id, sel: [...dasar, ...(crew ? [tipe,tanggal,a.catatan ?? a.info ?? "—"] : finance
          ? [a.nama_penerima,a.outlet,tanggal,a.nominal === null ? "—" : formatRupiah(a.nominal),
            a.status === "Ditransfer" ? a.wallet_status === "tercatat" ? "Tercatat" : a.wallet_status === "gagal" ? "Gagal" : "Belum tercatat" : "—"]
          : [tipe,<div key="karyawan" className="grid"><strong>{a.nama}</strong><span className="text-xs text-muted-foreground">{a.outlet}</span></div>,
            tanggal,a.info ?? a.cek_sistem])], aksi: <AksiBaris nama={a.nomor} tindakan={tindakan} jumlahMaks={finance ? tindakan.length : jumlahMaks} /> };
      })} />
    {lihat && <DetailPengajuan ajuan={lihat} judul={judul} tutup={() => setLihat(undefined)} />}
  </section>;
}
