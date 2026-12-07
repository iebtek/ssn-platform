"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { jenisResign, pratinjauResign, type JenisResign } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "../../gaya/b/_ui/dialog";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { DialogHapus, useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { Pagination } from "../../central-kitchen/_bersama/pagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../central-kitchen/_bersama/tabel-dasar";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { KelolaAkun } from "../pengguna/kelola";
import { FotoHrd } from "./persetujuan";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { Status } from "../../central-kitchen/_bersama/status";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { useJejakDetail } from "../../_kerangka/workspace-shell";
import { hrd, namaOutlet, namaPeran, samarkanGmail, statusKaryawan, type Isi, type Karyawan, type Outlet } from "./data";
import { detailOnboarding, namaLangkah } from "../../_hrd/onboarding-data";
import { LangkahOnboarding } from "./langkah-onboarding";
import { Bagian, bidang, GridIsian, IsianBidang, IsianHrd, Nilai, rekening, type Kunci, tampilkan } from "./isian";

const kerja = ["nama_lengkap","nama_panggilan","outlet_id","jabatan","tanggal_tercatat","catatan"] as const;
const dataDiri = ["nik","telepon","tempat_lahir","tanggal_lahir","jenis_kelamin","ukuran_seragam","provinsi","kota","alamat","kode_pos"] as const;
function tanggalBerikutnya(tanggal: string) {
  const hari = new Date(tanggal + "T00:00:00Z");
  hari.setUTCDate(hari.getUTCDate() + 1);
  return formatTanggal(hari.toISOString().slice(0,10));
}
function Rincian({ daftar }: { daftar: [string, string][] }) {
  return <dl className="grid gap-1.5 text-sm">{daftar.map(([label, nilai]) =>
    <div key={label} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
      <dt className="text-muted-foreground">{label}</dt><dd className="wrap-anywhere text-right font-medium">{nilai}</dd>
    </div>)}</dl>;
}
function Riwayat({ riwayat }: { riwayat: NonNullable<Karyawan["riwayat"]> }) {
  const [page, setPage] = useState(1);
  const baris: (typeof riwayat[number] & { jumlah: number })[] = [];
  for (const rekam of riwayat) {
    const lalu = baris.at(-1);
    if (rekam.aksi === "Buka data rahasia" && lalu?.aksi === rekam.aksi &&
      rekam.pelaku_grup && lalu.pelaku_grup === rekam.pelaku_grup) lalu.jumlah++;
    else baris.push({ ...rekam, jumlah: 1 });
  }
  const jumlah = Math.max(1, Math.ceil(baris.length / 5));
  const halaman = Math.min(page, jumlah);
  if (!baris.length) return <p className="text-sm text-muted-foreground">Belum ada perubahan.</p>;
  return <>
    <ul className="divide-y">
      {baris.slice((halaman - 1) * 5, halaman * 5).map((r) => <li key={r.id} className="space-y-1 py-2 text-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <p className="font-medium">{r.aksi}{r.jumlah > 1 && ` (${r.jumlah}×)`}</p>
          <time dateTime={r.waktu} className="text-xs text-muted-foreground">{new Date(r.waktu).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}</time>
        </div>
        {(r.aksi === "Centang onboarding" || r.aksi === "Batalkan centang onboarding" || r.aksi === "Tandai tidak perlu pengganti") && <p className="text-xs text-muted-foreground">
          {[typeof r.sesudah?.langkah === "number" ? namaLangkah[r.sesudah.langkah - 1] : undefined,
            r.peran ? namaPeran(r.peran as Karyawan["peran"]) : undefined].filter(Boolean).join(" · ")}
        </p>}
        {r.sesudah?.alasan && <p className="wrap-break-word text-muted-foreground">{r.sesudah.alasan}</p>}
        {r.sesudah?.peran_baru && <p className="text-muted-foreground">{namaPeran(r.sesudah.peran_baru as Karyawan["peran"])}</p>}
        {Object.keys(r.sesudah ?? {}).filter((k) => k in bidang && r.sebelum && r.sebelum[k] !== r.sesudah?.[k]).map((k) =>
          <p key={k} className="wrap-break-word text-muted-foreground">{bidang[k as Kunci]} · {tampilkan(r.sebelum?.[k])} → {tampilkan(r.sesudah?.[k])}</p>)}
      </li>)}
    </ul>
    <Pagination halaman={halaman} jumlah={jumlah} ukuran={5} pilihanUkuran={[5]} setHalaman={setPage} setUkuran={() => {}} />
  </>;
}

