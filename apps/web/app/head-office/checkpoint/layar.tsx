"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { db } from "@ssn/db";
import { formatNumber } from "@ssn/domain";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { Textarea } from "../../gaya/b/_ui/textarea";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { DaftarAmbilBarang } from "../ambil-barang/layar";
import { CalendarOff, Check, Clock, Settings2, Truck, WifiOff } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@ssn/ui/components/tabs";
import { Card } from "../../gaya/b/_ui/card";
import { Button } from "@ssn/ui/components/button";
import { gradasiKartuRingkas, KartuRingkasHariIni } from "../../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { useAkses } from "../../masuk/sesi";
import { kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { formHalaman, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { Status } from "../../central-kitchen/_bersama/status";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import {
  batasCheckPoint, jarakMeterLogistik, statusWaktuLogistik,
  type RuteLogistik, type TitikLogistik,
} from "../../../../../packages/domain/src/logistik";
import { bacaAntrean, hapusAntrean, simpanAntrean, type CatatanAntrean } from "./antrean";
import { bacaLokasiLogistik, BuktiLogistik, unggahBuktiLogistik } from "./bukti";
import { pesanLogistik, rpcLogistik } from "./rpc";
import { DialogTujuan, StatusCheckpoint, type RingkasanTujuan } from "./detail";

type Lokasi = TitikLogistik & { id: string; nama: string; radius_meter: number };
type Catatan = { id: string; jenis: "Tiba"; outlet_id: string; waktu: string; urutan: number | null;
  batas: string | null; status: string; status_waktu: string };
type CheckPoint = { sekarang: string; tanggal: string; boleh_catat: boolean; rute: RuteLogistik & { pengecualian?: string };
  lokasi: Lokasi[]; catatan: Catatan[]; selisihJam: number;
  jadwal_berikutnya?: { tanggal: string; jumlah: number } | null; alasan_jadwal?: string | null };

const pilihanSebab = ["Barang belum siap","Kendaraan","Lalu lintas","Supplier","Lainnya"];
function galatAturan(e: unknown) {
  return e instanceof Error && e.cause && typeof e.cause === "object" && "code" in e.cause && e.cause.code === "P0001"
    ? e.message : undefined;
}
const jamWib = new Intl.DateTimeFormat("id-ID",{timeZone:"Asia/Jakarta",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const judulTanggalWib = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta", weekday: "long", day: "numeric", month: "short", year: "numeric",
});
const pendek = (j: string | null) => j?.slice(0,5).replace(":",".") ?? "—";
const tanggalWib = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta", dateStyle: "short" });
const namaLokasi = (l: Lokasi) => l.id === "00" ? l.nama : l.id + "-" + l.nama;
const antreanHariIni = (antrean: CatatanAntrean[], tanggal: string) =>
  antrean.filter((c) => c.jenis === "Tiba" && tanggalWib.format(c.waktuHP) === tanggal);
const muat = async () => {
  const hasil = await rpcLogistik<Omit<CheckPoint,"selisihJam">>("hrd_checkpoint_hari");
  return { ...hasil, selisihJam: Date.parse(hasil.sekarang)-Date.now() };
};

function RuteHariIni({ data, antrean, kelola, aktif, pilih, lihat, sibuk }: {
  data: CheckPoint; antrean: CatatanAntrean[]; kelola: boolean; aktif: string;
  pilih?: (id: string) => void; lihat: (ringkasan: RingkasanTujuan) => void; sibuk: boolean;
}) {
  const tercatat = data.rute.outlet.filter((id) => data.catatan.some((c) => c.jenis === "Tiba" && c.outlet_id === id)).length;
  const daftar = [...new Set([...data.rute.outlet, ...data.catatan.map((c) => c.outlet_id),
    ...antrean.filter((c) => c.jenis === "Tiba" && tanggalWib.format(c.waktuHP) === data.tanggal).map((c) => c.outlet_id)])];
  const hariIniAda = data.rute.outlet.length > 0;
  return <KartuRingkasHariIni kunci="checkpoint-rute" judul="Rute hari ini" ikon={<Truck />}
    nilai={tercatat} formatNilai={(nilai) => formatNumber(nilai) + " dari " + formatNumber(data.rute.outlet.length)} satuan="outlet tercatat"
    segmen={[{ label: "Tercatat", jumlah: tercatat, warna: "success" },
      { label: "Belum tercatat", jumlah: data.rute.outlet.length - tercatat, warna: "muted" }]}
    aksi={kelola && hariIniAda ? <Button variant="ghost" className="text-primary" asChild>
      <Link href="/head-office/atur-rute/"><Settings2 aria-hidden />Atur rute</Link>
    </Button> : undefined}
    selaluTerbuka>
    <ol role="list" aria-label="Rute hari ini" className="grid divide-y">
      {daftar.map((id, indeks) => {
        const lokasi = data.lokasi.find((l) => l.id === id);
        const catat = data.catatan.find((c) => c.outlet_id === id);
        const menunggu = !catat ? antrean.find((item) => item.jenis === "Tiba" && item.outlet_id === id &&
          tanggalWib.format(item.waktuHP) === data.tanggal) : undefined;
        const batas = catat ? catat.batas : batasCheckPoint(data.rute, id);
        const nama = lokasi ? namaLokasi(lokasi) : id;
        const status = catat?.status ?? (menunggu ? "Dalam antrean" : "Belum dicatat");
        const waktu = catat?.waktu ?? (menunggu ? new Date(menunggu.waktuHP).toISOString() : undefined);
        const dapatDipilih = !catat && !menunggu && !!pilih && !!lokasi;
        const terpilih = dapatDipilih && aktif === id;
        const rincian = "rute-hari-ini-" + indeks;
        return <li key={id}>
          <button type="button" aria-label={nama} aria-describedby={rincian} aria-current={terpilih || undefined}
            disabled={dapatDipilih && sibuk}
            className={"grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2 rounded-lg p-2 text-left " +
              "hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 " +
              (terpilih ? "bg-primary/10 ring-1 ring-inset ring-primary/30" : "")}
            onClick={() => dapatDipilih ? pilih(id) : lihat({ nama, batas, status, waktu, idCatatan: catat?.id, antrean: menunggu })}>
            <span aria-hidden="true" className={"grid size-7 place-items-center rounded-full text-sm font-semibold " +
              (catat ? "bg-success text-success-foreground" : terpilih ? "bg-primary text-primary-foreground" : "bg-muted")}>
              {catat ? <Check className="size-4" /> : menunggu ? <WifiOff className="size-4" /> : indeks + 1}
            </span>
            <span className="min-w-0">
              <span className="font-medium wrap-anywhere">{nama}</span>
              <span id={rincian} className="block text-xs text-muted-foreground">
                {batas ? "Batas tiba " + pendek(batas) : "Di luar jadwal"}
                {waktu && (catat ? " · Dicatat " : " · Di perangkat ") + jamWib.format(new Date(waktu))}
                <span className="sr-only"> · {status}</span>
              </span>
            </span>
            <StatusCheckpoint nilai={status} />
          </button>
        </li>;
      })}
    </ol>
  </KartuRingkasHariIni>;
}

function DiLuarJadwalHariIni({ data, antrean, kelola, aksiLuar, lihat, sibuk }: {
  data: CheckPoint; antrean: CatatanAntrean[]; kelola: boolean; aksiLuar: ReactNode;
  lihat: (ringkasan: RingkasanTujuan) => void; sibuk: boolean;
}) {
  const perangkat = antreanHariIni(antrean, data.tanggal);
  const daftar = [...new Set([...data.catatan.map((c) => c.outlet_id), ...perangkat.map((c) => c.outlet_id)])];
  return <Card role="region" aria-label="Di luar jadwal hari ini"
    className={"items-stretch gap-3 px-4 py-3.5 shadow-md " + gradasiKartuRingkas}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-semibold">Di luar jadwal hari ini</h2>
      {kelola && <Button variant="ghost" className="text-primary" asChild>
        <Link href="/head-office/atur-rute/"><Settings2 aria-hidden />Atur rute</Link>
      </Button>}
    </div>
    <ol role="list" aria-label="Di luar jadwal hari ini" className="grid divide-y">
      {daftar.map((id, indeks) => {
        const lokasi = data.lokasi.find((l) => l.id === id);
        const server = data.catatan.find((c) => c.outlet_id === id);
        const menunggu = !server ? perangkat.find((c) => c.outlet_id === id) : undefined;
        const nama = lokasi ? namaLokasi(lokasi) : id;
        const rincian = "di-luar-jadwal-" + indeks;
        const waktu = server?.waktu ?? (menunggu ? new Date(menunggu.waktuHP).toISOString() : undefined);
        const status = server?.status ?? "Dalam antrean";
        return <li key={id}>
          <button type="button" aria-label={nama} aria-describedby={rincian} disabled={sibuk}
            className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2 rounded-lg p-2 text-left hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
            onClick={() => lihat({ nama, batas: null, status, waktu, idCatatan: server?.id, antrean: menunggu })}>
            <span aria-hidden="true" className={"grid size-7 place-items-center rounded-full text-sm font-semibold " +
              (server ? "bg-success text-success-foreground" : "bg-muted")}>
              {server ? <Check className="size-4" /> : <WifiOff className="size-4" />}
            </span>
            <span className="min-w-0">
              <span className="font-medium wrap-anywhere">{nama}</span>
              <span id={rincian} className="block text-xs text-muted-foreground">
                {server ? "Dicatat " : "Di perangkat "}
                {waktu ? jamWib.format(new Date(waktu)) + " WIB" : "—"}
                <span className="sr-only"> · {status}</span>
              </span>
            </span>
            <StatusCheckpoint nilai={status} />
          </button>
        </li>;
      })}
    </ol>
    {aksiLuar}
  </Card>;
}

export default function LayarCheckPoint() {
  const hasil = useMuatDaftar(muat);
  const akses = useAkses();
  const kelola = akses.status === "aktif" && ["owner", "manager"].includes(akses.peran);
  const tautan = useSearchParams();
  const tabAwal = tautan.get("tab") === "pantau" ? "pantau" : "catat";
  const [tab, setTab] = useState(tabAwal);
  const [kueriTab, setKueriTab] = useState(tabAwal);
  if (kueriTab !== tabAwal) { setKueriTab(tabAwal); setTab(tabAwal); }
  const [catatLuar, setCatatLuar] = useState(false);
  const [detailTujuan, setDetailTujuan] = useState<RingkasanTujuan>();
  const data = hasil.data;
  const [akun,setAkun] = useState("");
  const [antrean,setAntrean] = useState<CatatanAntrean[]>([]);
  const [editAntrean,setEditAntrean] = useState<CatatanAntrean>();
  const [terhubung,setTerhubung] = useState(true);
  const [tujuan,setTujuan] = useState("");
  const [foto,setFoto] = useState<Blob | null>(null);
  const [alasan,setAlasan] = useState("");
  const [buktiTertahan, setBuktiTertahan] = useState<{ catatan: CatatanAntrean; judul: string }>();
  const [sebab,setSebab] = useState("");
  const [keterangan,setKeterangan] = useState("");
  const [pesan,setPesan] = useState("");
  const [galat,setGalat] = useState("");
  const [sibuk,setSibuk] = useState(false);
  const [jam,setJam] = useState(0);
  const [versiAntrean,setVersiAntrean] = useState(0);
  const mengirim = useRef(false);
  const ulangDiminta = useRef(false);
  const segarkan = useEffectEvent(hasil.segarkan);

  const akhiriKirim = useCallback(() => {
    mengirim.current=false;
    if (ulangDiminta.current) {
      ulangDiminta.current=false;
      if (navigator.onLine) setVersiAntrean((versi) => versi+1);
    }
  },[]);

  const kirim = useCallback(async (milik: string, catatan: CatatanAntrean, ulang = false) => {
    await unggahBuktiLogistik(milik,catatan.id,catatan.foto);
    const { foto: _foto, waktuHP, offline: offlineTersimpan = true, galatAturan: _galat, ...isian } = catatan;
    void _foto; void _galat;
    const offline = offlineTersimpan || catatan.jenis === "Berangkat";
    try {
      const hasil = await rpcLogistik<{ penolakan?: string }>("hrd_catat_checkpoint", {
        ...isian, offline, jam_hp:new Date(waktuHP).toISOString(), rekam_penolakan:offline ? undefined : true,
        jam_hp_kirim_ulang:ulang && !offline ? new Date().toISOString() : undefined,
      });
      if (hasil.penolakan) throw new Error(hasil.penolakan,{ cause:{ code:"P0001" } });
    } catch (e) {
      const alasan = galatAturan(e);
      if (!alasan) throw e;
      try {
        await simpanAntrean(milik,{...catatan,galatAturan:alasan});
      } catch {
        throw new Error("Perubahan antrean belum bisa disimpan di perangkat.");
      }
      return false;
    }
    await hapusAntrean(milik,catatan.id);
    return true;
  },[]);

  const ulangAntrean = useCallback(async (milik: string) => {
    if (!milik) return false;
    if (mengirim.current) { ulangDiminta.current=true; return false; }
    mengirim.current=true;
    try {
      const daftar = await bacaAntrean(milik);
      let terkirim=0;
      for (const item of daftar.sort((a,b) => a.waktuHP-b.waktuHP)) {
        if (item.galatAturan) continue;
        if (!navigator.onLine) break;
        try {
          // Jaga salinan jika halaman ditutup sebelum percobaan ulang mendapat jawaban.
          if (item.offline === false) await simpanAntrean(milik,{...item,offline:true});
          if (!navigator.onLine) break;
          if (await kirim(milik,item,true)) terkirim++;
        }
        catch (e) { setGalat(pesanLogistik(e)); }
      }
      setAntrean(await bacaAntrean(milik));
      if (terkirim) setPesan(terkirim + " CheckPoint terkirim.");
      return terkirim > 0;
    } catch { setGalat("Antrean di perangkat belum bisa dibuka."); return false; }
    finally { akhiriKirim(); }
  },[akhiriKirim,kirim]);

  useEffect(() => {
    let aktif=true;
    void db().auth.getSession().then(({data}) => {
      if (!aktif || !data.session) return;
      setAkun(data.session.user.id);
    });
    const ubah = () => setTerhubung(navigator.onLine);
    window.addEventListener("online",ubah);
    window.addEventListener("offline",ubah);
    const timer = window.setInterval(() => setJam(Date.now()),1000);
    const mulai = window.setTimeout(() => { ubah(); setJam(Date.now()); },0);
    return () => {
      aktif=false;
      window.removeEventListener("online",ubah);
      window.removeEventListener("offline",ubah);
      window.clearInterval(timer);
      window.clearTimeout(mulai);
    };
  },[]);

  useEffect(() => {
    let aktif = true;
    if (!data?.boleh_catat) return;
    const timer = window.setTimeout(() => {
      if (akun) void ulangAntrean(akun).then((terkirim) => { if (aktif && terkirim) segarkan(); });
    },0);
    return () => { aktif = false; window.clearTimeout(timer); };
  },[akun,data?.boleh_catat,terhubung,ulangAntrean,versiAntrean]);

  if (!data) return <section className={formHalaman}>
    <h1 className={judulHalaman}>Checkpoint Logistik</h1>
    {hasil.galat ? <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa /> : <GarisMemuat />}
  </section>;
  const outletRute = data.rute.outlet;
  const adaJadwal = outletRute.length > 0;
  const belumTiba = data.lokasi.filter((l) => l.id !== "00" && !data.catatan.some((c) => c.outlet_id === l.id)
    && !antrean.some((c) => c.outlet_id === l.id &&
      tanggalWib.format(c.waktuHP) === data.tanggal));
  const belumRute = outletRute.filter((id) => belumTiba.some((l) => l.id === id));
  const belumLuar = belumTiba.filter((l) => !outletRute.includes(l.id));
  const opsiTujuan = catatLuar ? belumLuar : belumRute.map((id) => belumTiba.find((l) => l.id === id)!);
  const pilihan = (opsiTujuan.some((l) => l.id === tujuan) ? tujuan : "") || opsiTujuan[0]?.id || "";
  const semuaTercatat = adaJadwal && outletRute.every((id) => data.catatan.some((c) => c.outlet_id === id));
  const tempat = data.lokasi.find((l) => l.id === pilihan);
  const batas = batasCheckPoint(data.rute,pilihan)?.slice(0,5) ?? null;
  const jamSekarang = jamWib.format(new Date(terhubung
    ? (jam ? jam + data.selisihJam : data.sekarang)
    : (jam || Date.now())));
  const waktu = statusWaktuLogistik(jamSekarang.replace(".",":"),batas);
  const luarJadwal = batas === null;
  const duplikat = data.catatan.some((c) => c.jenis === "Tiba" && c.outlet_id === pilihan) ||
    antrean.some((c) => c.jenis === "Tiba" && c.outlet_id === pilihan && tanggalWib.format(c.waktuHP) === data.tanggal);
  const kendala = duplikat ? "Checkpoint untuk lokasi ini sudah dicatat atau ada di antrean." :
    !tempat ? "Pilih outlet tujuan." : !akun ? "Tunggu akun siap." :
      !foto ? "Ambil foto bukti terlebih dahulu." :
        luarJadwal && !keterangan.trim() ? "Isi keterangan untuk tujuan di luar jadwal." :
          waktu === "Telat" && !sebab ? "Pilih penyebab keterlambatan." : "";
  function kosongkanIsian() {
    setFoto(null); setTujuan(""); setAlasan(""); setSebab(""); setKeterangan(""); setCatatLuar(false);
  }
  function pilihTujuan(id: string) {
    if (id === pilihan) return;
    kosongkanIsian();
    setCatatLuar(!outletRute.includes(id));
    setTujuan(id);
  }
  const aksiLuar = !!belumLuar.length && tab === "catat" && data.boleh_catat && !catatLuar &&
    <TombolAksi aksi="tambah" disabled={sibuk} onClick={() => pilihTujuan(belumLuar[0].id)}>Catat di luar jadwal</TombolAksi>;
  async function simpan() {
    if (!foto || !akun || !tempat || kendala || mengirim.current || sibuk) return;
    const waktuHP = Date.now();
    setSibuk(true);
    setGalat(""); setPesan("");
    const posisi = await bacaLokasiLogistik();
    const catatan: CatatanAntrean = { id:crypto.randomUUID(), foto, waktuHP, offline:!navigator.onLine,
      jenis:"Tiba", outlet_id:pilihan, lintang:posisi?.lintang ?? null,bujur:posisi?.bujur ?? null,akurasi:posisi?.akurasi ?? null,
      alasan_lokasi:"",penyebab_telat:sebab,keterangan };
    if (!posisi || jarakMeterLogistik(posisi,tempat) > tempat.radius_meter) {
      setBuktiTertahan({ catatan, judul: posisi ? "Di luar radius" : "Lokasi tidak terbaca" });
      setSibuk(false);
      return;
    }
    await kirimLangsung(catatan);
  }
  async function kirimLangsung(catatan: CatatanAntrean) {
    if (mengirim.current) { setSibuk(false); return; }
    setSibuk(true); setGalat(""); setPesan("");
    mengirim.current=true;
    try {
      // Bila kiriman terputus sebelum ada respons, salinan di perangkat masuk pemeriksaan.
      await simpanAntrean(akun,{...catatan,offline:true});
      if (navigator.onLine) {
        if (await kirim(akun,catatan)) {
          setPesan("CheckPoint tersimpan."); hasil.segarkan();
        }
      } else setPesan("CheckPoint tersimpan di antrean perangkat.");
      kosongkanIsian();
    } catch (e) { setGalat(pesanLogistik(e)); }
    finally {
      try { setAntrean(await bacaAntrean(akun)); }
      catch { setGalat("Antrean di perangkat belum bisa dibuka."); }
      akhiriKirim(); setSibuk(false);
    }
  }

  return <section className={formHalaman}>
    <header><h1 className={judulHalaman}>Checkpoint Logistik</h1>
      <p className="text-sm text-muted-foreground">{judulTanggalWib.format(new Date(data.tanggal + "T00:00:00+07:00"))} · Jam {terhubung ? "server" : "perangkat"} {jamSekarang.replace(":", ".")} WIB</p>
    </header>
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList variant="line" aria-label="Checkpoint Logistik">
        <TabsTrigger value="catat">Catat</TabsTrigger><TabsTrigger value="pantau">Pantau</TabsTrigger>
      </TabsList>
    </Tabs>
    {!terhubung && <p className="rounded-lg bg-warning p-3 text-warning-foreground">Offline · catatan akan masuk antrean perangkat.</p>}
    {pesan && <p role="status" className="rounded-lg bg-success p-3 text-success-foreground">{pesan}</p>}
    {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galat}</p>}
    {tab === "catat" && antrean.length > 0 && <section className={kartuIsian}>
      <h2 className="font-semibold">
        {antrean.some((item) => item.offline === false) ? "Antrian data masuk ke sistem (Online)" : "Antrean offline"} · {antrean.length}
      </h2>
      <p className="text-sm text-muted-foreground">Dikirim saat terhubung. Catatan berlaku maksimal 3 hari.</p>
      <ul className="grid gap-2">
        {antrean.map((item) => {
          const lokasi = data.lokasi.find((l) => l.id === item.outlet_id);
          return <li key={item.id} className="grid gap-2 text-sm">
            <div>{item.jenis === "Tiba" ? "Tiba · " + (lokasi ? namaLokasi(lokasi) : item.outlet_id) : "Catatan rute lama"}
              {item.galatAturan && <p className="text-warning-foreground">{item.galatAturan}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
            {item.galatAturan && <TombolAksi aksi="ubah" disabled={sibuk} onClick={() => setEditAntrean(item)}>Ubah keterangan</TombolAksi>}
            <TombolAksi aksi="batal" disabled={sibuk} onClick={async () => {
              if (mengirim.current) return;
              mengirim.current=true;
              try { await hapusAntrean(akun,item.id); setAntrean(await bacaAntrean(akun)); }
              catch { setGalat("Catatan antrean belum bisa dihapus."); }
              finally { akhiriKirim(); }
            }}>Buang dari antrean</TombolAksi>
            </div>
          </li>;
        })}
      </ul>
      <TombolAksi aksi="simpan" disabled={!terhubung || sibuk || antrean.every((item) => !!item.galatAturan)} onClick={async () => {
        setGalat(""); setSibuk(true);
        try { await ulangAntrean(akun); hasil.segarkan(); } finally { setSibuk(false); }
      }}>Kirim antrean</TombolAksi>
    </section>}
    {editAntrean && <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) setEditAntrean(undefined); }}>
      <DialogContent showCloseButton={false}>
        <DialogHeader><DialogTitle>Ubah keterangan CheckPoint</DialogTitle>
          <DialogDescription>{editAntrean.galatAturan}</DialogDescription></DialogHeader>
        <label className="grid gap-1 text-sm">Alasan lokasi
          <Textarea maxLength={500} value={editAntrean.alasan_lokasi} disabled={sibuk}
            onChange={(e) => setEditAntrean({...editAntrean,alasan_lokasi:e.target.value})} />
        </label>
        <Pilihan label="Penyebab keterlambatan" value={editAntrean.penyebab_telat} disabled={sibuk}
          ubah={(nilai) => setEditAntrean({...editAntrean,penyebab_telat:nilai})}
          opsi={pilihanSebab.map((label) => ({ label,value:label }))} />
        <label className="grid gap-1 text-sm">Keterangan
          <Textarea maxLength={500} value={editAntrean.keterangan} disabled={sibuk}
            onChange={(e) => setEditAntrean({...editAntrean,keterangan:e.target.value})} />
        </label>
        <DialogFooter>
          <TombolAksi aksi="batal" disabled={sibuk} onClick={() => setEditAntrean(undefined)}>Batal</TombolAksi>
          <TombolAksi aksi="simpan" utama disabled={sibuk} onClick={async () => {
            if (mengirim.current) return;
            setSibuk(true); setGalat(""); mengirim.current=true;
            try {
              await simpanAntrean(akun,{...editAntrean,galatAturan:undefined});
              setAntrean(await bacaAntrean(akun));
              setEditAntrean(undefined);
              if (navigator.onLine) ulangDiminta.current=true;
            } catch { setGalat("Keterangan antrean belum bisa disimpan."); }
            finally { akhiriKirim(); setSibuk(false); }
          }}>Simpan</TombolAksi>
        </DialogFooter>
      </DialogContent>
    </Dialog>}
    <section className="grid min-w-0 gap-3" aria-label="Antar ke outlet">
      <h2 className="font-semibold">{tab === "pantau" ? "Antar ke outlet hari ini" : "Antar ke outlet"}</h2>
      <div className={"grid min-w-0 items-start gap-4" + (tab === "catat" && data.boleh_catat ? " lg:grid-cols-2" : "")}>
        {!adaJadwal && data.catatan.length === 0 && antreanHariIni(antrean, data.tanggal).length === 0 &&
          <Card className="items-center gap-2 p-6 text-center lg:col-span-full">
            <CalendarOff aria-hidden className="size-8 text-primary" /><h3 className="font-semibold">Tidak ada jadwal antar hari ini</h3>
            <p className="text-sm text-muted-foreground">{data.rute.pengecualian
              ? "Jadwal khusus: " + data.rute.pengecualian + (data.alasan_jadwal ? " · " + data.alasan_jadwal : "")
              : "Hari ini bukan hari Jadwal Reguler."}</p>
            <p className="text-sm">Jadwal berikutnya: {data.jadwal_berikutnya
              ? formatTanggal(data.jadwal_berikutnya.tanggal) + " · " + data.jadwal_berikutnya.jumlah + " outlet" : "Belum ada jadwal"}</p>
            <div className="flex flex-wrap justify-center gap-2">
              {aksiLuar}
              {kelola && <Button asChild variant="outline"><Link href="/head-office/atur-rute/">Atur rute</Link></Button>}
            </div>
          </Card>}
        {adaJadwal && <RuteHariIni data={data} antrean={antrean} kelola={kelola} aktif={tab === "catat" ? pilihan : ""}
          pilih={tab === "catat" && data.boleh_catat ? pilihTujuan : undefined} lihat={setDetailTujuan} sibuk={sibuk} />}
        {!adaJadwal && (data.catatan.length > 0 || antreanHariIni(antrean, data.tanggal).length > 0) &&
          <DiLuarJadwalHariIni data={data} antrean={antrean} kelola={kelola} aksiLuar={aksiLuar}
            lihat={setDetailTujuan} sibuk={sibuk} />}
        {tab === "catat" && data.boleh_catat && !pilihan && adaJadwal && <section className={kartuIsian + " max-lg:order-first"}>
          <h3 className="font-semibold">{semuaTercatat ? "Semua outlet sudah dicatat" : "Menunggu antrean"}</h3>
          <p className="text-sm text-muted-foreground">{semuaTercatat ? "Lihat status tiap tujuan pada daftar rute." :
            "Tujuan yang masih dalam antrean belum tercatat di server."}</p>
          {aksiLuar}
        </section>}
        {tab === "catat" && data.boleh_catat && !!pilihan && <section className={kartuIsian + " min-w-0 max-lg:order-first"}>
          <h3 className="font-semibold">{luarJadwal ? "Catat di luar jadwal" : "Catat tiba"}</h3>
          <div className="grid gap-1">
            <label htmlFor="checkpoint-outlet" className="text-sm font-medium">Outlet tujuan</label>
            <Pilihan id="checkpoint-outlet" label="Outlet tujuan" value={pilihan} ubah={pilihTujuan} disabled={sibuk}
              opsi={opsiTujuan.map((l) => ({ value:l.id,label:namaLokasi(l) }))} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-2 text-sm"><Clock className="size-4" aria-hidden />
              {luarJadwal ? "Di luar jadwal" : "Batas tiba " + pendek(batas) + " WIB"}</p>
            {luarJadwal ? <StatusCheckpoint nilai="Perlu dicek" /> : waktu === "Telat"
              ? <StatusCheckpoint nilai="Telat" /> : <Status nilai="Dalam waktu" />}
          </div>
          <BuktiLogistik label="Foto tiba" foto={foto} aturFoto={setFoto}
            galat={setGalat} sibuk={sibuk} />
          {(waktu === "Telat" || !terhubung) && <Pilihan label="Penyebab keterlambatan" value={sebab} ubah={setSebab}
            disabled={sibuk} placeholder="Pilih penyebab" opsi={pilihanSebab.map((label) => ({ label,value:label }))} />}
          <label className="grid gap-1 text-sm">{luarJadwal ? "Keterangan (wajib)" : "Keterangan (tidak wajib)"}
            <Textarea maxLength={500} value={keterangan} disabled={sibuk} onChange={(e) => setKeterangan(e.target.value)} /></label>
          <p className="text-sm text-muted-foreground">{kendala || "Lokasi diambil otomatis saat dikirim."}</p>
          <TombolAksi aksi="simpan" utama disabled={sibuk || !!kendala} onClick={() => void simpan()}>
            {!terhubung ? "Simpan di perangkat" : "Catat tiba"}
          </TombolAksi>
          {adaJadwal && aksiLuar}
          {catatLuar && <TombolAksi aksi="batal" disabled={sibuk} onClick={kosongkanIsian}>Batal</TombolAksi>}
        </section>}
      </div>
    </section>
    {detailTujuan && <DialogTujuan tujuan={detailTujuan} tutup={() => setDetailTujuan(undefined)} />}
    <DaftarAmbilBarang key={tab} catat={tab === "catat"} fokus={tautan.get("ambil") ?? undefined} />
    {buktiTertahan && <Dialog open onOpenChange={(buka) => { if (!buka) { setAlasan(""); setBuktiTertahan(undefined); } }}>
      <DialogContent showCloseButton={false}>
        <DialogHeader><DialogTitle>{buktiTertahan.judul}</DialogTitle>
          <DialogDescription>Isi alasan untuk mengirim catatan dengan status Perlu dicek.</DialogDescription></DialogHeader>
        <label className="grid gap-1 text-sm">Alasan lokasi
          <Textarea maxLength={500} value={alasan} onChange={(e) => setAlasan(e.target.value)} />
        </label>
        <DialogFooter>
          <TombolAksi aksi="batal" onClick={() => { setAlasan(""); setBuktiTertahan(undefined); }}>Batal</TombolAksi>
          <TombolAksi aksi="kirim" utama disabled={!alasan.trim()} onClick={() => {
            setBuktiTertahan(undefined);
            void kirimLangsung({ ...buktiTertahan.catatan, alasan_lokasi: alasan.trim() });
          }}>Kirim</TombolAksi>
        </DialogFooter>
      </DialogContent>
    </Dialog>}
  </section>;
}
