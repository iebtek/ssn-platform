import { Suspense } from "react";
import LayarCheckPoint from "./layar";

export default function Checkpoint() {
  return <Suspense fallback={<p role="status">Memuat Checkpoint Logistik…</p>}><LayarCheckPoint /></Suspense>;
}
