"use client";

import { PemilihKalender } from "./rentang-tanggal";

export function PilihTanggal({ id, nilai, ubah, disabled, pilihTahun, min }: {
  id?: string;
  nilai: string;
  ubah: (tanggal: string) => void;
  disabled?: boolean;
  pilihTahun?: boolean;
  min?: string;
}) {
  return <PemilihKalender id={id} nilai={[nilai, nilai]} ubah={ubah} disabled={disabled} pilihTahun={pilihTahun} min={min} satuTanggal />;
}
