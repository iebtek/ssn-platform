"use client";

import { useCallback, useState } from "react";
import { labelOutlet } from "@ssn/domain";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { RentangTanggal } from "../../central-kitchen/_bersama/rentang-tanggal";
import { Status, TabelCK, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { Input } from "../../gaya/b/_ui/input";
import { rpcTerbuang, statusTerbuang, tindakanTerbuang, type AksiTerbuang } from "./data";

const label: Record<AksiTerbuang, string> = { lihat: "Lihat detail", ubah: "Ubah", ajukan: "Ajukan", hapus: "Hapus Draf", setujui: "Setujui", tolak: "Tolak", void: "Void", cetak: "Cetak" };
const ikon: Record<AksiTerbuang, keyof typeof ikonAksi> = { lihat: "lihat", ubah: "ubah", ajukan: "simpan", hapus: "hapus", setujui: "setujui", tolak: "batal", void: "void", cetak: "cetak" };

export function Daftar({ outlet, bolehUbah, bolehPutuskan, buka, pesan }: {
  outlet: string; bolehUbah: boolean; bolehPutuskan: boolean; buka: (id: string, aksi: AksiTerbuang) => void; pesan: string;
}) {
  const [cari, setCari] = useState("");
  const [[mulai, akhir], setPeriode] = useState<[string, string]>(["", ""]);
  const [status, setStatus] = useState<string[]>([]);
  const [halaman, setHalaman] = useState(1);
  const ambil = useCallback(() => rpcTerbuang("outlet_daftar_terbuang", { outlet_id: outlet }), [outlet]);
  const data = useMuatDaftar(ambil);
  const kata = cari.trim().toLocaleLowerCase("id-ID");
  const rows = (data.data ?? []).filter((d) =>
    (!kata || [d.nomor, d.outlet_nama, ...d.barang].some((x) => x.toLocaleLowerCase("id-ID").includes(kata))) &&
    (!mulai || d.tanggal >= mulai) && (!akhir || d.tanggal <= akhir) && (!status.length || status.includes(d.status)));
  const jumlahMaks = rows.reduce((maks, d) => Math.max(maks, tindakanTerbuang(d, bolehUbah, bolehPutuskan).length), 1);
  const buat = bolehUbah && <TombolAksi aksi="tambah" utama onClick={() => buka("", "ubah")}>Buat dokumen</TombolAksi>;
  return <section className="flex min-h-0 flex-1 flex-col gap-4">
    <header className="flex flex-wrap items-center justify-between gap-2"><h1 className={judulHalaman}>Stok Terbuang</h1>{buat}</header>
    {pesan && <PesanInduk>{pesan}</PesanInduk>}
    <TabelCK judul="Stok Terbuang" kolom={["Nomor", "Tanggal", ...(outlet === "semua" ? ["Outlet"] : []), "Barang", "Total barang", "Status"]}
      kolomAngka={["Total barang"]} aksi page={halaman} setPage={setHalaman}
      memuat={!data.data && !data.galat} menyegarkan={!!data.data && data.menyegarkan}
      pesan={data.galat && <GalatMuat galat={data.galat} coba={data.muat} ulangGalatBiasa />}
      kosong={{ judul: "Belum ada Stok Terbuang", aksi: buat, reset: !!(kata || mulai || akhir || status.length) && (() => { setCari(""); setPeriode(["", ""]); setStatus([]); }) }}
      cari={<Input type="search" aria-label="Cari dokumen" placeholder="Cari nomor atau nama barang…" value={cari} onChange={(e) => { setCari(e.target.value); setHalaman(1); }} />}
      toolbar={<><RentangTanggal semuaTanggal nilai={[mulai, akhir]} ubah={(a, b) => { setPeriode([a, b]); setHalaman(1); }} /><ProductFilter label="Status" values={[...statusTerbuang]} statusBaris={(data.data ?? []).map((d) => d.status)} selected={status} onChange={(v) => { setStatus(v); setHalaman(1); }} /></>}
      rows={rows.map((d) => ({ id: d.id, sel: [<TeksSel key="nomor">{d.nomor}</TeksSel>, d.tanggal, ...(outlet === "semua" ? [<TeksSel key="outlet">{labelOutlet(d.outlet_id, d.outlet_nama)}</TeksSel>] : []), d.barang.join(", "), String(d.total_barang), <Status key="status" nilai={d.status} />], aksi: <AksiBaris nama={d.nomor} jumlahMaks={jumlahMaks} tindakan={tindakanTerbuang(d, bolehUbah, bolehPutuskan).map((a) => ({ nama: label[a], ikon: ikonAksi[ikon[a]], jalankan: () => buka(d.id, a) }))} /> }))}
    />
  </section>;
}
