"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "../../gaya/b/_ui/dialog";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { DialogHapus, useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { Status } from "../../central-kitchen/_bersama/status";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { useJejakDetail } from "../../_kerangka/workspace-shell";
import { hrd, namaOutlet, unduhFotoKaryawan, type Isi, type Karyawan, type Outlet } from "./data";
import { Bagian, bidang, GridIsian, IsianBidang, IsianHrd, Nilai, rekening, type Kunci, tampilkan } from "./isian";

const kerja = ["outlet_id","jabatan","wajib_absen","tampil_di_web","tarif_jam_khusus","setor_tunai_tetap","skema_manual","menggantikan_id","catatan"] as const;
const jenisResign = [
  { value: "baik-baik", label: "Resign baik-baik" },
  { value: "mendadak", label: "Resign mendadak" },
  { value: "dikeluarkan", label: "Dikeluarkan" },
];
function tanggalBerikutnya(tanggal: string) {
  const hari = new Date(tanggal + "T00:00:00Z");
  hari.setUTCDate(hari.getUTCDate() + 1);
  return formatTanggal(hari.toISOString().slice(0,10));
}
function Riwayat({ riwayat }: { riwayat: NonNullable<Karyawan["riwayat"]> }) {
  return riwayat.length ? <ul className="divide-y">
    {riwayat.map((baris) => <li key={baris.id} className="space-y-1 py-2 text-sm">
      <p className="font-medium">{baris.aksi} · {new Date(baris.waktu).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}</p>
      {Object.keys(baris.sesudah ?? {}).filter((k) => k in bidang && baris.sebelum && baris.sebelum[k] !== baris.sesudah?.[k]).map((k) =>
        <p key={k} className="wrap-break-word text-muted-foreground">{bidang[k as Kunci]} · {tampilkan(baris.sebelum?.[k])} → {tampilkan(baris.sesudah?.[k])}</p>)}
    </li>)}
  </ul> : <p className="text-sm text-muted-foreground">Belum ada perubahan.</p>;
}

function FotoPribadi({ jalur }: { jalur: string }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    let hidup = true;
    let objek = "";
    void unduhFotoKaryawan(jalur).then((foto) => {
      if (hidup) { objek = URL.createObjectURL(foto); setUrl(objek); }
    }).catch(() => { if (hidup) setUrl(""); });
    return () => { hidup = false; if (objek) URL.revokeObjectURL(objek); };
  }, [jalur]);
  return url ? <a href={url} target="_blank" rel="noreferrer" className="text-sm text-primary underline">Lihat foto</a> : null;
}

