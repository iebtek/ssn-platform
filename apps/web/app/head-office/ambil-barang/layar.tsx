"use client";

import { useCallback, useRef, useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { db } from "@ssn/db";
import { Input } from "@ssn/ui/components/input";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@ssn/ui/components/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "../../gaya/b/_ui/popover";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { RentangTanggal } from "../../central-kitchen/_bersama/rentang-tanggal";
import { Status, TabelCK } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { RiwayatPercobaanAmbil, type BarangAmbil, type PercobaanAmbil } from "../../central-kitchen/faktur-pembelian/pengambilan";
import { bacaLokasiLogistik, BuktiLogistik, bucketFotoLogistik, unggahBuktiLogistik, type PosisiLogistik } from "../checkpoint/bukti";
import { pesanLogistik, rpcLogistik } from "../checkpoint/rpc";

type Ambil = {
  id: string; po_id: string | null; nomor: string; tanggal: string | null; tertunda_dari?: string | null; supplier: string | null; barang: BarangAmbil[];
  tujuan: string; antar_ke: string; catatan: string; status: string; status_sistem: string;
  boleh_lapor: boolean; boleh_lapor_gagal?: boolean; boleh_koreksi: boolean; boleh_jadwal_ulang?: boolean;
  hasil: string | null; alasan: string | null; keterangan: string | null; dilaporkan_pada: string | null;
  di_luar_jadwal: boolean; foto: string | null; lintang: number | null; bujur: number | null;
  alasan_koreksi: string | null; alasan_lokasi: string | null;
};
type DaftarAmbil = { hari_ini: string; koreksi: boolean; lapor: boolean; daftar: Ambil[] };
type Mode = "Sudah diambil" | "Tidak bisa diambil" | "Koreksi" | "Barang";
const statusAkhir = ["Terambil","Tidak terambil","Dikecualikan","Dibatalkan"];
const alasanGagal = ["Supplier tutup","Barang belum siap","Lainnya"];
const ambil = () => rpcLogistik<DaftarAmbil>("hrd_daftar_ambil");
const angka = new Intl.NumberFormat("id-ID",{ maximumFractionDigits:3 });
const tanggalStatus = new Intl.DateTimeFormat("id-ID",{ timeZone:"UTC",day:"2-digit",month:"2-digit",year:"2-digit" });
const waktu = new Intl.DateTimeFormat("id-ID",{ timeZone:"Asia/Jakarta",dateStyle:"medium",timeStyle:"short" });
const namaBarang = (b: BarangAmbil) => b.nama + " " + angka.format(b.jumlah) + " " + b.satuan;

function statusAmbil(nilai: string, asal?: string | null) {
  const varian = nilai === "Terambil" ? "Selesai" : ["Tidak terambil","Terlewat"].includes(nilai) ? "Gagal" :
    nilai.startsWith("Menunggu") || ["Perlu atur ulang","Tertunda"].includes(nilai) ? "Menunggu" : "Nonaktif";
  return <Status nilai={nilai === "Tertunda" && asal ? "Tertunda dari " + tanggalStatus.format(new Date(asal + "T00:00:00Z")) : nilai}
    varian={varian} />;
}

function StatusTertundaTabel({ asal }: { asal: string }) {
  const lengkap = "Tertunda dari " + formatTanggal(asal);
  const [,bulan,hari] = asal.split("-");
  return <>
    <span className="max-sm:hidden">{statusAmbil("Tertunda",asal)}</span>
    <Popover>
      <PopoverTrigger type="button" aria-label={lengkap} className="sm:hidden [&>span]:gap-0.5 [&>span]:px-1">
        <Status nilai={"Tertunda " + hari + "/" + bulan} varian="Menunggu" />
      </PopoverTrigger>
      <PopoverContent aria-label="Tanggal asal pengambilan" className="w-fit">{lengkap}</PopoverContent>
    </Popover>
  </>;
}

function RiwayatBarangAmbil({ id }: { id: string }) {
  const ambil = useCallback(() => rpcLogistik<PercobaanAmbil[]>("hrd_percobaan_ambil",{ id }),[id]);
  const hasil = useMuatDaftar(ambil);
  if (hasil.galat) return <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa />;
  return <RiwayatPercobaanAmbil percobaan={hasil.data} />;
}

function DialogAmbil({ item, mode, hariIni, tutup, selesai, pulihkanFokus }: {
  item: Ambil; mode: Mode; hariIni: string; tutup: () => void; selesai: (pesan: string) => void;
  pulihkanFokus: (event: Event) => void;
}) {
  const [foto,setFoto] = useState<Blob | null>(null);
  const [perluAlasanLokasi,setPerluAlasanLokasi] = useState(false);
  const [alasanLokasi,setAlasanLokasi] = useState("");
  const [alasan,setAlasan] = useState("");
  const [keterangan,setKeterangan] = useState("");
  const [akhir,setAkhir] = useState("");
  const [konfirmasi,setKonfirmasi] = useState(false);
  const [sibuk,setSibuk] = useState(false);
  const [galat,setGalat] = useState("");
  const [tautan,setTautan] = useState("");
  const fokusAwal = useRef<HTMLButtonElement>(null);
  const dialogBarang = mode === "Barang";
  const dialogSudah = mode === "Sudah diambil";
  const bedaHari = item.tanggal !== hariIni;
  const laporan = mode === "Sudah diambil" || mode === "Tidak bisa diambil";
  const siap = mode === "Koreksi" ? akhir && keterangan.trim() :
    (!bedaHari || konfirmasi) && (mode === "Sudah diambil" ? !!foto : !!alasan);
  async function simpan(pakaiAlasan = false) {
    if (sibuk) return;
    setSibuk(true); setGalat("");
    try {
      if (mode === "Koreksi") {
        await rpcLogistik("hrd_koreksi_ambil",{id:item.id,dari_po:!!item.po_id,koreksi:akhir,alasan:keterangan});
        selesai("Koreksi pengambilan tersimpan.");
        return;
      }
      const posisi: PosisiLogistik | null = pakaiAlasan ? null : await bacaLokasiLogistik();
      if (!posisi && item.po_id && !pakaiAlasan) { setPerluAlasanLokasi(true); return; }
      if (!posisi && !item.po_id && (mode === "Sudah diambil" || !foto)) {
        setGalat(mode === "Sudah diambil" ? "Tambahkan foto dan lokasi." : "Tambahkan foto atau lokasi.");
        return;
      }
      let fotoId: string | undefined;
      if (foto) {
        const { data } = await db().auth.getSession();
        if (!data.session) throw new Error("Sesi sudah berakhir.");
        fotoId=crypto.randomUUID();
        await unggahBuktiLogistik(data.session.user.id,fotoId,foto);
      }
      await rpcLogistik("hrd_lapor_ambil",{ id:item.id,dari_po:!!item.po_id,hasil:mode,alasan,keterangan,foto_id:fotoId,alasan_lokasi:pakaiAlasan ? alasanLokasi : undefined,
        lintang:posisi?.lintang,bujur:posisi?.bujur,konfirmasi_tanggal:konfirmasi });
      selesai(mode === "Sudah diambil" ? "Pengambilan tersimpan." : "Laporan menunggu konfirmasi Purchasing.");
    } catch (e) { setGalat(pesanLogistik(e)); }
    finally { setSibuk(false); }
  }

  if (perluAlasanLokasi) return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) setPerluAlasanLokasi(false); }}>
    <DialogContent showCloseButton={false} onCloseAutoFocus={pulihkanFokus}>
      <DialogHeader><DialogTitle>Lokasi tidak terbaca</DialogTitle>
        <DialogDescription>Isi alasan untuk mengirim laporan dengan tanda Perlu dicek.</DialogDescription></DialogHeader>
      <label className="grid gap-1 text-sm">Alasan lokasi
        <Textarea maxLength={500} value={alasanLokasi} disabled={sibuk} onChange={(e) => setAlasanLokasi(e.target.value)} />
      </label>
      {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galat}</p>}
      <DialogFooter>
        <TombolAksi aksi="batal" disabled={sibuk} onClick={() => setPerluAlasanLokasi(false)}>Batal</TombolAksi>
        <TombolAksi aksi="kirim" utama disabled={sibuk || !alasanLokasi.trim()} onClick={() => void simpan(true)}>Kirim</TombolAksi>
      </DialogFooter>
    </DialogContent>
  </Dialog>;

  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={false} onOpenAutoFocus={(event) => {
      if (!fokusAwal.current) return;
      event.preventDefault();
      fokusAwal.current.focus();
    }} onCloseAutoFocus={pulihkanFokus} className="max-h-[85dvh] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden max-sm:p-4">
      <DialogHeader className="border-b pb-4 text-left">
        <div className="flex items-start justify-between gap-3">
          <DialogTitle className="min-w-0 wrap-anywhere leading-tight">{mode} · {item.nomor}</DialogTitle>
          {(dialogBarang || dialogSudah) && <Button ref={dialogBarang ? fokusAwal : undefined} type="button" variant="outline"
            className="shrink-0" disabled={sibuk} onClick={tutup}>Tutup</Button>}
        </div>
        <DialogDescription>{item.supplier || "Supplier"} · {item.antar_ke}</DialogDescription>
      </DialogHeader>
      <div className="grid min-w-0 content-start gap-4 overflow-y-auto">
        {mode === "Koreksi" ? <>
          <div className="flex flex-wrap items-center gap-2 text-sm">Status sistem {statusAmbil(item.status_sistem,item.tertunda_dari)}</div>
          <Pilihan label="Status akhir" value={akhir} ubah={setAkhir} opsi={statusAkhir.map((s) => ({label:s,value:s}))} />
        </> : dialogBarang || dialogSudah ? <table aria-label="Barang" className="w-full table-fixed text-left text-sm [&_td]:border-b [&_td]:py-2 [&_th]:border-b [&_th]:pb-2">
          <colgroup><col /><col className="w-1/4" /><col className="w-1/4" /></colgroup>
          <thead><tr><th scope="col">Nama barang</th><th scope="col" className="px-2 text-right">Jumlah</th><th scope="col">Satuan</th></tr></thead>
          <tbody>{item.barang.map((b,i) => <tr key={i} className="align-top">
            <td className="wrap-anywhere">{b.nama}</td>
            <td className="wrap-anywhere px-2 text-right tabular-nums">{angka.format(b.jumlah)}</td>
            <td className="wrap-anywhere">{b.satuan}</td>
          </tr>)}</tbody>
        </table> : <ul className="grid gap-1 text-sm">{item.barang.map((b,i) => <li key={i}>{namaBarang(b)}</li>)}</ul>}
        {laporan && bedaHari && <label className="flex gap-2 rounded-lg bg-warning p-3 text-sm text-warning-foreground">
          <input type="checkbox" className="size-4 shrink-0 accent-foreground" checked={konfirmasi}
            onChange={(e) => setKonfirmasi(e.target.checked)} />Saya mengonfirmasi pengambilan {item.tanggal ? "di luar jadwal " + formatTanggal(item.tanggal) : "yang belum punya jadwal"}.
        </label>}
        {mode === "Tidak bisa diambil" && <div className="grid gap-2">
          <p className="text-sm font-medium">Alasan</p>
          <ToggleGroup type="single" aria-label="Alasan" variant="outline" value={alasan} className="flex-wrap"
            onValueChange={setAlasan}>
            {alasanGagal.map((a) => <ToggleGroupItem key={a} value={a}>{a}</ToggleGroupItem>)}
          </ToggleGroup>
        </div>}
        {mode !== "Barang" && <label className="grid gap-1 text-sm">{mode === "Koreksi" ? "Alasan koreksi (wajib)" : "Keterangan"}
          <Textarea disabled={sibuk} maxLength={500} value={keterangan} onChange={(e) => setKeterangan(e.target.value)} />
        </label>}
        {laporan && <>
          <BuktiLogistik label={mode === "Sudah diambil" ? "Foto barang" : "Foto bukti"} foto={foto} aturFoto={setFoto}
            galat={setGalat} sibuk={sibuk} />
          <p className="text-sm text-muted-foreground">Lokasi diambil otomatis saat dikirim.</p>
        </>}
        {mode === "Barang" && <>
          {item.catatan && <div className="text-sm"><p className="font-medium">Catatan untuk Logistik</p>
            <p className="whitespace-pre-wrap wrap-anywhere">{item.catatan}</p></div>}
          {item.hasil && <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
            <dt>Hasil</dt><dd>{item.hasil}{item.di_luar_jadwal && " · Di luar jadwal"}</dd>
            {item.alasan && <><dt>Alasan</dt><dd>{item.alasan}</dd></>}
            {item.alasan_lokasi && <><dt>Alasan lokasi</dt><dd className="break-words">{item.alasan_lokasi}</dd></>}
            {item.keterangan && <><dt>Keterangan</dt><dd className="break-words">{item.keterangan}</dd></>}
            {item.dilaporkan_pada && <><dt>Dilaporkan</dt><dd>{waktu.format(new Date(item.dilaporkan_pada))}</dd></>}
            {item.lintang !== null && item.bujur !== null && <><dt>Lokasi</dt><dd>{item.lintang}, {item.bujur}</dd></>}
          </dl>}
          {item.alasan_koreksi && <p className="break-words text-sm">Koreksi · {item.alasan_koreksi}</p>}
          {item.po_id && <RiwayatBarangAmbil id={item.po_id} />}
          {item.foto && (tautan ? <a href={tautan} className="text-sm underline" target="_blank" rel="noreferrer">Buka foto bukti</a> :
            <TombolAksi aksi="lihat" onClick={async () => {
              const {data}=await db().storage.from(bucketFotoLogistik).createSignedUrl(item.foto!,60);
              if (data) setTautan(data.signedUrl);
              else setGalat("Foto belum bisa dibuka.");
            }}>Siapkan foto bukti</TombolAksi>)}
        </>}
        {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galat}</p>}
      </div>
      {mode !== "Barang" && <DialogFooter className="border-t pt-4 max-sm:grid max-sm:grid-cols-2">
        <TombolAksi ref={dialogSudah ? fokusAwal : undefined} className={dialogSudah ? "min-h-0" : undefined}
          aksi="batal" disabled={sibuk} onClick={tutup}>Batal</TombolAksi>
        <TombolAksi aksi={mode === "Tidak bisa diambil" ? "kirim" : "simpan"} className={dialogSudah ? "min-h-0" : undefined} utama disabled={sibuk || !siap}
          onClick={() => void simpan()}>{mode === "Tidak bisa diambil" ? "Kirim laporan" : "Simpan"}</TombolAksi>
      </DialogFooter>}
    </DialogContent>
  </Dialog>;
}

