"use client";

import { useCallback, useState } from "react";
import { Copy, Eye, Pencil, Trash2 } from "lucide-react";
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
  semuaVersiItem,
  terjadwalMenunggu,
  type CaraSimpan,
  type EkstraItem,
  type VersiEkstra,
} from "../_bersama/data-produk";
import { useOutletAktif } from "../_bersama/pilih-outlet-navbar";
import { formatWaktuWIB } from "../_bersama/produk-logika";
import { SelOutletProduk } from "../_produk/sel-outlet";
import { NamaJadwal, StatusTerbit, varianStatusTerbit } from "../_produk/terbit-ui";
import { FormEkstra } from "./form";

export default function ProdukEkstraPage() {
  const akses = useAkses();
  const outletAktif = useOutletAktif();
  const bolehBaca = akses.status === "aktif" && ["owner", "manager", "purchasing"].includes(akses.peran);
  const bolehUbah = akses.status === "aktif" && ["owner", "manager"].includes(akses.peran);

  const muat = useCallback(() => (bolehBaca ? rpcProduk("outlet_produk_muat") : Promise.resolve(null)), [bolehBaca]);
  const sumber = useMuatDaftar(muat);

  const [cari, setCari] = useState("");
  const [filterStatus, setFilterStatus] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [modeBuat, setModeBuat] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [hapusTarget, setHapusTarget] = useState<EkstraItem | null>(null);
  const [pesan, setPesan] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);

  if (akses.status !== "aktif") return null;
  if (!bolehBaca) {
    return (
      <section className="space-y-2">
        <h1 className={judulHalaman}>Produk Ekstra</h1>
        <PesanInduk gagal>Anda tidak memiliki akses ke layar ini.</PesanInduk>
      </section>
    );
  }

  const data = sumber.data;
  const editItem = editId ? data?.ekstra.find((e) => e.id === editId) ?? null : null;

  async function simpanEkstra(versi: VersiEkstra, cara: CaraSimpan) {
    setSibuk(true);
    setGalat("");
    try {
      await rpcProduk("outlet_produk_simpan", {
        tipe: "ekstra",
        mode: cara.mode,
        id: editItem?.id,
        waktu: cara.mode === "jadwal" ? cara.waktu : undefined,
        versi: { ...versi, nama: versi.nama.trim() },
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
                ? `${versi.nama.trim()} dihentikan di semua produk.`
                : `${versi.nama.trim()} disimpan tanpa ditampilkan.`,
      );
      sumber.muat();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Kelompok ekstra gagal disimpan.");
    } finally {
      setSibuk(false);
    }
  }

  async function salinKelompok(target: EkstraItem) {
    setSibuk(true);
    setGalat("");
    try {
      const hasil = await rpcProduk("outlet_produk_ekstra_salin", { id: target.id });
      setPesan(`Disalin menjadi ${hasil.nama} (belum tampil, belum terpasang).`);
      setEditId(hasil.id);
      sumber.muat();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Kelompok ekstra gagal disalin.");
    } finally {
      setSibuk(false);
    }
  }

  async function konfirmasiHapus() {
    if (!hapusTarget) return;
    setSibuk(true);
    setGalat("");
    try {
      await rpcProduk("outlet_produk_hapus", { tipe: "ekstra", id: hapusTarget.id });
      const nama = hapusTarget.berlaku.nama;
      setHapusTarget(null);
      setEditId(null);
      setPesan(`${nama} dihapus.`);
      sumber.muat();
    } catch (e) {
      setHapusTarget(null);
      setGalat(e instanceof Error ? e.message : "Kelompok ekstra gagal dihapus.");
    } finally {
      setSibuk(false);
    }
  }

  const pemakaiEkstra = (id: string) =>
    (data?.utama ?? [])
      .filter((m) => semuaVersiItem(m).some((v) => v.ekstra_ids.includes(id)))
      .map((m) => m.berlaku.nama);

  const dipakaiTarget = hapusTarget ? pemakaiEkstra(hapusTarget.id) : [];
  const dialogHapus = hapusTarget && (
    <DialogHapus
      open
      nama="kelompok ekstra"
      sibuk={sibuk}
      tertolak={dipakaiTarget.length > 0}
      tutup={() => setHapusTarget(null)}
      identitas={[{ label: "Nama", value: hapusTarget.berlaku.nama }]}
      deskripsi={
        dipakaiTarget.length
          ? "Lepaskan " + hapusTarget.berlaku.nama + " dari pemakai ini lebih dulu, lalu hapus lagi."
          : "Kelompok ekstra ini akan dihapus dari semua outlet."
      }
      konfirmasi={konfirmasiHapus}
    >
      {dipakaiTarget.length > 0 && (
        <div className="space-y-1 rounded-lg bg-muted p-3 text-sm">
          <p className="font-semibold">Masih dipakai di {dipakaiTarget.length} tempat</p>
          <ul className="max-h-56 list-disc space-y-1 overflow-auto pl-5">
            {dipakaiTarget.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </div>
      )}
    </DialogHapus>
  );

  if (data && (modeBuat || editItem)) {
    return (
      <>
        {pesan && <PesanInduk>{pesan}</PesanInduk>}
        <FormEkstra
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
          salin={bolehUbah && editItem ? () => void salinKelompok(editItem) : undefined}
          batalJadwal={
            editItem
              ? async () => {
                  await rpcProduk("outlet_produk_jadwal_batal", { tipe: "ekstra", id: editItem.id });
                  setPesan(`Jadwal ${editItem.berlaku.nama} dibatalkan.`);
                  sumber.muat();
                }
              : undefined
          }
          ubahWaktuJadwal={
            editItem
              ? async (waktu) => {
                  await rpcProduk("outlet_produk_jadwal_ubah", { tipe: "ekstra", id: editItem.id, waktu });
                  setPesan(`Jadwal ${editItem.berlaku.nama} diubah ke ${formatWaktuWIB(waktu)}.`);
                  sumber.muat();
                }
              : undefined
          }
          simpan={simpanEkstra}
        />
        {dialogHapus}
      </>
    );
  }

  const daftarSemua = data?.ekstra ?? [];
  const daftarOutlet = daftarSemua.filter((e) => jualDiOutlet(e.berlaku.jual_semua, e.berlaku.outlet_ids, outletAktif));
  const statusBaris = (e: EkstraItem) => {
    const s: string[] = [];
    if (e.status === "aktif") s.push("Tampil");
    if (terjadwalMenunggu(e.jadwal)) s.push("Terjadwal");
    if (!s.length) s.push("Tidak tampil");
    return s;
  };
  const hasil = daftarOutlet.filter(
    (e) =>
      e.berlaku.nama.toLowerCase().includes(cari.trim().toLowerCase()) &&
      (!filterStatus.length || statusBaris(e).some((s) => filterStatus.includes(s))),
  );
  const jumlahMenu = (id: string) => pemakaiEkstra(id).length;

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className={judulHalaman}>Produk Ekstra</h1>
          <p className="text-muted-foreground">Kelompok pilihan bebas seperti level, kuah, topping, atau kemasan.</p>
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
            Buat produk ekstra
          </TombolAksi>
        )}
      </header>
      {pesan && <PesanInduk>{pesan}</PesanInduk>}
      {galat && <PesanInduk gagal>{galat}</PesanInduk>}
        <TabelCK
          judul="Produk Ekstra"
          kolom={["Nama", "Aturan", "Pilihan", "Dipasang di", "Dijual di outlet", "Status"]}
          aksi
          page={page}
          setPage={setPage}
          memuat={sumber.data === undefined && !sumber.galat}
          menyegarkan={sumber.menyegarkan}
          pesan={
            sumber.galat ? (
              <div className="space-y-2 py-2">
                <p className="text-sm font-medium">Data produk ekstra gagal dimuat.</p>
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
              ? { judul: "Kelompok ekstra tidak ditemukan", catatan: "Coba kata kunci atau filter lain.", reset: () => { setCari(""); setFilterStatus([]); setPage(1); } }
              : { judul: "Belum ada kelompok ekstra", catatan: "Daftar akan terisi setelah kelompok ekstra dibuat." }
          }
          cari={
            <Input
              type="search"
              aria-label="Cari kelompok ekstra"
              placeholder="Cari nama kelompok…"
              value={cari}
              onChange={(e) => {
                setCari(e.target.value);
                setPage(1);
              }}
            />
          }
          toolbar={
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
          }
          rows={hasil.map((e) => ({
            id: e.id,
            sel: [
              <NamaJadwal key="nama" jadwal={e.jadwal} kata="tampil">
                <TeksSel className="min-w-0 max-w-52" bukaSaatDiketuk>
                  {e.berlaku.nama}
                </TeksSel>
              </NamaJadwal>,
              `${e.berlaku.wajib ? "Wajib" : "Opsional"} · ${e.berlaku.beberapa ? "Beberapa" : "Satu"}`,
              `${e.berlaku.pilihan.length} pilihan`,
              `${jumlahMenu(e.id)} menu`,
              <SelOutletProduk
                key="outlet"
                jualSemua={e.berlaku.jual_semua}
                outletIds={e.berlaku.outlet_ids}
                tersedia={data?.outlets ?? []}
              />,
              <StatusTerbit key="status" tayang={e.status === "aktif"} punyaDraf={!!e.draf} jadwal={e.jadwal} kata="tampil" />,
            ],
            aksi: (
              <AksiBaris
                nama={e.berlaku.nama}
                jumlahMaks={2}
                tindakan={
                  bolehUbah
                    ? [
                        {
                          nama: "Ubah",
                          ikon: Pencil,
                          jalankan: () => {
                            setPesan("");
                            setGalat("");
                            setEditId(e.id);
                          },
                        },
                        { nama: "Salin kelompok", ikon: Copy, jalankan: () => void salinKelompok(e) },
                        { nama: "Hapus", ikon: Trash2, jalankan: () => setHapusTarget(e) },
                      ]
                    : [
                        {
                          nama: "Lihat",
                          ikon: Eye,
                          jalankan: () => {
                            setPesan("");
                            setGalat("");
                            setEditId(e.id);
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

