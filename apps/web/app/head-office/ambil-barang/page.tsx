"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { alamatPengantaranBarang } from "../../gaya/workspaces";

export default function AlamatAmbilBarangLama() {
  const router = useRouter();
  useEffect(() => { router.replace(alamatPengantaranBarang); }, [router]);
  return <Link href={alamatPengantaranBarang}>Buka Pengantaran barang</Link>;
}
