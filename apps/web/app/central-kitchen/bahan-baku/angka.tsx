"use client";
import { useState } from "react";
import { formatUangP3 } from "./uang";
import { latarIsian } from "../_bersama/kartu-catatan";
import { Input } from "../../gaya/b/_ui/input";

// State memakai titik desimal; tampilan mempertahankan koma dan nol saat pengguna mengetik.
export function Angka({
  id,
  value,
  ubah,
  uang,
  wajib,
  disabled,
  positif,
  desimal,
  placeholder,
}: {
  id?: string;
  value: string;
  ubah: (v: string) => void;
  uang?: boolean;
  wajib?: boolean;
  disabled?: boolean;
  positif?: boolean;
  desimal?: number;
  placeholder?: string;
}) {
  const [fokus, setFokus] = useState(false);
  const negatif = value.startsWith("-");
  const [bulat, pecahan] = value.replace(/^-/, "").split(".");
  const kelompok = bulat.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const pecahanTampil = uang ? pecahan?.slice(0, 2) : pecahan;
  const tampil = value
    ? (negatif ? "−" : "") +
      (uang ? "Rp" : "") +
      kelompok +
      (pecahanTampil === undefined ? "" : "," + pecahanTampil)
    : "";
  const tampilanUang =
    uang && value && Number.isFinite(Number(value)) && (!fokus || (pecahan?.length ?? 0) > 2);
  const sah =
    !value ||
    (/^-?\d+(\.\d*)?$/.test(value) &&
      Number.isFinite(Number(value)) &&
      Number(value) >= 0 &&
      (!positif || Number(value) > 0) &&
      (desimal === undefined || (pecahan?.length ?? 0) <= desimal));
  return (
    <Input
      id={id}
      className={latarIsian}
      type="text"
      inputMode="decimal"
      placeholder={placeholder}
      value={tampilanUang ? formatUangP3(Number(value)) : tampil}
      required={wajib}
      disabled={disabled}
      ref={(el) => {
        el?.setCustomValidity(sah ? "" : "Periksa nilai dan jumlah angka desimal.");
      }}
      onFocus={() => setFokus(true)}
      onBlur={() => {
        setFokus(false);
        if (value && Number(value) === 0) ubah("0");
      }}
      onChange={(e) => {
        const el = e.currentTarget;
        const masukan = el.value.replace("−", "-").replace("Rp", "").replaceAll(".", "");
        if (!(uang ? /^-?\d*(,\d{0,2})?$/ : /^-?\d*(,\d*)?$/).test(masukan)) return;
        const sisa = el.value.slice(el.selectionStart ?? el.value.length).replace(/[^0-9,]/g, "").length;
        ubah(
          masukan
            .replace(/^0+(?=\d)/, "")
            .replace(/^,/, "0,")
            .replace(",", "."),
        );
        if (sisa)
          requestAnimationFrame(() => {
            let pos = el.value.length,
              n = sisa;
            while (pos && n) if (/[0-9,]/.test(el.value[--pos])) n--;
            el.setSelectionRange(pos, pos);
          });
      }}
    />
  );
}
