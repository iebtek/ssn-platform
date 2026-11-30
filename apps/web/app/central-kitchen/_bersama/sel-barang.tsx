import { Fragment } from "react";

export function SelBarang({ barang, cari }: { barang: string[]; cari: string }) {
  const kata = cari.trim().toLowerCase();
  const daftar = barang.map((nama) => ({
    nama,
    posisi: kata ? nama.toLowerCase().indexOf(kata) : -1,
  }));
  const urut = [...daftar.filter(({ posisi }) => posisi >= 0), ...daftar.filter(({ posisi }) => posisi < 0)];

  return <span className="inline-block max-w-64 truncate align-middle" title={barang.join(", ")}>
    {urut.map(({ nama, posisi }, index) => <Fragment key={index}>
      {index > 0 && ", "}
      {posisi < 0 ? nama : <>
        {nama.slice(0, posisi)}
        <mark className="rounded-sm bg-primary/15 text-foreground">{nama.slice(posisi, posisi + kata.length)}</mark>
        {nama.slice(posisi + kata.length)}
      </>}
    </Fragment>)}
  </span>;
}
