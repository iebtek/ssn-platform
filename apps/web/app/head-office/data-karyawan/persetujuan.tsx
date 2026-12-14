"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { ImageIcon, LockKeyhole } from "lucide-react";
import { PratinjauFoto } from "../../_hrd/pratinjau-foto";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../central-kitchen/_bersama/tabel-dasar";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { perluPengganti } from "../../_hrd/onboarding-data";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { hrd, labelPengajuan, namaOutlet, unduhFotoKaryawan } from "./data";
import { bidang, IsianHrd, tampilkan, type Kunci } from "./isian";
import { formatNamaOrang } from "@ssn/domain";

export function FotoHrd({ label, jalur, buka, sibuk }: { label: string; jalur?: string | null; buka?: () => void; sibuk?: boolean }) {
  const [foto, setFoto] = useState<{ jalur: string; url?: string }>();
  useEffect(() => {
    if (!jalur) return;
    let hidup = true;
    let url: string | undefined;
    void unduhFotoKaryawan(jalur).then((blob) => {
      if (!hidup) return;
      url = URL.createObjectURL(blob);
      setFoto({ jalur, url });
    }).catch(() => { if (hidup) setFoto({ jalur }); });
    return () => { hidup = false; if (url) URL.revokeObjectURL(url); };
  }, [jalur]);
  const url = foto?.jalur === jalur ? foto?.url : undefined;
  return <div className="grid min-w-0 gap-1.5">
    <p className="text-sm font-medium">{label}</p>
    {url ? <div className="h-44 [&>div]:h-full [&_button]:h-full! [&_button_img]:h-28">
      <PratinjauFoto foto={url} label={label} />
    </div>
      : <div className="flex h-44 flex-col items-center justify-center gap-2 rounded-md border bg-muted p-3 text-center text-sm text-muted-foreground">
        {buka ? <><LockKeyhole aria-hidden className="size-4" /><span>Foto KTP tersembunyi</span>
          <TombolAksi aksi="lihat" disabled={sibuk} onClick={buka}>Buka foto KTP</TombolAksi></>
          : <><ImageIcon aria-hidden className="size-4" /><span>{jalur ? foto?.jalur === jalur ? "Foto belum bisa dimuat." : "Memuat foto…" : "Belum ada foto"}</span></>}
      </div>}
  </div>;
}

const daftarNama = new Intl.ListFormat("id-ID");

