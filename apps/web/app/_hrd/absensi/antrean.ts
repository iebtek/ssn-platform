import type { KirimanAbsen } from "./data";

type SimpanAbsen = Omit<KirimanAbsen, "foto"> & { akun: string; foto: ArrayBuffer };

async function transaksi<T>(mode: IDBTransactionMode, kerja: (tabel: IDBObjectStore) => IDBRequest<T>) {
  const basis = await new Promise<IDBDatabase>((resolve, reject) => {
    const buka = indexedDB.open("ssn-antrean-absensi", 1);
    buka.onupgradeneeded = () => {
      buka.result.createObjectStore("absensi", { keyPath: ["akun", "id"] }).createIndex("akun", "akun");
    };
    buka.onsuccess = () => resolve(buka.result);
    buka.onerror = () => reject(buka.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = basis.transaction("absensi", mode);
      const hasil = kerja(tx.objectStore("absensi"));
      tx.oncomplete = () => resolve(hasil.result);
      tx.onabort = () => reject(tx.error);
      tx.onerror = () => reject(tx.error);
    });
  } finally { basis.close(); }
}

export async function bacaAntreanAbsen(akun: string): Promise<KirimanAbsen[]> {
  const baris = await transaksi<SimpanAbsen[]>("readonly", (tabel) => tabel.index("akun").getAll(akun));
  return baris.sort((a, b) => a.waktuHP - b.waktuHP).map(({ akun: _akun, foto, ...isian }) => {
    void _akun;
    return { ...isian, foto: new Blob([foto], { type: "image/jpeg" }) };
  });
}

export async function antreAbsen(akun: string, kiriman: KirimanAbsen) {
  // Simpan byte JPEG sebagaimana pola CheckPoint agar dapat dibuka ulang di WebKit.
  const foto = await kiriman.foto.arrayBuffer();
  return transaksi("readwrite", (tabel) => tabel.put({ ...kiriman, akun, foto }));
}

export const hapusAntreanAbsen = (akun: string, id: string) =>
  transaksi("readwrite", (tabel) => tabel.delete([akun, id]));
