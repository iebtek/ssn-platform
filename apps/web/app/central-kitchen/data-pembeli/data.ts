import { db, pesanGalatCK } from "@ssn/db";
import { semua } from "../_bersama/master-ck";

type Pembeli = {
  id: string;
  nama: string;
  telepon: string;
  alamat: string | null;
  kota: string | null;
  keterangan: string | null;
  status: "aktif" | "nonaktif";
};
type InputPembeli = {
  ck_simpan_pembeli: Partial<Pembeli> & Pick<Pembeli, "nama" | "telepon">;
  ck_hapus_pembeli: Pick<Pembeli, "id">;
};

export function daftarPembeli() {
  return semua<Pembeli>((awal, akhir) => db().from("ck_pembeli" as never)
    .select("id,nama,telepon,alamat,kota,keterangan,status").order("nama").order("id").range(awal, akhir));
}

export async function mutasiPembeli<N extends keyof InputPembeli>(nama: N, data: InputPembeli[N]) {
  const hasil = await db().rpc(nama as never, { data } as never);
  if (hasil.error) {
    const pesan = hasil.error.message === "TELEPON_WAJIB" ? "Isi telepon pembeli."
      : hasil.error.message === "Nama pembeli sudah dipakai." ? hasil.error.message : pesanGalatCK(hasil.error);
    throw new Error(pesan, { cause: hasil.error });
  }
  window.dispatchEvent(new Event("ssn:mutasi-ck"));
}
