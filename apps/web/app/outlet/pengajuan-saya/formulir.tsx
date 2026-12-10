"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Input } from "@ssn/ui/components/input";
import { Card } from "../../gaya/b/_ui/card";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import { formatRupiah } from "../../central-kitchen/_bersama/isian";
import { Isian, KembaliInduk, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { formHalaman, judulHalaman } from "../../central-kitchen/_bersama/kelas-tabel";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { AksesKomunikasi } from "../../_hrd/komunikasi-ui";
import { aturanIzin, jamMasukSebagianSah, tanggalPengajuan } from "../../../../../packages/domain/src/hrd/pengajuan";
import { bolehKompensasi, konteksPengajuan, daftarSaya, rpcPengajuan, unggahBukti, type JenisPengajuan, type Konteks } from "./data";

const jenisIzin = [
  { value: "tidak_masuk", label: "Tidak masuk", info: "Sakit atau izin pribadi" },
  { value: "masuk_sebagian", label: "Masuk sebagian", info: "Datang telat atau pulang awal terencana" },
  { value: "lembur", label: "Lembur", info: "Di luar jam shift" },
];
const jenisBanding = [
  { value: "lupa_absen", label: "Tidak absen / lupa absen", info: "Jam masuk atau pulang kosong" },
  { value: "telat", label: "Telat", info: "Ada alasan sah" },
];
const judul = { izin: "Perizinan baru", banding: "Banding absensi", kompensasi: "Kompensasi" };
const kirim = { izin: "Kirim pengajuan", banding: "Kirim banding", kompensasi: "Kirim kompensasi" };
const pilihanJam = [{ value: "masuk", label: "Jam masuk" },{ value: "pulang", label: "Jam pulang" },{ value: "keduanya", label: "Keduanya" }];

function Form({ jenis, data }: { jenis: JenisPengajuan; data: Konteks }) {
  const router = useRouter();
  const [rincian, setRincian] = useState(jenis === "izin" ? "tidak_masuk" : "lupa_absen");
  const [sebab, setSebab] = useState<"sakit" | "pribadi">("sakit");
  const [tanggal, setTanggal] = useState(data.hari_ini);
  const [sampai, setSampai] = useState("");
  const [masuk, setMasuk] = useState("");
  const [pulang, setPulang] = useState("");
  const [absenKosong, setAbsenKosong] = useState("masuk");
  const [absen, setAbsen] = useState("");
  const [alasan, setAlasan] = useState("");
  const [foto, setFoto] = useState<File[]>([]);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const izin = jenis === "izin";
  const banding = jenis === "banding";
  const tidakMasuk = izin && rincian === "tidak_masuk";
  const tanggalTerpilih = tanggalPengajuan(tanggal, izin ? sampai || tanggal : tanggal);
  const bulan = tanggal.slice(0, 7);
  const sisa = Math.max(0, data.kuota_sakit - (data.sakit[bulan] ?? 0));
  const kembali = () => router.push(daftarSaya);
  async function simpan() {
    setGalat("");
    if (!alasan.trim()) { setGalat("Isi alasan pengajuan."); return; }
    if (!tanggalTerpilih.length) { setGalat("Periksa rentang tanggal."); return; }
    if (tidakMasuk) {
      const hitungan = { ...data.sakit };
      for (const hari of tanggalTerpilih) {
        const bulanHari = hari.slice(0, 7);
        const hasil = aturanIzin({ tanggal: hari, hariIni: data.hari_ini, sebab, adaBukti: foto.length > 0,
          sakitSebelumnya: hitungan[bulanHari] ?? 0, kuota: data.kuota_sakit, batasSesudah: data.batas_sesudah, batasMendadak: data.batas_mendadak });
        if (hasil.galat) { setGalat(hasil.galat); return; }
        hitungan[bulanHari] = (hitungan[bulanHari] ?? 0) + 1;
      }
    }
    if (izin && rincian === "masuk_sebagian" && !jamMasukSebagianSah(masuk,pulang)) {
      setGalat("Jam pulang harus setelah jam masuk."); return;
    }
    if (jenis === "kompensasi" && (!absen || tanggal > data.hari_ini)) {
      setGalat(!absen ? "Pilih karyawan yang tidak masuk." : "Tanggal kompensasi tidak boleh di masa depan."); return;
    }
    setSibuk(true);
    try {
      const bukti = [];
      for (const file of foto) bukti.push(await unggahBukti(file,"ajuan"));
      const hasil = await rpcPengajuan<{ nomor: string }[]>("hrd_m2_ajukan", {
        jenis, rincian, tanggal, alasan, bukti, ...(izin && { sampai: sampai || tanggal }),
        ...(tidakMasuk && { sebab }), ...(izin && rincian === "masuk_sebagian" && { masuk,pulang }),
        ...(banding && { absen_kosong: absenKosong }), ...(jenis === "kompensasi" && { absen }),
      });
      router.push(daftarSaya + "?terkirim=" + encodeURIComponent(hasil.map((a) => a.nomor).join(", ")));
    } catch (e) { setGalat(e instanceof Error ? e.message : "Pengajuan belum terkirim."); }
    finally { setSibuk(false); }
  }
  if (jenis === "kompensasi" && !bolehKompensasi(data.jabatan)) return <p role="alert">Kompensasi hanya untuk SPV atau Wakil SPV.</p>;
  return <form className={formHalaman} onSubmit={(e) => { e.preventDefault(); if (!sibuk) void simpan(); }}>
    <header className="space-y-1">
      <KembaliInduk judul="Pengajuan saya" href={daftarSaya} kembali={kembali} />
      <h1 className={judulHalaman}>{judul[jenis]}</h1>
    </header>
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_18.75rem]">
      <Card className={kartuIsian}>
        <fieldset disabled={sibuk} className="grid min-w-0 gap-4">
          {(izin || banding) && <fieldset>
            <legend className="mb-2 text-sm font-medium">Jenis</legend>
            <ToggleGroup type="single" role="radiogroup" aria-label="Jenis" value={rincian}
              onValueChange={(v) => { if (v) setRincian(v); }} className="grid w-full gap-2 sm:flex">
              {(izin ? jenisIzin : jenisBanding).map((item) => <ToggleGroupItem key={item.value} value={item.value}
                className="h-auto min-h-11 w-full flex-col items-start whitespace-normal rounded-lg! border bg-background py-2 text-left data-[state=on]:border-primary data-[state=on]:bg-primary/10 sm:flex-1">
                <strong>{item.label}</strong><span className="text-xs text-muted-foreground">{item.info}</span>
              </ToggleGroupItem>)}
            </ToggleGroup>
          </fieldset>}
          {tidakMasuk && <fieldset>
            <legend className="mb-2 text-sm font-medium">Alasan</legend>
            <ToggleGroup type="single" role="radiogroup" aria-label="Alasan" variant="outline" value={sebab}
              onValueChange={(v) => { if (v === "sakit" || v === "pribadi") setSebab(v); }}>
              <ToggleGroupItem value="sakit">Sakit</ToggleGroupItem><ToggleGroupItem value="pribadi">Izin pribadi</ToggleGroupItem>
            </ToggleGroup>
            {sebab === "pribadi" && <p className="mt-2 text-sm text-muted-foreground">Keadaan darurat masuk Izin pribadi. HRD memutuskan hasilnya.</p>}
          </fieldset>}
          <Isian label="Tanggal"><PilihTanggal nilai={tanggal} ubah={setTanggal} /></Isian>
          {izin && <Isian label="Sampai"><PilihTanggal nilai={sampai || tanggal} ubah={setSampai} /></Isian>}
          {izin && rincian === "masuk_sebagian" && <>
            <Isian label="Jam masuk"><Input type="time" value={masuk} onChange={(e) => setMasuk(e.target.value)} /></Isian>
            <Isian label="Jam pulang"><Input type="time" value={pulang} onChange={(e) => setPulang(e.target.value)} /></Isian>
          </>}
          {banding && rincian === "lupa_absen" && <Isian label="Yang kosong"><Pilihan label="Yang kosong" value={absenKosong} ubah={setAbsenKosong} opsi={pilihanJam} /></Isian>}
          {jenis === "kompensasi" && <>
            <Isian label="Yang tidak masuk"><Pilihan label="Yang tidak masuk" value={absen} ubah={setAbsen}
              opsi={data.rekan.map((r) => ({ value:r.id,label:r.nama }))} placeholder="Pilih karyawan" /></Isian>
            <p className="text-sm">Penerima · {data.nama}</p>
          </>}
          <Isian label={izin ? "Keterangan" : "Alasan"}><Textarea className="bg-background" value={alasan} maxLength={izin ? 480 : 500}
            onChange={(e) => setAlasan(e.target.value)} /></Isian>
          {jenis !== "kompensasi" && <Isian label="Bukti foto"><Input type="file" accept="image/jpeg,image/png,image/webp" multiple
            onChange={(e) => {
              const berkas = Array.from(e.target.files ?? []);
              if (berkas.length > 3) {
                e.target.value = ""; setFoto([]); setGalat("Unggah paling banyak 3 foto."); return;
              }
              setGalat(""); setFoto(berkas);
            }} /></Isian>}
          {galat && <PesanInduk gagal>{galat}</PesanInduk>}
        </fieldset>
      </Card>
      {izin && <Card className={kartuIsian}>
        {tidakMasuk && <><h2 className="font-semibold">{sebab === "sakit" ? "Aturan sakit" : "Aturan izin pribadi"}</h2>
          <p>Batas kirim H+{data.batas_sesudah}</p>
          {sebab === "sakit" ? <><p>Kuota tanpa bukti {data.kuota_sakit} hari/bulan · sisa {sisa}</p>
            <p>Setelah kuota habis, unggah nota obat atau surat dokter.</p></> :
            <p>Pengajuan kurang dari H-{data.batas_mendadak} ditandai Mendadak.</p>}</>}
        <h2 className="font-semibold">Alur</h2>
        <ol className="list-decimal space-y-2 pl-5"><li>Kamu kirim</li><li>HRD memeriksa</li><li>Hasilnya tampil di Pengajuan saya</li></ol>
      </Card>}
    </div>
    <BilahAksi ringkasan={jenis === "kompensasi" ? formatRupiah(data.nominal_kompensasi) + " per orang"
      : izin ? "Setelah dikirim · Menunggu HRD" : data.tenggat_banding ? "Batas · " +
      new Intl.DateTimeFormat("id-ID",{ dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta" }).format(new Date(data.tenggat_banding)) + " WIB" : undefined}
      sekunder={[{ aksi:"batal",label:"Batal",jalankan:kembali,disabled:sibuk }]}
      utama={<TombolAksi aksi="kirim" type="submit" utama disabled={sibuk}>{kirim[jenis]}</TombolAksi>} />
  </form>;
}

function MuatForm({ jenis }: { jenis: JenisPengajuan }) {
  const konteks = useMuatDaftar(konteksPengajuan);
  if (konteks.galat) return <GalatMuat galat={konteks.galat} coba={konteks.muat} />;
  if (!konteks.data) return <GarisMemuat />;
  return <Form jenis={jenis} data={konteks.data} />;
}
export function FormPengajuanM2({ jenis }: { jenis: JenisPengajuan }) {
  return <AksesKomunikasi peran={["crew"]}><MuatForm jenis={jenis} /></AksesKomunikasi>;
}
