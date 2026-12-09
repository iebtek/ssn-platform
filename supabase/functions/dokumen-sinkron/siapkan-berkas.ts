export async function siapkanBerkas<T, Isi>(
  dokumen: readonly { id: string; nama: string; dokumen: T }[],
  konversi: (dokumen: T, nama: string) => Promise<Isi>,
  batas: AbortSignal,
) {
  const berkas: { drive_id: string; judul: string; isi: Isi }[] = [];
  const gagal: { nama: string; galat: string }[] = [];
  for (const item of dokumen) {
    batas.throwIfAborted();
    try {
      berkas.push({ drive_id: item.id, judul: item.nama, isi: await konversi(item.dokumen, item.nama) });
    } catch (e) {
      batas.throwIfAborted();
      gagal.push({ nama: item.nama, galat: e instanceof Error ? e.message : "Dokumen belum bisa dikonversi." });
    }
  }
  return { berkas, gagal };
}
