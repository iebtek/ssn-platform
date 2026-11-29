"use client";

import type { ComponentProps } from "react";
import { Input } from "../../gaya/b/_ui/input";
import { formatIsianAngka } from "./format-isian-angka";

type Properti = Omit<ComponentProps<typeof Input>, "type" | "inputMode" | "onChange" | "value"> & {
  value: string;
  ubah: (nilai: string) => void;
  uang?: boolean;
  desimal?: number;
  ketat?: boolean;
};

export function InputAngka({ value, ubah, uang, desimal, ketat, ...props }: Properti) {
  return <Input {...props} value={value} type="text" inputMode="decimal" onChange={(e) => {
    const input = e.currentTarget;
    const maju = e.nativeEvent instanceof InputEvent && e.nativeEvent.inputType === "deleteContentForward";
    const hasil = formatIsianAngka(input.value, input.selectionStart ?? input.value.length, { uang, desimal, maju });
    if (!hasil) {
      if (!ketat) ubah(uang ? input.value.replace(/^([-−]?)Rp\s*/i, "$1") : input.value);
      return;
    }

    if (input.value !== hasil.tampil) input.value = hasil.tampil;
    input.setSelectionRange(hasil.posisi, hasil.posisi);
    ubah(hasil.nilai);
  }} />;
}