export function Persetujuan({ id, outlet, kembali }: {id: string; outlet: { id: string; nama: string }[]; kembali: () => void}) {
  const muat = useCallback(() => hrd("hrd_detail_pengajuan", { id }), [id]);
  const hasil = useMuatDaftar(muat);
  const muatFoto = useCallback(() => hrd("hrd_foto_pengajuan", { id }), [id]);
  const foto = useMuatDaftar(muatFoto);
  const [ktp, setKtp] = useState<string>();
  const [menolak, setMenolak] = useState(false);
  const [alasan, setAlasan] = useState("");
  const [catatan, setCatatan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const data = hasil.data;
  const outletPengajuan = data?.jenis === "daftar_baru" ? data.outlet_id : undefined;
  const muatPengganti = useCallback(() => outletPengajuan ? perluPengganti(outletPengajuan) : Promise.resolve(null), [outletPengajuan]);
  const pengganti = useMuatDaftar(muatPengganti);
  const [menggantikan, setMenggantikan] = useState("");
  const idBantuan = useId();
  const opsiPengganti = pengganti.data?.filter((k) => k.outlet_id === outletPengajuan) ?? [];
  const belumPilih = Boolean(outletPengajuan && (pengganti.data == null || (opsiPengganti.length &&
    menggantikan !== "bukan_pengganti" && !opsiPengganti.some((k) => k.id === menggantikan))));
  const kandidat = data?.kandidat[0];
  const nama = formatNamaOrang(String(data?.baru.nama_lengkap ?? data?.lama?.nama_lengkap ?? ""));
  const lokasi = namaOutlet(outlet.find((o) => o.id === data?.outlet_id));
  const lama = { ...data?.lama, ...data?.lama?.rahasia };
  const kolom = Object.entries(data?.baru ?? {}).filter(([k, nilai]) => k in bidang && nilai !== lama[k] &&
    (data?.jenis !== "daftar_baru" || (k !== "nama_lengkap" && k !== "jabatan")));
  async function bukaKtp() {
    setSibuk(true);
    setGalat("");
    try { setKtp((await hrd("hrd_foto_pengajuan", { id, buka_ktp: true }))?.foto ?? undefined); }
    catch { setGalat("Foto KTP belum bisa dibuka."); }
    finally { setSibuk(false); }
  }
  async function putuskan(setuju: boolean) {
    setSibuk(true);
    setGalat("");
    try { await hrd("hrd_periksa_pengajuan", { id, setuju, catatan: menolak ? alasan : catatan, karyawan_id: kandidat?.id, menggantikan_id: opsiPengganti.length ? menggantikan : undefined }); kembali(); }
    catch (e) { setGalat(e instanceof Error ? e.message : "Keputusan belum berhasil disimpan."); }
    finally { setSibuk(false); }
  }
  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) kembali(); }}>
    <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl"
      showCloseButton={data?.jenis !== "daftar_baru"}>
      <DialogHeader>
        <DialogTitle>{data?.jenis === "daftar_baru" ? (menolak ? "Tolak · " : "Setujui · ") + labelPengajuan[data.jenis]
          : data ? [labelPengajuan[data.jenis], nama].filter(Boolean).join(" · ")
          : "Persetujuan data karyawan"}</DialogTitle>
        <DialogDescription>{data ? "Dikirim karyawan " + new Date(data.dibuat_pada).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) : "Memuat pengajuan…"}</DialogDescription>
      </DialogHeader>
      {data && <>
        {data.jenis === "daftar_baru" && <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-2 text-sm">
          <dt className="text-muted-foreground">Nama</dt><dd className="text-right font-medium">{nama}</dd>
          <dt className="text-muted-foreground">Outlet · Jabatan</dt>
          <dd className="text-right font-medium">{lokasi} · {data.baru.jabatan}</dd>
        </dl>}
        {!menolak && !!opsiPengganti.length && <div className="grid gap-2">
          <IsianHrd nama="Menggantikan *" anak={(id) => <div aria-describedby={idBantuan} role="group"><Pilihan id={id}
            value={menggantikan} ubah={setMenggantikan} placeholder="Pilih karyawan yang digantikan" disabled={sibuk}
            opsi={[...opsiPengganti.map(({ id, nama }) => ({ label: formatNamaOrang(nama), value: id })),
              { label: "Bukan pengganti", value: "bukan_pengganti" }]} /></div>} />
          <p id={idBantuan} className="text-xs text-muted-foreground">
            {lokasi === "—" ? opsiPengganti[0].outlet_nama : lokasi} masih punya {opsiPengganti.length} karyawan keluar yang belum ada penggantinya: {daftarNama.format(opsiPengganti.map((k) => formatNamaOrang(k.nama)))}. Pilih salah satu, atau pilih &quot;Bukan pengganti&quot; bila ini posisi tambahan.
          </p>
        </div>}
        {!menolak && outletPengajuan && pengganti.galat && <div className="grid gap-2">
          <PesanInduk gagal>Daftar pengganti belum bisa dimuat.</PesanInduk>
          <Button variant="outline" onClick={pengganti.segarkan}>Coba lagi</Button>
        </div>}
        {data.jenis === "hubungkan_akun" && <div className="grid gap-2 text-sm">
          <p>Karyawan pilihan pendaftar<strong className="block">{kandidat?.nama_lengkap ? formatNamaOrang(kandidat.nama_lengkap) : "Pilihan sudah tidak tersedia."}</strong></p>
          <dl className="grid gap-2 sm:grid-cols-2">
            <div><dt>Gmail lama</dt><dd className="wrap-anywhere">{foto.data?.gmail_lama ?? "—"}</dd></div>
            <div><dt>Gmail baru</dt><dd className="wrap-anywhere">{foto.data?.gmail_baru ?? "—"}</dd></div>
          </dl>
        </div>}
        {!menolak && data.jenis !== "hubungkan_akun" && <div className="grid gap-3 sm:grid-cols-2">
          <FotoHrd label="Foto karyawan" jalur={foto.data?.foto ?? data.lama?.foto} />
          <FotoHrd label="Foto KTP" jalur={ktp} buka={!ktp && foto.data?.ada_foto_ktp ? bukaKtp : undefined} sibuk={sibuk} />
        </div>}
        {!menolak && <Table aria-label="Perbandingan data lama dan baru">
          <TableHeader><TableRow>{["Kolom","Sebelum","Sesudah"].map((k) => <TableHead key={k}>{k}</TableHead>)}</TableRow></TableHeader>
          <TableBody>{kolom.map(([k, nilai]) => <TableRow key={k}>
            <TableCell>{bidang[k as Kunci]}</TableCell>
            <TableCell className="max-w-44 whitespace-normal wrap-break-word">{k.startsWith("foto") && lama[k] ? "Tersedia" : tampilkan(lama[k], k as Kunci)}</TableCell>
            <TableCell className="max-w-44 whitespace-normal wrap-break-word">{k.startsWith("foto") && nilai ? "Tersedia" : tampilkan(nilai, k as Kunci)}</TableCell>
          </TableRow>)}</TableBody>
        </Table>}
        {menolak ? <IsianHrd nama="Alasan penolakan *" anak={(id) => <>
          <Textarea id={id} required aria-describedby={id + "-petunjuk"} placeholder="Tulis alasan…" value={alasan} onChange={(e) => setAlasan(e.target.value)} />
          <p id={id + "-petunjuk"} className="text-xs text-muted-foreground">{alasan.trim()
            ? "Alasan ini dibaca karyawan." : "Isi alasan dulu, baru tombol Kirim tolak menyala."}</p>
        </>} /> : <IsianHrd nama="Catatan HRD" anak={(id) => <Textarea id={id} value={catatan}
          placeholder={data.jenis === "daftar_baru" ? "Opsional untuk Setujui" : undefined} onChange={(e) => setCatatan(e.target.value)} />} />}
      </>}
      {(galat || hasil.galat) && <PesanInduk gagal>{galat || "Pengajuan belum bisa dimuat."}</PesanInduk>}
      <DialogFooter className={data?.jenis === "daftar_baru"
        ? (menolak ? "max-sm:grid max-sm:grid-cols-2" : "max-sm:grid max-sm:grid-cols-3") : undefined}>
        {menolak ? <>
          <TombolAksi aksi="batal" disabled={sibuk} onClick={() => { setMenolak(false); setGalat(""); }}>Batal</TombolAksi>
          <TombolAksi aksi="kirim" utama disabled={sibuk || !alasan.trim()} onClick={() => void putuskan(false)}>Kirim tolak</TombolAksi>
        </> : <>
          <DialogClose render={<TombolAksi aksi="batal" disabled={sibuk} />}>Batal</DialogClose>
          <TombolAksi aksi="void" disabled={sibuk || !data || (data.jenis !== "daftar_baru" && !catatan.trim())}
            onClick={() => data?.jenis === "daftar_baru" ? setMenolak(true) : void putuskan(false)}>Tolak</TombolAksi>
          <TombolAksi aksi="simpan" utama disabled={sibuk || !data || belumPilih || (data.jenis === "hubungkan_akun" && !kandidat)}
            onClick={() => void putuskan(true)}>Setujui</TombolAksi>
        </>}
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
