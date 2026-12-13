"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Page() {
  const router = useRouter();
  useEffect(() => { router.replace("/head-office/transfer-karyawan/?tab=kompensasi"); }, [router]);
  return null;
}
