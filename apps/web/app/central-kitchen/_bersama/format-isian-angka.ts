export function formatIsianAngka(teks: string, kursor: number, { uang = false, desimal, maju = false }: {
  uang?: boolean;
  desimal?: number;
  maju?: boolean;
} = {}) {
  const bersih = teks.trim().replace(/^([-−]?)Rp\s*/i, "$1").replaceAll(".", "");
  if (!/^[-−]?\d*(,\d*)?$/.test(bersih)) return;

  const negatif = /^[-−]/.test(bersih);
  const [bulat, pecahan] = bersih.replace(/^[-−]/, "").split(",");
  if (desimal !== undefined && (pecahan?.length ?? 0) > desimal) return;

  const digit = bulat.replace(/^0+(?=\d)/, "") || (pecahan === undefined ? "" : "0");
  const tanda = negatif ? "−" : "";
  const angka = digit.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (pecahan === undefined ? "" : "," + pecahan);
  const nilai = tanda + angka;
  const awalan = tanda + (uang && angka ? "Rp" : "");
  const tampil = awalan + angka;
  let sisa = teks.slice(kursor).replace(/[^0-9,]/g, "").length;
  let posisi = tampil.length;
  while (posisi > awalan.length && sisa > 0) {
    if (/[0-9,]/.test(tampil[--posisi])) sisa--;
  }
  if (!maju && tampil[posisi - 1] === ".") posisi--;
  return { nilai, tampil, posisi };
}
