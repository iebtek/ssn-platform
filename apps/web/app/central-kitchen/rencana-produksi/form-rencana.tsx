"use client";

import { useFinanceBacaSaja } from "../_bersama/finance-baca-saja";
import { useCallback, useRef, useState } from "react";
import { TombolAksi } from "../_bersama/tombol-aksi";
import { DialogVoid } from "../_bersama/dialog-konfirmasi";
import { bolehPilihProdukRencana, formatNumber, jumlahRencana, validasiRencana } from "@ssn/domain";
import { Card } from "../../gaya/b/_ui/card";
import { KepalaDetail } from "../_bersama/kepala-detail";
import { Status } from "../_bersama/status";
import { PilihTanggal } from "../_bersama/pilih-tanggal";
import { LampiranWhatsApp, tanggalPesanWA } from "../_bersama/kirim-wa";
import { kartuIsian } from "../_bersama/kartu-catatan";
import { desimal, hariIni, statusLog, tahapLog, type Log, type Rencana } from "../log-produksi/sesi";
import { daftarRencana, dataBarang, detailRencana, identitasProduk, kabariProduksi, katalogKosong, rpcProduksi, type KatalogProduksi } from "../log-produksi/data";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../_bersama/muat";
import { Angka, Isian, jumlahSatuan, Kembali, opsi, PIC, Pilih, TabelProduksi, UmpanProduksi } from "./tampilan";
import { AturPilihan } from "./atur-pilihan";
import { DuaKolom } from "../_bersama/dua-kolom";
import { KartuRingkasan } from "./kartu-ringkasan";

import { CetakRencana } from "./cetak-rencana";
import { bahanRencana, hasilRencana, produkRencana, sisaRencana, varianRencana } from "./hitung";

