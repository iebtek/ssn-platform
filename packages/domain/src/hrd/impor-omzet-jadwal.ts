type Sel = string | number | boolean | null | undefined;
type Outlet = { id: string; nama: string };
type Harian = { tanggal: string; omzet: number; transaksi: number };
type Ringkasan = { omzet: number; transaksi: number };

function label(nilai: Sel) {
  return String(nilai ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

function nilaiRingkasan(baris: readonly (readonly Sel[])[], pola: RegExp): Sel {
  for (const row of baris) {
    const kolom = row.findIndex((sel) => pola.test(label(sel)));
    if (kolom !== -1) return row[kolom + 1];
  }
  return undefined;
}

function rupiahDalamSen(nilai: Sel) {
  if (typeof nilai !== "number" && typeof nilai !== "string") return null;
  let teks = String(nilai).trim().replace(/^rp\s*/i, "");
  if (/^-?\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(teks)) teks = teks.replaceAll(".", "").replace(",", ".");
  else if (/^-?\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(teks)) teks = teks.replaceAll(",", "");
  else teks = teks.replace(",", ".");
  if (!/^-?\d+(\.\d{1,2})?$/.test(teks)) return null;
  const sen = Math.round(Number(teks) * 100);
  return Number.isSafeInteger(sen) ? sen : null;
}

function tanggalBayar(nilai: Sel, tanggal1904: boolean) {
  if (typeof nilai === "number" && nilai >= 0 && nilai < 100_000) {
    const asal = tanggal1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
    return new Date(asal + Math.floor(nilai) * 86_400_000).toISOString().slice(0, 10);
  }
  const teks = String(nilai ?? "").trim();
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})(?=$|[ T])/.exec(teks);
  const lokal = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})(?=$|[ T])/.exec(teks);
  const bagian = iso?.slice(1) ?? lokal?.slice(1).reverse();
  if (!bagian) return null;
  const tanggal = bagian.map((x) => x.padStart(2, "0")).join("-");
  const cek = new Date(tanggal + "T00:00:00Z");
  return Number.isFinite(cek.getTime()) && cek.toISOString().slice(0, 10) === tanggal ? tanggal : null;
}

function cariOutlet(nilai: Sel, outlet: readonly Outlet[]) {
  const teks = label(nilai);
  return outlet.find(({ id, nama }) => teks === label(nama) || teks === label(id)
    || teks.replace(/\s*[-·]\s*/g, "-") === label(id + "-" + nama))?.id;
}

export function bacaMajooOmzet(
  baris: readonly (readonly Sel[])[], outlet: readonly Outlet[], hariIni: string, tanggal1904 = false,
) {
  const awal = baris.slice(0, 80).findIndex((row) => {
    const judul = row.map(label);
    return ["no transaksi", "waktu bayar", "outlet"].every((kolom) => judul.includes(kolom));
  });
  const judul = baris[awal]?.map(label) ?? [];
  const kolomTotal = judul.findIndex((teks) => /^total penjualan( \(rp\))?$/.test(teks));
  if (kolomTotal < 0) {
    throw new Error("Format Detail Penjualan Majoo tidak cocok. Periksa kolom No Transaksi, Waktu Bayar, Outlet, dan Total Penjualan.");
  }

  const ringkasanFile = baris.slice(0, awal);
  const nilaiTotal = rupiahDalamSen(nilaiRingkasan(ringkasanFile, /^total penjualan( \(rp\))?$/));
  const jumlahFile = rupiahDalamSen(nilaiRingkasan(ringkasanFile, /^total transaksi$/));
  if (nilaiTotal === null || jumlahFile === null || jumlahFile <= 0 || jumlahFile % 100 !== 0) {
    throw new Error("Ringkasan Total Penjualan dan Total Transaksi tidak ditemukan atau tidak valid.");
  }

  const kolomNomor = judul.indexOf("no transaksi");
  const kolomTanggal = judul.indexOf("waktu bayar");
  const kolomOutlet = judul.indexOf("outlet");
  const unik = new Map<string, { tanggal: string; sen: number }>();
  let outlet_id: string | undefined;
  const hari = new Map<string, { sen: number; transaksi: number }>();
  let totalSen = 0;
  let dilewati = 0;
  for (let i = awal + 1; i < baris.length; i++) {
    const row = baris[i];
    const nomor = String(row[kolomNomor] ?? "").trim();
    if (!nomor) continue;
    const id = cariOutlet(row[kolomOutlet], outlet);
    if (!id || (outlet_id && id !== outlet_id)) {
      throw new Error("Baris " + (i + 1) + " harus berasal dari satu Outlet yang aktif. CK tidak ikut.");
    }
    outlet_id = id;
    const tanggal = tanggalBayar(row[kolomTanggal], tanggal1904);
    const sen = rupiahDalamSen(row[kolomTotal]);
    if (!tanggal || tanggal < "2000-01-01" || tanggal > hariIni || sen === null) {
      throw new Error("Periksa tanggal dan Total Penjualan pada baris " + (i + 1) + ".");
    }
    const sebelumnya = unik.get(nomor);
    if (sebelumnya) {
      if (sebelumnya.tanggal !== tanggal || sebelumnya.sen !== sen) {
        throw new Error("Tanggal atau total transaksi berulang berbeda pada baris " + (i + 1) + ".");
      }
      continue;
    }
    unik.set(nomor, { tanggal, sen });
    totalSen += sen;
    if (tanggal === hariIni) {
      dilewati++;
      continue;
    }
    const jumlah = hari.get(tanggal) ?? { sen: 0, transaksi: 0 };
    jumlah.sen += sen;
    jumlah.transaksi++;
    hari.set(tanggal, jumlah);
  }
  if (!outlet_id || !unik.size) throw new Error("Tidak ada transaksi yang dapat diperiksa.");
  if (!Number.isSafeInteger(totalSen) || [...hari.values()].some(({ sen }) => Math.abs(sen) > 999_999_999_999_999)) {
    throw new Error("Total penjualan terlalu besar untuk diimpor.");
  }
  if (hari.size > 366) throw new Error("Impor maksimal 366 hari per Outlet.");

  const harian: Harian[] = Array.from(hari, ([tanggal, nilai]) => ({
    tanggal, omzet: nilai.sen / 100, transaksi: nilai.transaksi,
  })).sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const hitung: Ringkasan = { omzet: totalSen / 100, transaksi: unik.size };
  const ringkasan: Ringkasan = { omzet: nilaiTotal / 100, transaksi: jumlahFile / 100 };
  const beda: Ringkasan = { omzet: (totalSen - nilaiTotal) / 100, transaksi: unik.size - jumlahFile / 100 };
  const totalImporSen = [...hari.values()].reduce((jumlah, { sen }) => jumlah + sen, 0);
  if (!Number.isSafeInteger(totalImporSen)) throw new Error("Jumlah omzet harian terlalu besar untuk diimpor.");
  return {
    outlet_id, hitung, ringkasan, beda, dilewati,
    impor: { outlet_id, hari: harian, omzet: totalImporSen / 100, transaksi: unik.size - dilewati },
  };
}
