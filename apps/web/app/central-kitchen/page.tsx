"use client";

import { useEffect } from "react";
import { formatNumber, ringkasJadwalOpname } from "@ssn/domain";
import { CircleMinus } from "lucide-react";
import { Badge } from "../gaya/b/_ui/badge";
import { bahanCK, kategoriCK, produkCK, satuanCK, supplierCK } from "./_bersama/master-ck";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "./_bersama/muat";
import { Status } from "./_bersama/status";
import { hariIni, tanggal } from "./_bersama/tanggal-ck";
import { useSesiProduksi } from "./log-produksi/sesi";
import { usePenjualanContoh } from "./penjualan-ke-outlet/sesi";
import { ambilBeranda, namaCocok, ringkasanProduksi, selisihHari, susunOpname, tanggalPendek, type DataBeranda } from "./beranda/data";
import { Angka, Daftar, gridAngka, gridDaftar, Lencana, teksMerah } from "./beranda/kartu";
import { Ringkasan } from "./beranda/ringkasan";

const WIB = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Jakarta" });
const tanggalLengkap = new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeZone: "UTC" });
const qty = (n: number, unit?: string | null) => formatNumber(n) + (unit ? " " + unit : "");

function Tindakan({ data, produksi }: { data: DataBeranda; produksi: ReturnType<typeof ringkasanProduksi> }) {
  const { rencana, kurang, belumDikemas } = produksi;
  const { target, terlewat, sudah } = susunOpname(data);
  const kurangRencana = new Set(kurang.map((b) => namaCocok(b.nama)));
  const stok = data.stok.filter((b) => b.jenis !== "bahan" || !kurangRencana.has(namaCocok(b.nama)));
  const minus = data.stok.filter((b) => b.status === "Minus").length;
  const dibuat = (status: string) => rencana.filter((r) => r.status === status).length;
  const jenisTelat = [...new Set(data.telat.map((t) => t.jenis))].map((jenis) =>
    data.telat.filter((t) => t.jenis === jenis).length + " " + jenis).join(" · ");
  return (
    <>
      <h2 className="text-base font-semibold">Perlu tindakan hari ini</h2>
      <div className={gridAngka} data-kisi-angka>
        <Angka judul="Perlu dibeli" nilai={kurang.length + stok.length} unit="barang"
          badge={<Badge variant="outline" className={minus ? "border-transparent bg-destructive/10 " + teksMerah : undefined}>
            {minus > 0 && <CircleMinus aria-hidden="true" />}{minus} Minus
          </Badge>}
          baris1={`[Contoh] ${kurang.length} kurang untuk rencana`} baris2={`${stok.length} di bawah Min atau minus`} />
        <Angka judul="Produksi hari ini" nilai={dibuat("Selesai") + "/" + rencana.length} unit="selesai"
          badge={<Badge variant="outline">{tanggalPendek(data.hari)}</Badge>}
          baris1={`${dibuat("Dipacking")} dipacking · ${dibuat("Dimasak")} dimasak`}
          baris2={`[Contoh] +${belumDikemas.length} belum dikemas`} />
        <Angka judul="Opname hari ini" nilai={sudah + "/" + target.length} unit="sudah"
          badge={<Badge variant="outline">Target {target.length}</Badge>}
          baris1={`${target.length - sudah} belum diopname`} baris2={`+${terlewat.length} terlewat periode lalu`} />
        <Angka judul="Telat Input" nilai={data.telat.length} unit="dokumen"
          badge={<Lencana jenis="peringatan">7 hari</Lencana>}
          baris1={jenisTelat || "Belum ada dokumen telat"} baris2="Diinput sesudah opname" />
      </div>
      <div className={gridDaftar} data-tindakan>
        <Daftar judul="Produksi hari ini" catatan={`Rencana Produksi ${tanggalPendek(data.hari)}`} lebar="luas"
          tautan={[["Buka Log Produksi", "log-produksi"]]} grup={[
            { baris: rencana.map((r) => ({ id: r.id, nama: r.nama, catatan: `${r.batch} batch · ${r.id}`, nilai: <Status nilai={r.status} /> })) },
            { judul: "Belum dikemas dari hari sebelumnya", baris: belumDikemas.map((b) => ({
              id: b.id, nama: b.nama, catatan: `${b.id} · masak ${tanggalPendek(b.masak.tanggal)}`,
              nilai: <>sisa {qty(b.sisa, b.satuan)}<Lencana jenis="jam">{selisihHari(b.masak.tanggal, data.hari)} hari</Lencana></>,
            })) },
          ]} />
        <Daftar judul="Opname hari ini" catatan={`${sudah} dari ${target.length} sudah diopname · sesuai frekuensi di Bahan Baku`} lebar="sempit"
          tautan={[["Mulai Stok Opname", "stok-opname"]]} grup={[
            { baris: target.map((b) => ({
              id: b.id, nama: b.nama,
              catatan: ringkasJadwalOpname(b.jadwal) + (b.terakhir === data.hari && b.nomor ? " · " + b.nomor : ""),
              nilai: b.terakhir === data.hari ? <Lencana jenis="sudah">Sudah</Lencana> : <Status nilai="Belum" />,
            })) },
            { judul: "Terlewat dari periode sebelumnya", baris: terlewat.map((b) => ({
              id: b.id, nama: b.nama, catatan: ringkasJadwalOpname(b.jadwal) + " · jadwal " + tanggalPendek(b.jatuh),
              nilai: <Lencana jenis="peringatan">Terlewat</Lencana>, warna: "kuning",
            })) },
          ]} />
        <Daftar judul="Stok perlu dibeli" catatan="Kurang untuk rencana, lalu di bawah Min atau minus" lebar="luas"
          tautan={[["Buka Purchase Order", "purchase-order"], ["Buka Daftar Stok", "daftar-stok"]]} grup={[
            { baris: kurang.map((b) => ({
              id: b.id, nama: b.nama, catatan: `butuh ${qty(b.butuh, b.satuan)} · stok ${qty(b.stok, b.satuan)} · rencana`,
              nilai: <span className={teksMerah}>−{qty(b.kurang, b.satuan)}</span>, warna: "kuning",
            })) },
            { judul: "Di bawah Min atau minus", baris: stok.map((b) => ({
              id: b.id, nama: b.nama, catatan: b.jenis === "produk" ? "Produk" : `Bahan · Min ${qty(b.minimum ?? 0, b.satuan)}`,
              nilai: <>{qty(b.saldo, b.satuan)}{b.status === "Minus" ? <Status nilai="Minus" /> : <Lencana jenis="peringatan">Di bawah Min</Lencana>}</>,
              warna: b.status === "Minus" ? "merah" : "kuning",
            })) },
          ]} />
        <Daftar judul="Telat Input" catatan="Diinput sesudah opname, 7 hari terakhir" lebar="sempit"
          tautan={[["Buka Daftar Stok", "daftar-stok"]]} grup={[{ baris: data.telat.map((b) => ({
            id: b.id, nama: b.nomor, catatan: `${b.jenis} ${tanggalPendek(b.tanggal)} · disimpan ${tanggalPendek(b.simpan)} · opname ${tanggalPendek(b.opname)}`,
            nilai: <Lencana jenis="jam">+{selisihHari(b.tanggal, b.simpan)} hari</Lencana>, warna: "kuning",
          })) }]} />
      </div>
    </>
  );
}

