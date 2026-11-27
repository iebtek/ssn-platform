"use client";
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
}: {
  id?: string;
  value: string;
  ubah: (v: string) => void;
  uang?: boolean;
  wajib?: boolean;
  disabled?: boolean;
  positif?: boolean;
  desimal?: number;
}) {
  const negatif = value.startsWith("-");
  const [bulat, pecahan] = value.replace(/^-/, "").split(".");
  const kelompok = bulat.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const tampil = value
    ? (negatif ? "−" : "") + (uang ? "Rp" : "") + kelompok + (pecahan === undefined ? "" : "," + pecahan)
    : "";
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
      type="text"
      inputMode="decimal"
      value={tampil}
      required={wajib}
      disabled={disabled}
      ref={(el) => {
        el?.setCustomValidity(sah ? "" : "Periksa nilai dan jumlah angka desimal.");
      }}
      onBlur={() => {
        if (value && Number(value) === 0) ubah("0");
      }}
      onChange={(e) => {
        const el = e.currentTarget;
        const masukan = el.value.replace("−", "-").replace("Rp", "").replaceAll(".", "");
        if (!/^-?\d*(,\d*)?$/.test(masukan)) return;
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
