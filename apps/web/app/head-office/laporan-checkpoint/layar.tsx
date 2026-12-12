"use client";

import { useCallback, useState } from "react";
import { MapPin, TriangleAlert } from "lucide-react";
import { Input } from "@ssn/ui/components/input";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { AksiKartuRingkas, KartuRingkasBertab, TabelKartuRingkas, tanggalRingkas } from "../../central-kitchen/_bersama/kartu-ringkas-bertab";
import { KartuRingkasHariIni, type SegmenHariIni } from "../../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { Status, TabelCK, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { bulanLabel, catatanWaktu, jam, jamBatas, jarak, lokasi, muatLaporan, type CheckPointLaporan, type Laporan, type Putusan } from "./data";
import { DialogCheckPoint, DialogPutusan } from "./dialog";

const perluDicek = (c: CheckPointLaporan) => c.status === "Perlu dicek";
const identitas = (c: CheckPointLaporan) => c.jenis + " " + lokasi(c) + " " + formatTanggal(c.tanggal);
function status(c: CheckPointLaporan) {
  const varian = c.status === "Tepat" ? "Selesai" : c.status === "Telat" ? "Gagal" :
    perluDicek(c) ? "Menunggu" : "Nonaktif";
  return <Status nilai={c.status} varian={varian} />;
}

type Buka = (item: CheckPointLaporan) => void;
type Putuskan = (putusan: Putusan, items: CheckPointLaporan[]) => void;

function Ringkasan({ data, bulan, buka, putuskan }: {
  data?: Laporan; bulan: CheckPointLaporan[]; buka: Buka; putuskan: Putuskan;
}) {
  const dicek = bulan.filter(perluDicek);
  const telat = data?.baris.filter((c) => c.tanggal.slice(0,7) === data.bulan_ini.slice(0,7) && c.status === "Telat") ?? [];
  const alasan = (c: CheckPointLaporan) => catatanWaktu(c) ? "periksa jam" : c.status_waktu === "Di luar jadwal" ? "di luar jadwal" :
    c.jarak_meter === null ? "GPS bermasalah" : "di luar radius";
  const warnaDicek = { "di luar radius":"warning", "GPS bermasalah":"muted", "di luar jadwal":"blue", "periksa jam":"destructive" } as const;
  const segmenDicek: SegmenHariIni[] = Object.entries(warnaDicek).map(([label,warna]) => ({
    label,warna,jumlah:dicek.filter((c) => alasan(c) === label).length,
  }));
  const berangkat = telat.filter((c) => c.jenis === "Berangkat").length;
  const tab = (jenis: "dicek" | "telat", rows: CheckPointLaporan[]) => {
    const periksa = jenis === "dicek";
    const judul = periksa ? "Perlu dicek" : "Telat bulan ini";
    return <KartuRingkasHariIni kunci={"ssn:laporan-checkpoint:"+jenis} judul={judul}
      ikon={periksa ? <MapPin /> : <TriangleAlert />}
      keterangan={periksa ? "lokasi atau jadwal perlu diputuskan" : data && bulanLabel(data.bulan_ini)}
      keteranganBolehTurun nilai={rows.length} satuan="kejadian" memuat={!data} diam={!!data && !rows.length}
      segmen={periksa ? segmenDicek : [
        {label:"berangkat",warna:"destructive",jumlah:berangkat},
        {label:"tiba",warna:"warning",jumlah:telat.length-berangkat},
      ]}>
      {!!rows.length && <TabelKartuRingkas judul={"Kejadian " + judul.toLowerCase()}
        kolom={["Tanggal","Status","Jenis","Outlet","Jam","Batas",periksa ? "Jarak" : "Penyebab"]}
        rows={rows.map((c) => ({
          id:c.id,nama:tanggalRingkas(c.tanggal),
          sel:[status(c),c.jenis,lokasi(c),jam.format(new Date(c.waktu)),jamBatas(c),periksa ? jarak(c) : c.penyebab_telat || "—"],
          aksi:periksa ? <div className="inline-flex gap-1">
            <AksiKartuRingkas ikon="batal" label={"Tolak "+identitas(c)} jalankan={() => putuskan("Tolak",[c])}>Tolak</AksiKartuRingkas>
            <AksiKartuRingkas ikon="setujui" label={"Setujui "+identitas(c)} jalankan={() => putuskan("Setujui",[c])}>Setujui</AksiKartuRingkas>
          </div> : <AksiKartuRingkas ikon="lihat" label={"Lihat "+identitas(c)} jalankan={() => buka(c)}>Lihat</AksiKartuRingkas>,
        }))} />}
    </KartuRingkasHariIni>;
  };
  return <KartuRingkasBertab judul="Ringkasan CheckPoint" kunci="ssn:laporan-checkpoint:tab"
    acuan={{judul:"Telat bulan ini",keterangan:"lokasi atau jadwal perlu diputuskan"}}
    tabs={[
      {id:"dicek",label:"Perlu dicek",singkat:"Perlu dicek",jumlah:data && dicek.length,isi:tab("dicek",dicek)},
      {id:"telat",label:"Telat bulan ini",singkat:"Telat",jumlah:data && telat.length,isi:tab("telat",telat)},
    ]} />;
}

