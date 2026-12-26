"use client";

import { Switch } from "@ssn/ui/components/switch";
import { useEffect, useId, useState, type FormEvent } from "react";
import { Send, Trash2, Upload } from "lucide-react";
import { db } from "@ssn/db";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import { Card } from "../../gaya/b/_ui/card";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { TabelCK, judulHalaman, formHalaman } from "../../central-kitchen/_bersama/tabel";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { TombolAksi, ikonAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { KembaliInduk } from "../../central-kitchen/_bersama/induk";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { RentangTanggal } from "../../central-kitchen/_bersama/rentang-tanggal";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { kartuIsian, latarIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { AksesKomunikasi, StatusKonfirmasi } from "../../_hrd/komunikasi-ui";
import { bacaSasaran, komunikasi, daftarBroadcast, jabatan, sasaranAwal, teksGalat, waktu, type Outlet, type Target } from "../../_hrd/komunikasi-data";
import { statusBroadcast } from "../../../../../packages/domain/src/hrd/komunikasi";

const labelSemuaCrew = "Semua Crew";
const labelSasaran = (x: Target) => x.target === "semua" ? labelSemuaCrew : x.sasaran.join(" · ");
const mimeLampiran = ["image/jpeg","image/png","image/webp","application/pdf"];
const bacaAwal = () => bacaSasaran(sasaranAwal());

const jenisPenerima = { semua: labelSemuaCrew, outlet: "Outlet", jabatan: "Jabatan" };

function PilihPenerima({ nilai, ubah, outlets, disabled }: {
  nilai: Target; ubah: (target: Target) => void; outlets: Outlet[]; disabled: boolean;
}) {
  return <fieldset className="grid gap-3" disabled={disabled}>
    <legend className="mb-2 text-sm font-semibold">Penerima</legend>
    <div className="grid grid-cols-3 gap-2">
      {(Object.keys(jenisPenerima) as Target["target"][]).map((target) =>
        <Button key={target} type="button" aria-pressed={nilai.target === target}
          variant={nilai.target === target ? "default" : "outline"}
          onClick={() => { if (nilai.target !== target) ubah({ target, sasaran: [] }); }}>{jenisPenerima[target]}</Button>)}
    </div>
    {nilai.target !== "semua" && <div className="flex flex-wrap gap-2">
      {(nilai.target === "outlet" ? outlets : jabatan.map((nama) => ({ id: nama, nama }))).map(({ id, nama }) => {
        const dipilih = nilai.sasaran.includes(id);
        return <Button key={id} type="button" size="sm" aria-pressed={dipilih} className="rounded-full"
          variant={dipilih ? "default" : "outline"} onClick={() => ubah({ ...nilai,
            sasaran: dipilih ? nilai.sasaran.filter((item) => item !== id) : [...nilai.sasaran, id] })}>
          {nilai.target === "outlet" ? id + " · " + nama : nama}
        </Button>;
      })}
    </div>}
  </fieldset>;
}

function BuatBroadcast({ tutup, selesai }: { tutup: () => void; selesai: () => void }) {
  const idJudul = useId(), idIsi = useId(), idBerkas = useId(), idBatas = useId();
  const [judul, aturJudul] = useState("");
  const [isi, aturIsi] = useState("");
  const [sasaran, aturSasaran] = useState(sasaranAwal);
  const [wajib, aturWajib] = useState(false);
  const [batas, aturBatas] = useState("");
  const [berkas, aturBerkas] = useState<File>();
  const [galat, aturGalat] = useState("");
  const [sibuk, aturSibuk] = useState(false);
  const [hasil, aturHasil] = useState<{ sasaran: Target; jumlah: number }>();
  const sumber = useMuatDaftar(bacaAwal);
  const outlets: Outlet[] = sumber.data?.outlet ?? [];
  useEffect(() => {
    if (sasaran.target === "semua" || sasaran.sasaran.length === 0) return;
    let aktif = true;
    void bacaSasaran(sasaran).then(({ jumlah }) => {
      if (aktif) aturHasil({ sasaran, jumlah });
    }, () => {
      if (aktif) aturHasil({ sasaran, jumlah: 0 });
    });
    return () => { aktif = false; };
  }, [sasaran]);
  const jumlah = sasaran.target === "semua" ? sumber.data?.jumlah : hasil?.sasaran === sasaran ? hasil.jumlah : undefined;

  async function kirim(e: FormEvent) {
    e.preventDefault();
    if (sibuk) return;
    aturGalat("");
    aturSibuk(true);
    try {
      let lampiran: string | undefined;
      if (berkas) {
        if (!mimeLampiran.includes(berkas.type) || berkas.size > 8388608) throw new Error("Pilih foto atau PDF sampai 8 MB.");
        const { data } = await db().auth.getUser();
        if (!data.user) throw new Error("Masuk kembali sebelum mengunggah.");
        lampiran = data.user.id + "/" + crypto.randomUUID();
        const unggah = await db().storage.from("hrd-broadcast").upload(lampiran, berkas);
        if (unggah.error) throw new Error("Lampiran belum bisa diunggah.");
      }
      await komunikasi("hrd_kirim_broadcast", { judul, isi, ...sasaran, wajib, batas: wajib ? batas : null,
        lampiran, lampiran_nama: berkas?.name });
      selesai();
    } catch (e) {
      aturGalat(teksGalat(e));
    } finally {
      aturSibuk(false);
    }
  }

  return <form className={formHalaman} onSubmit={(e) => void kirim(e)}>
    <header className="grid gap-2">
      <KembaliInduk judul="Broadcast" href="/head-office/broadcast/" kembali={tutup} />
      <h1 className={judulHalaman}>Buat broadcast</h1>
    </header>
    {galat && <p role="alert" className="rounded-lg border bg-warning p-3 text-warning-foreground">{galat}</p>}
    {sumber.galat && <GalatMuat galat={sumber.galat} coba={sumber.muat} ulangGalatBiasa />}
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <Card className={kartuIsian}>
        <Field><FieldLabel htmlFor={idJudul}>Judul</FieldLabel>
          <Input id={idJudul} required maxLength={160} className={latarIsian} value={judul} onChange={(e) => aturJudul(e.target.value)} /></Field>
        <Field><FieldLabel htmlFor={idIsi}>Isi</FieldLabel>
          <Textarea id={idIsi} required maxLength={30000} rows={8} className={latarIsian} value={isi} placeholder="Contoh: Pengumuman perubahan jadwal kerja…" onChange={(e) => aturIsi(e.target.value)} /></Field>
        <Field><FieldLabel htmlFor={idBerkas}>Lampiran (foto atau PDF, opsional)</FieldLabel>
          <input id={idBerkas} hidden type="file" accept={mimeLampiran.join(",")} onChange={(e) => { aturBerkas(e.target.files?.[0]); e.currentTarget.value = ""; }} />
          <div className="flex min-w-0 items-center gap-2">
            <Button type="button" variant="outline" onClick={() => document.getElementById(idBerkas)?.click()}><Upload aria-hidden className="size-3.5" />Pilih berkas</Button>
            <span aria-live="polite" className="min-w-0 truncate text-sm text-muted-foreground">{berkas?.name ?? "Belum ada berkas"}</span>
            {berkas && <Button type="button" variant="ghost" size="icon" disabled={sibuk} aria-label="Hapus berkas" onClick={() => aturBerkas(undefined)}><Trash2 aria-hidden /></Button>}
          </div>
        </Field>
      </Card>
      <div className="grid gap-4">
        <Card className={kartuIsian}>
          <PilihPenerima nilai={sasaran} ubah={aturSasaran} outlets={outlets} disabled={sibuk} />
          <p className="text-sm text-muted-foreground">{jumlah ?? "—"} karyawan aktif</p>
        </Card>
        <Card className={kartuIsian}>
          <h2 className="font-semibold">Pengaturan</h2>
          <label className="flex items-center gap-2"><Switch checked={wajib} onCheckedChange={aturWajib} />Wajib konfirmasi baca</label>
          {wajib && <Field><FieldLabel htmlFor={idBatas}>Batas konfirmasi</FieldLabel>
            <PilihTanggal id={idBatas} nilai={batas} ubah={aturBatas} /></Field>}
        </Card>
      </div>
    </div>
    <BilahAksi ringkasan={<p>Dikirim ke <b>{jumlah ?? "—"} orang</b></p>}
      sekunder={[{ aksi: "batal", label: "Batal", disabled: sibuk, jalankan: tutup }]}
      utama={<Button type="submit" disabled={sibuk || !jumlah || (wajib && !batas)}><Send aria-hidden />Kirim</Button>} />
  </form>;
}

function Daftar() {
  const data = useMuatDaftar(daftarBroadcast);
  const [buat, aturBuat] = useState(false), [page, setPage] = useState(1);
  const [cari, aturCari] = useState(""), [penerima, aturPenerima] = useState<string[]>([]);
  const [status, aturStatus] = useState<string[]>([]);
  const [periode, aturPeriode] = useState<[string,string]>(["",""]);
  const [pesan, aturPesan] = useState(""), [galat, aturGalat] = useState(""), [ingat, aturIngat] = useState<string>();
  if (buat) return <BuatBroadcast tutup={() => aturBuat(false)} selesai={() => {
    aturBuat(false); aturPesan("Broadcast terkirim."); data.segarkan();
  }} />;

  const semua = data.data ?? [];
  const tombolBuat = <TombolAksi aksi="tambah" utama onClick={() => { aturPesan(""); aturBuat(true); }}>Buat broadcast</TombolAksi>;
  const nilaiStatus = semua.map((r) => statusBroadcast(r.wajib,r.konfirmasi,r.total));
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <h1 className={judulHalaman}>Broadcast</h1>
      {tombolBuat}
    </header>
    {pesan && <p role="status" className="rounded-lg border bg-success p-3 text-success-foreground">{pesan}</p>}
    {galat && <p role="alert" className="rounded-lg border bg-warning p-3 text-warning-foreground">{galat}</p>}
    <TabelCK judul="Broadcast" page={page} setPage={setPage} aksi kolom={["Judul", "Penerima", "Dikirim", "Konfirmasi", "Status"]}
      kosong={{ judul: "Belum ada broadcast", catatan: "Buat broadcast pertama untuk tim.", aksi: tombolBuat,
        reset: !!(cari.trim() || penerima.length || status.length || periode[0] || periode[1]) && (() => {
          aturCari(""); aturPenerima([]); aturStatus([]); aturPeriode(["", ""]); setPage(1);
        }) }}
      kolomAngka={["Konfirmasi"]} memuat={!data.data && data.menyegarkan} menyegarkan={!!data.data && data.menyegarkan}
      pesan={data.galat && <GalatMuat galat={data.galat} coba={data.muat} />}
      cari={<Input type="search" aria-label="Cari judul" placeholder="Cari judul…" value={cari} onChange={(e) => { aturCari(e.target.value); setPage(1); }} />}
      toolbar={<>
        <ProductFilter label="Penerima" values={[...new Set(semua.map(labelSasaran))]} selected={penerima}
          onChange={(v) => { aturPenerima(v); setPage(1); }} />
        <ProductFilter label="Status" values={["Terkirim","Belum konfirmasi","Sudah konfirmasi"]} selected={status} statusBaris={nilaiStatus}
          onChange={(v) => { aturStatus(v); setPage(1); }} />
        <RentangTanggal nilai={periode} ubah={(mulai, sampai) => { aturPeriode([mulai,sampai]); setPage(1); }} />
      </>}
      rows={semua.flatMap((r,i) => {
        const nilai = nilaiStatus[i];
        const tgl = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date(r.dikirim));
        if (!r.judul.toLowerCase().includes(cari.trim().toLowerCase()) ||
          (status.length > 0 && !status.includes(nilai)) || (penerima.length > 0 && !penerima.includes(labelSasaran(r))) ||
          (periode[0] && tgl < periode[0]) || (periode[1] && tgl > periode[1])) return [];
        return [{ id: r.id, sel: [
          <TeksSel key="judul" bukaSaatDiketuk className="font-medium max-sm:max-w-20">{r.judul}</TeksSel>,
          <TeksSel key="penerima" bukaSaatDiketuk>{labelSasaran(r) + " · " + r.total}</TeksSel>, waktu(r.dikirim),
          r.wajib ? r.konfirmasi + "/" + r.total : "—", <StatusKonfirmasi key="status" nilai={nilai} />], aksi: nilai === "Belum konfirmasi" && (
          <AksiBaris nama={r.judul} jumlahMaks={1} disabled={!!ingat} tindakan={[{
            nama: "Ingatkan", ikon: ikonAksi.kirim, jalankan: async () => {
              aturGalat(""); aturPesan(""); aturIngat(r.id);
              try {
                const n = await komunikasi<number>("hrd_pengingat_broadcast", { id: r.id });
                aturPesan("Pengingat terkirim untuk " + n + " penerima.");
                data.segarkan();
              } catch (e) { aturGalat(teksGalat(e)); }
              finally { aturIngat(undefined); }
            },
          }]} />
        ) }];
      })} />
  </section>;
}

export default function Broadcast() {
  return <AksesKomunikasi peran={["owner","manager","hrd"]}><Daftar /></AksesKomunikasi>;
}
