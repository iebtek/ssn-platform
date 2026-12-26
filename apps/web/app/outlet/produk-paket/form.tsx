"use client";

import { useState } from "react";
import { Input } from "../../gaya/b/_ui/input";
import { Angka } from "../../central-kitchen/bahan-baku/angka";
import { AngkaBilah } from "../../central-kitchen/_bersama/angka-bilah";
import { Isian, Sakelar } from "../../central-kitchen/_bersama/induk";
import {
  semuaVersiItem,
  terjadwalMenunggu,
  versiFormulirOutlet,
  type CaraSimpan,
  type DataProdukMuat,
  type PaketItem,
  type VersiPaket,
} from "../_bersama/data-produk";
import {
  formatHargaTeks,
  formatModalRentang,
  formatWaktuWIB,
  hargaKeTeks,
  hargaKosong,
  hitungModalPaketOutlet,
  kodeDijualOutlet,
  menjualDiOutlet,
  normalTeks,
  outletTerhalang,
  teksKeHarga,
} from "../_bersama/produk-logika";
import { DijualOutlet, type CatatanOutlet } from "../_produk/dijual-outlet";
import { FormulirBagian, type BagianForm } from "../_produk/formulir-bagian";
import { FotoProduk } from "../_produk/foto-produk";
import { DialogHargaSaluran } from "../_produk/harga-saluran";
import { KategoriProduk } from "../_produk/kategori-satuan";
import { RiwayatPerubahan } from "../_produk/riwayat";
import { KonfirmasiMatikanKasir, LabelJadwalKepala, SakelarKasir } from "../_produk/terbit-ui";
import { bedaPaket } from "../_produk/beda";
import { IsiPaket } from "./isi";

const versiKosong = (): VersiPaket => ({
  sku: "",
  nama: "",
  deskripsi: "",
  foto_path: null,
  kategori_id: null,
  kategori_nama: "",
  harga: hargaKosong(null),
  favorit: false,
  jual_semua: true,
  outlet_ids: [],
  isi: [],
});

