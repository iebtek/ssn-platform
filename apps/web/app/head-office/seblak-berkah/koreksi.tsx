"use client";

import { formatNamaOrang } from "@ssn/domain";
import { useRef, useState, type FormEvent } from "react";
import { Button } from "@ssn/ui/components/button";
import { Isian, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "../../gaya/b/_ui/dialog";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { catatReview, putusAlpa, type Audit, type DataBerkah, type Hasil } from "./data";

export function alpaVoucher(hasil: Hasil) {
  const aktif = hasil.kejadian.filter((a) => a.status !== "dibatalkan");
  const berlanjut = aktif.filter((a) => a.jendela === "awal").length >= 2;
  return aktif.filter((a) => a.jendela === "ini" || berlanjut);
}

type Properti = { hasil: Hasil; tutup: () => void; selesai: (pesan: string) => void };

export function DialogAlpa({ bulan, hasil, data, tutup, selesai }: Properti & { bulan: string; data: DataBerkah }) {
  const daftar = alpaVoucher(hasil);
  const [tanggal, pilihTanggal] = useState(daftar.at(-1)?.tanggal ?? "");
  const [tindakan, pilihTindakan] = useState<Audit["tindakan"]>("batalkan");
  const [alasan, setAlasan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const proses = useRef(false);
  const [galat, setGalat] = useState("");
  const kejadian = daftar.find((a) => a.tanggal === tanggal);
  const cek = kejadian?.status === "perlu_dicek";
  const aksi = cek ? tindakan : "batalkan";
  const voucher = data.hasil.filter((h) => h.karyawan_id === hasil.karyawan_id && !h.dibayar_pada
    && alpaVoucher(h).some((a) => a.tanggal === tanggal));
  const label = aksi === "konfirmasi" ? "Konfirmasi alpa" : "Batalkan alpa";

  async function simpan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (proses.current || !kejadian || !alasan.trim()) return;
    proses.current = true;
    setSibuk(true);
    setGalat("");
    try {
      await putusAlpa(bulan, hasil.karyawan_id, tanggal, aksi, alasan);
      selesai(aksi === "batalkan" ? "Alpa dibatalkan." : "Alpa dikonfirmasi.");
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Keputusan belum tersimpan.");
    } finally {
      proses.current = false;
      setSibuk(false);
    }
  }

  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={!sibuk}>
      <DialogTitle>{cek ? "Periksa alpa" : "Batalkan alpa"} {formatNamaOrang(hasil.nama)}?</DialogTitle>
      <DialogDescription>Voucher terdampak {voucher.map((h) => String(h.voucher)).join(" dan ")}.</DialogDescription>
      <form className="grid min-w-0 gap-4" onSubmit={simpan}>
        {daftar.length > 1 ? <Isian label="Kejadian alpa">
          <Pilihan label="Kejadian alpa" value={tanggal} disabled={sibuk} ubah={pilihTanggal}
            opsi={daftar.map((a) => ({ value: a.tanggal, label: formatTanggal(a.tanggal) }))} />
        </Isian> : kejadian && <p className="text-sm">Alpa {formatTanggal(kejadian.tanggal)}</p>}
        {daftar.length > 1 && <p className="text-sm text-muted-foreground">Sisa tanggal alpa: {daftar.filter((a) => a.tanggal !== tanggal).map((a) => formatTanggal(a.tanggal)).join(", ")}</p>}
        {cek && <Isian label="Keputusan">
          <Pilihan label="Keputusan alpa" value={aksi} disabled={sibuk} ubah={(nilai) => pilihTindakan(nilai as Audit["tindakan"])}
            opsi={[{ value: "batalkan", label: "Batalkan alpa" }, { value: "konfirmasi", label: "Konfirmasi alpa" }]} />
        </Isian>}
        <Isian label="Alasan (wajib)">
          <Textarea aria-label="Alasan (wajib)" placeholder="Contoh: Jelaskan alasan koreksi…" required maxLength={500} value={alasan} disabled={sibuk}
            onChange={(e) => setAlasan(e.target.value)} />
        </Isian>
        {galat && <PesanInduk gagal>{galat}</PesanInduk>}
        <DialogFooter>
          <Button variant="outline" type="button" disabled={sibuk} onClick={tutup}>Batal</Button>
          <TombolAksi aksi={aksi === "batalkan" ? "batal" : "setujui"} utama type="submit"
            disabled={sibuk || !kejadian || !alasan.trim()}>{label}</TombolAksi>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}

export function DialogReview({ hasil, tutup, selesai }: Properti) {
  const [status, pilihStatus] = useState(hasil.review ?? "");
  const [sibuk, setSibuk] = useState(false);
  const proses = useRef(false);
  const [galat, setGalat] = useState("");

  async function simpan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (proses.current || hasil.id === null || (status !== "Sudah" && status !== "Belum")) return;
    proses.current = true;
    setSibuk(true);
    setGalat("");
    try {
      await catatReview(hasil.id, status);
      selesai("Review voucher tersimpan.");
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Review belum tersimpan.");
    } finally {
      proses.current = false;
      setSibuk(false);
    }
  }

  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={!sibuk}>
      <DialogTitle>Catat review {formatNamaOrang(hasil.nama)}</DialogTitle>
      <DialogDescription>Voucher {hasil.voucher} · Sudah dibayar</DialogDescription>
      <form className="grid gap-4" onSubmit={simpan}>
        <Isian label="Review voucher">
          <Pilihan label="Review voucher" value={status} ubah={pilihStatus} placeholder="Pilih status"
            opsi={["Sudah", "Belum"].map((nilai) => ({ label: nilai, value: nilai }))} disabled={sibuk} />
        </Isian>
        {galat && <PesanInduk gagal>{galat}</PesanInduk>}
        <DialogFooter>
          <Button variant="outline" type="button" disabled={sibuk} onClick={tutup}>Batal</Button>
          <TombolAksi aksi="simpan" utama type="submit" disabled={sibuk || !status || status === hasil.review}>Simpan</TombolAksi>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
