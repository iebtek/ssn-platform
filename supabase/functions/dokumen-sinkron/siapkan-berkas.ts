export async function siapkanBerkas<T extends { id: string; nama: string }, Isi>(
  dokumen: readonly T[],
  konversi: (item: T) => Promise<Isi>,
  batas: AbortSignal,
) {
  const berkas: { drive_id: string; judul: string; isi: Isi }[] = [];
  const gagal: { nama: string; galat: unknown }[] = [];
  for (const item of dokumen) {
    batas.throwIfAborted();
    try {
      berkas.push({ drive_id: item.id, judul: item.nama, isi: await konversi(item) });
    } catch (e) {
      batas.throwIfAborted();
      gagal.push({ nama: item.nama, galat: e instanceof Error ? e.message : undefined });
    }
  }
  return { berkas, gagal };
}
