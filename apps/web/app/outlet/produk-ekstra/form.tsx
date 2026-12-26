"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import { Input } from "../../gaya/b/_ui/input";
import { Angka } from "../../central-kitchen/bahan-baku/angka";
import { AngkaBilah } from "../../central-kitchen/_bersama/angka-bilah";
import { Isian } from "../../central-kitchen/_bersama/induk";
import {
  semuaVersiItem,
  terjadwalMenunggu,
  versiFormulirOutlet,
  type CaraSimpan,
  type DataProdukMuat,
  type EkstraItem,
  type PilihanEkstra,
  type VersiEkstra,
} from "../_bersama/data-produk";
import {
  formatWaktuWIB,
  hargaKeTeks,
  hargaKosong,
  kodeDijualOutlet,
  normalTeks,
  outletTerhalang,
  teksKeHarga,
} from "../_bersama/produk-logika";
import { DijualOutlet, type CatatanOutlet } from "../_produk/dijual-outlet";
import { FormulirBagian, type BagianForm } from "../_produk/formulir-bagian";
import { DialogHargaSaluran } from "../_produk/harga-saluran";
import { PenyuntingResep } from "../_produk/resep";
import { RiwayatPerubahan } from "../_produk/riwayat";
import { KonfirmasiMatikanKasir, LabelJadwalKepala, SakelarKasir } from "../_produk/terbit-ui";
import { bedaEkstra } from "../_produk/beda";

const pilihanBaru = (): PilihanEkstra => ({
  id: crypto.randomUUID(),
  nama: "",
  tipe: "baru",
  harga: hargaKosong(null),
  resep: { master: [], bahan: [] },
});

const versiKosong = (): VersiEkstra => ({
  nama: "",
  wajib: false,
  beberapa: false,
  jual_semua: true,
  outlet_ids: [],
  pilihan: [pilihanBaru()],
});

