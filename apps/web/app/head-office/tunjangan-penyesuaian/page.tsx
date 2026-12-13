"use client";

import { Suspense, useCallback, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { formatNumber } from "@ssn/domain";
import {
  kolomNominal, penyesuaianKosong, penyesuaianTerisi, perluCatatan, type PenyesuaianGaji,
} from "../../../../../packages/domain/src/hrd/penyesuaian-gaji";
import { periodeGaji } from "../../../../../packages/domain/src/hrd/periode-gaji";
import { Input } from "@ssn/ui/components/input";
import { Switch } from "@ssn/ui/components/switch";
import { AksesKomunikasi } from "../../_hrd/komunikasi-ui";
import { urlPeriode } from "../../_hrd/gaji/data";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { Status } from "../../central-kitchen/_bersama/status";
import { TabelCK, formHalaman, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { hariIni } from "../../central-kitchen/_bersama/tanggal-ck";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { useAkses } from "../../masuk/sesi";
import { labelHari } from "../periksa-foto/data";
import { bulanValid, labelBulan } from "../rekap-absen/data";
import {
  alamat, editRupiah, isiRupiah, judul, muatPenyesuaian, simpanPenyesuaian, type NilaiTersimpan,
} from "./data";
import { CatatanBaris } from "./isian";
import { BagiPerOutlet } from "./bagi";

const namaKolom = {
  reward_checkpoint: "Reward Checkpoint (+)",
  selisih_stok: "Selisih stok (−)",
  bonus: "Bonus (+)",
  potongan_lain: "Potongan lain (−)",
};
const kolomAngka = ["Hari masuk", ...kolomNominal.map((k) => namaKolom[k])];
const kolom = ["Nama", "Outlet", ...kolomAngka, "Catatan"];

function Layar({ bulan, sekarang }: { bulan: string; sekarang: string }) {
  const router = useRouter();
  const akses = useAkses();
  const ambil = useCallback(() => muatPenyesuaian(bulan), [bulan]);
  const hasil = useMuatDaftar(ambil);
  const [cari, aturCari] = useState("");
  const [outlet, aturOutlet] = useState("");
  const [hanyaTerisi, aturHanyaTerisi] = useState(false);
  const [page, setPage] = useState(1);
  const [draf, aturDraf] = useState<Record<string, PenyesuaianGaji>>({});
  const [hasilSimpan, aturHasilSimpan] = useState<Awaited<ReturnType<typeof simpanPenyesuaian>>>();
  const [sibuk, aturSibuk] = useState(false);
  const [pesan, aturPesan] = useState<{ teks: string; gagal?: boolean }>();
  const konfirmasi = useBatalUbah();

  const tahun = bulan.slice(0, 4);
  const daftar = hasil.data?.periode.orang.filter((orang) => !orang.riwayatTransfer) ?? [];
  const penyimpanan = hasilSimpan ?? hasil.data?.penyesuaian;
  const terkunci = !!(penyimpanan?.ditutup || hasil.data?.periode.ditutup);
  const bolehUbah = akses.status === "aktif" && akses.peran === "hrd" && !terkunci;
  const tersimpan = penyimpanan?.nilai ?? {};
  const checkpoint = penyimpanan?.checkpoint ?? {};
  const outletOpsi = [...new Map(daftar.map((o) => [o.outlet_id, o.outlet]))]
    .sort(([a], [b]) => a.localeCompare(b, "id")).map(([value, label]) => ({ value, label }));
  const kata = cari.trim().toLocaleLowerCase("id");
  function nilai(id: string, outletId: string) {
    const baris = draf[id] ?? tersimpan[id] ?? penyesuaianKosong;
    return checkpoint[outletId] ? baris : { ...baris, reward_checkpoint: 0 };
  }
  const tampil = daftar.filter((o) => (!outlet || outlet === o.outlet_id)
    && o.nama.toLocaleLowerCase("id").includes(kata) && (!hanyaTerisi || penyesuaianTerisi(nilai(o.id, o.outlet_id))));
  const terisi = daftar.filter((o) => penyesuaianTerisi(nilai(o.id, o.outlet_id))).length;
  const kurangCatatan = daftar.filter((o) => perluCatatan(nilai(o.id, o.outlet_id))).length;
  const berubah = Object.keys(draf).length > 0;

  function pindah(b: string) {
    if (b !== bulan.slice(0, 7)) konfirmasi.batal(berubah, () => router.replace(alamat + "?bulan=" + b));
  }

  function ubahBanyak(perubahan: Record<string, Partial<PenyesuaianGaji>>) {
    aturPesan(undefined);
    aturDraf((sebelum) => {
      const lanjut = { ...sebelum };
      for (const [id, edit] of Object.entries(perubahan)) {
        const asal = tersimpan[id] ?? penyesuaianKosong;
        const baru = { ...(sebelum[id] ?? asal), ...edit };
        if (kolomNominal.every((k) => baru[k] === asal[k]) && baru.catatan === asal.catatan) delete lanjut[id];
        else lanjut[id] = baru;
      }
      return lanjut;
    });
  }

  const ubah = (id: string, perubahan: Partial<PenyesuaianGaji>) => ubahBanyak({ [id]: perubahan });

  async function simpan() {
    if (!bolehUbah || sibuk || !berubah || kurangCatatan) return;
    aturSibuk(true);
    aturPesan(undefined);
    try {
      const perubahan = Object.fromEntries(Object.entries(draf).map(([id, isian]): [string, NilaiTersimpan] =>
        [id, { ...isian, revisi: tersimpan[id]?.revisi ?? 0 }]));
      aturHasilSimpan(await simpanPenyesuaian(bulan, perubahan));
      aturDraf({});
      aturPesan({ teks: "Penyesuaian tersimpan." });
    } catch (error: unknown) {
      aturPesan({ teks: error instanceof Error ? error.message : "Penyesuaian belum tersimpan.", gagal: true });
    } finally {
      aturSibuk(false);
    }
  }

  const kosong = { judul: "Belum ada karyawan", reset: !!(kata || outlet || hanyaTerisi) && (() => {
    aturCari(""); aturOutlet(""); aturHanyaTerisi(false); setPage(1);
  }) };
  return <section className={bolehUbah && hasil.data
    ? formHalaman + " min-h-0 min-w-0"
    : "flex min-h-0 min-w-0 flex-1 flex-col gap-4"}>
    <header className="grid gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className={judulHalaman}>{judul} · {labelBulan(bulan.slice(0, 7))}</h1>
        {terkunci && <Status nilai="Ditutup" varian="Final" />}
      </div>
      <p className="text-sm text-muted-foreground">
        Isi sebelum TF 2 ({labelHari(periodeGaji(bulan).tf2)}). Nilai tetap per karyawan ada di{" "}
        <Link href="/head-office/pengaturan-gaji/" className="text-primary underline">Pengaturan gaji</Link>.
      </p>
    </header>
    <div className="flex flex-wrap gap-2">
      <Pilihan label="Bulan periode" className="w-auto" value={bulan.slice(0, 7)} disabled={sibuk} ubah={pindah}
        opsi={Array.from({ length: 12 }, (_, i) => tahun + "-" + String(i + 1).padStart(2, "0"))
          .filter((b) => b <= sekarang).reverse().map((b) => ({ value: b, label: labelBulan(b) }))} />
      <Pilihan label="Tahun periode" className="w-auto" value={tahun} disabled={sibuk}
        ubah={(t) => pindah(t === sekarang.slice(0, 4) ? sekarang : t + bulan.slice(4, 7))}
        opsi={Array.from({ length: Number(sekarang.slice(0, 4)) - 1899 }, (_, i) => String(Number(sekarang.slice(0, 4)) - i))
          .map((t) => ({ value: t, label: t }))} />
      <Link href={urlPeriode(bulan, "rekap")} className="self-center text-sm text-primary underline"
        onClick={(e) => {
          if (!berubah) return;
          e.preventDefault();
          konfirmasi.batal(true, () => router.push(urlPeriode(bulan, "rekap")));
        }}>Buka Rekap gaji</Link>
      {bolehUbah && hasil.data && <BagiPerOutlet sibuk={sibuk} outletAwal={outlet} outletOpsi={outletOpsi}
        orang={daftar} nilai={nilai} checkpoint={checkpoint} masukkan={(jenis, bagian) =>
          ubahBanyak(Object.fromEntries(bagian.map(({ id, nominal }) => [id, { [jenis]: nominal }])))}
      />}
    </div>
    {hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.muat} />}
    {pesan && <PesanInduk gagal={pesan.gagal}>{pesan.teks}</PesanInduk>}
    <TabelCK judul={judul} kolom={kolom} kolomAngka={kolomAngka}
      page={page} setPage={setPage} memuat={!hasil.data && hasil.menyegarkan} kosong={kosong}
      cari={<Input aria-label="Cari nama" type="search" placeholder="Cari nama" value={cari}
        onChange={(e) => { aturCari(e.target.value); setPage(1); }} />}
      toolbar={<>
        <Pilihan label="Outlet" className="w-auto" value={outlet}
          opsi={[{ value: "", label: "Semua Outlet" }, ...outletOpsi]} ubah={(o) => { aturOutlet(o); setPage(1); }} />
        <label className="inline-flex items-center gap-2 text-sm">
          <Switch checked={hanyaTerisi} onCheckedChange={(v) => { aturHanyaTerisi(v); setPage(1); }} />Hanya yang terisi
        </label>
      </>}
      rows={tampil.map((orang) => {
        const id = orang.id;
        const baris = nilai(id, orang.outlet_id);
        return { id, berubah: !!draf[id], sel: [
          <TeksSel key="nama" className="max-w-28 sm:max-w-44" bukaSaatDiketuk>{orang.nama}</TeksSel>,
          orang.outlet, orang.ringkasanHadir === null ? "—" : formatNumber(orang.ringkasanHadir),
          ...kolomNominal.map((k) => bolehUbah && (k !== "reward_checkpoint" || checkpoint[orang.outlet_id])
            ? <InputAngka key={k} aria-label={namaKolom[k] + " " + orang.nama}
              className="w-28 bg-background text-right tabular-nums" desimal={0} disabled={sibuk}
              value={isiRupiah(baris[k])} ubah={(teks) => editRupiah(teks, (n) => ubah(id, { [k]: n }))} />
            : k === "reward_checkpoint" && !checkpoint[orang.outlet_id] ? "0" : isiRupiah(baris[k]) || "—"),
          <CatatanBaris key="catatan" nama={orang.nama} nilai={baris.catatan} bacaSaja={!bolehUbah}
            wajib={perluCatatan(baris)} sibuk={sibuk} ubah={(catatan) => ubah(id, { catatan })} />,
        ] };
      })} />
    {bolehUbah && hasil.data && <BilahAksi ringkasan={<p className="text-sm text-muted-foreground">
      {formatNumber(daftar.length)} karyawan · {formatNumber(terisi)} terisi
      {kurangCatatan > 0 && <span className="text-destructive"> · {formatNumber(kurangCatatan)} perlu catatan</span>}
    </p>} utama={<TombolAksi aksi="simpan" utama disabled={sibuk || !berubah || kurangCatatan > 0}
      onClick={() => void simpan()}>Simpan</TombolAksi>} />}
    {konfirmasi.dialog}
  </section>;
}

function BulanPenyesuaian() {
  const pilih = useSearchParams().get("bulan");
  const sekarang = hariIni().slice(0, 7);
  const bulan = (bulanValid(pilih) && pilih >= "1900-01" && pilih <= sekarang ? pilih : sekarang) + "-01";
  return <Layar key={bulan} bulan={bulan} sekarang={sekarang} />;
}

export default function Page() {
  return <AksesKomunikasi peran={["owner", "hrd"]}><Suspense><BulanPenyesuaian /></Suspense></AksesKomunikasi>;
}
