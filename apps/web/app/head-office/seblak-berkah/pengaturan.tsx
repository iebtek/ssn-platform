"use client";

import { useState } from "react";
import { Switch } from "@ssn/ui/components/switch";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import { formatNumber, parseNonNegativeNumber } from "@ssn/domain";
import { type AplikasiBerkah, type JumlahVoucherBerkah, dompetBerkah, tanggalVoucherBerkah } from "../../../../../packages/domain/src/hrd/seblak-berkah";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { Isian, KembaliInduk, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { judulHalaman, TabelCK } from "../../central-kitchen/_bersama/tabel";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { AksesKomponenGajiDitolak } from "../komponen-gaji/muat-panel";
import { simpanBerkah, type DataBerkah, type OutletBerkah, type PengaturanBerkah as Aturan } from "./data";
import { namaBulan, namaOutlet, PilihanBulan } from "./tampilan";

const aplikasiOpsi = Object.keys(dompetBerkah).map((value) => ({ value, label: value }));

export function selOutlet(outlet: OutletBerkah, terkunci: boolean, ubah?: (nilai: Partial<OutletBerkah>) => void) {
  const nama = namaOutlet(outlet);
  return [
    nama,
    <Switch key="dapat" aria-label={"Dapat Seblak Berkah " + nama} checked={outlet.dapat}
      disabled={terkunci} onCheckedChange={(dapat) => ubah?.(dapat ? { dapat } : { dapat, bonus: false })} />,
    <Switch key="bonus" aria-label={"Bonus checkpoint " + nama} checked={outlet.bonus}
      disabled={terkunci || !outlet.dapat} onCheckedChange={(bonus) => ubah?.({ bonus })} />,
    outlet.dapat ? ubah ? <Pilihan key="aplikasi" label={"Aplikasi " + nama} value={outlet.aplikasi ?? ""}
      placeholder="Pilih aplikasi" opsi={aplikasiOpsi} disabled={terkunci}
      ubah={(aplikasi) => ubah({ aplikasi: aplikasi as AplikasiBerkah })} /> : outlet.aplikasi ?? "—" : "—",
    outlet.dapat && outlet.aplikasi ? dompetBerkah[outlet.aplikasi] : "—",
  ];
}

export const kolomOutlet = ["Outlet", "Dapat Seblak Berkah", "Bonus checkpoint", "Aplikasi", "E-wallet"];

type DrafPengaturan = {
  awal: Aturan;
  outletAwal: OutletBerkah[];
  jumlah?: JumlahVoucherBerkah;
  nominal?: string;
  outlet: Record<string, Partial<OutletBerkah>>;
};

export function PengaturanBerkah({ aktif, data, pengaturan, pilihBulan, kembali, segarkan, menyegarkan, gagalMuat, cabutAkses }: {
  aktif: boolean; data: DataBerkah; pengaturan: Aturan; pilihBulan: (bulan: string) => void;
  kembali: () => void; segarkan: () => void; menyegarkan: boolean; gagalMuat: boolean;
  cabutAkses: (galat: AksesKomponenGajiDitolak) => void;
}) {
  const [draf, setDraf] = useState<DrafPengaturan>();
  const [halaman, setHalaman] = useState(1);
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState<{ teks: string; gagal?: boolean }>();
  const konfirmasi = useBatalUbah();

  function ubahDraf(ubah: (lama: DrafPengaturan) => DrafPengaturan) {
    setDraf((lama) => ubah(lama ?? { awal: pengaturan, outletAwal: data.outlet, outlet: {} }));
  }

  const awal = draf?.awal ?? pengaturan;
  const outletAwal = draf?.outletAwal ?? data.outlet;
  const jumlahTampil = draf?.jumlah ?? awal.jumlah_voucher;
  const bulan = pengaturan.bulan;
  const depan = bulan > data.aktif;
  const jadwal = data.voucher;
  const jumatKeempat = tanggalVoucherBerkah(bulan, 2);
  const pengaturanPertama = !data.outlet_diatur;
  const masihAda = pengaturanPertama || depan || jadwal.some((v) => v.tanggal > data.hari)
    || (jadwal.length === 1 && jumatKeempat > data.hari);
  const terkunci2 = !pengaturanPertama && jadwal.some((v) => v.voucher === 2 && v.tanggal <= data.hari);
  const blokir = sibuk || menyegarkan || gagalMuat || !masihAda;
  const konflik = !!draf && awal.revisi !== pengaturan.revisi;
  const pesanKonflik = konflik && !menyegarkan && !gagalMuat;
  const nominalTampil = draf?.nominal ?? formatNumber(awal.nominal);
  const outletTampil = outletAwal.map((o) => ({ ...o, ...draf?.outlet[o.id] }));
  const berubah = jumlahTampil !== awal.jumlah_voucher
    || parseNonNegativeNumber(nominalTampil) !== awal.nominal
    || outletTampil.some((o, i) => {
      const asal = outletAwal[i];
      return o.dapat !== asal.dapat || o.bonus !== asal.bonus || (o.dapat && o.aplikasi !== asal.aplikasi);
    });

  const bolehSimpan = pengaturanPertama ? outletTampil.length > 0 : berubah;

  function pergi(aksi: () => void) {
    if (!sibuk) konfirmasi.batal(berubah, aksi);
  }

  async function simpan() {
    if (!aktif || blokir || konflik || !bolehSimpan) return;
    const nilai = parseNonNegativeNumber(nominalTampil);
    if (!nilai || !Number.isInteger(nilai) || nilai > 2_147_483_647) {
      setPesan({ teks: "Isi nominal rupiah bulat yang lebih besar dari nol.", gagal: true });
      return;
    }
    setSibuk(true);
    setPesan(undefined);
    try {
      await simpanBerkah({ ...awal, nominal: nilai, jumlah_voucher: jumlahTampil }, outletTampil);
      setDraf(undefined);
      setPesan({ teks: "Pengaturan Seblak Berkah tersimpan." });
      segarkan();
    } catch (e) {
      if (e instanceof AksesKomponenGajiDitolak) cabutAkses(e);
      else setPesan({ teks: e instanceof Error ? e.message : "Pengaturan belum tersimpan.", gagal: true });
    } finally {
      setSibuk(false);
    }
  }

  return <>
    <KembaliInduk judul="Seblak Berkah" href="/head-office/komponen-gaji/?tab=seblak-berkah" kembali={() => pergi(kembali)} />
    <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
      <h2 className={judulHalaman}>Pengaturan Seblak Berkah</h2>
      <div className="flex min-w-0 flex-wrap gap-2">
        <PilihanBulan data={data} bulan={bulan} pilih={(nilai) => pergi(() => pilihBulan(nilai))} disabled={sibuk || menyegarkan} />
      </div>
    </div>
    {depan && <PesanInduk>
      {pengaturan.salin_dari && <>Disalin dari {namaBulan(pengaturan.salin_dari)}. </>}
      Berlaku mulai {formatTanggal(bulan)}.
    </PesanInduk>}
    {pengaturanPertama && <PesanInduk menunggu>Simpan pengaturan Outlet untuk mulai menghitung kelayakan voucher.</PesanInduk>}
    {pesanKonflik ? <PesanInduk gagal>Pengaturan sudah berubah. Gunakan Batal untuk melihat data terbaru.</PesanInduk>
      : pesan && !gagalMuat && <PesanInduk gagal={pesan.gagal}>{pesan.teks}</PesanInduk>}
    <section className="min-w-0 space-y-3 rounded-lg border bg-card p-4">
      <h2 className="font-semibold">Umum</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Isian label="Nominal per voucher"><InputAngka aria-label="Nominal per voucher" value={nominalTampil ? "Rp" + nominalTampil : ""}
          uang desimal={0} disabled={blokir} ubah={(nominal) => ubahDraf((lama) => ({ ...lama, nominal }))} /></Isian>
        <div className="min-w-0 space-y-2">
          <Isian label="Voucher per bulan">
            <ToggleGroup type="single" variant="outline" className="w-fit!" value={String(jumlahTampil)} aria-label="Voucher per bulan"
              disabled={blokir || terkunci2} onValueChange={(nilai) => {
                if (nilai === "1" || nilai === "2") {
                  const jumlah = nilai === "1" ? 1 : 2;
                  ubahDraf((lama) => ({ ...lama, jumlah }));
                }
              }}>
              <ToggleGroupItem value="1" aria-label="1 voucher">1</ToggleGroupItem>
              <ToggleGroupItem value="2" aria-label="2 voucher" disabled={!pengaturanPertama && jumatKeempat <= data.hari}>2</ToggleGroupItem>
            </ToggleGroup>
          </Isian>
          <p className="text-sm text-muted-foreground">
            {jumlahTampil === 1 ? "Jumat ke-2" : "Jumat ke-2 dan ke-4"}
          </p>
        </div>
      </div>
    </section>
    <section className="grid min-w-0 gap-4">
      <h2 className="font-semibold">Per Outlet · {namaBulan(bulan)}</h2>
      <TabelCK judul="Pengaturan per Outlet" kolom={kolomOutlet} toolbar={null} page={halaman} setPage={setHalaman}
        menyegarkan={menyegarkan} rows={outletTampil.map((o) => ({
          id: o.id, sel: selOutlet(o, blokir, (nilai) => ubahDraf((lama) => ({
            ...lama, outlet: { ...lama.outlet, [o.id]: { ...lama.outlet[o.id], ...nilai } },
          }))),
        }))} />
      <p className="text-sm text-muted-foreground">Bonus checkpoint hanya dapat menyala saat Outlet menerima Seblak Berkah.</p>
    </section>
    <section className="space-y-2 rounded-lg border bg-card p-4">
      <h2 className="font-semibold">Aturan kelayakan</h2>
      <ul className="list-inside list-disc space-y-1 text-sm">
        <li>Outlet menerima Seblak Berkah.</li>
        <li>Karyawan masih tercatat dan berstatus Tampil.</li>
        <li>Masa kerja minimal 14 hari pada tanggal voucher.</li>
        <li>Review voucher sebelumnya tidak ditandai Belum.</li>
        <li>Alpa dapat menghanguskan hingga dua voucher per bulan.</li>
      </ul>
    </section>
    {aktif && masihAda && <BilahAksi ringkasan={<p className="text-sm text-muted-foreground">
      {depan ? "Berlaku mulai " + formatTanggal(bulan) : pengaturanPertama ? "Berlaku untuk voucher bulan ini" : "Berlaku untuk voucher berikutnya"}
    </p>} sekunder={[{ aksi: "batal", label: "Batal", disabled: sibuk, jalankan: () => pergi(kembali) }]}
      utama={<TombolAksi aksi="simpan" utama disabled={blokir || konflik || !bolehSimpan} onClick={() => void simpan()}>Simpan</TombolAksi>} />}
    {aktif && konfirmasi.dialog}
  </>;
}
