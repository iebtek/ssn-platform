"use client";

import { useAkses } from "../../masuk/sesi";

export function useFinanceBacaSaja() {
  const akses = useAkses();
  return akses.status === "aktif" && akses.peran === "finance";
}
