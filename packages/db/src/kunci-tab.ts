// Antrean lokal pada satu tab. Operasi yang lewat batas tetap berjalan satu kali.
export function buatKunciTab(batas = 5000) {
  const antrean = new Map<string, Set<Promise<void>>>();
  return async <T>(nama: string, _batasSdk: number, kerja: () => Promise<T>): Promise<T> => {
    const giliran = antrean.get(nama) ?? new Set<Promise<void>>();
    antrean.set(nama, giliran);
    const sebelumnya = Promise.all(giliran);
    let lepas!: () => void;
    const selesai = new Promise<void>((resolve) => { lepas = resolve; });
    giliran.add(selesai);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([sebelumnya, new Promise<void>((resolve) => { timer = setTimeout(resolve, batas); })]);
      clearTimeout(timer);
      return await kerja();
    } finally {
      lepas();
      giliran.delete(selesai);
      if (!giliran.size) antrean.delete(nama);
    }
  };
}
