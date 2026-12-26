import { useEffect, useId, useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { storageFotoQC } from "./berkas-qc";

async function kecilkanFoto(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const gambar = new Image();
    gambar.src = url;
    await gambar.decode();
    const skala = Math.min(1, 1600 / Math.max(gambar.naturalWidth, gambar.naturalHeight));
    const kanvas = document.createElement("canvas");
    kanvas.width = Math.max(1, Math.round(gambar.naturalWidth * skala));
    kanvas.height = Math.max(1, Math.round(gambar.naturalHeight * skala));
    const konteks = kanvas.getContext("2d", { alpha: false });
    if (!konteks) throw new Error("Kanvas tidak tersedia.");
    konteks.fillStyle = "#fff";
    konteks.fillRect(0, 0, kanvas.width, kanvas.height);
    konteks.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
    return kanvas.toDataURL("image/jpeg", 0.7);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function PratinjauFotoQC({ foto, hapus, sibuk }: {
  foto: string[]; hapus?: (indeks: number) => void; sibuk?: boolean;
}) {
  return <ul className="flex flex-wrap gap-3" aria-label="Foto QC">
    {foto.map((src, i) => <li key={i} className="relative">
      <FotoQC sumber={src} nama={"Foto QC " + (i + 1)} />
      {hapus && <Button type="button" variant="outline" size="icon" className="absolute right-0 top-0 size-8"
        aria-label={"Hapus foto QC " + (i + 1)} disabled={sibuk} onClick={() => hapus(i)}><X aria-hidden="true" /></Button>}
    </li>)}
  </ul>;
}

function FotoQC({ sumber, nama }: { sumber: string; nama: string }) {
  const lokal = sumber.startsWith("data:");
  const [hasil, setHasil] = useState<{ sumber: string; url?: string }>();
  useEffect(() => {
    if (lokal) return;
    let aktif = true;
    storageFotoQC().createSignedUrl(sumber, 300).then(({ data }) => {
      if (aktif) setHasil({ sumber, url: data?.signedUrl });
    }, () => { if (aktif) setHasil({ sumber }); });
    return () => { aktif = false; };
  }, [lokal, sumber]);
  const url = lokal ? sumber : hasil?.sumber === sumber ? hasil.url : undefined;
  if (!url) return <span className="inline-flex size-20 items-center rounded-lg border p-1 text-xs">
    {hasil?.sumber === sumber ? "Foto tidak tersedia" : "Memuat foto…"}
  </span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={nama} className="size-20 rounded-lg border object-cover" />;
}

export function PilihFotoQC({ foto, ubah, sibuk, setSibuk }: {
  foto: string[]; ubah: (foto: string[]) => void; sibuk: boolean; setSibuk: (sibuk: boolean) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [galat, setGalat] = useState("");
  return <div className="grid gap-2 border-t pt-3">
    <h3 className="font-semibold">Foto</h3>
    <p className="text-sm text-muted-foreground">Tambahkan 1–3 foto bila ada yang tidak layak.</p>
    <input ref={input} id={id} aria-label="Foto QC" type="file" accept="image/*" capture="environment" multiple
      hidden disabled={sibuk || foto.length === 3} onChange={async (e) => {
        const pemilih = e.currentTarget;
        const berkas = Array.from(pemilih.files ?? []);
        pemilih.value = "";
        if (!berkas.length) return;
        if (berkas.length + foto.length > 3) return setGalat("Maksimal 3 foto QC.");
        setGalat("");
        setSibuk(true);
        try {
          const hasil = [];
          for (const file of berkas) hasil.push(await kecilkanFoto(file));
          if (pemilih.isConnected) ubah([...foto, ...hasil]);
        } catch {
          setGalat("Foto QC tidak bisa dibuka. Pilih foto lain.");
        } finally {
          setSibuk(false);
        }
      }} />
    <Button type="button" variant="outline" className="w-fit text-[13.5px] max-sm:text-base" disabled={sibuk || foto.length === 3}
      onClick={() => input.current?.click()}>
      <Camera aria-hidden="true" />{sibuk ? "Memproses foto…" : "Ambil / pilih foto"}
    </Button>
    {galat && <p role="alert" className="text-sm text-destructive">{galat}</p>}
    {foto.length > 0 && <PratinjauFotoQC foto={foto}
      hapus={(i) => { setGalat(""); ubah(foto.filter((_, indeks) => indeks !== i)); }} sibuk={sibuk} />}
  </div>;
}
