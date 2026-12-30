"use client";

import { useCallback, useRef, useState, type MouseEvent } from "react";
import { CirclePlus } from "lucide-react";
import { Input } from "@ssn/ui/components/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@ssn/ui/components/dialog";
import { useAkses } from "../../masuk/sesi";
import { hrd } from "../../head-office/data-karyawan/data";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Button as ProductButton } from "../../gaya/b/_ui/button";
import { Card } from "../../gaya/b/_ui/card";
import {
  Faceted, FacetedBadge, FacetedContent, FacetedEmpty, FacetedGroup, FacetedInput,
  FacetedItem, FacetedItemIndicator, FacetedList, FacetedTrigger,
} from "../../gaya/b/_ui/faceted";
import { TabelCK } from "../../central-kitchen/_bersama/tabel";
import { useMuatDaftar, GalatMuat } from "../../central-kitchen/_bersama/muat";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { PesanInduk, KembaliInduk } from "../../central-kitchen/_bersama/induk";
import { latarIsian, kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { formHalaman, judulHalaman } from "../../central-kitchen/_bersama/kelas-tabel";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { isiKeputusan, kakiKeputusan, kepalaKeputusan, wadahKeputusan } from "../../central-kitchen/_bersama/dialog-keputusan";
import { namaiPenjagaFokus } from "../../central-kitchen/_bersama/fokus";
import { FotoLaporan, PilihFotoMaintenance, StatusLaporan } from "../../head-office/maintenance/tampilan";
import { daftarMaintenance, detailMaintenance, jamMaintenance, laporKerusakan, unggahFotoMaintenance } from "../../head-office/maintenance/data";

const judul = "Lapor kerusakan";
type OpsiOutlet = { value: string; label: string };

export default function LaporKerusakan() {
  const daftar = useMuatDaftar(daftarMaintenance);
  const akses = useAkses();
  const owner = akses.status === "aktif" && akses.peran === "owner";
  const [filter, setFilter] = useState("");
  const [detailId, pilihDetail] = useState("");
  const [outletForm, setOutletForm] = useState<string>();
  const [page, setPage] = useState(1);
  const [cari, setCari] = useState("");
  const [pesan, setPesan] = useState("");
  const pemicu = useRef<HTMLButtonElement>(null);
  const outletId = daftar.data?.outlet;
  const muatOutlet = useCallback(() => owner ? Promise.resolve([]) : hrd("hrd_outlet"), [owner]);
  const namaOutlet = useMuatDaftar(muatOutlet).data?.find((o) => o.id === outletId)?.nama;
  const labelOutlet = outletId ? namaOutlet || "Outlet " + outletId : undefined;
  const opsiOutlet = owner
    ? (daftar.data?.outlet_pelapor ?? []).map((o) => ({ value: o.id, label: o.nama }))
    : outletId && labelOutlet ? [{ value: outletId, label: labelOutlet }] : [];
  const outlet = opsiOutlet.find((o) => o.value === filter) ?? opsiOutlet[0];
  const kataCari = cari.trim().toLowerCase();

  function bukaForm(e: MouseEvent<HTMLButtonElement>) {
    pemicu.current = e.currentTarget;
    setPesan("");
    setOutletForm(outlet?.value ?? "");
  }

  function ubahFilter(nilai: string) {
    setFilter(nilai);
    setPage(1);
  }

  if (detailId) return <Rincian id={detailId} kembali={() => pilihDetail("")} />;
  const bisaLapor = !!daftar.data && !!outlet;
  return <div className={formHalaman + " min-w-0"}>
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h1 className={judulHalaman}>{judul}</h1>
      <TombolAksi id="lapor-kerusakan-baru" className="ms-auto" aksi="tambah" utama type="button" onClick={bukaForm} disabled={!bisaLapor}>{judul}</TombolAksi>
    </header>
    {daftar.galat && <GalatMuat galat={daftar.galat} coba={daftar.muat} />}
    {pesan && <PesanInduk>{pesan}</PesanInduk>}
    <Card data-pagination-dalam-viewport className="flex min-w-0 flex-1 flex-col overflow-clip p-4 md:px-6">
      <h2 className="font-semibold">Laporan outlet ini</h2>
      <TabelCK judul="Laporan outlet ini" kolom={["Nomor", "Nama aset", "Lokasi", "Dilaporkan", "Status"]}
        toolbar={<FilterOutlet opsi={opsiOutlet} outlet={outlet} ubah={ubahFilter} />}
        kosong={{ judul: "Belum ada laporan", catatan: "Laporan kerusakan outlet ini akan muncul di sini.",
          aksi: bisaLapor && <TombolAksi aksi="tambah" type="button" onClick={bukaForm}>{judul}</TombolAksi>,
          reset: !!kataCari && (() => { setCari(""); setPage(1); }) }}
        cari={<Input type="search" aria-label="Cari laporan kerusakan" placeholder="Cari nomor atau aset"
          value={cari} onChange={(e) => { setCari(e.target.value); setPage(1); }} />}
        rows={(daftar.data?.laporan ?? []).filter((r) => (!owner || r.outlet_id === outlet?.value) &&
          (r.nomor + " " + r.aset).toLowerCase().includes(kataCari))
          .map((r) => ({ id: r.id, sel: [r.nomor, r.aset, r.lokasi, jamMaintenance(r.dibuat), <StatusLaporan key="status" status={r.status} />],
            aksi: <AksiBaris nama={r.nomor} jumlahMaks={1} tindakan={[{ nama: "Lihat", ikon: ikonAksi.lihat, jalankan: () => pilihDetail(r.id) }]} /> }))}
        aksi page={page} setPage={setPage} memuat={!daftar.data && daftar.menyegarkan} />
    </Card>
    {outletForm !== undefined && <FormLaporan awal={outletForm} labelOutlet={labelOutlet} owner={owner} opsi={opsiOutlet}
      tutup={() => setOutletForm(undefined)} fokus={() => {
        const tombol = pemicu.current;
        (tombol?.isConnected ? tombol : document.getElementById("lapor-kerusakan-baru"))?.focus();
      }} berhasil={(nilai) => {
        ubahFilter(nilai);
        setCari("");
        setPesan("Laporan kerusakan tersimpan.");
        daftar.segarkan();
        setOutletForm(undefined);
      }} />}
  </div>;
}

function FilterOutlet({ opsi, outlet, ubah }: { opsi: OpsiOutlet[]; outlet?: OpsiOutlet; ubah: (nilai: string) => void }) {
  return <Faceted items={opsi} value={outlet?.value ?? ""} onValueChange={(nilai) => { if (nilai) ubah(nilai); }}>
    <FacetedTrigger render={<ProductButton variant="outline" className="rupa-isian h-9 gap-1.5 px-2.5 [--ukuran-kontrol:0.8125rem]" aria-label="Filter Outlet" />}>
      <CirclePlus className="size-3.5" aria-hidden /> Outlet{outlet && <FacetedBadge>{outlet.label}</FacetedBadge>}
    </FacetedTrigger>
    <FacetedContent ref={namaiPenjagaFokus} aria-label="Outlet">
      <FacetedInput placeholder="Outlet" />
      <FacetedList><FacetedEmpty>Tidak ditemukan.</FacetedEmpty><FacetedGroup className="**:[[cmdk-group-items]]:gap-0">
        {opsi.map(({ value, label }) => <FacetedItem key={value} value={value} keywords={[label]} aria-label={label}>
          <span className="flex-1 truncate">{label}</span><FacetedItemIndicator />
        </FacetedItem>)}
      </FacetedGroup></FacetedList>
    </FacetedContent>
  </Faceted>;
}

function FormLaporan({ awal, labelOutlet, owner, opsi, tutup, fokus, berhasil }: {
  awal: string; labelOutlet?: string; owner: boolean; opsi: OpsiOutlet[];
  tutup: () => void; fokus: () => void; berhasil: (outlet: string) => void;
}) {
  const [outlet, setOutlet] = useState(awal);
  const [lokasi, setLokasi] = useState("Outlet");
  const [aset, setAset] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [foto, setFoto] = useState<File[]>([]);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const bisaSimpan = !sibuk && (!owner || !!outlet) && !!aset.trim() && !!deskripsi.trim() && foto.length > 0;
  async function simpan() {
    if (!bisaSimpan) return;
    setSibuk(true);
    setGalat("");
    try {
      await laporKerusakan({
        lokasi, aset, deskripsi, outlet_id: owner ? outlet : undefined, foto: await unggahFotoMaintenance(foto),
      });
      berhasil(outlet);
    } catch (error) {
      setGalat(error instanceof Error ? error.message : "Laporan belum berhasil disimpan.");
      setSibuk(false);
    }
  }

  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={!sibuk} className={wadahKeputusan}
      onCloseAutoFocus={(event) => { event.preventDefault(); fokus(); }}>
      <DialogHeader className={kepalaKeputusan}>
        <DialogTitle>{judul}</DialogTitle>
        <DialogDescription className="sr-only">Isi laporan dan unggah 1 sampai 3 foto kerusakan.</DialogDescription>
      </DialogHeader>
      <form id="lapor-kerusakan" className={isiKeputusan} onSubmit={(event) => { event.preventDefault(); void simpan(); }}>
        {owner && <div className="grid gap-2">
          <label htmlFor="outlet-pelapor">Outlet</label>
          <Pilihan cari id="outlet-pelapor" label="Outlet" placeholder="Pilih outlet" value={outlet} disabled={sibuk}
            ubah={setOutlet} opsi={opsi} />
        </div>}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2"><label htmlFor="lokasi-rusak">Lokasi kerusakan</label>
            <Pilihan id="lokasi-rusak" label="Lokasi kerusakan" value={lokasi} ubah={setLokasi} disabled={sibuk}
              opsi={[{ value: "Outlet", label: (!owner && labelOutlet) || "Outlet" },
                { value: "Kendaraan", label: "Kendaraan" }, { value: "Lainnya", label: "Lainnya" }]} />
          </div>
          <label className="grid gap-2">Nama aset
            <Input className={latarIsian} value={aset} onChange={(e) => setAset(e.target.value)} maxLength={120} required disabled={sibuk} />
          </label>
        </div>
        <label className="grid gap-2">Deskripsi
          <Textarea className={latarIsian} value={deskripsi} placeholder="Contoh: Jelaskan kerusakan dan lokasinya…" onChange={(e) => setDeskripsi(e.target.value)}
            rows={3} maxLength={1000} required disabled={sibuk} />
        </label>
        <section aria-label="Foto kerusakan" className="space-y-2">
          <h2 className="font-semibold">Foto kerusakan · 1–3 foto</h2>
          <PilihFotoMaintenance files={foto} ubah={setFoto} maks={3} disabled={sibuk} />
        </section>
        {galat && <PesanInduk gagal>{galat}</PesanInduk>}
      </form>
      <DialogFooter className={kakiKeputusan}>
        <TombolAksi aksi="batal" type="button" onClick={tutup} disabled={sibuk}>Batal</TombolAksi>
        <TombolAksi aksi="simpan" utama type="submit" form="lapor-kerusakan" disabled={!bisaSimpan}>Simpan</TombolAksi>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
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
