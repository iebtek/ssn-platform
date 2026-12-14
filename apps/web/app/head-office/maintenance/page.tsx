"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { formatNumber, formatRupiah, lewatSlaMaintenance } from "@ssn/domain";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { AksiBaris, type TindakanBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { KartuRingkasBertab, AksiKartuRingkas, TabelKartuRingkas } from "../../central-kitchen/_bersama/kartu-ringkas-bertab";
import { KartuRingkasHariIni } from "../../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { latarIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { DaftarLaporan } from "./daftar";
import { DetailMaintenance } from "./detail";
import { daftarMaintenance, jamMaintenance, ubahMaintenance, verifikasiMaintenance, type Laporan } from "./data";
import { StatusLaporan } from "./tampilan";

type Keputusan = { jenis: "Sesuai" | "Belum sesuai" | "Koreksi"; ids: readonly string[]; revisi?: number };
const tab = ["Perlu verifikasi", "Perlu validasi"] as const;

export default function Maintenance() {
  return <Suspense fallback={<p role="status">Memuat Maintenance…</p>}><LayarMaintenance /></Suspense>;
}

function LayarMaintenance() {
  const dariLonceng = useSearchParams().get("laporan") ?? "";
  const [tautanTerakhir, setTautanTerakhir] = useState(dariLonceng);
  const daftar = useMuatDaftar(daftarMaintenance);
  const laporan = daftar.data?.laporan ?? [];
  const [detail, setDetail] = useState(dariLonceng);
  if (tautanTerakhir !== dariLonceng) {
    setTautanTerakhir(dariLonceng);
    if (dariLonceng) setDetail(dariLonceng);
  }
  function tutupDetail() {
    setDetail("");
    if (dariLonceng) window.history.replaceState(null, "", location.pathname);
  }
  const [ids, setIds] = useState<string[]>([]);
  const [dialog, setDialog] = useState<Keputusan>();
  const [pesan, setPesan] = useState("");
  const memuat = !daftar.data && daftar.menyegarkan;
  function berhasil(teks: string) {
    setDialog(undefined); tutupDetail(); setIds([]); setPesan(teks); daftar.segarkan();
  }
  function buka(id: string) { setPesan(""); setDetail(id); }
  function verifikasi(jenis: Keputusan["jenis"], ids: readonly string[], revisi?: number) {
    setPesan(""); setDialog({ jenis, ids, revisi });
  }
  function tindakan(r: Laporan): TindakanBaris[] {
    if (r.status === "Perlu verifikasi") return [
      { nama: "Belum sesuai", ikon: ikonAksi.batal, jalankan: () => verifikasi("Belum sesuai", [r.id]) },
      { nama: "Sesuai", ikon: ikonAksi.setujui, jalankan: () => verifikasi("Sesuai", [r.id]) },
    ];
    if (r.status === "Perlu validasi") return [{ nama: "Validasi", ikon: ikonAksi.ubah, jalankan: () => buka(r.id) }];
    return [{ nama: "Lihat", ikon: ikonAksi.lihat, jalankan: () => buka(r.id) }];
  }
  const jumlahMaks = laporan.some((r) => r.status === "Perlu verifikasi") ? 3 : 2;
  function kartu(judul: typeof tab[number]) {
    const baris = laporan.filter((r) => r.status === judul);
    const perluVerif = judul === "Perlu verifikasi";
    const keterangan = perluVerif ? "hasil kerja menunggu dicek" : "belum bisa dikerjakan";
    const sekarang = Date.parse(daftar.data?.sekarang ?? "");
    const hari = (waktu: string) => new Date(Date.parse(waktu) + 7 * 3_600_000).toISOString().slice(0, 10);
    const jumlah = baris.filter((r) => perluVerif ? lewatSlaMaintenance(r, sekarang) : hari(r.dibuat) !== hari(daftar.data!.sekarang)).length;
    return <KartuRingkasHariIni kunci={"maintenance-" + judul} judul={judul} ikon={<ikonAksi.lihat />}
      nilai={baris.length} satuan="laporan" keterangan={keterangan}
      memuat={memuat} diam={!memuat && !baris.length} kepalaSeragamHP
      segmen={[
        { label: perluVerif ? "tepat waktu" : "hari ini", jumlah: baris.length - jumlah, warna: "blue" },
        { label: perluVerif ? "lewat SLA" : "sejak kemarin atau lebih", jumlah, warna: perluVerif ? "destructive" : "warning" },
      ]}>
      <TabelKartuRingkas judul={judul + " Maintenance"} kolomStatusHP="Status" kolomAngka={["Tunjangan"]}
        kolom={perluVerif ? ["Nomor", "Aset", "Tingkat", "Selesai", "Tunjangan", "Status"]
          : ["Nomor", "Outlet", "Aset", "Dibuat", "Status"]} rows={baris.map((r) => ({
          id: r.id, nama: r.nomor, sel: [
            ...(perluVerif ? [r.aset, r.tingkat ?? "—", jamMaintenance(r.selesai), formatRupiah(r.nominal ?? 0)]
              : [r.outlet ?? r.outlet_id, r.aset, jamMaintenance(r.dibuat)]),
            <StatusLaporan key="status" status={r.status} />,
          ],
          aksi: <div className="flex justify-end gap-2">
            {tindakan(r).map((a) => <AksiKartuRingkas key={a.nama}
              ikon={a.nama === "Sesuai" ? "setujui" : a.nama === "Belum sesuai" ? "batal" : "ubah"}
              label={a.nama + " " + r.nomor} jalankan={a.jalankan}>{a.nama}</AksiKartuRingkas>)}
          </div>,
        }))} />
    </KartuRingkasHariIni>;
  }
  return <>
    {detail ? <DetailMaintenance key={detail} id={detail} aturan={daftar.data?.aturan ?? null}
      kembali={tutupDetail} selesai={() => berhasil("Validasi laporan tersimpan.")}
      pilih={(jenis, r) => verifikasi(jenis, [r.id], r.revisi)} />
      : <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 [&>section]:shrink-0 has-[>section_[aria-expanded=true]]:min-h-max">
        <h1 className="text-2xl font-bold tracking-tight">Maintenance</h1>
        {pesan && <PesanInduk>{pesan}</PesanInduk>}
        {daftar.galat && <GalatMuat galat={daftar.galat} coba={daftar.muat} />}
        <KartuRingkasBertab judul="Ringkasan Maintenance" kunci="ssn:maintenance:tab"
          acuan={{ judul: "Perlu verifikasi", keterangan: "hasil kerja menunggu dicek" }}
          tabs={[
            { id: "verifikasi", label: tab[0], singkat: tab[0], isi: kartu(tab[0]),
              jumlah: memuat ? undefined : laporan.filter((r) => r.status === tab[0]).length },
            { id: "validasi", label: tab[1], singkat: tab[1], isi: kartu(tab[1]),
              jumlah: memuat ? undefined : laporan.filter((r) => r.status === tab[1]).length },
          ]} />
        <DaftarLaporan judul="Maintenance" laporan={laporan} memuat={memuat} sekarang={daftar.data?.sekarang}
          aksi={(r) => <AksiBaris nama={r.nomor} jumlahMaks={jumlahMaks} tindakan={[
            ...tindakan(r), ...(["Perlu verifikasi", "Perlu validasi"].includes(r.status)
              ? [{ nama: "Lihat", ikon: ikonAksi.lihat, jalankan: () => buka(r.id) }] : []),
          ]} />}
          pilihan={{ ids, onChange: setIds, syarat: "perlu verifikasi", aksi: (dipilih) => <>
            <TombolAksi aksi="batal" onClick={() => verifikasi("Belum sesuai", dipilih)}>Belum sesuai</TombolAksi>
            <TombolAksi aksi="setujui" utama onClick={() => verifikasi("Sesuai", dipilih)}>Sesuai</TombolAksi>
          </> }} />
      </div>}
    {dialog && <Putuskan pilihan={dialog} tutup={() => setDialog(undefined)} selesai={berhasil} />}
  </>;
}

