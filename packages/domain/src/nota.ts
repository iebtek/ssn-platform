export type BarisNota = {
  nama: string;
  satuan: string;
  jumlah: number | null;
  harga: number | null;
  subtotal: number | null;
  faktur_baris_id?: string | null;
  satuan_beda?: boolean | null;
};
export type HasilNota = { baris: BarisNota[]; total: number | null; yakin: number | null };
export type BarisFakturNota = {
  id: string;
  nama: string;
  satuan: string;
  jumlah: number;
  harga: number | null;
};

const normal = (s: string) => s.normalize("NFKC").trim().toLowerCase().replace(/\s+/gu, " ");
const satuanNormal = (satuan: string) => {
  const unit = normal(satuan);
  return unit === "kilogram" ? "kg" : unit === "gram" ? "g" : unit;
};
function kunci(nama: string, satuan: string) {
  return JSON.stringify([normal(nama), satuanNormal(satuan)]);
}

export function cocokkanNota(faktur: readonly BarisFakturNota[], nota: HasilNota | null) {
  const kurangYakin = nota?.yakin != null && nota.yakin < 0.5;
  const grup = new Map<string, BarisNota[]>();
  const menurutId = new Map<string, BarisNota[]>();
  for (const item of nota?.baris ?? []) {
    const daftar = item.faktur_baris_id ? menurutId : grup;
    const key = item.faktur_baris_id || kunci(item.nama, item.satuan);
    const baris = daftar.get(key) ?? [];
    baris.push(item);
    daftar.set(key, baris);
  }
  const diterima = faktur.filter((f) => f.jumlah > 0);
  const baris = diterima.map((f) => {
    const satuanLain = [...grup.values()].filter(([b]) => normal(b.nama) === normal(f.nama));
    const eksplisit = menurutId.get(f.id) ?? [];
    const unit = satuanNormal(f.satuan);
    const cocokSatuan = eksplisit.filter((b) => satuanNormal(b.satuan) === unit);
    const unitEksplisit = new Set(eksplisit.map((b) => satuanNormal(b.satuan)));
    const beberapaSatuan = unitEksplisit.size > 1;
    const items = eksplisit.length
      ? cocokSatuan.length ? cocokSatuan : unitEksplisit.size === 1 ? eksplisit : []
      : grup.get(kunci(f.nama, f.satuan)) ?? (satuanLain.length === 1 ? satuanLain[0] : []);
    const satuanNota = items[0]?.satuan ?? null;
    const satuanBeda = beberapaSatuan || (satuanNota !== null && satuanNormal(satuanNota) !== unit);
    const tidakAdaDiNota = !!nota && !satuanLain.length && !eksplisit.length;
    let jumlah = 0;
    let subtotal = 0;
    const lengkap = items.length > 0 && items.every((item) => {
      if (item.jumlah === null || item.harga === null || !(item.jumlah > 0) || !(item.harga >= 0)) return false;
      jumlah += Math.round(item.jumlah * 1000);
      subtotal += Math.round(item.jumlah * item.harga * 1e6);
      return true;
    });
    const jumlahNota = lengkap ? jumlah / 1000
      : kurangYakin && items.length && items.every((item) => item.jumlah !== null && item.jumlah > 0)
        ? items.reduce((total, item) => total + Math.round(item.jumlah! * 1000), 0) / 1000 : null;
    const satuHarga = items.every((item) => item.harga === items[0]?.harga);
    const hargaNota = !lengkap || jumlah === 0
      ? kurangYakin && satuHarga && (items[0]?.harga ?? -1) >= 0 ? items[0].harga : null
      : satuHarga ? items[0].harga : Math.round(subtotal / jumlah) / 1000;
    return { id: f.id, jumlahNota, hargaNota, satuanNota, satuanBeda, jumlahBarisNota: items.length, tidakAdaDiNota,
      tidakTerbaca: !tidakAdaDiNota && (hargaNota === null || jumlahNota === null),
      hargaBeda: !satuanBeda && hargaNota !== null && items.some((item) => item.harga !== f.harga),
      jumlahBeda: !satuanBeda && jumlahNota !== null && jumlahNota !== f.jumlah };
  });
  const namaFaktur = new Set(faktur.map((f) => normal(f.nama)));
  const idFaktur = new Set(faktur.map((f) => f.id));
  const luarFaktur = (nota?.baris ?? []).flatMap((item, i) =>
    (item.faktur_baris_id ? idFaktur.has(item.faktur_baris_id) : namaFaktur.has(normal(item.nama))) ? [] : [{ ...item, indeks: i }]);
  const alasan = kurangYakin ? "AI kurang yakin, cek manual"
    : baris.some((b) => b.tidakTerbaca) ? nota ? "Angka nota belum lengkap" : "Nota belum terbaca"
    : baris.some((b) => b.tidakAdaDiNota) ? "Tidak ada di nota"
    : baris.some((b) => b.satuanBeda) ? "Satuan nota beda"
    : baris.some((b) => b.hargaBeda) ? "Harga beda"
    : baris.some((b) => b.jumlahBeda) ? "Jumlah beda"
    : luarFaktur.length ? "Barang di luar PO" : null;
  return { baris, luarFaktur, alasan, status: alasan !== null || !nota ? "perlu_cek" : "siap_bayar" };
}

export function hargaDasar(faktur: number | null, po?: number | null) {
  return po ?? faktur;
}

export function hargaDipakai(faktur: number | null, po: number | null | undefined, nota: number | null, sudahCek: boolean) {
  return sudahCek ? faktur : nota ?? hargaDasar(faktur, po);
}

export function perluAlasanHarga(harga: number, dasar: number | null, nota: number | null,
  tanda: { jumlahBeda?: boolean; satuanBeda?: boolean } | null = null) {
  return !!tanda?.jumlahBeda || !!tanda?.satuanBeda || harga !== (nota ?? dasar);
}

export function progresBacaNota(jumlahFoto: number, detikBerjalan: number, rataPerFoto = 10) {
  const perkiraan = Math.max(1, jumlahFoto) * (rataPerFoto > 0 ? rataPerFoto : 10);
  const posisi = Math.max(0, detikBerjalan) / perkiraan;
  return {
    perkiraan, sisa: Math.max(0, Math.ceil(perkiraan - detikBerjalan)),
    persen: Math.min(96, Math.round(posisi * 100)),
    langkah: posisi < 0.2 ? 0 : posisi < 0.75 ? 1 : 2,
    lama: posisi > 2,
  };
}

export function selisihHargaRupiah(harga: number | null, dasar: number | null, jumlah: number) {
  return harga === null || dasar === null ? null : (harga - dasar) * jumlah;
}
