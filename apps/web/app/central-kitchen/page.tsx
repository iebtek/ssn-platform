"use client";

import { useEffect, useState } from "react";
import { formatNumber, ringkasJadwalOpname, tahapTampilanLog } from "@ssn/domain";
import { CircleDashed, CircleMinus } from "lucide-react";
import { Badge } from "../gaya/b/_ui/badge";
import { useFinanceBacaSaja } from "./_bersama/finance-baca-saja";
import { supplierCK } from "./_bersama/master-ck";
import { panaskanCacheDaftar } from "./_bersama/cache-ck";
import { GarisMemuat, useMuatDaftar } from "./_bersama/muat";
import { Status } from "./_bersama/status";
import { hariIni, tanggal } from "./_bersama/tanggal-ck";
import { ambilBeranda, produksiKosong, selisihHari, susunOpname, tanggalPendek, type DataBeranda } from "./beranda/data";
import { Angka, Daftar, DataBelumSiap, gridAngka, gridDaftar, KartuDataBelumSiap, Lencana, teksMerah, type CobaDataBeranda } from "./beranda/kartu";
import { Ringkasan } from "./beranda/ringkasan";

const WIB = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Jakarta" });
const tanggalLengkap = new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeZone: "UTC" });
const qty = (n: number, unit?: string | null) => formatNumber(n) + (unit ? " " + unit : "");

function DrafOpname() {
  return <Badge className="bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200">
    <CircleDashed aria-hidden="true" />Draf
  </Badge>;
}

