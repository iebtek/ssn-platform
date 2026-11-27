"use client";
import { useState, type FormEvent } from "react";
import { bacaCK, jalankanCK, pesanGalatCK } from "@ssn/db";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import { useAkses } from "../../masuk/sesi";
import {
  ambilSemua,
  DaftarInduk,
  galat,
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
    if (!telepon) {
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
      else setError(galat(e));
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
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Supplier</h1>
      <form className={kartu} onSubmit={simpan}>
        <h2 className="text-lg font-semibold">{edit ? "Ubah" : "Buat"} supplier</h2>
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
            {tel && (
              <p id="galat-telepon" role="alert">
                {tel}
              </p>
            )}
          </div>
          <Isian label="Kota *">
            <Input name="kota" defaultValue={edit?.kota ?? ""} />
          </Isian>
          <StatusInduk nilai={edit?.status} />
        </div>
        {(["alamat", "keterangan"] as const).map((k) => (
          <Isian key={k} label={k === "alamat" ? "Alamat *" : "Keterangan *"}>
            <textarea className={pilihan + " h-auto py-2"} name={k} defaultValue={edit?.[k] ?? ""} />
          </Isian>
        ))}
        <p className="text-sm text-muted-foreground">* opsional</p>
        {error && <p role="alert">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={sibuk} onClick={() => setEdit(undefined)}>
            Batal
          </Button>
          <Button disabled={sibuk}>Simpan</Button>
        </div>
      </form>
    </section>
  );
}
