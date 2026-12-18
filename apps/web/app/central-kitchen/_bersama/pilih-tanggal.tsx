"use client";

import { PemilihKalender } from "./rentang-tanggal";

export function PilihTanggal({ id, nilai, ubah, disabled, pilihTahun, min, maks, classNamePemicu }: {
  id?: string;
  nilai: string;
  ubah: (tanggal: string) => void;
  disabled?: boolean;
  pilihTahun?: boolean;
  min?: string;
  maks?: string;
  classNamePemicu?: string;
}) {
  return <PemilihKalender id={id} nilai={[nilai, nilai]} ubah={ubah} disabled={disabled} pilihTahun={pilihTahun} min={min} maks={maks} classNamePemicu={classNamePemicu} satuTanggal />;
}
