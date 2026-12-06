"use client";

import { CalendarCheck, CalendarDays, Circle, CircleCheck, CircleDashed, SquareCheckBig, TriangleAlert } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { formatNumber, ringkasJadwalOpname, type JadwalOpname } from "@ssn/domain";
import { hariIni } from "../inventori-stok/data";
import { buatSimpananKartu, KartuRingkasHariIni, useDataKartuTerakhir } from "../_bersama/kartu-ringkas-hari-ini";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../_bersama/tabel-dasar";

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
};
export type RingkasanJadwal = {
  tanggal: string;
  baris: BarisJadwal[];
  hitung: Record<StatusJadwal | "target", number>;
  draf: { id: string; nomor: string } | null;
};

const status = {
  sudah: { label: "Sudah", ikon: CircleCheck, warna: "bg-success text-success-foreground", segmen: "success" },
  draf: { label: "Draf", ikon: CircleDashed, warna: "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200", segmen: "blue" },
  belum: { label: "Belum", ikon: Circle, warna: "bg-muted text-muted-foreground", segmen: "muted" },
  terlewat: { label: "Terlewat", ikon: TriangleAlert, warna: "bg-destructive/10 text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]", segmen: "destructive" },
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
  const { ikon: Ikon, warna, label } = status[baris.status];
  const rujukan = baris.status === "terlewat" && baris.jadwalTerlewat
    ? "jadwal " + tanggal(baris.jadwalTerlewat, { weekday: "short", day: "numeric", month: "short" }).replace(",", "")
    : baris.status === "sudah" ? baris.sudah_nomor : baris.status === "draf" ? baris.draf_nomor : null;
  return <span className={chip + " " + warna}>
    <Ikon aria-hidden className="size-3.5 shrink-0" />
    <span>{label}</span>{rujukan && <span className="hidden sm:inline">· {rujukan}</span>}
  </span>;
}

export function TandaJadwal({ status: nilai }: { status: StatusJadwal }) {
  const terlambat = nilai === "terlewat";
  const Ikon = terlambat ? TriangleAlert : CalendarDays;
  return <span className={chip + " ml-1 " + (terlambat ? status.terlewat.warna : status.belum.warna)}>
    <Ikon aria-hidden className="size-3.5 shrink-0" />{terlambat ? "Terlewat" : "Jadwal hari ini"}
  </span>;
}

function BarangJadwal({ baris }: { baris: BarisJadwal }) {
  return <><strong className="font-semibold">{baris.nama}</strong>{baris.jenis_item === "produk" &&
    <span className={chip + " ml-1 bg-warning text-warning-foreground max-sm:px-1.5"}>Belum dikemas</span>}</>;
}

export function KartuOpnameHariIni({ data: terbaru, sibuk, bukaForm }: {
  data?: RingkasanJadwal | null; sibuk: boolean; bukaForm?: () => void;
}) {
  const data = useDataKartuTerakhir(simpanan, terbaru);
  const baris = data?.baris ?? [];
  const hitung = data?.hitung;
  const draf = data?.draf;
  const tanggalJadwal = data?.tanggal ?? hariIni();
  const tersisa = (hitung?.belum ?? 0) + (hitung?.terlewat ?? 0);
  const aksi = draf ? "Lanjutkan " + draf.nomor : "Opname sekarang · " + formatNumber(tersisa) + " barang";
  return <KartuRingkasHariIni kunci="opname-hari-ini" judul="Opname hari ini" ikon={<CalendarCheck aria-hidden />}
    keterangan={<>
      <span className="sm:hidden">{tanggal(tanggalJadwal, { weekday: "long", day: "numeric", month: "short" })}</span>
      <span className="hidden sm:inline">{tanggal(tanggalJadwal, { weekday: "long", day: "numeric", month: "short", year: "numeric" })}</span>
    </>}
    nilai={hitung?.sudah ?? 0} total={hitung?.target ?? 0} satuan="sudah"
    memuat={data ? undefined : { tinggiIsi: "h-60" }}
    segmen={urutan.map((k) => ({ label: status[k].label.toLowerCase(), jumlah: hitung?.[k] ?? 0, warna: status[k].segmen, sembunyikanJikaNol: k === "draf" }))}
    kosong={data && !baris.length ? "Tidak ada jadwal opname hari ini" : undefined}
    aksi={bukaForm && (!data || draf || tersisa > 0) && <Button variant="outline" size="sm" disabled={sibuk || !data} onClick={bukaForm}
      className="text-[13px] max-sm:h-9 max-sm:border-primary max-sm:bg-primary max-sm:text-primary-foreground max-sm:hover:bg-primary/90 max-sm:hover:text-primary-foreground dark:max-sm:border-primary dark:max-sm:bg-primary dark:max-sm:hover:bg-primary/90">
      <SquareCheckBig aria-hidden />{aksi}
    </Button>}>
    {baris.length > 0 && <>
      <div tabIndex={0} role="region" aria-label="Rincian jadwal opname"
        className="hidden max-h-60 overflow-auto overscroll-contain rounded-lg border bg-card [scrollbar-width:thin] sm:block [&>[data-slot=table-container]]:overflow-visible">
        <Table aria-label="Opname hari ini">
          <TableHeader className="sticky top-0 z-10 bg-muted">
            <TableRow>{["Barang", "Kategori", "Jadwal", "Status"].map((label) =>
              <TableHead key={label} scope="col">{label}</TableHead>)}</TableRow>
          </TableHeader>
          <TableBody>{baris.map((b) => <TableRow key={b.item_id} className="h-10 bg-card">
            <TableCell><BarangJadwal baris={b} /></TableCell>
            <TableCell>{b.kategori ?? "—"}</TableCell>
            <TableCell>{nilaiJadwal(b.jadwal)}</TableCell>
            <TableCell><StatusBarang baris={b} /></TableCell>
          </TableRow>)}</TableBody>
        </Table>
      </div>
      <ul tabIndex={0} aria-label="Rincian jadwal opname"
        className="max-h-60 divide-y overflow-y-auto overscroll-contain rounded-lg border bg-card [scrollbar-width:thin] sm:hidden">
        {baris.map((b) => <li key={b.item_id} className="flex h-15 items-center justify-between gap-2 bg-card px-3">
          <span className="min-w-0"><BarangJadwal baris={b} />
            <span className="block truncate text-xs text-muted-foreground">{b.kategori ?? "—"} · {nilaiJadwal(b.jadwal)}</span>
          </span><StatusBarang baris={b} />
        </li>)}
      </ul>
    </>}
  </KartuRingkasHariIni>;
}
