"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { alamatPembayaranKaryawan } from "../../gaya/workspaces";

export default function Page() {
  const router = useRouter();
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set("tab", "kompensasi");
    router.replace(alamatPembayaranKaryawan + "?" + params);
  }, [router]);
  return null;
}
