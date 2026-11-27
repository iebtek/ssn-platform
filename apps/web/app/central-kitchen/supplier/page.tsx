"use client";
import { useState, type FormEvent } from "react";
import { bacaCK, jalankanCK, pesanGalatCK } from "@ssn/db";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Card } from "../../gaya/b/_ui/card";
import { formHalaman, judulHalaman, ringkasanKelas } from "../_bersama/tabel";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import { useAkses } from "../../masuk/sesi";
import {
  ambilSemua,
  DaftarInduk,
  galat,
  KembaliInduk,
  PesanInduk,
  periksaForm,
  identitas,
  Isian,
  kartu,
  nilai,
  pilihan,
  StatusInduk,
  useDaftar,
  type Status,
} from "../_bersama/induk";

const ambil = () => ambilSemua((a, b) => bacaCK("ck_supplier").order("nama").order("id").range(a, b));
type Supplier = Awaited<ReturnType<typeof ambil>>[number];
export default function Page() {
  const akses = useAkses(),
    daftar = useDaftar(ambil);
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
          setEdit(r);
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
      <KembaliInduk judul="Supplier" kembali={() => setEdit(undefined)} />
      <h1 className={judulHalaman}>Supplier</h1>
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
            <StatusInduk nilai={edit?.status} />
          </div>
          {(["alamat", "keterangan"] as const).map((k) => (
            <Isian key={k} label={k === "alamat" ? "Alamat *" : "Keterangan *"}>
              <Textarea
                rows={k === "keterangan" ? 4 : 2}
                className={pilihan + " h-auto py-2"}
                name={k}
                defaultValue={edit?.[k] ?? ""}
              />
            </Isian>
          ))}
          <p className="text-sm text-muted-foreground">* opsional</p>
        </Card>
        <section aria-label="Ringkasan" className={ringkasanKelas}>
          <p className="text-sm md:text-base">Data supplier</p>
          <div className="grid grid-cols-2 gap-2 md:flex md:justify-end">
            <Button type="button" variant="outline" disabled={sibuk} onClick={() => setEdit(undefined)}>
              Batal
            </Button>
            <Button disabled={sibuk}>Simpan</Button>
          </div>
        </section>
      </form>
    </section>
  );
}
