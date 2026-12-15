"use client";

import { useState } from "react";
import { useAkses } from "../../masuk/sesi";
import { Input } from "@ssn/ui/components/input";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Card } from "../../gaya/b/_ui/card";
import { TabelCK } from "../../central-kitchen/_bersama/tabel";
import { useMuatDaftar, GalatMuat } from "../../central-kitchen/_bersama/muat";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { PesanInduk, KembaliInduk } from "../../central-kitchen/_bersama/induk";
import { latarIsian, kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { formHalaman } from "../../central-kitchen/_bersama/kelas-tabel";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { FotoLaporan, PilihFotoMaintenance, StatusLaporan } from "../../head-office/maintenance/tampilan";
import { daftarMaintenance, detailMaintenance, jamMaintenance, laporKerusakan, unggahFotoMaintenance } from "../../head-office/maintenance/data";

export default function LaporKerusakan() {
  const daftar = useMuatDaftar(daftarMaintenance);
  const akses = useAkses();
  const owner = akses.status === "aktif" && akses.peran === "owner";
  const [outlet, setOutlet] = useState("");
  const [detailId, pilihDetail] = useState("");
  const [lokasi, setLokasi] = useState("Outlet");
  const [aset, setAset] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [foto, setFoto] = useState<File[]>([]);
  const [page, setPage] = useState(1);
  const [cari, setCari] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState<{ teks: string; gagal?: boolean }>();
  async function simpan() {
    if (sibuk) return;
    setSibuk(true);
    setPesan(undefined);
    try {
      await laporKerusakan({
        lokasi, aset, deskripsi, outlet_id: owner ? outlet : undefined, foto: await unggahFotoMaintenance(foto),
      });
      setAset(""); setDeskripsi(""); setFoto([]); setLokasi("Outlet"); setPage(1);
      setPesan({ teks: "Laporan kerusakan tersimpan." });
      daftar.segarkan();
    } catch (error) {
      setPesan({ teks: error instanceof Error ? error.message : "Laporan belum berhasil disimpan.", gagal: true });
    } finally { setSibuk(false); }
  }
  if (detailId) return <Rincian id={detailId} kembali={() => pilihDetail("")} />;
  return <div className={formHalaman + " min-w-0 [--alas-pagination:calc(--spacing(17)+1px+env(safe-area-inset-bottom))] md:[--alas-pagination:calc(--spacing(15)+1px+env(safe-area-inset-bottom))]"}>
    <h1 className="text-2xl font-bold tracking-tight">Lapor kerusakan</h1>
    {daftar.galat && <GalatMuat galat={daftar.galat} coba={daftar.muat} />}
    <Card className={kartuIsian}>
      <form id="lapor-kerusakan" className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void simpan(); }}>
        {owner && <div className="grid gap-2">
          <label htmlFor="outlet-pelapor">Outlet</label>
          <Pilihan id="outlet-pelapor" label="Outlet" placeholder="Pilih outlet" value={outlet} disabled={sibuk}
            ubah={(nilai) => { setOutlet(nilai); setPage(1); }}
            opsi={(daftar.data?.outlet_pelapor ?? []).map((o) => ({ value: o.id, label: o.nama }))} />
        </div>}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-2"><label htmlFor="lokasi-rusak">Lokasi kerusakan</label>
            <Pilihan id="lokasi-rusak" label="Lokasi kerusakan" value={lokasi} ubah={setLokasi} disabled={sibuk}
              opsi={[{ value: "Outlet", label: daftar.data?.outlet ? "Outlet " + daftar.data.outlet : "Outlet" },
                { value: "Kendaraan", label: "Kendaraan" }, { value: "Lainnya", label: "Lainnya" }]} />
          </div>
          <label className="grid gap-2">Nama aset
            <Input className={latarIsian} value={aset} onChange={(e) => setAset(e.target.value)} maxLength={120} required disabled={sibuk} />
          </label>
        </div>
        <label className="grid gap-2">Deskripsi
          <Textarea className={latarIsian} value={deskripsi} onChange={(e) => setDeskripsi(e.target.value)} maxLength={1000} required disabled={sibuk} />
        </label>
        <section aria-label="Foto kerusakan" className="space-y-2">
          <h2 className="font-semibold">Foto kerusakan · 1–3 foto</h2>
          <PilihFotoMaintenance files={foto} ubah={setFoto} maks={3} disabled={sibuk} />
        </section>
      </form>
    </Card>
    {pesan && <PesanInduk gagal={pesan.gagal}>{pesan.teks}</PesanInduk>}
    <Card data-pagination-dalam-viewport className="flex min-w-0 flex-1 flex-col overflow-clip p-4 md:px-6">
      <h2 className="font-semibold">Laporan outlet ini</h2>
      <TabelCK judul="Laporan outlet ini" kolom={["Nomor", "Status", "Nama aset", "Lokasi", "Dilaporkan"]} toolbar={null}
        kosong={{ judul: "Belum ada laporan", catatan: "Laporan kerusakan Outlet ini akan muncul di sini.",
          reset: !!cari.trim() && (() => { setCari(""); setPage(1); }) }}
        cari={<Input type="search" aria-label="Cari laporan kerusakan" placeholder="Cari nomor atau aset"
          value={cari} onChange={(e) => { setCari(e.target.value); setPage(1); }} />}
        rows={(daftar.data?.laporan ?? []).filter((r) => (!owner || r.outlet_id === outlet) &&
          (r.nomor + " " + r.aset).toLowerCase().includes(cari.trim().toLowerCase()))
          .map((r) => ({ id: r.id, sel: [r.nomor, <StatusLaporan key="status" status={r.status} />, r.aset, r.lokasi, jamMaintenance(r.dibuat)],
            aksi: <AksiBaris nama={r.nomor} jumlahMaks={1} tindakan={[{ nama: "Lihat", ikon: ikonAksi.lihat, jalankan: () => pilihDetail(r.id) }]} /> }))}
        aksi page={page} setPage={setPage} memuat={!daftar.data && daftar.menyegarkan} />
    </Card>
    <BilahAksi label="Aksi laporan" utama={<TombolAksi aksi="simpan" utama type="submit" form="lapor-kerusakan"
      disabled={sibuk || !daftar.data || (owner && !outlet) || !aset.trim() || !deskripsi.trim() || !foto.length}>Simpan</TombolAksi>} />
  </div>;
}

function Rincian({ id, kembali }: { id: string; kembali: () => void }) {
  const [ambil] = useState(() => () => detailMaintenance(id));
  const detail = useMuatDaftar(ambil);
  const r = detail.data;
  return <div className="grid min-w-0 gap-4">
    <KembaliInduk judul="Lapor kerusakan" href="/outlet/lapor-kerusakan/" kembali={kembali} />
    {detail.galat && <GalatMuat galat={detail.galat} coba={detail.muat} />}
    {r && <Card className={kartuIsian}>
      <div><StatusLaporan status={r.status} /><h1 className="text-2xl font-bold">{r.aset}</h1>
        <p className="text-muted-foreground">{r.nomor} · {r.lokasi} · {jamMaintenance(r.dibuat)}</p></div>
      <p className="whitespace-pre-wrap break-words">{r.deskripsi}</p>
      <FotoLaporan judul="Foto kerusakan" foto={r.foto ?? []} />
    </Card>}
  </div>;
}
