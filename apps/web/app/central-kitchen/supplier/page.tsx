"use client";

import { BilahAksi } from "../_bersama/bilah-aksi";
import { AngkaBilah } from "../_bersama/angka-bilah";
import { useCallback, useState, type FormEvent } from "react";
import { jalankanCK, pesanGalatCK } from "@ssn/db";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { KartuCatatan, latarIsian } from "../_bersama/kartu-catatan";
import { Card } from "../../gaya/b/_ui/card";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import { Button } from "@ssn/ui/components/button";
import { kategoriWalletBawaan, labelTermin, terminSupplier } from "../../../../../packages/domain/src/termin-supplier";
import { rpcPembayaran } from "../../_finance/rpc";
import { Pilihan } from "../_bersama/pilihan";
import { MetodeSupplier, metodeGandaBaru, pesanMetodeGanda, pesanMetodeUsang, type Metode, type RincianMetode } from "./metode";
import { GalatMuat, useMuatDaftar } from "../_bersama/muat";
import { KepalaDetail } from "../_bersama/kepala-detail";
import { formHalaman } from "../_bersama/kelas-tabel";
import { TombolAksi } from "../_bersama/tombol-aksi";
import { Input } from "../../gaya/b/_ui/input";
import { useAkses } from "../../masuk/sesi";
import {
  DaftarInduk,
  IsiPemakaian,
  galat,
  KembaliInduk,
  PesanInduk,
  periksaForm,
  identitas,
  Isian,
  kartu,
  nilai,
  StatusInduk,
  useDaftar,
  referensi,
  type Status,
} from "../_bersama/induk";

import { supplierCK } from "../_bersama/master-ck";
import { DialogHapus } from "../_bersama/dialog-konfirmasi";

const ambil = supplierCK;
type Supplier = Awaited<ReturnType<typeof ambil>>[number] & {
  termin_hari?: number; kategori_wallet?: string; kategori_wallet_id?: string | null; ada_metode_bayar?: boolean;
};
const muatKategoriWallet = () => rpcPembayaran<{ id: string; nama: string }[]>("fin_pilihan_kategori_wallet");
const opsiTermin = terminSupplier.map((hari) => ({ label: labelTermin(hari), value: String(hari) }));

