"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { alamatLaporanPembayaran } from "../../_finance/alamat-pembayaran-supplier";
import { GarisMemuat } from "../../central-kitchen/_bersama/muat";

export default function AlihkanLaporanPembayaran() {
  const router = useRouter();
  useEffect(() => {
    router.replace(alamatLaporanPembayaran(new URLSearchParams(window.location.search)));
  }, [router]);
  return <GarisMemuat />;
}
