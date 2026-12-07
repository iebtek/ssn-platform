// Spec prototipe memakai skenario tetap per browser. P11e menguji server asli di spec terpisah.
import type { Page } from "@playwright/test";
import { katalogJual, notaContoh } from "./p11g-penjualan-data";

type Masukan = {
  id?: string; tanggal?: string; pembeli_id?: string; catatan?: string; alasan_void?: string;
  baris?: { jenis_item: string; item_id: string; qty?: number | null; harga?: number | null; harga_diubah?: boolean }[];
};

export async function penjualanContohUntukTes(page: Page, isiPagination = false) {
  const katalog = new Map(katalogJual.map((b) => [String(b.id), {
    item_id: String(b.id), jenis_item: b.jenis === "Produk" ? "produk" : "bahan", nama: b.nama,
    nama_varian: b.jenis === "Produk" ? b.varian : b.nama, satuan: b.satuan,
    kelompok_id: b.jenis === "Produk" ? b.induk : null,
    kelompok_nama: b.jenis === "Produk" ? "[Contoh] " + b.induk : "Bahan Baku",
    kategori: b.kategori, stok_ck: Number(b.masuk), harga_jual: b.harga as number | null, harga_modal: b.modal,
  }]));
  type Status = "Draf" | "Final" | "Void";
  type Baris = {
    item_id: string; jenis_item: string; nama_barang: string; satuan: string; qty: number | null;
    harga: number | null; harga_jual_master: number | null; harga_diubah: boolean;
  };
  type Nota = {
    id: string; nomor: string; tanggal: string; pembeli_id: string; pembeli_nama: string; pembeli_telepon: string;
    status: Status; catatan: string; total: number; barang: string[]; total_barang: number; baris: Baris[];
    peran_pembuat: "inventory";
    riwayat: { id: number; status: string; waktu: string; catatan?: string }[];
  };
  const nota = new Map<string, Nota>(notaContoh.map((n) => [n.nomor, {
    id: n.nomor, nomor: n.nomor, tanggal: n.tanggal, pembeli_id: n.pembeli, pembeli_nama: n.pembeli,
    pembeli_telepon: "", peran_pembuat: "inventory", status: n.status, total: n.baris.reduce((a, b) => a + Math.round(Number(b.harga) * Number(b.jumlah)), 0),
    catatan: n.catatan, barang: n.baris.map((b) => katalog.get(b.barang)!.nama), total_barang: n.baris.length,
    baris: n.baris.map((b) => ({ item_id: b.barang, jenis_item: katalog.get(b.barang)!.jenis_item, qty: Number(b.jumlah),
      nama_barang: katalog.get(b.barang)!.nama, satuan: katalog.get(b.barang)!.satuan, harga: Number(b.harga),
      harga_jual_master: Number(b.hargaAwal), harga_diubah: !!b.hargaDiubah })),
    riwayat: [...n.riwayat],
  }]));
  if (isiPagination) {
    const barang = katalog.values().next().value!;
    const dokumen = nota.values().next().value!;
    for (let i = 1; i <= 26; i++) {
      const id = "PAGING-" + i;
      const nama = "Z Barang contoh " + i;
      katalog.set(id, { ...barang, item_id: id, nama, nama_varian: nama,
        kelompok_id: null, kelompok_nama: "Bahan Baku", jenis_item: "bahan" });
      const nomor = "PJ-20261001-" + String(i).padStart(3, "0");
      nota.set(nomor, { ...dokumen, id: nomor, nomor, status: "Final", tanggal: "2026-10-01" });
    }
  }
  let urut = 100;
  const kepala = (n: Nota) => ({
    id: n.id, nomor: n.nomor, tanggal: n.tanggal, pembeli_id: n.pembeli_id, pembeli_nama: n.pembeli_nama,
    pembeli_telepon: n.pembeli_telepon, status: n.status, catatan: n.catatan, total: n.total,
    barang: n.barang, total_barang: n.total_barang, peran_pembuat: n.peran_pembuat,
  });
  const mutasi = (n: Nota, tanda: number) => n.baris.forEach((b) => {
    const barang = katalog.get(b.item_id);
    if (barang) barang.stok_ck += tanda * (b.qty ?? 0);
  });
  const namaView = new Set(["ck_harga_produk", "ck_penjualan", "ck_penjualan_baris", "ck_riwayat_status"]);
  const namaRpc = new Set(["ck_ubah_harga_jual", "ck_simpan_penjualan", "ck_final_penjualan", "ck_void_penjualan", "ck_hapus_penjualan_draf"]);
  await page.route((u) => {
    const nama = u.pathname.split("/").at(-1)!;
    return u.pathname.startsWith("/rest/v1/") && ((namaView.has(nama) &&
      (nama !== "ck_riwayat_status" || u.searchParams.get("jenis_dokumen") === "eq.PJ")) || namaRpc.has(nama));
  }, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const endpoint = url.pathname.split("/").at(-1);
    const id = (kolom: string) => url.searchParams.get(kolom)?.slice(3) ?? "";
    if (endpoint === "ck_harga_produk") {
      return route.fulfill({ json: [...katalog.values()].sort((a, b) => (a.jenis_item === b.jenis_item ? 0 : a.jenis_item === "produk" ? -1 : 1)
        || a.kelompok_nama.localeCompare(b.kelompok_nama, "id") || a.nama_varian.localeCompare(b.nama_varian, "id")) });
    }
    if (endpoint === "ck_penjualan") {
      const satu = id("id");
      return route.fulfill({ json: [...nota.values()].filter((n) => !satu || n.id === satu)
        .sort((a, b) => b.nomor.localeCompare(a.nomor)).map(kepala) });
    }
    if (endpoint === "ck_penjualan_baris" || endpoint === "ck_riwayat_status") {
      const n = nota.get(id(endpoint === "ck_penjualan_baris" ? "penjualan_id" : "dokumen_id"));
      return route.fulfill({ json: endpoint === "ck_penjualan_baris" ? n?.baris ?? [] : n?.riwayat ?? [] });
    }

    const { data } = request.postDataJSON() as { data: Masukan };
    const lama = data.id ? nota.get(data.id) : undefined;
    if (endpoint === "ck_ubah_harga_jual") {
      for (const b of data.baris ?? []) katalog.get(b.item_id)!.harga_jual = b.harga ?? null;
      return route.fulfill({ json: { baris: data.baris } });
    }
    if (endpoint === "ck_hapus_penjualan_draf") {
      nota.delete(data.id!);
      return route.fulfill({ json: { id: data.id } });
    }
    if (endpoint === "ck_void_penjualan" && lama) {
      lama.status = "Void";
      lama.riwayat.push({ id: ++urut, status: "Void", waktu: new Date().toISOString(), catatan: data.alasan_void });
      mutasi(lama, 1);
      return route.fulfill({ json: { id: lama.id, nomor: lama.nomor, status: "Void" } });
    }

    const tanggal = data.tanggal ?? lama!.tanggal;
    const status: Status = endpoint === "ck_final_penjualan" ? "Final" : "Draf";
    const pembeliId = data.pembeli_id ?? lama!.pembeli_id;
    let pembeli = { nama: lama?.pembeli_nama ?? pembeliId, telepon: lama?.pembeli_telepon ?? "" };
    const indeksContoh = ["pembeli-0", "pembeli-1", "pembeli-2", "pembeli-3"].indexOf(pembeliId);
    if (indeksContoh >= 0) {
      pembeli = { nama: ["Outlet Contoh 1", "Outlet Contoh 2", "Outlet Contoh 3", "Pembeli Umum Contoh"][indeksContoh],
        telepon: "fiktif" };
    } else if (data.pembeli_id) {
      const alamat = new URL("/rest/v1/ck_pembeli", url);
      alamat.searchParams.set("id", "eq." + pembeliId);
      alamat.searchParams.set("select", "nama,telepon");
      const respons = await page.request.get(alamat.href, { headers: request.headers() });
      if (respons.ok()) pembeli = (await respons.json())[0] ?? pembeli;
    }
    const nomor = lama?.nomor ?? "PJ-" + tanggal.replaceAll("-", "") + "-" + String(++urut);
    const daftar = data.baris ?? lama?.baris ?? [];
    const baris = daftar.map((b): Baris => {
      const barang = katalog.get(b.item_id)!;
      return { item_id: b.item_id, jenis_item: b.jenis_item, nama_barang: barang.nama, satuan: barang.satuan,
        qty: b.qty ?? null, harga: b.harga_diubah ? b.harga ?? null : barang.harga_jual,
        harga_jual_master: barang.harga_jual, harga_diubah: !!b.harga_diubah };
    });
    const n: Nota = { id: nomor, nomor, tanggal, pembeli_id: pembeliId, pembeli_nama: pembeli.nama,
      pembeli_telepon: pembeli.telepon, peran_pembuat: "inventory", catatan: data.catatan ?? lama?.catatan ?? "", status,
      total: baris.reduce((a, b) => a + Math.round((b.qty ?? 0) * (b.harga ?? 0)), 0),
      barang: baris.map((b) => b.nama_barang), total_barang: baris.length, baris,
      riwayat: [...(lama?.riwayat ?? []), { id: ++urut, status, waktu: new Date().toISOString() }],
    };
    nota.set(n.id, n);
    if (status === "Final") mutasi(n, -1);
    return route.fulfill({ json: { id: n.id, nomor, status, total: n.total } });
  });
}
