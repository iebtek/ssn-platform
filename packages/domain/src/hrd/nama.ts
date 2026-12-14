/**
 * Menata nama orang untuk tampilan dan isian nama yang selesai diedit.
 */
export function formatNamaOrang(nilai: string): string {
  const rapi = nilai.trim().replace(/\s+/g, " ").toLocaleLowerCase("id-ID");
  return rapi.replace(/(^|[ .-])(\p{L})/gu, (_, pemisah: string, huruf: string) =>
    pemisah + huruf.toLocaleUpperCase("id-ID"));
}
