// Kontrak REST terisolasi per halaman untuk skenario visual lama, seperti P11e.
// Skenario integrasi dengan Supabase asli ada di p11c-acuan.spec.ts.
import type { Page } from "@playwright/test";
import { bekukanHargaAcuan } from "../packages/domain/src/index";
import { bahanContoh, kategoriBahanContoh, kategoriProdukContoh, packingContoh, produkContoh,
  produkPernahDipakaiContoh, satuanKemasanContoh, sumberContoh } from "./p11g-acuan-data";
import { angkaModal, modalKemasanVersi, modalPacking, nilaiResep,
  type Packing, type Produk, type Versi } from "../apps/web/app/central-kitchen/acuan-produksi/resep";

type BarisMasukan = { jenis_item: string; item_id: string; takaran: number; menyusut?: boolean; catatan?: string };
type Data = {
  id?: string; produk_id?: string; versi_id?: string; aksi?: string; nama?: string; jenis?: Produk["jenis"];
  satuan_hasil?: string; satuan_kemasan_id?: string; status?: string; kategori_id?: string;
  hasil_standar?: number; biaya_tambahan_pct?: number; toleransi_waste_pct?: number; catatan?: string;
  alasan_perubahan?: string; baris?: BarisMasukan[]; kemasan?: { acuan_packing_id: string; isi: number }[];
  bahan?: { bahan_id: string; jumlah: number }[];
};
const aset = (p: Produk, v: Versi) => p.id + "-" + v.nomor;
const hari = "2026-11-29";

