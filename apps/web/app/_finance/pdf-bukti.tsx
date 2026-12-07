"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@ssn/ui/components/button";
import paketPdf from "pdfjs-dist/package.json";
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from "pdfjs-dist";

const aset = "/aset-pdf/" + paketPdf.version + "/";
const modul = aset + "pdf.min.mjs";

export default function PdfBukti({ url, gagal }: { url: string; gagal: () => void }) {
  const kanvas = useRef<HTMLCanvasElement>(null);
  const [dokumen, aturDokumen] = useState<PDFDocumentProxy>();
  const [halaman, aturHalaman] = useState(1);
  const [besar, aturBesar] = useState(false);
  const [tergambar, aturTergambar] = useState(0);
  const gagalRef = useRef(gagal);

  useEffect(() => {
    gagalRef.current = gagal;
  }, [gagal]);

  useEffect(() => {
    let aktif = true;
    const kendali = new AbortController();
    let muat: PDFDocumentLoadingTask | undefined;
    void import(/* webpackIgnore: true */ /* turbopackIgnore: true */ modul).then(async (legacy: typeof import("pdfjs-dist")) => {
      if (!aktif) return;
      const { getDocument, GlobalWorkerOptions } = legacy;
      GlobalWorkerOptions.workerSrc = aset + "pdf.worker.min.mjs";
      const respons = await fetch(url, { signal: kendali.signal });
      if (!respons.ok) throw new Error();
      const data = await respons.arrayBuffer();
      if (!aktif) return;
      muat = getDocument({ data, cMapUrl: aset + "cmaps/", cMapPacked: true,
        standardFontDataUrl: aset + "standard_fonts/", wasmUrl: aset + "wasm/", iccUrl: aset + "iccs/",
      });
      const hasil = await muat.promise;
      if (aktif) aturDokumen(hasil);
    }).catch(() => { if (aktif) gagalRef.current(); });
    return () => { aktif = false; kendali.abort(); void muat?.destroy().catch(() => {}); };
  }, [url]);

  useEffect(() => {
    if (!dokumen) return;
    let aktif = true;
    let gambar: RenderTask | undefined;
    void dokumen.getPage(halaman).then(async (lembar) => {
      const canvas = kanvas.current;
      if (!aktif || !canvas) return;
      const ukuran = lembar.getViewport({ scale: 1 });
      const viewport = lembar.getViewport({ scale: Math.min(2, 1800 / Math.max(ukuran.width, ukuran.height)) });
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      gambar = lembar.render({ canvas, viewport });
      await gambar.promise;
      if (aktif) aturTergambar(halaman);
    }).catch(() => { if (aktif) gagalRef.current(); });
    return () => { aktif = false; gambar?.cancel(); };
  }, [dokumen, halaman]);

  return <div className="grid w-full min-w-0 gap-2">
    {tergambar !== halaman && <p role="status" className="text-muted-foreground">Memuat halaman PDF…</p>}
    <div className="overflow-auto">
      <canvas ref={kanvas} role="img" aria-label={"Halaman PDF " + halaman}
        className={(tergambar === halaman ? "block " : "hidden ") + (besar ? "w-[200%] max-w-none" : "w-full")} />
    </div>
    {dokumen && <div className="flex flex-wrap items-center justify-center gap-2">
      {dokumen.numPages > 1 && <>
        <Button variant="outline" size="sm" disabled={halaman === 1} onClick={() => aturHalaman(halaman - 1)}>Sebelumnya</Button>
        <span className="text-sm">{halaman} dari {dokumen.numPages}</span>
        <Button variant="outline" size="sm" disabled={halaman === dokumen.numPages} onClick={() => aturHalaman(halaman + 1)}>Berikutnya</Button>
      </>}
      <Button variant="outline" size="sm" onClick={() => aturBesar(!besar)}>{besar ? "Perkecil PDF" : "Perbesar PDF"}</Button>
    </div>}
  </div>;
}
