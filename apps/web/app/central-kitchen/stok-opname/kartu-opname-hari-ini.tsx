"use client";

import { CalendarCheck, CalendarDays, SquareCheckBig, TriangleAlert } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { formatNumber, ringkasJadwalOpname, type JadwalOpname } from "@ssn/domain";
import { hariIni } from "../inventori-stok/data";
import { buatSimpananKartu, KartuRingkasHariIni, useDataKartuTerakhir } from "../_bersama/kartu-ringkas-hari-ini";
import { TabelKartuRingkas, tanggalRingkas } from "../_bersama/kartu-ringkas-bertab";
import { Status } from "../_bersama/status";

export type StatusJadwal = "sudah" | "draf" | "belum" | "terlewat";
export type BarisJadwal = {
  item_id: string;
  jenis_item: "bahan" | "produk";
  nama: string;
  kategori: string | null;
  jadwal: JadwalOpname;
  status: StatusJadwal;
  jadwalTerlewat?: string;
  draf_nomor?: string | null;
  sudah_nomor?: string | null;
  outlet_id?: string;
  outlet_nama?: string;
};
export type RingkasanJadwal = {
  tanggal: string;
  baris: BarisJadwal[];
  hitung: Record<StatusJadwal | "target", number>;
  draf: { id: string; nomor: string } | null;
};

const status = {
  sudah: { label: "Sudah", varian: "Sudah opname", segmen: "success" },
  draf: { label: "Draf", varian: "Draf opname", segmen: "blue" },
  belum: { label: "Belum", varian: "Belum opname", warna: "bg-muted text-muted-foreground", segmen: "muted" },
  terlewat: { label: "Terlewat", varian: "Terlewat opname", warna: "bg-destructive/10 text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]", segmen: "destructive" },
} as const;
const urutan = ["sudah", "draf", "belum", "terlewat"] as const;
const simpanan = buatSimpananKartu<RingkasanJadwal>();
const chip = "inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium";
const tanggal = (hari: string, opsi: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("id-ID", { ...opsi, timeZone: "UTC" }).format(new Date(hari + "T00:00:00Z"));

function nilaiJadwal(j: JadwalOpname) {
  if (j.setiap === 1) {
    if (j.periode === "hari") return "Setiap hari";
    if (j.periode === "minggu") return j.hari.join(", ");
  }
  return ringkasJadwalOpname(j).replace(/\.$/, "");
}

function StatusBarang({ baris }: { baris: BarisJadwal }) {
  const rujukan = baris.status === "terlewat" && baris.jadwalTerlewat
    ? "jadwal " + tanggalRingkas(baris.jadwalTerlewat)
    : baris.status === "sudah" ? baris.sudah_nomor : baris.status === "draf" ? baris.draf_nomor : null;
  const { label, varian } = status[baris.status];
  return <Status nilai={label} varian={varian} rincian={rujukan ?? undefined} ringkasHP />;
}

export function TandaJadwal({ status: nilai }: { status: StatusJadwal }) {
  const terlambat = nilai === "terlewat";
  const Ikon = terlambat ? TriangleAlert : CalendarDays;
  return <span className={chip + " ml-1 " + (terlambat ? status.terlewat.warna : status.belum.warna)}>
    <Ikon aria-hidden className="size-3.5 shrink-0" />{terlambat ? "Terlewat" : "Jadwal hari ini"}
  </span>;
}

export function KartuOpnameHariIni({ data: terbaru, sibuk, bukaForm }: {
  data?: RingkasanJadwal | null; sibuk: boolean; bukaForm?: () => void;
}) {
  const data = useDataKartuTerakhir(simpanan, terbaru);
  return <IsiKartuOpnameHariIni data={data} sibuk={sibuk} bukaForm={bukaForm} />;
}

export function IsiKartuOpnameHariIni({ data, sibuk, bukaForm, outlet }: {
  data?: RingkasanJadwal | null; sibuk: boolean; bukaForm?: () => void; outlet?: "semua" | "satu";
}) {
  const baris = data?.baris ?? [];
  const hitung = data?.hitung;
  const draf = data?.draf;
  const tanggalJadwal = data?.tanggal ?? hariIni();
  const tersisa = (hitung?.belum ?? 0) + (hitung?.terlewat ?? 0);
  const aksi = draf ? "Lanjutkan " + draf.nomor : "Opname sekarang · " + formatNumber(tersisa) + " barang";
  return <KartuRingkasHariIni kunci={outlet ? "opname-hari-ini-outlet" : "opname-hari-ini"} judul="Opname hari ini" ikon={<CalendarCheck aria-hidden />}
    keterangan={tanggal(tanggalJadwal, { weekday: "long" }) + ", " + tanggalRingkas(tanggalJadwal)}
    nilai={hitung?.sudah ?? 0} total={hitung?.target ?? 0} satuan="sudah"
    memuat={!data}
    segmen={urutan.map((k) => ({ label: status[k].label.toLowerCase(), jumlah: hitung?.[k] ?? 0, warna: status[k].segmen, sembunyikanJikaNol: !!baris.length && k === "draf" }))}
    aksi={bukaForm && (!data || draf || tersisa > 0) && <Button variant="outline" size="sm" disabled={sibuk || !data} onClick={bukaForm}
      className="text-[13px] max-sm:h-9 max-sm:border-primary max-sm:bg-primary max-sm:text-primary-foreground max-sm:hover:bg-primary/90 max-sm:hover:text-primary-foreground dark:max-sm:border-primary dark:max-sm:bg-primary dark:max-sm:hover:bg-primary/90">
      <SquareCheckBig aria-hidden />{aksi}
    </Button>}>
    {baris.length > 0 && <TabelKartuRingkas judul="Opname hari ini" labelRincian="Rincian jadwal opname"
      kolom={["Barang", ...(outlet ? outlet === "semua" ? ["Outlet"] : [] : ["Kategori"]), "Jadwal", "Status"]} rows={baris.map((b) => {
        const kategori = b.kategori ?? "—";
        const jadwal = nilaiJadwal(b.jadwal);
        const status = <StatusBarang baris={b} />;
        return {
          id: [b.jenis_item, b.item_id, b.outlet_id].filter(Boolean).join(":"), nama: b.nama,
          tambahanNama: b.jenis_item === "produk" ? <span className={chip + " ml-1 bg-warning text-warning-foreground max-md:hidden"}>Belum dikemas</span> : undefined,
          sel: [...(outlet === "satu" ? [] : [outlet ? b.outlet_nama : kategori]), jadwal, status],
        };
      })} />}
  </KartuRingkasHariIni>;
}
