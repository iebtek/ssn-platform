"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { TooltipProvider } from "@ssn/ui/components/tooltip";
import type { VersiPayslip } from "../../../../../packages/domain/src/hrd/payslip";
import { FormatPayslip } from "./format-payslip";
import "../../central-kitchen/_bersama/lembar-cetak.css";
import styles from "./payslip-cetak.module.css";

export function useUnduhPayslip() {
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");

  async function unduh(bulan: string, slip: VersiPayslip) {
    if (sibuk) return;
    setSibuk(true);
    setGalat("");
    const wadah = document.createElement("div");
    wadah.hidden = true;
    document.body.append(wadah);
    const akar = createRoot(wadah);
    try {
      flushSync(() => akar.render(
        <TooltipProvider>
          <FormatPayslip orang={slip.isi} bulan={bulan} terbit revisi={slip.versi} terbitPada={slip.terbit_pada} />
        </TooltipProvider>,
      ));
      const isi = wadah.firstElementChild;
      if (!(isi instanceof HTMLElement)) throw new Error("Isi slip kosong.");
      isi.classList.add("ck-lembar-cetak", styles.lembar);
      // Pencetak PDF menggambar teks asli, jadi huruf besar dari CSS diterapkan ke teksnya.
      isi.querySelectorAll("[data-kapital]").forEach((el) => { el.textContent = el.textContent!.toUpperCase(); });
      const { buatPdfCetak } = await import("../../central-kitchen/_bersama/pdf-cetak");
      const nama = "payslip-" + bulan.slice(0, 7) + (slip.versi > 1 ? "-revisi-" + (slip.versi - 1) : "") + ".pdf";
      const { berkas } = await buatPdfCetak(isi, nama);
      const url = URL.createObjectURL(berkas);
      const tautan = document.createElement("a");
      tautan.href = url;
      tautan.download = nama;
      tautan.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      setGalat("PDF belum bisa dibuat. Coba lagi.");
    } finally {
      akar.unmount();
      wadah.remove();
      setSibuk(false);
    }
  }

  return { unduh, sibuk, galat };
}
