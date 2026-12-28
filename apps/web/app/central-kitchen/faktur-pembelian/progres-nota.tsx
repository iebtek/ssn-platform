"use client";

import { useEffect, useState } from "react";
import { Check, LoaderCircle, RotateCw, Sparkles, TriangleAlert } from "lucide-react";
import { progresBacaNota } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { warnaLangkah } from "../../_kerangka/warna-langkah";
import { bacaNota, rpcNota } from "./data-nota";

type Progres = { mulai: string | null; jumlahFoto: number; rataPerFoto: number; po: string | null };

export function ProgresNota({ id, foto }: { id: string; foto: number }) {
  const [data, isiData] = useState<Progres | null>(null);
  const [ulang, isiUlang] = useState(false);
  const [sibuk, isiSibuk] = useState(false);
  const [galat, isiGalat] = useState("");
  useEffect(() => {
    let aktif = true;
    void rpcNota("ck_progres_baca_nota", { id })
      .then((hasil) => { if (aktif) isiData(hasil as Progres | null); })
      .catch(() => {});
    return () => { aktif = false; };
  }, [id, ulang]);
  async function bacaUlang() {
    isiSibuk(true);
    isiGalat("");
    try {
      await bacaNota({ id, ulang: true });
      isiUlang((lama) => !lama);
    } catch {
      isiGalat("Nota belum terbaca. Coba Baca ulang.");
    } finally { isiSibuk(false); }
  }
  // key: sesudah Baca ulang timer mulai dari awal walau server tidak mengirim waktu mulai baru.
  return <TampilanProgresNota key={Number(ulang)} foto={data?.jumlahFoto ?? foto} mulai={data?.mulai ?? null} rata={data?.rataPerFoto}
    po={data?.po ?? null} ulang={() => void bacaUlang()} sibuk={sibuk} galat={galat} />;
}

export function TampilanProgresNota({ foto: jumlahFoto, mulai, rata = 10, po, ulang, sibuk, galat }: {
  foto: number; mulai: string | null; rata?: number; po: string | null; ulang?: () => void; sibuk?: boolean; galat?: string;
}) {
  const [detik, isiDetik] = useState(0);
  useEffect(() => {
    const awal = mulai ? Date.parse(mulai) : Date.now();
    const tick = () => isiDetik(Math.max(0, Math.floor((Date.now() - awal) / 1000)));
    const pertama = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 1000);
    return () => { window.clearTimeout(pertama); window.clearInterval(timer); };
  }, [mulai]);

  const progres = progresBacaNota(jumlahFoto, detik, rata);
  const langkah = [
    "Mengirim " + jumlahFoto + " foto nota",
    "Membaca barang, jumlah, dan harga",
    po ? "Mencocokkan dengan " + po : "Mencocokkan dengan Faktur",
  ];

  return <section aria-label="Progres baca nota" className="grid w-full gap-3 rounded-lg border bg-card p-4">
    <h3 className="flex items-center gap-2 font-semibold"><Sparkles aria-hidden className="size-4 text-primary" />AI sedang membaca nota</h3>
    <ol className="grid gap-2">
      {langkah.map((label, i) => <li key={label} aria-current={i === progres.langkah ? "step" : undefined}
        className={"flex items-center gap-2 text-sm " + (i === progres.langkah ? "font-semibold" : "text-muted-foreground")}>
        <span className={"grid size-6 shrink-0 place-items-center rounded-full border " +
          warnaLangkah[i < progres.langkah ? "selesai" : i === progres.langkah ? "sekarang" : "belum"]}>
          {i < progres.langkah ? <Check aria-label="Selesai" className="size-3" />
            : i === progres.langkah ? <LoaderCircle aria-hidden className="size-3 motion-safe:animate-spin" /> : i + 1}
        </span>{label}
      </li>)}
    </ol>
    <progress aria-label="Persentase baca nota" className="h-2 w-full accent-primary" max={100} value={progres.persen} />
    {progres.lama
      ? <div className="flex flex-wrap items-center gap-2 rounded-lg bg-warning p-3 text-sm text-warning-foreground">
        <TriangleAlert aria-hidden className="size-4" />
        <span className="flex-1">Lebih lama dari biasanya ({detik} detik).</span>
        {ulang && <Button type="button" variant="outline" disabled={sibuk} onClick={ulang}><RotateCw />Baca ulang</Button>}
      </div>
      : <p className="flex flex-wrap justify-between gap-2 text-sm text-muted-foreground">
        <span>Perkiraan selesai <strong>± {progres.sisa} detik lagi</strong></span>
        <span>rata-rata {Math.max(1, Math.round(rata))} detik per foto</span>
      </p>}
    <p className="text-xs text-muted-foreground">Boleh ditinggal. Layar ini berganti sendiri begitu AI selesai.</p>
    {galat && <p role="alert" className="text-sm text-destructive">{galat}</p>}
  </section>;
}
