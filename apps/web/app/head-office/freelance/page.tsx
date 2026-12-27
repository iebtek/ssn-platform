"use client";

import { PilihJam } from "../../central-kitchen/_bersama/pilih-jam";
import { Suspense, useId, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@ssn/ui/components/button";
import { formatNamaOrang, formatRupiah } from "@ssn/domain";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { Isian, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { judulHalaman, TabelCK } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { Input } from "../../gaya/b/_ui/input";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { isiKeputusan, kakiKeputusan, kepalaKeputusan, wadahKeputusan } from "../../central-kitchen/_bersama/dialog-keputusan";
import { useAkses } from "../../masuk/sesi";
import { jamTampil, tanggalWibAbsen } from "../../_hrd/absensi/data";
import { LabelShiftFreelance, statusFreelance } from "../../outlet/freelance/status";
import { bacaShiftHrd, isiPulangHrd, putusShiftHrd, type ShiftHrd } from "./data";

const statusDaftar = Object.values(statusFreelance).map(([label]) => label);
const varianDaftar = Object.fromEntries(Object.values(statusFreelance));
const peringatan = {
  jam_pulang_kosong: "Jam pulang belum tercatat",
  kurang_dari_1_jam: "Kurang dari 1 jam",
  lebih_dari_12_jam: "Lebih dari 12 jam · dibayar 12 jam",
};
type Tindakan = "setuju" | "tolak" | "manual";
type Putusan = { shift: ShiftHrd; tindakan: Tindakan };

function jamDibayar(detik: number | null) {
  if (detik === null) return "—";
  const jam = Math.floor(detik / 3600);
  const menit = Math.floor(detik % 3600 / 60);
  return jam ? jam + " j" + (menit ? " " + menit + " m" : "") : menit ? menit + " m" : detik + " dtk";
}

function temuanShift(shift: ShiftHrd) {
  const temuan = shift.peringatan ? [peringatan[shift.peringatan]] : [];
  if (shift.foto_masuk === "ditolak" || shift.foto_pulang === "ditolak") temuan.push("Foto ditolak");
  else if (shift.foto_masuk !== "ok" || (shift.pulang && shift.foto_pulang !== "ok")) temuan.push("Foto belum diperiksa");
  if (!shift.rekening_lengkap) temuan.push("Rekening belum lengkap");
  if (shift.alasan_pulang_manual) temuan.unshift("Pulang manual · " + shift.alasan_pulang_manual);
  if (shift.catatan_hrd) temuan.push(shift.catatan_hrd);
  return temuan.join(" · ") || "—";
}

function DialogPutusan({ putusan, tutup, selesai }: { putusan: Putusan; tutup: () => void; selesai: () => void }) {
  const [catatan, setCatatan] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const proses = useRef(false);
  const idForm = useId();
  const [tanggal, setTanggal] = useState(tanggalWibAbsen.format(new Date(putusan.shift.masuk)));
  const [jam, setJam] = useState("");
  const { tindakan } = putusan;
  const manual = tindakan === "manual";
  const alasanWajib = tindakan !== "setuju";
  const label = tindakan === "setuju" ? "Setujui" : tindakan === "tolak" ? "Tolak" : "Simpan";
  async function simpan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (proses.current || (alasanWajib && !catatan.trim()) || (manual && (!tanggal || !jam))) return;
    proses.current = true;
    setSibuk(true);
    setGalat("");
    try {
      if (manual) await isiPulangHrd(putusan.shift.id, tanggal + "T" + jam + ":00+07:00", catatan);
      else await putusShiftHrd(putusan.shift.id, tindakan === "setuju", catatan);
      selesai();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Keputusan belum tersimpan.");
    } finally {
      proses.current = false;
      setSibuk(false);
    }
  }
  if (!manual) return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={!sibuk} className={wadahKeputusan}>
      <DialogHeader className={kepalaKeputusan}>
        <DialogTitle>{label} shift freelance</DialogTitle>
        <LabelShiftFreelance status={putusan.shift.status} />
        <DialogDescription className="sr-only">Keputusan atas shift freelance.</DialogDescription>
      </DialogHeader>
      <form id={idForm} className={isiKeputusan} onSubmit={simpan}>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2">
          <dt className="text-muted-foreground">Freelance</dt><dd className="wrap-anywhere font-semibold">{formatNamaOrang(putusan.shift.nama)}</dd>
          <dt className="text-muted-foreground">Outlet</dt><dd className="wrap-anywhere">{putusan.shift.outlet}</dd>
          <dt className="text-muted-foreground">Tanggal</dt><dd>{formatTanggal(tanggal)}</dd>
          <dt className="text-muted-foreground">Jam masuk</dt><dd>{jamTampil(putusan.shift.masuk)} WIB</dd>
          <dt className="text-muted-foreground">Jam pulang</dt><dd>{putusan.shift.pulang ? jamTampil(putusan.shift.pulang) + " WIB" : "—"}</dd>
        </dl>
        <p className="rounded-lg bg-muted p-3 wrap-anywhere">{temuanShift(putusan.shift)}</p>
        <label className="grid gap-1 text-sm">{alasanWajib ? "Alasan penolakan" : "Catatan (opsional)"}
          <Textarea rows={3} maxLength={500} placeholder="Contoh: Jelaskan alasan…" required={alasanWajib} value={catatan}
            disabled={sibuk} onChange={(e) => setCatatan(e.target.value)} />
        </label>
        {galat && <PesanInduk gagal>{galat}</PesanInduk>}
      </form>
      <DialogFooter className={kakiKeputusan}>
        <Button type="button" variant="outline" disabled={sibuk} onClick={tutup}>Batal</Button>
        <TombolAksi aksi={alasanWajib ? "batal" : "setujui"} utama type="submit" form={idForm}
          disabled={sibuk || (alasanWajib && !catatan.trim())}>{label}</TombolAksi>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={!sibuk}>
      <DialogTitle>Isi jam pulang manual</DialogTitle>
      <DialogDescription>{formatNamaOrang(putusan.shift.nama)} · {putusan.shift.outlet}
        {" · Masuk " + formatTanggal(tanggalWibAbsen.format(new Date(putusan.shift.masuk))) + " " + jamTampil(putusan.shift.masuk) + " WIB"}
      </DialogDescription>
      <form className="grid gap-4" onSubmit={simpan}>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          <Isian label="Tanggal pulang"><PilihTanggal nilai={tanggal} ubah={setTanggal} disabled={sibuk} /></Isian>
          <Isian label="Jam pulang (WIB)"><PilihJam label="Jam pulang (WIB)" value={jam} required ubah={setJam} disabled={sibuk} /></Isian>
        </div>
        <Isian label="Alasan pulang manual">
          <Textarea maxLength={500} required placeholder="Contoh: Jelaskan alasan pulang manual…" value={catatan}
            disabled={sibuk} onChange={(e) => setCatatan(e.target.value)} />
        </Isian>
        {galat && <PesanInduk gagal>{galat}</PesanInduk>}
        <DialogFooter>
          <Button type="button" variant="outline" disabled={sibuk} onClick={tutup}>Batal</Button>
          <TombolAksi aksi="simpan" utama type="submit"
            disabled={sibuk || !catatan.trim() || !tanggal || !jam}>Simpan</TombolAksi>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}

function DaftarShiftHrd({ bolehPutus }: { bolehPutus: boolean }) {
  const muat = useMuatDaftar(bacaShiftHrd);
  const [cari, setCari] = useState("");
  const [outlet, setOutlet] = useState<string[]>([]);
  const query = useSearchParams();
  const [status, setStatus] = useState<string[]>(query.get("status") === "menunggu" ? [statusFreelance.menunggu_hrd[0]] : []);
  const [page, setPage] = useState(1);
  const [putusan, setPutusan] = useState<Putusan>();
  const semua = muat.data ?? [];
  const namaOutlet = (shift: ShiftHrd) => shift.outlet_id + "-" + shift.outlet;
  const outletDaftar = [...new Set(semua.map(namaOutlet))].sort();
  const kata = cari.trim().toLowerCase();
  const rows = semua.filter((shift) => shift.nama.toLowerCase().includes(kata) &&
    (!outlet.length || outlet.includes(namaOutlet(shift))) &&
    (!status.length || status.includes(statusFreelance[shift.status][0]))).map((shift) => ({
    id: shift.id,
    sel: [
      <div key="nama">
        <TeksSel bukaSaatDiketuk className="font-medium max-sm:max-w-24">{formatNamaOrang(shift.nama)}</TeksSel>
        {shift.pulang_manual_pada && <p className="text-xs text-muted-foreground sm:hidden">Pulang manual</p>}
      </div>,
      namaOutlet(shift), formatTanggal(tanggalWibAbsen.format(new Date(shift.masuk))),
      jamTampil(shift.masuk), shift.pulang
        ? jamTampil(shift.pulang) + (shift.pulang_manual_pada ? " · Manual" : "") : "—",
      jamDibayar(shift.detik_dibayar), shift.nominal === null ? "—" : formatRupiah(shift.nominal),
      <TeksSel key="peringatan" bukaSaatDiketuk>{temuanShift(shift)}</TeksSel>,
      <LabelShiftFreelance key="status" status={shift.status} />,
    ],
    aksi: bolehPutus && (shift.status === "menunggu_hrd" || shift.status === "berjalan")
      ? <AksiBaris nama={shift.nama} jumlahMaks={2} tindakan={[
        shift.status === "berjalan"
          ? { nama: "Isi jam pulang", ikon: ikonAksi.ubah, jalankan: () => setPutusan({ shift, tindakan: "manual" }) }
          : { nama: "Setujui", ikon: ikonAksi.setujui, jalankan: () => setPutusan({ shift, tindakan: "setuju" }) },
        { nama: "Tolak", ikon: ikonAksi.batal, jalankan: () => setPutusan({ shift, tindakan: "tolak" }) },
      ]} /> : undefined,
  }));
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <h1 className={judulHalaman}>Freelance</h1>
    <TabelCK judul="Freelance" kolom={["Nama", "Outlet", "Tanggal", "Masuk", "Pulang", "Jam dibayar", "Nominal", "Peringatan", "Status"]}
      kosong={{ judul: "Belum ada shift freelance", catatan: "Shift akan muncul setelah freelance absen di Outlet.",
        reset: !!(cari.trim() || outlet.length || status.length) && (() => {
          setCari(""); setOutlet([]); setStatus([]); setPage(1);
        }) }}
      kolomAngka={["Jam dibayar", "Nominal"]} rows={rows} aksi={bolehPutus}
      page={page} setPage={setPage} memuat={!muat.data && !muat.galat} menyegarkan={!!muat.data && muat.menyegarkan}
      pesan={muat.galat ? <GalatMuat galat={muat.galat} coba={muat.muat} ulangGalatBiasa /> : undefined}
      cari={<Input type="search" aria-label="Cari nama freelance" placeholder="Cari nama freelance" value={cari}
        onChange={(e) => { setCari(e.target.value); setPage(1); }} />}
      toolbar={<>
        <ProductFilter label="Outlet" values={outletDaftar} selected={outlet} onChange={(v) => { setOutlet(v); setPage(1); }} />
        <ProductFilter label="Status" varianStatus={varianDaftar} values={statusDaftar} selected={status} onChange={(v) => { setStatus(v); setPage(1); }} />
      </>} />
    {putusan && <DialogPutusan putusan={putusan} tutup={() => setPutusan(undefined)} selesai={() => {
      setPutusan(undefined);
      muat.segarkan();
    }} />}
  </section>;
}

export default function FreelanceHrd() {
  const akses = useAkses();
  if (akses.status !== "aktif" || !["owner","manager","hrd"].includes(akses.peran)) return null;
  return <Suspense><DaftarShiftHrd bolehPutus={akses.peran === "hrd" || akses.peran === "owner"} /></Suspense>;
}
