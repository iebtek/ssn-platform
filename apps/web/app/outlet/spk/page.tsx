"use client";

import { AksesKomunikasi } from "../../_hrd/komunikasi-ui";
import { PratinjauSPK } from "./pratinjau-spk";

export default function SPK() {
  return <AksesKomunikasi teamOutlet peran={["owner", "manager", "hrd", "crew"]}><PratinjauSPK /></AksesKomunikasi>;
}
