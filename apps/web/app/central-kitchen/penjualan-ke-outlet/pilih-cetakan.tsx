export type JenisCetakPenjualan = "nota" | "surat";

const pilihan = [
  ["nota", "Nota Penjualan", "A4 · dengan harga dan total"],
  ["surat", "Surat Jalan", "Kertas menerus 80 mm · isi 78 mm · tanpa harga"],
] as const;

export function PilihCetakan({ nilai, ubah, panjang }: {
  nilai: JenisCetakPenjualan; ubah: (nilai: JenisCetakPenjualan) => void; panjang?: number;
}) {
  return <>
    <fieldset className="grid gap-2.5">
      <legend className="sr-only">Dokumen cetak</legend>
      {pilihan.map(([jenis, judul, keterangan]) => <label key={jenis}
        className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
        <input name="dokumen-cetak-penjualan" type="radio" checked={nilai === jenis} onChange={() => ubah(jenis)}
          className="mt-0.5 size-4 shrink-0 accent-primary" />
        <span className="grid gap-0.5"><strong className="text-sm">{judul}</strong>
          <span className="text-xs text-muted-foreground">{keterangan}</span>
        </span>
      </label>)}
    </fieldset>
    {nilai === "surat" && <div className="space-y-1 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
      <p><strong>Xprinter XP-D4601B</strong> · kertas menerus 80 mm · skala 100% (Ukuran asli)</p>
      <p>Perkiraan panjang {panjang ?? "—"} mm · tanpa Fit to page</p>
      <p className="sm:hidden">Pilih aplikasi printer di menu bagikan PDF.</p>
    </div>}
  </>;
}
