"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import { undang, ubahUndangan, type Peran, type Undangan } from "@ssn/db";
import { labelPeran, normalisasiAlamat } from "@ssn/domain/peran";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "../../gaya/b/_ui/dialog";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { hrd, namaPeran, samarkanGmail, type PeranKaryawan } from "../data-karyawan/data";

export type AksiPengelola = { aksi: "Undang pengelola" }
  | { aksi: "Ganti peran" | "Cabut" | "Aktifkan"; row: Undangan }
  | { aksi: "Ganti peran"; id: string; peran: PeranKaryawan; alamat?: string | null };

export function KelolaAkun({ edit, tutup, selesai }: { edit: AksiPengelola; tutup: () => void; selesai: () => void }) {
  const [alamat, setAlamat] = useState("");
  const [peran, setPeran] = useState<PeranKaryawan>("row" in edit ? edit.row.peran : "id" in edit ? edit.peran : "hrd");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const pilihan: { value: string; label: string }[] = Object.entries(labelPeran).map(([value, label]) => ({ value, label }));
  if ("id" in edit) pilihan.unshift({ value: "crew", label: namaPeran("crew") });
  async function simpan(event: FormEvent) {
    event.preventDefault();
    if (sibuk) return;
    setSibuk(true);
    setGalat("");
    try {
      if ("id" in edit) await hrd("hrd_ganti_peran_karyawan", { id: edit.id, peran });
      else if ("row" in edit) await ubahUndangan(edit.row, edit.aksi === "Ganti peran" ? { peran: peran as Peran } : { aktif: edit.aksi === "Aktifkan" });
      else await undang(normalisasiAlamat(alamat), peran as Peran);
      selesai();
    } catch (e) {
      const sebab = e as { code?: string; message?: string } | null;
      setGalat(sebab?.code === "23505" ? "Alamat ini sudah ada di daftar undangan."
        : sebab?.message === "OWNER_TERAKHIR" ? "Satu Owner aktif harus tetap ada."
        : "id" in edit && e instanceof Error ? e.message : "Perubahan gagal. Muat ulang daftar dan coba lagi.");
    } finally { setSibuk(false); }
  }
  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent>
      <DialogTitle>{edit.aksi}</DialogTitle>
      <DialogDescription className="wrap-anywhere">{"id" in edit ? samarkanGmail(edit.alamat) : "row" in edit ? edit.row.alamat
        : "Gunakan alamat akun Google pribadi atau kantor."}</DialogDescription>
      <form onSubmit={simpan} className="grid gap-4">
        {edit.aksi === "Undang pengelola" && <label className="grid gap-2 text-sm">Alamat akun Google
          <Input type="email" autoComplete="off" required value={alamat} onChange={(e) => setAlamat(e.target.value)} />
        </label>}
        {(edit.aksi === "Undang pengelola" || edit.aksi === "Ganti peran") && <div className="grid gap-2 text-sm">
          <span>Peran</span>
          <Pilihan label="Peran" value={peran} ubah={(nilai) => setPeran(nilai as PeranKaryawan)} opsi={pilihan} />
        </div>}
        {edit.aksi === "Cabut" && <p>Akun akan langsung kehilangan akses.</p>}
        {edit.aksi === "Aktifkan" && <p>Akun dapat masuk kembali.</p>}
        {galat && <PesanInduk gagal>{galat}</PesanInduk>}
        <DialogFooter>
          <Button type="button" variant="outline" disabled={sibuk} onClick={tutup}>Batal</Button>
          <Button type="submit" disabled={sibuk}>{edit.aksi === "Ganti peran" ? "Simpan" : edit.aksi}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
