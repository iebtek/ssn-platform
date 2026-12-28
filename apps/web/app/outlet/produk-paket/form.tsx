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
  type PaketItem,
  type VersiPaket,
} from "../_bersama/data-produk";
import {
  bahanKurangOutlet,
  formatHargaTeks,
  formatModalRentang,
  formatRupiahProduk,
  formatWaktuWIB,
  hargaKeTeks,
  hargaKosong,
  hitungModalPaketOutlet,
  kodeDijualOutlet,
  marginKotorProduk,
  menjualDiOutlet,
  normalTeks,
  outletHargaDiBawahModal,
  outletTerhalang,
  pernahTerbit,
  teksKeHarga,
} from "../_bersama/produk-logika";
import { bedaPaket } from "../_produk/beda";
import { DijualOutlet, PeringatanBelumTampil, type BelumTampil, type CatatanOutlet } from "../_produk/dijual-outlet";
import { Bidang, FormulirBagian, type BagianForm, type Masalah } from "../_produk/formulir-bagian";
import { FotoProduk } from "../_produk/foto-produk";
import { DialogHargaSaluran } from "../_produk/harga-saluran";
import { KategoriProduk } from "../_produk/kategori-satuan";
import { ModalOutlet } from "../_produk/modal-outlet";
import { RiwayatPerubahan } from "../_produk/riwayat";
import { KonfirmasiMatikanKasir, LabelJadwalKepala, SakelarKasir } from "../_produk/terbit-ui";
import { IsiPaket, jumlahIsiSah } from "./isi";

