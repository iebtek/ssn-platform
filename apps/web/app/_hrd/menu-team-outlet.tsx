"use client";

import { useCallback } from "react";
import { usePathname } from "next/navigation";
import type { Workspace } from "../gaya/workspaces";
import { useAkses } from "../masuk/sesi";
import { useMuatDaftar } from "../central-kitchen/_bersama/muat";
import { komunikasi } from "./komunikasi-data";

export function useMenuTeamOutlet(space: Workspace) {
  const akses = useAkses();
  const path = usePathname();
  const terhubung = space.slug === "outlet" && akses.status === "aktif" && akses.teamOutlet;
  const muat = useCallback(() => terhubung
    ? komunikasi<{ aktif: boolean; tim: boolean }>("hrd_menu_onboarding", { layar: path }) : Promise.resolve(null),
  [terhubung, path]);
  const { data } = useMuatDaftar(muat);
  if (space.slug !== "outlet") return space;
  return { ...space, groups: space.groups.filter(({ name }) =>
    name === "Onboarding" ? data?.aktif : name === "Onboarding Tim" ? data?.tim : true) };
}
