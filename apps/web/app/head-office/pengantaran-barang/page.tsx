import { Suspense } from "react";
import LayarPengantaranBarang from "./layar";

export default function PengantaranBarang() {
  return <Suspense fallback={<p role="status">Memuat Pengantaran barang…</p>}><LayarPengantaranBarang /></Suspense>;
}
