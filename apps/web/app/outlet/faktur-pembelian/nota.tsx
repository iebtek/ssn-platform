"use client";
import { useState } from "react";
import { Camera, ImagePlus, ReceiptText, ShoppingBasket } from "lucide-react";
import { db } from "@ssn/db";
import { Button } from "@ssn/ui/components/button";
import { GaleriNota } from "../../central-kitchen/faktur-pembelian/foto-nota";
import { siapkanFoto } from "../../central-kitchen/stok-terbuang/berkas";
import { Isian } from "../../central-kitchen/_bersama/induk";
import { Textarea } from "../../gaya/b/_ui/textarea";
import type { Isian as Muatan } from "./data";

export const storageNotaOutlet = () => db().storage.from("outlet-nota");

async function unggah(outlet: string, file: File) {
  const pengguna = (await db().auth.getSession()).data.session?.user.id;
  if (!pengguna) throw new Error("Sesi berakhir. Masuk kembali.");
  const foto = await siapkanFoto(file);
  if (!foto || foto.size > 2 * 1024 * 1024) throw new Error("Foto tidak bisa dibuka atau masih lebih dari 2 MB.");
  const path = outlet + "/" + pengguna + "/" + crypto.randomUUID() + ".jpg";
  const { error } = await storageNotaOutlet().upload(path, foto, { contentType: "image/jpeg" });
  if (error) throw new Error("Foto gagal diunggah.");
  return path;
}

export function NotaBaca({ alasan, foto }: { alasan: string | null; foto: string[] }) {
  return <div className={alasan ? "grid gap-4 md:grid-cols-2" : "grid gap-2"}>
    {alasan && <p className="text-sm wrap-anywhere">Alasan tidak ada nota · {alasan}</p>}
    <section className="grid content-start gap-2">
      <h3 className="font-medium">{alasan ? "Foto barang diterima" : "Foto nota supplier"}</h3>
      {foto.length ? <GaleriNota foto={foto} barang={!!alasan} simpanan={storageNotaOutlet} />
        : <p className="text-sm text-muted-foreground">Belum ada foto</p>}
    </section>
  </div>;
}

