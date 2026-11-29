"use client";

import { useEffect, useId, useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../gaya/b/_ui/dialog";
import { Input } from "../../gaya/b/_ui/input";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { buatPdfCetak } from "./pdf-cetak";
import type { DokumenWA } from "./kirim-wa";

function nomorWA(nomor: string) {
  return nomor.replace(/[^\d]/g, "").replace(/^(?:0062|0|62)?(?=\d)/, "62");
}

export default function DialogWA({ dokumen, tutup }: { dokumen: DokumenWA; tutup: () => void }) {
  const id = useId();
  const [telepon, setTelepon] = useState(dokumen.telepon ?? "");
  const [pesan, setPesan] = useState(dokumen.pesan);
  const [pdf, setPdf] = useState<{ berkas: File; halaman: number }>();
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [percobaan, ulang] = useState(0);
  const { berkas, tampilanCetak } = dokumen;
  useEffect(() => {
    let aktif = true;
    const sumber = document.querySelector<HTMLElement>(tampilanCetak);
    const hasil = sumber ? buatPdfCetak(sumber, berkas) : Promise.reject(new Error("Tampilan cetak belum tersedia."));
    void hasil.then((hasil) => {
      if (aktif) setPdf(hasil);
    }).catch(() => {
      if (aktif) setGalat("PDF belum bisa dibuat. Coba lagi.");
    });
    return () => { aktif = false; };
  }, [berkas, tampilanCetak, percobaan]);

  async function kirim() {
    if (!pdf || sibuk) return;
    setGalat("");
    const hp = window.matchMedia("(pointer: coarse)").matches;
    const data = { files: [pdf.berkas], text: pesan };
    if (hp && navigator.share && navigator.canShare?.({ files: data.files })) {
      setSibuk(true);
      try {
        await navigator.share(data);
        tutup();
      } catch (e) {
        if (!(e instanceof DOMException && e.name === "AbortError")) setGalat("Menu bagikan gagal dibuka. Coba lagi.");
      } finally {
        setSibuk(false);
      }
      return;
    }
    const tujuan = telepon.trim();
    const nomor = nomorWA(tujuan);
    if ((hp || tujuan) && (!/^[+\d().\s-]+$/.test(tujuan) || !/^62[1-9]\d{6,12}$/.test(nomor))) {
      setGalat("Isi nomor WhatsApp penerima yang valid.");
      return;
    }
    const url = URL.createObjectURL(pdf.berkas);
    const unduh = document.createElement("a");
    unduh.href = url;
    unduh.download = pdf.berkas.name;
    unduh.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    const query = new URLSearchParams({ text: pesan });
    if (!hp && nomor) query.set("phone", nomor);
    const alamat = hp ? "https://wa.me/" + nomor : "https://web.whatsapp.com/send";
    window.open(alamat + "?" + query, "_blank", "noopener,noreferrer");
    tutup();
  }

  return <Dialog open onOpenChange={(buka) => { if (!buka) tutup(); }}>
    <DialogContent showCloseButton={false}
      className="max-h-[90dvh] overflow-y-auto max-sm:inset-x-0 max-sm:top-auto max-sm:bottom-0 max-sm:w-full max-sm:max-w-none max-sm:translate-none max-sm:rounded-b-none max-sm:pb-[max(--spacing(4),env(safe-area-inset-bottom))] sm:max-w-[520px]">
      <div aria-hidden="true" className="mx-auto h-1 w-9 rounded-full bg-border sm:hidden" />
      <DialogTitle>{dokumen.judul}</DialogTitle>
      <DialogDescription className="sr-only">Kirim PDF dan pesan melalui WhatsApp.</DialogDescription>
      <label className="grid gap-1.5 text-sm font-medium" htmlFor={id + "-wa"}>
        Penerima <span className="text-xs font-normal text-muted-foreground">{dokumen.namaPenerima}</span>
        <Input id={id + "-wa"} type="tel" autoComplete="off" value={telepon} onChange={(e) => setTelepon(e.target.value)} />
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        Pesan
        <Textarea rows={5} className="max-sm:text-sm" value={pesan} onChange={(e) => setPesan(e.target.value)} />
      </label>
      <div className="flex min-w-0 items-center gap-3 rounded-lg border bg-muted px-3 py-2 text-sm">
        <span className="rounded-md bg-destructive/10 px-2 py-1 font-semibold">PDF</span>
        <div className="min-w-0">
          <b className="block break-all">{dokumen.berkas}</b>
          <span role="status" className="text-xs text-muted-foreground">{pdf ? <>A4 · {pdf.halaman} halaman<span className="hidden sm:inline"> · sama dengan hasil Cetak</span></> :
            galat ? "PDF belum tersedia" : "Menyiapkan PDF…"}</span>
        </div>
      </div>
      <p className="text-xs text-muted-foreground pointer-coarse:hidden">PDF akan terunduh. Lampirkan ke chat di WhatsApp Web.</p>
      {galat && <p role="alert" className="rounded-lg border border-destructive bg-destructive/10 p-2 text-sm">{galat}</p>}
      <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
        <Button variant="outline" onClick={tutup}>Batal</Button>
        {!pdf && galat ? <Button onClick={() => { setGalat(""); ulang((n) => n + 1); }}>Coba lagi</Button> :
          <Button className="bg-success-foreground text-background hover:bg-success-foreground/90" disabled={!pdf || sibuk} onClick={kirim}>Kirim ke WA</Button>}
      </div>
    </DialogContent>
  </Dialog>;
}
