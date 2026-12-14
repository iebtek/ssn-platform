"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { alamatCheckPoint } from "../../gaya/workspaces";

export default function AlamatAmbilBarangLama() {
  const router = useRouter();
  useEffect(() => { router.replace(alamatCheckPoint); }, [router]);
  return <Link href={alamatCheckPoint}>Buka Checkpoint Logistik</Link>;
}
