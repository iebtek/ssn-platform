"use client";

import { type ReactNode, useEffect } from "react";
import { ArrowRight, CircleCheck, Clock, Plus, Receipt, TriangleAlert } from "lucide-react";
import { formatNumber } from "@ssn/domain";
import { buatSimpananKartu, KartuRingkasHariIni, useDataKartuTerakhir } from "../_bersama/kartu-ringkas-hari-ini";
import { GalatMuat, useMuatDaftar } from "../_bersama/muat";
import { Status } from "../_bersama/status";
import { AksiKartuRingkas, CatatanKartuRingkas, TabelKartuRingkas } from "../_bersama/kartu-ringkas-bertab";
import { tanggal } from "../_bersama/tanggal-ck";
import type { Dok } from "./data";
import { bacaPOBelumDifaktur, type BarisPOBelumDifaktur, type DataPOBelumDifaktur } from "./data-po-belum-difaktur";
import { hitungSegmenPO } from "./segmen-po-belum-difaktur";

const judul = "PO belum difakturkan";
const simpanan = buatSimpananKartu<DataPOBelumDifaktur>();
const tgl = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
const teksMerah = "text-[color-mix(in_srgb,var(--primary)_75%,var(--foreground))] dark:text-sidebar-accent-foreground";
const namaSupplier = (po: BarisPOBelumDifaktur) => po.supplier ?? "Supplier terhapus";
const barangDiterima = (po: BarisPOBelumDifaktur) =>
  formatNumber(po.barang_diterima) + " dari " + formatNumber(po.barang_total) + " diterima";
const umurHari = (umur: number) => umur === 0 ? "hari ini" : formatNumber(umur) + " hari";

function Umur({ umur }: { umur: number }) {
  const lama = umur > 7;
  const Ikon = lama ? TriangleAlert : Clock;
  return <span className={"inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium "
    + (lama ? "bg-destructive/10 " + teksMerah : "bg-muted text-muted-foreground")}>
    <Ikon aria-hidden className="size-3" />{umurHari(umur)}
  </span>;
}

function AksiFaktur({ po, draf, lanjutkan, sibuk }: {
  po: BarisPOBelumDifaktur; draf?: Dok; lanjutkan: (draf: Dok) => void; sibuk: boolean;
}) {
  return po.draf_faktur_id
    ? <AksiKartuRingkas disabled={!draf || sibuk} jalankan={() => { if (draf) lanjutkan(draf); }}>
      <ArrowRight aria-hidden className="size-4" />Lanjutkan
    </AksiKartuRingkas>
    : <AksiKartuRingkas href={"/central-kitchen/faktur-pembelian/?po=" + encodeURIComponent(po.id)}>
      <Plus aria-hidden className="size-4" />Buat faktur
    </AksiKartuRingkas>;
}

function LebihLama({ jumlah }: { jumlah: number }) {
  if (!jumlah) return null;
  return <CatatanKartuRingkas href="/central-kitchen/purchase-order/?status=Menunggu&status=Diproses" aksi="Lihat">
    +{formatNumber(jumlah)} PO lebih dari 10 hari belum difakturkan
  </CatatanKartuRingkas>;
}

export type MuatDaftarFaktur = { galat: string; coba: () => void };

export function KartuPOBelumDifaktur({ daftar, lanjutkan, sibuk, muatDaftar, bungkus }: {
  daftar: readonly Dok[]; lanjutkan: (draf: Dok) => void; sibuk: boolean; muatDaftar: MuatDaftarFaktur;
  bungkus?: (kartu: ReactNode, jumlah: number) => ReactNode;
}) {
  const hasil = useMuatDaftar(bacaPOBelumDifaktur, "pembelian:po-belum-difakturkan");
  const { galat, muat, segarkan } = hasil;
  const data = useDataKartuTerakhir(simpanan, hasil.data);
  useEffect(() => {
    window.addEventListener("ssn:mutasi-ck", segarkan);
    return () => window.removeEventListener("ssn:mutasi-ck", segarkan);
  }, [segarkan]);
  const galatGabungan = muatDaftar.galat || galat;
  if (galatGabungan) return <GalatMuat galat={galatGabungan} ulangGalatBiasa coba={() => {
    muatDaftar.coba();
    muat();
  }} />;
  const baris = data?.baris ?? [];
  const lebih_lama = data?.lebih_lama ?? 0;
  const { lama, draf, sebagian, menunggu } = hitungSegmenPO(baris);
  const drafTersedia = new Map(daftar.filter((dok) => dok.status === "Draf").map((dok) => [dok.id, dok]));
  const aksiBaris = (po: BarisPOBelumDifaktur) => <AksiFaktur po={po} sibuk={sibuk} lanjutkan={lanjutkan}
    draf={po.draf_faktur_id ? drafTersedia.get(po.draf_faktur_id) : undefined} />;

  const kartu = <KartuRingkasHariIni kunci="po-belum-difakturkan" judul={judul} ikon={<Receipt aria-hidden />}
      sejajarkanSegmen="faktur" keterangan="10 hari terakhir" nilai={baris.length} satuan="PO"
      memuat={data ? undefined : { tinggiIsi: "h-[290px] md:h-[238px]" }}
      segmen={[
        { label: "lama", jumlah: lama, warna: "destructive" },
        { label: "ada draf faktur", jumlah: draf, warna: "muted" },
        { label: "diterima sebagian", jumlah: sebagian, warna: "blue" },
        { label: "menunggu", jumlah: menunggu, warna: "warning" },
      ]}
      kosong={!data || baris.length ? undefined : <div className="mt-1 grid gap-3">
        <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <CircleCheck aria-hidden className="size-4 shrink-0" />Semua PO sudah difakturkan
        </p>
        <LebihLama jumlah={lebih_lama} />
      </div>}>
      {baris.length > 0 && <TabelKartuRingkas judul={judul} labelRincian="Rincian PO belum difakturkan"
        kolom={["Nomor PO", "Supplier", "Tanggal", "Umur", "Barang", "Status"]}
        catatan={<LebihLama jumlah={lebih_lama} />}
        rows={baris.map((po) => ({
          id: po.id, nama: po.nomor,
          sel: [<span key="supplier" className="block max-w-35 truncate" title={namaSupplier(po)}>{namaSupplier(po)}</span>,
            tgl.format(tanggal(po.tanggal)), <Umur key="umur" umur={po.umur} />, barangDiterima(po), <Status key="status" nilai={po.status} />],
          ringkas: namaSupplier(po) + " · " + tgl.format(tanggal(po.tanggal)) + " · " + barangDiterima(po),
          kanan: <Status nilai={po.status} />,
          bawah: <span className={"text-xs " + (po.umur > 7 ? teksMerah : "text-muted-foreground")}>
            {po.umur > 7 && "Lama · "}{umurHari(po.umur)}
          </span>,
          aksi: aksiBaris(po),
        }))} />}
    </KartuRingkasHariIni>;
  return bungkus ? bungkus(kartu, baris.length) : kartu;
}
