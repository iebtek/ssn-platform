"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Page() {
  const router = useRouter();
  useEffect(() => { router.replace("/head-office/komponen-gaji/?tab=tarif-gaji"); }, [router]);
  return null;
}