export async function acuanContohUntukTes(page: Page) {
  const produk = new Map<string, Produk>(produkContoh.map((p) => [p.id, {
    ...p, versi: p.versi.map((v) => ({ ...v, id: aset(p, v), baris: structuredClone(v.baris), kemasan: structuredClone(v.kemasan) })),
  }]));
  const packing = new Map<string, Packing>(packingContoh.map((p) => [p.id, structuredClone(p)]));
  const satuan = new Map(satuanKemasanContoh.map((s) => [s.id, s.nama]));
  const kategoriProduk = new Map(kategoriProdukContoh.map((s) => [s.id, s.nama]));
  const kategoriBahan = ["Kemasan", "Bahan masak"].map((nama) => ({ id: nama, nama, jenis: "bahan" }));
  const produkTerpakai = new Set([...produkPernahDipakaiContoh, "adonan-wonton"]);
  const daftarProduk = () => [...produk.values()];
  const daftarPacking = () => [...packing.values()];
  let urutan = 100;
  const idBaru = () => "fixture-" + ++urutan;
  const rupiah = (n: Parameters<typeof angkaModal>[0]) => {
    const nilai = angkaModal(n);
    return Number.isFinite(nilai) ? nilai : null;
  };
  const pecahan = (n: number) => Number.isFinite(n) ? { n, d: 1 } : null;

  function versiDB(p: Produk, v: Versi, lengkap: boolean) {
    const kepala = { id: v.id, nomor: v.nomor, status: v.status, hasil_standar: v.hasil };
    if (!lengkap) return kepala;
    const hasil = nilaiResep(p, v, daftarProduk(), sumberContoh);
    const modal = Object.fromEntries([...hasil.harga].map(([id, harga]) => [id, pecahan(harga)]));
    return {
      ...kepala, biaya_tambahan_pct: v.addCost, toleransi_waste_pct: v.toleransi, catatan: v.catatan,
      berlaku_dari: v.dari, berlaku_sampai: v.sampai, alasan_perubahan: v.alasan,
      baris: v.baris.map((b) => ({ item_id: b.id, takaran: b.takaran, menyusut: b.menyusut, catatan: b.catatan })),
      kemasan: v.kemasan.map((k) => ({
        acuan_packing_id: k.id, isi: k.isi, varian_id: p.id + ":" + k.id,
        modal_per_kemasan: packing.has(k.id) ? rupiah(modalKemasanVersi(v, k, hasil.modal.perSatuan, packing.get(k.id)!, bahanContoh)) : null,
      })),
      modal: { resep: { ...hasil.modal, harga: modal },
        packing: Object.fromEntries(daftarPacking().map((a) => [a.id,
          v.status === "Diganti" && v.hargaAktivasi ? rupiah(v.hargaAktivasi.packing[a.id]) : modalPacking(a, bahanContoh)])) },
    };
  }

  const metadata = (p: Produk) => ({
    id: p.id, kode: p.kode, nama: p.nama, kategori_id: p.kategoriId || null,
    jenis_produk: p.jenis, satuan_hasil: p.satuan, status: p.aktif ? "aktif" : "nonaktif",
    hasil_real_awal: p.hasilRealAwal ?? null,
  });
  const namaView = new Set(["ck_bahan", "ck_produk", "ck_kategori", "ck_bahan_satuan", "ck_stok_saldo"]);
  const namaRPC = new Set(["ck_acuan_produksi", "ck_acuan_packing", "ck_daftar_satuan_kemasan", "ck_atur_satuan_kemasan",
    "ck_kategori_daftar", "ck_kategori_tambah", "ck_kategori_ubah", "ck_kategori_hapus", "ck_simpan_acuan_packing",
    "ck_hapus_acuan_packing", "ck_acuan_baru", "ck_simpan_draf_resep", "ck_buang_draf_resep", "ck_aktifkan_resep",
    "ck_hapus_produk", "ck_nonaktifkan_produk"]);
  await page.route((u) => {
    const nama = u.pathname.split("/").at(-1)!;
    const halamanAcuan = page.url().includes("/acuan-") || page.url().endsWith("/central-kitchen/");
    return u.pathname.startsWith("/rest/v1/") && (namaRPC.has(nama) || (halamanAcuan && namaView.has(nama)));
  }, async (route) => {
    const req = route.request();
    const nama = new URL(req.url()).pathname.split("/").at(-1);
    const json = (nilai: unknown) => route.fulfill({ json: nilai });
    const galat = (message: string) => route.fulfill({ status: 400, json: { code: "P0001", message } });
    if (nama === "ck_bahan") return json(sumberContoh.map((b) => ({
      id: b.id, nama: b.nama, sku: b.id, status: "aktif", kategori_id: kategoriBahanContoh(b.id),
    })));
    if (nama === "ck_bahan_satuan") return json(sumberContoh.map((b) => ({ bahan_id: b.id, satuan: b.satuan, urutan: 1 })));
    if (nama === "ck_stok_saldo") return json(sumberContoh.map((b) => ({ item_id: b.id, harga_modal: b.harga ?? null })));
    if (nama === "ck_produk") return json(daftarProduk().flatMap((p) => [
      metadata(p),
      ...(p.versi.find((v) => v.status === "Aktif")?.kemasan ?? []).map(({ id }) => ({
        id: p.id + ":" + id, nama: p.nama + " " + packing.get(id)!.nama.replace(/^\[Contoh\] /, ""),
        satuan_hasil: satuan.get(packing.get(id)!.satuanId), produk_induk_id: p.id,
      })),
    ]));
    if (nama === "ck_kategori") return json(kategoriBahan);

    const body = req.postDataJSON() as { data?: Data; jenis?: string; id?: string; nama?: string };
    const data = body.data ?? {};
    if (nama === "ck_acuan_produksi") {
      const daftar = daftarProduk().filter((p) => !data.produk_id || data.produk_id === p.id);
      return json(daftar.map((p) => ({ ...metadata(p), versi: p.versi.map((v) => versiDB(p, v, !!data.produk_id)) })));
    }
    if (nama === "ck_acuan_packing") return json(daftarPacking().filter((p) => !data.id || data.id === p.id).map((p) => ({
      id: p.id, kode: p.kode, nama: p.nama, satuan_kemasan_id: p.satuanId, status: p.aktif ? "aktif" : "nonaktif",
      modal: modalPacking(p, bahanContoh), bahan: data.id ? p.baris.map((b) => ({ bahan_id: b.id, jumlah: b.takaran })) : null,
    })));
    if (nama === "ck_kategori_daftar") return json([...kategoriProduk].map(([id, nama]) => ({
      id, nama, dipakai: daftarProduk().filter((p) => p.kategoriId === id).length,
    })));
    if (nama === "ck_daftar_satuan_kemasan") return json([...satuan].map(([id, nama]) => ({
      id, nama, dipakai: daftarPacking().filter((p) => p.satuanId === id).length,
    })));
    if (nama === "ck_atur_satuan_kemasan" || nama?.startsWith("ck_kategori_")) {
      const daftar = nama === "ck_atur_satuan_kemasan" ? satuan : kategoriProduk;
      const id = data.id ?? body.id ?? idBaru();
      if (data.aksi === "hapus" || nama === "ck_kategori_hapus") daftar.delete(id);
      else daftar.set(id, (data.nama ?? body.nama)!);
      return json(id);
    }
    if (nama === "ck_simpan_acuan_packing") {
      const id = data.id ?? idBaru();
      packing.set(id, { id, kode: packing.get(id)?.kode ?? "PK-" + urutan, nama: data.nama!, satuanId: data.satuan_kemasan_id!,
        aktif: data.status === "aktif", baris: data.bahan!.map((b) => ({ id: b.bahan_id, takaran: b.jumlah })) });
      return json(id);
    }
    if (nama === "ck_hapus_acuan_packing") {
      const jumlah = daftarProduk().flatMap((p) => p.versi).filter((v) => v.kemasan.some((k) => k.id === data.id)).length;
      if (jumlah) return galat("Dipakai di " + jumlah + " resep.");
      packing.delete(data.id!);
      return json(null);
    }
    if (nama === "ck_acuan_baru") {
      const id = idBaru();
      const draf: Versi = { id: id + "-1", status: "Draf", nomor: 1, hasil: NaN, addCost: 0,
        toleransi: 5, baris: [], kemasan: [], catatan: "" };
      produk.set(id, { id, kode: "AP-" + urutan, nama: data.nama!, aktif: true, satuan: data.satuan_hasil!,
        jenis: data.jenis!, kategoriId: "", versi: [draf] });
      return json({ produk_id: id, versi_id: draf.id });
    }
    const p = data.produk_id ? produk.get(data.produk_id)! : daftarProduk().find((p) => p.versi.some((v) => v.id === data.versi_id))!;
    if (nama === "ck_simpan_draf_resep") {
      const nomor = p.versi.find((v) => v.status === "Draf")?.nomor ?? Math.max(0, ...p.versi.map((v) => v.nomor)) + 1;
      if (data.nama) p.nama = data.nama;
      if (data.jenis) p.jenis = data.jenis;
      if (data.satuan_hasil) p.satuan = data.satuan_hasil;
      p.kategoriId = data.kategori_id ?? "";
      const draf: Versi = { id: p.id + "-" + nomor, status: "Draf", nomor, hasil: data.hasil_standar!,
        addCost: data.biaya_tambahan_pct!, toleransi: data.toleransi_waste_pct!, catatan: data.catatan ?? "",
        baris: data.baris!.map((b) => ({ id: b.item_id, takaran: b.takaran, menyusut: b.menyusut, catatan: b.catatan })),
        kemasan: data.kemasan!.map((k) => ({ id: k.acuan_packing_id, isi: k.isi })),
      };
      p.versi = [...p.versi.filter((v) => v.status !== "Draf"), draf];
      return json(draf.id);
    }
    if (nama === "ck_aktifkan_resep") {
      const draf = p.versi.find((v) => v.id === data.versi_id)!;
      const hitung = nilaiResep(p, draf, daftarProduk(), sumberContoh);
      if (hitung.tanpaHarga.length) return galat("Harga modal belum tersedia: " + hitung.tanpaHarga.join(", "));
      const lama = p.versi.find((v) => v.status === "Aktif");
      if (lama) Object.assign(lama, { status: "Diganti", sampai: hari });
      Object.assign(draf, { status: "Aktif", dari: hari, alasan: data.alasan_perubahan,
        hargaAktivasi: bekukanHargaAcuan(p.satuan, Object.fromEntries(hitung.harga), draf.kemasan, daftarPacking(), bahanContoh) });
      return json({ versi_id: draf.id, peringatan: p.hasilRealAwal !== undefined && draf.hasil > p.hasilRealAwal
        ? "Hasil standar lebih besar dari hasil real awal." : undefined });
    }
    if (nama === "ck_buang_draf_resep") p.versi = p.versi.filter((v) => v.id !== data.versi_id);
    if (nama === "ck_hapus_produk") {
      if (produkTerpakai.has(p.id)) return galat("Produk sudah pernah dipakai. Nonaktifkan produk.");
      produk.delete(p.id);
    }
    if (nama === "ck_nonaktifkan_produk") p.aktif = false;
    return json(null);
  });
}