export function FormEkstra({
  item,
  data,
  boleh,
  kembali,
  simpan,
  hapus,
  salin,
  batalJadwal,
  ubahWaktuJadwal,
  galatServer,
}: {
  item: EkstraItem | null;
  data: DataProdukMuat;
  boleh: boolean;
  kembali: () => void;
  simpan: (versi: VersiEkstra, cara: CaraSimpan) => Promise<void>;
  hapus?: () => void;
  salin?: () => void;
  batalJadwal?: () => Promise<void>;
  ubahWaktuJadwal?: (waktu: string) => Promise<void>;
  galatServer?: string;
}) {
  const [asal] = useState<VersiEkstra>(() => (item ? versiFormulirOutlet(item, data.outlets) : versiKosong()));
  const [d, setD] = useState<VersiEkstra>(asal);
  const [kasirAktif, setKasirAktif] = useState(() => !item || item.status === "aktif" || terjadwalMenunggu(item.jadwal));
  const [konfirmasiMati, setKonfirmasiMati] = useState(false);

  const baru = !item;
  const jadwalWaktu = item && terjadwalMenunggu(item.jadwal) ? item.jadwal!.waktu : undefined;
  const berubah =
    JSON.stringify(d) !== JSON.stringify(asal) ||
    kasirAktif !== (!item || item.status === "aktif" || terjadwalMenunggu(item.jadwal));

  const ubah = (patch: Partial<VersiEkstra>) => {
    if (!boleh) return;
    setD((lama) => ({ ...lama, ...patch }));
  };

  const namaLain = data.ekstra
    .filter((e) => e.id !== item?.id)
    .flatMap((e) => semuaVersiItem(e).map((v) => v.nama));

  const masalahNama = !d.nama.trim()
    ? "Isi nama kelompok ekstra."
    : namaLain.some((n) => normalTeks(n) === normalTeks(d.nama))
      ? "Nama kelompok ekstra ini sudah dipakai."
      : undefined;

  const masalahPilihan = !d.pilihan.length
    ? "Tambahkan minimal satu pilihan ekstra."
    : d.pilihan.some((p) => !p.nama.trim())
      ? "Isi nama untuk setiap pilihan ekstra."
      : d.pilihan.some((p) => p.harga.kasir === null)
        ? "Isi harga Kasir untuk setiap pilihan ekstra."
        : undefined;

  const menuPemakai = item
    ? data.utama.filter((m) => semuaVersiItem(m).some((v) => v.ekstra_ids.includes(item.id)))
    : [];

  const produkTerhalang =
    item && d.wajib
      ? menuPemakai.flatMap((m) => {
          const h = outletTerhalang(m.berlaku.jual_semua, m.berlaku.outlet_ids, d.jual_semua, d.outlet_ids, data.outlets);
          return h ? [{ nama: m.berlaku.nama, ...h }] : [];
        })
      : [];

  const masalahOutlet =
    !d.jual_semua && !d.outlet_ids.length
      ? "Pilih minimal satu outlet."
      : produkTerhalang.length
        ? `Ekstra wajib masih dipasang di produk: ${produkTerhalang.map((p) => p.nama).join(", ")}.`
        : undefined;

  const kodeOutlet = kodeDijualOutlet(d.jual_semua, d.outlet_ids, data.outlets);

  function catatanOutlet(kode: string, dipilih: boolean): CatatanOutlet[] {
    if (dipilih || !d.wajib) return [];
    const terhalang = produkTerhalang.filter((p) => p.kurang.includes(kode)).map((p) => p.nama);
    return terhalang.length
      ? [{ teks: `Masih dipasang wajib di: ${terhalang.join(", ")}.`, nada: "tolak" }]
      : [];
  }

  const bagian: BagianForm[] = [
    {
      judul: "Kelompok dan pilihan",
      pendek: "Pilihan",
      ringkas: `${d.nama || "Belum ada nama"} · ${d.pilihan.length} pilihan`,
      masalah: masalahNama ?? masalahPilihan,
      isi: (
        <div className="min-w-0 space-y-5">
          <div className="grid min-w-0 gap-4 md:grid-cols-3">
            <div className="md:col-span-3">
              <Isian label="Nama kelompok *">
                <Input
                  aria-label="Nama kelompok ekstra"
                  disabled={!boleh}
                  value={d.nama}
                  onChange={(e) => ubah({ nama: e.target.value })}
                />
              </Isian>
            </div>
            <div className="space-y-1.5">
              <p className="text-sm font-medium">Kewajiban</p>
              <ToggleGroup
                type="single"
                variant="outline"
                disabled={!boleh}
                value={d.wajib ? "wajib" : "opsional"}
                onValueChange={(v) => v && ubah({ wajib: v === "wajib" })}
              >
                <ToggleGroupItem value="opsional">Opsional</ToggleGroupItem>
                <ToggleGroupItem value="wajib">Wajib</ToggleGroupItem>
              </ToggleGroup>
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <p className="text-sm font-medium">Jumlah pilihan</p>
              <ToggleGroup
                type="single"
                variant="outline"
                disabled={!boleh}
                value={d.beberapa ? "beberapa" : "satu"}
                onValueChange={(v) => v && ubah({ beberapa: v === "beberapa" })}
              >
                <ToggleGroupItem value="satu">Pilih salah satu</ToggleGroupItem>
                <ToggleGroupItem value="beberapa">Pilih beberapa</ToggleGroupItem>
              </ToggleGroup>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Daftar pilihan</h3>
              {boleh && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => ubah({ pilihan: [...d.pilihan, pilihanBaru()] })}
                >
                  <Plus aria-hidden="true" /> Tambah pilihan
                </Button>
              )}
            </div>
            {d.pilihan.map((pil, idx) => (
              <div key={pil.id} className="space-y-4 rounded-lg border bg-background p-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-3">
                  <div className="space-y-1.5">
                    <p className="text-sm font-medium">Tipe pilihan</p>
                    <ToggleGroup
                      type="single"
                      variant="outline"
                      disabled={!boleh}
                      value={pil.tipe}
                      onValueChange={(v) => {
                        if (!v) return;
                        const next = d.pilihan.map((p) =>
                          p.id === pil.id ? { ...p, tipe: v as "baru" | "inventori" } : p,
                        );
                        ubah({ pilihan: next });
                      }}
                    >
                      <ToggleGroupItem value="baru">Buat baru</ToggleGroupItem>
                      <ToggleGroupItem value="inventori">Pilih dari inventori</ToggleGroupItem>
                    </ToggleGroup>
                  </div>
                  {boleh && d.pilihan.length > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={`Hapus pilihan ${pil.nama || idx + 1}`}
                      onClick={() => ubah({ pilihan: d.pilihan.filter((p) => p.id !== pil.id) })}
                    >
                      <Trash2 aria-hidden="true" className="size-4" />
                    </Button>
                  )}
                </div>
                <div className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,1fr)_minmax(10rem,14rem)_auto] md:items-end">
                  <Isian label="Nama pilihan *">
                    <Input
                      disabled={!boleh}
                      value={pil.nama}
                      onChange={(e) =>
                        ubah({
                          pilihan: d.pilihan.map((p) => (p.id === pil.id ? { ...p, nama: e.target.value } : p)),
                        })
                      }
                    />
                  </Isian>
                  <Isian label="Harga Kasir *">
                    <Angka
                      uang
                      wajib
                      disabled={!boleh}
                      value={hargaKeTeks(pil.harga.kasir)}
                      ubah={(v) =>
                        ubah({
                          pilihan: d.pilihan.map((p) =>
                            p.id === pil.id ? { ...p, harga: { ...p.harga, kasir: teksKeHarga(v) } } : p,
                          ),
                        })
                      }
                    />
                  </Isian>
                  <DialogHargaSaluran
                    nama={pil.nama}
                    harga={pil.harga}
                    boleh={boleh}
                    ubah={(harga) =>
                      ubah({
                        pilihan: d.pilihan.map((p) => (p.id === pil.id ? { ...p, harga } : p)),
                      })
                    }
                  />
                </div>
                {pil.tipe === "baru" ? (
                  <p className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                    Tidak mengurangi stok. Harga modal —
                  </p>
                ) : (
                  <PenyuntingResep
                    nilai={pil.resep}
                    boleh={boleh}
                    daftarMaster={data.master_resep}
                    daftarBahan={data.bahan}
                    outletIds={d.jual_semua ? data.outlets.map((o) => o.id) : d.outlet_ids}
                    terhubungBahan={data.terhubung_bahan}
                    judulBahan="Bahan inventori & Master Resep"
                    ubah={(resep) =>
                      ubah({
                        pilihan: d.pilihan.map((p) => (p.id === pil.id ? { ...p, resep } : p)),
                      })
                    }
                  />
                )}
              </div>
            ))}
          </div>
          {!!menuPemakai.length && (
            <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
              Dipasang di menu: {menuPemakai.map((m) => m.berlaku.nama).join(", ")}.
            </p>
          )}
        </div>
      ),
    },
    {
      judul: "Pilih Outlet",
      pendek: "Outlet",
      ringkas: d.jual_semua ? "Semua Outlet (outlet baru ikut)" : kodeOutlet.join(", ") || "Belum dipilih",
      masalah: masalahOutlet,
      isi: (
        <DijualOutlet
          tersedia={data.outlets}
          jualSemua={d.jual_semua}
          outletIds={d.outlet_ids}
          boleh={boleh}
          galat={masalahOutlet}
          catatan={catatanOutlet}
          bereskan={
            produkTerhalang.length
              ? { judul: "Bereskan dulu di Produk Utama", baris: produkTerhalang.map((p) => p.nama) }
              : undefined
          }
          ubah={(jual_semua, outlet_ids) => ubah({ jual_semua, outlet_ids })}
        />
      ),
    },
    {
      judul: "Periksa dan tampilkan",
      pendek: "Periksa",
      ringkas: d.wajib ? "Wajib dipilih" : "Opsional",
      isi: (
        <SakelarKasir
          aktif={kasirAktif}
          ubah={setKasirAktif}
          disabled={!boleh}
          keterangan="Matikan untuk menghentikan kelompok ini di semua produk"
        />
      ),
    },
  ];

  const samping = {
    baris: [
      ["Nama", d.nama.trim() || "—"],
      ["Aturan", `${d.wajib ? "Wajib" : "Opsional"} · ${d.beberapa ? "Beberapa" : "Satu"}`],
      ["Pilihan", `${d.pilihan.length} pilihan`],
      ["Dipakai", menuPemakai.length ? `${menuPemakai.length} menu` : "—"],
      ["Outlet", d.jual_semua ? "Semua" : kodeOutlet.join(", ") || "—"],
      ["Tampil di kasir", kasirAktif ? "Ya" : "Tidak"],
      ...(jadwalWaktu ? ([["Jadwal", formatWaktuWIB(jadwalWaktu).replace(" WIB", "")]] as const) : []),
    ] as const,
  };

  return (
    <>
      <FormulirBagian
        judul="Produk Ekstra"
        identitas={item ? item.berlaku.nama : "Data baru"}
        status={item?.status === "aktif" ? "Tampil" : "Tidak tampil"}
        statusTambahan={
          item && (
            <LabelJadwalKepala
              jadwal={item.jadwal}
              punyaDraf={!!item.draf}
              tayang={item.status === "aktif"}
              kata="tampil"
              boleh={boleh}
              beda={item.jadwal && item.status === "aktif" ? bedaEkstra(item.berlaku, item.jadwal.versi, data.outlets) : []}
              batalJadwal={batalJadwal}
              ubahWaktu={ubahWaktuJadwal}
            />
          )
        }
        boleh={boleh}
        berubah={berubah}
        kembali={kembali}
        hapus={hapus}
        salin={salin}
        ringkasan={<AngkaBilah label="Pilihan" nilai={`${d.pilihan.length} item`} />}
        samping={samping}
        bagian={bagian}
        namaData={d.nama.trim()}
        sudahTayang={item?.status === "aktif"}
        jadwalWaktu={jadwalWaktu}
        masalahSimpan={masalahNama}
        galat={galatServer}
        riwayat={!baru && <RiwayatPerubahan data={item?.riwayat} />}
        mati={
          kasirAktif
            ? undefined
            : () => {
                if (item && (item.status === "aktif" || terjadwalMenunggu(item.jadwal))) setKonfirmasiMati(true);
                else void simpan(d, { mode: "mati" });
              }
        }
        simpan={(cara) => void simpan(d, cara)}
      />
      <KonfirmasiMatikanKasir
        open={konfirmasiMati}
        nama={d.nama.trim() || "kelompok ini"}
        jadwalWaktu={jadwalWaktu}
        keterangan="Matikan untuk menghentikan kelompok ini di semua produk. Isinya tidak dihapus."
        tutup={() => setKonfirmasiMati(false)}
        konfirmasi={() => {
          setKonfirmasiMati(false);
          void simpan(d, { mode: "mati" });
        }}
      />
    </>
  );
}

