"use client";

import { useRef, useState, type ReactNode } from "react";
import { Info } from "lucide-react";
import { flushSync } from "react-dom";
import { db } from "@ssn/db";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@ssn/ui/components/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@ssn/ui/components/tabs";
import { Switch } from "@ssn/ui/components/switch";
import { bulanAcuanJadwal } from "../../../../../packages/domain/src/hrd/kebutuhan-jadwal";
import { formatRupiah } from "../../central-kitchen/_bersama/format-rupiah";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { GalatMuat } from "../../central-kitchen/_bersama/muat";
import { PilihBulan } from "../../central-kitchen/_bersama/pilih-bulan";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { useBulanJadwal } from "./bulan";
import { angkaLokal, periksaRPC } from "./data";
import { KonfirmasiImpor, periksaHariImpor, statusBerkasMajoo, type BerkasMajoo } from "./konfirmasi-impor";
import { TabelJadwal, type LayarTab, type PesanJadwal } from "./tabel-jadwal";

export function Omzet(layar: LayarTab) {
  const { hari_ini, outlet, boleh_ubah, bulan_omzet } = layar.data;
  const acuan = bulanAcuanJadwal(hari_ini) + "-01";
  const [bulan, pilihBulan] = useState(acuan);
  const [outletDipilih, pilihOutlet] = useState(outlet[0]?.id ?? "");
  const hasilBulan = useBulanJadwal(bulan);
  const [daftar, setDaftar] = useState<BerkasMajoo[]>([]);
  const [hariImpor, setHariImpor] = useState<Awaited<ReturnType<typeof periksaHariImpor>>>();
  const [galatImpor, setGalatImpor] = useState<string>();
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState<PesanJadwal>();
  const input = useRef<HTMLInputElement>(null);
  const batalPanduan = useRef<HTMLButtonElement>(null);
  const pemicuPanduan = useRef<HTMLButtonElement>(null);
  const [panduan, setPanduan] = useState(false);
  function bukaPanduan(tombol: HTMLButtonElement) {
    pemicuPanduan.current = tombol;
    setPanduan(true);
  }
  const semuaHasil = daftar.flatMap((baris) => "hasil" in baris ? [baris.hasil] : []);
  const bolehSimpan = !!hariImpor && semuaHasil.length === daftar.length && semuaHasil.length > 0 &&
    semuaHasil.every((x) => !statusBerkasMajoo(x, semuaHasil));
  const namaOutlet = new Map(outlet.map(({ id, nama }) => [id, id + " · " + nama]));

  function tutupImpor() {
    setDaftar([]);
    setHariImpor(undefined);
    setGalatImpor(undefined);
  }

  async function pilihBerkas(files: File[]) {
    if (!files.length || !boleh_ubah || sibuk) return;
    tutupImpor();
    setSibuk(true);
    setPesan(undefined);
    try {
      if (files.length > 20) throw new Error("Pilih maksimal 20 berkas.");
      const { bacaBerkasMajoo } = await import("./baca-majoo");
      const berikut: BerkasMajoo[] = [];
      for (const file of files) {
        try {
          berikut.push({ nama: file.name, hasil: await bacaBerkasMajoo(file, outlet, hari_ini) });
        } catch (e) {
          berikut.push({ nama: file.name, galat: e instanceof Error ? e.message : "Berkas tidak terbaca." });
        }
      }
      const fileTerbaca = berikut.flatMap((berkas) => "hasil" in berkas ? [berkas.hasil] : []);
      try {
        setHariImpor(await periksaHariImpor(fileTerbaca));
      } catch {
        setGalatImpor("Data omzet tersimpan belum bisa diperiksa. Batal lalu pilih berkas lagi.");
      }
      setDaftar(berikut);
    } catch (e) {
      setPesan({ teks: e instanceof Error ? e.message : "Berkas tidak bisa dibaca.", gagal: true });
    } finally {
      setSibuk(false);
    }
  }

  async function simpan() {
    if (!bolehSimpan || !boleh_ubah || sibuk) return;
    setSibuk(true);
    setGalatImpor(undefined);
    try {
      const data = semuaHasil.map((item) => item.impor);
      const hasil = await db().rpc("hrd_impor_omzet_jadwal", { data });
      periksaRPC(hasil.error);
      const terbaru = data.map(({ outlet_id, hari }) => ({ outlet_id, tanggal: hari.at(-1)!.tanggal }))
        .reduce((akhir, berkas) => berkas.tanggal > akhir.tanggal ? berkas : akhir);
      pilihBulan(terbaru.tanggal.slice(0, 7) + "-01");
      pilihOutlet(terbaru.outlet_id);
      tutupImpor();
      setPesan({ teks: "Impor omzet selesai. " + angkaLokal(hasil.data ?? 0) + " baris harian diproses." });
      hasilBulan.segarkan();
      layar.segarkan();
    } catch (e) {
      setGalatImpor(e instanceof Error ? e.message : "Impor belum tersimpan.");
    } finally {
      setSibuk(false);
    }
  }

  async function aturAbaikan(tanggal: string, abaikan: boolean) {
    setSibuk(true);
    setPesan(undefined);
    try {
      const hasil = await db().rpc("hrd_abaikan_omzet_jadwal", { p_tanggal: tanggal, p_abaikan: abaikan });
      periksaRPC(hasil.error);
      hasilBulan.segarkan();
      setPesan({ teks: abaikan ? "Omzet tanggal ini diabaikan untuk semua Outlet." : "Omzet tanggal ini dipakai lagi." });
    } catch (e) {
      setPesan({ teks: e instanceof Error ? e.message : "Tanda Abaikan belum tersimpan.", gagal: true });
    } finally {
      setSibuk(false);
    }
  }

  const omzet = (hasilBulan.data?.omzet ?? []).filter(({ tanggal }) => tanggal.startsWith(bulan.slice(0, 7)));
  const tabOutlet = new Map(namaOutlet);
  for (const { outlet_id } of omzet) {
    if (!tabOutlet.has(outlet_id)) tabOutlet.set(outlet_id, outlet_id);
  }
  const outletAktif = tabOutlet.has(outletDipilih) ? outletDipilih : tabOutlet.keys().next().value ?? "";
  const abaikan = new Set(hasilBulan.data?.abaikan);
  function bungkusOutlet(isi: ReactNode) {
    return <Tabs value={outletAktif} onValueChange={pilihOutlet} activationMode="manual" className="min-h-0 min-w-0 flex-1 gap-4">
      <div className="min-w-0 overflow-x-auto border-b">
        <TabsList variant="line" aria-label="Outlet">
          {[...tabOutlet].map(([id, label]) => <TabsTrigger key={id} value={id}>{label}</TabsTrigger>)}
        </TabsList>
      </div>
      <TabsContent value={outletAktif} className="flex min-h-0 min-w-0 flex-col gap-4">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Info aria-hidden className="size-4 shrink-0" />Abaikan berlaku untuk semua Outlet pada tanggal itu
        </p>
        {isi}
      </TabsContent>
    </Tabs>;
  }
  const opsi = [...new Set([acuan, bulan, ...bulan_omzet])];

  return <TabelJadwal layar={layar} sibuk={sibuk} pesan={pesan}
    kunciHalaman={bulan + outletAktif} bungkusIsi={outletAktif ? bungkusOutlet : undefined} tabel={{
    judul: "Omzet harian",
    kolom: ["Tanggal", "Abaikan", "Transaksi", "Omzet"],
    kolomAngka: ["Transaksi", "Omzet"],
    rows: omzet.filter(({ outlet_id }) => outlet_id === outletAktif).map(({ tanggal, outlet_id, transaksi, omzet }) => ({
      id: tanggal + "-" + outlet_id,
      sel: [formatTanggal(tanggal), <Switch key="abaikan" aria-label={"Abaikan " + formatTanggal(tanggal) + " untuk semua Outlet"}
        checked={abaikan.has(tanggal)} disabled={sibuk || !boleh_ubah || hasilBulan.menyegarkan}
        onCheckedChange={(aktif) => void aturAbaikan(tanggal, aktif)} />,
      angkaLokal(transaksi), formatRupiah(omzet, true)],
    })),
    memuat: hasilBulan.menyegarkan && !hasilBulan.data,
    pesan: hasilBulan.galat && <GalatMuat galat={hasilBulan.galat} coba={hasilBulan.muat} ulangGalatBiasa />,
    kosong: {
      judul: "Belum ada data omzet pada periode ini", catatan: "Pilih berkas Majoo untuk mengisi omzet.",
      reset: bulan !== acuan && (() => pilihBulan(acuan)),
      aksi: boleh_ubah && <TombolAksi aksi="import" utama disabled={sibuk}
        onClick={(e) => bukaPanduan(e.currentTarget)}>Pilih berkas Majoo</TombolAksi>,
    },
    toolbar: <>
      <PilihBulan label="Periode omzet" nilai={bulan} ubah={pilihBulan} opsi={opsi} disabled={sibuk} />
      {boleh_ubah && <TombolAksi aksi="import" disabled={sibuk} onClick={(e) => bukaPanduan(e.currentTarget)}>Pilih berkas Majoo</TombolAksi>}
      {boleh_ubah && <input ref={input} hidden type="file" accept=".xlsx" aria-label="Berkas Majoo" multiple
        onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ""; void pilihBerkas(files); }} />}
    </>,
  }}>
    <Dialog open={panduan} onOpenChange={setPanduan}>
      <DialogContent
        onOpenAutoFocus={(e) => { e.preventDefault(); batalPanduan.current?.focus(); }}
        onCloseAutoFocus={(e) => { e.preventDefault(); pemicuPanduan.current?.focus(); }}>
        <DialogHeader className="text-left">
          <DialogTitle>Sebelum pilih berkas Majoo</DialogTitle>
          <DialogDescription>Pilih berkas Detail Penjualan (.xlsx) dari Majoo, satu berkas untuk satu Outlet.</DialogDescription>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Setelah tersimpan, tanggal yang tidak wajar (mis. ada acara atau Outlet tutup) bisa ditandai Abaikan supaya tidak ikut menghitung kebutuhan orang. Tanda pada satu tanggal berlaku untuk semua Outlet.
        </p>
        <DialogFooter className="max-sm:grid max-sm:grid-cols-2">
          <TombolAksi type="button" aksi="batal" ref={batalPanduan} onClick={() => setPanduan(false)}>Batal</TombolAksi>
          <TombolAksi type="button" aksi="import" utama onClick={() => {
            flushSync(() => setPanduan(false));
            input.current?.click();
          }}>Pilih berkas</TombolAksi>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <KonfirmasiImpor daftar={daftar} semua={semuaHasil} namaOutlet={namaOutlet} hari={hariImpor}
      galat={galatImpor} sibuk={sibuk} bolehSimpan={bolehSimpan} tutup={tutupImpor}
      simpan={() => void simpan()} kembaliFokus={() => pemicuPanduan.current?.focus()}
      hapus={(indeks) => setDaftar((lama) => lama.filter((_, i) => i !== indeks))} />
  </TabelJadwal>;
}