export function Nota({ isi, ubah, sibuk, proses }: {
  isi: Muatan; ubah: (p: Partial<Muatan>) => void; sibuk: boolean; proses: (jalan: boolean) => void;
}) {
  const [memproses, setMemproses] = useState(false);
  const [galat, setGalat] = useState("");
  const [gagalUpload, setGagalUpload] = useState<{ files: File[]; ganti?: string }>();
  const barang = isi.tanpa_nota;
  const judulFoto = barang ? "Foto barang diterima" : "Foto nota supplier";
  const labelFoto = barang ? "barang" : "nota";
  const adaFoto = isi.foto.length > 0;
  const bisaGanti = isi.foto.length === 1;
  const terkunci = sibuk || memproses;
  async function tambah(files: File[], ganti?: string) {
    setGalat("");
    setGagalUpload(undefined);
    if (!isi.outlet_id) { setGalat("Pilih outlet dulu sebelum mengunggah foto."); return; }
    if (files.length + (ganti ? 0 : isi.foto.length) > 5) { setGalat("Pilih maksimal 5 foto."); return; }
    setMemproses(true); proses(true);
    const hasil = ganti ? [] : [...isi.foto];
    for (const [i, file] of files.entries()) {
      try { hasil.push(await unggah(isi.outlet_id, file)); }
      catch (e) {
        if (!ganti && hasil.length !== isi.foto.length) ubah({ foto: hasil });
        setGagalUpload({ files: files.slice(i), ganti });
        setGalat(e instanceof Error ? e.message : "Foto gagal diunggah.");
        setMemproses(false); proses(false);
        return;
      }
    }
    ubah({ foto: hasil });
    setMemproses(false); proses(false);
  }
  return <>
    <fieldset className="grid gap-2">
      <legend className="font-medium">Nota supplier <span className="text-destructive">*</span></legend>
      <div role="radiogroup" aria-label="Nota supplier" className="flex gap-2">
        {[{ tanpa: false, label: "Ada nota", Ikon: ReceiptText }, { tanpa: true, label: "Tidak ada nota", Ikon: ShoppingBasket }].map(({ tanpa, label, Ikon }) =>
          <label key={label} className="relative inline-flex min-h-11 min-w-0 cursor-pointer items-center gap-1.5 rounded-lg border bg-card px-2 text-sm font-medium sm:gap-2 sm:px-3 has-checked:border-primary has-checked:bg-primary/10 has-focus-visible:ring-2 has-focus-visible:ring-ring has-disabled:opacity-50">
            <input type="radio" name="nota-supplier" className="peer absolute inset-0 size-full cursor-pointer opacity-0" disabled={sibuk || memproses}
              checked={tanpa === barang} onChange={() => { setGalat(""); setGagalUpload(undefined); ubah({ tanpa_nota: tanpa, alasan_tanpa_nota: "", nomor_nota: tanpa ? "" : isi.nomor_nota, foto: [] }); }} />
            <span aria-hidden className="size-4 shrink-0 rounded-full border border-muted-foreground peer-checked:border-[5px] peer-checked:border-primary" />
            <Ikon aria-hidden className="size-4 shrink-0" />{label}
          </label>)}
      </div>
      <p className="text-sm text-muted-foreground">Pilih Tidak ada nota hanya bila supplier memang tidak memberi nota, mis. belanja sayur di pasar.</p>
    </fieldset>
    <div className={(barang ? "grid gap-4 md:grid-cols-2" : "grid gap-2") + " rounded-lg border bg-muted p-3"}>
      {barang && <Isian label="Alasan tidak ada nota *"><Textarea aria-label="Alasan tidak ada nota" rows={3}
        className="field-sizing-fixed min-h-0 bg-background dark:bg-background" value={isi.alasan_tanpa_nota} disabled={sibuk}
        onChange={(e) => ubah({ alasan_tanpa_nota: e.target.value })} placeholder="Contoh: pedagang tidak memberi nota" /></Isian>}
      <section id="foto-nota" tabIndex={-1} aria-labelledby="judul-foto-nota" className="grid min-w-0 content-start gap-2">
        <h3 id="judul-foto-nota" className="font-medium">{judulFoto} <span className="text-destructive">*</span></h3>
        {adaFoto && <div className="[&>div>div]:w-full [&>div>div>button:first-child]:flex-1 [&>div>div>button:first-child]:justify-start">
          <GaleriNota foto={isi.foto} barang={barang} simpanan={storageNotaOutlet} hapus={terkunci ? undefined : (path) => {
            setGagalUpload(undefined); setGalat(""); ubah({ foto: isi.foto.filter((v) => v !== path) });
          }} />
        </div>}
        <div className="grid gap-2 rounded-lg border border-dashed bg-card p-3">
          <div>
            <p className="font-medium">{adaFoto ? isi.foto.length + " dari 5 foto" : "Ambil foto " + labelFoto}</p>
            <p className="text-sm text-muted-foreground">{barang ? "Kamera atau pilih dari galeri." : "Kamera atau pilih dari galeri. Pastikan semua baris harga terlihat."}</p>
          </div>
          {isi.foto.length < 5 && <div className={"grid gap-2 " + (bisaGanti ? "grid-cols-3" : "grid-cols-2")}>
            {[...(bisaGanti ? [{ nama: "Ganti", ganti: true }] : []),
              { nama: "Kamera", kamera: true, Ikon: Camera },
              { nama: adaFoto ? "Galeri" : "Pilih foto", Ikon: ImagePlus },
            ].map(({ nama, kamera, ganti, Ikon }) => (
              <Button key={nama} asChild variant="outline" className="h-11 min-w-0 cursor-pointer gap-1 px-1.5 has-disabled:opacity-50 focus-within:ring-2 focus-within:ring-ring">
                <label>
                  {Ikon && <Ikon aria-hidden="true" />}{nama}
                  <input type="file" accept="image/*" capture={kamera ? "environment" : undefined} multiple={!kamera && !ganti}
                    disabled={terkunci} className="sr-only" aria-label={nama} onChange={(e) => {
                      const files = Array.from(e.currentTarget.files ?? []);
                      e.currentTarget.value = "";
                      if (files.length) void tambah(files, ganti ? isi.foto[0] : undefined);
                    }} />
                </label>
              </Button>
            ))}
          </div>}
          {memproses && <p role="status" className="text-sm text-muted-foreground">Memproses foto nota…</p>}
        </div>
        {galat && <p role="alert" className="text-sm text-destructive">{galat}</p>}
        {gagalUpload && <Button type="button" variant="outline" disabled={terkunci} className="justify-self-start"
          onClick={() => void tambah(gagalUpload.files, gagalUpload.ganti)}>Coba lagi</Button>}
      </section>
    </div>
  </>;
}
