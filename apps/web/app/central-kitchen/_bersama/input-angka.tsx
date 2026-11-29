"use client";

import { useLayoutEffect, useReducer, useRef, type ComponentProps } from "react";
import { Input } from "../../gaya/b/_ui/input";
import { formatIsianAngka } from "./format-isian-angka";

type Properti = Omit<ComponentProps<typeof Input>, "type" | "inputMode" | "onChange" | "value"> & {
  value: string;
  ubah: (nilai: string) => void;
  uang?: boolean;
  desimal?: number;
  ketat?: boolean;
  nonNegatif?: boolean;
};

export function InputAngka({ value, ubah, uang, desimal, ketat, nonNegatif, ...props }: Properti) {
  const kursor = useRef<{ input: HTMLInputElement; tampil: string; posisi: number }>(null);
  const [, renderUlang] = useReducer((nomor: number) => nomor + 1, 0);

  useLayoutEffect(() => {
    const edit = kursor.current;
    kursor.current = null;
    if (!edit || edit.tampil !== value) return;
    const { input, posisi } = edit;
    if (input.ownerDocument.activeElement !== input) return;
    // React dapat menulis ulang nilai input terkontrol saat commit, termasuk saat titik dikembalikan.
    if (input.value !== value) input.value = value;
    input.setSelectionRange(posisi, posisi);
  });

  return <Input {...props} value={value} type="text" inputMode="decimal" onChange={(e) => {
    const input = e.currentTarget;
    if (nonNegatif && /[^\d.,]/.test(input.value)) return;
    const maju = e.nativeEvent instanceof InputEvent && e.nativeEvent.inputType === "deleteContentForward";
    const hasil = formatIsianAngka(input.value, input.selectionStart ?? input.value.length, { uang, desimal, maju });
    if (!hasil) {
      if (!ketat) ubah(uang ? input.value.replace(/^([-−]?)Rp\s*/i, "$1") : input.value);
      return;
    }

    kursor.current = { input, tampil: hasil.tampil, posisi: hasil.posisi };
    // Backspace pada titik bisa menghasilkan nilai yang sama dan tetap perlu memindahkan kursor.
    renderUlang();
    ubah(hasil.nilai);
  }} />;
}
