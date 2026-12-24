export type DokumenAntrean = {
  id: string;
  diserahkan: boolean;
  alasan?: string;
};

export type CatatanAntrean = {
  id: string;
  waktuHP: number;
  offline?: boolean; // Catatan dari versi lama belum menyimpan asal koneksi.
  foto: Blob;
  jenis: "Berangkat" | "Tiba";
  outlet_id: string;
  lintang: number | null;
  bujur: number | null;
  akurasi: number | null;
  alasan_lokasi: string;
  penyebab_telat: string;
  keterangan: string;
  dokumen?: DokumenAntrean[];
  galatAturan?: string;
};

type Tersimpan = Omit<CatatanAntrean, "foto"> & { akun: string; foto: Blob | ArrayBuffer };

async function transaksi<T>(mode: IDBTransactionMode, kerja: (simpan: IDBObjectStore) => IDBRequest<T>) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const buka = indexedDB.open("ssn-antrean-checkpoint", 1);
    buka.onupgradeneeded = () => {
      buka.result.createObjectStore("checkpoint", { keyPath: ["akun","id"] }).createIndex("akun", "akun");
    };
    buka.onsuccess = () => resolve(buka.result);
    buka.onerror = () => reject(buka.error);
  });
  try {
    return await new Promise<T>((resolve,reject) => {
      const tx = db.transaction("checkpoint", mode);
      const hasil = kerja(tx.objectStore("checkpoint"));
      tx.oncomplete = () => resolve(hasil.result);
      tx.onabort = () => reject(tx.error);
      tx.onerror = () => reject(tx.error);
    });
  } finally { db.close(); }
}

export async function bacaAntrean(akun: string): Promise<CatatanAntrean[]> {
  const catatan = await transaksi<Tersimpan[]>("readonly", (s) => s.index("akun").getAll(akun));
  return catatan.map(({ akun: _akun, foto, ...isian }) => {
    void _akun;
    return { ...isian, foto: foto instanceof Blob ? foto : new Blob([foto], { type:"image/jpeg" }) };
  });
}

export async function simpanAntrean(akun: string, data: CatatanAntrean) {
  // WebKit bisa menolak Blob hasil kamera di IndexedDB. Simpan byte JPEG; baca juga antrean lama.
  const foto = await data.foto.arrayBuffer();
  return transaksi("readwrite", (s) => s.put({ ...data, akun, foto }));
}
export const hapusAntrean = (akun: string, id: string) => transaksi("readwrite", (s) => s.delete([akun,id]));
