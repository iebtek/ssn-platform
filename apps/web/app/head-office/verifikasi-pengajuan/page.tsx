"use client";

import { Suspense, useCallback, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@ssn/ui/components/button";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Isian, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { useAkses } from "../../masuk/sesi";
import { AksesKomunikasi } from "../../_hrd/komunikasi-ui";
import { DaftarM2, DetailPengajuan } from "../../outlet/pengajuan-saya/bersama";
import { rpcPengajuan, type Pengajuan } from "../../outlet/pengajuan-saya/data";

type Putusan = { ajuan: Pengajuan; tolak: boolean; segarkan: () => void };

function DialogPutusan({ pilihan, tutup, selesai }: { pilihan: Putusan; tutup: () => void; selesai: (pesan: string) => void }) {
  const { ajuan, tolak, segarkan } = pilihan;
  const akses = useAkses();
  const aturPenerima = !tolak && ajuan.jenis === "kompensasi" && akses.status === "aktif" && ["owner","hrd"].includes(akses.peran);
  const ambilPenerima = useCallback(() => aturPenerima ?
    rpcPengajuan<{ id: string; nama: string }[]>("hrd_m2_penerima",{ id:ajuan.id }) : Promise.resolve([]),[aturPenerima,ajuan.id]);
  const rekan = useMuatDaftar(ambilPenerima);
  const [penerima,setPenerima] = useState("");
  const [catatan,setCatatan] = useState("");
  const [galat,setGalat] = useState("");
  const [sibuk,setSibuk] = useState(false);
  async function putuskan() {
    setSibuk(true); setGalat("");
    try {
      const putusan = tolak ? "Ditolak" : "Disetujui";
      await rpcPengajuan("hrd_m2_putuskan",{ id:ajuan.id,putusan,catatan,penerima });
      segarkan(); selesai("Pengajuan " + putusan.toLowerCase() + ".");
    } catch(e) { setGalat(e instanceof Error ? e.message : "Putusan belum tersimpan."); }
    finally { setSibuk(false); }
  }
  return <DetailPengajuan ajuan={ajuan} judul={tolak ? "Tolak pengajuan" : "Setujui pengajuan"} tutup={() => { if (!sibuk) tutup(); }}
    kaki={<>
      <Button variant="outline" disabled={sibuk} onClick={tutup}>Batal</Button>
      <TombolAksi aksi={tolak ? "batal" : "setujui"} utama disabled={sibuk || (tolak && !catatan.trim())}
        onClick={() => void putuskan()}>{tolak ? "Tolak" : "Setujui"}</TombolAksi>
    </>}>
    {aturPenerima && <Isian label="Penerima transfer"><Pilihan label="Penerima transfer" value={penerima} ubah={setPenerima}
      opsi={[{ value:"",label:ajuan.nama_penerima ?? "Pengaju" },...(rekan.data ?? []).filter((r) => r.nama !== ajuan.nama_penerima)
        .map((r) => ({ value:r.id,label:r.nama }))]} /></Isian>}
    <Isian label={tolak ? "Catatan penolakan (wajib)" : "Catatan (opsional)"}>
      <Textarea maxLength={500} value={catatan} onChange={(e) => setCatatan(e.target.value)} required={tolak} />
    </Isian>
    {galat && <PesanInduk gagal>{galat}</PesanInduk>}
  </DetailPengajuan>;
}

function Verifikasi() {
  const query = useSearchParams();
  const jenis = query.get("jenis");
  const bulan = query.get("bulan") ?? "";
  const filterAwal = {
    jenis: jenis === "banding" ? ["Banding"] : jenis === "izin" ? ["Perizinan"] : jenis === "kompensasi" ? ["Kompensasi"] : [],
    status: query.get("status") === "menunggu" ? ["Menunggu HRD"] : [],
    bulan: /^\d{4}-(0[1-9]|1[0-2])$/.test(bulan) ? bulan : "",
  };
  const [putusan,setPutusan] = useState<Putusan>();
  const [pesan,setPesan] = useState("");
  return <>
    {pesan && <PesanInduk>{pesan}</PesanInduk>}
    <DaftarM2 key={JSON.stringify(filterAwal)} filterAwal={filterAwal} mode="verifikasi" judul="Verifikasi pengajuan" aksi={(ajuan,segarkan) => ajuan.status === "Menunggu HRD" ? [
      { nama:"Tolak",ikon:ikonAksi.batal,jalankan:() => { setPesan(""); setPutusan({ ajuan,segarkan,tolak:true }); } },
      { nama:"Setujui",ikon:ikonAksi.setujui,jalankan:() => { setPesan(""); setPutusan({ ajuan,segarkan,tolak:false }); } },
    ] : []} />
    {putusan && <DialogPutusan pilihan={putusan} tutup={() => setPutusan(undefined)}
      selesai={(p) => { setPutusan(undefined); setPesan(p); }} />}
  </>;
}

export default function Page() {
  return <AksesKomunikasi peran={["owner","manager","hrd"]}><Suspense><Verifikasi /></Suspense></AksesKomunikasi>;
}
