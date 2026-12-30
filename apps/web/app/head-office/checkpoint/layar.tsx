"use client";

import { useCallback, useEffect, useEffectEvent, useId, useMemo, useRef, useState } from "react";
import { db } from "@ssn/db";
import { formatNumber } from "@ssn/domain";
import { Textarea } from "../../gaya/b/_ui/textarea";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarOff, Check, Clock, Settings2, Truck, WifiOff } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@ssn/ui/components/tabs";
import { Card } from "../../gaya/b/_ui/card";
import { Button } from "@ssn/ui/components/button";
import { gradasiKartuRingkas, KartuRingkasHariIni } from "../../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { useAkses } from "../../masuk/sesi";
import { alamatPengantaranBarang } from "../../gaya/workspaces";
import { kartuIsian, latarIsian } from "../../central-kitchen/_bersama/kartu-catatan";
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
import { angkaLogistik, jamLogistik, jumlahLogistik, PopupLogistik, TombolSisaBarang, type BarangLogistik } from "./popup";

type Lokasi = TitikLogistik & { id: string; nama: string; radius_meter: number };
type Catatan = { id: string; jenis: "Tiba"; outlet_id: string; waktu: string; urutan: number | null;
  batas: string | null; status: string; status_waktu: string };
type DokumenJalan = {
  id: string;
  po_id: string | null;
  po_outlet_id?: string | null;
  kirim_mutasi_id?: string | null;
  faktur_id: string | null;
  nomor: string;
  outlet_id: string;
  supplier: string | null;
  tanggal: string | null;
  status: string;
  alasan_belum_serah: string | null;
  barang: BarangLogistik[];
};
type DokumenDitolak = { id: string; nomor: string | null; alasan: string };
type CheckPoint = { sekarang: string; tanggal: string; boleh_catat: boolean; rute: RuteLogistik & { pengecualian?: string };
  lokasi: Lokasi[]; catatan: Catatan[]; selisihJam: number;
  dokumen_jalan?: DokumenJalan[];
  jadwal_berikutnya?: { tanggal: string; jumlah: number } | null; alasan_jadwal?: string | null };
type DrafTiba = { foto: Blob | null; sebab: string; keterangan: string };
type FormTiba = { awal: string; luar: boolean };

const isianKosong: DrafTiba = { foto: null, sebab: "", keterangan: "" };
const pilihanSebab = ["Barang belum siap","Kendaraan","Lalu lintas","Supplier","Lainnya"];
const pilihanAlasanDokumen = ["Tertinggal di kendaraan", "Diantar menyusul", "Penerima belum ada", "Lainnya"];
function galatAturan(e: unknown) {
  return e instanceof Error && e.cause && typeof e.cause === "object" && "code" in e.cause && e.cause.code === "P0001"
    ? e.message : undefined;
}
const judulTanggalWib = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta", weekday: "long", day: "numeric", month: "short", year: "numeric",
});
const pendek = (j: string | null) => j?.slice(0,5).replace(":",".") ?? "—";
const tanggalWib = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta", dateStyle: "short" });
const namaLokasi = (l: Lokasi) => l.id === "00" ? l.nama : l.id + "-" + l.nama;
const antreanHariIni = (antrean: CatatanAntrean[], tanggal: string) =>
  antrean.filter((c) => c.jenis === "Tiba" && tanggalWib.format(c.waktuHP) === tanggal);
const ringkasDitolak = (ditolak: DokumenDitolak[]) =>
  ditolak.map((d) => (d.nomor ?? d.id) + ": " + d.alasan).join("; ");
const muat = async () => {
  const hasil = await rpcLogistik<Omit<CheckPoint,"selisihJam">>("hrd_checkpoint_hari");
  return { ...hasil, selisihJam: Date.parse(hasil.sekarang)-Date.now() };
};

