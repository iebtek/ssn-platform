"use client";

import { useCallback, useState } from "react";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../central-kitchen/_bersama/tabel-dasar";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { hrd, labelPengajuan } from "./data";
import { bidang, IsianHrd, tampilkan, type Kunci } from "./isian";

export function Persetujuan({ id, kembali }: {id: string; kembali: () => void}) {
  const muat = useCallback(() => hrd("hrd_detail_pengajuan", { id }), [id]);
  const hasil = useMuatDaftar(muat);
  const [kandidat, setKandidat] = useState("");
  const [catatan, setCatatan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const data = hasil.data;
  const lama = { ...data?.lama, ...data?.lama?.rahasia };
  const kolom = Object.entries(data?.baru ?? {}).filter(([k, nilai]) => k in bidang && nilai !== lama[k]);
  async function putuskan(setuju: boolean) {
    setSibuk(true);
    setGalat("");
    try { await hrd("hrd_periksa_pengajuan", { id, setuju, catatan, karyawan_id: kandidat || undefined }); kembali(); }
    catch (e) { setGalat(e instanceof Error ? e.message : "Keputusan belum berhasil disimpan."); }
    finally { setSibuk(false); }
  }
  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) kembali(); }}>
    <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl">
      <DialogHeader>
        <DialogTitle>{data ? labelPengajuan[data.jenis] : "Persetujuan data karyawan"}
          {data?.baru.nama_lengkap || data?.lama?.nama_lengkap ? " · " + (data.baru.nama_lengkap ?? data.lama?.nama_lengkap) : ""}</DialogTitle>
        <DialogDescription>{data ? "Dikirim karyawan " + new Date(data.dibuat_pada).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) : "Memuat pengajuan…"}</DialogDescription>
      </DialogHeader>
      {data && <>
        {data.jenis === "hubungkan_akun" && <IsianHrd nama="Karyawan yang cocok" nilai={kandidat} ubah={setKandidat}
          pilihan={data.kandidat.map((k) => ({ label: k.nama_lengkap + " · " + k.id, value: k.id }))} />}
        {data.jenis === "hubungkan_akun" && !data.kandidat.length && <p className="text-sm text-muted-foreground">Belum ada kandidat di outlet pengajuan.</p>}
        <Table aria-label="Perbandingan data lama dan baru">
          <TableHeader><TableRow>{["Kolom","Sebelum","Sesudah"].map((k) => <TableHead key={k}>{k}</TableHead>)}</TableRow></TableHeader>
          <TableBody>{kolom.map(([k, nilai]) => <TableRow key={k}>
            <TableCell>{bidang[k as Kunci]}</TableCell>
            <TableCell className="max-w-44 whitespace-normal wrap-break-word">{k.startsWith("foto") && lama[k] ? "Tersedia" : tampilkan(lama[k])}</TableCell>
            <TableCell className="max-w-44 whitespace-normal wrap-break-word">{k.startsWith("foto") && nilai ? "Tersedia" : tampilkan(nilai)}</TableCell>
          </TableRow>)}</TableBody>
        </Table>
        <IsianHrd nama="Catatan HRD" anak={(id) => <Textarea id={id} value={catatan} onChange={(e) => setCatatan(e.target.value)} />} />
      </>}
      {(galat || hasil.galat) && <PesanInduk gagal>{galat || "Pengajuan belum bisa dimuat."}</PesanInduk>}
      <DialogFooter>
        <DialogClose render={<TombolAksi aksi="batal" disabled={sibuk} />}>Batal</DialogClose>
        <TombolAksi aksi="void" disabled={sibuk || !data || !catatan.trim()} onClick={() => void putuskan(false)}>Tolak</TombolAksi>
        <TombolAksi aksi="simpan" utama disabled={sibuk || !data || (data.jenis === "hubungkan_akun" && !kandidat)}
          onClick={() => void putuskan(true)}>Setujui</TombolAksi>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
