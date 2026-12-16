"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Page() {
  const router = useRouter();
  useEffect(() => {
    const sub = new URLSearchParams(window.location.search).get("sub");
    const query = new URLSearchParams({ tab: "tarif-gaji" });
    if (sub === "umum" || sub === "karyawan") query.set("sub", sub);
    router.replace("/head-office/komponen-gaji/?" + query);
  }, [router]);
  return null;
}
