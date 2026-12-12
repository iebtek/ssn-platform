"use client";

import { useState } from "react";
import { Switch } from "@ssn/ui/components/switch";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import { formatNumber, parseNonNegativeNumber } from "@ssn/domain";
import { type AplikasiBerkah, dompetBerkah, jumatBerkah } from "../../../../../packages/domain/src/hrd/seblak-berkah";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { Isian, KembaliInduk, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { judulHalaman, TabelCK } from "../../central-kitchen/_bersama/tabel";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { simpanBerkah, type DataBerkah, type OutletBerkah, type PengaturanBerkah as Aturan } from "./data";
import { namaBulan, namaOutlet, PilihanBulan } from "./tampilan";

const aplikasiOpsi = Object.keys(dompetBerkah).map((value) => ({ value, label: value }));
const jumat = [1, 2, 3, 4].map((n) => ({ value: String(n), label: "Jumat ke-" + n }));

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

export function PengaturanBerkah({ data, pengaturan, pilihBulan, kembali, segarkan, menyegarkan }: {
  data: DataBerkah; pengaturan: Aturan; pilihBulan: (bulan: string) => void;
  kembali: () => void; segarkan: () => void; menyegarkan: boolean;
}) {
  const [draf, setDraf] = useState<Aturan>();
  const [nominal, setNominal] = useState<string>();
  const [outlet, setOutlet] = useState<Record<string, Partial<OutletBerkah>>>({});
  const [halaman, setHalaman] = useState(1);
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState<{ teks: string; gagal?: boolean }>();
  const konfirmasi = useBatalUbah();

  const tampil = draf ?? pengaturan;
  const bulan = pengaturan.bulan;
  const depan = bulan > data.aktif;
  const jadwal = data.voucher;
  const masihAda = depan || jadwal.some((v) => v.tanggal > data.hari)
    || (jadwal.length === 1 && jumatBerkah(bulan, 4) > data.hari);
  const terkunci1 = jadwal.some((v) => v.voucher === 1 && v.tanggal <= data.hari);
  const terkunci2 = jadwal.some((v) => v.voucher === 2 && v.tanggal <= data.hari);
  const blokir = sibuk || menyegarkan || !masihAda;
  const nominalTampil = nominal ?? formatNumber(pengaturan.nominal);
  const outletTampil = data.outlet.map((o) => ({ ...o, ...outlet[o.id] }));
  const berubah = tampil.jumat1 !== pengaturan.jumat1 || tampil.jumat2 !== pengaturan.jumat2
    || parseNonNegativeNumber(nominalTampil) !== pengaturan.nominal
    || outletTampil.some((o, i) => {
      const awal = data.outlet[i];
      return o.dapat !== awal.dapat || o.bonus !== awal.bonus || (o.dapat && o.aplikasi !== awal.aplikasi);
    });

  function pergi(aksi: () => void) {
    if (!sibuk) konfirmasi.batal(berubah, aksi);
  }

  async function simpan() {
    if (blokir || !berubah) return;
    const nilai = parseNonNegativeNumber(nominalTampil);
    if (!nilai || !Number.isInteger(nilai) || nilai > 2_147_483_647) {
      setPesan({ teks: "Isi nominal rupiah bulat yang lebih besar dari nol.", gagal: true });
      return;
    }
    setSibuk(true);
    setPesan(undefined);
    try {
      await simpanBerkah({ ...tampil, nominal: nilai }, outletTampil);
      setDraf(undefined);
      setNominal(undefined);
      setOutlet({});
      setPesan({ teks: "Pengaturan Seblak Berkah tersimpan." });
      segarkan();
    } catch (e) {
      setPesan({ teks: e instanceof Error ? e.message : "Pengaturan belum tersimpan.", gagal: true });
    } finally {
      setSibuk(false);
    }
  }

  const bolehPilihJumat = (opsi: typeof jumat[number]) => jumatBerkah(bulan, Number(opsi.value)) > data.hari;

  return <>
    <KembaliInduk judul="Seblak Berkah" href="/head-office/seblak-berkah/" kembali={() => pergi(kembali)} />
    <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
      <h1 className={judulHalaman}>Pengaturan Seblak Berkah</h1>
      <div className="flex min-w-0 flex-wrap gap-2">
        <PilihanBulan data={data} bulan={bulan} pilih={(nilai) => pergi(() => pilihBulan(nilai))} disabled={sibuk || menyegarkan} />
      </div>
    </div>
    {depan && <PesanInduk>
      {pengaturan.salin_dari && <>Disalin dari {namaBulan(pengaturan.salin_dari)}. </>}
      Berlaku mulai {formatTanggal(bulan)}.
    </PesanInduk>}
    {pesan && <PesanInduk gagal={pesan.gagal}>{pesan.teks}</PesanInduk>}
    <section className="min-w-0 space-y-3 rounded-lg border bg-card p-4">
      <h2 className="font-semibold">Umum</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Isian label="Nominal per voucher"><InputAngka aria-label="Nominal per voucher" value={nominalTampil ? "Rp" + nominalTampil : ""}
          uang desimal={0} disabled={blokir} ubah={setNominal} /></Isian>
        <Isian label="Voucher per bulan">
          <ToggleGroup type="single" variant="outline" value={tampil.jumat2 === null ? "1" : "2"} aria-label="Voucher per bulan"
            disabled={blokir || terkunci2} onValueChange={(nilai) => {
              if (nilai === "1") setDraf({ ...tampil, jumat2: null });
              if (nilai === "2" && tampil.jumat2 === null && tampil.jumat1 < 4) setDraf({ ...tampil, jumat2: 4 });
            }}>
            <ToggleGroupItem value="1" aria-label="1 voucher">1</ToggleGroupItem>
            <ToggleGroupItem value="2" aria-label="2 voucher" disabled={tampil.jumat1 === 4 || (!depan && !bolehPilihJumat(jumat[3]))}>2</ToggleGroupItem>
          </ToggleGroup>
        </Isian>
        <Isian label="Voucher 1"><Pilihan label="Jumat Voucher 1" value={String(tampil.jumat1)} disabled={blokir || terkunci1}
          opsi={jumat.filter((o) => terkunci1 || (bolehPilihJumat(o) && (tampil.jumat2 === null || Number(o.value) < tampil.jumat2)))}
          ubah={(nilai) => setDraf({ ...tampil, jumat1: Number(nilai) })} /></Isian>
        {tampil.jumat2 !== null && <Isian label="Voucher 2"><Pilihan label="Jumat Voucher 2" value={String(tampil.jumat2)}
          disabled={blokir || terkunci2} opsi={jumat.filter((o) => terkunci2 || (bolehPilihJumat(o) && Number(o.value) > tampil.jumat1))}
          ubah={(nilai) => setDraf({ ...tampil, jumat2: Number(nilai) })} /></Isian>}
      </div>
    </section>
    <h2 className="font-semibold">Per Outlet · {namaBulan(bulan)}</h2>
    <TabelCK judul="Pengaturan per Outlet" kolom={kolomOutlet} toolbar={null} page={halaman} setPage={setHalaman}
      menyegarkan={menyegarkan} rows={outletTampil.map((o) => ({
        id: o.id, sel: selOutlet(o, blokir, (nilai) => setOutlet((lama) => ({ ...lama, [o.id]: { ...lama[o.id], ...nilai } }))),
      }))} />
    <p className="text-sm text-muted-foreground">Bonus checkpoint hanya dapat menyala saat Outlet menerima Seblak Berkah.</p>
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
    {masihAda && <BilahAksi ringkasan={<p className="text-sm text-muted-foreground">
      {depan ? "Berlaku mulai " + formatTanggal(bulan) : "Berlaku untuk voucher berikutnya"}
    </p>} sekunder={[{ aksi: "batal", label: "Batal", disabled: sibuk, jalankan: () => pergi(kembali) }]}
      utama={<TombolAksi aksi="simpan" utama disabled={blokir || !berubah} onClick={() => void simpan()}>Simpan</TombolAksi>} />}
    {konfirmasi.dialog}
  </>;
}
