"use client";

import { useState } from "react";
import { Input } from "../../gaya/b/_ui/input";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Angka } from "../../central-kitchen/bahan-baku/angka";
import { AngkaBilah } from "../../central-kitchen/_bersama/angka-bilah";
import { Isian, Sakelar } from "../../central-kitchen/_bersama/induk";
import { latarIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import {
  semuaVersiItem,
  terjadwalMenunggu,
  versiFormulirOutlet,
  type CaraSimpan,
  type DataProdukMuat,
  type UtamaItem,
  type VersiUtama,
} from "../_bersama/data-produk";
import {
  formatHargaTeks,
  formatModalRentang,
  formatWaktuWIB,
  hargaKeTeks,
  hargaKosong,
  kodeDijualOutlet,
  marginKotorProduk,
  modalResepLintasOutlet,
  normalTeks,
  outletTerhalang,
  teksKeHarga,
} from "../_bersama/produk-logika";
import { DijualOutlet, type CatatanOutlet } from "../_produk/dijual-outlet";
import { FormulirBagian, type BagianForm } from "../_produk/formulir-bagian";
import { FotoProduk } from "../_produk/foto-produk";
import { DialogHargaSaluran } from "../_produk/harga-saluran";
import { KategoriProduk, SatuanProduk } from "../_produk/kategori-satuan";
import { PenyuntingResep } from "../_produk/resep";
import { RiwayatPerubahan } from "../_produk/riwayat";
import { KonfirmasiMatikanKasir, LabelJadwalKepala, SakelarKasir } from "../_produk/terbit-ui";
import { bedaUtama } from "../_produk/beda";
import { KelompokEkstra } from "./ekstra";

const versiBaruKosong = (): VersiUtama => ({
  sku: "",
  nama: "",
  deskripsi: "",
  foto_path: null,
  kategori_id: null,
  kategori_nama: "",
  satuan_id: null,
  satuan_nama: "",
  harga: hargaKosong(null),
  favorit: false,
  jual_semua: true,
  outlet_ids: [],
  ekstra_ids: [],
  resep: { master: [], bahan: [] },
});

export function FormUtama({
  item,
  data,
  boleh,
  kembali,
  simpan,
  hapus,
  batalJadwal,
  ubahWaktuJadwal,
  muatUlang,
  galatServer,
}: {
  item: UtamaItem | null;
  data: DataProdukMuat;
  boleh: boolean;
  kembali: () => void;
  simpan: (versi: VersiUtama, cara: CaraSimpan) => Promise<void>;
  hapus?: () => void;
  batalJadwal?: () => Promise<void>;
  ubahWaktuJadwal?: (waktu: string) => Promise<void>;
  muatUlang: () => Promise<void>;
  galatServer?: string;
}) {
  const [asal] = useState<VersiUtama>(() => (item ? versiFormulirOutlet(item, data.outlets) : versiBaruKosong()));
  const [d, setD] = useState<VersiUtama>(asal);
  const [kasirAktif, setKasirAktif] = useState(() => !item || item.tampil || terjadwalMenunggu(item.jadwal));
  const [membacaFoto, setMembacaFoto] = useState(false);
  const [galatFoto, setGalatFoto] = useState("");
  const [konfirmasiMati, setKonfirmasiMati] = useState(false);

  const baru = !item;
  const jadwalWaktu = item && terjadwalMenunggu(item.jadwal) ? item.jadwal!.waktu : undefined;
  const berubah =
    JSON.stringify(d) !== JSON.stringify(asal) ||
    kasirAktif !== (!item || item.tampil || terjadwalMenunggu(item.jadwal));

  const ubah = (patch: Partial<VersiUtama>) => {
    if (!boleh) return;
    setD((lama) => ({ ...lama, ...patch }));
  };

  const namaLain = [
    ...data.utama.filter((m) => m.id !== item?.id).flatMap((m) => semuaVersiItem(m).map((v) => v.nama)),
    ...data.paket.flatMap((p) => semuaVersiItem(p).map((v) => v.nama)),
  ];
  const skuLain = [
    ...data.utama.filter((m) => m.id !== item?.id).flatMap((m) => semuaVersiItem(m).map((v) => v.sku)),
    ...data.paket.flatMap((p) => semuaVersiItem(p).map((v) => v.sku)),
  ];

  const masalahNama = membacaFoto
    ? "Tunggu sampai foto selesai diunggah."
    : !d.nama.trim()
      ? "Isi nama produk."
      : namaLain.some((n) => normalTeks(n) === normalTeks(d.nama))
        ? "Nama ini sudah dipakai."
        : d.sku.trim() && skuLain.some((s) => normalTeks(s) === normalTeks(d.sku))
          ? "SKU ini sudah dipakai."
          : undefined;

  const masalahInfo =
    masalahNama ??
    (!d.kategori_id ? "Pilih kategori produk." : !d.satuan_id ? "Pilih satuan produk." : undefined);

  const masalahHarga =
    d.harga.kasir === null
      ? "Isi harga Kasir."
      : data.terhubung_bahan && !d.resep.master.length && !d.resep.bahan.length
        ? "Tambahkan bahan atau master resep sebelum menampilkan produk di menu."
        : undefined;

  const ekstraTerpilih = data.ekstra.filter((e) => d.ekstra_ids.includes(e.id));
  const ekstraWajibKurang = ekstraTerpilih
    .filter((e) => e.berlaku.wajib && (e.status === "aktif" || !!e.jadwal))
    .flatMap((e) => {
      const h = outletTerhalang(d.jual_semua, d.outlet_ids, e.berlaku.jual_semua, e.berlaku.outlet_ids, data.outlets);
      return h ? [{ nama: e.berlaku.nama, ...h }] : [];
    });

  const paketTerhalang = item
    ? data.paket
        .filter((pk) => semuaVersiItem(pk).some((v) => v.isi.some((i) => i.produk_utama_id === item.id)))
        .flatMap((pk) => {
          const h = outletTerhalang(pk.berlaku.jual_semua, pk.berlaku.outlet_ids, d.jual_semua, d.outlet_ids, data.outlets);
          return h ? [{ nama: pk.berlaku.nama, ...h }] : [];
        })
    : [];

  const masalahOutlet =
    !d.jual_semua && !d.outlet_ids.length
      ? "Pilih minimal satu outlet."
      : ekstraWajibKurang.length
        ? ekstraWajibKurang
            .map((w) =>
              w.kurang.length
                ? `Ekstra wajib ${w.nama} tidak dijual di ${w.kurang.join(", ")}.`
                : `Ekstra wajib ${w.nama} hanya dijual di sebagian outlet sehingga outlet baru tidak ikut.`,
            )
            .join(" ")
        : paketTerhalang.length
          ? `Outlet masih dipakai paket: ${paketTerhalang.map((p) => p.nama).join(", ")}.`
          : undefined;

  const tanpaWajib = !ekstraTerpilih.some((e) => e.berlaku.wajib && e.status === "aktif");
  const namaKat = data.kategori.find((k) => k.id === d.kategori_id)?.nama ?? "—";
  const namaSat = data.satuan.find((s) => s.id === d.satuan_id)?.nama ?? "—";
  const kodeOutlet = kodeDijualOutlet(d.jual_semua, d.outlet_ids, data.outlets);
  const modalList = modalResepLintasOutlet(d.resep, kodeOutlet, data.bahan, data.master_resep);
  const modalTeks = formatModalRentang(modalList);
  const margin = marginKotorProduk(d.harga.kasir, modalList);

  function catatanOutlet(kode: string, dipilih: boolean): CatatanOutlet[] {
    const out: CatatanOutlet[] = [];
    for (const e of ekstraTerpilih) {
      if (e.berlaku.jual_semua || e.berlaku.outlet_ids.includes(kode)) continue;
      if (dipilih && e.berlaku.wajib) {
        out.push({ teks: `Ekstra wajib tidak dijual di sini: ${e.berlaku.nama}.`, nada: "tolak" });
      } else if (dipilih) {
        out.push({ teks: `Ekstra tidak dijual di sini: ${e.berlaku.nama}. Produk tetap dijual.` });
      }
    }
    if (!dipilih) {
      const pk = paketTerhalang.filter((p) => p.kurang.includes(kode)).map((p) => p.nama);
      if (pk.length) out.push({ teks: `Masih menjadi isi paket di sini: ${pk.join(", ")}.`, nada: "tolak" });
    }
    return out;
  }

  const bagian: BagianForm[] = [
    {
      judul: "Informasi",
      ringkas: `${d.nama || "Belum ada nama"} · ${namaKat} · ${namaSat}`,
      masalah: masalahInfo,
      isi: (
        <div className="grid min-w-0 gap-4 md:grid-cols-[11rem_minmax(0,1fr)]">
          <FotoProduk
            fotoPath={d.foto_path}
            boleh={boleh}
            membaca={membacaFoto}
            setMembaca={setMembacaFoto}
            setGalat={setGalatFoto}
            ubah={(foto_path) => ubah({ foto_path })}
          />
          <div className="grid min-w-0 gap-4 md:grid-cols-2">
            <Isian label="Nama *">
              <Input aria-label="Nama produk" disabled={!boleh} value={d.nama} onChange={(e) => ubah({ nama: e.target.value })} />
            </Isian>
            <Isian label="Kategori *">
              <KategoriProduk
                daftar={data.kategori}
                nilai={d.kategori_id ?? ""}
                boleh={boleh}
                muatUlang={muatUlang}
                pilih={(kategori_id) => ubah({ kategori_id: kategori_id || null })}
              />
            </Isian>
            <Isian label="Satuan *">
              <SatuanProduk
                daftar={data.satuan}
                label="Satuan produk"
                nilai={d.satuan_id ?? ""}
                boleh={boleh}
                muatUlang={muatUlang}
                pilih={(satuan_id) => ubah({ satuan_id: satuan_id || null })}
              />
            </Isian>
            <Isian label="SKU">
              <Input
                aria-label="SKU"
                disabled={!boleh}
                placeholder="Otomatis bila dikosongkan"
                value={d.sku}
                onChange={(e) => ubah({ sku: e.target.value })}
              />
            </Isian>
            <div className="min-w-0 md:col-span-2">
              <Isian label="Deskripsi">
                <Textarea
                  className={latarIsian}
                  disabled={!boleh}
                  value={d.deskripsi}
                  onChange={(e) => ubah({ deskripsi: e.target.value })}
                />
              </Isian>
            </div>
          </div>
        </div>
      ),
    },
    {
      judul: "Harga dan resep",
      pendek: "Harga",
      ringkas: d.harga.kasir === null ? "Harga belum diisi" : `Kasir ${formatHargaTeks(d.harga.kasir, true)}`,
      masalah: masalahHarga,
      isi: (
        <div className="min-w-0 space-y-4">
          <div className="grid items-end gap-3 md:grid-cols-[minmax(0,16rem)_auto] md:justify-start">
            <Isian label="Harga Kasir *">
              <Angka
                uang
                wajib
                value={hargaKeTeks(d.harga.kasir)}
                disabled={!boleh}
                ubah={(v) => ubah({ harga: { ...d.harga, kasir: teksKeHarga(v) } })}
              />
            </Isian>
            <DialogHargaSaluran
              nama={d.nama}
              harga={d.harga}
              boleh={boleh}
              ubah={(harga) => ubah({ harga })}
            />
          </div>
          <PenyuntingResep
            nilai={d.resep}
            ubah={(resep) => ubah({ resep })}
            boleh={boleh}
            daftarMaster={data.master_resep}
            daftarBahan={data.bahan}
            outletIds={kodeOutlet}
            terhubungBahan={data.terhubung_bahan}
          />
          {margin.rugi && (
            <p role="status" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              Harga jual Kasir di bawah harga modal di salah satu outlet ({modalTeks}).
            </p>
          )}
        </div>
      ),
    },
    {
      judul: "Ekstra",
      ringkas: d.ekstra_ids.length ? `${d.ekstra_ids.length} kelompok Ekstra` : "Belum ada Ekstra",
      isi: (
        <div className="space-y-3">
          <KelompokEkstra
            nilai={d.ekstra_ids}
            ubah={(ekstra_ids) => ubah({ ekstra_ids })}
            daftarEkstra={data.ekstra}
            boleh={boleh}
          />
          {tanpaWajib && (
            <p role="status" className="text-sm text-action-primary">
              Belum ada kelompok Ekstra wajib. Produk tetap bisa ditampilkan.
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
            paketTerhalang.length
              ? { judul: "Bereskan dulu di Produk Paket", baris: paketTerhalang.map((p) => p.nama) }
              : undefined
          }
          ubah={(jual_semua, outlet_ids) => ubah({ jual_semua, outlet_ids })}
        />
      ),
    },
    {
      judul: "Periksa dan tampilkan",
      pendek: "Periksa",
      ringkas: d.favorit ? "Favorit" : "Bukan favorit",
      isi: (
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          <SakelarKasir aktif={kasirAktif} ubah={setKasirAktif} disabled={!boleh} />
          <fieldset disabled={!boleh} className="min-w-0 rounded-lg border bg-background p-3 disabled:opacity-60">
            <Isian label="Produk Favorit">
              <Sakelar
                label="Produk Favorit"
                aktif={d.favorit}
                ubah={(favorit) => ubah({ favorit })}
              />
            </Isian>
            <p className="mt-2 text-xs text-muted-foreground">
              Produk ditandai dan mudah ditemukan di menu kasir.
            </p>
          </fieldset>
        </div>
      ),
    },
  ];

  const samping = {
    angka: "margin" as const,
    baris: [
      ["Nama", d.nama.trim() || "—"],
      ["Kategori", namaKat],
      ["Harga jual", d.harga.kasir === null ? "—" : formatHargaTeks(d.harga.kasir, true)],
      ["Ekstra", d.ekstra_ids.length ? `${d.ekstra_ids.length} kelompok` : "—"],
      ["Outlet", d.jual_semua ? "Semua" : kodeOutlet.join(", ") || "—"],
      ["Tampil di kasir", kasirAktif ? "Ya" : "Tidak"],
      ...(jadwalWaktu ? ([["Jadwal", formatWaktuWIB(jadwalWaktu).replace(" WIB", "")]] as const) : []),
      ["Harga modal", modalTeks],
      ["Margin kotor", margin.teks],
    ] as const,
  };

  return (
    <>
      <FormulirBagian
        judul="Produk Utama"
        identitas={item ? `${item.berlaku.sku} · ${item.berlaku.nama}` : "Data baru"}
        status={item?.tampil ? "Tampil" : "Tidak tampil"}
        statusTambahan={
          item && (
            <LabelJadwalKepala
              jadwal={item.jadwal}
              punyaDraf={!!item.draf}
              tayang={item.tampil}
              kata="tampil"
              boleh={boleh}
              beda={item.jadwal && item.tampil ? bedaUtama(item.berlaku, item.jadwal.versi, data.outlets, data.bahan) : []}
              batalJadwal={batalJadwal}
              ubahWaktu={ubahWaktuJadwal}
            />
          )
        }
        boleh={boleh}
        berubah={berubah}
        kembali={kembali}
        hapus={hapus}
        ringkasan={<AngkaBilah label="Harga modal" nilai={modalTeks} />}
        samping={samping}
        bagian={bagian}
        namaData={d.nama.trim()}
        sudahTayang={!!item?.tampil}
        jadwalWaktu={jadwalWaktu}
        masalahSimpan={masalahNama}
        galat={galatFoto || galatServer}
        riwayat={!baru && <RiwayatPerubahan data={item?.riwayat} />}
        mati={
          kasirAktif
            ? undefined
            : () => {
                if (item && (item.tampil || terjadwalMenunggu(item.jadwal))) setKonfirmasiMati(true);
                else void simpan(d, { mode: "mati" });
              }
        }
        simpan={(cara) => void simpan(d, cara)}
      />
      <KonfirmasiMatikanKasir
        open={konfirmasiMati}
        nama={d.nama.trim() || "produk ini"}
        jadwalWaktu={jadwalWaktu}
        tutup={() => setKonfirmasiMati(false)}
        konfirmasi={() => {
          setKonfirmasiMati(false);
          void simpan(d, { mode: "mati" });
        }}
      />
    </>
  );
}

