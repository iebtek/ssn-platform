export const tombolUtamaHP = "min-h-11 md:min-h-0";
export const judulHalaman = "text-2xl font-bold tracking-tight";
// Bilah lengket mengisi tepi bawah. Halaman tanpa bilah tetap memakai bantalan wadah.
export const formHalaman = "flex w-full flex-1 flex-col gap-4 has-[[data-bilah-aksi]]:-mb-4";

// Ruang isi bisa menyusut tanpa memotong tabel atau mendorong pagination ke luar daftar.
export const wadahTabelDaftar = "relative min-h-32 min-w-0 flex-1 overflow-hidden rounded-lg border " +
  "[&>[data-slot=table-container]]:h-full [&>[data-slot=table-container]]:max-h-[65dvh]";
