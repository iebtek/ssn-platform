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
  rpcProduk,
  semuaVersiItem,
  terjadwalMenunggu,
  type CaraSimpan,
  type MasterResepItem,
  type VersiMasterResep,
} from "../_bersama/data-produk";
import { useOutletAktif } from "../_bersama/pilih-outlet-navbar";
import { formatModalRentang, formatWaktuWIB, modalResepLintasOutlet } from "../_bersama/produk-logika";
import { useHp } from "../_produk/tata-letak-ringkas";
import { NamaJadwal, StatusTerbit, varianStatusTerbit } from "../_produk/terbit-ui";
import { FormMasterResep } from "./form";

export default function MasterResepPage() {
  const akses = useAkses();
  const outletAktif = useOutletAktif();
  const hp = useHp();
  const bolehBaca = akses.status === "aktif" && ["owner", "manager", "purchasing"].includes(akses.peran);
  const bolehUbah = akses.status === "aktif" && ["owner", "manager"].includes(akses.peran);

  const muat = useCallback(() => (bolehBaca ? rpcProduk("outlet_produk_muat") : Promise.resolve(null)), [bolehBaca]);
  const sumber = useMuatDaftar(muat);

  const [cari, setCari] = useState("");
  const [filterStatus, setFilterStatus] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [modeBuat, setModeBuat] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [hapusTarget, setHapusTarget] = useState<MasterResepItem | null>(null);
  const [pesan, setPesan] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);

  if (akses.status !== "aktif") return null;
  if (!bolehBaca) {
    return (
      <section className="space-y-2">
        <h1 className={judulHalaman}>Master Resep</h1>
        <PesanInduk gagal>Anda tidak memiliki akses ke layar ini.</PesanInduk>
      </section>
    );
  }

  const data = sumber.data;
  const editItem = editId ? data?.master_resep.find((r) => r.id === editId) ?? null : null;

  const pemakaiMaster = (id: string) => [
    ...(data?.utama ?? [])
      .filter((m) => semuaVersiItem(m).some((v) => v.resep.master.some((t) => t.id === id)))
      .map((m) => m.berlaku.nama),
    ...[
      ...new Set(
        (data?.ekstra ?? []).flatMap((e) =>
          semuaVersiItem(e).flatMap((v) =>
            v.pilihan
              .filter((p) => p.resep.master.some((t) => t.id === id))
              .map((p) => v.nama + " · " + p.nama),
          ),
        ),
      ),
    ],
  ];

  async function simpanMaster(versi: VersiMasterResep, cara: CaraSimpan) {
    setSibuk(true);
    setGalat("");
    try {
      await rpcProduk("outlet_produk_simpan", {
        tipe: "master_resep",
        mode: cara.mode,
        id: editItem?.id,
        waktu: cara.mode === "jadwal" ? cara.waktu : undefined,
        versi: { ...versi, nama: versi.nama.trim(), kode: versi.kode.trim() },
      });
      setEditId(null);
      setModeBuat(false);
      setPesan(
        cara.mode === "sekarang"
          ? `${versi.nama.trim()} diterapkan.`
          : cara.mode === "jadwal"
            ? `${versi.nama.trim()} dijadwalkan ${formatWaktuWIB(cara.waktu)}.`
            : cara.mode === "tetap"
              ? `Isi jadwal ${versi.nama.trim()} diperbarui.`
              : `${versi.nama.trim()} disimpan tanpa diterapkan.`,
      );
      sumber.muat();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Master Resep gagal disimpan.");
    } finally {
      setSibuk(false);
    }
  }

  async function konfirmasiHapus() {
    if (!hapusTarget) return;
    setSibuk(true);
    setGalat("");
    try {
      await rpcProduk("outlet_produk_hapus", { tipe: "master_resep", id: hapusTarget.id });
      const nama = hapusTarget.berlaku.nama;
      setHapusTarget(null);
      setEditId(null);
      setPesan(`${nama} dihapus.`);
      sumber.muat();
    } catch (e) {
      setHapusTarget(null);
      setGalat(e instanceof Error ? e.message : "Master Resep gagal dihapus.");
    } finally {
      setSibuk(false);
    }
  }

  const dipakaiTarget = hapusTarget ? pemakaiMaster(hapusTarget.id) : [];
  const dialogHapus = hapusTarget && (
    <DialogHapus
      open
      nama="master resep"
      sibuk={sibuk}
      tertolak={dipakaiTarget.length > 0}
      tutup={() => setHapusTarget(null)}
      identitas={[
        { label: "Nama", value: hapusTarget.berlaku.nama },
        { label: "Kode", value: hapusTarget.berlaku.kode },
      ]}
      deskripsi={
        dipakaiTarget.length
          ? "Lepaskan " + hapusTarget.berlaku.nama + " dari pemakai ini lebih dulu, lalu hapus lagi."
          : "Master Resep ini akan dihapus."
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
        <FormMasterResep
          key={editItem?.id ?? "baru"}
          item={editItem}
          data={data}
          outletAktif={outletAktif}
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
                  await rpcProduk("outlet_produk_jadwal_batal", { tipe: "master_resep", id: editItem.id });
                  setPesan(`Jadwal ${editItem.berlaku.nama} dibatalkan.`);
                  sumber.muat();
                }
              : undefined
          }
          ubahWaktuJadwal={
            editItem
              ? async (waktu) => {
                  await rpcProduk("outlet_produk_jadwal_ubah", { tipe: "master_resep", id: editItem.id, waktu });
                  setPesan(`Jadwal ${editItem.berlaku.nama} diubah ke ${formatWaktuWIB(waktu)}.`);
                  sumber.muat();
                }
              : undefined
          }
          muatUlang={async () => {
            sumber.muat();
          }}
          simpan={simpanMaster}
        />
        {dialogHapus}
      </>
    );
  }

  const daftar = data?.master_resep ?? [];
  const statusBaris = (r: MasterResepItem) => {
    const s: string[] = [];
    if (r.status === "aktif") s.push("Diterapkan");
    if (terjadwalMenunggu(r.jadwal)) s.push("Terjadwal");
    if (!s.length) s.push("Belum diterapkan");
    return s;
  };
  const hasil = daftar.filter(
    (r) =>
      `${r.berlaku.nama} ${r.berlaku.kode}`.toLowerCase().includes(cari.trim().toLowerCase()) &&
      (!filterStatus.length || statusBaris(r).some((s) => filterStatus.includes(s))),
  );
  const jumlahDipakai = (id: string) => pemakaiMaster(id).length;
  const labelOutlet = outletAktif === "semua" ? "Semua Outlet" : `Outlet ${outletAktif}`;

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className={judulHalaman}>Master Resep</h1>
          <p className="text-muted-foreground">Resep dasar bersama untuk banyak menu ({labelOutlet}).</p>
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
            Buat master resep
          </TombolAksi>
        )}
      </header>
      {pesan && <PesanInduk>{pesan}</PesanInduk>}
      {galat && <PesanInduk gagal>{galat}</PesanInduk>}
        <TabelCK
          judul="Master Resep"
          kolom={["Nama", "Hasil", "Dipakai di", "Harga modal", "Status"]}
          kolomAngka={["Harga modal"]}
          aksi
          page={page}
          setPage={setPage}
          memuat={sumber.data === undefined && !sumber.galat}
          menyegarkan={sumber.menyegarkan}
          pesan={
            sumber.galat ? (
              <div className="space-y-2 py-2">
                <p className="text-sm font-medium">Data master resep gagal dimuat.</p>
                <Button type="button" variant="outline" size="sm" onClick={sumber.muat}>
                  Coba lagi
                </Button>
              </div>
            ) : undefined
          }
          kosong={
            sumber.galat
              ? undefined
              : daftar.length
              ? { judul: "Master Resep tidak ditemukan", catatan: "Coba kata kunci atau filter lain.", reset: () => { setCari(""); setFilterStatus([]); setPage(1); } }
              : { judul: "Belum ada master resep", catatan: "Daftar akan terisi setelah master resep dibuat." }
          }
          cari={
            <Input
              type="search"
              aria-label="Cari master resep"
              placeholder="Cari nama atau kode…"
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
              values={["Diterapkan", "Terjadwal", "Belum diterapkan"]}
              selected={filterStatus}
              onChange={(v) => {
                setFilterStatus(v);
                setPage(1);
              }}
            />
          }
          rows={hasil.map((r) => ({
            id: r.id,
            sel: [
              <div key="nama" className="max-w-60">
                <NamaJadwal jadwal={r.jadwal} kata="terapkan">
                  <TeksSel className="min-w-0 max-w-52" bukaSaatDiketuk>
                    {r.berlaku.nama}
                  </TeksSel>
                </NamaJadwal>
                <span className="block text-xs text-muted-foreground">{r.berlaku.kode}</span>
              </div>,
              `${String(r.berlaku.hasil_jumlah).replace(".", ",")} ${r.berlaku.satuan_nama || "—"}`,
              `${jumlahDipakai(r.id)} pemakai`,
              formatModalRentang(modalResepLintasOutlet(r.berlaku.resep, outletAktif === "semua" ? (data?.outlets ?? []).map((o) => o.id) : [outletAktif], data?.bahan ?? [])),
              <StatusTerbit key="status" tayang={r.status === "aktif"} punyaDraf={!!r.draf} jadwal={r.jadwal} kata="terapkan" />,
            ],
            aksi: (
              <AksiBaris
                nama={r.berlaku.nama}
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
                            setEditId(r.id);
                          },
                        },
                        { nama: "Hapus", ikon: Trash2, jalankan: () => setHapusTarget(r) },
                      ]
                    : [
                        {
                          nama: "Lihat",
                          ikon: Eye,
                          jalankan: () => {
                            setPesan("");
                            setGalat("");
                            setEditId(r.id);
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

