"use client";

import { formatNamaOrang } from "@ssn/domain";
import { Upload, XIcon } from "lucide-react";
import { PilihJam } from "../../central-kitchen/_bersama/pilih-jam";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, type MutableRefObject } from "react";
import { Button } from "@ssn/ui/components/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, kelasTutupDialog,
} from "@ssn/ui/components/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@ssn/ui/components/alert-dialog";
import { Card } from "../../gaya/b/_ui/card";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import { Isian, KembaliInduk, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { formHalaman, judulHalaman } from "../../central-kitchen/_bersama/kelas-tabel";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { cn } from "@ssn/ui/utils";
import { AksesKaryawanCrew } from "../akses-karyawan";
import { aturanIzin, jamMasukSebagianSah, opsiBandingHari, tanggalPengajuan, type RincianBanding } from "../../../../../packages/domain/src/hrd/pengajuan";
import { konteksKompensasi, konteksPengajuan, daftarSaya, opsiKaryawan, rpcPengajuan, unggahBukti, type JenisPengajuan, type Konteks, type KonteksKompensasi } from "./data";

const jenisIzin = [
  { value: "tidak_masuk", label: "Tidak masuk", info: "Sakit atau izin pribadi" },
  { value: "masuk_sebagian", label: "Masuk sebagian", info: "Datang telat atau pulang awal terencana" },
  { value: "lembur", label: "Lembur", info: "Di luar jam shift" },
];
const jenisBanding = [
  { value: "lupa_absen", label: "Tidak absen / lupa absen", info: "Jam masuk atau pulang kosong" },
  { value: "telat", label: "Telat", info: "Ada alasan sah" },
  { value: "penolakan_absen", label: "Penolakan absensi", info: "Foto atau absensi ditolak HRD" },
] as const;
const judul = { izin: "Perizinan baru", banding: "Banding absensi", kompensasi: "Kompensasi" };
const kirim = { izin: "Kirim pengajuan", banding: "Kirim banding", kompensasi: "Kirim kompensasi" };
const pilihanJam = [{ value: "masuk", label: "Jam masuk" },{ value: "pulang", label: "Jam pulang" },{ value: "keduanya", label: "Keduanya" }];

const hariBandingWIB = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Jakarta" });
export type RujukanBanding = { tanggal: string; rincian?: RincianBanding };

function adaPopupAnakTerbuka(target?: EventTarget | null) {
  if (target instanceof Element && target.closest('[data-slot="popover-content"], [data-slot="select-content"], [data-slot="alert-dialog-content"][data-state="open"]')) {
    return true;
  }
  const kontenAnak = target instanceof Element ? target.closest('[data-slot="dialog-content"]') : null;
  if (kontenAnak && !kontenAnak.hasAttribute("data-popup-pengajuan")) return true;
  if (document.querySelector('[data-slot="popover-content"][data-open], [data-slot="select-content"][data-open], [data-slot="alert-dialog-content"][data-state="open"]')) {
    return true;
  }
  return document.querySelectorAll('[data-slot="dialog-content"]').length > 1;
}

function Form({
  jenis, data, rujukan, mode = "halaman", kotorRef, sibukRef, onSibukChange, onTutup, onTerkirim,
}: {
  jenis: JenisPengajuan;
  data: KonteksKompensasi & Partial<Konteks>;
  rujukan?: RujukanBanding;
  mode?: "halaman" | "popup";
  kotorRef?: MutableRefObject<boolean>;
  sibukRef?: MutableRefObject<boolean>;
  onSibukChange?: (sibuk: boolean) => void;
  onTutup?: () => void;
  onTerkirim?: (nomor: string) => void;
}) {
  const router = useRouter();
  const formId = useId();
  const awalRincian = jenis === "izin" ? "tidak_masuk" : "lupa_absen";
  const awalTanggal = rujukan?.tanggal ?? data.hari_ini;
  const [rincian, setRincian] = useState(awalRincian);
  const [sebab, setSebab] = useState<"sakit" | "pribadi">("sakit");
  const [tanggal, setTanggal] = useState(awalTanggal);
  const [sampai, setSampai] = useState("");
  const [masuk, setMasuk] = useState("");
  const [pulang, setPulang] = useState("");
  const [pilihanBanding, setPilihanBanding] = useState<RincianBanding>();
  const [absen, setAbsen] = useState("");
  const [alasan, setAlasan] = useState("");
  const [foto, setFoto] = useState<File[]>([]);
  const inputFoto = useRef<HTMLInputElement>(null);
  const tombolFoto = useRef<HTMLButtonElement>(null);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const izin = jenis === "izin";
  const banding = jenis === "banding";
  const tidakMasuk = izin && rincian === "tidak_masuk";
  const popup = mode === "popup";
  const kotor = rincian !== awalRincian
    || sebab !== "sakit"
    || tanggal !== awalTanggal
    || sampai !== ""
    || masuk !== ""
    || pulang !== ""
    || pilihanBanding !== undefined
    || absen !== ""
    || alasan.length > 0
    || foto.length > 0;

  useEffect(() => {
    if (kotorRef) kotorRef.current = kotor;
  }, [kotor, kotorRef]);
  useEffect(() => {
    if (sibukRef) sibukRef.current = sibuk;
    onSibukChange?.(sibuk);
    return () => {
      if (sibukRef) sibukRef.current = false;
      onSibukChange?.(false);
    };
  }, [sibuk, sibukRef, onSibukChange]);

  const tanggalTerpilih = tanggalPengajuan(tanggal, tidakMasuk ? sampai || tanggal : tanggal);
  const bulan = tanggal.slice(0, 7);
  const sisa = Math.max(0, (data.kuota_sakit ?? 0) - (data.sakit?.[bulan] ?? 0));
  const ambilBanding = useCallback(() => banding && /^\d{4}-\d{2}-\d{2}$/.test(tanggal)
    ? rpcPengajuan<Konteks>("hrd_m2_konteks", { tanggal_banding: tanggal })
    : Promise.resolve(undefined), [banding, tanggal]);
  const hasilBanding = useMuatDaftar(ambilBanding);
  const hariBanding = hasilBanding.data?.banding;
  const opsiBanding = hariBanding && hasilBanding.data ? opsiBandingHari(hariBanding, hasilBanding.data.hari_ini) : [];
  const pilihan = rujukan?.rincian ?? pilihanBanding;
  const rincianBanding = pilihan && opsiBanding.includes(pilihan) ? pilihan : opsiBanding[0];
  const batasBanding = hariBanding ? hariBandingWIB.format(new Date(hariBanding.batas_banding)) + " WIB" : "";
  const fase = hariBanding?.fase_banding;
  const galatBanding = hasilBanding.galat ?? (fase === "lewat" ? "Batas banding sudah lewat (" + batasBanding + ")."
    : fase === "periode_tutup" ? "Periode gaji sudah ditutup."
      : fase === "tidak_tersedia" ? "Tanggal Banding belum tersedia."
        : hariBanding && !rincianBanding ? "Tidak ada catatan yang bisa dibanding pada tanggal ini." : "");
  const bisaKirimBanding = !!rincianBanding && (fase === "normal" || fase === "tf2");
  const alamatKembali = rujukan ? "/outlet/riwayat-absen/?bulan=" + rujukan.tanggal.slice(0, 7) : daftarSaya;
  const kembali = () => popup ? onTutup?.() : router.push(alamatKembali);
  const ringkasan = izin ? "Setelah dikirim · Menunggu HRD" : fase === "tf2" ? "Koreksi masuk TF 2 jika disetujui" : batasBanding ? "Batas · " + batasBanding : undefined;
  async function simpan() {
    setGalat("");
    if (banding && !bisaKirimBanding) return;
    if (!alasan.trim()) { setGalat("Isi alasan pengajuan."); return; }
    if (!tanggalTerpilih.length) { setGalat("Periksa rentang tanggal."); return; }
    if (tidakMasuk && data.kuota_sakit !== undefined && data.batas_sesudah !== undefined && data.batas_mendadak !== undefined) {
      const hitungan = { ...data.sakit };
      for (const hari of tanggalTerpilih) {
        const bulanHari = hari.slice(0, 7);
        const hasil = aturanIzin({ tanggal: hari, hariIni: data.hari_ini, sebab, adaBukti: foto.length > 0,
          sakitSebelumnya: hitungan[bulanHari] ?? 0, kuota: data.kuota_sakit, batasSesudah: data.batas_sesudah, batasMendadak: data.batas_mendadak });
        if (hasil.galat) { setGalat(hasil.galat); return; }
        hitungan[bulanHari] = (hitungan[bulanHari] ?? 0) + 1;
      }
    }
    if (izin && rincian === "masuk_sebagian" && !jamMasukSebagianSah(masuk,pulang)) {
      setGalat("Jam pulang harus setelah jam masuk."); return;
    }
    if (jenis === "kompensasi" && (!absen || tanggal > data.hari_ini)) {
      setGalat(!absen ? "Pilih karyawan yang tidak masuk." : "Tanggal kompensasi tidak boleh di masa depan."); return;
    }
    setSibuk(true);
    try {
      const bukti = [];
      for (const file of foto) bukti.push(await unggahBukti(file,"ajuan"));
      const hasil = await rpcPengajuan<{ nomor: string }[]>("hrd_m2_ajukan", {
        jenis, rincian: banding ? rincianBanding : rincian, tanggal, alasan, bukti, ...(tidakMasuk && { sampai: sampai || tanggal }),
        ...(tidakMasuk && { sebab }), ...(izin && rincian === "masuk_sebagian" && { masuk,pulang }),
        ...(banding && { subjek_id: data.id, absen_kosong: hariBanding?.bagian_kosong ?? null }), ...(jenis === "kompensasi" && { absen }),
      });
      const nomor = hasil.map((a) => a.nomor).join(", ");
      if (popup) onTerkirim?.(nomor);
      else router.push(alamatKembali + (rujukan ? "&" : "?") + "terkirim=" + encodeURIComponent(nomor));
    } catch (e) { setGalat(e instanceof Error ? e.message : "Pengajuan belum terkirim."); }
    finally { setSibuk(false); }
  }

  const isianTanggal = <Isian label="Tanggal"><PilihTanggal nilai={tanggal}
    maks={jenis === "kompensasi" ? data.hari_ini : undefined} disabled={!!rujukan} ubah={(nilai) => {
      setTanggal(nilai);
      if (banding) { setPilihanBanding(undefined); setGalat(""); }
    }} /></Isian>;

  const isiKolom = <fieldset disabled={sibuk} className="grid min-w-0 gap-4">
    {(izin || (banding && opsiBanding.length > 0)) && <fieldset>
      <legend className="mb-2 text-sm font-medium">Jenis</legend>
      {rujukan && <p className="mb-2 text-xs text-muted-foreground">Terkunci</p>}
      <ToggleGroup type="single" bentuk="kartu" role="radiogroup" aria-label="Jenis" value={banding ? rincianBanding : rincian} disabled={!!rujukan}
        onValueChange={(v) => {
          if (v && izin) setRincian(v);
          if (v && banding) setPilihanBanding(v as RincianBanding);
        }}>
        {(izin ? jenisIzin : jenisBanding.filter((j) => opsiBanding.includes(j.value))).map((item) => <ToggleGroupItem key={item.value} value={item.value}>
          <strong>{item.label}</strong><span data-keterangan-pilihan className="text-xs text-muted-foreground">{item.info}</span>
        </ToggleGroupItem>)}
      </ToggleGroup>
    </fieldset>}
    {tidakMasuk && <fieldset>
      <legend className="mb-2 text-sm font-medium">Alasan</legend>
      <ToggleGroup type="single" role="radiogroup" aria-label="Alasan" variant="outline" value={sebab}
        onValueChange={(v) => { if (v === "sakit" || v === "pribadi") setSebab(v); }}>
        <ToggleGroupItem value="sakit" tanpaCentang={popup}>Sakit</ToggleGroupItem>
        <ToggleGroupItem value="pribadi" tanpaCentang={popup}>Izin pribadi</ToggleGroupItem>
      </ToggleGroup>
      {sebab === "pribadi" && <p className="mt-2 text-sm text-muted-foreground">Keadaan darurat masuk Izin pribadi. HRD memutuskan hasilnya.</p>}
    </fieldset>}
    {rujukan && <p className="text-sm">Pengaju · {formatNamaOrang(data.nama)}</p>}
    {tidakMasuk ? <div className="grid grid-cols-2 gap-3">
      {isianTanggal}
      <Isian label="Sampai"><PilihTanggal nilai={sampai || tanggal} ubah={setSampai} /></Isian>
    </div> : isianTanggal}
    {izin && rincian === "masuk_sebagian" && <div className="grid grid-cols-2 gap-3">
      <Isian label="Jam masuk"><PilihJam value={masuk} ubah={setMasuk} /></Isian>
      <Isian label="Jam pulang"><PilihJam value={pulang} ubah={setPulang} /></Isian>
    </div>}
    {banding && rincianBanding === "lupa_absen" && <p className="text-sm">
      Yang kosong · {pilihanJam.find((j) => j.value === hariBanding?.bagian_kosong)?.label}
    </p>}
    {jenis === "kompensasi" && <>
      <Isian label="Yang tidak masuk"><Pilihan cari label="Yang tidak masuk" value={absen} ubah={setAbsen}
        opsi={opsiKaryawan(data.rekan)} placeholder="Pilih karyawan" /></Isian>
      <p className="text-sm">Penerima · {formatNamaOrang(data.nama)}</p>
    </>}
    <Isian label={izin ? "Keterangan" : "Alasan"}><Textarea className="bg-background" value={alasan} maxLength={izin ? 480 : 500}
      placeholder={izin ? "Contoh: Sakit dan perlu istirahat di rumah…" : "Contoh: Jelaskan alasan pengajuan…"}
      onChange={(e) => setAlasan(e.target.value)} /></Isian>
    {jenis !== "kompensasi" && <div role="group" aria-labelledby={formId + "-foto"} className="grid min-w-0 gap-2">
      <span id={formId + "-foto"} className="text-sm font-medium">Bukti foto</span>
      <div className="flex min-w-0 flex-wrap items-center gap-2 rounded-lg border bg-background px-2.5 py-1.5">
        <input ref={inputFoto} hidden type="file" aria-label="Bukti foto" accept="image/jpeg,image/png,image/webp" multiple
          onChange={(e) => {
            const berkas = Array.from(e.target.files ?? []);
            e.target.value = "";
            if (berkas.length > 3) {
              setFoto([]); setGalat("Unggah paling banyak 3 foto."); return;
            }
            setGalat(""); setFoto(berkas);
          }} />
        <Button ref={tombolFoto} type="button" variant="outline" className="rupa-isian"
          onClick={() => inputFoto.current?.click()}><Upload aria-hidden className="size-3.5" />Pilih foto</Button>
        <span role="status" className="text-[13px] text-muted-foreground">
          {foto.length ? foto.length + "/3 foto dipilih" : "Belum ada foto dipilih"}
        </span>
      </div>
      {foto.length > 0 && <ul className="flex min-w-0 flex-wrap gap-2">
        {foto.map((berkas, i) => <li key={berkas.name + "-" + i}
          className="flex min-w-0 max-w-full items-center gap-1 rounded-lg border bg-background ps-2 text-sm">
          <span className="min-w-0 truncate" title={berkas.name}>{berkas.name}</span>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={"Hapus " + berkas.name}
            onClick={() => { setFoto(foto.filter((_, indeks) => indeks !== i)); setGalat(""); tombolFoto.current?.focus(); }}>
            <XIcon aria-hidden />
          </Button>
        </li>)}
      </ul>}
    </div>}
    {(galat || (banding && galatBanding)) && <PesanInduk gagal>{galat || galatBanding}</PesanInduk>}
  </fieldset>;

  const kartuAturan = izin && <Card aria-label="Aturan dan alur"
    className={popup ? "gap-3 rounded-[10px] border bg-sidebar p-3.5 text-[13px] ring-0 md:mt-7" : kartuIsian + " xl:mt-[52px]"}>
    {tidakMasuk && <div className="grid gap-1.5 border-b pb-3 text-muted-foreground">
      <h2 className="text-[13.5px] font-bold text-foreground">{sebab === "sakit" ? "Aturan sakit" : "Aturan izin pribadi"}</h2>
      <p>Batas kirim <strong className="text-foreground">H+{data.batas_sesudah}</strong></p>
      {sebab === "sakit" ? <><p>Kuota tanpa bukti <strong className="text-foreground">{data.kuota_sakit} hari/bulan</strong> · sisa <strong className="text-foreground">{sisa}</strong></p>
        <p>Setelah kuota habis, unggah nota obat atau surat dokter.</p></> :
        <p>Pengajuan kurang dari <strong className="text-foreground">H-{data.batas_mendadak}</strong> ditandai Mendadak.</p>}
    </div>}
    <div className="grid gap-1.5">
      <h2 className="text-[13.5px] font-bold">Alur</h2>
      <ol className="grid list-decimal gap-1.5 pl-[18px]"><li>Kamu kirim</li><li>HRD memeriksa</li><li>Hasilnya tampil di Pengajuan saya</li></ol>
    </div>
  </Card>;

  if (popup) {
    return <>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">
        <form id={formId} noValidate onSubmit={(e) => { e.preventDefault(); if (!sibuk) void simpan(); }}>
          <div className={cn("grid items-start gap-4", izin && "md:grid-cols-[minmax(0,1fr)_15.5rem]")}>
            {isiKolom}
            {kartuAturan}
          </div>
        </form>
      </div>
      <DialogFooter data-bilah-aksi className="flex shrink-0 flex-col gap-2 border-t bg-card px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-between sm:px-5">
        {ringkasan && <span className="text-center text-xs text-muted-foreground sm:text-left sm:text-[12.5px]">{ringkasan}</span>}
        <div className={cn("grid grid-cols-[1fr_1.35fr] gap-2 sm:flex", jenis === "kompensasi" ? "sm:w-full sm:justify-between" : "sm:ml-auto")}>
          <TombolAksi type="button" aksi="batal" tanpaIkon className="rounded-lg px-[13px] text-[13.5px]" disabled={sibuk} onClick={kembali}>Batal</TombolAksi>
          <TombolAksi aksi="kirim" className="rounded-lg px-[13px] text-[13.5px]" type="submit" form={formId} utama disabled={sibuk || (banding && !bisaKirimBanding)}>{kirim[jenis]}</TombolAksi>
        </div>
      </DialogFooter>
    </>;
  }

  return <form className={formHalaman} onSubmit={(e) => { e.preventDefault(); if (!sibuk) void simpan(); }}>
    <header className="space-y-1">
      <KembaliInduk judul={rujukan ? "Riwayat absen" : "Pengajuan saya"} href={alamatKembali} kembali={kembali} />
      <h1 className={judulHalaman}>{judul[jenis]}</h1>
    </header>
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_18.75rem]">
      <Card className={kartuIsian}>{isiKolom}</Card>
      {kartuAturan}
    </div>
    <BilahAksi ringkasan={ringkasan}
      classNameAksi={jenis === "kompensasi" ? "md:col-span-full md:justify-between" : undefined}
      sekunder={[{ aksi:"batal",label:"Batal",jalankan:kembali,disabled:sibuk }]}
      utama={<TombolAksi aksi="kirim" type="submit" utama disabled={sibuk || (banding && !bisaKirimBanding)}>{kirim[jenis]}</TombolAksi>} />
  </form>;
}

