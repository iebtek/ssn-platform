import { Fragment } from "react";

export function SelBarang({ barang, cari }: { barang: string[]; cari: string }) {
  const kata = cari.trim().toLowerCase();
  const daftar = barang.map((nama) => ({ nama, posisi: kata ? nama.toLowerCase().indexOf(kata) : -1 }));
  const urut = [...daftar.filter(({ posisi }) => posisi >= 0), ...daftar.filter(({ posisi }) => posisi < 0)];
  return <span title={barang.length ? barang.join(", ") : undefined} className="inline-block max-w-64 truncate align-middle">
    {urut.length ? urut.map(({ nama, posisi }, i) => <Fragment key={i}>
      {i > 0 && ", "}
      {posisi < 0 ? nama : <>
        {nama.slice(0, posisi)}
        <mark className="rounded-sm bg-warning px-0.5 text-warning-foreground">{nama.slice(posisi, posisi + kata.length)}</mark>
        {nama.slice(posisi + kata.length)}
      </>}
    </Fragment>) : "—"}
  </span>;
}