function BandingResign() {
  const baris = [
    ["Gaji pokok", "Penuh sampai tanggal keluar", "0%, 50%, atau 75%", "50%"],
    ["Transfer 1", "Seperti biasa", "Tidak ada", "Tidak ada"],
    ["Tunjangan", "Dibayar", "Hangus", "Hangus"],
    ["KPI & lembur (Head Office)", "Dibayar", "Hangus", "Hangus"],
  ];
  return <>
    <Table aria-label="Bandingkan jenis resign">
      <TableHeader><TableRow>{["Aturan", "Baik-baik", "Mendadak", "Dikeluarkan"].map((x) => <TableHead key={x} className="whitespace-normal max-sm:px-1.5">{x}</TableHead>)}</TableRow></TableHeader>
      <TableBody>{baris.map(([judul, ...nilai]) => <TableRow key={judul}>
        <TableHead scope="row" className="whitespace-normal max-sm:px-1.5">{judul}</TableHead>
        {nilai.map((x, i) => <TableCell key={i} className="whitespace-normal max-sm:px-1.5">{x}</TableCell>)}
      </TableRow>)}</TableBody>
    </Table>
    <p className="text-sm">Semua jenis: voucher Seblak Berkah sesudah tanggal keluar tidak diterima.</p>
  </>;
}

function RingkasResign({ jenis, bergabung, keluar }: { jenis: JenisResign; bergabung?: string | null; keluar: string }) {
  const hasil = pratinjauResign(jenis, bergabung, keluar);
  const baris = [
    ["Transfer 1", hasil.transfer1Normal ? "Seperti biasa" : "Tidak ada"],
    ["Transfer 2", jenis === "baik-baik" ? "Seperti biasa" : hasil.persen === null ? "Belum bisa dihitung" : hasil.persen + "% gaji pokok"],
    ["Tunjangan", hasil.tunjanganNormal ? "Mengikuti aturan normal" : "Tidak dibayar"],
    ["Seblak Berkah", (keluar ? "Voucher sesudah " + formatTanggal(keluar) : "Voucher sesudah tanggal keluar") + " tidak diterima"],
    ["Akun", keluar ? "Dicabut " + tanggalBerikutnya(keluar) + " 00.00 WIB" : "Dicabut setelah tanggal keluar"],
  ];
  return <>
    <p className="text-sm text-muted-foreground">{hasil.hari === null ? "Masa kerja belum bisa dihitung." : "Masa kerja " + hasil.hari + " hari kalender"}</p>
    <p className="text-3xl font-bold tabular-nums">{hasil.persen === null ? "Persen belum bisa dihitung" : hasil.persen + "%"}</p>
    {jenis === "mendadak" && <div className="grid grid-cols-3 gap-1 text-center text-xs">
      {([[0,"Di bawah 7 hari"],[50,"7 hari – 1 bulan"],[75,"Lebih 1 bulan"]] as const).map(([persen,label]) =>
        <div key={persen} className={"rounded-md border p-2 " + (hasil.persen === persen ? "bg-warning text-warning-foreground" : "bg-card")}>
          {label}<strong className="block text-sm">{persen}%</strong>
        </div>)}
    </div>}
    <dl className="divide-y text-sm">
      {baris.map(([label, nilai]) => <div key={label} className="grid grid-cols-[auto_1fr] gap-3 py-1.5">
        <dt className="text-muted-foreground">{label}</dt><dd className="text-right font-medium">{nilai}</dd>
      </div>)}
    </dl>
  </>;
}