function Tindakan({ data, hari, status }: {
  data?: DataBeranda; hari: string; status: CobaDataBeranda;
}) {
  const finance = useFinanceBacaSaja();
  const { rencana, kurang, belumDikemas } = data?.produksi ?? produksiKosong;
  const opname = data && susunOpname(data);
  const kurangRencana = new Set(kurang.map((b) => b.id));
  const stok = (data?.stok ?? []).filter((b) => b.jenis !== "bahan" || !kurangRencana.has(b.id));
  const minus = (data?.stok ?? []).filter((b) => b.status === "Minus").length;
  const produksi = data?.produksi as (DataBeranda["produksi"] & { hariIni?: {
    batchDimasak: number; batchRencana: number; log: number; selesai: number; tahapDipacking: number; tahapPeriksa: number;
  } }) | undefined;
  const produksiHari = produksi?.hariIni;
  const telat = data?.telat ?? [];
  const jenisTelat = [...new Set(telat.map((t) => t.jenis))].map((jenis) =>
    telat.filter((t) => t.jenis === jenis).length + " " + jenis).join(" · ");
  return (
    <>
      <h2 className="text-base font-semibold">Perlu tindakan hari ini</h2>
      <div className={gridAngka} data-kisi-angka>
        <Angka judul="Perlu dibeli" nilai={data ? kurang.length + stok.length : "—"} unit="barang"
          badge={data && <Badge variant="outline" className={minus ? "border-transparent bg-destructive/10 " + teksMerah : undefined}>
            {minus > 0 && <CircleMinus aria-hidden="true" />}{minus} Minus
          </Badge>}
          baris1={`${kurang.length} kurang untuk rencana`} baris2={data ? `${stok.length} di bawah Min atau minus` : "Stok asli belum tersedia"} />
        {data ? <Angka judul="Produksi hari ini" nilai={(produksiHari?.selesai ?? 0) + "/" + (produksiHari?.log ?? 0)} unit="selesai" bungkusCatatan
          badge={<Badge variant="outline">{tanggalPendek(hari)}</Badge>}
          baris1={`sedang dipacking ${produksiHari?.tahapDipacking ?? 0} · perlu diperiksa ${produksiHari?.tahapPeriksa ?? 0}`}
          baris2={`dimasak ${formatNumber(produksiHari?.batchDimasak ?? 0)} dari rencana ${formatNumber(produksiHari?.batchRencana ?? 0)} batch`} /> : <KartuDataBelumSiap judul="Produksi hari ini" status={status} />}
        {opname ? (
          <Angka judul="Opname hari ini" nilai={opname.hitung.sudah + "/" + opname.hitung.target} unit="sudah" tampilanOpname
            badge={<Badge variant="outline" className="h-6 rounded-full px-2">Target {opname.hitung.target}</Badge>}
            baris1={`${opname.hitung.target - opname.hitung.sudah} belum diopname`}
            baris2={`+${opname.hitung.terlewat} terlewat · ${opname.bahan} bahan, ${opname.produk} produk`} />
        ) : <KartuDataBelumSiap judul="Opname hari ini" status={status} />}
        {data ? (
          <Angka judul="Telat Input" nilai={telat.length} unit="dokumen"
            badge={<Lencana jenis="peringatan">7 hari</Lencana>}
            baris1={jenisTelat || "Belum ada dokumen telat"} baris2="Diinput sesudah opname" />
        ) : <KartuDataBelumSiap judul="Telat Input" status={status} />}
      </div>
      <div className={gridDaftar} data-tindakan>
        <Daftar judul="Produksi hari ini" tambahan={!data && <DataBelumSiap {...status} />} catatan={`Rencana Produksi ${tanggalPendek(hari)}`} lebar="luas"
          tautan={[["Buka Log Produksi", "log-produksi"]]} grup={[
            { baris: rencana.map((r) => ({ id: r.id, nama: r.nama, catatan: `${r.batch} batch · ${r.nomor}`,
              nilai: <Status nilai={tahapTampilanLog(r.bisaDikemas ? "Dimasak" : r.status, !!r.bisaDikemas)} /> })) },
            { judul: "Belum dikemas dari hari sebelumnya", baris: belumDikemas.map((b) => ({
              id: b.id, nama: b.nama, catatan: `${b.nomor} · masak ${tanggalPendek(b.tanggal)}`,
              nilai: <>sisa {qty(b.sisa, b.satuan)}<Lencana jenis="jam">{selisihHari(b.tanggal, hari)} hari</Lencana></>,
            })) },
          ]} />
        {opname ? <Daftar judul="Opname hari ini" catatan={`${opname.hitung.sudah} dari ${opname.hitung.target} sudah diopname · sesuai jadwal di Bahan Baku dan Acuan Produksi`} lebar="sempit"
          tautan={[[finance ? "Buka Stok Opname" : "Mulai Stok Opname", "stok-opname"]]} grup={[
            { baris: opname.target.map((b) => ({
              id: b.id, nama: b.nama,
              catatan: ringkasJadwalOpname(b.jadwal) + (b.status === "sudah" && b.nomor ? " · " + b.nomor
                : b.status === "draf" && b.draf_nomor ? " · " + b.draf_nomor : ""),
              nilai: b.status === "sudah" ? <Lencana jenis="sudah">Sudah</Lencana>
                : b.status === "draf" ? <DrafOpname /> : <Status nilai="Belum" />,
            })) },
            { judul: "Terlewat dari periode sebelumnya", baris: opname.terlewat.map((b) => ({
              id: b.id, nama: b.nama, catatan: ringkasJadwalOpname(b.jadwal) + " · jadwal " + tanggalPendek(b.jatuh),
              nilai: b.status === "draf" ? <DrafOpname /> : <Lencana jenis="peringatan">Terlewat</Lencana>, warna: "kuning",
            })) },
          ]} /> : <KartuDataBelumSiap judul="Opname hari ini" status={status} className="lg:col-span-3" />}
        <Daftar judul="Stok perlu dibeli" tambahan={!data && <DataBelumSiap {...status} />} catatan="Kurang untuk rencana, lalu di bawah Min atau minus" lebar="luas"
          tautan={[["Buka Purchase Order", "purchase-order"]]} grup={[
            { baris: kurang.map((b) => ({
              id: b.id, nama: b.nama, catatan: `butuh ${qty(b.butuh, b.satuan)} · stok ${qty(b.stok, b.satuan)} · rencana`,
              nilai: <span className={teksMerah}>−{qty(b.kurang, b.satuan)}</span>, warna: "kuning",
            })) },
            { judul: "Di bawah Min atau minus", baris: stok.map((b) => ({
              id: b.id, nama: b.nama, catatan: b.jenis === "produk" ? "Produk" : `Bahan · Min ${b.minimum == null ? "—" : qty(b.minimum, b.satuan)}`,
              nilai: <>{qty(b.saldo, b.satuan)}{b.status === "Minus" ? <Status nilai="Minus" /> : <Lencana jenis="peringatan">Di bawah Min</Lencana>}</>,
              warna: b.status === "Minus" ? "merah" : "kuning",
            })) },
          ]} />
        {data ? <Daftar judul="Telat Input" catatan="Diinput sesudah opname, 7 hari terakhir" lebar="sempit"
          tautan={[["Buka Inventori Stok", "inventori-stok"]]} grup={[{ baris: telat.map((b) => ({
            id: b.id, nama: b.nomor, catatan: `${b.jenis} ${tanggalPendek(b.tanggal)} · disimpan ${tanggalPendek(b.simpan)} · opname ${tanggalPendek(b.opname)}`,
            nilai: <Lencana jenis="jam">+{selisihHari(b.tanggal, b.simpan)} hari</Lencana>, warna: "kuning",
          })) }]} /> : <KartuDataBelumSiap judul="Telat Input" status={status} className="lg:col-span-3" />}
      </div>
    </>
  );
}

