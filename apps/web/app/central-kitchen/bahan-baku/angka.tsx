"use client";
import { useState } from "react";
import { formatUangP3 } from "./uang";
import { latarIsian } from "../_bersama/kartu-catatan";
import { InputAngka } from "../_bersama/input-angka";
import { formatIsianAngka } from "../_bersama/format-isian-angka";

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
  const pecahan = value.split(".")[1];
  const teks = value.replace(".", ",");
  const tampil = formatIsianAngka(teks, teks.length, { uang })?.tampil ?? teks;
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
    <InputAngka
      id={id}
      className={latarIsian}
      uang={uang}
      desimal={uang ? 2 : undefined}
      ketat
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
      ubah={(nilai) => ubah(nilai.replace("−", "-").replaceAll(".", "").replace(",", "."))}
    />
  );
}