export function DetailKaryawan({ id, lokasi, ubahAkses, kembali }: {
  id: string; lokasi: Outlet[]; ubahAkses: boolean; kembali: () => void;
}) {
  const ambil = useCallback(() => hrd("hrd_detail_karyawan", { id }), [id]);
  const hasil = useMuatDaftar(ambil);
  const data = hasil.data;
  useJejakDetail(data?.nama_lengkap, kembali);
  const [edit, setEdit] = useState<Isi>({});
  const batalUbah = useBatalUbah();
  const [dialog, setDialog] = useState<"cabut" | "resign">();
  const [resign, setResign] = useState("baik-baik");
  const [tanggal, setTanggal] = useState("");
  const [rahasia, setRahasia] = useState<Isi>();
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState("");
  const [galat, setGalat] = useState("");
  if (!data) return hasil.galat ? <GalatMuat galat="Detail karyawan belum bisa dimuat." coba={hasil.segarkan} /> :
    hasil.menyegarkan ? <GarisMemuat /> : <p>Karyawan tidak ditemukan.</p>;
  const k = data;
  const ubah = (kode: string, nilai: Isi[string]) => setEdit((v) => ({ ...v, [kode]: nilai }));
  const isian = { ...k, ...edit } as Isi;
  async function jalankan(aksi: "simpan" | "cabut" | "resign" | "kirim_ulang" | "rahasia") {
    if (aksi === "resign" && !tanggal) { setGalat("Isi tanggal keluar."); return; }
    setGalat("");
    setPesan("");
    setSibuk(true);
    try {
      if (aksi === "simpan") {
        const payload = { ...edit };
        for (const kolom of ["tarif_jam_khusus","setor_tunai_tetap"] as const) {
          const angka = payload[kolom];
          if (typeof angka === "string") payload[kolom] = angka ? Number(angka.replaceAll(".","").replace(",",".")) : null;
        }
        await hrd("hrd_ubah_karyawan", { id, ...payload });
        setEdit({});
      } else if (aksi === "rahasia") setRahasia(await hrd("hrd_buka_rahasia", { id }) ?? undefined);
      else await hrd("hrd_akses_karyawan", { id, aksi, ...(aksi === "resign" ? { tanggal_keluar: tanggal, jenis_resign: resign } : {}) });
      setDialog(undefined);
      if (aksi !== "rahasia") setPesan(aksi === "kirim_ulang" ? "Undangan siap. Bagikan tautan Masuk kepada karyawan." :
        aksi === "cabut" ? "Akses sudah dicabut." : aksi === "resign" ? "Resign tersimpan." : "Data karyawan tersimpan.");
      hasil.segarkan();
    } catch (e) { setGalat(e instanceof Error ? e.message : "Perubahan belum berhasil disimpan."); }
    finally { setSibuk(false); }
  }
  return <section className="flex flex-1 flex-col gap-4">
    <header className="space-y-1">
      <Link href="/head-office/data-karyawan/" onClick={(e) => { e.preventDefault(); kembali(); }}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground"><ArrowLeft className="size-4" aria-hidden />Kembali ke Data Karyawan</Link>
      <h1 className="text-2xl font-semibold tracking-tight">{k.nama_lengkap}</h1>
      <p className="text-base">{k.id} · {k.jabatan} · {namaOutlet({ id: k.outlet_id, nama: k.outlet })}</p>
    </header>
    {pesan && <PesanInduk>{pesan}</PesanInduk>}
    {galat && !dialog && <PesanInduk gagal>{galat}</PesanInduk>}
    <div className="grid gap-4 lg:grid-cols-2">
      <Bagian judul="Data kerja">
        {ubahAkses ? <>
          <IsianBidang daftar={["outlet_id","jabatan","skema_manual","menggantikan_id","catatan"]} nilai={isian}
            ubah={ubah} outlet={lokasi} />
          <GridIsian>
            {(["tarif_jam_khusus","setor_tunai_tetap"] as const).map((kolom) => <IsianHrd key={kolom} nama={bidang[kolom]}
              anak={(id) => <InputAngka id={id} value={tampilkan(isian[kolom] ?? "") === "—" ? "" : tampilkan(isian[kolom])}
                uang ubah={(v) => ubah(kolom,v)} />} />)}
            {(["tampil_di_web","wajib_absen"] as const).map((kolom) => <label key={kolom} className="flex w-fit items-center gap-2 text-sm">
              <input type="checkbox" className="accent-primary" checked={!!isian[kolom]} onChange={(e) => ubah(kolom,e.target.checked)} />{bidang[kolom]}
            </label>)}
          </GridIsian>
        </> : <Nilai daftar={kerja} data={{ ...k, outlet_id: namaOutlet({ id: k.outlet_id,nama:k.outlet }) }} />}
        {k.tanggal_keluar && <Nilai daftar={["tanggal_keluar","jenis_resign"]} data={{ ...k, tanggal_keluar: formatTanggal(k.tanggal_keluar) }} />}
      </Bagian>
      <Bagian judul="Akun & akses">
        <Status nilai={k.akun} />
        {ubahAkses && <><Nilai daftar={["email"]} data={k} />
          <BilahAksi jenis="acuan" sekunder={[
            { aksi: "kirim", label: "Kirim ulang", disabled: sibuk || !k.email || k.akun === "Aktif" || k.akun === "Nonaktif", jalankan: () => void jalankan("kirim_ulang") },
            { aksi: "void", label: "Cabut akses", disabled: sibuk || k.akun === "Nonaktif", merusak: true, jalankan: () => { setGalat(""); setDialog("cabut"); } },
          ]} />
        </>}
      </Bagian>
      {ubahAkses && <Bagian judul="Rekening">
        <Nilai daftar={rekening} data={{ ...k,...k.rahasia,...rahasia }} />
        {rahasia?.foto_ktp && <FotoPribadi jalur={String(rahasia.foto_ktp)} />}
        {k.rahasia && <TombolAksi aksi="lihat" disabled={sibuk} onClick={() => rahasia ? setRahasia(undefined) : void jalankan("rahasia")}>
          {rahasia ? "Samarkan data rahasia" : "Buka data rahasia"}
        </TombolAksi>}
        {rahasia && <Nilai daftar={["nik"]} data={rahasia} />}
      </Bagian>}
      <Bagian judul="Onboarding"><p>{k.status_onboarding || "—"}</p>
        {k.batas_onboarding && <p className="text-sm text-muted-foreground">Batas {formatTanggal(k.batas_onboarding)}</p>}
      </Bagian>
    </div>
    <Bagian judul="Riwayat"><Riwayat riwayat={k.riwayat ?? []} /></Bagian>
    {ubahAkses && <>
      <BilahAksi ringkasan={<p className="text-sm text-muted-foreground">Perubahan tercatat di Riwayat</p>}
        sekunder={[
          { aksi: "void", label: "Resign / dikeluarkan", merusak: true, disabled: sibuk,
            jalankan: () => { setGalat(""); setDialog("resign"); } },
          Object.keys(edit).length > 0 && { aksi: "batal", label: "Batal", disabled: sibuk,
            jalankan: () => batalUbah.batal(true, () => { setEdit({}); setGalat(""); }) },
        ]}
        utama={<TombolAksi aksi="simpan" utama disabled={sibuk || !Object.keys(edit).length} onClick={() => void jalankan("simpan")}>Simpan</TombolAksi>} />
    </>}
    {batalUbah.dialog}
    <DialogHapus open={dialog === "cabut"} nama="akses akun"
      deskripsi="Karyawan akan keluar dari SN System dan tidak dapat masuk lagi."
      sibuk={sibuk} tutup={() => { setDialog(undefined); setGalat(""); }}
      konfirmasi={() => jalankan("cabut")} labelAksi="Cabut akses">
      {galat && dialog === "cabut" && <PesanInduk gagal>{galat}</PesanInduk>}
    </DialogHapus>
    <Dialog open={dialog === "resign"} onOpenChange={(buka) => { if (!buka && !sibuk) { setDialog(undefined); setGalat(""); } }}>
      <DialogContent showCloseButton={false} className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
        <DialogTitle className="text-lg font-semibold">Resign · {k.nama_lengkap}</DialogTitle>
        <DialogDescription className="sr-only">Pilih jenis resign dan tanggal keluar.</DialogDescription>
        <GridIsian>
          <IsianHrd nama="Jenis" nilai={resign} ubah={setResign} pilihan={jenisResign} />
          <IsianHrd nama="Tanggal keluar" tipe="tanggal" nilai={tanggal} ubah={setTanggal} />
        </GridIsian>
        <Bagian judul="Pratinjau pembayaran">
          <dl className="grid grid-cols-[auto_1fr] gap-2 text-sm">
            <dt>Skema</dt><dd>{resign === "baik-baik" ? "Dibayar penuh sampai " + (tanggal ? formatTanggal(tanggal) : "tanggal keluar") :
              "Mengikuti ketentuan " + jenisResign.find((j) => j.value === resign)?.label.toLowerCase()}</dd>
            <dt>Seblak Berkah</dt><dd>Hangus</dd>
            <dt>Akun</dt><dd>{tanggal ? "Dicabut " + tanggalBerikutnya(tanggal) + " 00.00 WIB" : "Dicabut setelah tanggal keluar"}</dd>
          </dl>
        </Bagian>
        {galat && dialog === "resign" && <PesanInduk gagal>{galat}</PesanInduk>}
        <DialogFooter className="max-sm:grid max-sm:grid-cols-2">
          <Button type="button" variant="outline" disabled={sibuk} onClick={() => { setDialog(undefined); setGalat(""); }}>Batal</Button>
          <Button type="button" variant="destructive" disabled={sibuk || !tanggal} onClick={() => void jalankan("resign")}>Simpan resign</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </section>;
}
