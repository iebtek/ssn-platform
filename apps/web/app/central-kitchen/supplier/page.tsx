"use client";
import { AngkaBilah } from "../_bersama/angka-bilah";
import { useState, type FormEvent } from "react";
import { jalankanCK, pesanGalatCK } from "@ssn/db";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { KartuCatatan, latarIsian } from "../_bersama/kartu-catatan";
import { Card } from "../../gaya/b/_ui/card";
import { GalatMuat } from "../_bersama/muat";
import { KepalaDetail } from "../_bersama/kepala-detail";
import { formHalaman, ringkasanKelas } from "../_bersama/kelas-tabel";
import { TombolAksi, TombolBilah } from "../_bersama/tombol-aksi";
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

import { supplierCK } from "../_bersama/master-ck";

const ambil = supplierCK;
type Supplier = Awaited<ReturnType<typeof ambil>>[number];
export default function Page() {
  const akses = useAkses(),
    daftar = useDaftar(ambil, "supplier");
  const [aktif, setAktif] = useState(true);
  const [edit, setEdit] = useState<Supplier | null>(),
    [sibuk, setSibuk] = useState(false);
  const [error, setError] = useState(""),
    [tel, setTel] = useState(""),
    [pesan, setPesan] = useState("");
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
      setError(pesanGalatCK({ message: "TELEPON_WAJIB" }));
      setTel(pesanGalatCK({ message: "TELEPON_WAJIB" }));
      e.currentTarget.querySelector<HTMLInputElement>("[name=telepon]")?.focus();
      return;
    }
    setSibuk(true);
    setError("");
    try {
      await jalankanCK("ck_simpan_supplier", {
        id: edit?.id,
        nama: nilai(f, "nama"),
        telepon,
        kota: nilai(f, "kota"),
        alamat: nilai(f, "alamat"),
        keterangan: nilai(f, "keterangan"),
        status: nilai(f, "status") as Status,
      });
      setEdit(undefined);
      setPesan("Supplier tersimpan.");
      daftar.muat();
    } catch (e) {
      if (galat(e) === pesanGalatCK({ message: "TELEPON_WAJIB" })) setTel(galat(e));
      setError(galat(e));
    } finally {
      setSibuk(false);
    }
  }
  if (edit === undefined)
    return (
      <DaftarInduk
        judul="Supplier"
        {...daftar}
        rows={daftar.data}
        kolom={["Nama", "Telepon", "Status"]}
        sel={(r) => [r.nama, r.telepon || "—", r.status === "aktif" ? "Aktif" : "Nonaktif"]}
        cari={(r) => r.nama}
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
            ? "ck_hapus_supplier"
            : undefined
        }
      />
    );
  return (
    <section className={formHalaman}>
      <KepalaDetail judul="Supplier" status={aktif ? "Aktif" : "Nonaktif"}
        identitas={edit?.nama ?? "Data baru"}
        kembali={<KembaliInduk judul="Supplier" kembali={() => setEdit(undefined)} />} />
      {daftar.error && <GalatMuat galat={daftar.error} coba={daftar.segarkan} />}
      {error && <PesanInduk gagal>{error}</PesanInduk>}
      <form noValidate className="flex flex-1 flex-col gap-4" onSubmit={simpan}>
        <Card className={kartu}>
          <h2 className="text-base font-semibold">{edit ? "Ubah" : "Buat"} supplier</h2>
          <div className={identitas}>
            <Isian label="Nama supplier">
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
              {tel && <p id="galat-telepon">{tel}</p>}
            </div>
            <Isian label="Kota *">
              <Input name="kota" defaultValue={edit?.kota ?? ""} />
            </Isian>
            <StatusInduk nilai={edit?.status} onUbah={setAktif} />
          </div>
          <Isian label="Alamat *">
            <Textarea rows={2} className={latarIsian} name="alamat" defaultValue={edit?.alamat ?? ""} />
          </Isian>
          <p className="text-sm text-muted-foreground">* opsional</p>
        </Card>
        <KartuCatatan judul="Keterangan *" name="keterangan" defaultValue={edit?.keterangan ?? ""} />
        <section aria-label="Ringkasan" className={ringkasanKelas}>
          <AngkaBilah label="Data supplier" />
          <TombolBilah>
            <TombolAksi aksi="batal" type="button" disabled={sibuk} onClick={() => setEdit(undefined)}>
              Batal
            </TombolAksi>
            <TombolAksi aksi="simpan" utama disabled={sibuk}>Simpan</TombolAksi>
          </TombolBilah>
        </section>
      </form>
    </section>
  );
}
