"use client";

import { useState } from "react";
import { ChevronDown, Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import { cn } from "@ssn/ui/utils";
import { Input } from "../../gaya/b/_ui/input";
import { Angka } from "../../central-kitchen/bahan-baku/angka";
import { AngkaBilah } from "../../central-kitchen/_bersama/angka-bilah";
import { useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { Isian } from "../../central-kitchen/_bersama/induk";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../central-kitchen/_bersama/tabel-dasar";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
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
  bahanKurangOutlet,
  formatHargaTeks,
  formatWaktuWIB,
  hargaKeTeks,
  hargaKosong,
  kodeDijualOutlet,
  normalTeks,
  outletTerhalang,
  resepPunyaDuplikat,
  takaranLengkap,
  teksKeHarga,
} from "../_bersama/produk-logika";
import { bedaEkstra } from "../_produk/beda";
import { DijualOutlet, PeringatanBelumTampil, type BelumTampil, type CatatanOutlet } from "../_produk/dijual-outlet";
import { Bidang, FormulirBagian, type BagianForm, type Masalah } from "../_produk/formulir-bagian";
import { DialogHargaSaluran } from "../_produk/harga-saluran";
import { PenyuntingResep } from "../_produk/resep";
import { RiwayatPerubahan } from "../_produk/riwayat";
import { KonfirmasiMatikanKasir, LabelJadwalKepala, SakelarKasir } from "../_produk/terbit-ui";

const tabelPutih = "bg-background [&_tbody_td]:bg-background [&_thead_th]:bg-muted";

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
  pilihan: [],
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
  const [terbuka, setTerbuka] = useState<string | null>(null);
  const [galatBidang, setGalatBidang] = useState<Masalah>();
  const batalSalin = useBatalUbah();

  const baru = !item;
  const jadwalWaktu = item && terjadwalMenunggu(item.jadwal) ? item.jadwal!.waktu : undefined;
  const berubah =
    JSON.stringify(d) !== JSON.stringify(asal) ||
    kasirAktif !== (!item || item.status === "aktif" || terjadwalMenunggu(item.jadwal));

  const ubah = (patch: Partial<VersiEkstra>) => {
    if (!boleh) return;
    setD((lama) => ({ ...lama, ...patch }));
    setGalatBidang(undefined);
  };

  const gagal = (m?: Masalah) => {
    if (m?.pilihan) setTerbuka(m.pilihan);
    setGalatBidang(m);
  };

  const tambahPilihan = () => {
    const p = pilihanBaru();
    setTerbuka(p.id);
    ubah({ pilihan: [...d.pilihan, p] });
  };

  const hapusPilihan = (id: string) => {
    if (terbuka === id) setTerbuka(null);
    ubah({ pilihan: d.pilihan.filter((p) => p.id !== id) });
  };

  const pilihanSimpan = d.pilihan.map((p) =>
    p.tipe === "baru" ? { ...p, resep: { master: [], bahan: [] } } : p,
  );

  const namaLain = data.ekstra
    .filter((e) => e.id !== item?.id)
    .flatMap((e) => semuaVersiItem(e).map((v) => v.nama));

  const masalahNama: Masalah | undefined = !d.nama.trim()
    ? { bidang: "nama", pesan: "Isi nama kelompok pilihan." }
    : namaLain.some((n) => normalTeks(n) === normalTeks(d.nama))
      ? { bidang: "nama", pesan: "Nama ini sudah dipakai." }
      : undefined;

  const masalahPilihan = (): Masalah | undefined => {
    if (!d.pilihan.length) return { bidang: "pilihan", pesan: "Tambahkan minimal satu pilihan." };
    const salah = (p: PilihanEkstra, pesan: string): Masalah => ({
      bidang: "pilihan-" + p.id,
      pilihan: p.id,
      pesan,
    });
    const tanpaNama = d.pilihan.find((p) => !p.nama.trim());
    if (tanpaNama) return salah(tanpaNama, "Setiap pilihan harus punya nama.");
    const namaArr = d.pilihan.map((p) => normalTeks(p.nama));
    const ganda = d.pilihan.find((p, i) => namaArr.indexOf(normalTeks(p.nama)) !== i);
    if (ganda) return salah(ganda, "Nama ini sudah dipakai.");
    const tanpaHarga = d.pilihan.find((p) => p.harga.kasir === null);
    if (tanpaHarga) return salah(tanpaHarga, "Setiap pilihan harus punya harga Kasir.");
    if (data.terhubung_bahan) {
      const kosong = pilihanSimpan.find(
        (p) => p.tipe === "inventori" && !p.resep.master.length && !p.resep.bahan.length,
      );
      if (kosong) return salah(kosong, "Tambahkan minimal satu bahan untuk " + kosong.nama.trim() + ".");
      const takaranSalah = pilihanSimpan.find((p) => !takaranLengkap(p.resep));
      if (takaranSalah) return salah(takaranSalah, "Takaran harus lebih dari 0.");
      const kembar = pilihanSimpan.find((p) => resepPunyaDuplikat(p.resep));
      if (kembar) return salah(kembar, "Bahan dalam setiap resep tidak boleh ganda.");
    }
    return undefined;
  };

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

  const kodeOutlet = kodeDijualOutlet(d.jual_semua, d.outlet_ids, data.outlets);
  const kurangBahan = (kode: string) =>
    data.terhubung_bahan
      ? bahanKurangOutlet(pilihanSimpan.map((p) => p.resep), kode, data.bahan, data.master_resep)
      : [];
  const belumTampil: BelumTampil[] = kodeOutlet.flatMap((kode) => {
    const bahan = kurangBahan(kode);
    const outlet = data.outlets.find((o) => o.id === kode);
    return bahan.length
      ? [{ kode, nama: outlet?.nama ?? kode, sebab: "bahan belum berlaku: " + bahan.join(", ") }]
      : [];
  });
  const semuaKosong = belumTampil.length > 0 && belumTampil.length === kodeOutlet.length;

  const masalahOutlet: Masalah | undefined =
    !d.jual_semua && !d.outlet_ids.length
      ? { bidang: "outlet", pesan: "Pilih minimal satu outlet." }
      : produkTerhalang.length
        ? {
            bidang: "outlet",
            pesan:
              "Tidak bisa ditampilkan. " +
              (d.nama.trim() || "Kelompok ini") +
              " wajib dan masih dipakai produk di outlet yang dilepas.",
          }
        : semuaKosong
          ? { bidang: "outlet", longgar: true, pesan: "Belum ada outlet terpilih yang bahannya sudah berlaku." }
          : undefined;

  function catatanOutlet(kode: string, dipilih: boolean): CatatanOutlet[] {
    const out: CatatanOutlet[] = [];
    const bahan = kurangBahan(kode);
    const produk = menuPemakai
      .filter((m) => kodeDijualOutlet(m.berlaku.jual_semua, m.berlaku.outlet_ids, data.outlets).includes(kode))
      .map((m) => m.berlaku.nama);
    if (!dipilih && produk.length) {
      out.push(
        d.wajib
          ? { teks: "Masih dipakai sebagai Ekstra wajib: " + produk.join(", ") + ".", nada: "tolak" }
          : { teks: "Tidak muncul di kasir outlet ini. Tetap dijual tanpa kelompok ini: " + produk.join(", ") + "." },
      );
    }
    if (bahan.length) {
      out.push(
        dipilih
          ? { teks: "Produk yang memakai kelompok ini belum bisa tampil. Bahan belum berlaku: " + bahan.join(", ") + ".", nada: "awas" }
          : { teks: "Bahan belum berlaku: " + bahan.join(", ") + "." },
      );
    }
    return out;
  }

  const aturan = (d.wajib ? "Wajib" : "Opsional") + " · " + (d.beberapa ? "pilih beberapa" : "pilih satu");

  const kirimBersih = (cara: CaraSimpan) =>
    void simpan({ ...d, nama: d.nama.trim(), pilihan: pilihanSimpan.map((p) => ({ ...p, nama: p.nama.trim() })) }, cara);

  const bagian: BagianForm[] = [
    {
      judul: "Informasi dan pilihan",
      pendek: "Pilihan",
      ringkas:
        (d.nama.trim() || "Belum ada nama") +
        " · " +
        aturan +
        " · " +
        (d.pilihan.length ? d.pilihan.length + " pilihan" : "Belum ada pilihan"),
      masalah: masalahNama ?? masalahPilihan(),
      isi: (
        <div className="min-w-0 space-y-5">
          <div data-isian-info className="grid min-w-0 items-start gap-4 md:grid-cols-[minmax(0,1fr)_auto_auto] md:gap-x-6">
            <Bidang nama="nama" galat={galatBidang}>
              <Isian label="Nama kelompok *">
                <Input
                  aria-label="Nama kelompok"
                  disabled={!boleh}
                  value={d.nama}
                  onChange={(e) => ubah({ nama: e.target.value })}
                />
              </Isian>
            </Bidang>
            <div>
              <p className="mb-2 text-sm font-medium">Aturan memilih</p>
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
            <div>
              <p className="mb-2 text-sm font-medium">Jumlah pilihan</p>
              <ToggleGroup
                type="single"
                variant="outline"
                disabled={!boleh}
                value={d.beberapa ? "beberapa" : "satu"}
                onValueChange={(v) => v && ubah({ beberapa: v === "beberapa" })}
              >
                <ToggleGroupItem value="satu">Pilih satu</ToggleGroupItem>
                <ToggleGroupItem value="beberapa">Pilih beberapa</ToggleGroupItem>
              </ToggleGroup>
            </div>
          </div>

          <div className="min-w-0 space-y-4 border-t pt-4">
            <Bidang nama="pilihan" galat={galatBidang} className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold">Pilihan</h3>
                  <p className="text-sm text-muted-foreground">
                    Harga Kasir wajib. Buka satu pilihan untuk mengatur harga dan resepnya.
                  </p>
                </div>
                {boleh && (
                  <TombolAksi type="button" aksi="tambah" onClick={tambahPilihan}>
                    Tambah pilihan
                  </TombolAksi>
                )}
              </div>
              {!d.pilihan.length && (
                <p className="rounded-lg border bg-background p-6 text-center text-sm text-muted-foreground">
                  Belum ada pilihan. Tambahkan pilihan untuk mulai mengatur harga.
                </p>
              )}
            </Bidang>
            {d.pilihan.length > 0 && (
              <ul data-daftar-pilihan className="min-w-0 divide-y overflow-hidden rounded-lg border bg-background">
                {d.pilihan.map((pil) => {
                  const buka = terbuka === pil.id;
                  return (
                    <li key={pil.id} className="min-w-0">
                      <button
                        type="button"
                        aria-expanded={buka}
                        className="flex min-h-14 w-full min-w-0 items-center gap-3 px-3 py-2 text-left sm:px-4"
                        onClick={() => setTerbuka(buka ? null : pil.id)}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{pil.nama.trim() || "Pilihan baru"}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {pil.tipe === "baru" ? "Buat baru" : "Dari inventori"}
                          </span>
                        </span>
                        <span className="shrink-0 text-sm font-medium tabular-nums">
                          {pil.harga.kasir === null ? "Harga belum diisi" : formatHargaTeks(pil.harga.kasir, true)}
                        </span>
                        <ChevronDown
                          aria-hidden="true"
                          className={cn("size-4 shrink-0 transition-transform", buka && "rotate-180")}
                        />
                      </button>
                      {buka && (
                        <div className="border-t p-3 sm:p-4">
                          <Bidang nama={"pilihan-" + pil.id} galat={galatBidang}>
                            <div className="min-w-0">
                              <div className="relative flex items-start justify-between gap-3 border-b pb-4 max-sm:pt-2">
                                <div className="min-w-0 max-sm:w-full">
                                  <p className="mb-2 text-sm font-medium max-sm:mb-4">Tipe pilihan</p>
                                  <ToggleGroup
                                    className="max-sm:grid max-sm:w-full max-sm:grid-cols-2 max-sm:[&>button]:min-w-0 max-sm:[&>button]:px-0 max-sm:[&>button]:text-xs max-sm:[&>button]:whitespace-nowrap"
                                    type="single"
                                    variant="outline"
                                    disabled={!boleh}
                                    value={pil.tipe}
                                    onValueChange={(v) => {
                                      if (!v) return;
                                      ubah({
                                        pilihan: d.pilihan.map((p) =>
                                          p.id === pil.id ? { ...p, tipe: v as "baru" | "inventori" } : p,
                                        ),
                                      });
                                    }}
                                  >
                                    <ToggleGroupItem value="baru">Buat baru</ToggleGroupItem>
                                    <ToggleGroupItem value="inventori">Pilih dari inventori</ToggleGroupItem>
                                  </ToggleGroup>
                                </div>
                                {boleh && (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    className="max-sm:absolute max-sm:top-0 max-sm:right-0"
                                    aria-label={"Hapus " + (pil.nama || "pilihan")}
                                    onClick={() => hapusPilihan(pil.id)}
                                  >
                                    <Trash2 aria-hidden="true" className="size-4" />
                                  </Button>
                                )}
                              </div>
                              <div className="mt-4 grid min-w-0 gap-4 md:grid-cols-[minmax(0,1fr)_minmax(10rem,14rem)_auto] md:items-end">
                                <Isian label="Nama pilihan">
                                  <Input
                                    disabled={!boleh}
                                    value={pil.nama}
                                    onChange={(e) =>
                                      ubah({
                                        pilihan: d.pilihan.map((p) =>
                                          p.id === pil.id ? { ...p, nama: e.target.value } : p,
                                        ),
                                      })
                                    }
                                  />
                                </Isian>
                                <div className="min-w-0 [&_input]:h-9">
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
                                </div>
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
                              <div className="mt-4">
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
                                    outletIds={kodeOutlet}
                                    terhubungBahan={data.terhubung_bahan}
                                    tampilkanHargaModal
                                    judulBahan="Bahan inventori & Master Resep"
                                    ubah={(resep) =>
                                      ubah({
                                        pilihan: d.pilihan.map((p) => (p.id === pil.id ? { ...p, resep } : p)),
                                      })
                                    }
                                  />
                                )}
                              </div>
                            </div>
                          </Bidang>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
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
            catatan={catatanOutlet}
            bereskan={
              produkTerhalang.length
                ? { judul: "Bereskan dulu di Produk Utama", baris: produkTerhalang.map((p) => p.nama) }
                : undefined
            }
            ubah={(jual_semua, outlet_ids) => ubah({ jual_semua, outlet_ids })}
          />
        </Bidang>
      ),
    },
    {
      judul: "Periksa dan tampilkan",
      pendek: "Periksa",
      ringkas: d.pilihan.length + " pilihan",
      isi: (
        <div className="min-w-0 space-y-4">
          <SakelarKasir
            aktif={kasirAktif}
            ubah={setKasirAktif}
            disabled={!boleh}
            keterangan="Matikan untuk menghentikan kelompok ini di semua produk"
          />
          <p className="text-sm text-muted-foreground">
            {d.pilihan.length
              ? "Pilihan di kelompok ini akan tampil sesuai aturan di atas."
              : "Belum ada pilihan. Kembali ke bagian Informasi dan pilihan untuk menambahkannya."}
          </p>
          {d.pilihan.length > 0 && (
            <div className="overflow-hidden rounded-lg border">
              <Table aria-label="Pilihan di kelompok ini" className={tabelPutih}>
                <TableHeader className="bg-muted">
                  <TableRow>
                    <TableHead>Pilihan</TableHead>
                    <TableHead angka>Harga Kasir</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {d.pilihan.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="w-full font-medium wrap-anywhere whitespace-normal">
                        <span>{p.nama.trim() || "Pilihan baru"}</span>
                      </TableCell>
                      <TableCell angka>
                        {p.harga.kasir === null ? "Harga belum diisi" : formatHargaTeks(p.harga.kasir, true)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      ),
    },
  ];

  const samping = {
    baris: [
      ["Nama", d.nama.trim() || "—"],
      ["Aturan", aturan],
      ["Jumlah pilihan", d.pilihan.length ? d.pilihan.length + " pilihan" : "—"],
      ["Dipasang di", menuPemakai.length ? menuPemakai.length + " menu" : "—"],
      ["Outlet", d.jual_semua ? "Semua" : kodeOutlet.join(", ") || "—"],
      ["Tampil di kasir", kasirAktif ? "Ya" : "Tidak"],
      ...(jadwalWaktu ? ([["Jadwal", formatWaktuWIB(jadwalWaktu).replace(" WIB", "")]] as const) : []),
    ] as const,
  };

  const infoTerbit = (
    <div className="space-y-3">
      <div data-pemakai className="space-y-1 rounded-lg bg-muted p-3 text-sm">
        {menuPemakai.length ? (
          <>
            <p className="font-semibold">Dipakai di {menuPemakai.length} menu. Perubahan berlaku di semuanya.</p>
            <ul className="list-disc pl-5">
              {menuPemakai.map((m) => (
                <li key={m.id}>{m.berlaku.nama}</li>
              ))}
            </ul>
          </>
        ) : (
          <p>Belum dipasang di menu mana pun.</p>
        )}
      </div>
      {belumTampil.length > 0 && <PeringatanBelumTampil belum={belumTampil} />}
    </div>
  );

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
        baru={baru}
        kembali={kembali}
        hapus={hapus}
        salin={salin ? () => batalSalin.batal(berubah, salin) : undefined}
        ringkasan={<AngkaBilah label="Jumlah pilihan" nilai={d.pilihan.length} />}
        samping={samping}
        bagian={bagian}
        namaData={d.nama.trim()}
        sudahTayang={item?.status === "aktif"}
        jadwalWaktu={jadwalWaktu}
        masalahSimpan={masalahNama}
        infoTerbit={infoTerbit}
        galat={galatServer}
        galatBidang={galatBidang}
        gagal={gagal}
        riwayat={!baru && <RiwayatPerubahan data={item?.riwayat} />}
        mati={
          kasirAktif
            ? undefined
            : () => {
                if (item && (item.status === "aktif" || terjadwalMenunggu(item.jadwal))) setKonfirmasiMati(true);
                else kirimBersih({ mode: "mati" });
              }
        }
        simpan={kirimBersih}
      />
      <KonfirmasiMatikanKasir
        open={konfirmasiMati}
        nama={d.nama.trim() || "kelompok ini"}
        jadwalWaktu={jadwalWaktu}
        keterangan="Matikan untuk menghentikan kelompok ini di semua produk. Isinya tidak dihapus."
        tutup={() => setKonfirmasiMati(false)}
        konfirmasi={() => {
          setKonfirmasiMati(false);
          kirimBersih({ mode: "mati" });
        }}
      />
      {batalSalin.dialog}
    </>
  );
}
