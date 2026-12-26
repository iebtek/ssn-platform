"use client";

import { useCallback, useState } from "react";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { DialogHapus } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { TabelCK, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { useAkses } from "../../masuk/sesi";
import {
  jualDiOutlet,
  rpcProduk,
  terjadwalMenunggu,
  type CaraSimpan,
  type PaketItem,
  type VersiPaket,
} from "../_bersama/data-produk";
import { useOutletAktif } from "../_bersama/pilih-outlet-navbar";
import { formatHargaTeks, formatModalRentang, formatWaktuWIB, hitungModalPaketOutlet, kodeDijualOutlet } from "../_bersama/produk-logika";
import { SelOutletProduk } from "../_produk/sel-outlet";
import { useHp } from "../_produk/tata-letak-ringkas";
import { NamaJadwal, StatusTerbit, varianStatusTerbit } from "../_produk/terbit-ui";
import { FormPaket } from "./form";

export default function ProdukPaketPage() {
  const akses = useAkses();
  const outletAktif = useOutletAktif();
  const hp = useHp();
  const bolehBaca = akses.status === "aktif" && ["owner", "manager", "purchasing"].includes(akses.peran);
  const bolehUbah = akses.status === "aktif" && ["owner", "manager"].includes(akses.peran);

  const muat = useCallback(() => (bolehBaca ? rpcProduk("outlet_produk_muat") : Promise.resolve(null)), [bolehBaca]);
  const sumber = useMuatDaftar(muat);

  const [cari, setCari] = useState("");
  const [filterKat, setFilterKat] = useState<string[]>([]);
  const [filterStatus, setFilterStatus] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [modeBuat, setModeBuat] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [hapusTarget, setHapusTarget] = useState<PaketItem | null>(null);
  const [pesan, setPesan] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);

  if (akses.status !== "aktif") return null;
  if (!bolehBaca) {
    return (
      <section className="space-y-2">
        <h1 className={judulHalaman}>Produk Paket</h1>
        <PesanInduk gagal>Anda tidak memiliki akses ke layar ini.</PesanInduk>
      </section>
    );
  }

  const data = sumber.data;
  const editItem = editId ? data?.paket.find((p) => p.id === editId) ?? null : null;

  async function simpanPaket(versi: VersiPaket, cara: CaraSimpan) {
    setSibuk(true);
    setGalat("");
    try {
      await rpcProduk("outlet_produk_simpan", {
        tipe: "paket",
        mode: cara.mode,
        id: editItem?.id,
        waktu: cara.mode === "jadwal" ? cara.waktu : undefined,
        versi: { ...versi, nama: versi.nama.trim(), sku: versi.sku.trim() },
      });
      setEditId(null);
      setModeBuat(false);
      setPesan(
        cara.mode === "sekarang"
          ? `${versi.nama.trim()} ditampilkan.`
          : cara.mode === "jadwal"
            ? `${versi.nama.trim()} dijadwalkan ${formatWaktuWIB(cara.waktu)}.`
            : cara.mode === "tetap"
              ? `Isi jadwal ${versi.nama.trim()} diperbarui.`
              : cara.mode === "mati"
                ? `${versi.nama.trim()} disembunyikan dari kasir.`
                : `${versi.nama.trim()} disimpan tanpa ditampilkan.`,
      );
      sumber.muat();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Produk paket gagal disimpan.");
    } finally {
      setSibuk(false);
    }
  }

  async function konfirmasiHapus() {
    if (!hapusTarget) return;
    setSibuk(true);
    setGalat("");
    try {
      await rpcProduk("outlet_produk_hapus", { tipe: "paket", id: hapusTarget.id });
      const nama = hapusTarget.berlaku.nama;
      setHapusTarget(null);
      setEditId(null);
      setPesan(`${nama} dihapus.`);
      sumber.muat();
    } catch (e) {
      setHapusTarget(null);
      setGalat(e instanceof Error ? e.message : "Produk paket gagal dihapus.");
    } finally {
      setSibuk(false);
    }
  }

  const dialogHapus = hapusTarget && (
    <DialogHapus
      open
      nama="produk paket"
      sibuk={sibuk}
      tertolak={hapusTarget.terjual}
      tutup={() => setHapusTarget(null)}
      identitas={[
        { label: "Nama", value: hapusTarget.berlaku.nama },
        { label: "Kode", value: hapusTarget.berlaku.sku },
      ]}
      pesanTertolak={hapusTarget.terjual ? "Paket pernah terjual sehingga tidak bisa dihapus." : undefined}
      jalanKeluar={hapusTarget.terjual ? "Matikan Tampil di kasir untuk berhenti menjual paket ini." : undefined}
      deskripsi="Paket ini akan dihapus dari semua outlet."
      konfirmasi={konfirmasiHapus}
    />
  );

  if (data && (modeBuat || editItem)) {
    return (
      <>
        {pesan && <PesanInduk>{pesan}</PesanInduk>}
        <FormPaket
          key={editItem?.id ?? "baru"}
          item={editItem}
          data={data}
          boleh={bolehUbah}
          galatServer={galat}
          kembali={() => {
            setModeBuat(false);
            setEditId(null);
            setGalat("");
          }}
          hapus={bolehUbah && editItem ? () => setHapusTarget(editItem) : undefined}
          batalJadwal={
            editItem
              ? async () => {
                  await rpcProduk("outlet_produk_jadwal_batal", { tipe: "paket", id: editItem.id });
                  setPesan(`Jadwal ${editItem.berlaku.nama} dibatalkan.`);
                  sumber.muat();
                }
              : undefined
          }
          ubahWaktuJadwal={
            editItem
              ? async (waktu) => {
                  await rpcProduk("outlet_produk_jadwal_ubah", { tipe: "paket", id: editItem.id, waktu });
                  setPesan(`Jadwal ${editItem.berlaku.nama} diubah ke ${formatWaktuWIB(waktu)}.`);
                  sumber.muat();
                }
              : undefined
          }
          muatUlang={async () => {
            sumber.muat();
          }}
          simpan={simpanPaket}
        />
        {dialogHapus}
      </>
    );
  }

  const daftarSemua = data?.paket ?? [];
  const daftarOutlet = daftarSemua.filter((p) => jualDiOutlet(p.berlaku.jual_semua, p.berlaku.outlet_ids, outletAktif));
  const tanpaDiOutlet = daftarSemua.length > 0 && !daftarOutlet.length && outletAktif !== "semua";
  const outletDipilih = data?.outlets.find((o) => o.id === outletAktif);
  const namaOutletAktif = outletDipilih ? outletDipilih.id + " " + outletDipilih.nama : "Outlet " + outletAktif;
  const statusBaris = (p: PaketItem) => {
    const s: string[] = [];
    if (p.tampil) s.push("Tampil");
    if (terjadwalMenunggu(p.jadwal)) s.push("Terjadwal");
    if (!s.length) s.push("Tidak tampil");
    return s;
  };
  const hasil = daftarOutlet.filter((p) => {
    const v = p.berlaku;
    const cocokCari = `${v.nama} ${v.sku}`.toLowerCase().includes(cari.trim().toLowerCase());
    const cocokKat = !filterKat.length || filterKat.includes(v.kategori_nama);
    const cocokStatus = !filterStatus.length || statusBaris(p).some((s) => filterStatus.includes(s));
    return cocokCari && cocokKat && cocokStatus;
  });

  const reset = () => {
    setCari("");
    setFilterKat([]);
    setFilterStatus([]);
    setPage(1);
  };

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className={judulHalaman}>Produk Paket</h1>
          <p className="text-muted-foreground">Gabungkan beberapa Produk Utama dengan satu harga.</p>
        </div>
        {bolehUbah && (
          <TombolAksi
            aksi="tambah"
            utama
            disabled={!data}
            onClick={() => {
              setPesan("");
              setGalat("");
              setModeBuat(true);
            }}
          >
            Buat produk paket
          </TombolAksi>
        )}
      </header>
      {pesan && <PesanInduk>{pesan}</PesanInduk>}
      {galat && <PesanInduk gagal>{galat}</PesanInduk>}
        <TabelCK
          judul="Produk Paket"
          kolom={["Nama", "Kategori", "Harga Kasir", "Harga modal", "Isi", "Dijual di outlet", "Status"]}
          kolomAngka={["Harga Kasir", "Harga modal"]}
          aksi
          page={page}
          setPage={setPage}
          memuat={sumber.data === undefined && !sumber.galat}
          menyegarkan={sumber.menyegarkan}
          pesan={
            sumber.galat ? (
              <div className="space-y-2 py-2">
                <p className="text-sm font-medium">Data produk paket gagal dimuat.</p>
                <Button type="button" variant="outline" size="sm" onClick={sumber.muat}>
                  Coba lagi
                </Button>
              </div>
            ) : undefined
          }
          kosong={
            sumber.galat
              ? undefined
              : daftarOutlet.length
              ? { judul: "Produk tidak ditemukan", catatan: "Coba kata kunci atau filter lain.", reset }
              : tanpaDiOutlet
                ? { judul: "Belum ada produk paket di " + namaOutletAktif, catatan: "Pilih outlet lain di bagian atas." }
                : { judul: "Belum ada produk paket", catatan: "Daftar akan terisi setelah produk dibuat." }
          }
          cari={
            <Input
              type="search"
              aria-label="Cari produk"
              placeholder="Cari nama atau kode…"
              value={cari}
              onChange={(e) => {
                setCari(e.target.value);
                setPage(1);
              }}
            />
          }
          toolbar={
            <>
              <ProductFilter
                label="Kategori"
                values={(data?.kategori ?? []).map((k) => k.nama)}
                selected={filterKat}
                onChange={(v) => {
                  setFilterKat(v);
                  setPage(1);
                }}
              />
              <ProductFilter
                label="Status"
                varianStatus={varianStatusTerbit}
                values={["Tampil", "Terjadwal", "Tidak tampil"]}
                selected={filterStatus}
                onChange={(v) => {
                  setFilterStatus(v);
                  setPage(1);
                }}
              />
            </>
          }
          rows={hasil.map((p) => ({
            id: p.id,
            sel: [
              <div key="nama" className="max-w-60">
                <NamaJadwal jadwal={p.jadwal} kata="tampil">
                  <TeksSel className="min-w-0 max-w-52" bukaSaatDiketuk>
                    {p.berlaku.nama}
                  </TeksSel>
                </NamaJadwal>
                <span className="block text-xs text-muted-foreground">{p.berlaku.sku}</span>
              </div>,
              p.berlaku.kategori_nama || "—",
              formatHargaTeks(p.berlaku.harga.kasir, true),
              formatModalRentang((outletAktif === "semua" ? kodeDijualOutlet(p.berlaku.jual_semua, p.berlaku.outlet_ids, data?.outlets ?? []) : [outletAktif]).map((oid) => hitungModalPaketOutlet(p.berlaku.isi, oid, data?.utama ?? [], data?.bahan ?? [], data?.master_resep ?? []))),
              `${p.berlaku.isi.length} produk`,
              <SelOutletProduk
                key="outlet"
                jualSemua={p.berlaku.jual_semua}
                outletIds={p.berlaku.outlet_ids}
                tersedia={data?.outlets ?? []}
              />,
              <StatusTerbit key="status" tayang={p.tampil} punyaDraf={!!p.draf} jadwal={p.jadwal} kata="tampil" />,
            ],
            aksi: (
              <AksiBaris
                nama={p.berlaku.nama}
                jumlahMaks={hp && bolehUbah ? 3 : 2}
                tindakan={
                  bolehUbah
                    ? [
                        {
                          nama: "Ubah",
                          ikon: Pencil,
                          jalankan: () => {
                            setPesan("");
                            setGalat("");
                            setEditId(p.id);
                          },
                        },
                        { nama: "Hapus", ikon: Trash2, jalankan: () => setHapusTarget(p) },
                      ]
                    : [
                        {
                          nama: "Lihat",
                          ikon: Eye,
                          jalankan: () => {
                            setPesan("");
                            setGalat("");
                            setEditId(p.id);
                          },
                        },
                      ]
                }
              />
            ),
          }))}
        />
      {dialogHapus}
    </section>
  );
}