export default function Dashboard() {
  const { data, galat, muat } = useMuatDaftar(ambilBeranda, "ck:beranda");
  const sesi = useSesiProduksi();
  const { nota } = usePenjualanContoh();
  useEffect(() => {
    let disiapkan = false;
    function siapkanMaster(event: Event) {
      if (disiapkan || !(event.target instanceof Element) ||
        !event.target.closest('nav[aria-label="Menu Central Kitchen"]')) return;
      if (event instanceof KeyboardEvent && event.key !== "Enter" && event.key !== " ") return;
      disiapkan = true;
      void Promise.allSettled([bahanCK(), kategoriCK(), produkCK(), satuanCK(), supplierCK()]);
    }
    document.addEventListener("pointerdown", siapkanMaster);
    document.addEventListener("keydown", siapkanMaster);
    return () => {
      document.removeEventListener("pointerdown", siapkanMaster);
      document.removeEventListener("keydown", siapkanMaster);
    };
  }, []);
  const hari = data?.hari ?? hariIni();
  const produksi = data && ringkasanProduksi(sesi, hari);
  return (
    <section tabIndex={0} aria-labelledby="judul-beranda-ck" data-beranda-siap={data ? true : undefined}
      className="flex min-w-0 flex-1 flex-col gap-3 focus-visible:outline-2 focus-visible:outline-ring lg:gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h1 id="judul-beranda-ck" className="text-xl font-bold tracking-tight lg:text-2xl">Beranda Central Kitchen</h1>
        <p className="text-sm text-muted-foreground" suppressHydrationWarning>{tanggalLengkap.format(tanggal(hari))}
          {data && ` · diperbarui ${WIB.format(new Date(data.waktu))}`}</p>
      </div>
      {galat ? <GalatMuat galat={galat} coba={muat} ulangGalatBiasa />
        : data && produksi ? <><Tindakan data={data} produksi={produksi} /><Ringkasan data={data} produksi={produksi} nota={nota} /></>
          : <GarisMemuat />}
    </section>
  );
}