export function DetailKaryawan({ id, lokasi, owner, ubahAkses, kembali }: {
  id: string; lokasi: Outlet[]; owner: boolean; ubahAkses: boolean; kembali: () => void;
}) {
  const ambil = useCallback(() => hrd("hrd_detail_karyawan", { id }), [id]);
  const hasil = useMuatDaftar(ambil);
  const ambilOnboarding = useCallback(() => detailOnboarding(id), [id]);
  const onboarding = useMuatDaftar(ambilOnboarding);
  const data = hasil.data;
  useJejakDetail(data?.nama_lengkap, kembali);
  const [edit, setEdit] = useState<Isi>({});
  const batalUbah = useBatalUbah();
  const [dialog, setDialog] = useState<"cabut" | "resign" | "banding" | "aktifkan_kembali" | "peran">();
  const [resign, setResign] = useState<JenisResign>("baik-baik");
  const [tanggal, setTanggal] = useState("");
  const [alasan, setAlasan] = useState("");
  const [ktp, setKtp] = useState<string>();
  const [rahasia, setRahasia] = useState<Isi>();
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState("");
  const [galat, setGalat] = useState("");
  if (!data) return hasil.galat ? <GalatMuat galat="Detail karyawan belum bisa dimuat." coba={hasil.segarkan} /> :
    hasil.menyegarkan ? <GarisMemuat /> : <p>Karyawan tidak ditemukan.</p>;
  const k = data;
  const sudahResign = !!k.tanggal_keluar;
  const ubah = (kode: string, nilai: Isi[string]) => setEdit((v) => ({ ...v, [kode]: nilai }));
  const isian = { ...k, ...edit } as Isi;
  async function jalankan(aksi: "simpan" | "cabut" | "resign" | "kirim_ulang" | "rahasia" | "foto_ktp" | "aktifkan_kembali") {
    if (aksi === "resign" && !tanggal) { setGalat("Isi tanggal keluar."); return; }
    setGalat("");
    setPesan("");
    setSibuk(true);
    try {
      if (aksi === "simpan") {
        await hrd("hrd_ubah_karyawan", { id, ...edit });
        setEdit({});
      } else if (aksi === "rahasia") setRahasia(await hrd("hrd_buka_rahasia", { id }) ?? undefined);
      else if (aksi === "foto_ktp") setKtp(await hrd("hrd_buka_foto_ktp", { id }) ?? undefined);
      else await hrd("hrd_akses_karyawan", { id, aksi,
        ...(aksi === "resign" ? { tanggal_keluar: tanggal, jenis_resign: resign } : {}),
        ...(aksi === "aktifkan_kembali" ? { alasan } : {}) });
      setDialog(undefined);
      if (aksi !== "rahasia" && aksi !== "foto_ktp") setPesan(aksi === "kirim_ulang" ? "Undangan siap. Bagikan tautan Masuk kepada karyawan." :
        aksi === "cabut" ? "Akses sudah dicabut." : aksi === "resign" ? "Resign tersimpan." :
        aksi === "aktifkan_kembali" ? "Karyawan sudah diaktifkan kembali." : "Data karyawan tersimpan.");
      hasil.segarkan();
    } catch (e) { setGalat(e instanceof Error ? e.message : "Perubahan belum berhasil disimpan."); }
    finally { setSibuk(false); }
  }
  const langkah = onboarding.data && <LangkahOnboarding id={id} data={onboarding.data}
    nama={k.nama_lengkap} outlet={namaOutlet({ id: k.outlet_id, nama: k.outlet })}
    segarkan={() => { onboarding.segarkan(); hasil.segarkan(); }} />;
  return <section className="flex flex-1 flex-col gap-4">
    <header className="space-y-1">
      <Link href="/head-office/data-karyawan/" onClick={(e) => { e.preventDefault(); kembali(); }}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground"><ArrowLeft className="size-4" aria-hidden />Kembali ke Data Karyawan</Link>
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">{k.nama_lengkap}</h1>
        <Status nilai={statusKaryawan(k.tanggal_keluar)} />
        {k.tanggal_keluar && <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium">Resign · {formatTanggal(k.tanggal_keluar)}</span>}
      </div>
      <p className="text-base">{k.id} · {k.jabatan} · {namaOutlet({ id: k.outlet_id, nama: k.outlet })}</p>
    </header>
    {onboarding.data && onboarding.data.jumlah < 7 && langkah}
    {onboarding.galat && <GalatMuat galat={onboarding.galat} coba={onboarding.segarkan} />}
    {pesan && <PesanInduk>{pesan}</PesanInduk>}
    {galat && !dialog && <PesanInduk gagal>{galat}</PesanInduk>}
    {k.tanggal_keluar && <PesanInduk gagal>{statusKaryawan(k.tanggal_keluar) === "Nonaktif"
      ? "Karyawan sudah resign. Akses dicabut setelah tanggal keluar." : "Resign dijadwalkan. Akses dicabut setelah tanggal keluar."}</PesanInduk>}
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <Bagian judul="Data kerja">
        {ubahAkses ? <IsianBidang daftar={kerja} nilai={isian} ubah={ubah} outlet={lokasi} />
          : <Nilai daftar={kerja} data={{ ...k, outlet_id: namaOutlet({ id: k.outlet_id,nama:k.outlet }) }} />}
      </Bagian>
      <Bagian judul="Akun & akses">
        <div><Status nilai={k.akun} /></div>
        <Rincian daftar={ubahAkses ? [["Gmail", samarkanGmail(k.email)], ["Peran", namaPeran(k.peran)]]
          : [["Peran", namaPeran(k.peran)]]} />
        {ubahAkses && <>
          {owner && <TombolAksi aksi="ubah" disabled={sibuk || sudahResign || !k.peran} onClick={() => setDialog("peran")}>Ganti peran</TombolAksi>}
          {!owner && <p className="text-sm text-muted-foreground">Hanya Owner yang bisa mengganti peran. HRD hanya melihat.</p>}
          <div className="flex flex-wrap gap-2">
            <TombolAksi aksi="kirim" disabled={sibuk || sudahResign || !k.email || k.akun === "Aktif" || k.akun === "Nonaktif"}
              onClick={() => void jalankan("kirim_ulang")}>Kirim ulang</TombolAksi>
            <TombolAksi aksi="void" disabled={sibuk || sudahResign || k.akun === "Nonaktif"}
              onClick={() => { setGalat(""); setDialog("cabut"); }}>Cabut akses</TombolAksi>
          </div>
        </>}
      </Bagian>
      {ubahAkses && <>
        <Bagian judul="Data diri">
          <div className="[&>dl]:grid-cols-2"><Nilai daftar={dataDiri} data={{ ...k, ...k.rahasia, ...rahasia,
            tanggal_lahir: k.tanggal_lahir ? formatTanggal(String(k.tanggal_lahir)) : undefined }} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <FotoHrd label="Foto karyawan" jalur={k.foto} />
            <FotoHrd label="Foto KTP" jalur={ktp} sibuk={sibuk}
              buka={!ktp && !!k.rahasia?.ada_foto_ktp ? () => void jalankan("foto_ktp") : undefined} />
          </div>
        </Bagian>
        <Bagian judul="Rekening">
          <Rincian daftar={rekening.map((kolom) => [bidang[kolom], tampilkan({ ...k, ...k.rahasia, ...rahasia }[kolom])])} />
          <TombolAksi aksi="lihat" disabled={sibuk} onClick={() => rahasia ? setRahasia(undefined) : void jalankan("rahasia")}>
            {rahasia ? "Samarkan data rahasia" : "Buka data rahasia"}
          </TombolAksi>
          <p className="text-sm text-muted-foreground">Membuka NIK, No. HP, dan nomor rekening penuh tercatat di Riwayat.</p>
        </Bagian>
      </>}
    </div>
    <Bagian judul="Riwayat"><Riwayat riwayat={k.riwayat ?? []} /></Bagian>
    {onboarding.data?.jumlah === 7 && langkah}
    {ubahAkses && <>
      <BilahAksi ringkasan={<p className="text-sm text-muted-foreground">Perubahan tercatat di Riwayat</p>}
        sekunder={[
          { aksi: sudahResign ? "ubah" : "void", label: sudahResign ? "Aktifkan kembali" : "Resign / dikeluarkan",
            merusak: !sudahResign, disabled: sibuk,
            jalankan: () => { setGalat(""); setAlasan(""); setDialog(sudahResign ? "aktifkan_kembali" : "resign"); } },
          Object.keys(edit).length > 0 && { aksi: "batal", label: "Batal", disabled: sibuk,
            jalankan: () => batalUbah.batal(true, () => { setEdit({}); setGalat(""); }) },
        ]}
        utama={<TombolAksi aksi="simpan" utama disabled={sibuk || !Object.keys(edit).length} onClick={() => void jalankan("simpan")}>Simpan</TombolAksi>} />
    </>}
    {batalUbah.dialog}
    <DialogHapus open={dialog === "cabut"} nama="akses akun"
      deskripsi="Karyawan akan keluar dari SN System dan tidak dapat masuk lagi."
      sibuk={sibuk} tutup={() => { setDialog(undefined); setGalat(""); }}
      konfirmasi={() => jalankan("cabut")} labelAksi="Cabut akses">
      {galat && dialog === "cabut" && <PesanInduk gagal>{galat}</PesanInduk>}
    </DialogHapus>
    {dialog === "peran" && owner && k.peran && <KelolaAkun
      edit={{ aksi: "Ganti peran", id, peran: k.peran, alamat: k.email }} tutup={() => setDialog(undefined)}
      selesai={() => { setDialog(undefined); setPesan("Peran karyawan tersimpan."); hasil.segarkan(); }} />}
    <Dialog open={dialog === "resign" || dialog === "banding" || dialog === "aktifkan_kembali"}
      onOpenChange={(buka) => { if (!buka && !sibuk) { setDialog(undefined); setGalat(""); } }}>
      <DialogContent showCloseButton={false} className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
        <DialogTitle className="text-lg font-semibold">{dialog === "banding" ? "Bandingkan jenis resign"
          : dialog === "aktifkan_kembali" ? "Aktifkan kembali" : "Resign"}{dialog !== "banding" && " · " + k.nama_lengkap}</DialogTitle>
        {dialog === "banding" ? <>
          <DialogDescription className="sr-only">Ketentuan pembayaran setiap jenis resign.</DialogDescription>
          <BandingResign />
          <DialogFooter><Button onClick={() => setDialog("resign")}>Mengerti</Button></DialogFooter>
        </> : dialog === "aktifkan_kembali" ? <>
          <DialogDescription>Jenis dan tanggal keluar dikosongkan. Akses akun kembali dengan Gmail yang sama.</DialogDescription>
          <IsianHrd nama="Alasan aktifkan kembali" wajib anak={(id) => <Textarea id={id} value={alasan}
            onChange={(e) => setAlasan(e.target.value)} />} />
          {galat && <PesanInduk gagal>{galat}</PesanInduk>}
          <DialogFooter className="max-sm:grid max-sm:grid-cols-2">
            <Button variant="outline" disabled={sibuk} onClick={() => setDialog(undefined)}>Batal</Button>
            <Button disabled={sibuk || !alasan.trim()} onClick={() => void jalankan("aktifkan_kembali")}>Aktifkan kembali</Button>
          </DialogFooter>
        </> : <>
          <DialogDescription className="sr-only">Pilih jenis resign dan tanggal keluar.</DialogDescription>
          <GridIsian>
            <IsianHrd nama="Jenis" nilai={resign} ubah={(v) => setResign(v as JenisResign)} pilihan={[...jenisResign]} />
            <IsianHrd nama="Tanggal keluar" tipe="tanggal" nilai={tanggal} ubah={setTanggal} />
          </GridIsian>
          <Bagian judul="Pratinjau pembayaran">
            <RingkasResign jenis={resign} bergabung={k.tanggal_tercatat} keluar={tanggal} />
            <button type="button" className="w-fit text-sm text-primary underline" onClick={() => setDialog("banding")}>Bandingkan semua jenis</button>
          </Bagian>
          {galat && <PesanInduk gagal>{galat}</PesanInduk>}
          <DialogFooter className="max-sm:grid max-sm:grid-cols-2">
            <Button variant="outline" disabled={sibuk} onClick={() => { setDialog(undefined); setGalat(""); }}>Batal</Button>
            <Button variant="destructive" disabled={sibuk || !tanggal} onClick={() => void jalankan("resign")}>Simpan resign</Button>
          </DialogFooter>
        </>}
      </DialogContent>
    </Dialog>
  </section>;
}