export function FormPaket({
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
  item: PaketItem | null;
  data: DataProdukMuat;
  boleh: boolean;
  kembali: () => void;
  simpan: (versi: VersiPaket, cara: CaraSimpan) => Promise<void>;
  hapus?: () => void;
  batalJadwal?: () => Promise<void>;
  ubahWaktuJadwal?: (waktu: string) => Promise<void>;
  muatUlang: () => Promise<void>;
  galatServer?: string;
}) {
  const [asal] = useState<VersiPaket>(() => (item ? versiFormulirOutlet(item, data.outlets) : versiKosong()));
  const [d, setD] = useState<VersiPaket>(asal);
  const [kasirAktif, setKasirAktif] = useState(() => !item || item.tampil || terjadwalMenunggu(item.jadwal));
  const [membacaFoto, setMembacaFoto] = useState(false);
  const [galatFoto, setGalatFoto] = useState("");
  const [konfirmasiMati, setKonfirmasiMati] = useState(false);

  const baru = !item;
  const jadwalWaktu = item && terjadwalMenunggu(item.jadwal) ? item.jadwal!.waktu : undefined;
  const berubah =
    JSON.stringify(d) !== JSON.stringify(asal) ||
    kasirAktif !== (!item || item.tampil || terjadwalMenunggu(item.jadwal));

  const ubah = (patch: Partial<VersiPaket>) => {
    if (!boleh) return;
    setD((lama) => ({ ...lama, ...patch }));
  };

  const namaLain = [
    ...data.paket.filter((p) => p.id !== item?.id).flatMap((p) => semuaVersiItem(p).map((v) => v.nama)),
    ...data.utama.flatMap((u) => semuaVersiItem(u).map((v) => v.nama)),
  ];
  const skuLain = [
    ...data.paket.filter((p) => p.id !== item?.id).flatMap((p) => semuaVersiItem(p).map((v) => v.sku)),
    ...data.utama.flatMap((u) => semuaVersiItem(u).map((v) => v.sku)),
  ];

  const masalahNama = membacaFoto
    ? "Tunggu sampai foto selesai diunggah."
    : !d.nama.trim()
      ? "Isi nama paket."
      : namaLain.some((n) => normalTeks(n) === normalTeks(d.nama))
        ? "Nama ini sudah dipakai."
        : d.sku.trim() && skuLain.some((s) => normalTeks(s) === normalTeks(d.sku))
          ? "Kode/SKU ini sudah dipakai."
          : undefined;

  const masalahInfo = masalahNama ?? (!d.kategori_id ? "Pilih kategori paket." : undefined);

  const isiProduk = data.utama.filter((m) => d.isi.some((row) => row.produk_utama_id === m.id));
  const masalahIsi = !d.isi.length
    ? "Tambahkan minimal satu produk ke dalam paket."
    : d.isi.some((i) => i.jumlah < 1)
      ? "Jumlah isi paket minimal 1."
      : d.harga.kasir === null
        ? "Isi harga Kasir."
        : undefined;

  const isiTidakSemua = isiProduk.filter((m) => !m.berlaku.jual_semua).map((m) => m.berlaku.nama);
  const semuaTerkunci = isiTidakSemua.length
    ? `Tidak bisa Semua Outlet karena ${isiTidakSemua.join(", ")} hanya dijual di sebagian outlet.`
    : undefined;

  const isiKurangOutlet = isiProduk.flatMap((m) => {
    const h = outletTerhalang(d.jual_semua, d.outlet_ids, m.berlaku.jual_semua, m.berlaku.outlet_ids, data.outlets);
    return h ? [{ nama: m.berlaku.nama, ...h }] : [];
  });

  const masalahOutlet =
    !d.jual_semua && !d.outlet_ids.length
      ? "Pilih minimal satu outlet."
      : isiKurangOutlet.length
        ? `Paket hanya bisa dijual di outlet yang menjual seluruh isinya: ${isiKurangOutlet
            .map((k) => (k.kurang.length ? `${k.nama} tidak dijual di ${k.kurang.join(", ")}` : k.nama))
            .join("; ")}.`
        : undefined;

  const kodeOutlet = kodeDijualOutlet(d.jual_semua, d.outlet_ids, data.outlets);
  const namaKat = data.kategori.find((k) => k.id === d.kategori_id)?.nama ?? "—";

  const kurangDiOutlet = (kode: string) =>
    isiProduk
      .filter((m) => !menjualDiOutlet(m.berlaku.jual_semua, m.berlaku.outlet_ids, kode, data.outlets))
      .map((m) => m.berlaku.nama);

  function catatanOutlet(kode: string): CatatanOutlet[] {
    const kurang = kurangDiOutlet(kode);
    return kurang.length
      ? [{ teks: `Isi tidak dijual di sini: ${kurang.join(", ")}.`, nada: "tolak" }]
      : [];
  }

  const bagian: BagianForm[] = [
    {
      judul: "Informasi",
      ringkas: `${d.nama || "Belum ada nama"} · ${namaKat}`,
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
            <div className="md:col-span-2">
              <Isian label="Nama paket *">
                <Input aria-label="Nama paket" disabled={!boleh} value={d.nama} onChange={(e) => ubah({ nama: e.target.value })} />
              </Isian>
            </div>
            <Isian label="Kategori *">
              <KategoriProduk
                daftar={data.kategori}
                nilai={d.kategori_id ?? ""}
                boleh={boleh}
                muatUlang={muatUlang}
                pilih={(kategori_id) => ubah({ kategori_id: kategori_id || null })}
              />
            </Isian>
            <Isian label="Kode / SKU">
              <Input
                aria-label="Kode paket"
                disabled={!boleh}
                placeholder="Otomatis bila dikosongkan"
                value={d.sku}
                onChange={(e) => ubah({ sku: e.target.value })}
              />
            </Isian>
          </div>
        </div>
      ),
    },
    {
      judul: "Isi paket dan harga",
      pendek: "Isi & harga",
      ringkas: d.isi.length ? `${d.isi.length} produk · Kasir ${formatHargaTeks(d.harga.kasir, true)}` : "Belum ada isi paket",
      masalah: masalahIsi,
      isi: (
        <div className="min-w-0 space-y-5">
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
          <IsiPaket
            daftarUtama={data.utama}
            daftarBahan={data.bahan}
            daftarMaster={data.master_resep}
            outletIds={kodeOutlet}
            isi={d.isi}
            boleh={boleh}
            ubah={(isi) => ubah({ isi })}
          />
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
          semuaTerkunci={semuaTerkunci}
          terkunci={(kode) => kurangDiOutlet(kode).length > 0}
          catatan={catatanOutlet}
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
              Paket ditandai dan mudah ditemukan di menu kasir.
            </p>
          </fieldset>
        </div>
      ),
    },
  ];

  const samping = {
    baris: [
      ["Nama", d.nama.trim() || "—"],
      ["Kategori", namaKat],
      ["Harga jual", d.harga.kasir === null ? "—" : formatHargaTeks(d.harga.kasir, true)],
      ["Isi paket", d.isi.length ? `${d.isi.length} produk` : "—"],
      ["Outlet", d.jual_semua ? "Semua" : kodeOutlet.join(", ") || "—"],
      ["Tampil di kasir", kasirAktif ? "Ya" : "Tidak"],
      ...(jadwalWaktu ? ([["Jadwal", formatWaktuWIB(jadwalWaktu).replace(" WIB", "")]] as const) : []),
      ["Harga modal", formatModalRentang(kodeOutlet.map((oid) => hitungModalPaketOutlet(d.isi, oid, data.utama, data.bahan, data.master_resep)))],
    ] as const,
  };

  return (
    <>
      <FormulirBagian
        judul="Produk Paket"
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
              beda={item.jadwal && item.tampil ? bedaPaket(item.berlaku, item.jadwal.versi, data.outlets) : []}
              batalJadwal={batalJadwal}
              ubahWaktu={ubahWaktuJadwal}
            />
          )
        }
        boleh={boleh}
        berubah={berubah}
        kembali={kembali}
        hapus={hapus}
        ringkasan={<AngkaBilah label="Harga modal" nilai={formatModalRentang(kodeOutlet.map((oid) => hitungModalPaketOutlet(d.isi, oid, data.utama, data.bahan, data.master_resep)))} />}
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
        nama={d.nama.trim() || "paket ini"}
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

