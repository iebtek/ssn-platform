import type { ReactNode } from "react";
import { SesiMuatCK } from "./_bersama/muat";

export default function Layout({ children }: { children: ReactNode }) {
  return <SesiMuatCK>{children}</SesiMuatCK>;
}
