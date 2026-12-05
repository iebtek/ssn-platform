"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { Input } from "@ssn/ui/components/input";
import { parseImporKaryawan } from "../../../../../packages/domain/src/karyawan-impor";
import { TabelCK } from "../../central-kitchen/_bersama/tabel";
import { formHalaman } from "../../central-kitchen/_bersama/kelas-tabel";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { Bagian, IsianHrd, tampilkan } from "./isian";
import { hrd, namaOutlet, type Outlet } from "./data";

export function ImporKaryawan({ kembali, outlet }: { kembali: () => void; outlet: Outlet[] }) {
  const [hasil, setHasil] = useState<ReturnType<typeof parseImporKaryawan>>();
  const [galat, setGalat] = useState("");
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [page, setPage] = useState(1);
  async function baca(file?: File) {
    if (!file) return;
    setHasil(undefined);
    setGalat("");
    try {
      if (file.size > 5_000_000) throw new Error("Pilih CSV berukuran maksimal 5 MB.");
      setHasil(parseImporKaryawan(await file.text()));
      setPage(1);
    } catch (e) { setGalat(e instanceof Error ? e.message : "CSV belum bisa dibaca."); }
  }
  async function impor() {
    if (!hasil || hasil.temuan.some((t) => t.fatal)) return;
    setSibuk(true);
    setGalat("");
    try {
      const r = await hrd("hrd_impor_karyawan", hasil.data);
      setPesan(r.jumlah + " karyawan diimpor · " + r.undangan + " undangan siap · " + r.perlu_dicek + " perlu dicek HRD.");
      setHasil(undefined);
    } catch (e) { setGalat(e instanceof Error ? e.message : "Impor belum berhasil."); }
    finally { setSibuk(false); }
  }
  return <section className={formHalaman}>
    <header className="space-y-1">
      <Link href="/head-office/data-karyawan/" onClick={(e) => { e.preventDefault(); kembali(); }}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground"><ArrowLeft className="size-4" aria-hidden />Kembali ke Data Karyawan</Link>
      <h1 className="text-2xl font-semibold tracking-tight">Impor data karyawan</h1>
    </header>
    {galat && <PesanInduk gagal>{galat}</PesanInduk>}
    {pesan ? <PesanInduk>{pesan}</PesanInduk> :
      <Bagian judul="Master_Karyawan">
        <p className="text-sm text-muted-foreground">Unggah CSV dengan judul kolom di baris ke-4. Impor awal bisa dijalankan satu kali.</p>
        <IsianHrd nama="Berkas CSV" anak={(id) => <Input id={id} type="file" accept=".csv,text/csv" disabled={sibuk}
          onChange={(e) => void baca(e.currentTarget.files?.[0])} />} />
      </Bagian>}
    {hasil && <>
      <Bagian judul="Pratinjau">
        <p>{hasil.data.length} karyawan · {hasil.undangan} calon undangan</p>
        {hasil.temuan.length > 0 && <ul className="space-y-1 text-sm">
          {hasil.temuan.map((t) => <li key={t.baris + t.pesan}>Baris {t.baris} · {t.pesan}</li>)}
        </ul>}
      </Bagian>
      <TabelCK judul="Pratinjau impor karyawan" kolom={["ID","Nama","Outlet","Jabatan","Tampil di Web"]}
        rows={hasil.data.map((k,i) => ({
          id: String(i), sel: [k.id,k.nama_lengkap,namaOutlet(outlet.find((o) => o.id === k.outlet_id)),k.jabatan,tampilkan(k.tampil_di_web)],
        }))} toolbar={null} page={page} setPage={setPage} />
      <BilahAksi utama={<TombolAksi aksi="import" utama disabled={sibuk || hasil.temuan.some((t) => t.fatal)}
        onClick={() => void impor()}>Impor</TombolAksi>} />
    </>}
  </section>;
}