function DaftarTujuan({ judul, data, antrean, aktif, pilih, lihat, sibuk, infoDokumen }: {
  judul: string; data: CheckPoint; antrean: CatatanAntrean[]; aktif?: string;
  pilih?: (id: string, pemicu: HTMLElement) => void;
  lihat: (ringkasan: RingkasanTujuan, pemicu: HTMLElement) => void;
  sibuk: boolean;
  infoDokumen: Record<string, number>;
}) {
  const terjadwal = data.rute.outlet.length > 0;
  const outlet = [...new Set([...data.rute.outlet, ...data.catatan.map((c) => c.outlet_id), ...antrean.map((c) => c.outlet_id)])];
  return <ol role="list" aria-label={judul} className="grid divide-y">
    {outlet.map((id, indeks) => {
      const lokasi = data.lokasi.find((l) => l.id === id);
      const nama = lokasi ? namaLokasi(lokasi) : id;
      const batas = batasCheckPoint(data.rute, id);
      const server = data.catatan.find((c) => c.outlet_id === id);
      const lokal = antrean.filter((c) => c.outlet_id === id);
      const jumlahDokumen = infoDokumen[id] ?? 0;
      const baris: RingkasanTujuan[] = lokal.map((c) => ({
        nama, batas, status: "Dalam antrean", waktu: new Date(c.waktuHP).toISOString(), antrean: c,
      }));
      if (server) baris.unshift({ nama, batas: server.batas, status: server.status, waktu: server.waktu, idCatatan: server.id });
      if (!baris.length) baris.push({ nama, batas, status: "Belum dicatat" });
      const dapatDipilih = !server && !lokal.length && !!pilih && !!lokasi;
      const terpilih = dapatDipilih && aktif === id;
      return <li key={id}>
        {baris.map((tujuan, urutan) => {
          const rincian = "checkpoint-tujuan-" + indeks + "-" + urutan;
          const catat = !!tujuan.idCatatan;
          const waktu = tujuan.waktu && (catat ? "Dicatat " : "Di perangkat ") + jamLogistik.format(new Date(tujuan.waktu));
          return <button key={tujuan.idCatatan ?? tujuan.antrean?.id ?? id} type="button"
            aria-label={nama} aria-describedby={rincian} aria-current={terpilih || undefined}
            disabled={sibuk && (!terjadwal || dapatDipilih)}
            className={"grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2 rounded-lg p-2 text-left " +
              "hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 " +
              (terpilih ? "bg-primary/10 ring-1 ring-inset ring-primary/30" : "")}
            onClick={(e) => dapatDipilih ? pilih(id, e.currentTarget) : lihat(tujuan, e.currentTarget)}>
            <span aria-hidden="true" className={"grid size-7 place-items-center rounded-full text-sm font-semibold " +
              (catat ? "bg-success text-success-foreground" : terpilih ? "bg-primary text-primary-foreground" : "bg-muted")}>
              {catat ? <Check className="size-4" /> : tujuan.antrean ? <WifiOff className="size-4" /> : indeks + 1}
            </span>
            <span className="min-w-0">
              <span className="font-medium wrap-anywhere">{nama}</span>
              <span id={rincian} className="block text-xs text-muted-foreground">
                {terjadwal ? <>
                  {tujuan.batas ? "Batas tiba " + pendek(tujuan.batas) : "Di luar jadwal"}
                  {waktu && " · " + waktu}
                </> : waktu && waktu + " WIB"}
                {dapatDipilih && jumlahDokumen > 0 && " · " + angkaLogistik.format(jumlahDokumen) + " dokumen"}
                <span className="sr-only"> · {tujuan.status}</span>
              </span>
            </span>
            <StatusCheckpoint nilai={tujuan.status} />
          </button>;
        })}
      </li>;
    })}
  </ol>;
}

function AturRute() {
  return <Button variant="ghost" className="text-primary" asChild>
    <Link href="/head-office/atur-rute/"><Settings2 aria-hidden />Atur rute</Link>
  </Button>;
}

function RuteHariIni({ data, kelola, ...daftar }: Omit<Parameters<typeof DaftarTujuan>[0], "judul"> & { kelola: boolean }) {
  const tercatat = data.rute.outlet.filter((id) => data.catatan.some((c) => c.jenis === "Tiba" && c.outlet_id === id)).length;
  return <KartuRingkasHariIni kunci="checkpoint-rute" judul="Rute hari ini" ikon={<Truck />}
    nilai={tercatat} formatNilai={(nilai) => formatNumber(nilai) + " dari " + formatNumber(data.rute.outlet.length)} satuan="outlet tercatat"
    segmen={[{ label: "Tercatat", jumlah: tercatat, warna: "success" },
      { label: "Belum tercatat", jumlah: data.rute.outlet.length - tercatat, warna: "muted" }]}
    aksi={kelola ? <AturRute /> : undefined} selaluTerbuka>
    <DaftarTujuan judul="Rute hari ini" data={data} {...daftar} />
  </KartuRingkasHariIni>;
}

function DiLuarJadwalHariIni({ kelola, ...daftar }:
  Omit<Parameters<typeof DaftarTujuan>[0], "judul" | "aktif" | "pilih"> & { kelola: boolean }) {
  return <Card role="region" aria-label="Di luar jadwal hari ini"
    className={"items-stretch gap-3 px-4 py-3.5 shadow-md " + gradasiKartuRingkas}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-semibold">Di luar jadwal hari ini</h2>
      {kelola && <AturRute />}
    </div>
    <DaftarTujuan judul="Di luar jadwal hari ini" {...daftar} />
  </Card>;
}

