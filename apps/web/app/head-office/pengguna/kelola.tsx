"use client";

import { useCallback, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import { db, undang, ubahUndangan, type Peran, type Undangan } from "@ssn/db";
import { labelPeran, normalisasiAlamat } from "@ssn/domain/peran";
import { areaPeran } from "../../gaya/workspaces";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "../../gaya/b/_ui/dialog";
import { DialogHapus, useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { TabelCK } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { hrd, namaPeran, samarkanGmail, waktuAkun, type PeranKaryawan, type WaktuAkun } from "../data-karyawan/data";

type AksesKaryawan = { id: string; peran: PeranKaryawan; alamat?: string | null; bisaUbah: boolean };
export type AksiPengelola = { aksi: "Undang pengelola" }
  | ({ aksi: "Akses akun"; akun?: WaktuAkun; nama?: string } & ({ row: Undangan } | AksesKaryawan));

const opsiPengelola = Object.entries(labelPeran).map(([value, label]) => ({ value, label }));
const opsiKaryawan = [{ value: "crew", label: namaPeran("crew") }, ...opsiPengelola];

function RiwayatAkses({ id, masuk }: { id?: string; masuk?: string | null }) {
  const [page, setPage] = useState(1);
  const muat = useCallback(async () => {
    if (!id) return [];
    const { data, error } = await db().from("hrd_riwayat_akses")
      .select("id,waktu,aksi,peran_pelaku,peran_lama,peran_baru")
      .eq("undangan_id", id).order("waktu", { ascending: false }).order("id", { ascending: false });
    if (error) throw error;
    return data;
  }, [id]);
  const hasil = useMuatDaftar(muat);
  const labelAksi = (r: NonNullable<typeof hasil.data>[number]) => {
    switch (r.aksi) {
      case "diundang": return "Diundang sebagai " + namaPeran(r.peran_baru);
      case "ganti_peran": return namaPeran(r.peran_lama) + " → " + namaPeran(r.peran_baru);
      case "dicabut": return "Akses dicabut";
      case "diaktifkan": return "Akses diaktifkan";
      case "resign": return "Resign";
      case "aktif_kembali": return "Aktif kembali";
      default: return r.aksi;
    }
  };
  const rows: { id: string; waktu: string; sel: ReactNode[] }[] = (hasil.data ?? []).map((r) => ({ id: String(r.id), waktu: r.waktu,
    sel: [<TeksSel key="aksi" bukaSaatDiketuk>{labelAksi(r)}</TeksSel>, r.peran_pelaku ? namaPeran(r.peran_pelaku) : "Sistem", waktuAkun(r.waktu)] }));
  if (masuk) rows.push({ id: "masuk", waktu: masuk, sel: ["Masuk terakhir", "—", waktuAkun(masuk)] });
  rows.sort((a, b) => Date.parse(b.waktu) - Date.parse(a.waktu));

  return <section className="flex min-w-0 flex-col gap-2">
    <h3 className="font-semibold">Riwayat</h3>
    {hasil.galat && <GalatMuat galat="Riwayat akses belum bisa dimuat." coba={hasil.segarkan} />}
    <TabelCK judul="Riwayat akses" kolom={["Perubahan", "Oleh", "Waktu"]} rows={rows}
      kosong={{ judul: "Belum ada riwayat akses", catatan: "Perubahan akses pengguna akan tercatat di sini." }}
      toolbar={null} memuat={hasil.menyegarkan} page={page} setPage={setPage} />
  </section>;
}

export function KelolaAkun({ edit, tutup, selesai }: { edit: AksiPengelola; tutup: () => void; selesai: () => void }) {
  const akses = edit.aksi === "Akses akun" ? edit : undefined;
  const pengelola = akses && "row" in akses ? akses.row : undefined;
  const karyawan = akses && "id" in akses ? akses : undefined;
  const awal = pengelola?.peran ?? karyawan?.peran ?? "hrd";
  const [alamat, setAlamat] = useState("");
  const [peran, setPeran] = useState<PeranKaryawan>(awal);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const [cabut, setCabut] = useState(false);
  const batalUbah = useBatalUbah();
  const bisaUbah = !akses || !!pengelola || !!karyawan?.bisaUbah;
  const alamatTampil = pengelola?.alamat ?? akses?.akun?.alamat_samar ?? samarkanGmail(karyawan?.alamat);
  const tutupForm = () => batalUbah.batal(peran !== awal || !!alamat, tutup);

  async function simpan(aksi: "simpan" | "cabut" | "aktifkan") {
    if (sibuk) return;
    setSibuk(true);
    setGalat("");
    try {
      if (pengelola) await ubahUndangan(pengelola, aksi === "simpan" ? { peran: peran as Peran } : { aktif: aksi === "aktifkan" });
      else if (karyawan) await hrd("hrd_ganti_peran_karyawan", { id: karyawan.id, peran });
      else await undang(normalisasiAlamat(alamat), peran as Peran);
      selesai();
    } catch (e) {
      const sebab = e as { code?: string; message?: string } | null;
      setGalat(sebab?.code === "23505" ? "Alamat ini sudah ada di daftar undangan."
        : ["OWNER_TERAKHIR", "Satu Owner aktif harus tetap ada."].includes(sebab?.message ?? "") ? "Satu Owner aktif harus tetap ada."
        : karyawan && e instanceof Error ? e.message
        : "Perubahan gagal. Muat ulang daftar dan coba lagi.");
    } finally { setSibuk(false); }
  }

  function kirim(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (bisaUbah && (!akses || peran !== awal)) void simpan("simpan");
  }

  return <>
    <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk && !cabut) tutupForm(); }}>
      <DialogContent showCloseButton={!sibuk && !cabut} className="max-h-[85dvh] grid-cols-1 overflow-y-auto sm:max-w-lg">
        <DialogTitle>{akses ? "Akses akun" : edit.aksi}</DialogTitle>
        <DialogDescription className="wrap-anywhere">{akses ? alamatTampil : "Gunakan alamat akun Google pribadi atau kantor."}</DialogDescription>
        <form onSubmit={kirim} className="flex min-w-0 flex-col gap-4">
          {!akses && <label className="grid gap-2 text-sm">Alamat akun Google
            <Input type="email" autoComplete="off" required value={alamat} onChange={(e) => setAlamat(e.target.value)} />
          </label>}
          <div className="grid gap-2 text-sm">
            <span>Peran</span>
            {bisaUbah ? <Pilihan label="Peran" value={peran} ubah={(nilai) => setPeran(nilai as PeranKaryawan)}
              opsi={karyawan ? opsiKaryawan : opsiPengelola} /> : <span>{namaPeran(peran)}</span>}
          </div>
          {akses && <>
            <div className="grid gap-2 text-sm">
              <span>Workspace</span>
              <p>{areaPeran(peran).map((ruang) => ruang.name).join(", ")}</p>
              <span>Terakhir masuk</span>
              <p>{waktuAkun(akses.akun?.terakhir_masuk)}</p>
            </div>
            <RiwayatAkses id={akses.akun?.undangan_id ?? pengelola?.id} masuk={akses.akun?.terakhir_masuk} />
          </>}
          {galat && !cabut && <PesanInduk gagal>{galat}</PesanInduk>}
          <DialogFooter className="max-sm:grid max-sm:grid-cols-2">
            {pengelola?.aktif && <TombolAksi type="button" aksi="void" className="sm:mr-auto max-sm:col-span-2" disabled={sibuk}
              onClick={() => { setGalat(""); setCabut(true); }}>Cabut akses</TombolAksi>}
            {pengelola && !pengelola.aktif && <TombolAksi type="button" aksi="setujui" className="sm:mr-auto max-sm:col-span-2" disabled={sibuk}
              onClick={() => void simpan("aktifkan")}>Aktifkan</TombolAksi>}
            <TombolAksi type="button" aksi="batal" className={!bisaUbah ? "max-sm:col-span-2" : undefined}
              disabled={sibuk} onClick={tutupForm}>{bisaUbah ? "Batal" : "Kembali"}</TombolAksi>
            {bisaUbah && <Button type="submit" disabled={sibuk || (!!akses && peran === awal)}>{akses ? "Simpan" : edit.aksi}</Button>}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
    {cabut && <DialogHapus open nama="akses akun" identitas={[{ label: "Nama", value: akses?.nama }, { label: "Akun", value: akses?.akun?.alamat_samar ?? (pengelola?.alamat ? samarkanGmail(pengelola.alamat) : undefined) }]} labelAksi="Cabut akses" deskripsi="Akun akan langsung kehilangan akses."
      sibuk={sibuk} tutup={() => { setCabut(false); setGalat(""); }} konfirmasi={() => simpan("cabut")}>
      {galat && <PesanInduk gagal>{galat}</PesanInduk>}
    </DialogHapus>}
    {batalUbah.dialog}
  </>;
}