export default function Dashboard() {
  const { data, galat, muat } = useMuatDaftar(ambilBeranda, "ck:beranda");
  const [dicoba, setDicoba] = useState(false);
  const status = { galat: !!galat, coba: () => { setDicoba(true); muat(); } };
  useEffect(() => {
    function siapkan(event: Event) {
      if (!(event.target instanceof Element) ||
        !event.target.closest('nav[aria-label="Menu Central Kitchen"]')) return;
      if (event instanceof KeyboardEvent && event.key !== "Enter" && event.key !== " ") return;
      const jalan = event.target.closest("a[href]")?.getAttribute("href");
      const panaskan = async () => {
        switch (jalan) {
          case "/central-kitchen/bahan-baku/": {
            const { daftarBahan } = await import("./bahan-baku/data");
            await panaskanCacheDaftar("bahan-baku", daftarBahan);
            break;
          }
          case "/central-kitchen/supplier/":
            await panaskanCacheDaftar("supplier", supplierCK);
            break;
          case "/central-kitchen/data-pembeli/": {
            const { daftarPembeli } = await import("./data-pembeli/data");
            await panaskanCacheDaftar("pembeli", daftarPembeli);
            break;
          }
          case "/central-kitchen/inventori-stok/": {
            const { katalog, periode, periodeAwal, kunciRekap } = await import("./inventori-stok/data");
            const [mulai, akhir] = periodeAwal();
            await Promise.all([
              panaskanCacheDaftar("stok:katalog", katalog),
              panaskanCacheDaftar(kunciRekap(mulai, akhir), () => periode(mulai, akhir)),
            ]);
            break;
          }
          case "/central-kitchen/purchase-order/":
          case "/central-kitchen/faktur-pembelian/": {
            const jenis = jalan.includes("faktur") ? "faktur" : "po";
            const { katalog } = await import("./purchase-order/data");
            await panaskanCacheDaftar("pembelian:" + jenis, () => katalog(jenis));
            break;
          }
          case "/central-kitchen/stok-opname/":
          case "/central-kitchen/stok-terbuang/": {
            const jenis = jalan.includes("opname") ? "opname" : "terbuang";
            const { daftar } = await import("./stok-opname/transaksi");
            await panaskanCacheDaftar("stok:dokumen:" + jenis, () => daftar(jenis));
            break;
          }
        }
      };
      void panaskan().catch(() => undefined);
    }
    document.addEventListener("pointerdown", siapkan);
    document.addEventListener("keydown", siapkan);
    return () => {
      document.removeEventListener("pointerdown", siapkan);
      document.removeEventListener("keydown", siapkan);
    };
  }, []);
  const hari = data?.hari ?? hariIni();
  const tampil = !!(data || galat || dicoba);
  return (
    <section tabIndex={0} aria-labelledby="judul-beranda-ck" data-beranda-siap={data ? true : undefined}
      className="flex min-w-0 flex-1 flex-col gap-3 focus-visible:outline-2 focus-visible:outline-ring lg:gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h1 id="judul-beranda-ck" className="text-xl font-bold tracking-tight lg:text-2xl">Beranda Central Kitchen</h1>
        <p className="text-sm text-muted-foreground" suppressHydrationWarning>{tanggalLengkap.format(tanggal(hari))}
          {data && ` · diperbarui ${WIB.format(new Date(data.waktu))}`}</p>
      </div>
      {tampil ? <>
        <span className="sr-only" role="status">{galat ? "Data Beranda belum bisa dimuat." : ""}</span>
        <Tindakan data={data} hari={hari} status={status} />
        <Ringkasan data={data} hari={hari} status={status} />
      </> : <GarisMemuat />}
    </section>
  );
}
