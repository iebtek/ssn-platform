"use client";

import { formatNamaOrang } from "@ssn/domain";
import { PilihJam } from "../../central-kitchen/_bersama/pilih-jam";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { Input } from "@ssn/ui/components/input";
import { Card } from "../../gaya/b/_ui/card";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import { Isian, KembaliInduk, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { formHalaman, judulHalaman } from "../../central-kitchen/_bersama/kelas-tabel";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { AksesKaryawanCrew } from "../akses-karyawan";
import { aturanIzin, jamMasukSebagianSah, opsiBandingHari, tanggalPengajuan, type RincianBanding } from "../../../../../packages/domain/src/hrd/pengajuan";
import { konteksKompensasi, konteksPengajuan, daftarSaya, opsiKaryawan, rpcPengajuan, unggahBukti, type JenisPengajuan, type Konteks, type KonteksKompensasi } from "./data";

const jenisIzin = [
  { value: "tidak_masuk", label: "Tidak masuk", info: "Sakit atau izin pribadi" },
  { value: "masuk_sebagian", label: "Masuk sebagian", info: "Datang telat atau pulang awal terencana" },
  { value: "lembur", label: "Lembur", info: "Di luar jam shift" },
];
const jenisBanding = [
  { value: "lupa_absen", label: "Tidak absen / lupa absen", info: "Jam masuk atau pulang kosong" },
  { value: "telat", label: "Telat", info: "Ada alasan sah" },
  { value: "penolakan_absen", label: "Penolakan absensi", info: "Foto atau absensi ditolak HRD" },
] as const;
const judul = { izin: "Perizinan baru", banding: "Banding absensi", kompensasi: "Kompensasi" };
const kirim = { izin: "Kirim pengajuan", banding: "Kirim banding", kompensasi: "Kirim kompensasi" };
const pilihanJam = [{ value: "masuk", label: "Jam masuk" },{ value: "pulang", label: "Jam pulang" },{ value: "keduanya", label: "Keduanya" }];

const hariBandingWIB = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Jakarta" });
type RujukanBanding = { tanggal: string; rincian?: RincianBanding };

function Form({ jenis, data, rujukan }: { jenis: JenisPengajuan; data: KonteksKompensasi & Partial<Konteks>; rujukan?: RujukanBanding }) {
  const router = useRouter();
  const [rincian, setRincian] = useState(jenis === "izin" ? "tidak_masuk" : "lupa_absen");
  const [sebab, setSebab] = useState<"sakit" | "pribadi">("sakit");
  const [tanggal, setTanggal] = useState(rujukan?.tanggal ?? data.hari_ini);
  const [sampai, setSampai] = useState("");
  const [masuk, setMasuk] = useState("");
  const [pulang, setPulang] = useState("");
  const [pilihanBanding, setPilihanBanding] = useState<RincianBanding>();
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
  const sisa = Math.max(0, (data.kuota_sakit ?? 0) - (data.sakit?.[bulan] ?? 0));
  const ambilBanding = useCallback(() => banding && /^\d{4}-\d{2}-\d{2}$/.test(tanggal)
    ? rpcPengajuan<Konteks>("hrd_m2_konteks", { tanggal_banding: tanggal })
    : Promise.resolve(undefined), [banding, tanggal]);
  const hasilBanding = useMuatDaftar(ambilBanding);
  const hariBanding = hasilBanding.data?.banding;
  const opsiBanding = hariBanding && hasilBanding.data ? opsiBandingHari(hariBanding, hasilBanding.data.hari_ini) : [];
  const pilihan = rujukan?.rincian ?? pilihanBanding;
  const rincianBanding = pilihan && opsiBanding.includes(pilihan) ? pilihan : opsiBanding[0];
  const batasBanding = hariBanding ? hariBandingWIB.format(new Date(hariBanding.batas_banding)) + " WIB" : "";
  const fase = hariBanding?.fase_banding;
  const galatBanding = hasilBanding.galat ?? (fase === "lewat" ? "Batas banding sudah lewat (" + batasBanding + ")."
    : fase === "periode_tutup" ? "Periode gaji sudah ditutup."
      : fase === "tidak_tersedia" ? "Tanggal Banding belum tersedia."
        : hariBanding && !rincianBanding ? "Tidak ada catatan yang bisa dibanding pada tanggal ini." : "");
  const bisaKirimBanding = !!rincianBanding && (fase === "normal" || fase === "tf2");
  const alamatKembali = rujukan ? "/outlet/riwayat-absen/?bulan=" + rujukan.tanggal.slice(0, 7) : daftarSaya;
  const kembali = () => router.push(alamatKembali);
  async function simpan() {
    setGalat("");
    if (banding && !bisaKirimBanding) return;
    if (!alasan.trim()) { setGalat("Isi alasan pengajuan."); return; }
    if (!tanggalTerpilih.length) { setGalat("Periksa rentang tanggal."); return; }
    if (tidakMasuk && data.kuota_sakit !== undefined && data.batas_sesudah !== undefined && data.batas_mendadak !== undefined) {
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
        jenis, rincian: banding ? rincianBanding : rincian, tanggal, alasan, bukti, ...(izin && { sampai: sampai || tanggal }),
        ...(tidakMasuk && { sebab }), ...(izin && rincian === "masuk_sebagian" && { masuk,pulang }),
        ...(banding && { subjek_id: data.id, absen_kosong: hariBanding?.bagian_kosong ?? null }), ...(jenis === "kompensasi" && { absen }),
      });
      router.push(alamatKembali + (rujukan ? "&" : "?") + "terkirim=" + encodeURIComponent(hasil.map((a) => a.nomor).join(", ")));
    } catch (e) { setGalat(e instanceof Error ? e.message : "Pengajuan belum terkirim."); }
    finally { setSibuk(false); }
  }
  return <form className={formHalaman} onSubmit={(e) => { e.preventDefault(); if (!sibuk) void simpan(); }}>
    <header className="space-y-1">
      <KembaliInduk judul={rujukan ? "Riwayat absen" : "Pengajuan saya"} href={alamatKembali} kembali={kembali} />
      <h1 className={judulHalaman}>{judul[jenis]}</h1>
    </header>
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_18.75rem]">
      <Card className={kartuIsian}>
        <fieldset disabled={sibuk} className="grid min-w-0 gap-4">
          {(izin || (banding && opsiBanding.length > 0)) && <fieldset>
            <legend className="mb-2 text-sm font-medium">Jenis</legend>
            <ToggleGroup type="single" role="radiogroup" aria-label="Jenis" value={banding ? rincianBanding : rincian} disabled={!!rujukan}
              onValueChange={(v) => {
                if (v && izin) setRincian(v);
                if (v && banding) setPilihanBanding(v as RincianBanding);
              }} className="grid w-full gap-2 sm:flex">
              {(izin ? jenisIzin : jenisBanding.filter((j) => opsiBanding.includes(j.value))).map((item) => <ToggleGroupItem key={item.value} value={item.value}
                className="h-auto min-h-11 w-full flex-col items-start group/jenis whitespace-normal rounded-lg! border bg-background py-2 text-left data-[state=on]:border-foreground sm:flex-1">
                <strong>{item.label}</strong><span className="text-xs text-muted-foreground group-data-[state=on]/jenis:text-background">{item.info}</span>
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
          {rujukan && <p className="text-sm">Pengaju · {formatNamaOrang(data.nama)}</p>}
          <Isian label="Tanggal"><PilihTanggal nilai={tanggal} maks={jenis === "kompensasi" ? data.hari_ini : undefined} disabled={!!rujukan} ubah={(nilai) => {
            setTanggal(nilai);
            if (banding) { setPilihanBanding(undefined); setGalat(""); }
          }} /></Isian>
          {izin && <Isian label="Sampai"><PilihTanggal nilai={sampai || tanggal} ubah={setSampai} /></Isian>}
          {izin && rincian === "masuk_sebagian" && <>
            <Isian label="Jam masuk"><PilihJam value={masuk} ubah={setMasuk} /></Isian>
            <Isian label="Jam pulang"><PilihJam value={pulang} ubah={setPulang} /></Isian>
          </>}
          {banding && rincianBanding === "lupa_absen" && <p className="text-sm">
            Yang kosong · {pilihanJam.find((j) => j.value === hariBanding?.bagian_kosong)?.label}
          </p>}
          {jenis === "kompensasi" && <>
            <Isian label="Yang tidak masuk"><Pilihan label="Yang tidak masuk" value={absen} ubah={setAbsen}
              opsi={opsiKaryawan(data.rekan)} placeholder="Pilih karyawan" /></Isian>
            <p className="text-sm">Penerima · {formatNamaOrang(data.nama)}</p>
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
          {(galat || (banding && galatBanding)) && <PesanInduk gagal>{galat || galatBanding}</PesanInduk>}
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
    <BilahAksi ringkasan={izin ? "Setelah dikirim · Menunggu HRD" : fase === "tf2" ? "Koreksi masuk TF 2 jika disetujui" : batasBanding ? "Batas · " + batasBanding : undefined}
      classNameAksi={jenis === "kompensasi" ? "md:col-span-full md:justify-between" : undefined}
      sekunder={[{ aksi:"batal",label:"Batal",jalankan:kembali,disabled:sibuk }]}
      utama={<TombolAksi aksi="kirim" type="submit" utama disabled={sibuk || (banding && !bisaKirimBanding)}>{kirim[jenis]}</TombolAksi>} />
  </form>;
}

function MuatForm({ jenis, rujukan }: { jenis: JenisPengajuan; rujukan?: RujukanBanding }) {
  const konteks = useMuatDaftar<KonteksKompensasi & Partial<Konteks>>(jenis === "kompensasi" ? konteksKompensasi : konteksPengajuan);
  if (konteks.galat) return <GalatMuat galat={konteks.galat} coba={konteks.muat} />;
  if (!konteks.data) return <GarisMemuat />;
  return <Form key={rujukan?.tanggal} jenis={jenis} data={konteks.data} rujukan={rujukan} />;
}
export function FormPengajuanM2({ jenis, rujukan }: { jenis: JenisPengajuan; rujukan?: RujukanBanding }) {
  return <AksesKaryawanCrew judul={judul[jenis]} kompensasi={jenis === "kompensasi"}><MuatForm jenis={jenis} rujukan={rujukan} /></AksesKaryawanCrew>;
}
