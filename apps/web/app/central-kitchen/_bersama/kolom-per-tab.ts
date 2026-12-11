export function siapkanKolomTab(
  pilihan: ReadonlyMap<string, string[]>,
  tab: string,
  tersembunyiAwal: string[] = [],
) {
  if (pilihan.has(tab)) return pilihan;
  return new Map(pilihan).set(tab, tersembunyiAwal);
}
