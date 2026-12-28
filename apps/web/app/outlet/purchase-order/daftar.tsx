import { useCallback, useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { labelOutlet } from "@ssn/domain";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { formatNumber, formatRupiah, formatTanggal } from "../../central-kitchen/_bersama/isian";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { RentangTanggal } from "../../central-kitchen/_bersama/rentang-tanggal";
import { SelBarang } from "../../central-kitchen/_bersama/sel-barang";
import { Status, TabelCK, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { TombolAksi, ikonAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { Input } from "../../gaya/b/_ui/input";
import { KartuPOBelumDifaktur } from "./kartu-po-belum-difaktur";
import { aksiPO, daftarPO, rpcPO, statusPO, type AksiPO } from "./data";

const tindakan = {
  lihat: { nama: "Lihat detail", ikon: ikonAksi.lihat }, ubah: { nama: "Ubah", ikon: ikonAksi.ubah },
  hapus: { nama: "Hapus Draf", ikon: ikonAksi.hapus }, final: { nama: "Simpan Final", ikon: ikonAksi.simpan },
  void: { nama: "Void", ikon: ikonAksi.void }, cetak: { nama: "Cetak", ikon: ikonAksi.cetak },
  wa: { nama: "Kirim WhatsApp", ikon: ikonAksi.wa },
};
const muatSupplier = () => rpcPO("outlet_opsi_po", {});

export function Daftar({ outlet, bolehUbah, buat, buka, pesan }: {
  outlet: string; bolehUbah: boolean; buat: () => void; buka: (id: string, aksi: AksiPO) => void; pesan: string;
}) {
  const [cari, setCari] = useState("");
  const [periode, setPeriode] = useState(["", ""]);
  const [pemasok, setPemasok] = useState<string[]>([]);
  const [status, setStatus] = useState<string[]>([]);
  const [halaman, setHalaman] = useState(1);
  const [asal, setAsal] = useState(outlet);
  if (asal !== outlet) { setAsal(outlet); setHalaman(1); }
  const opsi = useMuatDaftar(muatSupplier);
  const [awal, akhir] = periode;
  const muat = useCallback(() => daftarPO({ outlet_id: outlet, cari, supplier: pemasok, status,
    awal: awal || undefined, akhir: akhir || undefined }), [outlet, cari, pemasok, status, awal, akhir]);
  const daftar = useMuatDaftar(muat);
  const semuaOutlet = outlet === "semua";
  const supplier = opsi.data?.supplier ?? [];
  const buatPO = bolehUbah && <TombolAksi aksi="tambah" utama disabled={!daftar.data || !!daftar.galat}
    onClick={buat}>Buat dokumen</TombolAksi>;
  const galat = daftar.galat || opsi.galat;
  const tersaring = !!(cari || awal || akhir || pemasok.length || status.length);
  function reset() {
    setCari(""); setPeriode(["",""]); setPemasok([]); setStatus([]); setHalaman(1);
  }
  return <section className="flex min-h-0 flex-1 flex-col gap-4">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <div><h1 className={judulHalaman}>Purchase Order</h1>
        <p className="text-muted-foreground">Pesanan barang untuk outlet ke pemasok luar atau Central Kitchen</p></div>
      {buatPO}
    </header>
    {pesan && <PesanInduk>{pesan}</PesanInduk>}
    <KartuPOBelumDifaktur outlet={outlet} bolehUbah={bolehUbah} />
    <TabelCK judul="Purchase Order" kolom={["Nomor", "Tanggal", ...(semuaOutlet ? ["Outlet"] : []),
      "Supplier", "Barang", "Total barang", "Total", "Status"]}
      kolomAngka={["Total barang", "Total"]} aksi page={halaman} setPage={setHalaman}
      memuat={!daftar.data && !galat} menyegarkan={!!daftar.data && daftar.menyegarkan}
      pesan={galat && <GalatMuat galat={galat} coba={() => { daftar.muat(); opsi.muat(); }} ulangGalatBiasa />}
      kosong={{ judul: "Belum ada Purchase Order", aksi: buatPO, reset: tersaring && reset }}
      cari={<Input type="search" aria-label="Cari dokumen" placeholder="Cari nomor, supplier, atau barang…"
        value={cari} onChange={(e) => { setCari(e.target.value); setHalaman(1); }} />}
      toolbar={<>
        <RentangTanggal semuaTanggal nilai={[awal, akhir]} ubah={(a,b) => { setPeriode([a,b]); setHalaman(1); }} />
        <ProductFilter label="Supplier" values={supplier.map((s) => s.nama)}
          selected={supplier.filter((s) => pemasok.includes(s.id)).map((s) => s.nama)}
          onChange={(v) => { setPemasok(supplier.filter((s) => v.includes(s.nama)).map((s) => s.id)); setHalaman(1); }} />
        <ProductFilter label="Status" values={[...statusPO]}
          statusBaris={statusPO.flatMap((s) => Array(daftar.data?.status[s] ?? 0).fill(s))}
          selected={status} onChange={(v) => { setStatus(v); setHalaman(1); }} />
        {tersaring && <Button className="h-9" variant="ghost" onClick={reset}>Reset</Button>}
      </>}
      rows={(galat ? [] : daftar.data?.daftar ?? []).map((p) => ({
        id: p.id,
        sel: [<TeksSel key="nomor" bukaSaatDiketuk>{p.nomor}</TeksSel>, formatTanggal(p.tanggal),
          ...(semuaOutlet ? [<TeksSel key="outlet" bukaSaatDiketuk>{labelOutlet(p.outlet_id,p.outlet_nama)}</TeksSel>] : []),
          <TeksSel key="supplier" bukaSaatDiketuk>{p.supplier_nama}</TeksSel>,
          <SelBarang key="barang" barang={p.barang} cari={cari} />, formatNumber(p.total_barang), formatRupiah(p.total),
          <Status key="status" nilai={p.status} />],
        aksi: <AksiBaris nama={p.nomor} jumlahMaks={3}
          tindakan={aksiPO(p,bolehUbah).map((a) => ({ ...tindakan[a], jalankan: () => buka(p.id,a) }))} />,
      }))}
    />
  </section>;
}
