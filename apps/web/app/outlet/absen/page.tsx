"use client";

import { formatNamaOrang } from "@ssn/domain";
import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { db } from "@ssn/db";
import { RotateCcw } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import Link from "next/link";
import { useAkses } from "../../masuk/sesi";
import { pesanAbsensiKantorPusat, periksaKantorPusat } from "../akses-absensi";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { Card } from "../../gaya/b/_ui/card";
import { formHalaman, IsiTabelKosong, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { lokasiAbsen, type JenisAbsen } from "../../../../../packages/domain/src/hrd/absensi";
import { jarakMeterLogistik } from "../../../../../packages/domain/src/logistik";
import { AbsenDepan } from "../../_hrd/absensi/depan";
import { GalatAbsen, bacaHariAbsen, labelAbsen, tanggalWibAbsen, type HasilAbsen, type PosisiAbsen } from "../../_hrd/absensi/data";
import { bacaPosisiAbsen, IzinKameraAbsen, KameraAbsen } from "../../_hrd/absensi/kamera";
import { AbsenTercatat, RingkasanAbsen, type IsianAbsen, type SubjekAbsen } from "../../_hrd/absensi/ringkasan";
import { DaftarTemanAbsen, LangkahTeman } from "../../_hrd/absensi/teman";
import { useAntreanAbsen } from "../../_hrd/absensi/use-antrean";

type Tahap = "depan" | "teman" | "kamera" | "izin" | "ringkasan" | "hasil";

function LayarAbsen({ periksaHO }: { periksaHO: boolean }) {
  const muatAbsen = useCallback(async () => {
    const data = await bacaHariAbsen(periksaHO);
    return { ...data, selisih: Date.parse(data.sekarang) - Date.now() };
  }, [periksaHO]);
  const muat = useMuatDaftar(muatAbsen);
  const data = muat.data;
  const [akun, setAkun] = useState("");
  const [tahap, setTahap] = useState<Tahap>("depan");
  const [subjek, setSubjek] = useState<SubjekAbsen>();
  const [foto, setFoto] = useState<Blob>();
  const [gps, setGps] = useState<PosisiAbsen | null>();
  const [hasil, setHasil] = useState<HasilAbsen>();
  const [galat, setGalat] = useState({ pesan: "", kode: "" });
  const [jamHp, setJamHp] = useState(0);
  const permintaanGps = useRef(0);
  const tanggalDiminta = useRef("");
  const antre = useAntreanAbsen(akun, data?.pengumuman ?? 0, (tercatat) => {
    setHasil(tercatat);
    setTahap((lama) => lama === "depan" || lama === "hasil" ? "hasil" : lama);
    muat.segarkan();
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
    window.addEventListener("online", sambung);
    return () => {
      aktif = false;
      window.clearInterval(jam);
      window.clearTimeout(mulai);
      window.removeEventListener("online", sambung);
    };
  }, []);

  const tanggalServer = data && jamHp ? tanggalWibAbsen.format(new Date(jamHp + data.selisih)) : data?.tanggal;
  useEffect(() => {
    if (!data?.tanggal || !tanggalServer || tanggalServer === data.tanggal || !antre.online) return;
    if (tanggalDiminta.current === tanggalServer) return;
    tanggalDiminta.current = tanggalServer;
    segarkan();
  }, [antre.online, data?.tanggal, tanggalServer]);

  if (!data) return <section className={formHalaman}>
    <h1 className={judulHalaman}>Absen</h1>
    {muat.galat === pesanAbsensiKantorPusat ? <Card className="@container flex-1 items-center justify-center"><IsiTabelKosong
      judul="Absen tidak tersedia"
      catatan="Akun ini tercatat sebagai karyawan Kantor Pusat. Absen melalui aplikasi hanya untuk tim Outlet dan Central Kitchen."
      aksi={<Button asChild variant="outline"><Link href="/outlet/pengajuan-saya/">Buka Pengajuan saya</Link></Button>} /></Card> : muat.galat ? <>
      <PesanInduk gagal>{muat.galat}</PesanInduk>
      <BilahAksi label="Aksi absen" utama={<Button data-utama onClick={muat.muat}><RotateCcw aria-hidden />Coba lagi</Button>} />
    </> : <GarisMemuat />}
  </section>;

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
        setHasil(diterima);
        setTahap("hasil");
        muat.segarkan();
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
  if (tahap === "teman") return <DaftarTemanAbsen data={data} antrean={antre.antrean}
    kembali={() => setTahap("depan")} pilih={mulaiAbsen} />;
  if (tahap === "hasil" && hasil) return <AbsenTercatat data={hasil} kembali={() => setTahap("depan")} />;
  return <>
    {antre.galat && <PesanInduk gagal>{antre.galat}</PesanInduk>}
    <AbsenDepan data={data} online={antre.online} antrean={antre.antrean} waktu={jam} sibuk={!akun || antre.sibuk}
      mulai={mulaiSendiri} daftar={() => setTahap("teman")} ulang={() => { void antre.ulang(); }}
      tutupDitolak={(id) => { void antre.hapusDitolak(id); }} />
  </>;
}

export default function Absen() {
  const akses = useAkses();
  if (akses.status !== "aktif") return null;
  if (!akses.teamOutlet || !["crew", "owner", "manager", "hrd"].includes(akses.peran)) return <section className={formHalaman}>
    <h1 className={judulHalaman}>Absen</h1>
    {!akses.teamOutlet
      ? <Card className="@container flex-1 items-center justify-center"><IsiTabelKosong judul="Akun ini belum tertaut ke data karyawan" /></Card>
      : <PesanInduk gagal>Absen tersedia untuk akun Crew.</PesanInduk>}
  </section>;
  return <LayarAbsen periksaHO={periksaKantorPusat(akses)} />;
}
