"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Banknote, Camera, Eye, Landmark, QrCode, Trash2, TriangleAlert } from "lucide-react";
import { parseNonNegativeNumber } from "@ssn/domain";
import { db } from "@ssn/db";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { formatRupiah } from "../../central-kitchen/_bersama/isian";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { hariIni, type Dok } from "../../central-kitchen/purchase-order/data";
import { galatFinance } from "../../_finance/galat";
import { buktiBayar, labelMetode, rpcBayar, type PilihanBayar } from "./data";

const kartuBayar = "grid min-w-0 gap-2 rounded-lg border bg-card p-3";

const daftarMetode = [
  { id: "qris", Icon: QrCode }, { id: "transfer", Icon: Landmark }, { id: "tunai", Icon: Banknote },
] as const;
const ekstensi: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf",
};

export function DialogBayar({ dokumen, nama, tutup, selesai }: {
  dokumen: Dok[];
  nama: string;
  tutup: () => void;
  selesai: (pesan: string) => void;
}) {
  const [pilihan, setPilihan] = useState<PilihanBayar>();
  const [muat, setMuat] = useState(0);
  const [metode, setMetode] = useState<keyof typeof labelMetode>("tunai");
  const [akun, setAkun] = useState("");
  const [dibuka] = useState(Date.now);
  const [tanggal, setTanggal] = useState(hariIni);
  const [biayaAdmin, setBiayaAdmin] = useState("0");
  const biaya = parseNonNegativeNumber(biayaAdmin || "0");
  const [bukti, setBukti] = useState<File>();
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const [besar, setBesar] = useState(false);
  const [foto, setFoto] = useState<{ jalur: string; url: string }>();
  const [salin, setSalin] = useState(false);
  const kamera = useRef<HTMLInputElement>(null);
  const berkas = useRef<HTMLInputElement>(null);
  const kunci = useRef(false);
  const supplier = dokumen[0].supplier;
  const faktur = dokumen.map((d) => d.id).join(",");
  const total = dokumen.reduce((jumlah, d) => jumlah + d.total, 0);

  useEffect(() => {
    let aktif = true;
    void rpcBayar<PilihanBayar>("fin_pilihan_bayar", { supplier, faktur: faktur.split(",") }).then((hasil) => {
      if (!aktif) return;
      setPilihan(hasil);
      setMetode(hasil.metode[0]?.jenis ?? "tunai");
      setAkun(hasil.akun.find((a) => a.id === hasil.akun_terakhir)?.id ?? hasil.akun[0]?.id ?? "");
    }, (e: Error) => { if (aktif) setGalat(e.message); });
    return () => { aktif = false; };
  }, [supplier, faktur, muat]);

  const tujuan = pilihan?.metode.find((m) => m.jenis === metode);
  const jalurFoto = tujuan?.foto_qris;
  useEffect(() => {
    if (!jalurFoto) return;
    let aktif = true;
    void db().storage.from("ck-supplier-qris").createSignedUrl(jalurFoto, 300).then((hasil) => {
      if (aktif && hasil.data) setFoto({ jalur: jalurFoto, url: hasil.data.signedUrl });
      if (hasil.error) throw hasil.error;
    }).catch((e: unknown) => {
      if (aktif) setGalat(galatFinance("muat QRIS", e, "Foto QRIS tidak dapat dimuat."));
    });
    return () => { aktif = false; };
  }, [jalurFoto]);
  const fotoQris = foto && foto.jalur === jalurFoto ? foto.url : undefined;
  const baruDiubah = tujuan?.diubah_pada && dibuka - Date.parse(tujuan.diubah_pada) <= 7 * 86400000;

  function pilih(file?: File) {
    if (!file) return;
    if (!ekstensi[file.type] || file.size > 5 * 1024 * 1024) {
      setGalat("Pilih foto JPEG, PNG, WebP atau PDF hingga 5 MB.");
      return;
    }
    setGalat("");
    setBukti(file);
  }

  async function simpan() {
    if (biaya === undefined || kunci.current || !bukti || !akun || !tanggal || tanggal > hariIni()) return;
    kunci.current = true;
    setSibuk(true);
    setGalat("");
    let jalur: string | undefined;
    try {
      const identitas = await db().auth.getUser().catch(() => null);
      if (!identitas?.data.user) throw new Error("Sesi sudah berakhir.");
      jalur = identitas.data.user.id + "/" + crypto.randomUUID() + "." + ekstensi[bukti.type];
      try {
        const unggah = await buktiBayar().upload(jalur, bukti);
        if (unggah.error) throw unggah.error;
      } catch (e) {
        throw new Error(galatFinance("unggah bukti", e, "Bukti bayar belum berhasil diunggah. Coba lagi."));
      }
      const hasil = await rpcBayar<{ nomor: string; jumlah: number }>("fin_bayar_faktur", {
        faktur: dokumen.map((d) => d.id), tanggal, total, metode, akun_wallet: akun, bukti: jalur, biaya_admin: biaya,
      });
      selesai(`Pembayaran ${hasil.nomor} tersimpan · ${hasil.jumlah} Faktur Lunas`);
    } catch (e) {
      if (jalur) await buktiBayar().remove([jalur]).catch(() => undefined);
      setGalat(e instanceof Error ? e.message : "Pembayaran gagal disimpan.");
    } finally {
      setSibuk(false);
      kunci.current = false;
    }
  }

  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={!sibuk} className="flex max-h-dvh w-full flex-col gap-0 overflow-hidden p-0 max-sm:top-auto max-sm:bottom-0 max-sm:translate-y-0 max-sm:rounded-b-none sm:max-w-lg">
      <DialogHeader className="shrink-0 border-b px-4 py-4 pr-10">
        <DialogTitle>Bayar {nama}</DialogTitle>
        <DialogDescription className="sr-only">Simpan pembayaran dan bukti bayar Faktur.</DialogDescription>
      </DialogHeader>
      <div className="grid min-h-0 gap-3 overflow-y-auto bg-muted p-3">
        <div className={kartuBayar}>
          <div className="divide-y rounded-lg border">
            {dokumen.map((d) => <div key={d.id} className="flex justify-between gap-3 px-3 py-2 text-sm">
              <span>{d.nomor}</span><span>{formatRupiah(d.total)}</span>
            </div>)}
            <div className="flex justify-between px-3 py-2 text-sm font-semibold"><span>Total bayar</span><span>{formatRupiah(total)}</span></div>
          </div>
        </div>
        {!pilihan ? (galat ? <Button variant="outline" onClick={() => { setGalat(""); setMuat((n) => n + 1); }}>Coba lagi</Button> :
          <p role="status" className="text-sm text-muted-foreground">Memuat pilihan pembayaran…</p>) : <>
          <div className={kartuBayar}>
            <fieldset disabled={sibuk} className="grid gap-2">
              <legend className="mb-2 text-sm font-medium">Metode bayar</legend>
              <div className="grid grid-cols-3 overflow-hidden rounded-lg border">
                {daftarMetode.map(({ id, Icon }) => <Button type="button" key={id} variant="ghost" aria-pressed={metode === id}
                  className="rounded-none border-r last:border-0 aria-pressed:bg-foreground aria-pressed:text-background"
                  onClick={() => { setMetode(id); setSalin(false); }}><Icon aria-hidden="true" />{labelMetode[id]}</Button>)}
              </div>
              <p className="text-xs text-muted-foreground">Terpilih otomatis menurut urutan QRIS → Transfer → Tunai, dari yang tersedia di data Supplier. Boleh diganti.</p>
            </fieldset>
            {metode === "transfer" && tujuan && <div className="grid gap-2 rounded-lg border p-3 text-sm">
              <strong>{tujuan.penyedia}</strong>
              <div className="flex flex-wrap items-center gap-2"><span>{tujuan.nomor}</span>
                <Button variant="outline" size="sm" onClick={() => void navigator.clipboard.writeText(tujuan.nomor ?? "")
                  .then(() => setSalin(true), () => setGalat("Nomor tidak dapat disalin."))}>{salin ? "Tersalin" : "Salin"}</Button>
              </div>
              <span>a.n. {tujuan.atas_nama}</span>
              {baruDiubah && <p className="flex gap-2 rounded-md bg-amber-100 p-2 text-amber-950 dark:bg-amber-950 dark:text-amber-100">
                <TriangleAlert className="size-4 shrink-0" />Rekening berubah dalam 7 hari terakhir. Periksa sebelum membayar.
              </p>}
          </div>}
          {metode === "qris" && tujuan && <div className="flex flex-wrap items-center gap-3 rounded-lg border p-3 text-sm">
            {fotoQris && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={fotoQris} alt="QRIS supplier" className={besar ? "w-full object-contain" : "size-24 object-contain"} />
            )}
            <div className="grid gap-2">
              <strong>QRIS{tujuan.nama_merchant && " · " + tujuan.nama_merchant}</strong>
              <p className="text-muted-foreground">Pindai dari aplikasi bank atau e-wallet.</p>
              {fotoQris && <Button variant="outline" size="sm" onClick={() => setBesar(!besar)}><Eye />{besar ? "Perkecil gambar" : "Perbesar gambar"}</Button>}
            </div>
          </div>}
          {!tujuan && <p className="rounded-lg border p-3 text-sm">Tujuan pembayaran belum tersedia di data Supplier.{" "}
            <Link className="text-[color-mix(in_srgb,var(--primary)_65%,var(--foreground))] underline" href="/central-kitchen/supplier/">Lihat Supplier</Link>
          </p>}
          </div>
          <div className={kartuBayar}>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid min-w-0 gap-2"><label htmlFor="tanggal-bayar" className="text-sm font-medium">Tanggal bayar</label>
                <PilihTanggal id="tanggal-bayar" nilai={tanggal} ubah={setTanggal} disabled={sibuk} /></div>
              <div className="grid min-w-0 gap-2"><label htmlFor="akun-bayar" className="text-sm font-medium">Akun sumber</label>
                <Pilihan cari id="akun-bayar" label="Akun sumber" value={akun} ubah={setAkun} disabled={sibuk}
                  opsi={pilihan.akun.map((a) => ({ value: a.id, label: a.nama }))} /></div>
            </div>
            <p className="text-xs text-muted-foreground">Tanggal tidak boleh setelah hari ini. Pilih akun yang diizinkan Owner.</p>
            {tanggal > hariIni() && <p role="alert" className="text-sm">Tanggal bayar tidak boleh setelah hari ini.</p>}
          </div>
          <div className={kartuBayar}>
            <h3 className="text-sm font-medium">Bukti bayar {labelMetode[metode]} <span aria-hidden>*</span></h3>
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed p-3">
              <Camera aria-hidden className="size-5 text-muted-foreground" />
              <p className="min-w-32 flex-1 break-all text-sm text-muted-foreground">{bukti?.name ??
                (metode === "tunai" ? "Kuitansi atau nota bertanda lunas" : "Tangkapan layar atau foto dari aplikasi bank/e-wallet")}</p>
              <input hidden ref={kamera} type="file" capture="environment" accept="image/*" onChange={(e) => { pilih(e.target.files?.[0]); e.currentTarget.value = ""; }} />
              <input hidden ref={berkas} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => { pilih(e.target.files?.[0]); e.currentTarget.value = ""; }} />
              <Button variant="outline" size="sm" disabled={sibuk} onClick={() => kamera.current?.click()}>Buka kamera</Button>
              <Button variant="outline" size="sm" disabled={sibuk} onClick={() => berkas.current?.click()}>Pilih berkas</Button>
              {bukti && <Button type="button" variant="ghost" size="icon" aria-label="Hapus berkas bukti" disabled={sibuk} onClick={() => setBukti(undefined)}><Trash2 aria-hidden /></Button>}
            </div>
          </div>
          <div className={kartuBayar}>
            <label htmlFor="biaya-admin-bayar" className="text-sm font-medium">Biaya admin</label>
            <InputAngka id="biaya-admin-bayar" value={biayaAdmin} ubah={setBiayaAdmin} uang desimal={0} disabled={sibuk} />
            <p className="text-sm text-muted-foreground">Dicatat terpisah dengan akun dan kategori yang sama.</p>
            {biaya === undefined && <p role="alert" className="text-sm text-destructive">Biaya admin tidak valid.</p>}
          </div>
          <dl className={kartuBayar + " grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm"}>
            <dt className="text-muted-foreground">Wallet</dt><dd>Belum tercatat · otomatis setelah tersambung</dd>
            <dt className="text-muted-foreground">Akan dicatat</dt><dd className="font-semibold">Pengeluaran {formatRupiah(total)}</dd>
            <dt className="text-muted-foreground">Kategori</dt><dd>{pilihan.kategori ?? "Bahan Pasar dan Bahan"}</dd>
            <dt className="text-muted-foreground">Label</dt><dd>{labelMetode[metode]}</dd>
            <dt className="text-muted-foreground">Catatan</dt><dd>{pilihan.catatan}</dd>
          </dl>
        </>}
        {galat && <p role="alert" className="rounded-lg border border-destructive/30 p-3 text-sm">{galat}</p>}
      </div>
      <BilahAksi label="Aksi pembayaran"
        className="mx-0 shrink-0 md:grid-cols-1 md:px-4" sekunder={[{ aksi: "batal", label: "Batal", disabled: sibuk, jalankan: tutup }]}
        utama={<TombolAksi aksi="simpan" utama disabled={sibuk || biaya === undefined || !akun || !bukti || tanggal > hariIni()}
          onClick={() => void simpan()}>Simpan</TombolAksi>} />
    </DialogContent>
  </Dialog>;
}
