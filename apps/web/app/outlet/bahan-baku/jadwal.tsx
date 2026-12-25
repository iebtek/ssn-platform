"use client";

import { ringkasJadwalOpname, type JadwalOpname } from "@ssn/domain";
import { awalJadwalOpname, DialogJadwalOpname } from "../../central-kitchen/_bersama/dialog-jadwal-opname";

export function bacaJadwal(tersimpan: unknown): JadwalOpname | null {
  return tersimpan &&
    typeof tersimpan === "object" &&
    "periode" in tersimpan &&
    "hari" in tersimpan &&
    Array.isArray(tersimpan.hari) &&
    tersimpan.hari.every((h) => typeof h === "string")
    ? ({ ...awalJadwalOpname, ...tersimpan } as JadwalOpname)
    : null;
}

export function Frekuensi({
  nilai,
  disabled = false,
  ubah,
}: {
  nilai: JadwalOpname | null;
  disabled?: boolean;
  ubah: (jadwal: JadwalOpname | null) => void;
}) {
  return (
    <div className="min-w-0 space-y-1">
      <h3 className="text-sm font-medium">Frekuensi opname</h3>
      <div className="flex min-h-9 flex-wrap items-center gap-x-3 gap-y-1">
        <p className="text-sm text-muted-foreground">
          {nilai ? ringkasJadwalOpname(nilai) : "Belum dijadwalkan"}
        </p>
        {!disabled && <DialogJadwalOpname nilai={nilai} simpan={ubah} />}
      </div>
    </div>
  );
}
