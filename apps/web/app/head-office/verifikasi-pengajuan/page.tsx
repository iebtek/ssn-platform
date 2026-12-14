"use client";

import { Suspense, useCallback, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { formatNamaOrang } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Isian, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { useAkses } from "../../masuk/sesi";
import { AksesKomunikasi } from "../../_hrd/komunikasi-ui";
import { DaftarM2, DetailPengajuan } from "../../outlet/pengajuan-saya/bersama";
import { opsiKaryawan, rpcPengajuan, type CalonKaryawan, type Pengajuan } from "../../outlet/pengajuan-saya/data";

type Putusan = { ajuan: Pengajuan; tolak: boolean; segarkan: () => void; pemicu: HTMLElement | null };

function DialogPutusan({ pilihan, tutup, selesai }: { pilihan: Putusan; tutup: () => void; selesai: (pesan: string) => void }) {
  const { ajuan, tolak, segarkan } = pilihan;
  const akses = useAkses();
  const aturPenerima = !tolak && ajuan.jenis === "kompensasi" && akses.status === "aktif" && ["owner","hrd"].includes(akses.peran);
  const ambilPenerima = useCallback(() => aturPenerima ?
    rpcPengajuan<CalonKaryawan[]>("hrd_m2_penerima",{ id:ajuan.id }) : Promise.resolve([]),[aturPenerima,ajuan.id]);
  const rekan = useMuatDaftar(ambilPenerima);
  const penerimaAwal = rekan.data?.find((r) => r.tetap)?.id ?? "";
  const [penerima,setPenerima] = useState<string>();
  const [wadahPopup, setWadahPopup] = useState<HTMLDivElement | null>(null);
  const [catatan,setCatatan] = useState("");
  const [galat,setGalat] = useState("");
  const [sibuk,setSibuk] = useState(false);
  const mengirim = useRef(false);
  async function putuskan() {
    if (mengirim.current || (tolak && !catatan.trim())) return;
    mengirim.current = true;
    setSibuk(true); setGalat("");
    try {
      const putusan = tolak ? "Ditolak" : "Disetujui";
      await rpcPengajuan("hrd_m2_putuskan", {
        id: ajuan.id, putusan, catatan, penerima: penerima === penerimaAwal ? "" : penerima ?? "",
      });
      segarkan(); selesai("Pengajuan " + putusan.toLowerCase() + ".");
    } catch(e) { setGalat(e instanceof Error ? e.message : "Putusan belum tersimpan."); }
    finally { mengirim.current = false; setSibuk(false); }
  }
  return <DetailPengajuan ajuan={ajuan} judul={tolak ? "Tolak pengajuan" : "Setujui pengajuan"} tutup={() => { if (!sibuk) tutup(); }}
    keputusan={{ pemicu: pilihan.pemicu }} wadahPopup={setWadahPopup}
    kaki={<>
      <Button variant="outline" disabled={sibuk} onClick={tutup}>Batal</Button>
      <TombolAksi aksi={tolak ? "batal" : "setujui"} utama disabled={sibuk || (tolak && !catatan.trim())}
        onClick={() => void putuskan()}>{tolak ? "Tolak" : "Setujui"}</TombolAksi>
    </>}>
    {aturPenerima && <Isian label="Penerima transfer">
      {rekan.menyegarkan ? <p role="status" className="text-sm text-muted-foreground">Memuat pilihan penerima…</p>
        : <Pilihan label="Penerima transfer" value={penerima ?? penerimaAwal} ubah={setPenerima} disabled={sibuk} wadahPopup={wadahPopup}
          opsi={penerimaAwal && rekan.data ? opsiKaryawan(rekan.data)
            : [{ value: "", label: (ajuan.nama_penerima ? formatNamaOrang(ajuan.nama_penerima) : "Pengaju") + " (saat ini)" },
              ...opsiKaryawan(rekan.data ?? [])]} />}
      {rekan.galat && <PesanInduk gagal>Daftar penerima belum bisa dimuat. Penerima saat ini tetap dipakai.
        <Button type="button" variant="link" disabled={sibuk} onClick={rekan.muat}>Coba lagi</Button>
      </PesanInduk>}
    </Isian>}
    <Isian label={tolak ? "Catatan penolakan (wajib)" : "Catatan (opsional)"}>
      <Textarea aria-label={tolak ? "Catatan penolakan (wajib)" : "Catatan (opsional)"} rows={3} maxLength={500}
        placeholder={tolak ? "Tulis alasan penolakan" : "Tulis catatan jika perlu"}
        value={catatan} onChange={(e) => setCatatan(e.target.value)} required={tolak} disabled={sibuk} />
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
  function buka(ajuan: Pengajuan, segarkan: () => void, tolak: boolean) {
    const aktif = document.activeElement;
    const idPemicu = aktif?.closest("[role=menu]")?.getAttribute("aria-labelledby");
    const pemicu = idPemicu ? document.getElementById(idPemicu) : aktif instanceof HTMLElement ? aktif : null;
    setPesan("");
    setPutusan({ ajuan, segarkan, tolak, pemicu });
  }
  return <>
    {pesan && <PesanInduk>{pesan}</PesanInduk>}
    <DaftarM2 key={JSON.stringify(filterAwal)} filterAwal={filterAwal} mode="verifikasi" judul="Verifikasi pengajuan" aksi={(ajuan,segarkan) => ajuan.status === "Menunggu HRD" ? [
      { nama:"Tolak",ikon:ikonAksi.batal,jalankan:() => buka(ajuan, segarkan, true) },
      { nama:"Setujui",ikon:ikonAksi.setujui,jalankan:() => buka(ajuan, segarkan, false) },
    ] : []} />
    {putusan && <DialogPutusan pilihan={putusan} tutup={() => setPutusan(undefined)}
      selesai={(p) => { setPutusan(undefined); setPesan(p); }} />}
  </>;
}

export default function Page() {
  return <AksesKomunikasi peran={["owner","manager","hrd"]}><Suspense><Verifikasi /></Suspense></AksesKomunikasi>;
}
