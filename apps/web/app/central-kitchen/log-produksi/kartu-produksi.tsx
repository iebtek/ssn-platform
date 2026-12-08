"use client";

import Link from "next/link";
import { CookingPot, Eye, Flame, Maximize, Package, RefreshCw } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { formatNumber } from "@ssn/domain";
import { buatSimpananKartu, KartuRingkasHariIni, useDataKartuTerakhir, type SegmenHariIni } from "../_bersama/kartu-ringkas-hari-ini";
import { GalatMuat } from "../_bersama/muat";
import { AksiKartuRingkas, TabelKartuRingkas, UmurKartuRingkas, tanggalRingkas } from "../_bersama/kartu-ringkas-bertab";
import { Status } from "../_bersama/status";
import { useFinanceBacaSaja } from "../_bersama/finance-baca-saja";
import { alamatLayarProduksi } from "./alamat";
import { jamProduksi, useProduksiHariIni, type ProduksiHariIni } from "./hari-ini";
import type { AksiProduksi, BarisProduksi } from "./ringkasan-harian";

const simpanan = buatSimpananKartu<ProduksiHariIni>();
const segmen: { status: keyof ProduksiHariIni["batch"]; warna: SegmenHariIni["warna"] }[] = [
  { status: "Selesai", warna: "success" }, { status: "Dipacking", warna: "warning" },
  { status: "Dimasak", warna: "blue" }, { status: "Belum dicatat", warna: "muted" },
];

function labelAksi(aksi: AksiProduksi) {
  return aksi.jenis === "masak" ? "Catat hasil masak" : aksi.jenis === "packing" ? "Tambah packing" : "Lihat " + aksi.nomor;
}

function aksiProduk(nama: string, aksi: AksiProduksi, buka: (aksi: AksiProduksi) => void, finance: boolean) {
  if (finance && aksi.jenis !== "lihat") return undefined;
  const Ikon = aksi.jenis === "masak" ? Flame : aksi.jenis === "packing" ? Package : Eye;
  const label = labelAksi(aksi);
  return <AksiKartuRingkas label={label + " · " + nama} jalankan={() => buka(aksi)}>
    <Ikon aria-hidden className="size-4" />{label}
  </AksiKartuRingkas>;
}

function teksBatch({ dicatat, target }: BarisProduksi) {
  return formatNumber(dicatat) + (target === null ? "" : "/" + formatNumber(target)) + " batch";
}

function DaftarProduk({ data, buka }: { data: ProduksiHariIni; buka: (aksi: AksiProduksi) => void }) {
  const finance = useFinanceBacaSaja();
  return <>
    {data.baris.length > 0 && <TabelKartuRingkas judul="Produksi hari ini" labelRincian="Produk hari ini"
      kolom={["Produk", "Batch", "Status"]} rows={data.baris.map((b) => {
        const status = <Status nilai={b.status} />;
        return {
          id: b.id, nama: b.nama,
          tambahanNama: b.target === null ? <span className="ml-2 rounded-full border px-1.5 text-[11px] font-medium text-muted-foreground max-md:hidden">Di luar rencana</span> : undefined,
          sel: [<div key="batch" className="flex items-center gap-2 whitespace-nowrap">
            {b.target !== null && <span className="h-1.5 w-24 overflow-hidden rounded-full bg-muted xl:w-30">
              <span className="block h-full rounded-full bg-success-foreground" style={{ width: Math.min(b.dicatat / b.target * 100, 100) + "%" }} />
            </span>}
            <span className="font-medium tabular-nums">{teksBatch(b)}</span>
          </div>, status],
          kanan: status, ringkas: teksBatch(b) + (b.target === null ? " · di luar rencana" : ""),
          aksi: aksiProduk(b.nama, b.aksi, buka, finance),
        };
      })} />}
    {data.sisa.length > 0 && <section className="grid min-w-0 gap-2">
      <h3 className="flex items-center gap-1.5 text-[13px] font-semibold">
        <Package aria-hidden className="size-4 text-primary" />Belum dikemas dari hari sebelumnya
      </h3>
      <TabelKartuRingkas judul="Belum dikemas dari hari sebelumnya" kolom={["Produk", "Batch", "Sisa", "Masak", "Umur"]}
        rows={data.sisa.map((b) => {
          const aksi: AksiProduksi = { jenis: b.bisaPacking ? "packing" : "lihat", id: b.id, nomor: b.nomor };
          const sisa = formatNumber(b.sisa) + " " + b.satuan;
          const tanggal = tanggalRingkas(b.tanggal);
          const umur = <UmurKartuRingkas umur={b.umur} batas="peringatan" />;
          return {
            id: b.id, nama: b.nama, sel: [b.nomor, sisa, tanggal, umur], kanan: umur,
            ringkas: "sisa " + sisa + " · " + b.nomor + " · masak " + tanggal,
            aksi: aksiProduk(b.nama, aksi, buka, finance),
          };
        })} />
    </section>}
  </>;
}

export function KartuProduksi({ buka }: { buka: (aksi: AksiProduksi) => void }) {
  const hasil = useProduksiHariIni();
  const data = useDataKartuTerakhir(simpanan, hasil.data);
  const tanpaRencana = data?.total === 0;
  return <div data-kartu-produksi className="min-w-0 shrink-0 space-y-2">
    <KartuRingkasHariIni kunci="produksi" judul="Produksi hari ini" ikon={<CookingPot aria-hidden />}
      keterangan={tanpaRencana ? "belum ada rencana" : !data && hasil.galat ? undefined : "diperbarui " + (data ? jamProduksi(data.waktu) : "—")}
      acuanKeteranganHP={["belum ada rencana", "diperbarui 00.00"]}
      memuat={!data && !hasil.galat} aksiKhususLaptop
      segarkan={<Button type="button" variant="ghost" size="icon-sm" className="size-6 text-muted-foreground"
        aria-label="Segarkan" title="Segarkan" disabled={hasil.menyegarkan} onClick={hasil.segarkan}><RefreshCw aria-hidden className="size-3.5" /></Button>}
      nilai={data?.dicatat ?? 0} total={data?.total ?? 0} satuan="batch"
      segmen={segmen.map(({ status, warna }) => ({ label: status.toLowerCase(), warna, jumlah: data?.batch[status] ?? 0 }))}
      tambahanLegenda={!!data?.jumlahLuar && <span className="lg:hidden">+{formatNumber(data.jumlahLuar)} di luar rencana</span>}
      aksi={<Button variant="outline" asChild size="sm" className="whitespace-nowrap">
        <Link href={alamatLayarProduksi}><Maximize aria-hidden />Layar penuh</Link>
      </Button>}>
      {data && (data.baris.length > 0 || data.sisa.length > 0) && <div className="grid min-w-0 gap-3">
        <DaftarProduk data={data} buka={buka} />
      </div>}
    </KartuRingkasHariIni>
    {hasil.galat && <GalatMuat galat="Data produksi belum berhasil dimuat." coba={hasil.segarkan} ulangGalatBiasa />}
  </div>;
}