function Putuskan({ pilihan, tutup, selesai }: { pilihan: Keputusan; tutup: () => void; selesai: (teks: string) => void }) {
  const [alasan, setAlasan] = useState("");
  const [koreksi, setKoreksi] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const perluAlasan = pilihan.jenis !== "Sesuai";
  const tindakan = pilihan.jenis === "Koreksi" ? "Simpan" : pilihan.jenis;
  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent>
      <DialogHeader><DialogTitle>{pilihan.jenis} · {formatNumber(pilihan.ids.length)} laporan</DialogTitle>
        <DialogDescription>{pilihan.jenis === "Koreksi" ? "Pilih status akhir dan isi alasan."
          : pilihan.jenis === "Belum sesuai" ? "Alasan berlaku untuk semua laporan yang dipilih."
            : "Tandai hasil kerja pada laporan terpilih sebagai terverifikasi."}</DialogDescription>
      </DialogHeader>
      {pilihan.jenis === "Koreksi" && <Pilihan label="Status akhir" value={koreksi} ubah={setKoreksi}
        placeholder="Pilih status akhir" disabled={sibuk}
        opsi={["Selesai", "Belum selesai", "Dikecualikan"].map((value) => ({ value, label: value }))} />}
      {perluAlasan && <label className="grid gap-2">Alasan
        <Textarea className={latarIsian} value={alasan} onChange={(e) => setAlasan(e.target.value)}
          maxLength={1000} required disabled={sibuk} />
      </label>}
      {galat && <PesanInduk gagal>{galat}</PesanInduk>}
      <DialogFooter>
        <TombolAksi aksi="batal" onClick={tutup} disabled={sibuk}>Batal</TombolAksi>
        <TombolAksi aksi={pilihan.jenis === "Sesuai" ? "setujui" : "simpan"} utama
          disabled={sibuk || (perluAlasan && !alasan.trim()) || (pilihan.jenis === "Koreksi" && !koreksi)}
          onClick={async () => {
            setSibuk(true); setGalat("");
            try {
              if (pilihan.jenis === "Koreksi") await ubahMaintenance({ aksi: "koreksi", id: pilihan.ids[0],
                revisi: pilihan.revisi, koreksi, catatan: alasan });
              else await verifikasiMaintenance(pilihan.ids, pilihan.jenis, alasan);
              selesai(pilihan.jenis === "Koreksi" ? "Koreksi tersimpan."
                : pilihan.jenis === "Sesuai" ? "Verifikasi tersimpan." : "Laporan dikembalikan ke pelaksana.");
            } catch (error) { setGalat(error instanceof Error ? error.message : "Aksi belum berhasil."); }
            finally { setSibuk(false); }
          }}>{tindakan}</TombolAksi>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
