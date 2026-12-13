"use client";

import Link from "next/link";
import { Suspense, useCallback, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Clock3, History, Settings2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@ssn/ui/components/tabs";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { BilahFilter } from "../../central-kitchen/_bersama/bilah-filter";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { DialogKonfirmasi, useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { galat, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { formHalaman, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { POLA_AWAL_CK, hitungJadwal, pekanDrafJadwal, periksaJadwal, type KaryawanJadwal } from "../../../../../packages/domain/src/hrd/jadwal";
import { AnalisaJadwal, bandingkanJadwal, labelBulanJadwal } from "./analisa";
import { bacaAturanDraf, bacaJadwal, bacaLintasOutlet, bacaOmzetDraf, jamJadwal, simpanJadwal, tanggalJadwal, type DataJadwal } from "./data";
import { TabelPola } from "./tabel-pola";
import { TambahOrangJadwal } from "./tambah-orang";
import { DialogPolaJadwal } from "./dialog-pola";
import { ambilRiwayatJadwal, RiwayatJadwal, type Riwayat, type Snapshot } from "./riwayat";

function anggotaAwal(data: DataJadwal) {
  return data.outlet_id === "00" && !data.versi
    ? data.calon.filter((orang) => orang.outlet_asal === "00").map((orang) => ({ ...orang, pola: POLA_AWAL_CK }))
    : data.anggota;
}

function JadwalPengelola({ awal, konteks, langsungRiwayat }: { awal: DataJadwal; konteks: DataJadwal; langsungRiwayat: boolean }) {
  const [data, setData] = useState(konteks);
  const [revisiDraf, aturRevisiDraf] = useState(awal.revisi);
  const [versiAsalDraf, aturVersiAsalDraf] = useState(awal.versi?.id ?? null);
  const [konfirmasiTimpa, aturKonfirmasiTimpa] = useState(false);
  const pemicuSimpan = useRef<HTMLButtonElement>(null);
  const [riwayat, bukaRiwayat] = useState(langsungRiwayat);
  const [anggota, aturAnggota] = useState(() => anggotaAwal(awal));
  const [berlaku, aturBerlaku] = useState(konteks.paling_cepat);
  const [alasan, aturAlasan] = useState("");
  const [cari, aturCari] = useState("");
  const [tambahOrang, aturTambahOrang] = useState(false);
  const [sibuk, aturSibuk] = useState(false);
  const [pesan, aturPesan] = useState<{ teks: string; gagal?: boolean; menunggu?: boolean }>();
  const { batal, dialog } = useBatalUbah();
  const { outlet_id: outlet, boleh_ubah: edit } = data;
  const pekan = useMemo(() => pekanDrafJadwal(berlaku, data.versi_berikutnya), [berlaku, data.versi_berikutnya]);
  const ambilAturan = useCallback(() => outlet ? bacaAturanDraf(berlaku) : Promise.resolve(undefined), [outlet, berlaku]);
  const ambilLintas = useCallback(() => outlet ? bacaLintasOutlet(outlet, berlaku) : Promise.resolve(undefined), [outlet, berlaku]);
  const ambilOmzet = useCallback(() => {
    const bulanDraf = new Set(pekan.map((hari) => hari.tanggal.slice(0, 7) + "-01"));
    return !outlet || outlet === "00" ? Promise.resolve([]) : bacaOmzetDraf([...bulanDraf]);
  }, [outlet, pekan]);
  const aturan = useMuatDaftar(ambilAturan);
  const lintas = useMuatDaftar(ambilLintas);
  const omzet = useMuatDaftar(ambilOmzet);
  const bulanGagal = omzet.data?.filter((bulan) => !bulan.data).map(({ bulan }) => labelBulanJadwal(bulan)) ?? [];
  const analisa = bandingkanJadwal(pekan, omzet.data ?? [], aturan.data, outlet ?? "");
  const { butuh } = analisa;
  const { terjadwal } = hitungJadwal(anggota, butuh);
  const catatan = periksaJadwal({
    anggota, outlet: outlet ?? "", outletDaftar: data.outlet, butuh, berlaku, lintas: lintas.data ?? [],
    liburBerurutan: aturan.data?.libur_berurutan ?? false,
  });
  const [dasar, aturDasar] = useState(() => anggotaAwal(awal));
  const anggotaBerubah = anggota.length !== dasar.length
    || anggota.some((orang, i) => orang.id !== dasar[i]?.id || orang.pola !== dasar[i]?.pola);
  const berubah = alasan !== "" || anggotaBerubah;

  function kosongkan(terbaru: DataJadwal, tanggal = terbaru.paling_cepat) {
    setData(terbaru);
    aturRevisiDraf(terbaru.revisi);
    aturVersiAsalDraf(terbaru.versi?.id ?? null);
    const pola = anggotaAwal(terbaru);
    aturAnggota(pola);
    aturDasar(pola);
    aturBerlaku(tanggal);
    aturAlasan("");
  }

  async function muatDraf(tujuan: string, tanggal: string, pindahTanggal = false) {
    aturSibuk(true);
    aturPesan(undefined);
    try {
      let terbaru = await bacaJadwal(tujuan, tanggal);
      if (tanggal < terbaru.paling_cepat) {
        tanggal = terbaru.paling_cepat;
        terbaru = await bacaJadwal(tujuan, tanggal);
      }
      if (!pindahTanggal || !berubah) {
        kosongkan(terbaru, tanggal);
        return;
      }
      setData(terbaru);
      aturBerlaku(tanggal);
      if (anggotaBerubah) {
        const statusTerbaru = new Map([...terbaru.anggota, ...terbaru.calon].map((orang) => [orang.id, orang]));
        aturAnggota(anggota.map((orang) => ({
          ...orang, ...statusTerbaru.get(orang.id), pola: orang.pola,
          tampil: statusTerbaru.get(orang.id)?.tampil ?? false,
        })));
      } else {
        aturVersiAsalDraf(terbaru.versi?.id ?? null);
        aturAnggota(anggotaAwal(terbaru));
      }
    } catch (e) {
      aturPesan({ teks: galat(e), gagal: true });
    } finally {
      aturSibuk(false);
    }
  }

  function pilihTanggal(tanggal: string) {
    if (!outlet || tanggal === berlaku || sibuk) return;
    if (!tanggal || tanggal < data.paling_cepat) {
      aturPesan({ teks: "Pilih tanggal mulai " + tanggalJadwal(data.paling_cepat) + " atau setelahnya.", gagal: true });
      return;
    }
    void muatDraf(outlet, tanggal, true);
  }

  async function buatDraf(versi: Riwayat) {
    if (!outlet || !edit || sibuk) return;
    aturSibuk(true);
    aturPesan(undefined);
    try {
      const [sumber, hariIni] = await Promise.all([
        ambilRiwayatJadwal<Snapshot | null>(outlet, versi.id), bacaJadwal(outlet),
      ]);
      if (!sumber) throw new Error("Versi sumber belum tersedia.");
      const terbaru = hariIni.hari_ini === hariIni.paling_cepat ? hariIni : await bacaJadwal(outlet, hariIni.paling_cepat);
      const calon = new Map(terbaru.calon.map((orang) => [orang.id, orang]));
      const pola = sumber.anggota.map((orang) => ({
        ...orang, ...calon.get(orang.id), tampil: calon.has(orang.id), pola: orang.pola,
      }));
      kosongkan(terbaru);
      aturAnggota(pola);
      aturVersiAsalDraf(sumber.id);
      aturRevisiDraf(versi.revisi);
      bukaRiwayat(false);
      aturPesan({ teks: "Draf dari versi #" + sumber.id + ". Isi alasan sebelum menyimpan versi baru.", menunggu: true });
    } catch (e) {
      aturPesan({ teks: galat(e), gagal: true });
    } finally {
      aturSibuk(false);
    }
  }

  function tambah(orang: KaryawanJadwal) {
    aturPesan(undefined);
    const pola = outlet === "00" ? POLA_AWAL_CK : "0000000";
    aturAnggota((lama) => [...lama, { ...orang, pola }]);
  }

  function mintaSimpan() {
    if (data.versi && data.versi.id !== versiAsalDraf) {
      aturKonfirmasiTimpa(true);
      return;
    }
    void simpan();
  }

  async function simpan() {
    if (sibuk || !outlet || !edit || !berlaku || berlaku < data.paling_cepat || !alasan.trim()) return;
    let tersimpan = false;
    aturSibuk(true);
    aturPesan(undefined);
    try {
      await simpanJadwal({
        outlet_id: outlet, berlaku_mulai: berlaku, alasan, revisi: revisiDraf,
        anggota: anggota.map(({ id, pola }) => ({ id, pola })),
      });
      tersimpan = true;
      kosongkan(await bacaJadwal(outlet, berlaku), berlaku);
      aturPesan({ teks: "Versi jadwal disimpan. Berlaku mulai " + tanggalJadwal(berlaku) + "." });
    } catch (e) {
      aturPesan(tersimpan
        ? { teks: "Versi jadwal disimpan. Muat ulang halaman untuk melihat jadwal terbaru.", menunggu: true }
        : { teks: galat(e), gagal: true });
    } finally {
      aturSibuk(false);
    }
  }

  if (!outlet) return <section className={formHalaman + " min-h-0 min-w-0"}>
    <h1 className={judulHalaman}>Jadwal</h1>
    <PesanInduk menunggu>Belum ada Outlet yang aktif.</PesanInduk>
  </section>;
  const tanggalMulai = tanggalJadwal(berlaku);
  const idAnggotaDraf = new Set(anggota.map((orang) => orang.id));
  const anggotaHilang = data.anggota.filter((orang) => !idAnggotaDraf.has(orang.id));
  const nama = data.outlet.find((baris) => baris.id === outlet)?.nama ?? outlet;
  if (riwayat) return <>
    {pesan?.gagal && <PesanInduk gagal>{pesan.teks}</PesanInduk>}
    {sibuk && <GarisMemuat />}
    <RiwayatJadwal outlet={outlet} nama={nama} hariIni={data.hari_ini} edit={edit && !sibuk}
      kembali={() => { bukaRiwayat(false); void muatDraf(outlet, berlaku, true); }}
      buatDraf={(versi) => batal(berubah, () => void buatDraf(versi))} sesudahBatal={() => aturPesan(undefined)} />
    {dialog}
  </>;
  return <section className={formHalaman + " min-h-0 min-w-0"}>
    <div className="flex flex-wrap items-start justify-between gap-2">
      <h1 className={judulHalaman}>Jadwal</h1>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => bukaRiwayat(true)} disabled={sibuk}>
          <History aria-hidden />Riwayat versi
        </Button>
        <Button asChild variant="outline">
          <Link href="/head-office/pengaturan-jadwal/"><Settings2 aria-hidden />Pengaturan jadwal</Link>
        </Button>
      </div>
    </div>
    <p className="min-w-0 text-sm text-muted-foreground wrap-break-word">{outlet} · {nama} · {
      data.versi ? "Berlaku mulai " + tanggalJadwal(data.versi.berlaku_mulai) : "Belum ada jadwal terbit"
    }</p>
    {sibuk && <GarisMemuat />}
    {pesan && <PesanInduk gagal={pesan.gagal} menunggu={pesan.menunggu}>{pesan.teks}</PesanInduk>}
    <BilahFilter label="Pencarian jadwal" cari={<Input type="search" placeholder="Cari nama" aria-label="Cari nama"
      value={cari} onChange={(e) => aturCari(e.target.value)} />} filter={null} kolom={null} />
    <Tabs value={outlet} activationMode="manual" className="min-w-0"
      onValueChange={(tujuan) => batal(berubah, () => void muatDraf(tujuan, berlaku))}>
      <div className="min-w-0 overflow-x-auto border-b">
        <TabsList variant="line" aria-label="Outlet">
          {data.outlet.map((baris) => <TabsTrigger value={baris.id} key={baris.id} disabled={sibuk}>
            {baris.id} · {baris.nama}
          </TabsTrigger>)}
        </TabsList>
      </div>
      <TabsContent value={outlet} className="flex min-w-0 flex-col gap-4">
        {aturan.galat && <GalatMuat galat="Aturan jadwal belum berhasil dimuat." coba={aturan.segarkan} ulangGalatBiasa />}
        {bulanGagal.length > 0 && <GalatMuat galat={"Omzet untuk jadwal " + bulanGagal.join(" dan ") + " belum berhasil dimuat."}
          coba={omzet.segarkan} ulangGalatBiasa />}
        <span className="sr-only" role="status">{lintas.menyegarkan ? "Memeriksa jadwal lintas Outlet…" : ""}</span>
        {lintas.galat && <GalatMuat galat="Pemeriksaan lintas Outlet belum tersedia."
          coba={lintas.segarkan} ulangGalatBiasa />}
        {outlet !== "00" && <AnalisaJadwal outlet={outlet} anggota={anggota} analisa={analisa}
          memuat={aturan.menyegarkan || omzet.menyegarkan} aturanGagal={!!aturan.galat} bulanGagal={bulanGagal.length > 0} bolehBukaOmzet={edit} />}
        {data.jam && <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock3 className="size-4" aria-hidden /> Jam Outlet <strong className="text-foreground">{jamJadwal(data.jam)}</strong>
        </p>}
        {edit && <div className="flex flex-wrap gap-2">
          <TambahOrangJadwal buka={tambahOrang} aturBuka={aturTambahOrang} outlet={outlet} outletDaftar={data.outlet}
          calon={data.calon.filter((orang) => !anggota.some((anggota) => anggota.id === orang.id))}
            tambah={tambah} sibuk={sibuk} />
          {outlet !== "00" && <DialogPolaJadwal anggota={anggota} sibuk={sibuk}
            pakai={(baru) => { aturPesan(undefined); aturAnggota(baru); }} />}
        </div>}
        <TabelPola anggota={anggota} cari={cari} hapusCari={() => aturCari("")}
          aksiKosong={edit && <TombolAksi type="button" aksi="tambah" utama disabled={sibuk}
            onClick={() => aturTambahOrang(true)}>Tambah orang</TombolAksi>} catatan={catatan.perOrang} jumlah={terjadwal}
          diLuarDraf={pekan.map((hari) => hari.diLuarDraf)} butuh={outlet !== "00" ? butuh : undefined}
          sibuk={sibuk} ubah={edit ? (i, h) => {
            aturPesan(undefined);
            aturAnggota((lama) => lama.map((orang, indeks) => indeks === i
              ? { ...orang, pola: orang.pola.slice(0, h) + (orang.pola[h] === "1" ? "0" : "1") + orang.pola.slice(h + 1) } : orang));
          } : undefined}
          keluarkan={edit ? (i) => aturAnggota((lama) => lama.filter((_, indeks) => indeks !== i)) : undefined} />
        {data.versi_berikutnya && pekan.some((hari) => hari.diLuarDraf) && <p className="text-sm text-muted-foreground">
          Tanda - menandai hari yang sudah masuk versi mulai {tanggalJadwal(data.versi_berikutnya)}.
        </p>}
        {catatan.perOutlet.length > 0 && <PesanInduk menunggu>
          <div>
            <strong>Peringatan Outlet</strong>
            <ul className="list-disc space-y-1 pl-4">{catatan.perOutlet.map((item) => <li key={item}>{item}</li>)}</ul>
          </div>
        </PesanInduk>}
      </TabsContent>
    </Tabs>
    {edit && <BilahAksi label="Simpan jadwal" sejajarBawah ringkasan={<div className="grid min-w-0 gap-2 sm:grid-cols-2">
      <Field><FieldLabel htmlFor="jadwal-berlaku">Berlaku mulai</FieldLabel>
        <PilihTanggal id="jadwal-berlaku" nilai={berlaku} ubah={pilihTanggal} disabled={sibuk} min={data.paling_cepat} pilihTahun />
      </Field>
      <Field><FieldLabel htmlFor="jadwal-alasan">Alasan</FieldLabel>
        <Input id="jadwal-alasan" value={alasan} maxLength={480} onChange={(e) => aturAlasan(e.target.value)} disabled={sibuk} />
      </Field>
    </div>} sekunder={[{
      aksi: "batal", label: "Batal", disabled: sibuk, jalankan: () => batal(berubah, () => { kosongkan(data, berlaku); aturPesan(undefined); }),
    }]} utama={<TombolAksi aksi="simpan" utama ref={pemicuSimpan} onClick={mintaSimpan}
      disabled={sibuk || !berlaku || berlaku < data.paling_cepat || !alasan.trim() || anggota.some((orang) => !/^[01]{7}$/.test(orang.pola))}>
      Simpan versi
    </TombolAksi>} />}
    {dialog}
    <DialogKonfirmasi open={konfirmasiTimpa} judul={`Ganti jadwal mulai ${tanggalMulai}?`} labelAksi="Ganti jadwal"
      deskripsi={`Draf ini akan menjadi jadwal yang berlaku mulai ${tanggalMulai}.${anggotaHilang.length
        ? " Orang berikut akan keluar dari jadwal mulai tanggal itu." : " Semua anggota jadwal tersebut tetap terdaftar."}`}
      fokusKembali={() => pemicuSimpan.current?.focus()}
      tutup={() => aturKonfirmasiTimpa(false)} konfirmasi={() => { aturKonfirmasiTimpa(false); void simpan(); }}>
      {anggotaHilang.length > 0 && <ul className="list-disc space-y-1 pl-4 text-sm wrap-break-word">
        {anggotaHilang.map((orang) => <li key={orang.id}>{orang.nama || orang.id}</li>)}
      </ul>}
    </DialogKonfirmasi>
  </section>;
}

function JadwalDariAlamat() {
  const query = useSearchParams();
  const outlet = query.get("outlet") ?? undefined;
  const ambil = useCallback(async () => {
    const awal = await bacaJadwal(outlet);
    const konteks = awal.hari_ini === awal.paling_cepat ? awal
      : await bacaJadwal(awal.outlet_id ?? undefined, awal.paling_cepat);
    return { awal, konteks };
  }, [outlet]);
  const hasil = useMuatDaftar(ambil);
  if (hasil.data) return <JadwalPengelola key={outlet} {...hasil.data} langsungRiwayat={query.get("riwayat") === "1"} />;
  return <section className={formHalaman + " min-h-0 min-w-0"}>
    <h1 className={judulHalaman}>Jadwal</h1>
    {hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.segarkan} ulangGalatBiasa />}
    {hasil.menyegarkan && <GarisMemuat />}
  </section>;
}

export default function JadwalPage() {
  return <Suspense><JadwalDariAlamat /></Suspense>;
}
