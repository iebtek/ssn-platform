"use client";

import { useState } from "react";
import { db } from "@ssn/db";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@ssn/ui/components/dialog";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { bucketFotoLogistik } from "../checkpoint/bukti";
import { pesanLogistik, rpcLogistik } from "../checkpoint/rpc";
import { catatanWaktu, keputusan, jam, jamBatas, jarak, lokasi, type CheckPointLaporan, type Putusan } from "./data";

const waktuLengkap = new Intl.DateTimeFormat("id-ID", { timeZone:"Asia/Jakarta",dateStyle:"short",timeStyle:"short" });

export function DialogCheckPoint({ item, sampling, tutup, selesai }: {
  item: CheckPointLaporan; sampling: boolean; tutup: () => void; selesai: (pesan: string) => void;
}) {
  const [koreksi,setKoreksi] = useState("");
  const [alasan,setAlasan] = useState("");
  const [lengkap,setLengkap] = useState<boolean>();
  const [tautan,setTautan] = useState("");
  const [galat,setGalat] = useState("");
  const [sibuk,setSibuk] = useState(false);
  const berubahSampling = lengkap !== undefined && lengkap !== item.barang_lengkap;
  const siap = koreksi ? !!alasan.trim() : berubahSampling;
  return <Dialog open onOpenChange={(open) => { if (!open && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={!sibuk} className="max-h-[85dvh] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden">
      <DialogHeader className="border-b pb-4 text-left">
        <DialogTitle>{item.jenis} · {lokasi(item)} · {formatTanggal(item.tanggal)}</DialogTitle>
        <DialogDescription>Detail CheckPoint dan koreksi</DialogDescription>
      </DialogHeader>
      <div className="grid min-w-0 gap-4 overflow-y-auto">
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
          <dt>Jam kejadian</dt><dd>{jam.format(new Date(item.waktu))} · batas {jamBatas(item)}</dd>
          <dt>Jam server</dt><dd>{waktuLengkap.format(new Date(item.jam_server))}</dd>
          {item.jam_hp && <><dt>Jam HP{item.offline && " (offline)"}</dt><dd>{waktuLengkap.format(new Date(item.jam_hp))}</dd></>}
          {catatanWaktu(item) && <><dt>Pemeriksaan jam</dt><dd>{catatanWaktu(item)}</dd></>}
          <dt>Jarak ke outlet</dt><dd>{jarak(item)}{item.jarak_meter !== null && item.jarak_meter > item.radius_meter && " (di luar radius)"}</dd>
          {item.lintang !== null && item.bujur !== null && <><dt>Lokasi</dt><dd className="wrap-anywhere">
            {item.lintang.toFixed(6)}, {item.bujur.toFixed(6)}{item.akurasi !== null && " · akurasi "+Math.round(item.akurasi)+" m"}
          </dd></>}
          <dt>Status</dt><dd>{item.status}{item.status_waktu === "Di luar jadwal" && " · Di luar jadwal"}</dd>
          {item.alasan_lokasi && <><dt>Alasan lokasi</dt><dd className="wrap-anywhere">{item.alasan_lokasi}</dd></>}
          {item.penyebab_telat && <><dt>Penyebab telat</dt><dd>{item.penyebab_telat}</dd></>}
          {item.keterangan && <><dt>Keterangan</dt><dd className="wrap-anywhere">{item.keterangan}</dd></>}
          {item.alasan_keputusan && <><dt>Alasan ditolak</dt><dd className="wrap-anywhere">{item.alasan_keputusan}</dd></>}
          {item.alasan_koreksi && <><dt>Koreksi terakhir</dt><dd className="wrap-anywhere">{item.alasan_koreksi}</dd></>}
        </dl>
        {item.foto && (tautan ? <a href={tautan} className="text-sm underline" target="_blank" rel="noreferrer">Buka foto bukti</a> :
          <TombolAksi aksi="lihat" onClick={async () => {
            const { data } = await db().storage.from(bucketFotoLogistik).createSignedUrl(item.foto!,60);
            if (data) { setTautan(data.signedUrl); setGalat(""); }
            else setGalat("Foto sudah kedaluwarsa atau belum dapat dibuka.");
          }}>Siapkan foto bukti</TombolAksi>)}
        <div className="grid gap-2">
          <span className="text-sm font-medium">Koreksi</span>
          <ToggleGroup type="single" variant="outline" aria-label="Koreksi" value={koreksi} onValueChange={setKoreksi} className="flex-wrap">
            {keputusan.map((nilai) => <ToggleGroupItem key={nilai} value={nilai}>{nilai}</ToggleGroupItem>)}
          </ToggleGroup>
        </div>
        {koreksi && <label className="grid gap-1 text-sm">Alasan koreksi (wajib)
          <Textarea placeholder="Contoh: Jelaskan alasan koreksi…" value={alasan} maxLength={500} onChange={(e) => setAlasan(e.target.value)} disabled={sibuk} />
        </label>}
        {sampling && item.jenis === "Tiba" && <div className="grid gap-2">
          <span className="text-sm font-medium">Barang lengkap</span>
          <ToggleGroup type="single" variant="outline" aria-label="Barang lengkap" disabled={sibuk}
            value={(lengkap ?? item.barang_lengkap) === null ? "" : (lengkap ?? item.barang_lengkap) ? "ya" : "tidak"}
            onValueChange={(v) => setLengkap(v ? v === "ya" : undefined)}>
            <ToggleGroupItem value="ya">Ya</ToggleGroupItem><ToggleGroupItem value="tidak">Tidak</ToggleGroupItem>
          </ToggleGroup>
        </div>}
        {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galat}</p>}
      </div>
      <DialogFooter className="border-t pt-4 max-sm:grid max-sm:grid-cols-2">
        <TombolAksi aksi="batal" disabled={sibuk} onClick={tutup}>Batal</TombolAksi>
        <TombolAksi aksi="simpan" utama disabled={!siap || sibuk} onClick={async () => {
          setSibuk(true); setGalat("");
          try {
            await rpcLogistik("hrd_koreksi_checkpoint", { id:item.id,koreksi:koreksi || undefined,alasan,
              barang_lengkap:berubahSampling ? lengkap : undefined });
            selesai(koreksi ? "Koreksi CheckPoint tersimpan." : "Sampling CheckPoint tersimpan.");
          } catch (e) { setGalat(pesanLogistik(e)); }
          finally { setSibuk(false); }
        }}>Simpan</TombolAksi>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}

export function DialogPutusan({ putusan, items, tutup, selesai }: {
  putusan: Putusan; items: CheckPointLaporan[]; tutup: () => void; selesai: (pesan: string) => void;
}) {
  const [alasan,setAlasan] = useState("");
  const [sibuk,setSibuk] = useState(false);
  const [galat,setGalat] = useState("");
  const tolak = putusan === "Tolak";
  return <Dialog open onOpenChange={(open) => { if (!open && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={!sibuk} className="max-h-[85dvh] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden">
      <DialogHeader className="border-b pb-4 text-left">
        <DialogTitle>{putusan} · {items.length} kejadian</DialogTitle>
        <DialogDescription>{tolak ? "Kejadian yang ditolak tidak dihitung tepat waktu." : "Status yang disetujui mengikuti jam kejadian. Di luar jadwal dihitung tepat."}</DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 overflow-y-auto">
        <ul className="grid gap-1 text-sm">{items.map((item) =>
          <li key={item.id}>{item.jenis} {lokasi(item)} ({formatTanggal(item.tanggal)})</li>)}</ul>
        {tolak && <label className="grid gap-1 text-sm">Alasan (wajib)
          <Textarea placeholder="Contoh: Jelaskan alasan penolakan…" maxLength={500} value={alasan} onChange={(e) => setAlasan(e.target.value)} disabled={sibuk} />
        </label>}
        {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galat}</p>}
      </div>
      <DialogFooter className="border-t pt-4 max-sm:grid max-sm:grid-cols-2">
        <TombolAksi aksi="batal" disabled={sibuk} onClick={tutup}>Batal</TombolAksi>
        <TombolAksi aksi={tolak ? "batal" : "setujui"} utama disabled={sibuk || (tolak && !alasan.trim())}
          onClick={async () => {
            setSibuk(true); setGalat("");
            try {
              const n = await rpcLogistik<number>("hrd_putuskan_checkpoint", { keputusan:putusan, ids:items.map((i) => i.id),alasan });
              selesai(n + (tolak ? " CheckPoint ditolak." : " CheckPoint disetujui."));
            } catch (e) { setGalat(pesanLogistik(e)); }
            finally { setSibuk(false); }
          }}>{putusan}</TombolAksi>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
