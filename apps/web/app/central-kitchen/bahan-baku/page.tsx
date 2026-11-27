"use client";
import { useState } from "react";
import { useAkses } from "../../masuk/sesi";
import { GalatMuat } from "../_bersama/muat";
import { DaftarInduk, useDaftar } from "../_bersama/induk";
import { daftarBahan, type Bahan } from "./data";
import { FormBahan } from "./form";
import { DialogImpor } from "./impor";

export default function Page() {
  const akses = useAkses(),
    daftar = useDaftar(daftarBahan);
  const [edit, setEdit] = useState<Bahan | null>(),
    [pesan, setPesan] = useState("");
  const [imporTerbuka, setImporTerbuka] = useState(false);
  const owner = akses.status === "aktif" && akses.peran === "owner";
  const kategori = daftar.data?.kategori ?? [];
  if (edit !== undefined && daftar.data)
    return (
      <FormBahan
        bahan={edit}
        kategori={kategori}
        harga={daftar.data.harga}
        galatDaftar={daftar.error && <GalatMuat galat={daftar.error} coba={daftar.segarkan} />}
        kembali={(ok) => {
          setEdit(undefined);
          if (ok) {
            setPesan("Bahan baku tersimpan.");
            daftar.muat();
          }
        }}
      />
    );
  return (
    <DaftarInduk
      inert={imporTerbuka}
      judul="Bahan Baku"
      rows={daftar.data?.rows}
      error={daftar.error}
      muat={daftar.muat}
      pesan={pesan}
      kategori={kategori}
      cocokKategori={(r, id) => r.kategori_id === id}
      kolom={["SKU", "Nama", "Satuan dasar", "Kategori", "Status"]}
      sel={(r) => [
        r.sku,
        r.nama,
        r.satuan[0]?.nama,
        kategori.find((k) => k.id === r.kategori_id)?.nama ?? "—",
        r.status === "aktif" ? "Aktif" : "Nonaktif",
      ]}
      cari={(r) => r.nama + " " + r.sku}
      edit={(r) => {
        setPesan("");
        setEdit(r);
      }}
      hapus={owner || (akses.status === "aktif" && akses.peran === "manager") ? "ck_hapus_bahan" : undefined}
      aksi={
        owner && <DialogImpor selesai={daftar.muat} terbuka={imporTerbuka} aturTerbuka={setImporTerbuka} />
      }
    />
  );
}