function IsiPopup({
  jenis, rujukan, kotorRef, sibukRef, onSibukChange, onTutup, onTerkirim,
}: {
  jenis: JenisPengajuan;
  rujukan?: RujukanBanding;
  kotorRef: MutableRefObject<boolean>;
  sibukRef: MutableRefObject<boolean>;
  onSibukChange: (sibuk: boolean) => void;
  onTutup: () => void;
  onTerkirim: (nomor: string) => void;
}) {
  const ambil = useCallback(() => jenis === "kompensasi" ? konteksKompensasi() : konteksPengajuan(), [jenis]);
  const konteks = useMuatDaftar<KonteksKompensasi & Partial<Konteks>>(ambil);
  if (konteks.galat) {
    return <div className="min-h-0 overflow-y-auto px-4 py-4 sm:px-5"><GalatMuat galat={konteks.galat} coba={konteks.muat} /></div>;
  }
  if (!konteks.data) {
    return <div className="min-h-0 overflow-y-auto px-4 py-4 sm:px-5"><GarisMemuat /></div>;
  }
  return <Form jenis={jenis} data={konteks.data} rujukan={rujukan} mode="popup"
    kotorRef={kotorRef} sibukRef={sibukRef} onSibukChange={onSibukChange} onTutup={onTutup} onTerkirim={onTerkirim} />;
}

