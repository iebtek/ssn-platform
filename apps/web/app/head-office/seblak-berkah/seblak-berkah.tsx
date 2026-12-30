"use client";

import { Activity, useCallback, useRef, useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { Settings } from "lucide-react";
import { formatNamaOrang, formatRupiah } from "@ssn/domain";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { ikonAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { formHalaman, judulHalaman, TabelCK } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { Input } from "../../gaya/b/_ui/input";
import { bolehKelolaSeblakBerkah } from "../../gaya/workspaces";
import { useAkses } from "../../masuk/sesi";
import { useMuatPanel } from "../komponen-gaji/muat-panel";
import { bacaBerkah, siapkanBerkah, type DataBerkah, type Hasil } from "./data";
import { alpaVoucher, DialogAlpa, DialogReview } from "./koreksi";
import { PengaturanBerkah } from "./pengaturan";
import { RiwayatBerkah } from "./riwayat";
import { LabelBerkah, labelKelayakan, namaOutlet, PilihanBulan, varianStatusBerkah } from "./tampilan";

const filterStatus = ["Layak", "Hangus", "Tidak layak", "Perlu dicek"];

function DaftarBerkah({ aktif, data, bulan, pilihBulan, menyegarkan, bukaPengaturan, bolehKoreksi, bolehReview, segarkan }: {
  aktif: boolean; data: DataBerkah; bulan: string; pilihBulan: (bulan: string) => void; menyegarkan: boolean; bukaPengaturan?: () => void;
  bolehKoreksi: boolean; bolehReview: boolean; segarkan: () => void;
}) {
  const [voucher, setVoucher] = useState<number>();
  const [kata, setKata] = useState("");
  const [outlet, setOutlet] = useState<string[]>([]);
  const [status, setStatus] = useState<string[]>([]);
  const [halaman, setHalaman] = useState(1);
  const [dialog, setDialog] = useState<{ hasil: Hasil; jenis: "alpa" | "review" }>();
  const [pesan, setPesan] = useState("");

  function selesai(teks: string) {
    setDialog(undefined);
    setPesan(teks);
    segarkan();
  }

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
        <h2 className={judulHalaman}>Seblak Berkah</h2>
        {dipilih && <p className="text-sm text-muted-foreground">
          Voucher {dipilih.voucher} · {formatTanggal(dipilih.tanggal)} · {formatRupiah(dipilih.nominal)} per voucher
        </p>}
      </div>
      <div className="flex min-w-0 flex-wrap gap-2">
        <PilihanBulan data={data} bulan={bulan} pilih={pilihBulan} disabled={menyegarkan} />
        {bukaPengaturan && <Button variant="outline" onClick={bukaPengaturan}><Settings />Pengaturan</Button>}
      </div>
    </div>
    {pesan && <PesanInduk>{pesan}</PesanInduk>}
    {!data.outlet_diatur && <PesanInduk menunggu>Outlet untuk Seblak Berkah bulan ini belum diatur.</PesanInduk>}
    <TabelCK judul="Seblak Berkah" kolom={["Nama", "Outlet", "Alpa", "E-wallet", "Status"]}
      kolomAngka={["Alpa"]} aksi={bolehKoreksi || bolehReview} page={halaman} setPage={setHalaman} menyegarkan={menyegarkan}
      kosong={{
        judul: "Belum ada penerima Seblak Berkah",
        catatan: data.outlet_diatur
          ? "Daftar karyawan pada voucher ini akan muncul di sini."
          : "Atur Outlet terlebih dahulu lewat Pengaturan.",
        reset: !!(kata || outlet.length || status.length) && (() => {
          setKata("");
          setOutlet([]);
          setStatus([]);
          setHalaman(1);
        }),
      }}
      rows={baris.map((h) => ({
        id: h.karyawan_id,
        sel: [
          <TeksSel key="nama" bukaSaatDiketuk className="font-medium max-sm:max-w-24">{formatNamaOrang(h.nama)}</TeksSel>,
          nama.get(h.outlet_id) ?? h.outlet_id,
          h.kejadian.filter((a) => a.jendela === "ini" && a.status === "alpa").length,
          h.dompet ?? "—",
          <LabelBerkah key="status" hasil={h} />,
        ],
        aksi: !menyegarkan && <AksiBaris nama={h.nama} jumlahMaks={2} tindakan={
          bolehReview && h.dibayar_pada ? [{ nama: "Catat review", ikon: ikonAksi.ubah, jalankan: () => {
            setPesan(""); setDialog({ hasil: h, jenis: "review" });
          } }] : bolehKoreksi && h.status !== "outlet" && !h.dibayar_pada && alpaVoucher(h).length ? [{ nama: h.status === "perlu_dicek" ? "Periksa alpa" : "Batalkan alpa",
            ikon: ikonAksi.batal, jalankan: () => { setPesan(""); setDialog({ hasil: h, jenis: "alpa" }); },
          }] : []
        } />,
      }))}
      cari={<Input type="search" aria-label="Cari nama" placeholder="Cari nama" value={kata}
        onChange={(e) => { setKata(e.target.value); setHalaman(1); }} />}
      toolbar={<>
        <ProductFilter label="Outlet" values={[...nama.values()]} selected={outlet}
          onChange={(v) => { setOutlet(v); setHalaman(1); }} />
        <ProductFilter label="Status" varianStatus={varianStatusBerkah} values={filterStatus} selected={status}
          onChange={(v) => { setStatus(v); setHalaman(1); }} />
        {dipilih && data.voucher.length > 1 && <Pilihan label="Voucher" className="w-fit" value={String(dipilih.voucher)}
          opsi={data.voucher.map((v) => ({ value: String(v.voucher), label: "Voucher " + v.voucher }))}
          ubah={(nilai) => { setVoucher(Number(nilai)); setHalaman(1); }} />}
      </>} />
    {aktif && dialog?.jenis === "alpa" && <DialogAlpa bulan={bulan} hasil={dialog.hasil} data={data}
      tutup={() => setDialog(undefined)} selesai={selesai} />}
    {aktif && dialog?.jenis === "review" && <DialogReview hasil={dialog.hasil}
      tutup={() => setDialog(undefined)} selesai={selesai} />}
  </>;
}

export function SeblakBerkah({ aktif }: { aktif: boolean }) {
  const akses = useAkses();
  const [bulan, pilihBulan] = useState<string>();
  const [atur, setAtur] = useState(false);
  const siapkanBulan = useRef<string>(undefined);
  const bolehUbah = akses.status === "aktif" && bolehKelolaSeblakBerkah(akses.peran);
  const bolehKoreksi = akses.status === "aktif" && (akses.peran === "hrd" || akses.peran === "owner");
  const ambil = useCallback(async () => {
    const data = await bacaBerkah(bulan);
    const periode = bulan ?? data.aktif;
    if (siapkanBulan.current !== periode) return data;
    siapkanBulan.current = undefined;
    if (periode < data.aktif || data.pengaturan) return data;
    await siapkanBerkah(periode);
    return bacaBerkah(periode);
  }, [bulan]);
  const muat = useMuatPanel(aktif && bolehUbah, ambil, bulan);
  const data = muat.data;
  const periode = bulan ?? data?.aktif ?? "";
  const tampilAtur = !!data && periode >= data.aktif && (atur || periode > data.aktif);
  if (!bolehUbah) return null;

  function pilih(periode: string) {
    if (data && periode > data.aktif) siapkanBulan.current = periode;
    pilihBulan(periode);
    if (data && periode < data.aktif) setAtur(false);
  }

  function bukaPengaturan() {
    setAtur(true);
    if (!data?.pengaturan) siapkanBulan.current = periode;
    muat.segarkan();
  }

  function cobaLagi() {
    if (muat.aksesDitolak) {
      siapkanBulan.current = undefined;
      pilihBulan(undefined);
      setAtur(false);
    } else if (atur || bulan) siapkanBulan.current = periode;
    muat.segarkan();
  }

  const kelas = tampilAtur && data?.pengaturan
    ? formHalaman + " min-w-0" : "flex min-h-0 min-w-0 flex-1 flex-col gap-4";
  return <Activity mode={aktif ? "visible" : "hidden"}><section className={kelas}>
    {muat.galat && <PesanInduk gagal>
      {muat.galat}<Button type="button" variant="link" onClick={cobaLagi}>Coba lagi</Button>
    </PesanInduk>}
    {data && tampilAtur && data.pengaturan ? <PengaturanBerkah key={periode} aktif={aktif}
        data={data} pengaturan={data.pengaturan} pilihBulan={pilih}
        kembali={() => { pilihBulan(data.aktif); setAtur(false); }}
        segarkan={muat.segarkan} menyegarkan={muat.menyegarkan} gagalMuat={!!muat.galat} cabutAkses={muat.cabutAkses} />
      : data && periode < data.aktif ? <RiwayatBerkah key={periode}
        data={data} bulan={periode} pilihBulan={pilih} menyegarkan={muat.menyegarkan} />
      : data ? <DaftarBerkah key={periode} aktif={aktif} data={data} bulan={periode} pilihBulan={pilih}
        menyegarkan={muat.menyegarkan || !!muat.galat} segarkan={muat.segarkan} bolehKoreksi={bolehKoreksi && periode === data.aktif}
        bolehReview={periode === data.aktif} bukaPengaturan={periode === data.aktif && !muat.galat ? bukaPengaturan : undefined} />
      : !muat.galat && <PesanInduk menunggu>Memuat Seblak Berkah…</PesanInduk>}
  </section></Activity>;
}
