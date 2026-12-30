import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Download } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import { formatNamaOrang, formatNumber } from "@ssn/domain";
import { statusRekapGaji } from "../../../../../packages/domain/src/hrd/periode-gaji";
import type { PegawaiTersaji } from "../../../../../packages/domain/src/hrd/rekap-gaji";
import { JudulGaji, StatusRekapGaji } from "../../_hrd/gaji/bagian";
import { rupiahGaji, statusPerOrang, urlPeriode, type PeriodeGajiTersaji } from "../../_hrd/gaji/data";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { TabelCK } from "../../central-kitchen/_bersama/tabel";
import { ikonAksi } from "../../central-kitchen/_bersama/tombol-aksi";

const angka = ["Hadir", "TF 1", "TF 2", "Total"];
const kolomCsv = ["Nama", "ID", "Outlet", "Jabatan", ...angka, "Status"];
const kolom = ["Nama", "Outlet", "Jabatan", ...angka, "Status"];
const status = Object.entries(statusRekapGaji).filter(([nilai]) => nilai !== "belum_tersedia");
function opsi(semua: string, daftar: readonly (readonly [string, string])[]) {
  return [{ value: "", label: semua }, ...daftar.map(([value, label]) => ({ value, label }))];
}

function selCsv(nilai: string | number | null | undefined) {
  if (nilai == null) return "";
  if (typeof nilai === "number") return String(nilai);
  const aman = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(nilai) ? "'" + nilai : nilai;
  return '"' + aman.replaceAll('"', '""') + '"';
}

function unduhRekap(data: PeriodeGajiTersaji, orang: readonly PegawaiTersaji[]) {
  const rows = orang.map((o) => {
    const { label, sebab } = statusPerOrang(data, o.id);
    return [formatNamaOrang(o.nama), o.id, o.outlet, o.jabatan,
      o.ringkasanHadir ?? undefined, o.nominal?.tf1, o.nominal?.tf2, o.nominal?.total, sebab ? label + " · " + sebab : label];
  });
  const csv = "\uFEFF" + [kolomCsv, ...rows].map((row) => row.map(selCsv).join(",")).join("\r\n") + "\r\n";
  const alamat = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const tautan = document.createElement("a");
  tautan.href = alamat;
  tautan.download = "rekap-gaji-" + data.bulan.slice(0, 7) + ".csv";
  tautan.click();
  window.setTimeout(() => URL.revokeObjectURL(alamat), 1000);
}

export function Rekap({ bulan, data, memuat }: { bulan: string; data?: PeriodeGajiTersaji; memuat: boolean }) {
  const router = useRouter();
  const [cari, aturCari] = useState("");
  const [outlet, aturOutlet] = useState("");
  const [jabatan, aturJabatan] = useState("");
  const [perStatus, aturStatus] = useState("");
  const [page, setPage] = useState(1);
  const semua = data?.orang ?? [];
  const kata = cari.trim().toLocaleLowerCase("id");
  const hasil = data ? semua.filter((o) =>
    (!outlet || o.outlet_id === outlet) && (!jabatan || o.jabatan === jabatan)
    && (!perStatus || statusPerOrang(data, o.id).status === perStatus)
    && [o.nama, o.id].some((v) => v.toLocaleLowerCase("id").includes(kata))) : [];
  const outletOpsi = new Map(semua.map((o) => [o.outlet_id, o.outlet]));
  const jabatanOpsi = [...new Set(semua.map((o) => o.jabatan))].sort().map((j) => [j, j] as const);
  const buka = (id: string) => urlPeriode(bulan, "rekap", id);
  return <>
    <JudulGaji judul="Rekap gaji" bulan={bulan} kembali={{ href: urlPeriode(bulan), label: "Kembali ke Periode gaji" }} />
    <div className="flex min-h-0 min-w-0 flex-1 flex-col" onClick={(e) => {
      if (!(e.target instanceof Element) || e.target.closest("a,button,input,select,[role=button]")) return;
      const link = e.target.closest("tr")?.querySelector<HTMLAnchorElement>("a[data-tujuan-rincian]");
      if (link) router.push(link.pathname + link.search);
    }}>
      <TabelCK judul="Rekap gaji" kolom={kolom} kolomAngka={angka} aksi page={page} setPage={setPage}
        memuat={!data && memuat} menyegarkan={!!data && memuat}
        kosong={{
          judul: "Belum ada data gaji",
          catatan: "Daftar karyawan pada periode ini akan muncul di sini.",
          reset: !!(cari || outlet || jabatan || perStatus) && (() => {
            aturCari("");
            aturOutlet("");
            aturJabatan("");
            aturStatus("");
            setPage(1);
          }),
        }}
        cari={<Input aria-label="Cari nama" placeholder="Cari nama" value={cari}
          onChange={(e) => { aturCari(e.target.value); setPage(1); }} />}
        toolbar={<>
          <Pilihan cari label="Outlet" className="w-auto" value={outlet} opsi={opsi("Semua Outlet", [...outletOpsi].sort())}
            ubah={(o) => { aturOutlet(o); setPage(1); }} />
          <Pilihan label="Jabatan" className="w-auto" value={jabatan} opsi={opsi("Semua Jabatan", jabatanOpsi)}
            ubah={(j) => { aturJabatan(j); setPage(1); }} />
          <Pilihan label="Status" className="w-auto" value={perStatus} opsi={opsi("Semua Status", status)}
            ubah={(s) => { aturStatus(s); setPage(1); }} />
          <Button type="button" size="sm" variant="outline" disabled={!data || !hasil.length || memuat}
            onClick={() => data && unduhRekap(data, hasil)}><Download aria-hidden />Export</Button>
        </>}
        rows={data ? hasil.map((o) => {
          const oBuka = o.bolehRinci || !!data.slip[o.id];
          return {
            id: o.id,
            sel: [<div key="nama" className="max-w-60">
              {oBuka ? <Link data-tujuan-rincian href={buka(o.id)}
                aria-label={o.nama}><TeksSel className="max-w-28 sm:max-w-44">{formatNamaOrang(o.nama)}</TeksSel></Link>
                : <TeksSel className="max-w-28 sm:max-w-44" bukaSaatDiketuk>{formatNamaOrang(o.nama)}</TeksSel>}
              <span className="block text-xs text-muted-foreground">{o.id}</span>
            </div>,
            o.outlet, o.jabatan, o.ringkasanHadir === null ? "—" : formatNumber(o.ringkasanHadir),
            rupiahGaji(o.nominal?.tf1), rupiahGaji(o.nominal?.tf2), rupiahGaji(o.nominal?.total),
            <StatusRekapGaji key="status" data={data} id={o.id} />],
            aksi: oBuka && <AksiBaris nama={o.nama} jumlahMaks={1}
              tindakan={[{ nama: "Lihat rincian", ikon: ikonAksi.lihat, href: buka(o.id) }]} />,
          };
        }) : []} />
    </div>
  </>;
}
