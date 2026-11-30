import type { ReactNode } from "react";
import { SesiMuatCK } from "./_bersama/muat";
import { SiapkanKodeMenuCK } from "./_bersama/siapkan-kode-menu";

export default function Layout({ children }: { children: ReactNode }) {
  return <SesiMuatCK><SiapkanKodeMenuCK />{children}</SesiMuatCK>;
}
