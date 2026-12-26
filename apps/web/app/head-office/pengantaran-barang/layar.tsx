"use client";

import { useEffect, useState } from "react";
import { Package } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Input } from "@ssn/ui/components/input";
import { Tabs, TabsList, TabsTrigger } from "@ssn/ui/components/tabs";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { KartuRingkasHariIni, type SegmenHariIni } from "../../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { RentangTanggal, ringkasRentang } from "../../central-kitchen/_bersama/rentang-tanggal";
import { formHalaman, judulHalaman, TabelCK } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { rpcLogistik } from "../checkpoint/rpc";
import { aksiTugas, PopupTugas, StatusTugas, varianStatusTugas } from "./popup";
import { PopupTitipan } from "./titipan";
import { labelTujuanFilter, namaTujuanTugas, statusTerbuka, tampilDiCatat, type DaftarPengantaran, type ModeTugas, type TugasAmbil } from "./tipe";

const semuaStatus = [
  "Menunggu",
  "Tertunda",
  "Terlewat",
  "Perlu atur ulang",
  "Menunggu konfirmasi",
  "Dalam perjalanan",
  "Diserahkan",
  "Tidak terambil",
  "Dikecualikan",
  "Dibatalkan",
  "Terambil",
  "Tanpa bukti serah",
  "Perlu dicek",
];

const bagianPantau: { label: string; warna: SegmenHariIni["warna"]; status: string[] }[] = [
  { label: "Belum diambil", warna: "warning", status: ["Menunggu", "Tertunda", "Terlewat", "Perlu atur ulang"] },
  { label: "Dalam perjalanan", warna: "blue", status: ["Dalam perjalanan"] },
  { label: "Menunggu konfirmasi", warna: "destructive", status: ["Menunggu konfirmasi"] },
  { label: "Diserahkan", warna: "success", status: ["Diserahkan", "Terambil"] },
  { label: "Tidak terkirim", warna: "muted", status: ["Tidak terambil", "Dikecualikan", "Dibatalkan"] },
];

const judulTanggalWib = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  weekday: "long",
  day: "numeric",
  month: "short",
  year: "numeric",
});

const statusBaris = (tugas: TugasAmbil) => [
  tugas.status,
  ...(tugas.tanpa_bukti_serah ? ["Tanpa bukti serah"] : []),
  ...(tugas.perlu_dicek ? ["Perlu dicek"] : []),
];

const peringkat = (tugas: TugasAmbil, hariIni: string) =>
  tugas.status === "Tertunda" ? 0 : (tugas.tanggal === hariIni || tugas.status === "Dalam perjalanan" ? 1 : 2);

const muat = () => rpcLogistik<DaftarPengantaran>("hrd_daftar_ambil");

