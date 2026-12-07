"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const tujuan = "/head-office/data-karyawan/";

export default function Pengguna() {
  const router = useRouter();
  useEffect(() => { router.replace(tujuan); }, [router]);
  return <Link href={tujuan}>Buka Data Karyawan</Link>;
}
