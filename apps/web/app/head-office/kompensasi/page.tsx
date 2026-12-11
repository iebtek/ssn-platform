"use client";

import { useState } from "react";
import { parseNonNegativeNumber } from "@ssn/domain";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import { aksiUntukWallet, DialogTindakanWallet, labelAksiWallet, type AksiWallet, type SasaranWallet } from "../../_finance/dialog-tindakan-wallet";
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
  const peran = akses.status === "aktif" ? akses.peran : undefined;
  const bolehTransfer = peran === "finance";
  const bolehUlang = peran === "finance" || peran === "owner";
  const bolehBatal = peran === "owner" || peran === "manager";
  const [pilihan,setPilihan] = useState<Transfer>();
  const [tindakan,setTindakan] = useState<{ aksi: AksiWallet; sasaran: SasaranWallet; segarkan: () => void }>();
  const [pesan,setPesan] = useState("");
  function aksi(ajuan: Pengajuan, segarkan: () => void) {
    const daftar = [];
    const dibayar = ajuan.status === "Ditransfer";
    const tindakanWallet = aksiUntukWallet(ajuan.wallet_status, !dibayar, bolehUlang, bolehBatal);
    const ikon = { ulang: ikonAksi.kirim, manual: ikonAksi.setujui, batal: ikonAksi.batal,
      ulang_hapus: ikonAksi.kirim, hapus_manual: ikonAksi.setujui, ulang_semua: ikonAksi.kirim };
    const sasaran: SasaranWallet = { ...ajuan, total: ajuan.nominal ?? 0, nama: ajuan.nama_penerima ?? undefined,
      status_wallet: ajuan.wallet_status, pesan_wallet: ajuan.wallet_galat };
    if (bolehTransfer && ajuan.status === "Disetujui") daftar.push({ nama:"Transfer",ikon:ikonAksi.bayar,
      jalankan:() => { setPesan(""); setPilihan({ ajuan,segarkan }); } });
    for (const nama of tindakanWallet) daftar.push({ nama: labelAksiWallet[nama], ikon: ikon[nama],
      jalankan: () => { setPesan(""); setTindakan({ aksi:nama, sasaran, segarkan }); } });
    if (bolehBatal) for (const lama of ajuan.wallet_hapus_lama ?? []) {
      for (const nama of aksiUntukWallet(lama.status, true, false, true)) {
        daftar.push({ nama: labelAksiWallet[nama] + " · " + lama.nomor, ikon: ikon[nama],
          jalankan: () => setTindakan({ aksi:nama, sasaran:{ ...sasaran, nomor:lama.nomor, wallet_bayar:lama.id }, segarkan }) });
      }
    }
    return daftar;
  }
  return <>
    {pesan && <PesanInduk>{pesan}</PesanInduk>}
    <DaftarM2 judul="Kompensasi" mode="finance" aksi={aksi} />
    {pilihan && <DialogTransfer pilihan={pilihan} tutup={() => setPilihan(undefined)}
      selesai={() => { setPilihan(undefined); setPesan("Transfer ditandai."); }} />}
    {tindakan && <DialogTindakanWallet {...tindakan} jenis="kompensasi" tutup={() => setTindakan(undefined)}
      selesai={(teks) => { tindakan.segarkan(); setTindakan(undefined); setPesan(teks); }} />}
  </>;
}
export default function Page() {
  return <AksesKomunikasi peran={["owner","manager","finance"]}><Finance /></AksesKomunikasi>;
}