export default function LayarPengantaranBarang() {
  const hasil = useMuatDaftar(muat);
  const searchParams = useSearchParams();
  const idTautan = searchParams.get("id");
  const tabAwal = searchParams.get("tab") === "pantau" ? "pantau" : "catat";
  const [tab, setTab] = useState(tabAwal);
  const [kueriTab, setKueriTab] = useState(tabAwal);
  if (kueriTab !== tabAwal) { setKueriTab(tabAwal); setTab(tabAwal); }
  const [pilih, setPilih] = useState<{ id: string; mode: ModeTugas }>();
  const [fokusDitutup, setFokusDitutup] = useState("");
  const [pesan, setPesan] = useState("");
  const [titipan, setTitipan] = useState(false);
  const [page, setPage] = useState(1);
  const [cari, setCari] = useState("");
  const [tujuan, setTujuan] = useState<string[]>([]);
  const [jenis, setJenis] = useState<string[]>([]);
  const [asal, setAsal] = useState<string[]>([]);
  const [status, setStatus] = useState<string[]>([]);
  const [periode, setPeriode] = useState<[string, string]>(["", ""]);
  const [terhubung, setTerhubung] = useState(true);
  const [fokus, setFokus] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const ubah = () => setTerhubung(navigator.onLine);
    window.addEventListener("online", ubah);
    window.addEventListener("offline", ubah);
    const awal = window.setTimeout(ubah, 0);
    return () => {
      window.removeEventListener("online", ubah);
      window.removeEventListener("offline", ubah);
      window.clearTimeout(awal);
    };
  }, []);

  const pantau = tab === "pantau";
  const data = hasil.data;
  const daftar = data?.daftar ?? [];
  const hariIni = data?.hari_ini ?? "";

  const aktifDariTautan = idTautan && fokusDitutup !== idTautan
    ? daftar.find((item) => item.id === idTautan)
    : undefined;
  const pilihanPopup = pilih ?? (aktifDariTautan ? { id: aktifDariTautan.id, mode: "rincian" as const } : undefined);
  const terpilih = pilihanPopup ? daftar.find((item) => item.id === pilihanPopup.id) : undefined;

  function tutup() {
    setPilih(undefined);
    if (idTautan) setFokusDitutup(idTautan);
  }

  function buka(id: string, mode: ModeTugas, asal?: HTMLElement) {
    const aktif = asal ?? document.activeElement;
    if (aktif instanceof HTMLElement && !aktif.closest("[role=dialog]")) setFokus(aktif);
    setPesan("");
    setPilih({ id, mode });
  }

  const perluAmbil = daftar.filter((t) =>
    (t.status === "Menunggu" || t.status === "Tertunda") && (!hariIni || (!!t.tanggal && t.tanggal <= hariIni)));
  const dibawa = daftar.filter((t) => t.status === "Dalam perjalanan");

  const lolos = (t: TugasAmbil) =>
    (!jenis.length || jenis.includes(t.jenis)) &&
    (!asal.length || asal.includes(t.supplier ?? "—")) &&
    (!tujuan.length || tujuan.includes(labelTujuanFilter(t)));
  const cakupan = daftar.filter((t) =>
    lolos(t) &&
    (!periode[0] || (!!t.tanggal && t.tanggal >= periode[0])) &&
    (!periode[1] || (!!t.tanggal && t.tanggal <= periode[1])));
  const terambilLama = cakupan.filter((t) => t.status === "Terambil").length;
  const perluDicek = cakupan.filter((t) => t.perlu_dicek).length;
  const catatanKartu = [
    ...(terambilLama ? ["Diserahkan termasuk " + terambilLama + " terambil (tugas lama)"] : []),
    ...(perluDicek ? [perluDicek + " tugas perlu dicek"] : []),
  ];

  const tugasTerbuka = daftar.filter((t) => tampilDiCatat(t, hariIni));
  const rows = (pantau ? cakupan : tugasTerbuka.filter(lolos))
    .filter((t) =>
      (t.nomor + " " + (t.supplier ?? "")).toLowerCase().includes(cari.trim().toLowerCase()) &&
      (!status.length || statusBaris(t).some((s) => status.includes(s))))
    .sort((a, b) => peringkat(a, hariIni) - peringkat(b, hariIni) || (b.tanggal ?? "").localeCompare(a.tanggal ?? ""));

  const adaFilter = !!(cari.trim() || jenis.length || asal.length || tujuan.length || status.length || periode[0] || periode[1]);
  const opsiStatus = pantau ? semuaStatus : semuaStatus.filter((v) => (statusTerbuka as readonly string[]).includes(v));

  return <section data-pagination-dalam-viewport className={formHalaman + " min-w-0"}>
    <header className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h1 className={judulHalaman}>Pengantaran barang</h1>
        <p className="text-sm text-muted-foreground">
          {hariIni ? judulTanggalWib.format(new Date(hariIni + "T00:00:00+07:00")) : "Pengambilan dan penyerahan barang"}
        </p>
      </div>
      {["owner", "manager", "purchasing"].includes(data?.peran ?? "") && <TombolAksi aksi="tambah" utama onClick={(e) => {
        setFokus(e.currentTarget);
        setPesan("");
        setTitipan(true);
      }}>Tambah titipan</TombolAksi>}
    </header>
    <Tabs value={tab} onValueChange={(v) => { setTab(v); setPage(1); setCari(""); setStatus([]); setPesan(""); }}>
      <TabsList variant="line" aria-label="Pengantaran barang">
        <TabsTrigger value="catat">Catat</TabsTrigger>
        <TabsTrigger value="pantau">Pantau</TabsTrigger>
      </TabsList>
    </Tabs>
    {!terhubung && <p className="rounded-lg bg-warning p-3 text-sm text-warning-foreground">
      Offline · pencatatan pengantaran perlu koneksi. Centang catat tiba tetap bisa disimpan di Checkpoint.
    </p>}
    {pesan && <p role="status" className="rounded-lg bg-success p-3 text-success-foreground">{pesan}</p>}

    {!pantau && <KartuRingkasHariIni
      kunci="antar-hari-ini"
      judul="Perlu diambil hari ini"
      ikon={<Package />}
      nilai={perluAmbil.length + dibawa.length}
      satuan="tugas"
      segmen={[
        { label: "Belum diambil", jumlah: perluAmbil.length, warna: "warning" },
        { label: "Dalam perjalanan", jumlah: dibawa.length, warna: "blue" },
      ]}
    />}

    {pantau && <KartuRingkasHariIni
      kunci="antar-ringkasan"
      judul="Ringkasan pengantaran"
      ikon={<Package />}
      keterangan={[
        periode[0] ? ringkasRentang(periode) : "Semua waktu",
        ...(tujuan.length ? [tujuan.length === 1 ? tujuan[0] : tujuan.length + " tujuan"] : []),
      ].join(" · ")}
      nilai={cakupan.length}
      satuan="tugas"
      segmen={bagianPantau.map((b) => ({
        label: b.label,
        warna: b.warna,
        sembunyikanJikaNol: true,
        jumlah: cakupan.filter((t) => b.status.includes(t.status)).length,
      }))}
      tambahanLegenda={catatanKartu.length > 0 && <span className="w-full">{catatanKartu.join(" · ")}</span>}
    />}

    <h2 className="font-semibold">{pantau ? "Riwayat pengantaran" : "Tugas terbuka"}</h2>
    <TabelCK
      key={tab}
      judul={pantau ? "Riwayat pengantaran" : "Tugas pengantaran terbuka"}
      page={page}
      setPage={setPage}
      aksi
      kolom={["Dokumen", "Jenis", "Ambil di", "Ambil kapan", "Antar ke", "Status"]}
      memuat={!data && hasil.menyegarkan}
      menyegarkan={!!data && hasil.menyegarkan}
      pesan={hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa />}
      kosong={{
        judul: pantau ? "Belum ada riwayat pengantaran" : "Tidak ada tugas pengantaran",
        catatan: "PO Supplier, Titipan, dan CK akan muncul di sini.",
        reset: adaFilter && (() => { setCari(""); setJenis([]); setAsal([]); setTujuan([]); setStatus([]); setPeriode(["", ""]); setPage(1); }),
      }}
      cari={<Input
        type="search"
        aria-label="Cari dokumen atau asal"
        placeholder="Cari dokumen atau asal…"
        value={cari}
        onChange={(e) => { setCari(e.target.value); setPage(1); }}
      />}
      toolbar={<>
        {pantau && <RentangTanggal labelFilter="Periode" nilai={periode} ubah={(mulai, sampai) => { setPeriode([mulai, sampai]); setPage(1); }} />}
        <ProductFilter label="Jenis" values={[...new Set(daftar.map((t) => t.jenis))].sort()} selected={jenis}
          onChange={(v) => { setJenis(v); setPage(1); }} />
        <ProductFilter label="Ambil di" values={[...new Set(daftar.map((t) => t.supplier ?? "—"))].sort()} selected={asal}
          onChange={(v) => { setAsal(v); setPage(1); }} />
        <ProductFilter label="Tujuan" values={[...new Set(daftar.map(labelTujuanFilter))]} selected={tujuan}
          onChange={(v) => { setTujuan(v); setPage(1); }} />
        <ProductFilter label="Status" varianStatus={varianStatusTugas} values={opsiStatus} selected={status} statusBaris={(pantau ? daftar : tugasTerbuka).flatMap(statusBaris)}
          onChange={(v) => { setStatus(v); setPage(1); }} />
      </>}
      rows={rows.map((tugas) => ({
        id: tugas.id,
        sel: [
          <TeksSel key="nomor" className="font-medium">{tugas.nomor}</TeksSel>,
          tugas.jenis,
          <TeksSel key="asal" bukaSaatDiketuk>{tugas.supplier ?? "—"}</TeksSel>,
          tugas.tanggal ? formatTanggal(tugas.tanggal) : "—",
          <TeksSel key="tujuan" bukaSaatDiketuk>{namaTujuanTugas(tugas)}</TeksSel>,
          <StatusTugas key="status" tugas={tugas} sebaris />,
        ],
        aksi: <AksiBaris
          nama={tugas.nomor}
          jumlahMaks={3}
          tindakan={[
            ...(data ? aksiTugas(tugas, data, pantau)
              .filter((a) => !a.mode || !["ambil", "gagal", "serah"].includes(a.mode))
              .map((a) => ({
              nama: a.nama,
              ikon: a.ikon,
              disabled: a.disabled,
              ...(a.href ? { href: a.href } : { jalankan: (el?: HTMLButtonElement) => a.mode && buka(tugas.id, a.mode, el) }),
            })) : []),
            { nama: "Lihat rincian", ikon: ikonAksi.lihat, jalankan: (el?: HTMLButtonElement) => buka(tugas.id, "rincian", el) },
          ]}
        />,
      }))}
    />

    {data && pilihanPopup && terpilih && <PopupTugas
      key={terpilih.id + pilihanPopup.mode}
      tugas={terpilih}
      mode={pilihanPopup.mode}
      data={data}
      pantau={pantau}
      fokus={fokus}
      ubahMode={(mode) => setPilih({ id: terpilih.id, mode })}
      tutup={tutup}
      selesai={(v) => { setPesan(v); tutup(); hasil.segarkan(); }}
    />}
    {data && titipan && <PopupTitipan
      akunId={data.akun_id}
      fokus={fokus}
      tutup={() => setTitipan(false)}
      selesai={(v) => { setPesan(v); setTitipan(false); hasil.segarkan(); }}
    />}
  </section>;
}