function KartuDokumenTiba({ dokumen, dicentang, centang, alasan, ubahAlasan, sibuk }: {
  dokumen: DokumenJalan;
  dicentang: boolean;
  centang: (v: boolean) => void;
  alasan: string;
  ubahAlasan: (v: string) => void;
  sibuk: boolean;
}) {
  const [semua, setSemua] = useState(false);
  const id = useId();
  const barang = dokumen.barang ?? [];
  return <div role="group" aria-label={dokumen.nomor}
    className={"grid min-w-0 gap-2 rounded-lg border bg-card p-3 text-sm " +
      (dicentang ? "border-primary" : "border-foreground/15")}>
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-foreground"
        checked={dicentang} disabled={sibuk} onChange={(e) => centang(e.target.checked)} />
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="font-semibold wrap-anywhere">{dokumen.nomor}{dokumen.supplier ? " · " + dokumen.supplier : ""}</span>
        <span className="text-muted-foreground">{angkaLogistik.format(barang.length)} barang</span>
      </span>
    </label>
    {barang.length > 0 && <ul id={id} aria-label={"Barang " + dokumen.nomor} className="grid divide-y border-t sm:ms-7">
      {(semua ? barang : barang.slice(0, 3)).map((item, indeks) => <li key={item.nama + "-" + indeks}
        className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 py-1.5">
        <span className="min-w-0 wrap-anywhere">{item.nama}</span>
        <span className="text-right font-medium whitespace-nowrap tabular-nums">{jumlahLogistik(item.jumlah)} {item.satuan}</span>
      </li>)}
    </ul>}
    <TombolSisaBarang sisa={barang.length - 3} buka={semua} ubah={setSemua} kendali={id} className="sm:ms-7" />
    {!dicentang && <Pilihan label={"Alasan belum diserahkan " + dokumen.nomor} placeholder="Alasan belum diserahkan"
      value={alasan} ubah={ubahAlasan} disabled={sibuk}
      opsi={pilihanAlasanDokumen.map((label) => ({ label, value: label }))} />}
  </div>;
}

