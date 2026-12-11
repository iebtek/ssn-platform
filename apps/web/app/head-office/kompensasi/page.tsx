"use client";

import { useState } from "react";
import { parseNonNegativeNumber } from "@ssn/domain";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import { AksesKomunikasi } from "../../_hrd/komunikasi-ui";
import { Isian, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { DaftarM2, DetailPengajuan } from "../../outlet/pengajuan-saya/bersama";
import { rpcPengajuan, unggahBukti, type Pengajuan } from "../../outlet/pengajuan-saya/data";
import { useAkses } from "../../masuk/sesi";

type Transfer = { ajuan: Pengajuan; segarkan: () => void };

function DialogTransfer({ pilihan, tutup, selesai }: { pilihan: Transfer; tutup: () => void; selesai: () => void }) {
  const { ajuan, segarkan } = pilihan;
  const [biayaAdmin, setBiayaAdmin] = useState("0");
  const biaya = parseNonNegativeNumber(biayaAdmin || "0");
  const [foto,setFoto] = useState<File>();
  const [sibuk,setSibuk] = useState(false);
  const [galat,setGalat] = useState("");
  async function transfer() {
    if (!foto || biaya === undefined || sibuk) return;
    setSibuk(true); setGalat("");
    try {
      const bukti = await unggahBukti(foto,"transfer");
      await rpcPengajuan("hrd_m2_transfer",{ id:ajuan.id,bukti,biaya_admin:biaya });
      segarkan(); selesai();
    } catch(e) { setGalat(e instanceof Error ? e.message : "Transfer belum tersimpan."); }
    finally { setSibuk(false); }
  }
  return <DetailPengajuan ajuan={ajuan} judul="Transfer kompensasi" tutup={() => { if (!sibuk) tutup(); }}
    kaki={<><Button variant="outline" disabled={sibuk} onClick={tutup}>Tutup</Button>
      <TombolAksi aksi="simpan" utama disabled={sibuk || !foto || biaya === undefined} onClick={() => void transfer()}>Tandai Sudah dibayar</TombolAksi></>}>
    <p className="text-sm text-muted-foreground">Rekening tersimpan di Data Karyawan.</p>
    {ajuan.diperiksa && <p className="text-sm">Disetujui · {new Intl.DateTimeFormat("id-ID",
      { dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta" }).format(new Date(ajuan.diperiksa))} WIB</p>}
    <p className="text-sm">Wallet · {ajuan.akun_wallet ?? "Outlet " + ajuan.outlet}</p>
    <Isian label="Bukti transfer"><Input type="file" accept="image/jpeg,image/png,image/webp" disabled={sibuk}
      onChange={(e) => setFoto(e.target.files?.[0])} /></Isian>
    <Isian label="Biaya admin"><InputAngka value={biayaAdmin} ubah={setBiayaAdmin} uang desimal={0} disabled={sibuk}
      aria-label="Biaya admin" /></Isian>
    {biaya === undefined && <PesanInduk gagal>Biaya admin tidak valid.</PesanInduk>}
    {galat && <PesanInduk gagal>{galat}</PesanInduk>}
  </DetailPengajuan>;
}

function Finance() {
  const akses = useAkses();
  const bolehTransfer = akses.status === "aktif" && akses.peran === "finance";
  const [pilihan,setPilihan] = useState<Transfer>();
  const [pesan,setPesan] = useState("");
  return <>
    {pesan && <PesanInduk>{pesan}</PesanInduk>}
    <DaftarM2 judul="Kompensasi" mode="finance" aksi={(ajuan,segarkan) => !bolehTransfer ? [] : ajuan.status === "Disetujui" ?
      [{ nama:"Transfer",ikon:ikonAksi.bayar,jalankan:() => { setPesan(""); setPilihan({ ajuan,segarkan }); } }] :
      ajuan.wallet_status === "gagal" ? [{ nama:"Coba lagi",ikon:ikonAksi.kirim,jalankan:async () => {
        setPesan("");
        try { await rpcPengajuan("hrd_m2_wallet_ulang",{ id:ajuan.id }); segarkan(); }
        catch { setPesan("Pencatatan Wallet belum bisa dicoba lagi."); }
      } }] : []} />
    {pilihan && <DialogTransfer pilihan={pilihan} tutup={() => setPilihan(undefined)}
      selesai={() => { setPilihan(undefined); setPesan("Transfer ditandai."); }} />}
  </>;
}
export default function Page() {
  return <AksesKomunikasi peran={["owner","manager","finance"]}><Finance /></AksesKomunikasi>;
}
