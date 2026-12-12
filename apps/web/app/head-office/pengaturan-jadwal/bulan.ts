import { useCallback } from "react";
import { useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { bacaBulan } from "./data";

export const labelBulanJadwal = (bulan: string) => new Intl.DateTimeFormat("id-ID", {
  month: "long", year: "numeric", timeZone: "UTC",
}).format(new Date(bulan + "T00:00:00Z"));

export function useBulanJadwal(bulan: string) {
  const ambil = useCallback(() => bacaBulan(bulan), [bulan]);
  return useMuatDaftar(ambil);
}