const versiKosong = (): VersiPaket => ({
  sku: "",
  nama: "",
  deskripsi: "",
  foto_path: null,
  kategori_id: null,
  kategori_nama: "",
  harga: hargaKosong(null),
  harga_saluran_aktif: false,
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
  const [galatBidang, setGalatBidang] = useState<Masalah>();

  const baru = !item;
  const sudahTerbit = !!item && pernahTerbit(item.tampil, item.riwayat);
  const jadwalWaktu = item && terjadwalMenunggu(item.jadwal) ? item.jadwal!.waktu : undefined;
  const berubah =
    JSON.stringify(d) !== JSON.stringify(asal) ||
    kasirAktif !== (!item || item.tampil || terjadwalMenunggu(item.jadwal));

  const ubah = (patch: Partial<VersiPaket>) => {
    if (!boleh) return;
    setD((lama) => ({ ...lama, ...patch }));
    setGalatBidang(undefined);
  };

  const namaLain = [
    ...data.paket.filter((p) => p.id !== item?.id).flatMap((p) => semuaVersiItem(p).map((v) => v.nama)),
    ...data.utama.flatMap((u) => semuaVersiItem(u).map((v) => v.nama)),
  ];
  const skuLain = [
    ...data.paket.filter((p) => p.id !== item?.id).flatMap((p) => semuaVersiItem(p).map((v) => v.sku)),
    ...data.utama.flatMap((u) => semuaVersiItem(u).map((v) => v.sku)),
  ];

  const masalahNama: Masalah | undefined = membacaFoto
    ? { bidang: "foto", pesan: "Tunggu sampai foto selesai diunggah." }
    : !d.nama.trim()
      ? { bidang: "nama", pesan: "Isi nama produk." }
      : namaLain.some((n) => normalTeks(n) === normalTeks(d.nama))
        ? { bidang: "nama", pesan: "Nama ini sudah dipakai." }
        : d.sku.trim() && skuLain.some((s) => normalTeks(s) === normalTeks(d.sku))
          ? { bidang: "sku", pesan: "SKU ini sudah dipakai." }
          : undefined;

  const masalahInfo: Masalah | undefined =
    masalahNama ?? (!d.kategori_id ? { bidang: "kategori", pesan: "Pilih kategori produk." } : undefined);

  const salahJumlah = d.isi.findIndex((i) => !jumlahIsiSah(i.jumlah));
  const masalahIsi: Masalah | undefined = !d.isi.length
    ? { bidang: "isi", pesan: "Tambahkan minimal satu produk ke dalam paket." }
    : salahJumlah >= 0
      ? { bidang: "isi", indeks: salahJumlah, pesan: "Jumlah harus berupa bilangan bulat minimal 1." }
      : d.isi.some((i) => !data.utama.some((m) => m.id === i.produk_utama_id))
        ? { bidang: "isi", pesan: "Periksa kembali isi paket." }
        : undefined;

  const masalahHarga: Masalah | undefined =
    d.harga.kasir === null ? { bidang: "harga", pesan: "Isi harga Kasir." } : undefined;

  const isiProduk = data.utama.filter((m) => d.isi.some((row) => row.produk_utama_id === m.id));
  const isiTidakSemua = isiProduk.filter((m) => !m.berlaku.jual_semua).map((m) => m.berlaku.nama);
  const semuaTerkunci = isiTidakSemua.length
    ? '"Semua" tidak bisa dipilih karena ' + isiTidakSemua.join(", ") + " hanya dijual di sebagian outlet."
    : undefined;

  const isiKurangOutlet = isiProduk.flatMap((m) => {
    const h = outletTerhalang(d.jual_semua, d.outlet_ids, m.berlaku.jual_semua, m.berlaku.outlet_ids, data.outlets);
    return h ? [{ nama: m.berlaku.nama, ...h }] : [];
  });

  const kodeOutlet = kodeDijualOutlet(d.jual_semua, d.outlet_ids, data.outlets);
  const labelOutlet = (kode: string) => {
    const o = data.outlets.find((x) => x.id === kode);
    return o ? o.id + " " + o.nama : kode;
  };
  const sebabBahanOutlet = (kode: string) => {
    if (!data.terhubung_bahan) return "";
    return isiProduk
      .flatMap((m) => {
        const ekstraAktif = data.ekstra.filter(
          (e) =>
            m.berlaku.ekstra_ids.includes(e.id) &&
            (e.status === "aktif" || !!e.jadwal) &&
            kodeDijualOutlet(e.berlaku.jual_semua, e.berlaku.outlet_ids, data.outlets).includes(kode),
        );
        const reseps = [m.berlaku.resep, ...ekstraAktif.flatMap((e) => e.berlaku.pilihan.map((p) => p.resep))];
        const kurang = bahanKurangOutlet(reseps, kode, data.bahan, data.master_resep);
        return kurang.length ? [m.berlaku.nama + ", bahan belum berlaku: " + kurang.join(", ")] : [];
      })
      .join("; ");
  };
  const belumTampil: BelumTampil[] = kodeOutlet.flatMap((kode) => {
    const sebab = sebabBahanOutlet(kode);
    const o = data.outlets.find((x) => x.id === kode);
    return sebab ? [{ kode, nama: o?.nama ?? kode, sebab }] : [];
  });
  const masalahOutlet: Masalah | undefined =
    !d.jual_semua && !d.outlet_ids.length
      ? { bidang: "outlet", pesan: "Pilih minimal satu outlet." }
      : d.jual_semua && semuaTerkunci
        ? { bidang: "outlet", pesan: semuaTerkunci + ' Pakai "Sebagian", lalu tentukan outletnya.' }
        : isiKurangOutlet.length
          ? {
              bidang: "outlet",
              pesan:
                "Paket hanya bisa dijual di outlet yang menjual seluruh isinya: " +
                isiKurangOutlet
                  .map((k) => (k.kurang.length ? k.nama + " tidak dijual di " + k.kurang.join(", ") : k.nama))
                  .join("; ") +
                ".",
            }
          : undefined;

  const namaKat = data.kategori.find((k) => k.id === d.kategori_id)?.nama ?? "—";
  const kurangDiOutlet = (kode: string) =>
    isiProduk
      .filter((m) => !menjualDiOutlet(m.berlaku.jual_semua, m.berlaku.outlet_ids, kode, data.outlets))
      .map((m) => m.berlaku.nama);

  function catatanOutlet(kode: string, dipilih: boolean): CatatanOutlet[] {
    const out: CatatanOutlet[] = [];
    const kurang = kurangDiOutlet(kode);
    const bahan = sebabBahanOutlet(kode);
    if (kurang.length) out.push({ teks: "Isi tidak dijual di sini: " + kurang.join(", ") + ".", nada: "tolak" });
    if (bahan) {
      out.push(
        dipilih
          ? { teks: "Belum bisa tampil. " + bahan + ".", nada: "awas" }
          : { teks: bahan + "." },
      );
    }
    return out;
  }

  const tanpaResep = isiProduk.every((m) => !m.berlaku.resep.bahan.length && !m.berlaku.resep.master.length);
  const biayaOutlet = kodeOutlet.map((kode) => ({
    kode,
    modal: hitungModalPaketOutlet(d.isi, kode, data.utama, data.bahan, data.master_resep),
  }));
  const modalTeks = !d.isi.length || tanpaResep ? "—" : formatModalRentang(biayaOutlet.map((o) => o.modal));
  const totalSatuan = (() => {
    if (!d.isi.length) return null;
    let total = 0;
    for (const row of d.isi) {
      if (!jumlahIsiSah(row.jumlah)) return null;
      const m = data.utama.find((u) => u.id === row.produk_utama_id);
      if (!m || m.berlaku.harga.kasir === null) return null;
      total += m.berlaku.harga.kasir * row.jumlah;
    }
    return total;
  })();
  const hemat = totalSatuan !== null && d.harga.kasir !== null ? totalSatuan - d.harga.kasir : null;
  const rendah = outletHargaDiBawahModal(d.harga, biayaOutlet, d.harga_saluran_aktif);
  const margin = marginKotorProduk(d.harga.kasir, biayaOutlet.map((o) => o.modal));
  const isiTeks = d.isi
    .map((i) => {
      const nama = data.utama.find((m) => m.id === i.produk_utama_id)?.berlaku.nama ?? "Produk tidak ditemukan";
      return jumlahIsiSah(i.jumlah) ? i.jumlah + "× " + nama : nama;
    })
    .join(", ");

  const bagian: BagianForm[] = [
    {
      judul: "Informasi",
      ringkas: (d.nama || "Belum ada nama") + " · " + namaKat,
      rinci: namaKat + " · " + (d.sku.trim() ? "SKU " + d.sku.trim() : "SKU otomatis"),
      masalah: masalahInfo,
      isi: (
        <div className="grid min-w-0 gap-4 md:grid-cols-[11rem_minmax(0,1fr)]">
          <Bidang nama="foto" galat={galatBidang}>
            <FotoProduk
              fotoPath={d.foto_path}
              boleh={boleh}
              membaca={membacaFoto}
              setMembaca={setMembacaFoto}
              setGalat={setGalatFoto}
              ubah={(foto_path) => ubah({ foto_path })}
            />
          </Bidang>
          <div data-isian-info className="grid min-w-0 gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <Bidang nama="nama" galat={galatBidang}>
                <Isian label="Nama paket *">
                  <Input aria-label="Nama paket" disabled={!boleh} value={d.nama} onChange={(e) => ubah({ nama: e.target.value })} />
                </Isian>
              </Bidang>
            </div>
            <Bidang nama="kategori" galat={galatBidang}>
              <Isian label="Kategori *">
                <KategoriProduk
                  daftar={data.kategori}
                  nilai={d.kategori_id ?? ""}
                  boleh={boleh}
                  muatUlang={muatUlang}
                  pilih={(kategori_id) => ubah({ kategori_id: kategori_id || null })}
                />
              </Isian>
            </Bidang>
            <Bidang nama="sku" galat={galatBidang}>
              <Isian label="Kode / SKU">
                <Input
                  aria-label="Kode paket"
                  disabled={!boleh}
                  placeholder="Otomatis bila dikosongkan"
                  value={d.sku}
                  onChange={(e) => ubah({ sku: e.target.value })}
                />
              </Isian>
            </Bidang>
            <div className="min-w-0 md:col-span-2">
              <Isian label="Deskripsi">
                <Textarea
                  className={latarIsian + " md:min-h-28"}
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
      judul: "Isi paket",
      pendek: "Isi",
      ringkas: d.isi.length ? d.isi.length + " produk di dalam paket" : "Belum ada isi",
      masalah: masalahIsi,
      isi: (
        <Bidang nama="isi" galat={galatBidang} className="min-w-0 space-y-4">
          <IsiPaket
            daftarUtama={data.utama}
            daftarBahan={data.bahan}
            daftarMaster={data.master_resep}
            outletIds={kodeOutlet}
            isi={d.isi}
            boleh={boleh}
            ubah={(isi) => ubah({ isi })}
          />
        </Bidang>
      ),
    },
    {
      judul: "Harga",
      pendek: "Harga",
      ringkas:
        d.harga.kasir === null
          ? "Harga belum diisi"
          : "Kasir " + formatHargaTeks(d.harga.kasir, true) + " · modal " + modalTeks,
      rinci:
        totalSatuan === null
          ? "Total harga satuan belum ada"
          : "Total harga satuan " +
            formatRupiahProduk(totalSatuan) +
            (hemat === null ? "" : " · " + (hemat < 0 ? "lebih mahal " : "hemat ") + formatRupiahProduk(Math.abs(hemat))),
      masalah: masalahHarga,
      isi: (
        <div className="min-w-0 space-y-4">
          <Bidang nama="harga" galat={galatBidang}>
            <div className="grid items-end gap-3 md:grid-cols-[minmax(0,16rem)_auto] md:justify-start">
              <div className="min-w-0 [&_input]:h-9">
                <Isian label="Harga Kasir *">
                  <Angka
                    uang
                    wajib
                    value={hargaKeTeks(d.harga.kasir)}
                    disabled={!boleh}
                    ubah={(v) => ubah({ harga: { ...d.harga, kasir: teksKeHarga(v) } })}
                  />
                </Isian>
              </div>
              <DialogHargaSaluran
                nama={d.nama}
                harga={d.harga}
                aktif={d.harga_saluran_aktif ?? true}
                boleh={boleh}
                ubah={(harga) => ubah({ harga })}
                ubahAktif={(harga_saluran_aktif) => ubah({ harga_saluran_aktif })}
              />
            </div>
          </Bidang>
          <dl
            data-ringkasan-harga
            className="grid min-w-0 divide-y rounded-lg border bg-background sm:grid-cols-3 sm:divide-x sm:divide-y-0"
          >
            {[
              ["Total harga satuan", totalSatuan === null ? "—" : formatRupiahProduk(totalSatuan)],
              ["Harga paket", d.harga.kasir === null ? "—" : formatRupiahProduk(d.harga.kasir)],
              [
                hemat !== null && hemat < 0 ? "Lebih mahal" : "Hemat",
                hemat === null ? "—" : formatRupiahProduk(Math.abs(hemat)),
              ],
            ].map(([label, angka]) => (
              <div key={label} className="flex items-center justify-between gap-3 px-3 py-2 sm:block sm:px-4">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="text-base font-semibold tabular-nums">{angka}</dd>
              </div>
            ))}
          </dl>
          {data.terhubung_bahan && (
            <ModalOutlet biaya={biayaOutlet} outlets={data.outlets} kosong={tanpaResep} />
          )}
          {rendah.length > 0 && (
            <p role="status" className="text-sm text-action-primary">
              Harga paket di bawah harga modal di {rendah.map(labelOutlet).join(", ")}. Paket tetap bisa ditampilkan.
            </p>
          )}
          {hemat !== null && hemat < 0 && (
            <p role="status" className="text-sm text-action-primary">
              Harga paket lebih mahal dari total harga satuan. Paket tetap bisa ditampilkan.
            </p>
          )}
        </div>
      ),
    },
    {
      judul: "Pilih Outlet",
      pendek: "Outlet",
      ringkas: d.jual_semua ? "Semua Outlet (outlet baru ikut)" : kodeOutlet.join(", ") || "Belum dipilih",
      rinci: d.jual_semua ? "Semua" : kodeOutlet.join(", ") || "Belum ada outlet dipilih",
      perluDicek: belumTampil.length > 0,
      peringatan: belumTampil.length ? <PeringatanBelumTampil belum={belumTampil} /> : undefined,
      masalah: masalahOutlet,
      isi: (
        <Bidang nama="outlet" galat={galatBidang}>
          <DijualOutlet
            tersedia={data.outlets}
            jualSemua={d.jual_semua}
            outletIds={d.outlet_ids}
            boleh={boleh}
            semuaTerkunci={semuaTerkunci}
            terkunci={(kode) => kurangDiOutlet(kode).length > 0}
            catatan={catatanOutlet}
            ubah={(jual_semua, outlet_ids) => ubah({ jual_semua, outlet_ids })}
          />
        </Bidang>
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
    angka: "margin" as const,
    rugi: margin.rugi,
    catatan: margin.catatan,
    baris: [
      ["Nama", d.nama.trim() || "—"],
      ["Harga jual", d.harga.kasir === null ? "—" : formatHargaTeks(d.harga.kasir, true)],
      ["Isi paket", isiTeks || "—"],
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
        judul="Produk Paket"
        identitas={item ? item.berlaku.sku + " · " + item.berlaku.nama : "Data baru"}
        status={item?.tampil ? "Tampil" : "Tidak tampil"}
        statusTambahan={
          item && (
            <LabelJadwalKepala
              jadwal={item.jadwal}
              punyaDraf={!!item.draf}
              tayang={item.jadwal ? sudahTerbit : item.tampil}
              kata="tampil"
              boleh={boleh}
              beda={item.jadwal && sudahTerbit ? bedaPaket(item.berlaku, item.jadwal.versi, data.outlets) : []}
              batalJadwal={batalJadwal}
              ubahWaktu={ubahWaktuJadwal}
            />
          )
        }
        boleh={boleh}
        berubah={berubah}
        baru={baru}
        kembali={kembali}
        hapus={hapus}
        ringkasan={<AngkaBilah label="Harga modal" nilai={modalTeks} />}
        samping={samping}
        bagian={bagian}
        namaData={d.nama.trim()}
        sudahTayang={!!item?.tampil}
        jadwalWaktu={jadwalWaktu}
        masalahSimpan={masalahNama}
        infoTerbit={belumTampil.length ? <PeringatanBelumTampil belum={belumTampil} /> : undefined}
        galat={galatFoto || galatServer}
        galatBidang={galatBidang}
        gagal={setGalatBidang}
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
