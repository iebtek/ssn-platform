export function potongKelompok<T extends { kelompok?: { id: string } }>(rows: T[], awal: number, ukuran: number) {
  return rows.slice(awal, awal + ukuran).map((baris, i) => {
    const sebelumnya = rows[awal + i - 1]?.kelompok;
    const lanjut = !!sebelumnya && sebelumnya.id === baris.kelompok?.id;
    return { baris, judul: !!baris.kelompok && (i === 0 || !lanjut), lanjutan: i === 0 && lanjut };
  });
}
