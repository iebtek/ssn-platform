"use client";

import { useEffect, useState } from "react";
import { db } from "@ssn/db";
import { Button } from "@ssn/ui/components/button";
import { labelTermin } from "../../../../../packages/domain/src/termin-supplier";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { PesanInduk, useHapusInduk } from "../../central-kitchen/_bersama/induk";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { TabelCK, Status, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { TombolAksi, ikonAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { Input } from "../../gaya/b/_ui/input";
import { useAkses } from "../../masuk/sesi";
import { daftarSupplierOutlet, hapusSupplierOutlet, type SupplierOutlet } from "./data";
import { DetailSupplierOutlet, FormSupplierOutlet } from "./form";

const kolom = ["Nama", "Kota", "Telepon", "Termin", "Metode bayar", "Status"];
type Tampilan = { mode: "detail"; supplier: SupplierOutlet } | { mode: "form"; supplier: SupplierOutlet | null };
const labelStatus = (supplier: SupplierOutlet) => supplier.status === "aktif" ? "Aktif" : "Nonaktif";

export default function Page() {
  const akses = useAkses();
  const [akun, aturAkun] = useState<string>();
  useEffect(() => {
    const { data } = db().auth.onAuthStateChange((_event, sesi) => aturAkun(sesi?.user.id));
    return () => data.subscription.unsubscribe();
  }, []);

  if (akses.status !== "aktif" || !akun) return null;
  const { peran } = akses;
  if (!["owner", "manager", "purchasing", "finance"].includes(peran)) return null;
  return <SupplierPage key={akun + peran} bolehUbah={peran !== "finance"} bolehHapus={peran === "owner" || peran === "manager"} />;
}

function SupplierPage({ bolehUbah, bolehHapus }: { bolehUbah: boolean; bolehHapus: boolean }) {
  const daftar = useMuatDaftar(daftarSupplierOutlet);
  const [cari, aturCari] = useState("");
  const [status, aturStatus] = useState<string[]>([]);
  const [metodeKosong, aturMetodeKosong] = useState(false);
  const [halaman, aturHalaman] = useState(1);
  const [tampilan, aturTampilan] = useState<Tampilan>();
  const [pesan, aturPesan] = useState("");
  const hapus = useHapusInduk<SupplierOutlet>("Supplier", bolehHapus ? hapusSupplierOutlet : undefined, selesai);

  function selesai(pesan: string) {
    aturPesan(pesan);
    aturTampilan(undefined);
    daftar.muat();
  }

  function buka(tujuan: Tampilan) {
    aturPesan("");
    aturTampilan(tujuan);
  }

  function reset() {
    aturCari("");
    aturStatus([]);
    aturMetodeKosong(false);
    aturHalaman(1);
  }

  if (tampilan?.mode === "detail") {
    const s = tampilan.supplier;
    return <>
      <DetailSupplierOutlet supplier={s} bolehUbah={bolehUbah && s.sumber === "supplier_luar"}
        ubah={() => buka({ mode: "form", supplier: s })}
        hapus={bolehHapus && s.sumber === "supplier_luar" ? () => hapus.buka(s) : undefined}
        kembali={() => aturTampilan(undefined)} />
      {hapus.dialog}
    </>;
  }

  if (tampilan?.mode === "form" && bolehUbah) {
    const s = tampilan.supplier;
    return <>
      <FormSupplierOutlet awal={s} hapusSibuk={hapus.sibuk}
        hapus={bolehHapus && s ? () => hapus.buka(s) : undefined} selesai={selesai}
        kembali={() => aturTampilan(s ? { mode: "detail", supplier: s } : undefined)} />
      {hapus.dialog}
    </>;
  }

  const kata = cari.trim().toLocaleLowerCase("id");
  const dasar = (daftar.data ?? []).filter((s) => s.nama.toLocaleLowerCase("id").includes(kata)
    && (!metodeKosong || s.ada_metode_bayar === false));
  const hasil = dasar.filter((s) => !status.length || status.includes(labelStatus(s)));
  const tersaring = !!(kata || status.length || metodeKosong);
  const buat = bolehUbah && <TombolAksi aksi="tambah" utama disabled={!daftar.data || !!daftar.galat}
    onClick={() => buka({ mode: "form", supplier: null })}>Buat supplier</TombolAksi>;

  return <section className="flex min-h-0 flex-1 flex-col gap-4">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h1 className={judulHalaman}>Supplier</h1>
        <p className="text-muted-foreground">Daftar supplier untuk Central Kitchen dan seluruh outlet</p>
      </div>
      {buat}
    </header>
    {pesan && <PesanInduk>{pesan}</PesanInduk>}
    <TabelCK judul="Supplier" kolom={kolom} aksi page={halaman} setPage={aturHalaman}
      memuat={!daftar.data && !daftar.galat} menyegarkan={!!daftar.data && daftar.menyegarkan}
      pesan={daftar.galat && <GalatMuat galat={daftar.galat} coba={daftar.muat} ulangGalatBiasa />}
      kosong={{ judul: "Belum ada supplier", catatan: "Buat supplier pertama untuk mencatat pembelian.",
        aksi: buat, reset: tersaring && reset }}
      cari={<Input type="search" aria-label="Cari supplier" placeholder="Cari supplier…" value={cari}
        onChange={(e) => { aturCari(e.target.value); aturHalaman(1); }} />}
      toolbar={<>
        <ProductFilter label="Status" statusBaris={dasar.map(labelStatus)} values={["Aktif", "Nonaktif"]}
          selected={status} onChange={(nilai) => { aturStatus(nilai); aturHalaman(1); }} />
        <Button type="button" className="h-9" variant={metodeKosong ? "secondary" : "outline"}
          aria-pressed={metodeKosong} onClick={() => { aturMetodeKosong(!metodeKosong); aturHalaman(1); }}>
          Metode bayar kosong
        </Button>
      </>}
      rows={(daftar.galat ? [] : hasil).map((s) => {
        const tindakan = [{ nama: "Lihat", ikon: ikonAksi.lihat, jalankan: () => buka({ mode: "detail", supplier: s }) }];
        if (s.sumber === "supplier_luar" && bolehUbah) {
          tindakan.push({ nama: "Ubah", ikon: ikonAksi.ubah, jalankan: () => buka({ mode: "form", supplier: s }) });
          if (bolehHapus) tindakan.push({ nama: "Hapus", ikon: ikonAksi.hapus, jalankan: () => hapus.buka(s) });
        }
        return {
          id: s.id,
          sel: [
            <TeksSel key="nama" className="max-w-40 md:max-w-64" bukaSaatDiketuk>{s.nama}</TeksSel>,
            <TeksSel key="kota" bukaSaatDiketuk>{s.kota || "—"}</TeksSel>,
            <TeksSel key="telepon" bukaSaatDiketuk>{s.telepon || "—"}</TeksSel>,
            s.termin_hari === null ? "—" : labelTermin(s.termin_hari),
            s.ada_metode_bayar === null ? "—" : s.ada_metode_bayar ? "Terisi" : "Belum diisi",
            <Status key="status" nilai={labelStatus(s)} />,
          ],
          aksi: <AksiBaris nama={s.nama} jumlahMaks={tindakan.length} tindakan={tindakan} />,
        };
      })}
    />
    {hapus.dialog}
  </section>;
}
