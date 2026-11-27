"use client";

import { PemilihKalender } from "./rentang-tanggal";

export function PilihTanggal({ id, nilai, ubah, disabled }: {
  id?: string;
  nilai: string;
  ubah: (tanggal: string) => void;
  disabled?: boolean;
}) {
  return <PemilihKalender id={id} nilai={[nilai, nilai]} ubah={ubah} disabled={disabled} satuTanggal />;
}
