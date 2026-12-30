"use client";

import { AksesKaryawanCrew } from "../akses-karyawan";
import { Suspense, useState } from "react";
import { Download } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { db } from "@ssn/db";
import { Button } from "@ssn/ui/components/button";
import type { VersiPayslip } from "../../../../../packages/domain/src/hrd/payslip";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { ukuranHalamanAwal } from "../../central-kitchen/_bersama/pagination";
import { judulHalaman, Status, TabelCK } from "../../central-kitchen/_bersama/tabel";
import { ikonAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { FormatPayslip } from "../../_hrd/gaji/format-payslip";
import { useUnduhPayslip } from "../../_hrd/gaji/unduh-payslip";
import { labelBulan } from "../../head-office/rekap-absen/data";

const judul = "Payslip saya";
type SlipSaya = VersiPayslip & { bulan: string };

async function muatSlipSaya() {
  const { data, error } = await db().rpc("hrd_p58_slip_saya");
  if (error) throw new Error("Payslip belum bisa dimuat.");
  return data as SlipSaya[];
}

function DaftarPayslip() {
  const bulanAwal = useSearchParams().get("bulan");
  const hasil = useMuatDaftar(muatSlipSaya);
  const [bulan, setBulan] = useState("");
  const [page, setPage] = useState(1);
  const pdf = useUnduhPayslip();
  const daftar = hasil.data ?? [];
  const terpilih = daftar.find((s) => s.bulan === bulan || (!bulan && s.bulan.slice(0, 7) === bulanAwal)) ?? daftar[0];

  return <section data-merek="seblak" className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    {/* shrink-0: slip di bawah tidak boleh menggencet tabel. Tanpa pagination setinggi isinya supaya slip
        langsung terlihat; selebihnya satu layar penuh seperti menu daftar lain. */}
    <div className={"flex shrink-0 flex-col gap-4" + (terpilih && daftar.length <= ukuranHalamanAwal ? "" : " h-full")}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className={judulHalaman}>{judul}</h1>
          <p className="text-muted-foreground">Slip terbit begitu TF 2 gajimu dibayar</p>
        </div>
        {terpilih && <Button variant="outline" className="w-full sm:w-auto" disabled={pdf.sibuk}
          onClick={() => void pdf.unduh(terpilih.bulan, terpilih)}>
          <Download aria-hidden />Unduh PDF
        </Button>}
      </header>
      <TabelCK judul={judul} kolom={["Periode", "Status"]} aksi toolbar={null} tampilkanKolom={false} page={page} setPage={setPage}
        memuat={hasil.menyegarkan} pesan={hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.muat} />}
        kosong={{ judul: "Belum ada payslip", catatan: "Payslip muncul setelah TF 2 gajimu dibayar." }}
        rows={daftar.map((s) => {
          const periode = labelBulan(s.bulan.slice(0, 7));
          return { id: s.bulan, sel: [periode,
            <Status key="status" nilai={s.versi > 1 ? "Revisi " + (s.versi - 1) : "Terbit"} varian="Selesai" />],
            aksi: <AksiBaris nama={periode} jumlahMaks={2} tindakan={[
              { nama: "Lihat slip", ikon: ikonAksi.lihat, jalankan: () => setBulan(s.bulan) },
              { nama: "Unduh PDF", ikon: Download, disabled: pdf.sibuk, jalankan: () => void pdf.unduh(s.bulan, s) },
            ]} />,
          };
        })} />
    </div>
    {pdf.galat && <p role="alert" className="rounded-lg border p-2 text-sm">{pdf.galat}</p>}
    {terpilih && <FormatPayslip orang={terpilih.isi} bulan={terpilih.bulan} terbit revisi={terpilih.versi} terbitPada={terpilih.terbit_pada} />}
  </section>;
}

export default function PayslipSaya() {
  return <AksesKaryawanCrew judul={judul} khususOwner><Suspense fallback={null}><DaftarPayslip /></Suspense></AksesKaryawanCrew>;
}
