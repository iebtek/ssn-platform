"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@ssn/ui/components/alert-dialog";
import { Button } from "@ssn/ui/components/button";
import { labelOutlet } from "@ssn/domain";
import { Card } from "../../gaya/b/_ui/card";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { DialogHapus, DialogVoid } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { KartuCatatan, kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { KembaliInduk, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { KepalaDetail } from "../../central-kitchen/_bersama/kepala-detail";
import { Status } from "../../central-kitchen/_bersama/status";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../central-kitchen/_bersama/tabel-dasar";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { alamatTerbuang, rpcTerbuang, tindakanTerbuang, type AksiTerbuang, type DetailTerbuang } from "./data";
import { bersihkanFoto } from "./berkas";
import { CetakTerbuang } from "./cetak";
import { FotoTerbuangOutlet } from "./foto";

const peran: Record<string, string> = { owner: "Owner", manager: "Manager", purchasing: "Purchasing", finance: "Finance", crew: "Crew" };
const waktu = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

export function Detail({ dok, bolehUbah, bolehPutuskan, aksiAwal, kembali, ubah, pesan, selesai }: {
  dok: DetailTerbuang; bolehUbah: boolean; bolehPutuskan: boolean; aksiAwal: AksiTerbuang;
  kembali: () => void; ubah: () => void; pesan: string; selesai: (aksi: AksiTerbuang, pesan: string) => void;
}) {
  const tindakan = tindakanTerbuang(dok, bolehUbah, bolehPutuskan);
  const [dialog, setDialog] = useState<AksiTerbuang>(tindakan.includes(aksiAwal) ? aksiAwal : "lihat");
  const [alasan, setAlasan] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [cetak, setCetak] = useState<DetailTerbuang | null>(null);
  const kunci = useRef(false);

  const cetakDokumen = useCallback(async () => {
    if (kunci.current) return;
    kunci.current = true; setSibuk(true); setGalat("");
    try { setCetak(await rpcTerbuang("outlet_detail_terbuang", { id: dok.id, cetak: true })); }
    catch (e) { setGalat(e instanceof Error ? e.message : "Cetak gagal disiapkan."); }
    finally { kunci.current = false; setSibuk(false); }
  }, [dok.id]);
  useEffect(() => { if (!cetak) return; const frame = requestAnimationFrame(() => window.print()); const tutup = () => setCetak(null); window.addEventListener("afterprint", tutup); return () => { cancelAnimationFrame(frame); window.removeEventListener("afterprint", tutup); }; }, [cetak]);
  async function jalankan(aksi: AksiTerbuang) {
    if (kunci.current) return;
    kunci.current = true; setSibuk(true); setGalat("");
    try {
      const data = { id: dok.id, revisi: dok.revisi, permintaan: crypto.randomUUID() };
      if (["hapus", "void", "setujui", "tolak"].includes(aksi)) await rpcTerbuang("outlet_aksi_terbuang", { ...data, aksi, alasan });
      if (aksi === "hapus") await bersihkanFoto(dok.id).catch(() => undefined);
      if (aksi === "ajukan") await rpcTerbuang("outlet_simpan_terbuang", { ...data, outlet_id: dok.outlet_id, tanggal: dok.tanggal, catatan: dok.catatan ?? "", draf: false,
        baris: dok.baris.map((b) => ({ bahan_id: b.bahan_id, satuan_id: b.satuan_id, satuan: b.satuan, satuan_dasar: b.satuan_dasar, konversi: b.konversi, qty: b.qty, alasan: b.alasan ?? "", catatan: b.catatan ?? "" })) });
      const hasil = aksi === "hapus" ? "Draf dihapus." : aksi === "ajukan" ? "Dokumen diajukan." : aksi === "void" ? "Dokumen di-Void." : aksi === "setujui" ? "Dokumen disetujui." : "Dokumen ditolak.";
      setDialog("lihat"); selesai(aksi, hasil);
    } catch (e) { setDialog("lihat"); setGalat(e instanceof Error ? e.message : "Aksi gagal."); }
    finally { kunci.current = false; setSibuk(false); }
  }
  const bolehCetak = dok.status === "Disetujui";
  return <>
    <section className="grid min-w-0 gap-4 pb-20 print:hidden">
      <KepalaDetail judul="Stok Terbuang" status={dok.status} identitas={dok.nomor} kembali={<KembaliInduk judul="Stok Terbuang" href={alamatTerbuang} kembali={kembali} />} />
      {galat && <PesanInduk gagal>{galat}</PesanInduk>}{pesan && <PesanInduk>{pesan}</PesanInduk>}
      <Card className={kartuIsian}><h2 className="font-semibold">Informasi Dokumen</h2><dl className="grid grid-cols-2 gap-4 text-sm"><div><dt className="text-muted-foreground">Outlet</dt><dd>{labelOutlet(dok.outlet_id, dok.outlet_nama)}</dd></div><div><dt className="text-muted-foreground">Tanggal</dt><dd>{formatTanggal(dok.tanggal)}</dd></div></dl></Card>
      <Card className={kartuIsian + " min-w-0"}><h2 className="font-semibold">Barang Terbuang</h2><div className="overflow-x-auto"><Table aria-label="Rincian Barang" className="min-w-[780px]"><TableHeader><TableRow><TableHead>Barang</TableHead><TableHead angka>Jumlah</TableHead><TableHead>Satuan</TableHead><TableHead>Alasan</TableHead><TableHead>Catatan</TableHead><TableHead>Foto</TableHead></TableRow></TableHeader><TableBody>{dok.baris.map((b) => <TableRow key={b.id}><TableCell className="font-medium">{b.nama}</TableCell><TableCell angka>{b.qty}</TableCell><TableCell>{b.satuan}</TableCell><TableCell>{b.alasan || "—"}</TableCell><TableCell>{b.catatan || "—"}</TableCell><TableCell><FotoTerbuangOutlet nama={b.nama} path={b.foto_path} /></TableCell></TableRow>)}</TableBody></Table></div></Card>
      {dok.status === "Ditolak" && [...dok.riwayat].reverse().find((r) => r.status === "Ditolak")?.alasan && <Card className={kartuIsian}><h2 className="font-semibold">Alasan penolakan</h2><p>{[...dok.riwayat].reverse().find((r) => r.status === "Ditolak")?.alasan}</p></Card>}
      {dok.riwayat.length > 0 && <Card className={kartuIsian}><h2 className="font-semibold">Riwayat Status</h2><ul className="divide-y">{dok.riwayat.map((r, i) => <li key={i} className="flex flex-wrap items-center gap-3 py-2"><time className="text-sm text-muted-foreground">{waktu.format(new Date(r.waktu))} WIB</time><Status nilai={r.status} /><span className="text-sm text-muted-foreground">{peran[r.peran] ?? r.peran}</span>{r.alasan && <span className="text-sm">{r.alasan}</span>}</li>)}</ul></Card>}
      <KartuCatatan value={dok.catatan ?? ""} bacaSaja />
      {tindakan.length > 1 && <BilahAksi label="Tombol bawah" pisahkanAksi sekunder={[
        tindakan.includes("hapus") && { aksi: "hapus", label: "Hapus Draf", merusak: true, disabled: sibuk, jalankan: () => setDialog("hapus") },
        tindakan.includes("void") && { aksi: "void", label: "Void", merusak: true, disabled: sibuk, jalankan: () => { setAlasan(""); setDialog("void"); } },
        tindakan.includes("ubah") && { aksi: "ubah", label: dok.status === "Ditolak" ? "Perbaiki" : "Ubah", disabled: sibuk, jalankan: ubah },
        tindakan.includes("setujui") && { aksi: "setujui", label: "Setujui", disabled: sibuk, jalankan: () => setDialog("setujui") },
        tindakan.includes("tolak") && { aksi: "batal", label: "Tolak", disabled: sibuk, jalankan: () => { setAlasan(""); setDialog("tolak"); } },
      ]} utama={tindakan.includes("ajukan") ? <TombolAksi aksi="simpan" utama disabled={sibuk} onClick={() => setDialog("ajukan")}>Ajukan</TombolAksi>
        : bolehCetak && <TombolAksi aksi="cetak" utama disabled={sibuk} onClick={() => void cetakDokumen()}>Cetak</TombolAksi>} />}
    </section>
    <DialogHapus open={dialog === "hapus"} nama="draf stok terbuang" identitas={[{ label: "Nomor", value: dok.nomor }]} deskripsi="Draf dihapus permanen. Nomornya tidak dipakai ulang." sibuk={sibuk} tutup={() => setDialog("lihat")} konfirmasi={() => void jalankan("hapus")} />
    <DialogVoid open={dialog === "void"} nama={dok.nomor} deskripsi="Pembatalan disimpan di riwayat dan membalikkan gerakan stok pada tanggal dokumen." alasan={alasan} isiAlasan={setAlasan} sibuk={sibuk} tutup={() => setDialog("lihat")} konfirmasi={() => void jalankan("void")} />
    <AlertDialog open={dialog === "setujui" || dialog === "tolak" || dialog === "ajukan"} onOpenChange={(buka) => !buka && setDialog("lihat")}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{dialog === "setujui" ? "Setujui dokumen?" : dialog === "tolak" ? "Tolak dokumen?" : "Ajukan dokumen?"}</AlertDialogTitle><AlertDialogDescription>{dialog === "setujui" ? "Stok akan berkurang memakai tanggal dokumen setelah saldo diperiksa ulang." : dialog === "tolak" ? "Alasan penolakan disimpan di riwayat dan stok tidak berubah." : "Stok belum berkurang. Saldo akan diperiksa lagi saat disetujui."}</AlertDialogDescription></AlertDialogHeader>{dialog === "tolak" && <textarea aria-label="Alasan penolakan" className="min-h-24 rounded-md border bg-background p-2" value={alasan} onChange={(e) => setAlasan(e.target.value)} />}{dialog === "setujui" ? <AlertDialogFooter><AlertDialogCancel disabled={sibuk}>Batal</AlertDialogCancel><Button disabled={sibuk} onClick={() => void jalankan("setujui")}>Setujui</Button></AlertDialogFooter> : dialog === "tolak" ? <AlertDialogFooter><AlertDialogCancel disabled={sibuk}>Batal</AlertDialogCancel><Button disabled={sibuk || !alasan.trim()} onClick={() => void jalankan("tolak")}>Tolak</Button></AlertDialogFooter> : <AlertDialogFooter><AlertDialogCancel disabled={sibuk}>Batal</AlertDialogCancel><Button disabled={sibuk} onClick={() => void jalankan("ajukan")}>Ajukan</Button></AlertDialogFooter>}</AlertDialogContent></AlertDialog>
    {cetak && <CetakTerbuang dok={cetak} outlet={labelOutlet(cetak.outlet_id, cetak.outlet_nama)} />}
  </>;
}