export default function Page() {
  const akses = useAkses(),
    daftar = useDaftar(ambil, "supplier");
  const [aktif, setAktif] = useState(true);
  const [edit, setEdit] = useState<Supplier | null>(),
    [sibuk, setSibuk] = useState(false);
  const [error, setError] = useState(""),
    [tel, setTel] = useState(""),
    [pesan, setPesan] = useState("");
  const [hapus, setHapus] = useState(false);
  const [hapusError, setHapusError] = useState("");
  const [hapusPemakaian, setHapusPemakaian] = useState<ReturnType<typeof referensi>>(null);
  const bolehAtur = akses.status === "aktif" && ["owner", "manager", "purchasing"].includes(akses.peran);
  const [metodeKosong, aturMetodeKosong] = useState(false);
  const [termin, aturTermin] = useState(1);
  const [kategori, aturKategori] = useState("");
  const [metode, aturMetode] = useState<Metode[]>();
  const [dasarMetode, aturDasarMetode] = useState<RincianMetode>();
  const id = bolehAtur ? edit?.id : undefined;
  const muatMetode = useCallback(() => id
    ? rpcPembayaran<RincianMetode>("ck_rincian_metode_supplier", { supplier: id })
    : Promise.resolve({ revisi: 0, metode: [], riwayat: [] }), [id]);
  const rincian = useMuatDaftar(muatMetode);
  const muatKategori = useCallback(() => bolehAtur && edit !== undefined ? muatKategoriWallet() : Promise.resolve([]),
    [bolehAtur, edit]);
  const daftarKategori = useMuatDaftar(muatKategori);
  const pilihanKategori = daftarKategori.data ?? [];
  const namaKategori = edit?.kategori_wallet ?? kategoriWalletBawaan;
  const kandidatNama = pilihanKategori.filter((pilihan) => pilihan.nama === namaKategori);
  const kategoriTersimpan = edit?.kategori_wallet_id ?? (kandidatNama.length === 1 ? kandidatNama[0].id : "");
  const idKategori = kategori || kategoriTersimpan;
  const kategoriWallet = pilihanKategori.map(({ id, nama }) => ({ value: id, label: nama }));
  if (!kategoriWallet.some(({ value }) => value === kategoriTersimpan))
    kategoriWallet.unshift({ value: kategoriTersimpan, label: namaKategori });
  async function simpan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sibuk) return;
    const f = new FormData(e.currentTarget),
      telepon = nilai(f, "telepon");
    const masalah = periksaForm(e.currentTarget);
    if (masalah) {
      setError(masalah);
      return;
    }
    if (!telepon) {
      setError(pesanGalatCK({ message: "TELEPON_WAJIB" }));
      setTel(pesanGalatCK({ message: "TELEPON_WAJIB" }));
      e.currentTarget.querySelector<HTMLInputElement>("[name=telepon]")?.focus();
      return;
    }
    if (metode && metodeGandaBaru(metode, dasarMetode?.metode ?? [])) {
      setError(pesanMetodeGanda);
      return;
    }
    setSibuk(true);
    setError("");
    try {
      const isian = {
        id: edit?.id,
        nama: nilai(f, "nama"),
        telepon,
        kota: nilai(f, "kota"),
        alamat: nilai(f, "alamat"),
        keterangan: nilai(f, "keterangan"),
        status: nilai(f, "status") as Status,
      };
      if (bolehAtur) {
        await rpcPembayaran("ck_simpan_supplier", { ...isian, termin_hari: termin,
          ...(pilihanKategori.some((opsi) => opsi.id === idKategori)
            ? { kategori_wallet_id: idKategori } : { kategori_wallet: namaKategori }),
          ...(metode ? { metode_bayar: metode, revisi_metode_bayar: dasarMetode?.revisi ?? 0 } : {}) });
      } else await jalankanCK("ck_simpan_supplier", isian);
      setEdit(undefined);
      setPesan("Supplier tersimpan.");
      daftar.muat();
    } catch (e) {
      if (galat(e) === pesanGalatCK({ message: "TELEPON_WAJIB" })) setTel(galat(e));
      setError(galat(e));
    } finally {
      setSibuk(false);
    }
  }
  if (edit === undefined)
    return (
      <DaftarInduk
        kosong={{ judul: "Belum ada supplier", catatan: "Buat supplier pertama untuk mencatat pembelian.", tombolBuat: true }}
        resetFilterTambahan={metodeKosong && (() => aturMetodeKosong(false))}
        judul="Supplier"
        {...daftar}
        rows={(daftar.data as Supplier[] | undefined)?.filter((r) => !metodeKosong || !r.ada_metode_bayar)}
        kolom={["Nama", "Kota", "Telepon", "Termin", "Metode bayar", "Status"]}
        sel={(r) => [r.nama, r.kota || "—", r.telepon || "—", labelTermin(r.termin_hari ?? 1),
          r.ada_metode_bayar ? "Terisi" : "Belum diisi", r.status === "aktif" ? "Aktif" : "Nonaktif"]}
        filterTambahan={(resetHalaman) => <Button type="button" size="sm" variant={metodeKosong ? "secondary" : "outline"}
          aria-pressed={metodeKosong} onClick={() => { aturMetodeKosong(!metodeKosong); resetHalaman(); }}>Metode bayar kosong</Button>}
        cari={(r) => r.nama}
        edit={(r) => {
          daftar.segarkan();
          setEdit(r);
          aturTermin(r?.termin_hari ?? 1);
          aturKategori("");
          aturMetode(undefined);
          aturDasarMetode(undefined);
          setAktif(r?.status !== "nonaktif");
          setPesan("");
          setError("");
          setTel("");
        }}
        pesan={pesan}
        hapus={
          akses.status === "aktif" && ["manager", "owner"].includes(akses.peran)
            ? "ck_hapus_supplier"
            : undefined
        }
      />
    );
  return (
    <section className={formHalaman}>
      <KepalaDetail judul="Supplier" status={aktif ? "Aktif" : "Nonaktif"}
        identitas={edit?.nama ?? "Data baru"}
        kembali={<KembaliInduk judul="Supplier" kembali={() => setEdit(undefined)} />} />
      {daftar.error && <GalatMuat galat={daftar.error} coba={daftar.segarkan} />}
      {error === pesanMetodeUsang ? <GalatMuat galat={error} ulangGalatBiasa coba={() => {
        aturMetode(undefined);
        aturDasarMetode(undefined);
        setError("");
        rincian.muat();
      }} /> : error && <PesanInduk gagal>{error}</PesanInduk>}
      <form noValidate className="flex flex-1 flex-col gap-4" onSubmit={simpan}>
        <Card className={kartu}>
          <h2 className="text-base font-semibold">{edit ? "Ubah" : "Buat"} supplier</h2>
          <div className={identitas}>
            <Isian label="Nama supplier">
              <Input name="nama" defaultValue={edit?.nama} required />
            </Isian>
            <div>
              <Isian label="Telepon">
                <Input
                  name="telepon"
                  type="tel"
                  aria-required="true"
                  defaultValue={edit?.telepon ?? ""}
                  aria-invalid={!!tel}
                  aria-describedby={tel ? "galat-telepon" : undefined}
                  onChange={() => setTel("")}
                />
              </Isian>
              {tel && <p id="galat-telepon">{tel}</p>}
            </div>
            <Isian label="Kota *">
              <Input name="kota" defaultValue={edit?.kota ?? ""} />
            </Isian>
            <StatusInduk nilai={edit?.status} onUbah={setAktif} />
            <div className="grid gap-2">
              <span id="termin-supplier" className="text-sm font-medium">Termin pembayaran</span>
              <ToggleGroup type="single" variant="outline" size="sm" aria-labelledby="termin-supplier"
                value={String(termin)} onValueChange={(v) => { if (v) aturTermin(Number(v)); }} disabled={!bolehAtur || sibuk}>
                {opsiTermin.map(({ label, value }) => <ToggleGroupItem key={value} value={value}>{label}</ToggleGroupItem>)}
              </ToggleGroup>
            </div>
            <Isian label="Kategori Wallet"><Pilihan label="Kategori Wallet" value={idKategori} ubah={(id) => {
              if (pilihanKategori.some((pilihan) => pilihan.id === id)) aturKategori(id);
            }}
              opsi={kategoriWallet}
              disabled={!bolehAtur || sibuk} /></Isian>
          </div>
          <Isian label="Alamat *">
            <Textarea rows={2} className={latarIsian} name="alamat" defaultValue={edit?.alamat ?? ""} />
          </Isian>
          <p className="text-sm text-muted-foreground">* opsional</p>
        </Card>
        {bolehAtur && <>
          {rincian.galat && <GalatMuat galat="Metode bayar belum bisa dimuat." coba={rincian.segarkan} ulangGalatBiasa />}
          <MetodeSupplier data={metode ?? rincian.data?.metode ?? []} ubah={(nilai) => {
            if (!metode) aturDasarMetode(rincian.data);
            aturMetode(nilai);
          }}
            siap={!id || !!rincian.data} riwayat={rincian.data?.riwayat ?? []} boleh sibuk={sibuk} />
        </>}
        <KartuCatatan judul="Keterangan *" name="keterangan" defaultValue={edit?.keterangan ?? ""} />
        <BilahAksi ringkasan={<AngkaBilah label="Data supplier" />}
          sekunder={[
            edit && akses.status === "aktif" && ["owner", "manager"].includes(akses.peran)
              ? { aksi: "hapus", label: "Hapus", merusak: true, jalankan: () => { setHapusError(""); setHapusPemakaian(null); setHapus(true); }, disabled: sibuk }
              : false,
            { aksi: "batal", label: "Batal", jalankan: () => setEdit(undefined), disabled: sibuk },
          ]}
          utama={<TombolAksi aksi="simpan" utama disabled={sibuk}>Simpan</TombolAksi>} />
      </form>
      {hapus && edit && <DialogHapus open nama="supplier"
        identitas={[{ label: "Nama", value: edit.nama }, { label: "Kota", value: edit.kota }]}
        deskripsi={edit.nama + " akan dihapus dari daftar dan pilihan."} sibuk={sibuk}
        tertolak={hapusPemakaian !== null}
        pesanTertolak={hapusPemakaian && <IsiPemakaian daftar={hapusPemakaian} />}
        tutup={() => setHapus(false)} konfirmasi={async () => {
          if (sibuk) return;
          setSibuk(true); setHapusError("");
          try {
            await jalankanCK("ck_hapus_supplier", { id: edit.id });
            const nama = edit.nama;
            setHapus(false); setEdit(undefined); setPesan(nama + " dihapus."); daftar.muat();
          } catch (e) {
            const dipakai = referensi(e);
            setHapusPemakaian(dipakai);
            setHapusError(dipakai ? "" : e instanceof Error ? e.message : "Supplier belum bisa dihapus.");
          } finally { setSibuk(false); }
        }}>
        {hapusError && <p role="alert">{hapusError}</p>}
      </DialogHapus>}
    </section>
  );
}
