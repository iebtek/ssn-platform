import { useEffect, useRef, useState } from "react";
import { labelOutlet } from "@ssn/domain";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@ssn/ui/components/alert-dialog";
import { Button } from "@ssn/ui/components/button";
import { Card } from "../../gaya/b/_ui/card";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { KartuCatatan, kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { DialogHapus, DialogVoid } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { KembaliInduk, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { formatNumber, formatTanggal } from "../../central-kitchen/_bersama/isian";
import { KepalaDetail } from "../../central-kitchen/_bersama/kepala-detail";
import { formHalaman } from "../../central-kitchen/_bersama/tabel";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { CetakOpname } from "../../central-kitchen/stok-opname/cetak";
import { RincianOpname } from "../../central-kitchen/stok-opname/rincian-opname";
import { alamatOpname, rincianOpname, rpcOpname, tindakanOpname, type Aksi, type DetailOpname } from "./data";

export type PilihanOpname = { id: string; aksi: Aksi; isiJadwal?: boolean };
type Mutasi = "final" | "hapus" | "void";

const peran = { owner: "Owner", manager: "Manager", purchasing: "Purchasing", finance: "Finance", crew: "Crew" };
const pesanAksi = { hapus: "Draf dihapus.", final: "Opname disimpan final.", void: "Opname di-Void." };
const jam = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

export function Detail({ dok, aksiAwal, crew, bolehUbah, bolehIsian, ubah, pesanAwal, kembali, kembaliStok, outletAktif, selesai }: {
  dok: DetailOpname; aksiAwal: Aksi; crew: boolean; bolehUbah: boolean;
  bolehIsian: boolean; ubah: () => void; pesanAwal: string;
  kembali: () => void; kembaliStok: string | null; outletAktif: string; selesai: (aksi: Aksi,info: string) => void;
}) {
  const tindakan = tindakanOpname(dok,bolehUbah,bolehIsian);
  const [dialog, setDialog] = useState<Aksi>(tindakan.includes(aksiAwal) ? aksiAwal : "lihat");
  const [alasan, setAlasan] = useState("");
  const [status, setStatus] = useState({ sibuk: false, galat: "", pesan: pesanAwal });
  const [cetak, setCetak] = useState<DetailOpname | null>(null);
  const kunci = useRef(false);
  const permintaan = useRef<{ aksi: Mutasi; versi: number; id: string } | null>(null);
  const { barang, baris } = rincianOpname(dok);
  const label = labelOutlet(dok.outlet_id,dok.outlet_nama);
  const sudahDihitung = dok.baris.some((b) => b.fisik !== null);

  async function cetakDokumen() {
    if (kunci.current) return;
    kunci.current = true;
    setStatus({ sibuk: true, galat: "", pesan: "" });
    try {
      setCetak(await rpcOpname("outlet_detail_opname",{ id: dok.id, cetak: true }));
    } catch (error) {
      setStatus({ sibuk: false, galat: String(error instanceof Error ? error.message : error), pesan: "" });
    } finally {
      kunci.current = false;
    }
  }

  useEffect(() => {
    if (!cetak) return;
    const tutup = () => { setCetak(null); setStatus({ sibuk: false, galat: "", pesan: "" }); };
    window.addEventListener("afterprint",tutup);
    const bingkai = requestAnimationFrame(() => window.print());
    return () => { cancelAnimationFrame(bingkai); window.removeEventListener("afterprint",tutup); };
  }, [cetak]);

  useEffect(() => {
    if (aksiAwal !== "cetak" || dok.status !== "Tersimpan") return;
    let aktif = true;
    void rpcOpname("outlet_detail_opname",{ id: dok.id, cetak: true }).then(
      (hasil) => { if (aktif) setCetak(hasil); },
      (e: Error) => { if (aktif) setStatus({ sibuk: false, galat: e.message, pesan: "" }); },
    );
    return () => { aktif = false; };
  }, [aksiAwal,dok.id,dok.status]);

  async function jalankan(aksi: Mutasi) {
    if (kunci.current || !tindakan.includes(aksi)) return;
    kunci.current = true;
    if (permintaan.current?.aksi !== aksi || permintaan.current.versi !== dok.revisi) {
      permintaan.current = { aksi, versi: dok.revisi, id: crypto.randomUUID() };
    }
    const data = { id: dok.id, revisi: dok.revisi, permintaan: permintaan.current.id };
    setStatus({ sibuk: true, galat: "", pesan: "" });
    try {
      if (aksi === "hapus") await rpcOpname("outlet_hapus_opname",data);
      if (aksi === "void") await rpcOpname("outlet_void_opname",{ ...data, alasan });
      if (aksi === "final") await rpcOpname("outlet_simpan_opname",{
        ...data, final: true, outlet_id: dok.outlet_id, tanggal: dok.tanggal, catatan: dok.catatan,
        baris: dok.baris.map((b) => ({ bahan_id: b.bahan_id, satuan: b.satuan, catatan: b.catatan })),
      });
      const pesan = outletAktif && outletAktif !== "semua" && outletAktif !== dok.outlet_id
        ? pesanAksi[aksi] + " Dokumen berada di luar filter outlet aktif." : pesanAksi[aksi];
      permintaan.current = null;
      setDialog("lihat");
      setStatus({ sibuk: false, galat: "", pesan });
      selesai(aksi,pesan);
    } catch (e) {
      setDialog("lihat");
      setStatus({ sibuk: false, galat: e instanceof Error ? e.message : "Aksi gagal.", pesan: "" });
    } finally {
      kunci.current = false;
    }
  }

  function buka(aksi: Aksi) {
    if (aksi === "void") setAlasan("");
    setDialog(aksi);
  }
  function tutup() {
    if (!kunci.current) setDialog("lihat");
  }
  const cetakan = cetak && rincianOpname(cetak);
  const sesudahFinal = dok.status === "Tersimpan";
  return <>
    <section className={formHalaman + " print:hidden"}>
      <KepalaDetail judul="Stok Opname" status={dok.status} identitas={dok.nomor}
        kembali={kembaliStok ? <KembaliInduk judul="Detail Stok" href={kembaliStok} kembali={() => window.location.assign(kembaliStok)} />
          : <KembaliInduk judul="Stok Opname" href={alamatOpname} kembali={kembali} />} />
      {status.galat && <PesanInduk gagal>{status.galat}</PesanInduk>}
      {status.pesan && <PesanInduk>{status.pesan}</PesanInduk>}
      <Card className={kartuIsian}>
        <h2 className="font-semibold">Informasi Dokumen</h2>
        <dl className="grid grid-cols-2 gap-4 text-sm">
          <div><dt className="text-muted-foreground">Outlet</dt><dd>{label}</dd></div>
          <div><dt className="text-muted-foreground">Tanggal</dt><dd>{formatTanggal(dok.tanggal)}</dd></div>
        </dl>
      </Card>
      <Card className={kartuIsian + " min-w-0"}>
        <h2 className="font-semibold">Barang Dihitung</h2>
        <RincianOpname barang={barang} baris={baris} sembunyikanSistem={crew && dok.status === "Draf"} />
        {dok.baris.some((b) => b.rujukan_telat?.length) && <>
          <h3 className="font-medium">Rujukan Telat Input</h3>
          <ul className="text-sm">{dok.baris.flatMap((b) => (b.rujukan_telat ?? []).map((r) => (
            <li key={b.id + ":" + r.dokumen_id}>{b.nama} · {r.nomor} · {formatNumber(r.perubahan)} {b.satuan_dasar}</li>
          )))}</ul>
        </>}
      </Card>
      {dok.riwayat.length > 0 && <Card className={kartuIsian}>
        <h2 className="font-semibold">Riwayat Status</h2>
        <ul className="divide-y text-sm">{dok.riwayat.map((r,i) => (
          <li key={i} className="flex flex-wrap gap-x-4 gap-y-1 py-2 first:pt-0 last:pb-0">
            <span><strong>{r.status}</strong> · {peran[r.peran as keyof typeof peran] ?? r.peran}
              {r.alasan && <span className="block text-muted-foreground">Alasan {r.alasan}</span>}</span>
            <time dateTime={r.waktu} className="text-muted-foreground">{jam.format(new Date(r.waktu))} WIB</time>
          </li>
        ))}</ul>
      </Card>}
      <KartuCatatan value={dok.catatan ?? ""} bacaSaja />
      {tindakan.length > 1 && <BilahAksi label="Tombol bawah" pisahkanAksi
        sekunder={[
          tindakan.includes("hapus") && { aksi: "hapus", label: "Hapus Draf", merusak: true, disabled: status.sibuk, jalankan: () => buka("hapus") },
          tindakan.includes("ubah") && { aksi: "ubah", label: "Ubah", disabled: status.sibuk, jalankan: ubah },
          tindakan.includes("void") && { aksi: "void", label: "Void", merusak: true, disabled: status.sibuk, jalankan: () => buka("void") },
        ]}
        utama={tindakan.includes("final")
          ? <TombolAksi aksi="simpan" utama disabled={status.sibuk || !sudahDihitung} onClick={() => buka("final")}>Simpan Final</TombolAksi>
          : sesudahFinal && <TombolAksi aksi="cetak" utama disabled={status.sibuk} onClick={() => void cetakDokumen()}>Cetak</TombolAksi>} />}
    </section>
    <DialogVoid open={dialog === "void" && tindakan.includes("void")} nama={dok.nomor}
      deskripsi="Pembatalan disimpan di riwayat dokumen." alasan={alasan} isiAlasan={setAlasan}
      sibuk={status.sibuk} tutup={tutup} konfirmasi={() => jalankan("void")} labelAksi="Void dokumen" />
    <DialogHapus open={dialog === "hapus" && tindakan.includes("hapus")} nama="draf stok opname"
      identitas={[{ label: "Nomor", value: dok.nomor }]} deskripsi="Draf dihapus permanen. Nomornya tidak dipakai ulang."
      sibuk={status.sibuk} tutup={tutup} konfirmasi={() => jalankan("hapus")} />
    <AlertDialog open={dialog === "final" && tindakan.includes("final")} onOpenChange={(o) => { if (!o) tutup(); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Simpan final?</AlertDialogTitle>
          <AlertDialogDescription>{sudahDihitung ? "Dokumen final memperbarui saldo stok." : "Isi hitungan minimal satu barang."}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={status.sibuk}>Batal</AlertDialogCancel>
          <Button disabled={status.sibuk || !sudahDihitung} onClick={() => void jalankan("final")}>Ya, simpan</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    {cetak && cetakan && <CetakOpname dok={cetak} {...cetakan} outlet={label} />}
  </>;
}
