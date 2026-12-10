import { deepEqual } from "node:assert/strict";
import { test } from "node:test";
import { statusPilihSemua } from "../apps/web/app/central-kitchen/_bersama/tabel-status-pilihan.ts";

test("Pilih semua membedakan sedang memuat dari hasil kosong", () => {
  deepEqual(statusPilihSemua(true, 0), { disabled: true, alasan: undefined });
  deepEqual(statusPilihSemua(false, 0), { disabled: true, alasan: "Tidak ada baris yang memenuhi syarat" });
  deepEqual(statusPilihSemua(false, 1), { disabled: false, alasan: undefined });
});
