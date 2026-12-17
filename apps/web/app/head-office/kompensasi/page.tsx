"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function Page() {
  const router = useRouter();
  const query = useSearchParams();
  useEffect(() => {
    const params = new URLSearchParams(query.toString());
    params.set("tab", "kompensasi");
    router.replace("/head-office/transfer-karyawan/?" + params);
  }, [query, router]);
  return null;
}
