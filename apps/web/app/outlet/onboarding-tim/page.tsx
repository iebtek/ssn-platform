"use client";

import { AksesKomunikasi } from "../../_hrd/komunikasi-ui";
import { DaftarOnboardingPetugas } from "../../head-office/onboarding/daftar";

export default function OnboardingTimPage() {
  return <AksesKomunikasi teamOutlet peran={["crew"]}><DaftarOnboardingPetugas /></AksesKomunikasi>;
}
