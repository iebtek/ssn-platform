"use client";

import { useCallback, useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { Settings } from "lucide-react";
import { formatRupiah } from "@ssn/domain";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { judulHalaman, TabelCK } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { Input } from "../../gaya/b/_ui/input";
import { useAkses } from "../../masuk/sesi";
import { bacaBerkah, siapkanBerkah, type DataBerkah } from "./data";
import { PengaturanBerkah } from "./pengaturan";
import { RiwayatBerkah } from "./riwayat";
import { LabelBerkah, labelKelayakan, namaOutlet, PilihanBulan } from "./tampilan";

const filterStatus = ["Layak", "Hangus", "Tidak layak", "Perlu dicek"];

function DaftarBerkah({ data, bulan, pilihBulan, menyegarkan, bukaPengaturan }: {
  data: DataBerkah; bulan: string; pilihBulan: (bulan: string) => void; menyegarkan: boolean; bukaPengaturan?: () => void;
}) {
  const [voucher, setVoucher] = useState<number>();
  const [kata, setKata] = useState("");
  const [outlet, setOutlet] = useState<string[]>([]);
  const [status, setStatus] = useState<string[]>([]);
  const [halaman, setHalaman] = useState(1);

  const dipilih = data.voucher.find((v) => v.voucher === voucher)
    ?? data.voucher.find((v) => v.tanggal >= data.hari) ?? data.voucher.at(-1);
  const nama = new Map(data.outlet.map((o) => [o.id, namaOutlet(o)]));
  const baris = data.hasil.filter((h) => h.voucher === dipilih?.voucher
    && h.nama.toLocaleLowerCase("id-ID").includes(kata.trim().toLocaleLowerCase("id-ID"))
    && (!outlet.length || outlet.includes(nama.get(h.outlet_id) ?? h.outlet_id))
    && (!status.length || status.includes(labelKelayakan(h))));

  return <>
    <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className={judulHalaman}>Seblak Berkah</h1>
        {dipilih && <p className="text-sm text-muted-foreground">
          Voucher {dipilih.voucher} · {formatTanggal(dipilih.tanggal)} · {formatRupiah(dipilih.nominal)} per voucher
        </p>}
      </div>
      <div className="flex min-w-0 flex-wrap gap-2">
        <PilihanBulan data={data} bulan={bulan} pilih={pilihBulan} disabled={menyegarkan} />
        {bukaPengaturan && <Button variant="outline" onClick={bukaPengaturan}><Settings />Pengaturan</Button>}
      </div>
    </div>
    {!data.pengaturan && <PesanInduk>Pengaturan voucher untuk bulan ini belum disiapkan.</PesanInduk>}
    <TabelCK judul="Seblak Berkah" kolom={["Nama", "Status", "Outlet", "Alpa", "E-wallet"]}
      kolomAngka={["Alpa"]} page={halaman} setPage={setHalaman} menyegarkan={menyegarkan}
      rows={baris.map((h) => ({
        id: h.karyawan_id,
        sel: [
          <TeksSel key="nama" bukaSaatDiketuk className="font-medium max-sm:max-w-24">{h.nama}</TeksSel>,
          <LabelBerkah key="status" hasil={h} />,
          nama.get(h.outlet_id) ?? h.outlet_id,
          h.kejadian.filter((a) => a.jendela === "ini" && a.status === "alpa").length,
          h.dompet ?? "—",
        ],
      }))}
      cari={<Input type="search" aria-label="Cari nama" placeholder="Cari nama" value={kata}
        onChange={(e) => { setKata(e.target.value); setHalaman(1); }} />}
      toolbar={<>
        <ProductFilter label="Outlet" values={[...nama.values()]} selected={outlet}
          onChange={(v) => { setOutlet(v); setHalaman(1); }} />
        <ProductFilter label="Status" values={filterStatus} selected={status}
          onChange={(v) => { setStatus(v); setHalaman(1); }} />
        {dipilih && data.voucher.length > 1 && <Pilihan label="Voucher" value={String(dipilih.voucher)}
          opsi={data.voucher.map((v) => ({ value: String(v.voucher), label: "Voucher " + v.voucher }))}
          ubah={(nilai) => { setVoucher(Number(nilai)); setHalaman(1); }} />}
      </>} />
  </>;
}

export default function SeblakBerkah() {
  const akses = useAkses();
  const [bulan, pilihBulan] = useState<string>();
  const [atur, setAtur] = useState(false);
  const bolehUbah = akses.status === "aktif" && akses.peran === "hrd";
  const ambil = useCallback(async () => {
    const data = await bacaBerkah(bulan);
    const periode = bulan ?? data.aktif;
    if ((atur || periode > data.aktif) && bolehUbah && periode >= data.aktif && !data.pengaturan) {
      await siapkanBerkah(periode);
      return bacaBerkah(periode);
    }
    return data;
  }, [atur, bulan, bolehUbah]);
  const muat = useMuatDaftar(ambil);
  const data = muat.data;
  const periode = bulan ?? data?.aktif ?? "";
  const tampilAtur = !!data && bolehUbah && periode >= data.aktif && (atur || periode > data.aktif);
  if (akses.status !== "aktif" || !["owner", "manager", "hrd", "finance"].includes(akses.peran)) return null;

  function pilih(periode: string) {
    pilihBulan(periode);
    if (data && periode < data.aktif) setAtur(false);
  }

  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    {muat.galat ? <GalatMuat galat={muat.galat} coba={muat.muat} ulangGalatBiasa />
      : data && tampilAtur && data.pengaturan ? <PengaturanBerkah key={periode}
        data={data} pengaturan={data.pengaturan} pilihBulan={pilih}
        kembali={() => { pilihBulan(data.aktif); setAtur(false); }}
        segarkan={muat.segarkan} menyegarkan={muat.menyegarkan} />
      : data && periode < data.aktif ? <RiwayatBerkah key={periode}
        data={data} bulan={periode} pilihBulan={pilih} menyegarkan={muat.menyegarkan} />
      : data ? <DaftarBerkah key={periode} data={data} bulan={periode} pilihBulan={pilih}
        menyegarkan={muat.menyegarkan} bukaPengaturan={bolehUbah && periode === data.aktif ? () => setAtur(true) : undefined} />
      : <PesanInduk menunggu>Memuat Seblak Berkah…</PesanInduk>}
  </section>;
}
