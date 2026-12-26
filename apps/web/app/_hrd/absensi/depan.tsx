"use client";

import { formatNamaOrang } from "@ssn/domain";
import { useCallback, useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { db } from "@ssn/db";
import { Clock, ClockArrowDown, ClockArrowUp, Radio, RotateCcw, Users } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import Link from "next/link";
import { kodeKantorPusat } from "../../outlet/akses-absensi";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { Card } from "../../gaya/b/_ui/card";
import { formHalaman, IsiTabelKosong, judulHalaman, Status } from "../../central-kitchen/_bersama/tabel";
import { aksiAbsen, lokasiAbsen, type JenisAbsen } from "../../../../../packages/domain/src/hrd/absensi";
import { jarakMeterLogistik } from "../../../../../packages/domain/src/logistik";
import { GalatAbsen, bacaHariAbsen, jamJadwal, jamTampil, labelAbsen, namaOutletAbsen, tanggalWibAbsen, type HariAbsen, type HasilAbsen, type KirimanAbsen, type PosisiAbsen } from "./data";
import { bacaPosisiAbsen, IzinKameraAbsen, KameraAbsen } from "./kamera";
import { AbsenTercatat, RingkasanAbsen, type IsianAbsen, type SubjekAbsen } from "./ringkasan";
import { DaftarTemanAbsen, DialogPengumumanPulang, LangkahTeman } from "./teman";
import { useAntreanAbsen } from "./use-antrean";
import { alamatPengumuman } from "../pengingat";

import { KartuRingkasHariIni } from "../../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { DialogKonfirmasi } from "../../central-kitchen/_bersama/dialog-konfirmasi";

type Tahap = "depan" | "teman" | "kamera" | "izin" | "ringkasan" | "hasil";

export function LayarAbsen({ periksaHO, bolehWakil, langsungTeman, beranda }: {
  periksaHO: boolean; bolehWakil: boolean; langsungTeman?: boolean;
  beranda?: (kartu: ReactNode, pilihTeman?: () => void) => ReactNode;
}) {
  const muatAbsen = useCallback(async () => {
    const data = await bacaHariAbsen(periksaHO);
    return { ...data, selisih: Date.parse(data.sekarang) - Date.now() };
  }, [periksaHO]);
  const muat = useMuatDaftar(muatAbsen);
  const data = muat.data;
  const [akun, setAkun] = useState("");
  const [tahap, setTahap] = useState<Tahap>(langsungTeman && bolehWakil ? "teman" : "depan");
  const [subjek, setSubjek] = useState<SubjekAbsen>();
  const [foto, setFoto] = useState<Blob>();
  const [gps, setGps] = useState<PosisiAbsen | null>();
  const [hasil, setHasil] = useState<HasilAbsen>();
  const [hasilPulangSendiri, setHasilPulangSendiri] = useState<HasilAbsen>();
  const [galat, setGalat] = useState({ pesan: "", kode: "" });
  const [jamHp, setJamHp] = useState(0);
  const permintaanGps = useRef(0);
  const tanggalDiminta = useRef("");
  function catatHasil(tercatat: HasilAbsen) {
    setHasil(tercatat);
    if (tercatat.jenis === "pulang" && tercatat.subjek_id === data?.id) setHasilPulangSendiri(tercatat);
    muat.segarkan();
  }
  // Kirim ulang ke server agar pemeriksaan berlaku untuk subjek tiap kiriman.
  const antre = useAntreanAbsen(akun, (tercatat) => {
    catatHasil(tercatat);
    setTahap((lama) => lama === "depan" || lama === "hasil" ? "hasil" : lama);
  });
  const segarkan = useEffectEvent(muat.segarkan);
  useEffect(() => {
    let aktif = true;
    void db().auth.getSession().then(({ data }) => {
      if (aktif && data.session) setAkun(data.session.user.id);
    });
    const jam = window.setInterval(() => setJamHp(Date.now()), 1000);
    const mulai = window.setTimeout(() => setJamHp(Date.now()), 0);
    function sambung() { segarkan(); }
    window.addEventListener("focus", sambung);
    window.addEventListener("online", sambung);
    return () => {
      aktif = false;
      window.clearInterval(jam);
      window.clearTimeout(mulai);
      window.removeEventListener("online", sambung);
      window.removeEventListener("focus", sambung);
    };
  }, []);

  const tanggalServer = data && jamHp ? tanggalWibAbsen.format(new Date(jamHp + data.selisih)) : data?.tanggal;
  useEffect(() => {
    if (!data?.tanggal || !tanggalServer || tanggalServer === data.tanggal || !antre.online) return;
    if (tanggalDiminta.current === tanggalServer) return;
    tanggalDiminta.current = tanggalServer;
    segarkan();
  }, [antre.online, data?.tanggal, tanggalServer]);

  const pesanAntrean = <>
    {antre.galat && <PesanInduk gagal>{antre.galat}</PesanInduk>}
    <PesanAntrean online={antre.online} antrean={antre.antrean} sibuk={antre.sibuk}
      ulang={() => { void antre.ulang(); }} tutupDitolak={(id) => { void antre.hapusDitolak(id); }} />
  </>;
  if (tahap === "hasil" && hasil) return <>
    <AbsenTercatat data={hasil} kembali={() => setTahap("depan")} />
    {antre.antrean.some((item) => item.tahan_pulang) && pesanAntrean}
  </>;

  if (!data) {
    const isi = <>
      {pesanAntrean}
      {muat.galat === kodeKantorPusat ? <Card className="@container flex-1 items-center justify-center"><IsiTabelKosong
        judul="Absen tidak tersedia"
        catatan="Akun ini tercatat sebagai karyawan Kantor Pusat. Absen melalui aplikasi hanya untuk tim Outlet dan Central Kitchen."
        aksi={<Button asChild variant="outline"><Link href="/outlet/pengajuan-saya/">Buka Pengajuan saya</Link></Button>} /></Card> : muat.galat ? <>
        <PesanInduk gagal>{muat.galat}</PesanInduk>
        <BilahAksi label="Aksi absen" utama={<Button data-utama onClick={muat.muat}><RotateCcw aria-hidden />Coba lagi</Button>} />
      </> : <GarisMemuat />}
    </>;
    return beranda ? beranda(isi) : <section className={formHalaman}><h1 className={judulHalaman}>Absen</h1>{isi}</section>;
  }

  const untukTeman = subjek && subjek.id !== data.id;
  const jam = antre.online ? (jamHp ? jamHp + data.selisih : Date.parse(data.sekarang)) : (jamHp || Date.parse(data.sekarang) - data.selisih);
  const jarak = gps && data.titik ? jarakMeterLogistik(gps, data.titik) : null;
  const lokasi = gps === undefined ? undefined : lokasiAbsen(jarak, data.titik?.radius_meter ?? null);
  function tinggalkanForm(tujuan: "depan" | "teman") {
    ++permintaanGps.current;
    setFoto(undefined);
    setSubjek(undefined);
    setGalat({ pesan: "", kode: "" });
    setTahap(tujuan);
  }
  function bacaGps() {
    setGps(undefined);
    const nomor = ++permintaanGps.current;
    void bacaPosisiAbsen().catch(() => null).then((posisi) => {
      if (nomor === permintaanGps.current) setGps(posisi);
    });
  }
  function bacaUlangGpsJikaGagal() {
    if (gps === null) bacaGps();
  }
  function mulaiAbsen(pilihan: SubjekAbsen) {
    setSubjek(pilihan);
    setFoto(undefined);
    setGalat({ pesan: "", kode: "" });
    bacaGps();
    setTahap("kamera");
  }
  function ulangFoto() {
    bacaUlangGpsJikaGagal();
    setTahap("kamera");
  }
  function batalKamera() {
    if (foto) setTahap("ringkasan");
    else tinggalkanForm(untukTeman ? "teman" : "depan");
  }
  async function kirim(isian: IsianAbsen) {
    if (!subjek || !foto || !akun || gps === undefined) return;
    setGalat({ pesan: "", kode: galat.kode });
    try {
      const diterima = await antre.kirim({
        id: crypto.randomUUID(), jenis: subjek.jenis, subjek_id: subjek.id, foto, gps,
        waktuHP: Date.now(), offline: !navigator.onLine, ...isian,
      });
      if (!diterima) return;
      tinggalkanForm("depan");
      if (diterima !== "tertunda") {
        catatHasil(diterima);
        setTahap("hasil");
      }
    } catch (e) {
      setGalat({ pesan: e instanceof GalatAbsen ? e.message : "Absen belum bisa disimpan di perangkat.",
        kode: e instanceof GalatAbsen ? e.kode : "" });
    }
  }
  function mulaiSendiri(jenis: JenisAbsen) {
    if (data) mulaiAbsen({ id: data.id, nama: data.nama, jenis });
  }

  if (tahap === "kamera" || tahap === "ringkasan") return <>
    {subjek && foto && <RingkasanAbsen data={data} subjek={subjek} foto={foto} lokasi={lokasi}
      waktu={jam} online={antre.online} sibuk={antre.sibuk} galat={galat.pesan} kode={galat.kode}
      kembali={() => tinggalkanForm(untukTeman ? "teman" : "depan")} bukaKamera={ulangFoto} kirim={kirim}
      stepper={untukTeman && <LangkahTeman aktif={2} />} />}
    {tahap === "kamera" && subjek && <KameraAbsen label={labelAbsen(subjek.jenis) + (untukTeman ? " · " + formatNamaOrang(subjek.nama) : "")}
      batal={batalKamera} gagal={() => setTahap("izin")} ambilUlang={bacaUlangGpsJikaGagal} pakai={(gambar) => { setFoto(gambar); setTahap("ringkasan"); }} />}
  </>;
  if (tahap === "izin") return <IzinKameraAbsen kembali={batalKamera} coba={() => setTahap("kamera")} />;
  if (tahap === "teman") return <DaftarTemanAbsen data={data} antrean={antre.antrean} pesanAntrean={pesanAntrean}
    kembali={() => setTahap("depan")} dariBeranda={!!beranda} pilih={mulaiAbsen} />;
  const pulangSendiri = hasilPulangSendiri?.tanggal === data.tanggal && hasilPulangSendiri.subjek_id === data.id
    ? hasilPulangSendiri.waktu : null;
  const pilihTeman = bolehWakil && !(data.outlet_ditutup && (data.pulang || pulangSendiri))
    ? () => setTahap("teman") : undefined;
  const kartu = <>
    {pesanAntrean}
    <KartuJamKerja data={data} online={antre.online} antrean={antre.antrean} waktu={jam}
      pulangSendiri={pulangSendiri}
      sibuk={!akun || antre.sibuk} mulai={mulaiSendiri} />
  </>;
  return beranda ? beranda(kartu, pilihTeman) : <section className={formHalaman}>
    <header><h1 className={judulHalaman}>Absen</h1>
      <p className="text-sm text-muted-foreground">{formatTanggal(antre.online ? data.tanggal : tanggalWibAbsen.format(jam))} · {namaOutletAbsen(data)}</p>
    </header>
    {kartu}
    {pilihTeman && <TombolPilihTeman pilih={pilihTeman} />}
  </section>;
}

function PesanAntrean({ online, antrean, sibuk, ulang, tutupDitolak }: {
  online: boolean; antrean: KirimanAbsen[]; sibuk: boolean; ulang: () => void; tutupDitolak: (id: string) => void;
}) {
  const tertahan = antrean.filter((item) => item.tahan_pulang && !item.ditolak);
  const sedangAntre = antrean.some((item) => !item.ditolak && !item.tahan_pulang);
  return <>
    {!online && <p role="status" className="flex items-start gap-2 rounded-lg border bg-muted p-3 text-sm">
      <Radio aria-hidden className="size-4 shrink-0" /><span><strong>Sinyal hilang.</strong> Absen disimpan di HP dan dikirim otomatis saat online, maksimal 3 hari.</span>
    </p>}
    {(sedangAntre || tertahan.length > 0) && <div className="grid gap-2 rounded-lg bg-warning p-3 text-sm text-warning-foreground">
      {sedangAntre && <p role="status">Absen tertunda sampai server menerima kiriman.</p>}
      {tertahan.map(({ id, waktuHP, tahan_pulang }) => tahan_pulang && <div key={id} role="status" className="space-y-1">
        <p className="font-semibold">Absen pulang tertahan · {tahan_pulang.teman ? formatNamaOrang(tahan_pulang.teman) : "Akun sendiri"} · {formatTanggal(tanggalWibAbsen.format(waktuHP))}, {jamTampil(waktuHP)} WIB</p>
        <p>{tahan_pulang.pesan}</p>
        {tahan_pulang.judul && <p>Pengumuman wajib · {tahan_pulang.judul}</p>}
        {tahan_pulang.idPengumuman && <Link className="font-semibold underline"
          href={alamatPengumuman(tahan_pulang.idPengumuman)}>Buka pengumuman</Link>}
      </div>)}
      {online && <Button className="w-fit" size="sm" variant="outline" disabled={sibuk} onClick={ulang}>Coba kirim ulang</Button>}
    </div>}
    {antrean.filter((a) => a.ditolak).map((a) => <div key={a.id} role="alert" className="flex flex-wrap items-center gap-2 rounded-lg border border-destructive/35 bg-card p-3 text-sm">
      <span>{labelAbsen(a.jenis)} gagal. {a.ditolak}</span>
      <Button variant="outline" size="sm" onClick={() => tutupDitolak(a.id)}>Tutup pemberitahuan</Button>
    </div>)}
  </>;
}

export function TombolPilihTeman({ pilih }: { pilih: () => void }) {
  return <Button variant="outline" className="w-full sm:w-fit" onClick={pilih}>
    <Users aria-hidden className="size-3.5" />Absenkan teman / freelance
  </Button>;
}

const posisiJam = (menit: number) => Math.min(100, Math.max(0, (menit - 8 * 60) / (12 * 60) * 100));
const menitJam = (jam: string) => Number(jam.slice(0, 2)) * 60 + Number(jam.slice(3, 5));

function SkalaJam({ jadwal, waktu, online }: { jadwal: NonNullable<HariAbsen["jam_kerja"]>; waktu: number; online: boolean }) {
  const jam = jamTampil(waktu);
  const posisi = posisiJam(menitJam(jam));
  const mulai = posisiJam(menitJam(jadwal.jam_masuk));
  const selesai = posisiJam(menitJam(jadwal.jam_pulang));
  return <figure className="grid gap-1" aria-label={"Skala 08.00 hingga 20.00, sekarang " + jam + " WIB"}>
    <div className="px-2">
      <div className="relative h-5">
        <div className="absolute inset-x-0 top-2.5 h-1 rounded-full bg-muted-foreground/25" />
        <div className="absolute top-2.5 h-1 rounded-full bg-primary/35"
          style={{ left: mulai + "%", width: Math.max(0, selesai - mulai) + "%" }} />
        <span className="absolute top-1 h-4 w-0.5 bg-primary" style={{ left: posisi + "%" }} />
      </div>
      <div aria-hidden className="relative h-4 text-xs tabular-nums text-muted-foreground">
        {[8, 10, 14, 18, 20].map((jam) => <span key={jam} className="absolute -translate-x-1/2"
          style={{ left: posisiJam(jam * 60) + "%" }}>{String(jam).padStart(2, "0")}</span>)}
      </div>
    </div>
    <figcaption className="text-xs tabular-nums text-muted-foreground">{online ? "Jam server " : "Jam HP "}{jam} WIB</figcaption>
  </figure>;
}

function KartuJamKerja({ data, waktu, online, antrean, pulangSendiri, sibuk, mulai }: {
  data: HariAbsen; waktu: number; online: boolean; antrean: KirimanAbsen[]; pulangSendiri: string | null; sibuk: boolean;
  mulai: (jenis: JenisAbsen) => void;
}) {
  const [konfirmasiLibur, setKonfirmasiLibur] = useState(false);
  const [konfirmasiPengumuman, setKonfirmasiPengumuman] = useState(false);
  const tombol = useRef<HTMLButtonElement>(null);
  const tanggal = online ? data.tanggal : tanggalWibAbsen.format(waktu);
  const antreanHariIni = antrean.filter((item) => item.subjek_id === data.id && !item.ditolak &&
    tanggalWibAbsen.format(item.waktuHP) === tanggal);
  const masuk = tanggal === data.tanggal ? data.masuk : null;
  const pulang = tanggal === data.tanggal ? data.pulang ?? pulangSendiri : null;
  const outletDitutup = data.outlet_ditutup && !!masuk && !pulang;
  const masukTertunda = antreanHariIni.some((item) => item.jenis === "masuk");
  const pulangTertunda = antreanHariIni.some((item) => item.jenis === "pulang");
  const aksi = aksiAbsen(!!masuk || masukTertunda, !!pulang || pulangTertunda);
  const jenis = data.outlet_ditutup && aksi === "masuk" ? null : aksi;
  const jadwal = data.jam_kerja;
  const tertahan = jenis === "pulang" ? data.tahan_pulang : null;
  const Ikon = jenis === "masuk" ? ClockArrowUp : ClockArrowDown;
  const libur = data.libur && tanggal === data.tanggal;
  const jamKerja = libur ? "Libur hari ini" : jadwal ? jamJadwal(jadwal.jam_masuk) + " – " + jamJadwal(jadwal.jam_pulang) : "Belum diatur";
  const status = pulang ? <Status nilai="Pulang tercatat" varian="Selesai" />
    : pulangTertunda ? <Status nilai="Pulang tertunda" varian="Menunggu" />
    : masuk ? <Status nilai={"Masuk " + jamTampil(masuk)} varian="Berjalan" />
    : masukTertunda ? <Status nilai="Masuk tertunda" varian="Menunggu" />
    : libur ? null : <Status nilai="Belum absen" varian="Belum dicatat" />;
  return <>
    <KartuRingkasHariIni kunci="jam-kerja-crew" judul="Jam kerja hari ini" ikon={<Clock aria-hidden />}
        nilai={0} formatNilai={() => jamKerja} satuan="" segmen={[]}
        selaluTerbuka aksiDiSampingIsi aksi={jenis &&
          <Button ref={tombol} data-utama size="lg" className="min-h-11"
            onClick={() => {
              if (jenis === "masuk" && libur) setKonfirmasiLibur(true);
              else if (tertahan) setKonfirmasiPengumuman(true);
              else mulai(jenis);
            }}
            disabled={!jadwal || sibuk}><Ikon aria-hidden />{labelAbsen(jenis)}</Button>}>
      <div className="grid gap-2">
        {status && <div>{status}</div>}
        {outletDitutup && <PesanInduk gagal>Outlet sudah ditutup. Kamu masih bisa absen pulang untuk shift ini.</PesanInduk>}
        {jadwal && !libur && <SkalaJam jadwal={jadwal} waktu={waktu} online={online} />}
        {tertahan && <p className="text-xs text-muted-foreground">Konfirmasi pengumuman wajib sebelum absen pulang.</p>}
        {libur && jenis === "masuk" && <p className="text-xs text-muted-foreground">Absen tetap tercatat. Setelah masuk dan pulang tercatat, statusnya Perlu dicek, kecuali lembur disetujui.</p>}
      </div>
    </KartuRingkasHariIni>
    <DialogKonfirmasi open={konfirmasiLibur} judul="Jadwalmu libur, tetap absen?"
      deskripsi="Akan ditandai Perlu dicek setelah masuk dan pulang tercatat, kecuali lembur disetujui." labelAksi="Tetap absen"
      tutup={() => setKonfirmasiLibur(false)} fokusKembali={() => tombol.current?.focus()}
      konfirmasi={() => { setKonfirmasiLibur(false); mulai("masuk"); }} />
    {konfirmasiPengumuman && tertahan && <DialogPengumumanPulang pengumuman={tertahan}
      tutup={() => setKonfirmasiPengumuman(false)} fokusKembali={() => tombol.current?.focus()} />}
  </>;
}
