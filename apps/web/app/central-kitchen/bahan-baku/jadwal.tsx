"use client";

import { useState } from "react";
import { ringkasJadwalOpname, type JadwalOpname } from "@ssn/domain";
import { awalJadwalOpname, DialogJadwalOpname } from "../_bersama/dialog-jadwal-opname";

export function Frekuensi({ tersimpan }: { tersimpan: unknown }) {
  const lama =
    tersimpan &&
    typeof tersimpan === "object" &&
    "periode" in tersimpan &&
    "hari" in tersimpan &&
    Array.isArray(tersimpan.hari) &&
    tersimpan.hari.every((h) => typeof h === "string")
      ? ({ ...awalJadwalOpname, ...tersimpan } as JadwalOpname)
      : null;
  const [nilai, setNilai] = useState(lama);
  const [diganti, setDiganti] = useState(false);
  return (
    <div className="space-y-2">
      <h3 className="text-sm leading-snug font-medium">Frekuensi opname</h3>
      <input type="hidden" name="jadwal" value={JSON.stringify(diganti ? nilai : (tersimpan ?? null))} />
      <div className="flex flex-col items-start gap-2 sm:min-h-9 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
        <p className="text-sm text-muted-foreground">
          {nilai ? ringkasJadwalOpname(nilai) : tersimpan && !diganti ? "Jadwal tersimpan" : "Belum dijadwalkan"}
        </p>
        <DialogJadwalOpname nilai={nilai} simpan={(jadwal) => {
          setNilai(jadwal);
          setDiganti(true);
        }} />
      </div>
    </div>
  );
}
