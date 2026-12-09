export type CatatanAntrean = {
  id: string;
  waktuHP: number;
  foto: Blob;
  jenis: "Berangkat" | "Tiba";
  outlet_id: string;
  lintang: number | null;
  bujur: number | null;
  akurasi: number | null;
  alasan_lokasi: string;
  penyebab_telat: string;
  keterangan: string;
};

type Tersimpan = CatatanAntrean & { akun: string };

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

export const bacaAntrean = (akun: string) => transaksi<Tersimpan[]>("readonly", (s) => s.index("akun").getAll(akun));
export const simpanAntrean = (akun: string, data: CatatanAntrean) => transaksi("readwrite", (s) => s.put({ ...data, akun }));
export const hapusAntrean = (akun: string, id: string) => transaksi("readwrite", (s) => s.delete([akun,id]));
