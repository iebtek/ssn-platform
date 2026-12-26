"use client";

import { BilahAksi } from "../_bersama/bilah-aksi";
import { AngkaBilah } from "../_bersama/angka-bilah";
import { useCallback, useState, type FormEvent } from "react";
import { useJejakDetail } from "../../_kerangka/workspace-shell";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { KartuCatatan, latarIsian } from "../_bersama/kartu-catatan";
import { Card } from "../../gaya/b/_ui/card";
import { GalatMuat, useMuatDaftar } from "../_bersama/muat";
import { Pilihan } from "../_bersama/pilihan";
import { KepalaDetail } from "../_bersama/kepala-detail";
import { formHalaman } from "../_bersama/kelas-tabel";
import { TombolAksi } from "../_bersama/tombol-aksi";
import { Input } from "../../gaya/b/_ui/input";
import { useAkses } from "../../masuk/sesi";
import {
  DaftarInduk,
  galat,
  KembaliInduk,
  PesanInduk,
  periksaForm,
  identitas,
  Isian,
  kartu,
  nilai,
  StatusInduk,
  useDaftar,
  type Status,
} from "../_bersama/induk";

import { daftarOutletPembeli, daftarPembeli, mutasiPembeli } from "./data";

const ambil = daftarPembeli;
const teleponWajib = "Isi telepon pembeli.";
type Pembeli = Awaited<ReturnType<typeof ambil>>[number];

function PilihOutlet({ id, awal }: { id?: string; awal: string }) {
  const outlet = useMuatDaftar(daftarOutletPembeli);
  const [nilai, ubah] = useState(awal);
  return <>
    <Pilihan id={id} name="outlet_id" value={nilai} ubah={ubah} opsi={[
      { value: "", label: "Tanpa outlet" },
      ...(outlet.data ?? []).filter((o) => o.aktif || o.id === awal).map((o) => ({ value: o.id, label: o.nama })),
    ]} />
    {outlet.galat && <GalatMuat galat={outlet.galat} coba={outlet.muat} />}
  </>;
}

export default function Page() {
  const akses = useAkses(),
    daftar = useDaftar(ambil, "pembeli");
  const [aktif, setAktif] = useState(true);
  const [edit, setEdit] = useState<Pembeli | null>(),
    [sibuk, setSibuk] = useState(false);
  const [error, setError] = useState(""),
    [tel, setTel] = useState(""),
    [pesan, setPesan] = useState("");
  const kembali = useCallback(() => setEdit(undefined), []);
  useJejakDetail(edit === undefined ? undefined : edit?.nama ?? "Data baru", kembali);
  async function simpan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sibuk) return;
    const f = new FormData(e.currentTarget),
      telepon = nilai(f, "telepon");
    const masalah = periksaForm(e.currentTarget);
    if (masalah) {
      setError(masalah);
      return;
    }
    if (!telepon) {
      setError("");
      setTel(teleponWajib);
      e.currentTarget.querySelector<HTMLInputElement>("[name=telepon]")?.focus();
      return;
    }
    setSibuk(true);
    setError("");
    try {
      await mutasiPembeli("ck_simpan_pembeli", {
        id: edit?.id,
        nama: nilai(f, "nama"),
        telepon,
        kota: nilai(f, "kota"),
        alamat: nilai(f, "alamat"),
        keterangan: nilai(f, "keterangan"),
        status: nilai(f, "status") as Status,
        outlet_id: nilai(f, "outlet_id"),
      });
      setEdit(undefined);
      setPesan("Pembeli tersimpan.");
      daftar.muat();
    } catch (e) {
      const pesanGalat = galat(e);
      if (pesanGalat === teleponWajib) setTel(pesanGalat);
      else setError(pesanGalat);
    } finally {
      setSibuk(false);
    }
  }
  if (edit === undefined)
    return (
      <DaftarInduk
        kosong={{ judul: "Belum ada pembeli", catatan: "Buat pembeli pertama untuk mencatat penjualan.", tombolBuat: true }}
        judul="Pembeli"
        {...daftar}
        rows={daftar.data}
        kolom={["Nama", "Telepon", "Kota", "Status"]}
        labelBuat="Tambah pembeli"
        deskripsi="Daftar pembeli Central Kitchen"
        placeholderCari="Cari nama atau telepon…"
        sel={(r) => [r.nama, r.telepon || "—", r.kota || "—", r.status === "aktif" ? "Aktif" : "Nonaktif"]}
        cari={(r) => r.nama + " " + r.telepon}
        edit={(r) => {
          daftar.segarkan();
          setEdit(r);
          setAktif(r?.status !== "nonaktif");
          setPesan("");
          setError("");
          setTel("");
        }}
        pesan={pesan}
        hapus={
          akses.status === "aktif" && ["manager", "owner"].includes(akses.peran)
            ? (id) => mutasiPembeli("ck_hapus_pembeli", { id })
            : undefined
        }
      />
    );
  return (
    <section className={formHalaman}>
      <KepalaDetail judul="Pembeli" status={aktif ? "Aktif" : "Nonaktif"}
        identitas={edit?.nama ?? "Data baru"}
        kembali={<KembaliInduk judul="Pembeli" kembali={kembali} />} />
      {daftar.error && <GalatMuat galat={daftar.error} coba={daftar.segarkan} />}
      {error && <PesanInduk gagal>{error}</PesanInduk>}
      <form noValidate className="flex flex-1 flex-col gap-4" onSubmit={simpan}>
        <Card className={kartu}>
          <h2 className="text-base font-semibold">{edit ? "Ubah" : "Buat"} pembeli</h2>
          <div className={identitas}>
            <Isian label="Nama pembeli">
              <Input name="nama" defaultValue={edit?.nama} required />
            </Isian>
            <div>
              <Isian label="Telepon">
                <Input
                  name="telepon"
                  type="tel"
                  aria-required="true"
                  defaultValue={edit?.telepon ?? ""}
                  aria-invalid={!!tel}
                  aria-describedby={tel ? "galat-telepon" : undefined}
                  onChange={() => setTel("")}
                />
              </Isian>
              {tel && <p id="galat-telepon" role="alert" className="mt-1.5 text-sm text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]">{tel}</p>}
            </div>
            <Isian label="Kota *">
              <Input name="kota" defaultValue={edit?.kota ?? ""} />
            </Isian>
            <Isian label="Outlet *">
              <PilihOutlet awal={edit?.outlet_id ?? ""} />
            </Isian>
            <StatusInduk nilai={edit?.status} onUbah={setAktif} />
          </div>
          <Isian label="Alamat *">
            <Textarea rows={2} className={latarIsian} name="alamat" placeholder="Contoh: Jalan utama nomor 10…" defaultValue={edit?.alamat ?? ""} />
          </Isian>
          <p className="text-sm text-muted-foreground">* opsional</p>
        </Card>
        <KartuCatatan judul="Keterangan *" name="keterangan" placeholder="Contoh: Tambahkan keterangan pembeli…" defaultValue={edit?.keterangan ?? ""} />
        <BilahAksi ringkasan={<AngkaBilah label="Data pembeli" />}
          sekunder={[{ aksi: "batal", label: "Batal", jalankan: () => setEdit(undefined), disabled: sibuk }]}
          utama={<TombolAksi aksi="simpan" utama disabled={sibuk}>Simpan</TombolAksi>} />
      </form>
    </section>
  );
}