const waktuVoid = new Intl.DateTimeFormat("id-ID", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Jakarta" });

type Baris = Omit<Rencana, "batch" | "packing"> & { packing?: Record<string, string>; batch: string };

export function FormRencana({ master, tanggalAwal, idAwal, daftar, logs, kembali }: {
  master: ReturnType<typeof useMuatDaftar<KatalogProduksi>>; tanggalAwal: string; idAwal?: string; kembali: () => void;
  daftar: Awaited<ReturnType<typeof daftarRencana>>; logs: Log[];
}) {
  const katalog = master.data ?? katalogKosong;
  const identitas = useMuatDaftar(identitasProduk, "produksi:identitas");
  const waktuCetak = useRef<HTMLTimeElement>(null);
  const kunciSimpan = useRef(false);
  const [sibuk, setSibuk] = useState(false);
  const [hari, setTanggal] = useState(tanggalAwal);
  const [id, setId] = useState(idAwal);
  const [hasilSimpan, setHasilSimpan] = useState<Awaited<ReturnType<typeof detailRencana>>>();
  const detail = useMuatDaftar(useCallback(async () => id ? detailRencana(id) : undefined, [id]), id ? "produksi:rencana:" + id : undefined);
  const dok = detail.data ?? hasilSimpan;
  const dibuat = !!id;
  const [edit, setEdit] = useState<Baris[]>();
  const [pilih, setPilih] = useState<string[]>();
  const [wa, setWA] = useState(false);
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [alasanVoid, setAlasanVoid] = useState("");
  const [pesan, setPesan] = useState("");
  const [galat, setGalat] = useState("");
  const dokumen = dok?.baris ?? [];
  const tersimpan = dokumen.filter((r) => !r.void);
  const batalSemua = dok?.status === "Void";
  const finance = useFinanceBacaSaja();
  const final = finance || dok?.status === "Selesai";
  const draf = !id || dok?.status === "Draf";
  const isian = (r: Rencana): Baris => ({
    ...r, batch: formatNumber(r.batch),
    packing: Object.fromEntries(Object.entries(r.packing ?? {}).map(([id, nilai]) => [id, formatNumber(nilai)])),
  });
  const baris = edit ?? tersimpan.map(isian);
  const logRencana = (r: Pick<Rencana, "id">) => logs.filter((l) => l.rencanaId === r.id && statusLog(l) !== "Void");
  const batchMasak = (r: Pick<Rencana, "id">) => logRencana(r).reduce((total, l) => total + l.masak.batch, 0);
  const dikunci = (r: Pick<Rencana, "id" | "batchVoid">) => logRencana(r).length > 0 || !!r.batchVoid;
  const sudahDimasak = tersimpan.filter((r) => batchMasak(r) > 0);
  const akanBatal = tersimpan.filter((r) => batchMasak(r) + (r.batchVoid ?? 0) < r.batch);
  const dibatalkan = dibuat ? dokumen.filter((r) => r.void) : [];
  const adaSisaSebagian = akanBatal.some((r) => batchMasak(r) > 0);
  const bisaVoid = !draf && !final && akanBatal.length > 0;
  const namaProduk = (daftar: Rencana[]) => daftar.map((r) => dataBarang(katalog, r.produk).nama).join(", ");
  const jumlahBatal = formatNumber(akanBatal.length) + " produk";
  const jumlahBerjalan = formatNumber(sudahDimasak.length) + " produk sudah dimasak tetap berjalan.";
  const batch = (r: Baris) => desimal(r.batch) ?? 0;
  const angkaRencana = (r: Baris): Rencana => ({
    ...r, batch: batch(r), sisa: edit ? undefined : r.sisa,
    packing: Object.fromEntries(Object.entries(r.packing ?? {}).map(([id, nilai]) => [id, desimal(nilai) ?? 0])),
  });
  const rencana = baris.map(angkaRencana);
  const ringkasan = batalSemua ? dibatalkan : rencana;
  const kelompokBahan = bahanRencana(katalog, ringkasan, edit ? undefined : dok?.kebutuhan);
  const jumlahKemasan = jumlahRencana(ringkasan.flatMap((r) => varianRencana(katalog, r)).map((varian) => varian.jumlah));
  const kurang = kelompokBahan.flatMap((k) => k.baris).filter((r) => r.kurang > 0);
  const nomorCetak = dok?.nomor ?? "RP-" + hari.replaceAll("-", "");

  function catatWaktuCetak() {
    if (waktuCetak.current) waktuCetak.current.textContent = new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta",
    }).format(new Date());
  }

  function lupas() { setEdit(undefined); setGalat(""); setPesan(""); }
  function ubah(id: string, nilai: Partial<Baris>) {
    setEdit(baris.map((r) => r.produk === id ? { ...r, ...nilai } : r));
    setPesan("");
    setGalat("");
  }
  async function tulis(aksi: () => Promise<{ id: string }>, berhasil: string, awal?: string) {
    if (kunciSimpan.current) return;
    kunciSimpan.current = true;
    setSibuk(true);
    setGalat("");
    setPesan("");
    try {
      const hasil = await aksi();
      const tujuan = awal ?? hasil.id;
      setId(tujuan);
      setEdit(undefined);
      setKonfirmasi(false);
      setPesan(berhasil);
      kabariProduksi();
      detail.segarkan();
    } catch (error) {
      setGalat(error instanceof Error ? error.message : "Rencana belum bisa disimpan.");
    } finally {
      kunciSimpan.current = false;
      setSibuk(false);
    }
  }

  function simpan(simpanDraf: boolean) {
    if (!dibuat && daftar.some((r) => r.tanggal === hari))
      return setGalat("Rencana pada tanggal ini sudah ada. Buka dari daftar Rencana Produksi.");
    const masalah = validasiRencana(hari, hariIni(), baris.map((r) => {
      const p = produkRencana(katalog, r);
      return {
        produk: { nama: p?.nama ?? "Produk", jenis: p?.jenis ?? "Produk", aktif: !!p },
        batch: batch(r), pic: simpanDraf && !r.pic.trim() ? "-" : r.pic, standar: p?.hasil_standar ?? 0, terkunci: dikunci(r),
        packing: Object.entries(r.packing ?? {}).map(([id, nilai]) => {
          const varian = p?.kemasan.find((v) => v.id === id);
          return { isi: varian?.isi ?? 0, jumlah: nilai === "" ? null : desimal(nilai) ?? -1, dikenal: !!varian };
        }),
      };
    }));
    if (masalah) return setGalat(masalah);
    if (dok) setHasilSimpan(dok);
    return tulis(() => rpcProduksi("ck_simpan_rencana", { id, tanggal: hari, draf: simpanDraf,
      baris: rencana.map((r) => dikunci(r) ? { produk_id: r.produk } : {
        produk_id: r.produk, batch: r.batch, pic: r.pic.trim(), prioritas: r.prioritas,
        packing: Object.entries(r.packing ?? {}).map(([varian_id, jumlah]) => ({ varian_id, jumlah })),
      }),
    }), simpanDraf ? "Draf Rencana tersimpan." : "Rencana produksi tersimpan.");
  }

  return <DuaKolom jenis="produksi" kepala={<>
    <KepalaDetail judul="Rencana Produksi" identitas={dok?.nomor} status={batalSemua ? "Void" : dok?.status === "Draf" ? "Draf" : undefined}
      kembali={<Kembali href="/central-kitchen/rencana-produksi/" judul="Rencana Produksi" aksi={kembali} />} />
    <UmpanProduksi pesan={pesan} galat={galat} />
    {((id && detail.menyegarkan) || master.menyegarkan) && <GarisMemuat />}
    {master.galat && <GalatMuat galat={master.galat} coba={master.muat} ulangGalatBiasa />}
    {detail.galat && <GalatMuat galat={detail.galat} coba={detail.muat} ulangGalatBiasa />}
  </>} isi={<>
    <Card className={kartuIsian}>
      <div className="max-w-64"><Isian id="tanggal-rencana" label="Tanggal Produksi">
        <PilihTanggal id="tanggal-rencana" nilai={hari} disabled={dibuat} ubah={(v) => {
          lupas(); setTanggal(v);
          if (v < hariIni()) setGalat("Tanggal produksi sebelum hari ini tidak boleh disimpan.");
        }} />
      </Isian></div>
    </Card>
    <Card className={kartuIsian}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Produk yang Dimasak</h2>
        {!batalSemua && !final && <TombolAksi aksi="tambah" disabled={sibuk || (dibuat && !detail.data)} onClick={() => setPilih(baris.map((r) => r.produk))}>Atur Produk</TombolAksi>}
      </div>
      {baris.length || dibatalkan.length ? <TabelProduksi nama="Produk yang Dimasak" kolom={["Produk", "Batch", "PIC", "Prioritas"]} angka={["Batch"]}
        baris={[...baris, ...dibatalkan.map(isian)].map((r) => {
          const p = produkRencana(katalog, r);
          if (!p) return { id: r.id, nilai: [dataBarang(katalog, r.produk).nama, "—", "—", "—"] };
          const kunci = dikunci(r);
          const bacaSaja = kunci || !!r.void || final || sibuk;
          const angka = angkaRencana(r);
          const varian = varianRencana(katalog, angka);
          const sisa = sisaRencana(katalog, angka);
          const turunan = varian.map((v) => ({ id: v.id, nilai: [
            <div key="varian" className="pl-4"><span>{v.nama}</span>
              <p className="text-xs text-muted-foreground">isi {jumlahSatuan(v.isi, p.satuan)}</p></div>,
            <div key="jumlah" className="ml-auto w-20"><Angka label={"Jumlah " + v.nama + " " + p.nama}
              nilai={r.packing?.[v.id] ?? ""} desimal={0} disabled={bacaSaja}
              ubah={(nilai) => ubah(r.produk, { packing: { ...r.packing, [v.id]: nilai } })} /></div>,
            <span key="total" className="text-xs text-muted-foreground">{v.satuan}{v.jumlah > 0 && " · total " + jumlahSatuan(v.total, p.satuan)}</span>,
          ], rentangAkhir: 2 }));
          return { id: r.id || r.produk, kelompok: varian.length > 0, turunan: varian.length && !r.void ? [...turunan, {
            id: "sisa", rentang: 4,
            nilai: [<span key="sisa" className="pl-4 text-xs">{sisa < 0 ? "Melebihi hasil standar " : "Sisa belum dikemas ± "}{jumlahSatuan(Math.abs(sisa), p.satuan)}</span>],
            rentangAkhir: undefined,
          }] : turunan, nilai: [
            <div key="produk" className="w-28 truncate sm:w-48" title={p.nama}><p className="truncate">{p.nama}</p>
              {r.void ? <><Status nilai="Void" />
                <p className="break-words whitespace-normal text-xs text-muted-foreground">
                  {[r.alasanVoid, r.pelakuVoid, r.waktuVoid && waktuVoid.format(new Date(r.waktuVoid))].filter(Boolean).join(" · ")}
                </p></> :
                <p className="truncate text-xs text-muted-foreground">{p.jenis === "Sub Produk" && "Sub Produk · "}± {jumlahSatuan(hasilRencana(katalog, angka), p.satuan)} · {formatNumber(batchMasak(r))}/{formatNumber(angka.batch)} batch{logRencana(r).length > 0 && " · " + tahapLog(logRencana(r)[0], p.jenis)}{kunci && ", terkunci"}</p>}
              {!r.void && r.batchVoid ? <p className="text-xs text-muted-foreground">{r.batchVoid} batch Void · {r.alasanVoidSisa}</p> : null}</div>,
            <div key="batch" className="ml-auto w-20"><Angka label={"Batch " + p.nama} nilai={r.batch} desimal={0} disabled={bacaSaja} ubah={(batch) => ubah(r.produk, { batch })} /></div>,
            <div key="pic" className="w-40"><PIC label={"PIC " + p.nama} nilai={r.pic} disabled={bacaSaja} ubah={(pic) => ubah(r.produk, { pic })} /></div>,
            <div key="prioritas" className="w-28"><Pilih label={"Prioritas " + p.nama} nilai={r.prioritas} disabled={bacaSaja}
              pilihan={opsi(["Rendah", "Sedang", "Tinggi"])} ubah={(prioritas) => ubah(r.produk, { prioritas })} /></div>,
          ] };
        })} /> : <p className="text-sm text-muted-foreground">Belum ada produk pada tanggal ini.</p>}
    </Card>
    <Card className={kartuIsian}>
      <h2 className="font-semibold">Total Kebutuhan Bahan</h2>
      {ringkasan.length ? <TabelProduksi nama="Total Kebutuhan Bahan" kolom={["Bahan", "Stok tersedia", "Dibutuhkan", "Kurang"]}
        angka={["Stok tersedia", "Dibutuhkan", "Kurang"]} baris={kelompokBahan.map((k) => ({
          id: k.nama, kelompok: true, rentang: 4,
          nilai: [<span key="judul">{k.nama}{k.nama === "Bahan packing" && <span className="ml-2 text-xs font-normal text-muted-foreground">dari rencana packing</span>}</span>],
          turunan: k.baris.length ? k.baris.map((r) => ({ id: r.id, nilai: [
            r.nama, jumlahSatuan(r.stok, r.satuan), jumlahSatuan(r.butuh, r.satuan),
            r.kurang > 0 ? <span key="kurang" className="font-medium text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]">{jumlahSatuan(r.kurang, r.satuan)}</span> : "—",
          ] })) : [{ id: "kosong", rentang: 4, nilai: ["—"] }],
        }))} /> : <p className="text-sm text-muted-foreground">Pilih produk untuk melihat kebutuhan bahan.</p>}
    </Card>
    {tersimpan.length > 0 && <CetakRencana nomor={nomorCetak} status={dok?.status ?? "Draf"} rencana={tersimpan} katalog={katalog} kelompok={bahanRencana(katalog, tersimpan, dok?.kebutuhan)} waktuCetak={waktuCetak} />}
    <AturPilihan judul="Atur Produk" deskripsi="Pilih produk yang akan dimasak." namaPilihan="produk" kolomRincian="Satuan"
      opsi={katalog.versi.filter((p) => bolehPilihProdukRencana(p) && !dibatalkan.some((r) => r.produk === p.produk_id))
        .map((p) => ({
        id: p.produk_id, nama: p.nama, ...identitas.data?.get(p.produk_id), rincian: p.satuan, terkunci: baris.some((r) => r.produk === p.produk_id && dikunci(r)),
      }))}
      galat={identitas.galat ? { pesan: identitas.galat, coba: identitas.muat } : undefined}
      dipilih={pilih} ubah={setPilih} batal={() => setPilih(undefined)} terapkan={(idProduk) => {
        setEdit(idProduk.map((p) => baris.find((r) => r.produk === p) ??
          { id: "", tanggal: hari, produk: p, batch: "1", pic: "", prioritas: "Sedang" }));
        setPilih(undefined); setPesan(""); setGalat("");
      }} />
    {wa && <LampiranWhatsApp tutup={() => setWA(false)} dokumen={{
        judul: "Kirim Rencana ke WhatsApp",
        namaPenerima: "",
        pesan: "Halo Tim Dapur,\nberikut Rencana Produksi tanggal " + tanggalPesanWA(hari) +
          " (" + formatNumber(tersimpan.length) + " produk).\n— Snara Food Central Kitchen",
        berkas: "Rencana-" + nomorCetak + ".pdf",
        tampilanCetak: '[aria-label="Cetak Rencana Produksi"]',
      }} />}
    <DialogVoid open={konfirmasi} nama="Rencana"
      deskripsi={sudahDimasak.length
        ? (adaSisaSebagian ? "Sisa batch akan dibatalkan untuk " + jumlahBatal : jumlahBatal + " belum dimasak akan dibatalkan") + ": " + namaProduk(akanBatal) + ". " +
          formatNumber(sudahDimasak.length) + " produk sudah dimasak tetap berjalan: " + namaProduk(sudahDimasak) +
          ". Untuk membatalkannya, Void Log-nya."
        : "Produk yang belum dimasak dibatalkan. Log yang sudah tercatat tetap tersedia."}
      sibuk={sibuk} alasan={alasanVoid} isiAlasan={setAlasanVoid} tutup={() => setKonfirmasi(false)} labelAksi="Void Rencana"
      konfirmasi={() => {
        if (!id) return;
        if (dok) setHasilSimpan(dok);
        void tulis(() => rpcProduksi("ck_void_rencana", { id, baris: akanBatal.map((r) => r.id), alasan_void: alasanVoid.trim() }),
          sudahDimasak.length ? jumlahBatal + " dibatalkan. " + jumlahBerjalan : "Rencana produksi di-Void.", id);
      }} />
  </>} ringkasan={<KartuRingkasan judul="Ringkasan Rencana" baris={[
    ["Produk", formatNumber(ringkasan.length)],
    ["Total batch", formatNumber(jumlahRencana(ringkasan.map((r) => r.batch)))],
    ["Kemasan direncanakan", formatNumber(jumlahKemasan)],
    ["Bahan kurang", formatNumber(kurang.length)],
  ]} tambahan={kurang.length > 0 && <>
    {kurang.map((r) => <div key={r.id} className="space-y-1">
      <Status nilai="Menipis" />
      <p className="text-sm">{r.nama} kurang {jumlahSatuan(r.kurang, r.satuan)}</p>
    </div>)}
    <p className="text-xs text-muted-foreground">Rencana tetap bisa disimpan.</p>
  </>} />} angka={{ label: "Bahan kurang", nilai: formatNumber(kurang.length) }} tindakan={batalSemua ? null : {
    sekunder: [
      bisaVoid && { aksi: "void", label: "Void", merusak: true, disabled: sibuk || !detail.data,
        jalankan: () => { setAlasanVoid(""); setKonfirmasi(true); } },
      tersimpan.length > 0 && { aksi: "wa", label: "Kirim ke WA", jalankan: () => { catatWaktuCetak(); setWA(true); } },
      !final && tersimpan.length > 0 && { aksi: "cetak", label: "Cetak", jalankan: () => { catatWaktuCetak(); window.print(); } },
      !finance && { aksi: "batal", label: "Batal", prioritas: 1, jalankan: kembali },
      !finance && draf && { aksi: "draf", label: "Simpan Draf", disabled: sibuk || (dibuat && !detail.data), jalankan: () => simpan(true) },
    ],
    utama: !final ? <TombolAksi aksi="simpan" utama disabled={sibuk || (dibuat && !detail.data)}
      onClick={() => simpan(false)}>Simpan</TombolAksi>
      : tersimpan.length > 0 && <TombolAksi aksi="cetak" utama onClick={() => { catatWaktuCetak(); window.print(); }}>Cetak</TombolAksi>,
  }} />;
}
