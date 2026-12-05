"use client";

import { PemilihKalender } from "./rentang-tanggal";

export function PilihTanggal({ id, nilai, ubah, disabled, pilihTahun }: {
  id?: string;
  nilai: string;
  ubah: (tanggal: string) => void;
  disabled?: boolean;
  pilihTahun?: boolean;
}) {
  return <PemilihKalender id={id} nilai={[nilai, nilai]} ubah={ubah} disabled={disabled} pilihTahun={pilihTahun} satuTanggal />;
}
