import { useCallback, useState } from "react";
import { labelOutlet } from "@ssn/domain";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { formatNumber, formatTanggal } from "../../central-kitchen/_bersama/isian";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { RentangTanggal } from "../../central-kitchen/_bersama/rentang-tanggal";
import { SelBarang } from "../../central-kitchen/_bersama/sel-barang";
import { Status, TabelCK, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { IsiKartuOpnameHariIni } from "../../central-kitchen/stok-opname/kartu-opname-hari-ini";
import { Input } from "../../gaya/b/_ui/input";
import { jadwalOpname, rpcOpname, statusOpname, tindakanOpname, type Aksi } from "./data";

const tindakan = {
  lihat: { nama: "Lihat detail", ikon: ikonAksi.lihat },
  ubah: { nama: "Ubah", ikon: ikonAksi.ubah },
  final: { nama: "Simpan Final", ikon: ikonAksi.simpan },
  hapus: { nama: "Hapus Draf", ikon: ikonAksi.hapus },
  void: { nama: "Void", ikon: ikonAksi.void },
  cetak: { nama: "Cetak", ikon: ikonAksi.cetak },
};

export function DaftarOpname({ outlet, bolehUbah, bolehIsian, buka, pesan }: {
  outlet: string; bolehUbah: boolean; bolehIsian: boolean;
  buka: (id: string, aksi: Aksi, isiJadwal?: boolean) => void; pesan: string;
}) {
  const [cari, setCari] = useState("");
  const [[awal, akhir], setPeriode] = useState<[string,string]>(["",""]);
  const [status, setStatus] = useState<string[]>([]);
  const [halaman, setHalaman] = useState(1);
  const ambilDaftar = useCallback(() => rpcOpname("outlet_daftar_opname", { outlet_id: outlet }), [outlet]);
  const ambilJadwal = useCallback(() => jadwalOpname(outlet), [outlet]);
  const daftar = useMuatDaftar(ambilDaftar);
  const jadwal = useMuatDaftar(ambilJadwal);
  const semua = outlet === "semua";
  const kata = cari.trim().toLocaleLowerCase("id");
  const data = daftar.data ?? [];
  const cocok = data.filter((d) => (!awal || d.tanggal >= awal) && (!akhir || d.tanggal <= akhir)
    && (!status.length || status.includes(d.status))
    && (!kata || [d.nomor,...d.barang].some((nama) => nama.toLocaleLowerCase("id").includes(kata))));
  const jumlahMaks = cocok.reduce((maks,d) => Math.max(maks,tindakanOpname(d,bolehUbah,bolehIsian).length),1);
  const tersaring = !!(kata || awal || akhir || status.length);
  function reset() {
    setCari(""); setPeriode(["",""]); setStatus([]); setHalaman(1);
  }
  const buat = bolehIsian && <TombolAksi aksi="tambah" utama onClick={() => buka("","ubah")}>Buat dokumen</TombolAksi>;
  return <section className="flex min-h-0 flex-1 flex-col gap-4">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h1 className={judulHalaman}>Stok Opname</h1>{buat}
    </header>
    {pesan && <PesanInduk>{pesan}</PesanInduk>}
    {jadwal.galat ? <GalatMuat galat={jadwal.galat} coba={jadwal.muat} ulangGalatBiasa />
      : <IsiKartuOpnameHariIni data={jadwal.data} sibuk={jadwal.menyegarkan} outlet={semua ? "semua" : "satu"}
        bukaForm={bolehIsian ? () => buka(jadwal.data?.draf?.id ?? "","ubah",true) : undefined} />}
    <TabelCK judul="Stok Opname" kolom={["Nomor","Tanggal",...(semua ? ["Outlet"] : []),"Barang","Total barang","Status"]}
      kolomAngka={["Total barang"]} aksi page={halaman} setPage={setHalaman}
      memuat={!daftar.data && !daftar.galat} menyegarkan={!!daftar.data && daftar.menyegarkan}
      pesan={daftar.galat && <GalatMuat galat={daftar.galat} coba={daftar.muat} ulangGalatBiasa />}
      kosong={{ judul: "Belum ada Stok Opname", aksi: buat, reset: tersaring && reset }}
      cari={<Input type="search" aria-label="Cari dokumen" placeholder="Cari nomor atau nama barang…"
        value={cari} onChange={(event) => { setCari(event.target.value); setHalaman(1); }} />}
      toolbar={<>
        <RentangTanggal semuaTanggal nilai={[awal,akhir]} ubah={(a,b) => { setPeriode([a,b]); setHalaman(1); }} />
        <ProductFilter label="Status" values={[...statusOpname]} statusBaris={data.map((d) => d.status)}
          selected={status} onChange={(v) => { setStatus(v); setHalaman(1); }} />
      </>}
      rows={(daftar.galat ? [] : cocok).map((d) => ({
        id: d.id,
        sel: [<TeksSel key="nomor" bukaSaatDiketuk>{d.nomor}</TeksSel>,formatTanggal(d.tanggal),
          ...(semua ? [<TeksSel key="outlet" bukaSaatDiketuk>{labelOutlet(d.outlet_id,d.outlet_nama)}</TeksSel>] : []),
          <SelBarang key="barang" barang={d.barang} cari={cari} />,formatNumber(d.total_barang),<Status key="status" nilai={d.status} />],
        aksi: <AksiBaris nama={d.nomor} jumlahMaks={jumlahMaks}
          tindakan={tindakanOpname(d,bolehUbah,bolehIsian).map((a) => ({ ...tindakan[a], jalankan: () => buka(d.id,a) }))} />,
      }))}
    />
  </section>;
}