export function DaftarAmbilBarang({ catat, fokus }: { catat: boolean; fokus?: string }) {
  const hasil = useMuatDaftar(ambil);
  const [pilih,setPilih] = useState<{ item: Ambil; mode: Mode }>();
  const [page,setPage] = useState(1);
  const [cari,setCari] = useState("");
  const [tujuan,setTujuan] = useState<string[]>([]);
  const [status,setStatus] = useState<string[]>([]);
  const [periode,setPeriode] = useState<[string,string]>(["",""]);
  const [pesan,setPesan] = useState("");
  const [fokusDitutup, setFokusDitutup] = useState("");
  const pemicu = useRef<HTMLElement | null>(null);
  const semua = hasil.data?.daftar ?? [];
  const dituju = !catat && fokus && fokusDitutup !== fokus ? semua.find((item) => item.id === fokus) : undefined;
  const dialog = pilih ?? (dituju ? { item: dituju, mode: "Barang" as const } : undefined);
  function tutup() {
    setPilih(undefined);
    if (fokus) setFokusDitutup(fokus);
  }
  function buka(item: Ambil, mode: Mode) {
    const aktif = document.activeElement;
    pemicu.current = aktif instanceof HTMLElement && aktif.matches("button") ? aktif :
      Array.from(document.querySelectorAll<HTMLButtonElement>("tbody button"))
        .find((tombol) => ["Aksi " + item.nomor, mode + " " + item.nomor,
          mode === "Barang" ? "Lihat barang dan bukti " + item.nomor : ""
        ].includes(tombol.getAttribute("aria-label") ?? " ")) ?? null;
    setPesan("");
    setPilih({item,mode});
  }
  function pulihkanFokus(event: Event) {
    if (!pemicu.current?.isConnected || document.querySelector("[role='dialog'][data-state='open']")) return;
    event.preventDefault();
    pemicu.current.focus();
  }
  const lokasi = (item: Ambil) => item.tujuan === "lain" ? "Alamat lain" : item.antar_ke;
  const hariIni = hasil.data?.hari_ini;
  const tampilDiCatat = (item: Ambil) => item.po_id
    ? item.status !== "Terambil" && (item.status !== "Dibatalkan" || item.boleh_lapor)
    : item.tanggal === hariIni || (!!hariIni && !!item.tanggal && item.tanggal < hariIni && !item.hasil && item.boleh_lapor);
  const rows = semua.filter((item) => (!catat || tampilDiCatat(item)) &&
    (item.nomor + " " + (item.supplier ?? "")).toLowerCase().includes(cari.trim().toLowerCase()) &&
    (!tujuan.length || tujuan.includes(lokasi(item))) && (!status.length || status.includes(item.status) || (!!item.alasan_lokasi && status.includes("Perlu dicek"))) &&
    (!periode[0] || (!!item.tanggal && item.tanggal >= periode[0])) && (!periode[1] || (!!item.tanggal && item.tanggal <= periode[1])));
  function aksiAmbil(item: Ambil) {
    const dapatLapor = catat && hasil.data?.lapor && item.boleh_lapor;
    const lihat = { nama:"Lihat barang dan bukti",ikon:ikonAksi.lihat,jalankan:() => buka(item,"Barang") };
    const tindakan = dapatLapor ? [
      { nama:"Sudah diambil",ikon:ikonAksi.setujui,jalankan:() => buka(item,"Sudah diambil") },
      ...(item.boleh_lapor_gagal !== false
        ? [{ nama:"Tidak bisa diambil",ikon:ikonAksi.kirim,jalankan:() => buka(item,"Tidak bisa diambil") }] : []),
      ...(item.hasil || item.alasan_koreksi ? [lihat] : []),
    ] : [lihat];
    const jadwalkan = item.po_id && item.boleh_jadwal_ulang
      ? [{ nama:"Jadwalkan ulang",ikon:ikonAksi.ubah,href:"/central-kitchen/purchase-order/?id=" + item.po_id }] : [];
    const koreksi = !catat && hasil.data?.koreksi && item.boleh_koreksi
      ? [{ nama:"Koreksi",ikon:ikonAksi.ubah,jalankan:() => buka(item,"Koreksi") }] : [];
    const semuaAksi = [...tindakan,...jadwalkan,...koreksi];
    return <AksiBaris nama={item.nomor} jumlahMaks={semuaAksi.length} tindakan={semuaAksi} />;
  }
  return <section data-pagination-dalam-viewport className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <h2 className="font-semibold">{catat ? "Ambil barang" : "Riwayat ambil barang"}</h2>
    {pesan && <p role="status" className="rounded-lg bg-success p-3 text-success-foreground">{pesan}</p>}
    <TabelCK judul={catat ? "Ambil barang" : "Riwayat ambil barang"} page={page} setPage={setPage} aksi
      kosong={{ judul: catat ? "Tidak ada tugas ambil barang" : "Belum ada pengambilan barang", catatan: "Jadwal pengambilan barang dari Supplier akan muncul di sini.",
        reset: !!(cari.trim() || tujuan.length || status.length || periode[0] || periode[1]) && (() => {
          setCari(""); setTujuan([]); setStatus([]); setPeriode(["", ""]); setPage(1);
        }) }}
      kolom={["Dokumen","Status","Supplier","Barang","Ambil kapan","Antar ke"]}
      memuat={!hasil.data && hasil.menyegarkan} menyegarkan={!!hasil.data && hasil.menyegarkan}
      pesan={hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa />}
      cari={<Input type="search" aria-label="Cari PO, faktur, atau supplier" placeholder="Cari PO, faktur, atau supplier…" value={cari}
        onChange={(e) => { setCari(e.target.value); setPage(1); }} />}
      toolbar={catat ? null : <>
        <RentangTanggal labelFilter="Periode" nilai={periode} ubah={(mulai,sampai) => { setPeriode([mulai,sampai]); setPage(1); }} />
        <ProductFilter label="Tujuan" values={[...new Set(semua.map(lokasi))]} selected={tujuan}
          onChange={(v) => { setTujuan(v); setPage(1); }} />
        <ProductFilter label="Status" values={["Menunggu","Menunggu konfirmasi","Perlu atur ulang","Perlu dicek","Tertunda","Terlewat",...statusAkhir]} selected={status}
          statusBaris={semua.flatMap((item) => item.alasan_lokasi ? [item.status, "Perlu dicek"] : [item.status])} onChange={(v) => { setStatus(v); setPage(1); }} />
      </>}
      rows={rows.map((item) => ({ id:item.id, sel:[
        <TeksSel key="nomor" bukaSaatDiketuk className="font-medium max-sm:max-w-20">{item.nomor}</TeksSel>,
        <span key="status" className="inline-flex items-center gap-1">
          {item.status === "Tertunda" && item.tertunda_dari
            ? <StatusTertundaTabel asal={item.tertunda_dari} /> : statusAmbil(item.status)}
          {item.alasan_lokasi && <Status nilai="Perlu dicek" />}
        </span>,
        <TeksSel key="supplier" bukaSaatDiketuk>{item.supplier ?? "—"}</TeksSel>,
        <div key="barang" className="grid min-w-40 gap-1">
          {item.barang.slice(0,2).map((b,i) => <TeksSel key={i} bukaSaatDiketuk>{namaBarang(b)}</TeksSel>)}
          {item.barang.length > 2 && <button type="button" className="w-fit text-sm underline"
            onClick={() => buka(item,"Barang")}>+{item.barang.length-2} lainnya</button>}
        </div>,item.tanggal ? formatTanggal(item.tanggal) : "—",
        <TeksSel key="tujuan" bukaSaatDiketuk>{item.antar_ke}</TeksSel>],
        aksi:aksiAmbil(item),
      }))} />
    {dialog && hasil.data && <DialogAmbil key={dialog.item.id + dialog.mode} {...dialog} hariIni={hasil.data.hari_ini} tutup={tutup} pulihkanFokus={pulihkanFokus}
      selesai={(v) => { setPesan(v); tutup(); hasil.segarkan(); }} />}
  </section>;
}
