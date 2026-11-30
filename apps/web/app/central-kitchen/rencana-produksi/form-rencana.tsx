"use client";

import { useRef, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from "@ssn/ui/components/alert-dialog";
import { bolehPilihProdukRencana, formatNumber, jumlahRencana, rencanaTerkunci, validasiRencana } from "@ssn/domain";
import { labelPeran } from "@ssn/domain/peran";
import { Card } from "../../gaya/b/_ui/card";
import { useAkses } from "../../masuk/sesi";
import { KepalaDetail } from "../_bersama/kepala-detail";
import { Status } from "../_bersama/status";
import { PilihTanggal } from "../_bersama/pilih-tanggal";
import { tombolUtamaHP } from "../_bersama/tabel";
import { TindakanCetak, tanggalPesanWA } from "../_bersama/kirim-wa";
import { kartuIsian } from "../_bersama/kartu-catatan";
import { desimal, hariIni, idBaru, logRencana, simpanSesi, statusLog, stokKini, type Sesi, type Rencana } from "../log-produksi/sesi";
import { produk, cariProduk, prioritas } from "./contoh";
import { Angka, Isian, jumlahSatuan, Kembali, LencanaPrototipe, opsi, PIC, Pilih, TabelProduksi, UmpanProduksi } from "./tampilan";
import { AturPilihan } from "./atur-pilihan";
import { DuaKolom } from "../_bersama/dua-kolom";
import { KartuRingkasan } from "./kartu-ringkasan";

import { CetakRencana } from "./cetak-rencana";
import { bahanRencana, hasilRencana, sisaRencana, varianRencana } from "./rencana-packing";

type Baris = Omit<Rencana, "batch" | "packing"> & { packing?: Partial<Record<keyof NonNullable<Rencana["packing"]>, string>>; batch: string };

const terkunci = (sesi: Sesi, id: string) => rencanaTerkunci(logRencana(sesi, id) ? { status: "Tersimpan" } : null);

export function FormRencana({ sesi, tanggalAwal, baru, kembali }: {
  sesi: Sesi; tanggalAwal: string; baru: boolean; kembali: () => void;
}) {
  const akses = useAkses();
  const waktuCetak = useRef<HTMLTimeElement>(null);
  const [hari, setTanggal] = useState(tanggalAwal);
  const [dibuat, setDibuat] = useState(!baru);
  const [edit, setEdit] = useState<Baris[]>();
  const [pilih, setPilih] = useState<string[]>();
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [pesan, setPesan] = useState("");
  const [galat, setGalat] = useState("");
  const dokumen = sesi.rencana.filter((r) => r.tanggal === hari);
  const tersimpan = dibuat ? dokumen.filter((r) => !r.void) : [];
  const batalSemua = dibuat && dokumen.length > 0 && !tersimpan.length;
  const isian = (r: Rencana): Baris => ({
    ...r, batch: formatNumber(r.batch),
    packing: Object.fromEntries(Object.entries(r.packing ?? {}).map(([id, nilai]) => [id, formatNumber(nilai)])),
  });
  const baris = edit ?? tersimpan.map(isian);
  const dikunci = (r: Pick<Rencana, "id">) => terkunci(sesi, r.id);
  const sudahDimasak = tersimpan.filter(dikunci);
  const akanBatal = tersimpan.filter((r) => !dikunci(r));
  const dibatalkan = dibuat ? dokumen.filter((r) => r.void) : [];
  const bisaVoid = akanBatal.length > 0;
  const namaProduk = (daftar: Rencana[]) => daftar.map((r) => cariProduk(r.produk).nama).join(", ");
  const jumlahBatal = formatNumber(akanBatal.length) + " produk";
  const jumlahBerjalan = formatNumber(sudahDimasak.length) + " produk sudah dimasak tetap berjalan.";
  const saldo = stokKini(sesi);
  const batch = (r: Baris) => desimal(r.batch) ?? 0;
  const angkaRencana = (r: Baris): Rencana => ({
    ...r, batch: batch(r),
    packing: Object.fromEntries(Object.entries(r.packing ?? {}).map(([id, nilai]) => [id, desimal(nilai) ?? 0])),
  });
  const rencana = baris.map(angkaRencana);
  const ringkasan = batalSemua ? dibatalkan : rencana;
  const kelompokBahan = bahanRencana(ringkasan, saldo);
  const jumlahKemasan = jumlahRencana(ringkasan.flatMap(varianRencana).map((varian) => varian.jumlah));
  const kurang = kelompokBahan.flatMap((k) => k.baris).filter((r) => r.kurang > 0);
  const nomorCetak = "RP-" + hari.replaceAll("-", "");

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
  function simpan() {
    if (hari < hariIni()) return setGalat("Tanggal produksi sebelum hari ini tidak boleh disimpan.");
    if (!dibuat && dokumen.length) return setGalat("Rencana pada tanggal ini sudah ada. Buka dari daftar Rencana Produksi.");
    const masalah = validasiRencana(hari, hariIni(), baris.map((r) => {
      const p = cariProduk(r.produk);
      return {
        produk: { ...p, aktif: p.versi > 0 }, batch: batch(r), pic: r.pic, standar: p.standar, terkunci: dikunci(r),
        packing: Object.entries(r.packing ?? {}).map(([id, nilai]) => {
          const varian = p.kemasan.find((v) => v.id === id);
          return { isi: varian?.isi ?? 0, jumlah: nilai === "" ? null : desimal(nilai) ?? -1, dikenal: !!varian };
        }),
      };
    }));
    if (masalah) return setGalat(masalah);
    const dibuatOleh = akses.status === "aktif" ? labelPeran[akses.peran] : "—";
    const data = rencana.map((r): Rencana => ({
      ...r, dibuatOleh: r.dibuatOleh ?? dibuatOleh, id: r.id || idBaru("RP", hari),
      nomorLog: r.nomorLog ?? idBaru("LP", hari), tanggal: hari, pic: r.pic.trim(),
    }));
    simpanSesi((s) => ({ ...s, rencana: [
      ...s.rencana.filter((r) => r.tanggal !== hari || r.void || terkunci(s, r.id) && !data.some((x) => x.id === r.id)),
      ...data,
    ] }));
    setDibuat(true);
    lupas();
    setPesan("Rencana produksi tersimpan.");
  }

  return <DuaKolom jenis="produksi" kepala={<>
    <LencanaPrototipe />
    <KepalaDetail judul="Rencana Produksi" status={batalSemua ? "Void" : undefined}
      kembali={<Kembali href="/central-kitchen/rencana-produksi/" judul="Rencana Produksi" aksi={kembali} />} />
    <UmpanProduksi pesan={pesan} galat={galat} />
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
        {!batalSemua && <Button variant="outline" onClick={() => setPilih(baris.map((r) => r.produk))}><Plus aria-hidden="true" className="size-4" /> Atur Produk</Button>}
      </div>
      {baris.length || dibatalkan.length ? <TabelProduksi nama="Produk yang Dimasak" kolom={["Produk", "Batch", "PIC", "Prioritas"]} angka={["Batch"]}
        baris={[...baris, ...dibatalkan.map(isian)].map((r) => {
          const p = cariProduk(r.produk);
          const kunci = dikunci(r);
          const bacaSaja = kunci || !!r.void;
          const angka = angkaRencana(r);
          const varian = varianRencana(angka);
          const sisa = sisaRencana(angka);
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
              {r.void ? <Status nilai="Void" /> :
                <p className="truncate text-xs text-muted-foreground">{p.jenis === "Sub Produk" && "Sub Produk · "}± {jumlahSatuan(hasilRencana(angka), p.satuan)} · {statusLog(logRencana(sesi, r.id))}{kunci && ", terkunci"}</p>}</div>,
            <div key="batch" className="ml-auto w-20"><Angka label={"Batch " + p.nama} nilai={r.batch} desimal={0} disabled={bacaSaja} ubah={(batch) => ubah(r.produk, { batch })} /></div>,
            <div key="pic" className="w-40"><PIC label={"PIC " + p.nama} nilai={r.pic} disabled={bacaSaja} ubah={(pic) => ubah(r.produk, { pic })} /></div>,
            <div key="prioritas" className="w-28"><Pilih label={"Prioritas " + p.nama} nilai={r.prioritas} disabled={bacaSaja}
              pilihan={opsi(prioritas)} ubah={(prioritas) => ubah(r.produk, { prioritas })} /></div>,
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
    {tersimpan.length > 0 && <CetakRencana rencana={tersimpan} saldo={saldo} waktuCetak={waktuCetak} />}
    <AturPilihan judul="Atur Produk" deskripsi="Pilih produk yang akan dimasak." namaPilihan="produk" kolomRincian="Satuan"
      opsi={produk.filter((p) => bolehPilihProdukRencana({ ...p, aktif: p.versi > 0 })).map((p) => ({
        id: p.id, nama: p.nama, rincian: p.satuan, terkunci: baris.some((r) => r.produk === p.id && dikunci(r)),
      }))}
      dipilih={pilih} ubah={setPilih} batal={() => setPilih(undefined)} terapkan={(idProduk) => {
        setEdit(idProduk.map((p) => baris.find((r) => r.produk === p) ??
          { id: "", tanggal: hari, produk: p, batch: "1", pic: "", prioritas: "Sedang" }));
        setPilih(undefined); setPesan(""); setGalat("");
      }} />
    <AlertDialog open={konfirmasi} onOpenChange={setKonfirmasi}>
      <AlertDialogContent>
        <AlertDialogTitle>Void Rencana?</AlertDialogTitle>
        <AlertDialogDescription>{sudahDimasak.length
          ? jumlahBatal + " belum dimasak akan dibatalkan: " + namaProduk(akanBatal) + ". " +
            formatNumber(sudahDimasak.length) + " produk sudah dimasak tetap berjalan: " + namaProduk(sudahDimasak) +
            ". Untuk membatalkannya, Void Log-nya."
          : "Produk yang belum dimasak dibatalkan. Log yang sudah tercatat tetap tersedia."}</AlertDialogDescription>
        <AlertDialogFooter><AlertDialogCancel>Batal</AlertDialogCancel><AlertDialogAction onClick={() => {
          const idBatal = new Set(akanBatal.map((r) => r.id));
          simpanSesi((s) => ({ ...s, rencana: s.rencana.map((r) => idBatal.has(r.id) && !terkunci(s, r.id) ? { ...r, void: true } : r) }));
          lupas();
          setPesan(sudahDimasak.length ? jumlahBatal + " dibatalkan. " + jumlahBerjalan : "Rencana produksi di-Void.");
        }}>Void Rencana</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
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
  </>} />} angka={{ label: "Bahan kurang", nilai: formatNumber(kurang.length) }} tindakan={batalSemua ? null : <>
    {bisaVoid && <Button variant="outline" className={tombolUtamaHP + " border-destructive/35 text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))] hover:bg-destructive/10"} onClick={() => setKonfirmasi(true)}>Void</Button>}
    {tersimpan.length > 0 && <div onFocus={catatWaktuCetak} className="[&>button]:w-full [&>button]:min-h-11 md:[&>button]:min-h-0">
      <TindakanCetak cetak={() => { catatWaktuCetak(); window.print(); }} dokumen={{
        judul: "Kirim Rencana ke WhatsApp",
        namaPenerima: "",
        pesan: "Halo Tim Dapur,\nberikut Rencana Produksi tanggal " + tanggalPesanWA(hari) +
          " (" + formatNumber(tersimpan.length) + " produk).\n— Snara Food Central Kitchen",
        berkas: "Rencana-" + nomorCetak + ".pdf",
        tampilanCetak: '[aria-label="Cetak Rencana Produksi"]',
      }} />
    </div>}
    <Button variant="outline" className={tombolUtamaHP} onClick={kembali}>Batal</Button>
    <Button className={tombolUtamaHP + (tersimpan.length ? "" : " col-span-2")} onClick={simpan}>Simpan</Button>
  </>} />;
}
