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
  konversi?: number;
  satuanTerdaftar?: Record<string, number>;
};

const normal = (s: string) => s.normalize("NFKC").trim().toLowerCase().replace(/\s+/gu, " ");
const satuanNormal = (satuan: string) => {
  const unit = normal(satuan);
  return unit === "kilogram" ? "kg" : unit === "gram" ? "g" : unit;
};
const tigaDesimal = (nilai: number) => Math.round(nilai * 1000) / 1000;

export function penerimaanSatuan(jumlah: number, faktor: number, isiSebenarnya: number | null) {
  return {
    jumlahDasar: isiSebenarnya ?? tigaDesimal(jumlah * faktor),
    faktor: isiSebenarnya === null || jumlah <= 0 ? faktor : isiSebenarnya / jumlah,
  };
}

export function hargaSatuanFaktur(hargaPO: number, faktorPO: number, faktorFaktur: number) {
  return faktorPO === faktorFaktur ? hargaPO : tigaDesimal(hargaPO * faktorFaktur / faktorPO);
}

export function ubahSatuanNota(jumlah: number | null, harga: number | null, faktorNota: number, faktorFaktur: number) {
  return {
    jumlahSatuanFaktur: jumlah === null ? null : tigaDesimal(jumlah * faktorNota / faktorFaktur),
    hargaSatuanFaktur: harga === null ? null : hargaSatuanFaktur(harga, faktorNota, faktorFaktur),
  };
}

export function cocokkanNota(faktur: readonly BarisFakturNota[], nota: HasilNota | null) {
  const kurangYakin = nota?.yakin != null && nota.yakin < 0.5;
  const grup = new Map<string, BarisNota[]>();
  const menurutId = new Map<string, BarisNota[]>();
  for (const item of nota?.baris ?? []) {
    const daftar = item.faktur_baris_id ? menurutId : grup;
    const key = item.faktur_baris_id || normal(item.nama);
    const baris = daftar.get(key) ?? [];
    baris.push(item);
    daftar.set(key, baris);
  }
  const diterima = faktur.filter((f) => f.jumlah > 0);
  const baris = diterima.map((f) => {
    const namaSama = grup.get(normal(f.nama)) ?? [];
    const eksplisit = menurutId.get(f.id) ?? [];
    const unit = satuanNormal(f.satuan);
    const konversi = f.konversi ?? 1;
    const terdaftar = new Map(Object.entries(f.satuanTerdaftar ?? {}).map(([nama, faktor]) => [satuanNormal(nama), faktor]));
    terdaftar.set(unit, konversi);
    const kandidat = eksplisit.length ? eksplisit : namaSama;
    const satuanKandidat = new Set(kandidat.map((b) => satuanNormal(b.satuan)));
    const campuran = satuanKandidat.size > 1;
    const bisaDigabung = campuran && [...satuanKandidat].every((satuan) => terdaftar.has(satuan));
    const items = bisaDigabung ? kandidat.map((b) => {
      const faktor = terdaftar.get(satuanNormal(b.satuan))!;
      return { ...b, satuan: f.satuan, jumlah: b.jumlah === null ? null : b.jumlah * faktor / konversi,
        harga: b.harga === null ? null : b.harga * konversi / faktor };
    }) : campuran ? kandidat.filter((b) => satuanNormal(b.satuan) === unit) : kandidat;
    const satuanNota = items[0]?.satuan ?? null;
    const unitNota = satuanNota === null ? null : satuanNormal(satuanNota);
    const faktorNota = unitNota === null ? undefined : terdaftar.get(unitNota);
    const satuanBeda = (campuran && !bisaDigabung) || (unitNota !== null && faktorNota === undefined);
    const tidakAdaDiNota = !!nota && !namaSama.length && !eksplisit.length;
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
    const sudahDikonversi = !satuanBeda && faktorNota !== undefined && unitNota !== unit;
    const hasil = sudahDikonversi ? ubahSatuanNota(jumlahNota, hargaNota, faktorNota, konversi) : undefined;
    return { id: f.id, jumlahNota, hargaNota, ...hasil, satuanNota, satuanBeda, jumlahBarisNota: items.length,
      ...(campuran && !bisaDigabung ? { satuanCampur: true } : {}), tidakAdaDiNota,
      tidakTerbaca: !tidakAdaDiNota && (hargaNota === null || jumlahNota === null),
      hargaBeda: !satuanBeda && hargaNota !== null && (hasil ? hasil.hargaSatuanFaktur !== f.harga : items.some((item) => item.harga !== f.harga)),
      jumlahBeda: !satuanBeda && jumlahNota !== null && (hasil?.jumlahSatuanFaktur ?? jumlahNota) !== f.jumlah };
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

export function kondisiPerbandinganNota(totalNota: number | null, totalBayar: number | null,
  jumlah: { tidakAda: number; tidakTerbaca: number; luar: number; satuanBeda: boolean }) {
  const bedaTotal = totalNota === null || totalBayar === null ? null : Math.abs(totalNota - totalBayar);
  const perluCek = jumlah.tidakAda > 0 || jumlah.tidakTerbaca > 0 || jumlah.luar > 0 || jumlah.satuanBeda;
  return {
    bedaTotal,
    sesuaiNota: bedaTotal === 0 && !perluCek,
    wajibAlasan: perluCek || (bedaTotal !== null && bedaTotal !== 0),
  };
}