function PopupTiba({ data, awal, luar, opsiRute, opsiLuar, antrean, akun, terhubung, jamSekarang, sibuk, antreanSibuk, fokus, tutup, simpan }: {
  data: CheckPoint;
  awal: string;
  luar: boolean;
  opsiRute: Lokasi[];
  opsiLuar: Lokasi[];
  antrean: CatatanAntrean[];
  akun: string;
  terhubung: boolean;
  jamSekarang: string;
  sibuk: boolean;
  antreanSibuk: boolean;
  fokus: HTMLElement | null;
  tutup: () => void;
  simpan: (catatan: CatatanAntrean, dariTahapLokasi: boolean) => Promise<string | undefined>;
}) {
  const opsi = luar ? opsiLuar : opsiRute;
  const [pilihan, setPilihan] = useState(awal);
  const [draf, setDraf] = useState<Record<string, DrafTiba>>({});
  const [centang, setCentang] = useState<Record<string, boolean>>({});
  const [alasanDok, setAlasanDok] = useState<Record<string, string>>({});
  const [tertahan, setTertahan] = useState<{ catatan: CatatanAntrean; judul: string }>();
  const [alasanLokasi, setAlasanLokasi] = useState("");
  const [galatLokal, setGalatLokal] = useState("");
  const [membacaGps, setMembacaGps] = useState(false);

  const lokasi = opsi.find((l) => l.id === pilihan) ?? opsi[0];
  const idTujuan = lokasi?.id ?? "";
  const isian = draf[idTujuan] ?? isianKosong;
  const ubah = (nilai: Partial<DrafTiba>) => setDraf((lama) => ({
    ...lama,
    [idTujuan]: { ...(lama[idTujuan] ?? isianKosong), ...nilai },
  }));
  const antreDiserahkan = useMemo(() => new Set(
    antrean.flatMap((a) => (a.dokumen ?? []).filter((d) => d.diserahkan).map((d) => d.id)),
  ), [antrean]);
  const dokumen = useMemo(() =>
    (data.dokumen_jalan ?? []).filter((d) => d.outlet_id === idTujuan && !antreDiserahkan.has(d.id)),
  [antreDiserahkan, data.dokumen_jalan, idTujuan]);
  const jumlahCentang = dokumen.filter((d) => centang[d.id]).length;
  const semuaDicentang = dokumen.length > 0 && jumlahCentang === dokumen.length;
  const batas = batasCheckPoint(data.rute, idTujuan)?.slice(0, 5) ?? null;
  const luarJadwal = batas === null;
  const waktu = statusWaktuLogistik(jamSekarang.replace(".", ":"), batas);
  const duplikat = data.catatan.some((c) => c.jenis === "Tiba" && c.outlet_id === idTujuan) ||
    antrean.some((c) => c.jenis === "Tiba" && c.outlet_id === idTujuan && tanggalWib.format(c.waktuHP) === data.tanggal);
  const kendala = duplikat ? "Checkpoint untuk lokasi ini sudah dicatat atau ada di antrean." :
    !lokasi ? "Pilih outlet tujuan." :
      !akun ? "Tunggu akun siap." :
        !isian.foto ? "Ambil foto bukti terlebih dahulu." :
          luarJadwal && !isian.keterangan.trim() ? "Isi keterangan untuk tujuan di luar jadwal." :
            waktu === "Telat" && !isian.sebab ? "Pilih penyebab keterlambatan." :
              dokumen.some((d) => !centang[d.id] && !alasanDok[d.id]) ? "Centang dokumen yang diserahkan, atau pilih alasan belum diserahkan." : "";
  const berubah = Object.values(draf).some((d) => !!d.foto || !!d.sebab || !!d.keterangan.trim()) ||
    Object.values(centang).some(Boolean) ||
    Object.values(alasanDok).some(Boolean) ||
    !!alasanLokasi.trim();

  async function kirim() {
    if (tertahan) {
      if (!alasanLokasi.trim() || sibuk || antreanSibuk) return;
      setGalatLokal("");
      const galatSimpan = await simpan({ ...tertahan.catatan, alasan_lokasi: alasanLokasi.trim() }, true);
      if (galatSimpan) setGalatLokal(galatSimpan);
      return;
    }
    if (!lokasi || !isian.foto || !akun || kendala || sibuk || membacaGps) return;
    if (antreanSibuk) {
      setGalatLokal("Antrean perangkat sedang dikirim. Coba lagi sebentar.");
      return;
    }
    setGalatLokal("");
    setMembacaGps(true);
    const posisi = await bacaLokasiLogistik();
    setMembacaGps(false);
    const catatan: CatatanAntrean = {
      id: crypto.randomUUID(),
      foto: isian.foto,
      waktuHP: Date.now(),
      offline: !navigator.onLine,
      jenis: "Tiba",
      outlet_id: idTujuan,
      lintang: posisi?.lintang ?? null,
      bujur: posisi?.bujur ?? null,
      akurasi: posisi?.akurasi ?? null,
      alasan_lokasi: "",
      penyebab_telat: isian.sebab,
      keterangan: isian.keterangan,
      dokumen: dokumen.map((d) => ({
        id: d.id,
        diserahkan: !!centang[d.id],
        alasan: centang[d.id] ? undefined : alasanDok[d.id],
      })),
    };
    if (!posisi || jarakMeterLogistik(posisi, lokasi) > lokasi.radius_meter) {
      setTertahan({ catatan, judul: posisi ? "Di luar radius" : "Lokasi tidak terbaca" });
      return;
    }
    const galatSimpan = await simpan(catatan, false);
    if (galatSimpan) setGalatLokal(galatSimpan);
  }

  const sibukPopup = sibuk || membacaGps;
  return <PopupLogistik
    judul={luar ? "Catat di luar jadwal" : "Catat tiba"}
    keterangan={(lokasi ? namaLokasi(lokasi) : "Pilih tujuan") + " · jam " + jamSekarang.replace(":", ".") + " WIB"}
    berubah={berubah}
    sibuk={sibukPopup}
    fokus={fokus}
    tutup={tutup}
    kaki={(batalkan) => <>
      {tertahan
        ? <TombolAksi aksi="batal" disabled={sibukPopup} onClick={() => setTertahan(undefined)}>Kembali</TombolAksi>
        : <TombolAksi aksi="batal" disabled={sibukPopup} onClick={batalkan}>Batal</TombolAksi>}
      <TombolAksi
        aksi="simpan"
        utama
        disabled={sibukPopup || antreanSibuk || (tertahan ? !alasanLokasi.trim() : !!kendala)}
        onClick={() => void kirim()}
      >
        {membacaGps ? "Membaca lokasi…" : tertahan ? "Kirim" : !terhubung ? "Simpan di perangkat" : "Catat tiba"}
      </TombolAksi>
    </>}
  >
    {tertahan ? <>
      <p className="rounded-lg bg-warning p-3 text-sm text-warning-foreground">
        {tertahan.judul}. Isi alasan untuk mengirim catatan dengan status Perlu dicek.
      </p>
      <label className="grid gap-1 text-sm">Alasan lokasi (wajib)
        <Textarea maxLength={500} placeholder="Contoh: Lokasi perangkat tidak akurat…" value={alasanLokasi} disabled={sibukPopup} onChange={(e) => setAlasanLokasi(e.target.value)} />
      </label>
    </> : <>
      {!terhubung && <p className="rounded-lg bg-warning p-3 text-sm text-warning-foreground">
        Offline · catatan dan centang masuk antrean perangkat, lalu terkirim bersama.
      </p>}
      <div className="grid gap-1">
        <label htmlFor="checkpoint-outlet" className="text-sm font-medium">Outlet tujuan</label>
        <Pilihan cari id="checkpoint-outlet" label="Outlet tujuan" value={idTujuan} ubah={setPilihan} disabled={sibukPopup}
          opsi={opsi.map((l) => ({ value: l.id, label: namaLokasi(l) }))} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-2 text-sm"><Clock className="size-4" aria-hidden />
          {luarJadwal ? "Di luar jadwal" : "Batas tiba " + pendek(batas) + " WIB"}</p>
        {luarJadwal ? <StatusCheckpoint nilai="Perlu dicek" /> : waktu === "Telat"
          ? <StatusCheckpoint nilai="Telat" /> : <Status nilai="Dalam waktu" />}
      </div>
      <BuktiLogistik key={idTujuan} label="Foto tiba" foto={isian.foto} aturFoto={(foto) => ubah({ foto })}
        galat={setGalatLokal} sibuk={sibukPopup} />
      {(waktu === "Telat" || !terhubung) && <Pilihan label="Penyebab keterlambatan" value={isian.sebab}
        ubah={(sebab) => ubah({ sebab })} disabled={sibukPopup} placeholder="Pilih penyebab"
        opsi={pilihanSebab.map((label) => ({ label, value: label }))} />}
      {dokumen.length > 0 && <fieldset className="grid min-w-0 gap-2">
        <legend className="mb-1 text-sm font-semibold">Dokumen Dalam perjalanan · {angkaLogistik.format(dokumen.length)}</legend>
        <p className="text-sm text-muted-foreground">Centang yang diserahkan. Satu foto tiba berlaku untuk semuanya.</p>
        {dokumen.length > 1 && <div className="flex flex-wrap items-center justify-between gap-2">
          <p aria-live="polite" className="text-sm font-medium">
            {angkaLogistik.format(jumlahCentang)} dari {angkaLogistik.format(dokumen.length)} dicentang
          </p>
          <Button type="button" variant="outline" size="sm" disabled={sibukPopup}
            onClick={() => setCentang((lama) => ({ ...lama, ...Object.fromEntries(dokumen.map((d) => [d.id, !semuaDicentang])) }))}>
            {semuaDicentang ? "Hapus centang" : "Centang semua"}
          </Button>
        </div>}
        {dokumen.map((dok) => <KartuDokumenTiba key={dok.id} dokumen={dok}
          dicentang={!!centang[dok.id]}
          centang={(v) => setCentang((lama) => ({ ...lama, [dok.id]: v }))}
          alasan={alasanDok[dok.id] ?? ""}
          ubahAlasan={(v) => setAlasanDok((lama) => ({ ...lama, [dok.id]: v }))}
          sibuk={sibukPopup} />)}
      </fieldset>}
      <label className="grid gap-1 text-sm">{luarJadwal ? "Keterangan (wajib)" : "Keterangan (tidak wajib)"}
        <Textarea className={latarIsian} maxLength={500} placeholder="Contoh: Barang diterima dalam kondisi baik…" value={isian.keterangan} disabled={sibukPopup}
          onChange={(e) => ubah({ keterangan: e.target.value })} />
      </label>
      <p className="text-sm text-muted-foreground" aria-live="polite">{kendala || "Lokasi diambil otomatis saat dikirim."}</p>
    </>}
    {galatLokal && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galatLokal}</p>}
  </PopupLogistik>;
}

