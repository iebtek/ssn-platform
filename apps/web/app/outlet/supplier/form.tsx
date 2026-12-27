"use client";

import { useCallback, useRef, useState, type FormEvent } from "react";
import { pesanGalatCK } from "@ssn/db";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import { kategoriWalletBawaan, labelTermin, terminSupplier } from "../../../../../packages/domain/src/termin-supplier";
import { Card } from "../../gaya/b/_ui/card";
import { useJejakDetail } from "../../_kerangka/workspace-shell";
import { AngkaBilah } from "../../central-kitchen/_bersama/angka-bilah";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { identitas, Isian, kartu, KembaliInduk, nilai, periksaForm, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { KartuCatatan } from "../../central-kitchen/_bersama/kartu-catatan";
import { formHalaman } from "../../central-kitchen/_bersama/kelas-tabel";
import { KepalaDetail } from "../../central-kitchen/_bersama/kepala-detail";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { IsianUmumSupplier } from "../../central-kitchen/supplier/data-umum";
import { MetodeSupplier, metodeGandaBaru, pesanMetodeGanda, pesanMetodeUsang, type Metode, type RincianMetode } from "../../central-kitchen/supplier/metode";
import { kategoriSupplierOutlet, rincianMetodeOutlet, simpanSupplierOutlet, type SupplierOutlet } from "./data";

const alamat = "/outlet/supplier/";
const rincianKosong: RincianMetode = { revisi: 0, metode: [], riwayat: [] };
const pesanTelepon = pesanGalatCK({ message: "TELEPON_WAJIB" });

function useRincian(id?: string) {
  return useMuatDaftar(useCallback(
    () => id ? rincianMetodeOutlet(id) : Promise.resolve(rincianKosong), [id],
  ));
}

function MetodeBaca({ id }: { id: string }) {
  const rincian = useRincian(id);
  if (rincian.galat) return <GalatMuat galat={rincian.galat} coba={rincian.muat} ulangGalatBiasa />;
  if (!rincian.data) return <PesanInduk menunggu>Memuat metode bayar…</PesanInduk>;
  return <MetodeSupplier data={rincian.data.metode} riwayat={rincian.data.riwayat} siap boleh={false} sibuk={false}
    ubah={() => {}} />;
}

export function DetailSupplierOutlet({ supplier: s, bolehUbah, kembali, ubah, hapus }: {
  supplier: SupplierOutlet;
  bolehUbah: boolean;
  kembali: () => void;
  ubah: () => void;
  hapus?: () => void;
}) {
  useJejakDetail(s.nama, kembali);
  const isian = [["Nama supplier", s.nama], ["Kota", s.kota], ["Telepon", s.telepon], ["Alamat", s.alamat],
    ["Termin pembayaran", s.termin_hari === null ? null : labelTermin(s.termin_hari)],
    ["Metode bayar", s.ada_metode_bayar === null ? null : s.ada_metode_bayar ? "Terisi" : "Belum diisi"]];
  if (bolehUbah) isian.push(["Kategori Wallet", s.kategori_wallet ?? kategoriWalletBawaan]);
  return <section className={formHalaman}>
    <KepalaDetail judul="Supplier" status={s.status === "aktif" ? "Aktif" : "Nonaktif"} identitas={s.nama}
      kembali={<KembaliInduk judul="Supplier" href={alamat} kembali={kembali} />} />
    <Card className={kartu}>
      <dl className={identitas}>
        {isian.map(([label, isi]) => <div key={label}>
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="wrap-anywhere">{isi || "—"}</dd>
        </div>)}
      </dl>
    </Card>
    {bolehUbah && <MetodeBaca id={s.id} />}
    <KartuCatatan judul="Keterangan" bacaSaja value={s.keterangan ?? ""} />
    {bolehUbah && <BilahAksi ringkasan={<AngkaBilah label="Data supplier" />}
      sekunder={[!!hapus && { aksi: "hapus", label: "Hapus", merusak: true, jalankan: hapus }]}
      utama={<TombolAksi aksi="ubah" utama onClick={ubah}>Ubah</TombolAksi>} />}
  </section>;
}

export function FormSupplierOutlet({ awal, kembali, selesai, hapus, hapusSibuk }: {
  awal: SupplierOutlet | null;
  kembali: () => void;
  selesai: (pesan: string) => void;
  hapus?: () => void;
  hapusSibuk: boolean;
}) {
  const form = useRef<HTMLFormElement>(null);
  const mengirim = useRef(false);
  const { batal, dialog } = useBatalUbah();
  const [aktif, aturAktif] = useState(awal?.status !== "nonaktif");
  const [termin, aturTermin] = useState(awal?.termin_hari ?? 1);
  const [kategori, aturKategori] = useState("");
  const [metode, aturMetode] = useState<Metode[]>();
  const [dasar, aturDasar] = useState<RincianMetode>();
  const [sibuk, aturSibuk] = useState(false);
  const [galat, aturGalat] = useState("");
  const [galatTelepon, aturGalatTelepon] = useState("");
  const rincian = useRincian(awal?.id);
  const daftarKategori = useMuatDaftar(kategoriSupplierOutlet);
  const pilihan = (daftarKategori.data ?? []).map(({ id, nama }) => ({ value: id, label: nama }));
  const namaKategori = awal?.kategori_wallet ?? kategoriWalletBawaan;
  const cocok = pilihan.filter(({ label }) => label === namaKategori);
  const kategoriAwal = awal?.kategori_wallet_id ?? (cocok.length === 1 ? cocok[0].value : "");
  const idKategori = kategori || kategoriAwal;
  if (!pilihan.some(({ value }) => value === kategoriAwal)) pilihan.unshift({ value: kategoriAwal, label: namaKategori });

  function keluar() {
    if (!form.current || mengirim.current || hapusSibuk) return;
    const f = new FormData(form.current);
    const isian = ["nama", "telepon", "kota", "alamat", "keterangan"] as const;
    batal(isian.some((k) => String(f.get(k) ?? "") !== (awal?.[k] ?? ""))
      || aktif !== (awal?.status !== "nonaktif") || termin !== (awal?.termin_hari ?? 1)
      || idKategori !== kategoriAwal || (!!metode && JSON.stringify(metode) !== JSON.stringify(dasar?.metode)), kembali);
  }

  useJejakDetail(awal?.nama ?? "Buat supplier", keluar);

  async function simpan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (mengirim.current || hapusSibuk) return;
    const f = new FormData(e.currentTarget);
    const telepon = nilai(f, "telepon");
    const pesan = periksaForm(e.currentTarget) || (!nilai(f, "nama") ? "Nama supplier wajib diisi." : "");
    aturGalat(pesan);
    aturGalatTelepon("");
    if (pesan) return;
    if (!telepon) {
      aturGalatTelepon(pesanTelepon);
      e.currentTarget.querySelector<HTMLInputElement>("[name=telepon]")?.focus();
      return;
    }
    if (metode && metodeGandaBaru(metode, dasar?.metode ?? [])) {
      aturGalat(pesanMetodeGanda);
      return;
    }
    mengirim.current = true;
    aturSibuk(true);
    try {
      await simpanSupplierOutlet({
        id: awal?.id, nama: nilai(f, "nama"), telepon, kota: nilai(f, "kota"),
        alamat: nilai(f, "alamat"), keterangan: nilai(f, "keterangan"), status: aktif ? "aktif" : "nonaktif",
        termin_hari: termin,
        ...(daftarKategori.data?.some((p) => p.id === idKategori) && { kategori_wallet_id: idKategori }),
        ...(metode && { metode_bayar: metode, revisi_metode_bayar: dasar?.revisi ?? 0 }),
      });
      selesai("Supplier tersimpan.");
    } catch (error) {
      const pesan = error instanceof Error ? error.message : "Supplier belum berhasil disimpan.";
      if (pesan === pesanTelepon) aturGalatTelepon(pesan);
      else aturGalat(pesan);
    } finally {
      mengirim.current = false;
      aturSibuk(false);
    }
  }

  return <section className={formHalaman}>
    <KepalaDetail judul="Supplier" status={aktif ? "Aktif" : "Nonaktif"} identitas={awal?.nama ?? "Data baru"}
      kembali={<KembaliInduk judul="Supplier" href={alamat} kembali={keluar} />} />
    {galat === pesanMetodeUsang ? <GalatMuat galat={galat} ulangGalatBiasa coba={() => {
      aturMetode(undefined);
      aturDasar(undefined);
      aturGalat("");
      rincian.muat();
    }} /> : galat && <PesanInduk gagal>{galat}</PesanInduk>}
    <form ref={form} noValidate onSubmit={simpan} className="flex flex-1 flex-col gap-4">
      <Card className={kartu}>
        <h2 className="text-base font-semibold">{awal ? "Ubah" : "Buat"} supplier</h2>
        <IsianUmumSupplier awal={awal} galatTelepon={galatTelepon} saatIsiTelepon={() => aturGalatTelepon("")} ubahStatus={aturAktif}>
          <div className="grid gap-2">
            <span id="termin-supplier" className="text-sm font-medium">Termin pembayaran</span>
            <ToggleGroup type="single" variant="outline" size="sm" aria-labelledby="termin-supplier"
              value={String(termin)} onValueChange={(value) => { if (value) aturTermin(Number(value)); }} disabled={sibuk}>
              {terminSupplier.map((hari) => <ToggleGroupItem key={hari} value={String(hari)}>{labelTermin(hari)}</ToggleGroupItem>)}
            </ToggleGroup>
          </div>
          <Isian label="Kategori Wallet">
            <Pilihan label="Kategori Wallet" value={idKategori} opsi={pilihan}
              disabled={sibuk || !daftarKategori.data} ubah={(id) => {
                if (daftarKategori.data?.some((p) => p.id === id)) aturKategori(id);
              }} />
          </Isian>
          {daftarKategori.galat && <GalatMuat galat="Kategori Wallet belum bisa dimuat." coba={daftarKategori.muat} ulangGalatBiasa />}
        </IsianUmumSupplier>
      </Card>
      {rincian.galat && <GalatMuat galat="Metode bayar belum bisa dimuat." coba={rincian.muat} ulangGalatBiasa />}
      <MetodeSupplier data={metode ?? rincian.data?.metode ?? []} riwayat={rincian.data?.riwayat ?? []}
        siap={!awal || !!rincian.data} boleh sibuk={sibuk} ubah={(baru) => {
          if (!metode) aturDasar(rincian.data ?? rincianKosong);
          aturMetode(baru);
        }} />
      <KartuCatatan judul="Keterangan *" name="keterangan" placeholder="Contoh: Tambahkan keterangan supplier…" defaultValue={awal?.keterangan ?? ""} />
      <BilahAksi ringkasan={<AngkaBilah label="Data supplier" />}
        sekunder={[
          !!hapus && { aksi: "hapus", label: "Hapus", merusak: true, jalankan: hapus, disabled: sibuk || hapusSibuk },
          { aksi: "batal", label: "Batal", jalankan: keluar, disabled: sibuk || hapusSibuk },
        ]}
        utama={<TombolAksi aksi="simpan" utama disabled={sibuk || hapusSibuk}>Simpan</TombolAksi>} />
    </form>
    {dialog}
  </section>;
}