export default function LayarLaporanCheckPoint() {
  const [bulan,setBulan] = useState("");
  const ambil = useCallback(() => muatLaporan(bulan),[bulan]);
  const hasil = useMuatDaftar(ambil);
  const data = hasil.data;
  const [cari,setCari] = useState("");
  const [jenis,setJenis] = useState<string[]>([]);
  const [outlet,setOutlet] = useState<string[]>([]);
  const [statusFilter,setStatus] = useState<string[]>([]);
  const [offline,setOffline] = useState<string[]>([]);
  const [page,setPage] = useState(1);
  const [ids,setIds] = useState<string[]>([]);
  const [pesan,setPesan] = useState("");
  const [detail,setDetail] = useState<CheckPointLaporan>();
  const [putus,setPutus] = useState<{putusan:Putusan;items:CheckPointLaporan[]}>();
  const riwayat = data?.baris.filter((c) => c.tanggal.slice(0,7) === data.bulan.slice(0,7)) ?? [];
  const rows = riwayat.filter((c) => lokasi(c).toLowerCase().includes(cari.trim().toLowerCase()) &&
    (!jenis.length || jenis.includes(c.jenis)) && (!outlet.length || outlet.includes(lokasi(c))) &&
    (!statusFilter.length || statusFilter.includes(c.status)) && (!offline.length || offline.includes(c.offline ? "Ya" : "Tidak")));
  const jumlahMaks = riwayat.some(perluDicek) ? 3 : 2;
  const buka: Buka = (item) => { setPesan(""); setDetail(item); };
  const putuskan: Putuskan = (putusan,items) => { setPesan(""); setPutus({putusan,items}); };
  const selesai = (isi: string) => {
    setPesan(isi); setDetail(undefined); setPutus(undefined); setIds([]); hasil.segarkan();
  };
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <h1 className={judulHalaman}>Laporan CheckPoint</h1>
    <Ringkasan data={data} bulan={riwayat} buka={buka} putuskan={putuskan} />
    {pesan && <p role="status" className="rounded-lg bg-success p-3 text-success-foreground">{pesan}</p>}
    <TabelCK judul="Laporan CheckPoint" page={page} setPage={setPage} aksi
      kosong={{ judul: "Belum ada laporan CheckPoint", catatan: "CheckPoint yang dikirim tim akan muncul di sini.",
        reset: !!(cari.trim() || bulan || jenis.length || outlet.length || statusFilter.length || offline.length) && (() => {
          setCari(""); setBulan(""); setJenis([]); setOutlet([]); setStatus([]); setOffline([]); setPage(1);
        }) }}
      kolom={["Tanggal","Status","Offline","Jenis","Outlet","Jam","Batas","Jarak","Barang lengkap"]}
      memuat={!data && hasil.menyegarkan} menyegarkan={!!data && hasil.menyegarkan}
      pesan={hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa />}
      cari={<Input type="search" aria-label="Cari outlet" placeholder="Cari outlet…" value={cari}
        onChange={(e) => { setCari(e.target.value); setPage(1); }} />}
      toolbar={<>
        <Pilihan label="Bulan" value={data?.bulan ?? ""} opsi={(data?.bulan_tersedia ?? []).map((b) => ({value:b,label:bulanLabel(b)}))}
          disabled={!data} ubah={(v) => { setBulan(v); setPage(1); setIds([]); }} />
        <ProductFilter label="Jenis" values={["Berangkat","Tiba"]} selected={jenis}
          onChange={(v) => { setJenis(v); setPage(1); }} />
        <ProductFilter label="Outlet" values={[...new Set(riwayat.map(lokasi))]} selected={outlet}
          onChange={(v) => { setOutlet(v); setPage(1); }} />
        <ProductFilter label="Status" values={["Perlu dicek","Tepat","Telat","Tidak dihitung"]} selected={statusFilter}
          statusBaris={riwayat.map((r) => r.status)} onChange={(v) => { setStatus(v); setPage(1); }} />
        <ProductFilter label="Offline" values={["Ya","Tidak"]} selected={offline}
          onChange={(v) => { setOffline(v); setPage(1); }} />
      </>}
      pilihan={{ids,onChange:setIds,syarat:"perlu dicek",aksi:(terpilih) => {
        const items = rows.filter((r) => terpilih.includes(r.id));
        return <>
          <TombolAksi aksi="batal" onClick={() => putuskan("Tolak",items)}>Tolak</TombolAksi>
          <TombolAksi aksi="setujui" utama onClick={() => putuskan("Setujui",items)}>Setujui</TombolAksi>
        </>;
      }}}
      rows={rows.map((r) => ({
        id:r.id, pilihan:{ label:identitas(r), alasan:perluDicek(r) ? undefined : "Hanya CheckPoint yang perlu dicek" },
        sel:[
          tanggalRingkas(r.tanggal),
          status(r),<TeksSel key="offline" bukaSaatDiketuk>{catatanWaktu(r) || "—"}</TeksSel>,
          r.jenis,<TeksSel key="outlet" bukaSaatDiketuk>{lokasi(r)}</TeksSel>,
          jam.format(new Date(r.waktu)),jamBatas(r),jarak(r),
          r.jenis === "Berangkat" ? "—" : r.barang_lengkap === null ? "Belum dicek" : r.barang_lengkap ? "Ya" : "Tidak",
        ],
        aksi:<AksiBaris nama={identitas(r)} jumlahMaks={jumlahMaks} tindakan={perluDicek(r) ? [
          {nama:"Lihat",ikon:ikonAksi.lihat,jalankan:() => buka(r)},
          {nama:"Tolak",ikon:ikonAksi.batal,jalankan:() => putuskan("Tolak",[r])},
          {nama:"Setujui",ikon:ikonAksi.setujui,jalankan:() => putuskan("Setujui",[r])},
        ] : [{nama:"Lihat",ikon:ikonAksi.lihat,jalankan:() => buka(r)}]} />,
      }))} />
    {detail && <DialogCheckPoint item={detail} sampling={data?.boleh_sampling ?? false} tutup={() => setDetail(undefined)} selesai={selesai} />}
    {putus && <DialogPutusan {...putus} tutup={() => setPutus(undefined)} selesai={selesai} />}
  </section>;
}
