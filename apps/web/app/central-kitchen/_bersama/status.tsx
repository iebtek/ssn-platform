import { labelPeran, type Peran } from "@ssn/domain/peran";
import { Ban, Circle, CircleCheck, CircleDashed, CircleMinus, ClipboardCheck, Clock, Flame, Package, Pencil, RotateCw, Send, TriangleAlert } from "lucide-react";

const netral = "bg-muted text-muted-foreground";
const hijau = "bg-success text-success-foreground";
const kuning = "bg-warning text-warning-foreground";
const biru = "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200";
const ungu = "bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200";
const merah = "bg-destructive/10 text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]";

const status = {
  Draf: [Pencil, netral],
  "Sudah opname": [CircleCheck, hijau],
  "Belum opname": [Circle, netral],
  "Terlewat opname": [TriangleAlert, merah],
  "Draf opname": [CircleDashed, biru],
  Menunggu: [Clock, kuning],
  Tertunda: [Clock, kuning],
  Terlewat: [TriangleAlert, merah],
  "Perlu atur ulang": [Clock, kuning],
  "Menunggu konfirmasi": [Clock, kuning],
  "Menunggu persetujuan": [Clock, kuning],
  "Perlu validasi": [Clock, kuning],
  "Perlu verifikasi": [ClipboardCheck, ungu],
  Terverifikasi: [CircleCheck, hijau],
  "Belum sesuai": [TriangleAlert, merah],
  "Lewat 5 hari": [TriangleAlert, merah],
  "Menunggu HRD": [Clock, kuning],
  "Perlu dicek": [TriangleAlert, ungu],
  "Tanpa bukti serah": [TriangleAlert, ungu],
  "Menunggu karyawan": [Clock, biru],
  "Segera keluar": [Clock, kuning],
  "Sudah keluar": [Ban, netral],
  Diproses: [RotateCw, biru],
  "Dalam perjalanan": [RotateCw, biru],
  Direncanakan: [Clock, netral],
  Berjalan: [Flame, biru],
  "Belum dicatat": [Clock, netral],
  "Dalam waktu": [Clock, hijau],
  Dimasak: [Flame, biru],
  Dipacking: [Package, kuning],
  Periksa: [ClipboardCheck, ungu],
  "Menunggu packing": [Package, kuning],
  Selesai: [CircleCheck, hijau],
  Diserahkan: [CircleCheck, hijau],
  Terambil: [CircleCheck, hijau],
  "Selesai · OK": [CircleCheck, hijau],
  Ditolak: [Ban, merah],
  Gagal: [TriangleAlert, merah],
  "Tidak terambil": [TriangleAlert, merah],
  "Belum diisi": [CircleMinus, netral],
  Terkirim: [Send, netral],
  "Baru · belum diatur": [Clock, netral],
  "Berubah · putuskan": [TriangleAlert, kuning],
  "Tampil": [CircleCheck, hijau],
  "Belum konfirmasi": [Clock, kuning],
  "Sudah konfirmasi": [CircleCheck, hijau],
  Tersimpan: [CircleCheck, hijau],
  Disetujui: [CircleCheck, hijau],
  Diterima: [CircleCheck, hijau],
  Final: [CircleCheck, hijau],
  Normal: [CircleCheck, hijau],
  Aktif: [CircleCheck, hijau],
  Void: [Ban, merah],
  Minus: [CircleMinus, merah],
  Menipis: [TriangleAlert, kuning],
  Nonaktif: [CircleMinus, netral],
  Layak: [CircleCheck, hijau],
  Hangus: [TriangleAlert, merah],
  "Tidak layak": [CircleMinus, netral],
  "Sudah dibayar": [CircleCheck, hijau],
  "Belum dibayar": [Clock, kuning],
  "Menunggu pembayaran": [Clock, kuning],
  "Ditolak HRD": [TriangleAlert, merah],
  Ditransfer: [CircleCheck, hijau],
  Tepat: [CircleCheck, hijau],
  Telat: [TriangleAlert, merah],
  "Tidak dihitung": [CircleMinus, netral],
  "Belum dikerjakan": [Clock, netral],
  Ditangani: [RotateCw, biru],
  "Belum selesai": [Clock, kuning],
  Dikecualikan: [CircleMinus, netral],
  Dibatalkan: [CircleMinus, netral],
  Kosong: [CircleMinus, netral],
  Diarsipkan: [CircleMinus, netral],
  "Tidak ada di Drive": [CircleMinus, netral],
  "Kolom tidak dikenal": [CircleMinus, netral],
} as const;
const waktuWIB = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta", day: "2-digit", month: "2-digit", year: "numeric",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export type VarianStatus = keyof typeof status;

export function Status({ nilai, rincian, ringkasHP, varian }: { nilai: string; rincian?: string; ringkasHP?: boolean; varian?: VarianStatus }) {
  const [Ikon, warna] = status[varian ?? nilai as keyof typeof status] ?? [CircleMinus, netral];
  return (
    <span className={"inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium " + warna}>
      <Ikon aria-hidden="true" className="size-3 shrink-0" />
      {nilai}{rincian && (ringkasHP ? <span className="hidden md:inline">· {rincian}</span> : " · " + rincian)}
    </span>
  );
}

export function RiwayatStatus({ baris }: {
  baris: { id: string | number; waktu: string; status: string; catatan?: string | null; peran?: Peran | null }[];
}) {
  return (
    <>
      <h2 className="font-semibold">Riwayat status</h2>
      <ul className="divide-y">
        {baris.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
            <time dateTime={s.waktu} className="text-sm text-muted-foreground">{waktuWIB.format(new Date(s.waktu))}</time>
            <Status nilai={s.status} />
            {s.peran && labelPeran[s.peran] && <span className="text-sm text-muted-foreground">· {labelPeran[s.peran]}</span>}
            {s.catatan && <span className="text-sm">{s.catatan}</span>}
          </li>
        ))}
      </ul>
    </>
  );
}
