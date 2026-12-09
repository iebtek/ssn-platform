"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { alamatKelolaKategori } from "../dokumen/alamat";

export default function SumberDokumenPage() {
  const router = useRouter();
  useEffect(() => { router.replace(alamatKelolaKategori); }, [router]);
  return <Link href={alamatKelolaKategori}>Buka Kelola kategori</Link>;
}
