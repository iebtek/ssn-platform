"use client";

import { AksesKomunikasi } from "../../_hrd/komunikasi-ui";
import { DaftarOnboardingPetugas } from "./daftar";

export default function OnboardingPage() {
  return <AksesKomunikasi peran={["owner", "hrd"]}><DaftarOnboardingPetugas /></AksesKomunikasi>;
}