export default function LayarCheckPoint() {
  const hasil = useMuatDaftar(muat);
  const akses = useAkses();
  const kelola = akses.status === "aktif" && ["owner", "manager"].includes(akses.peran);
  const router = useRouter();
  const tautan = useSearchParams();
  const tabAwal = kelola && tautan.get("tab") === "pantau" ? "pantau" : "catat";
  const [tab, setTab] = useState(tabAwal);
  const [kueriTab, setKueriTab] = useState(tabAwal);
  if (kueriTab !== tabAwal) { setKueriTab(tabAwal); setTab(tabAwal); }
  const tabAktif = kelola ? tab : "catat";
  const [formTiba, setFormTiba] = useState<FormTiba>();
  const [detailTujuan, setDetailTujuan] = useState<RingkasanTujuan>();
  const data = hasil.data;
  const [akun,setAkun] = useState("");
  const [antrean,setAntrean] = useState<CatatanAntrean[]>([]);
  const [editAntrean,setEditAntrean] = useState<CatatanAntrean>();
  const [terhubung,setTerhubung] = useState(true);
  const [pesan,setPesan] = useState("");
  const [galat,setGalat] = useState("");
  const [sibuk,setSibuk] = useState(false);
  const [antreanSibuk,setAntreanSibuk] = useState(false);
  const [jam,setJam] = useState(0);
  const [versiAntrean,setVersiAntrean] = useState(0);
  const mengirim = useRef(false);
  const ulangDiminta = useRef(false);
  const jadwalkanAntrean = useRef<() => void>(null);
  const [fokus, setFokus] = useState<HTMLElement | null>(null);
  const segarkan = useEffectEvent((milik: string) => {
    if (milik === akun) hasil.segarkan();
  });

  const idAmbilLama = tautan.get("ambil");
  useEffect(() => {
    if (idAmbilLama) router.replace(alamatPengantaranBarang + "?id=" + encodeURIComponent(idAmbilLama));
  }, [idAmbilLama, router]);

  const mulaiKirim = useCallback(() => {
    if (mengirim.current) return false;
    mengirim.current = true;
    setAntreanSibuk(true);
    return true;
  },[]);
  const akhiriKirim = useCallback(() => {
    mengirim.current = false;
    setAntreanSibuk(false);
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
      const hasil = await rpcLogistik<{ penolakan?: string; dokumen_ditolak?: DokumenDitolak[] }>("hrd_catat_checkpoint", {
        ...isian, offline, jam_hp:new Date(waktuHP).toISOString(), rekam_penolakan:offline ? undefined : true,
        jam_hp_kirim_ulang:ulang && !offline ? new Date().toISOString() : undefined,
      });
      if (hasil.penolakan) throw new Error(hasil.penolakan,{ cause:{ code:"P0001" } });
      await hapusAntrean(milik,catatan.id);
      return { tersimpan: true, ditolak: hasil.dokumen_ditolak ?? [] };
    } catch (e) {
      const alasan = galatAturan(e);
      if (!alasan) throw e;
      try {
        await simpanAntrean(milik,{...catatan,galatAturan:alasan});
      } catch {
        throw new Error("Perubahan antrean belum bisa disimpan di perangkat.");
      }
      return { tersimpan: false, ditolak: [] as DokumenDitolak[] };
    }
  },[]);

  const ulangAntrean = useCallback(async (milik: string) => {
    if (!milik) return false;
    if (!mulaiKirim()) { ulangDiminta.current=true; return false; }
    try {
      const daftar = await bacaAntrean(milik);
      let terkirim=0;
      let perluSegar = false;
      const ditolak: DokumenDitolak[] = [];
      for (const item of daftar.sort((a,b) => a.waktuHP-b.waktuHP)) {
        if (item.galatAturan) continue;
        if (!navigator.onLine) break;
        try {
          // Jaga salinan jika halaman ditutup sebelum percobaan ulang mendapat jawaban.
          if (item.offline === false) await simpanAntrean(milik,{...item,offline:true});
          if (!navigator.onLine) break;
          const hasilKirim = await kirim(milik,item,true);
          if (hasilKirim.tersimpan) {
            terkirim++;
            ditolak.push(...hasilKirim.ditolak);
          }
          perluSegar = true;
        }
        catch (e) { setGalat(pesanLogistik(e)); }
      }
      setAntrean(await bacaAntrean(milik));
      if (ditolak.length) {
        setPesan("");
        setGalat((terkirim ? terkirim + " CheckPoint terkirim, tetapi sebagian dokumen belum diperbarui: " :
          "Sebagian dokumen belum diperbarui: ") + ringkasDitolak(ditolak));
      } else if (terkirim) setPesan(terkirim + " CheckPoint terkirim.");
      return perluSegar;
    } catch { setGalat("Antrean di perangkat belum bisa dibuka."); return false; }
    finally { akhiriKirim(); }
  },[akhiriKirim,kirim,mulaiKirim]);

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
    if (!akun || !data?.boleh_catat) return;
    let aktif = true;
    let timer: number | undefined;
    jadwalkanAntrean.current = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        void ulangAntrean(akun).then(async (perluSegar) => {
          if (!aktif || !perluSegar) return;
          const { data: sesi } = await db().auth.getSession();
          if (aktif && sesi.session?.user.id === akun) segarkan(akun);
        });
      },0);
    };
    return () => {
      aktif = false;
      window.clearTimeout(timer);
      jadwalkanAntrean.current = null;
    };
  },[akun,data?.boleh_catat,ulangAntrean]);

  useEffect(() => {
    // Perubahan koneksi mengganti timer, tetapi tidak membatalkan jawaban kiriman berjalan.
    jadwalkanAntrean.current?.();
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
  const opsiRute = outletRute.map((id) => belumTiba.find((l) => l.id === id)).filter((l): l is Lokasi => !!l);
  const belumLuar = belumTiba.filter((l) => !outletRute.includes(l.id));
  const bolehCatat = tabAktif === "catat" && data.boleh_catat;
  const berikutnya = bolehCatat ? opsiRute[0]?.id : undefined;
  const antreanBelumTercatat = antrean.filter((item) => !data.catatan.some((c) => c.id === item.id));
  const antreanUntukRute = antreanHariIni(antreanBelumTercatat, data.tanggal);
  const adaCatatanRute = data.catatan.length > 0 || antreanUntukRute.length > 0;
  const jamSekarang = jamLogistik.format(new Date(terhubung
    ? (jam ? jam + data.selisihJam : data.sekarang)
    : (jam || data.sekarang)));
  const infoDokumen: Record<string, number> = {};
  const petaDokumen: Record<string, { nomor: string; supplier: string | null }> = {};
  const antreDiserahkan = new Set(antrean.flatMap((a) => (a.dokumen ?? []).filter((d) => d.diserahkan).map((d) => d.id)));
  for (const dok of data.dokumen_jalan ?? []) {
    petaDokumen[dok.id] = { nomor: dok.nomor, supplier: dok.supplier };
    if (!antreDiserahkan.has(dok.id)) infoDokumen[dok.outlet_id] = (infoDokumen[dok.outlet_id] ?? 0) + 1;
  }
  const aksiLuar = !!belumLuar.length && bolehCatat &&
    <TombolAksi aksi="tambah" disabled={sibuk} onClick={(e) => {
      setFokus(e.currentTarget);
      setPesan(""); setGalat("");
      setFormTiba({ awal: belumLuar[0].id, luar: true });
    }}>Catat di luar jadwal</TombolAksi>;

  async function kirimLangsung(catatan: CatatanAntrean): Promise<string | undefined> {
    if (!mulaiKirim()) return "Antrean perangkat sedang dikirim. Coba lagi sebentar.";
    setSibuk(true); setGalat(""); setPesan("");
    try {
      // Bila kiriman terputus sebelum ada respons, salinan di perangkat masuk pemeriksaan.
      await simpanAntrean(akun,{...catatan,offline:true});
    } catch {
      akhiriKirim();
      setSibuk(false);
      return "Bukti belum bisa disimpan di perangkat. Coba lagi.";
    }
    setFormTiba(undefined);
    try {
      if (navigator.onLine) {
        const hasilKirim = await kirim(akun,catatan);
        if (hasilKirim.tersimpan) {
          if (hasilKirim.ditolak.length) {
            setGalat("CheckPoint tersimpan, tetapi sebagian dokumen belum diperbarui: " + ringkasDitolak(hasilKirim.ditolak));
          } else {
            const n = (catatan.dokumen ?? []).filter((d) => d.diserahkan).length;
            setPesan("CheckPoint tersimpan" + (n ? " · " + angkaLogistik.format(n) + " dokumen Diserahkan." : "."));
          }
        }
        hasil.segarkan();
      } else setPesan("CheckPoint tersimpan di antrean perangkat.");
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
    {kelola && <Tabs value={tabAktif} onValueChange={setTab}>
      <TabsList variant="line" aria-label="Checkpoint Logistik">
        <TabsTrigger value="catat">Catat</TabsTrigger><TabsTrigger value="pantau">Pantau</TabsTrigger>
      </TabsList>
    </Tabs>}
    {!terhubung && <p className="rounded-lg bg-warning p-3 text-warning-foreground">Offline · catatan akan masuk antrean perangkat.</p>}
    {pesan && <p role="status" className="rounded-lg bg-success p-3 text-success-foreground">{pesan}</p>}
    {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galat}</p>}
    {tabAktif === "catat" && antreanBelumTercatat.length > 0 && <section className={kartuIsian}>
      <h2 className="font-semibold">
        {antreanBelumTercatat.some((item) => item.offline === false) ? "Antrian data masuk ke sistem (Online)" : "Antrean offline"} · {antreanBelumTercatat.length}
      </h2>
      <p className="text-sm text-muted-foreground">Dikirim saat terhubung. Catatan berlaku maksimal 3 hari.</p>
      <ul className="grid gap-2">
        {antreanBelumTercatat.map((item) => {
          const lokasi = data.lokasi.find((l) => l.id === item.outlet_id);
          const jumlahDok = (item.dokumen ?? []).filter((d) => d.diserahkan).length;
          return <li key={item.id} className="grid gap-2 text-sm">
            <div>{item.jenis === "Tiba" ? "Tiba · " + (lokasi ? namaLokasi(lokasi) : item.outlet_id) : "Catatan rute lama"}
              {jumlahDok > 0 && " · " + angkaLogistik.format(jumlahDok) + " dokumen"}
              {item.galatAturan && <p className="text-warning-foreground">{item.galatAturan}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
            {item.galatAturan && <TombolAksi aksi="ubah" disabled={sibuk || antreanSibuk} onClick={() => setEditAntrean(item)}>Ubah keterangan</TombolAksi>}
            <TombolAksi aksi="batal" disabled={sibuk || antreanSibuk} onClick={async () => {
              if (!mulaiKirim()) return;
              try { await hapusAntrean(akun,item.id); setAntrean(await bacaAntrean(akun)); }
              catch { setGalat("Catatan antrean belum bisa dihapus."); }
              finally { akhiriKirim(); }
            }}>Buang dari antrean</TombolAksi>
            </div>
          </li>;
        })}
      </ul>
      <TombolAksi aksi="simpan" disabled={!terhubung || sibuk || antreanSibuk || antreanBelumTercatat.every((item) => !!item.galatAturan)} onClick={async () => {
        if (mengirim.current) return;
        setGalat(""); setSibuk(true);
        try { await ulangAntrean(akun); hasil.segarkan(); } finally { setSibuk(false); }
      }}>Kirim antrean</TombolAksi>
    </section>}
    {editAntrean && <PopupLogistik
      judul="Ubah keterangan CheckPoint"
      keterangan={editAntrean.galatAturan ?? "Perbarui keterangan lalu kirim ulang."}
      sibuk={sibuk}
      tutup={() => setEditAntrean(undefined)}
      kaki={(batalkan) => <>
        <TombolAksi aksi="batal" disabled={sibuk} onClick={batalkan}>Batal</TombolAksi>
        <TombolAksi aksi="simpan" utama disabled={sibuk || antreanSibuk} onClick={async () => {
          if (!mulaiKirim()) return;
          setSibuk(true); setGalat("");
          try {
            await simpanAntrean(akun,{...editAntrean,galatAturan:undefined});
            setAntrean(await bacaAntrean(akun));
            setEditAntrean(undefined);
            if (navigator.onLine) ulangDiminta.current=true;
          } catch { setGalat("Keterangan antrean belum bisa disimpan."); }
          finally { akhiriKirim(); setSibuk(false); }
        }}>Simpan</TombolAksi>
      </>}
    >
      <label className="grid gap-1 text-sm">Alasan lokasi
        <Textarea maxLength={500} placeholder="Contoh: Jelaskan alasan lokasi…" value={editAntrean.alasan_lokasi} disabled={sibuk}
          onChange={(e) => setEditAntrean({...editAntrean,alasan_lokasi:e.target.value})} />
      </label>
      <Pilihan label="Penyebab keterlambatan" value={editAntrean.penyebab_telat} disabled={sibuk}
        ubah={(nilai) => setEditAntrean({...editAntrean,penyebab_telat:nilai})}
        opsi={pilihanSebab.map((label) => ({ label,value:label }))} />
      <label className="grid gap-1 text-sm">Keterangan
        <Textarea maxLength={500} placeholder="Contoh: Tambahkan keterangan singkat…" value={editAntrean.keterangan} disabled={sibuk}
          onChange={(e) => setEditAntrean({...editAntrean,keterangan:e.target.value})} />
      </label>
    </PopupLogistik>}
    <section className="grid min-w-0 gap-3" aria-label="Antar ke outlet">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{tabAktif === "pantau" ? "Antar ke outlet hari ini" : "Antar ke outlet"}</h2>
        {aksiLuar}
      </header>
      {adaJadwal && <RuteHariIni
        data={data}
        antrean={antreanUntukRute}
        kelola={kelola}
        aktif={berikutnya}
        infoDokumen={infoDokumen}
        pilih={bolehCatat ? (id, el) => { setFokus(el); setPesan(""); setGalat(""); setFormTiba({ awal: id, luar: false }); } : undefined}
        lihat={(tujuan, el) => { setFokus(el); setDetailTujuan(tujuan); }}
        sibuk={sibuk}
      />}
      {!adaJadwal && adaCatatanRute && <DiLuarJadwalHariIni
        data={data}
        antrean={antreanUntukRute}
        kelola={kelola}
        infoDokumen={infoDokumen}
        lihat={(tujuan, el) => { setFokus(el); setDetailTujuan(tujuan); }}
        sibuk={sibuk}
      />}
      {!adaJadwal && !adaCatatanRute && <Card className="items-center gap-2 p-6 text-center">
        <CalendarOff aria-hidden className="size-8 text-primary" /><h3 className="font-semibold">Tidak ada jadwal antar hari ini</h3>
        <p className="text-sm text-muted-foreground">{data.rute.pengecualian
          ? "Jadwal khusus: " + data.rute.pengecualian + (data.alasan_jadwal ? " · " + data.alasan_jadwal : "")
          : "Hari ini bukan hari Jadwal Reguler."}</p>
        <p className="text-sm">Jadwal berikutnya: {data.jadwal_berikutnya
          ? formatTanggal(data.jadwal_berikutnya.tanggal) + " · " + data.jadwal_berikutnya.jumlah + " outlet" : "Belum ada jadwal"}</p>
        {kelola && <Button asChild variant="outline"><Link href="/head-office/atur-rute/">Atur rute</Link></Button>}
      </Card>}
    </section>
    {detailTujuan && <DialogTujuan tujuan={detailTujuan} infoDokumen={petaDokumen} fokus={fokus} tutup={() => setDetailTujuan(undefined)} />}
    {formTiba && <PopupTiba
      data={data}
      awal={formTiba.awal}
      luar={formTiba.luar}
      opsiRute={opsiRute}
      opsiLuar={belumLuar}
      antrean={antrean}
      akun={akun}
      terhubung={terhubung}
      jamSekarang={jamSekarang}
      sibuk={sibuk}
      antreanSibuk={antreanSibuk}
      fokus={fokus}
      tutup={() => setFormTiba(undefined)}
      simpan={(catatan) => kirimLangsung(catatan)}
    />}
  </section>;
}
