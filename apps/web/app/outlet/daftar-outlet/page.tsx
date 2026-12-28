"use client";

import { useCallback, useEffect, useState } from "react";
import { formatNumber } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { DialogHapus } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { TabelCK, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { TombolAksi, ikonAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { useAkses } from "../../masuk/sesi";
import { rpcOutlet, type DataOutlet, type MuatanSimpanOutlet } from "../_bersama/data-outlet";
import { BadgeStatusOutlet, FormOutlet, outletBaru, varianStatusOutlet } from "./form";

const kolomLaptop = ["Nama Outlet", "Kota", "Alamat", "Lokasi", "Status"] as const;
const kolomHP = ["Nama Outlet", "Kota", "Alamat", "Lokasi", "Status"] as const;

export default function DaftarOutletPage() {
  const akses = useAkses();
  const bolehAkses = akses.status === "aktif" && ["owner", "manager"].includes(akses.peran);
  const muatDaftar = useCallback(
    () => (bolehAkses ? rpcOutlet("outlet_daftar") : Promise.resolve([])),
    [bolehAkses],
  );
  const sumber = useMuatDaftar(muatDaftar);

  const [cari, setCari] = useState("");
  const [status, setStatus] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [edit, setEdit] = useState<DataOutlet | null>(null);
  const [hapusTarget, setHapusTarget] = useState<DataOutlet | null>(null);
  const [pesan, setPesan] = useState("");
  const [galatSimpan, setGalatSimpan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [hp, setHp] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const ukur = () => setHp(media.matches);
    ukur();
    media.addEventListener("change", ukur);
    return () => media.removeEventListener("change", ukur);
  }, []);

  if (akses.status !== "aktif") return null;
  if (!bolehAkses) {
    return (
      <section className="space-y-2">
        <h1 className={judulHalaman}>Daftar Outlet</h1>
        <PesanInduk gagal>Hanya Owner dan Manager yang bisa membuka Daftar Outlet.</PesanInduk>
      </section>
    );
  }

  const daftar = sumber.data ?? [];
  function reset() {
    setCari("");
    setStatus([]);
    setPage(1);
  }

  async function simpan(muatan: MuatanSimpanOutlet) {
    setSibuk(true);
    setGalatSimpan("");
    try {
      const hasil = await rpcOutlet("outlet_simpan", muatan);
      const info = muatan.id_lama
        ? `Outlet ${hasil.nama} berhasil diperbarui.`
        : `Outlet ${hasil.nama} berhasil dibuat.`;
      reset();
      setEdit(null);
      setPesan(info);
      sumber.muat();
    } catch (error) {
      setGalatSimpan(error instanceof Error ? error.message : "Outlet gagal disimpan.");
    } finally {
      setSibuk(false);
    }
  }

  async function konfirmasiHapus() {
    if (!hapusTarget || hapusTarget.dipakai) return;
    setSibuk(true);
    setPesan("");
    try {
      await rpcOutlet("outlet_hapus", { kode: hapusTarget.kode });
      const nama = hapusTarget.nama;
      setHapusTarget(null);
      setEdit(null);
      setPesan(`${nama} dihapus.`);
      sumber.muat();
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("Outlet sudah dipakai")) {
        setHapusTarget({ ...hapusTarget, dipakai: true });
        sumber.muat();
      } else {
        setHapusTarget(null);
        setGalatSimpan(error instanceof Error ? error.message : "Outlet gagal dihapus.");
      }
    } finally {
      setSibuk(false);
    }
  }

  const dialogHapus = hapusTarget && (
    <DialogHapus
      open
      nama="outlet"
      sibuk={sibuk}
      tertolak={hapusTarget.dipakai}
      tutup={() => setHapusTarget(null)}
      identitas={[
        { label: "Nama", value: hapusTarget.nama },
        { label: "Kode", value: hapusTarget.kode },
      ]}
      pesanTertolak={hapusTarget.dipakai ? "Data karyawan, absen, jadwal, atau dokumen stok seperti Stok Opname masih merujuk outlet ini." : undefined}
      jalanKeluar={
        hapusTarget.dipakai
          ? hapusTarget.aktif
            ? "Ubah status menjadi Tutup agar outlet tidak bisa dipilih untuk dokumen baru."
            : "Status sudah Tutup atau Belum lengkap. Riwayat tetap tersimpan."
          : undefined
      }
      deskripsi="Outlet akan dihapus secara permanen dari daftar outlet."
      konfirmasi={konfirmasiHapus}
    />
  );

  if (edit) {
    return (
      <>
        <FormOutlet
          awal={edit}
          daftar={daftar}
          sibuk={sibuk}
          galatServer={galatSimpan}
          kembali={() => {
            setEdit(null);
            setGalatSimpan("");
          }}
          hapus={(target) => {
            setPesan("");
            setGalatSimpan("");
            setHapusTarget(target);
          }}
          simpan={simpan}
        />
        {dialogHapus}
      </>
    );
  }

  const kolom = hp ? [...kolomHP] : [...kolomLaptop];
  const kata = cari.trim().toLocaleLowerCase("id");
  const dasar = daftar.filter((o) =>
    [o.kode, o.nama, o.kota].some((nilai) => nilai.toLocaleLowerCase("id").includes(kata)),
  );
  const hasil = dasar
    .filter((o) => !status.length || status.includes(o.status))
    .sort((a, b) => a.kode.localeCompare(b.kode, "id", { numeric: true }));
  const tersaring = !!kata || status.length > 0;

  const rows = (sumber.galat ? [] : hasil).map((o) => {
    const sel = {
      "Nama Outlet": (
        <div key="nama" className="min-w-0">
          <TeksSel className="max-w-28 md:max-w-44" bukaSaatDiketuk>
            {o.nama}
          </TeksSel>
          <span className="block text-xs text-muted-foreground">{o.kode}</span>
        </div>
      ),
      Kota: (
        <TeksSel key="kota" bukaSaatDiketuk>
          {o.kota || "—"}
        </TeksSel>
      ),
      Alamat: (
        <TeksSel key="alamat" bukaSaatDiketuk>
          {o.alamat || "—"}
        </TeksSel>
      ),
      Lokasi: o.lokasi_terisi ? `${formatNumber(o.radius_meter)} m` : "Belum diisi",
      Status: <BadgeStatusOutlet key="status" status={o.status} />,
    };
    return {
      id: o.kode,
      sel: kolom.map((k) => sel[k]),
      aksi: (
        <AksiBaris
          nama={o.nama}
          jumlahMaks={2}
          tindakan={[
            {
              nama: "Ubah",
              ikon: ikonAksi.ubah,
              jalankan: () => {
                setPesan("");
                setGalatSimpan("");
                setEdit(o);
              },
            },
            {
              nama: "Hapus",
              ikon: ikonAksi.hapus,
              jalankan: () => {
                setPesan("");
                setGalatSimpan("");
                setHapusTarget(o);
              },
            },
          ]}
        />
      ),
    };
  });

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className={judulHalaman}>Daftar Outlet</h1>
        <TombolAksi
          aksi="tambah"
          utama
          disabled={!sumber.data || !!sumber.galat}
          onClick={() => {
            setPesan("");
            setGalatSimpan("");
            setEdit(outletBaru);
          }}
        >
          Buat outlet
        </TombolAksi>
      </header>
      {pesan && <PesanInduk>{pesan}</PesanInduk>}
      {galatSimpan && <PesanInduk gagal>{galatSimpan}</PesanInduk>}
      <TabelCK
        judul="Daftar Outlet"
        kolom={kolom}
        rows={rows}
        aksi
        page={page}
        setPage={setPage}
        cari={
          <Input
            value={cari}
            onChange={(e) => {
              setCari(e.target.value);
              setPage(1);
            }}
            placeholder={hp ? "Cari outlet…" : "Cari kode, nama, atau kota…"}
            aria-label="Cari outlet"
            type="search"
          />
        }
        toolbar={
          <>
            <ProductFilter
              label="Status"
              varianStatus={varianStatusOutlet}
              statusBaris={dasar.map((o) => o.status)}
              values={["Buka", "Tutup", "Belum lengkap"]}
              selected={status}
              onChange={(v) => {
                setStatus(v);
                setPage(1);
              }}
            />
            {tersaring && (
              <Button variant="ghost" size="sm" onClick={reset}>
                Reset
              </Button>
            )}
          </>
        }
        memuat={!sumber.data && !sumber.galat}
        pesan={sumber.galat ? <GalatMuat galat="Daftar outlet gagal dimuat." coba={sumber.muat} /> : undefined}
        kosong={
          tersaring
            ? { reset }
            : { judul: "Belum ada outlet", catatan: "Pilih Buat outlet untuk menambahkan outlet pertama." }
        }
      />
      {dialogHapus}
    </section>
  );
}