export function PopupPengajuan({
  jenis, rujukan, buka, pemicu, tutup, terkirim,
}: {
  jenis: JenisPengajuan;
  rujukan?: RujukanBanding;
  buka: boolean;
  pemicu?: HTMLElement | null;
  tutup: () => void;
  terkirim: (nomor: string) => void;
}) {
  const [konfirmasiBuang, setKonfirmasiBuang] = useState(false);
  const [sedangKirim, setSedangKirim] = useState(false);
  const kotorRef = useRef(false);
  const sibukRef = useRef(false);

  const aturSibuk = useCallback((aktif: boolean) => {
    sibukRef.current = aktif;
    setSedangKirim(aktif);
  }, []);

  useEffect(() => {
    if (buka) sibukRef.current = false;
  }, [buka]);

  function tutupPaksa() {
    kotorRef.current = false;
    aturSibuk(false);
    setKonfirmasiBuang(false);
    tutup();
  }

  function mintaTutup() {
    if (sibukRef.current) return;
    if (kotorRef.current) {
      setKonfirmasiBuang(true);
      return;
    }
    tutupPaksa();
  }

  return <>
    <Dialog open={buka} onOpenChange={(aktif) => { if (!aktif) mintaTutup(); }}>
      <DialogContent
        data-popup-pengajuan=""
        showCloseButton={false}
        className={cn(
          "flex flex-col gap-0 overflow-hidden bg-card p-0 transition-none",
          "max-sm:top-auto max-sm:right-0 max-sm:bottom-0 max-sm:left-0 max-sm:h-[calc(100dvh-1.125rem)] max-sm:max-h-[calc(100dvh-1.125rem)] max-sm:w-full max-sm:max-w-full max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-t-[18px] max-sm:rounded-b-none",
          "sm:top-1/2 sm:left-1/2 sm:h-auto sm:max-h-[calc(100%-2.25rem)] sm:w-[calc(100%-2rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[14px]",
          jenis === "izin" ? "sm:max-w-[840px]" : "sm:max-w-[560px]",
        )}
        onOpenAutoFocus={(event) => {
          if (!(event.currentTarget instanceof HTMLElement)) return;
          const fokus = event.currentTarget.querySelector<HTMLElement>(rujukan ? "textarea" : "[data-tutup-popup]");
          if (!fokus) return;
          event.preventDefault();
          if (!rujukan) fokus.setAttribute("data-fokus-awal", "");
          fokus.focus();
        }}
        onKeyDownCapture={(event) => {
          if (event.key === "Tab") event.currentTarget.querySelector("[data-fokus-awal]")?.removeAttribute("data-fokus-awal");
        }}
        onCloseAutoFocus={pemicu ? (event) => {
          if (pemicu.isConnected && pemicu !== document.body) {
            event.preventDefault();
            pemicu.focus();
          }
        } : undefined}
        onEscapeKeyDown={(event) => {
          if (sibukRef.current || konfirmasiBuang || adaPopupAnakTerbuka(event.target)) event.preventDefault();
        }}
        onPointerDownOutside={(event) => {
          if (sibukRef.current || konfirmasiBuang || adaPopupAnakTerbuka(event.target)) event.preventDefault();
        }}
        onFocusOutside={(event) => {
          if (konfirmasiBuang || adaPopupAnakTerbuka(event.target)) event.preventDefault();
        }}
      >
        <div className="shrink-0 border-b py-3 pr-12 pl-4 sm:py-4 sm:pl-5">
          <div aria-hidden="true" className="mx-auto mb-2 h-1 w-10 rounded-full bg-border sm:hidden" />
          <DialogHeader className="text-left">
            <DialogTitle className="text-[17px] leading-tight font-bold">{judul[jenis]}</DialogTitle>
            <DialogDescription className="sr-only">Formulir {judul[jenis]}</DialogDescription>
          </DialogHeader>
        </div>
        <button type="button" data-tutup-popup data-fokus-awal="" aria-label="Tutup" disabled={sedangKirim} onClick={mintaTutup}
          className={cn(kelasTutupDialog, "data-[fokus-awal]:focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50")}>
          <XIcon aria-hidden className="size-4" />
        </button>
        {buka && <IsiPopup jenis={jenis} rujukan={rujukan} kotorRef={kotorRef} sibukRef={sibukRef}
          onSibukChange={aturSibuk}
          onTutup={mintaTutup} onTerkirim={(nomor) => {
            kotorRef.current = false;
            aturSibuk(false);
            setKonfirmasiBuang(false);
            terkirim(nomor);
          }} />}
      </DialogContent>
    </Dialog>
    <AlertDialog open={konfirmasiBuang} onOpenChange={(aktif) => { if (!aktif) setKonfirmasiBuang(false); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Buang isian?</AlertDialogTitle>
          <AlertDialogDescription>Isian yang belum dikirim akan hilang.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Lanjut mengisi</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={tutupPaksa}>Buang</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>;
}

function MuatForm({ jenis, rujukan }: { jenis: JenisPengajuan; rujukan?: RujukanBanding }) {
  const konteks = useMuatDaftar<KonteksKompensasi & Partial<Konteks>>(jenis === "kompensasi" ? konteksKompensasi : konteksPengajuan);
  if (konteks.galat) return <GalatMuat galat={konteks.galat} coba={konteks.muat} />;
  if (!konteks.data) return <GarisMemuat />;
  return <Form key={rujukan?.tanggal} jenis={jenis} data={konteks.data} rujukan={rujukan} />;
}
export function FormPengajuanM2({ jenis, rujukan }: { jenis: JenisPengajuan; rujukan?: RujukanBanding }) {
  return <AksesKaryawanCrew judul={judul[jenis]} kompensasi={jenis === "kompensasi"}><MuatForm jenis={jenis} rujukan={rujukan} /></AksesKaryawanCrew>;
}
