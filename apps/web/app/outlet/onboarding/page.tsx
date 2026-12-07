"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AlihkanOnboarding() {
  const router = useRouter();
  useEffect(() => { router.replace("/outlet/"); }, [router]);
  return null;
}
