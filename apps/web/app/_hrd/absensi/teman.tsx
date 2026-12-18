"use client";

import { formatNamaOrang } from "@ssn/domain";
import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Camera, LogIn, LogOut, Users } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@ssn/ui/components/dialog";
import { isiKeputusan, kakiKeputusan, kepalaKeputusan, wadahKeputusan } from "../../central-kitchen/_bersama/dialog-keputusan";
import { StatusKonfirmasi } from "../komunikasi-ui";
import { alamatPengumuman } from "../pengingat";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ssn/ui/components/tooltip";
import { Input } from "../../gaya/b/_ui/input";
import { TabelCK, Status, formHalaman, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { KartuNavigasi } from "../../central-kitchen/_bersama/kartu-navigasi";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { KembaliInduk } from "../../central-kitchen/_bersama/induk";
import { jamJadwal, labelAbsen, namaOutletAbsen, type HariAbsen, type KirimanAbsen, type PengumumanTahan, type TemanAbsen } from "./data";
import { Stepper } from "./stepper";

const alurTeman = [
  { judul: "Pilih teman", keterangan: "Pilih aksi masuk atau pulang." },
  { judul: "Selfie teman", keterangan: "Pastikan wajah teman terlihat jelas." },
  { judul: "Kirim", keterangan: "Periksa ringkasan dan isi alasan." },
];
const ikonAksiAbsen = { masuk: LogIn, pulang: LogOut };

export function LangkahTeman({ aktif }: { aktif: number }) {
  return <Stepper langkah={alurTeman} aktif={aktif} />;
}

export function DaftarTemanAbsen({ data, antrean, pesanAntrean, kembali, dariBeranda, pilih }: {
  data: HariAbsen; antrean: KirimanAbsen[]; pesanAntrean?: ReactNode; kembali: () => void; dariBeranda: boolean; pilih: (teman: TemanAbsen) => void;
}) {
  const [cari, setCari] = useState("");
  const [page, setPage] = useState(1);
  const [temanTertahan, setTemanTertahan] = useState<TemanAbsen>();
  const pemicu = useRef<HTMLButtonElement>(null);
  const jadwal = data.jam_kerja;
  const rows = data.teman.filter((teman) => teman.nama.toLowerCase().includes(cari.trim().toLowerCase())).map((teman) => {
    const IkonAksi = ikonAksiAbsen[teman.jenis];
    const aksi = labelAbsen(teman.jenis);
    const tertunda = antrean.some((a) => a.subjek_id === teman.id && !a.ditolak);

    return {
      id: teman.id,
      sel: [
        <div key="nama">
          <TeksSel bukaSaatDiketuk className="font-medium max-sm:max-w-24">{formatNamaOrang(teman.nama)}</TeksSel>
          <p className="text-xs text-muted-foreground">{teman.jabatan}</p>
        </div>,
        tertunda ? <Status key="status" nilai="Tertunda" varian="Menunggu" /> : <Status key="status"
          nilai={teman.jenis === "masuk" ? "Belum dicatat" : "Berjalan"} />,
        jadwal ? (teman.jenis === "masuk" ? "Masuk " + jamJadwal(jadwal.jam_masuk) : "Pulang " + jamJadwal(jadwal.jam_pulang)) : "—",
      ],
      aksi: <Tooltip><TooltipTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8" aria-label={aksi + " " + teman.nama}
          disabled={tertunda} onClick={(event) => {
            if (teman.jenis === "pulang" && teman.tahan_pulang) {
              pemicu.current = event.currentTarget;
              setTemanTertahan(teman);
            } else pilih(teman);
          }}><IkonAksi aria-hidden /></Button>
      </TooltipTrigger><TooltipContent>{aksi}</TooltipContent></Tooltip>,
    };
  });
  return <section className={formHalaman}>
    <KembaliInduk judul={dariBeranda ? "Beranda Crew" : "Absen"} href={dariBeranda ? "/outlet/" : "/outlet/absen/"} kembali={kembali} />
    <h1 className={judulHalaman}>Absenkan teman</h1>
    <LangkahTeman aktif={0} />
    <h2 className="font-semibold">Pilih teman · {namaOutletAbsen(data)}</h2>
    {pesanAntrean}
    <TabelCK judul="Pilih teman" kolom={["Nama", "Status", "Jam Outlet"]} rows={rows} aksi page={page} setPage={setPage} toolbar={null}
      kosong={{ judul: "Belum ada teman yang bisa dipilih", catatan: "Teman yang bisa diabsenkan akan muncul di sini.",
        reset: !!cari.trim() && (() => { setCari(""); setPage(1); }) }}
      cari={<Input type="search" aria-label="Cari nama" placeholder="Cari nama" value={cari} onChange={(e) => {
        setCari(e.target.value); setPage(1);
      }} />} />
    <KartuNavigasi judul="Freelance" keterangan="Absenkan orang yang tidak ada di daftar nama outlet ini."
      ikon={Users} href="/outlet/freelance/" />
    <p className="flex items-start gap-2 rounded-lg border bg-muted p-3 text-sm">
      <Camera aria-hidden className="size-4 shrink-0" />Selfie harus memperlihatkan wajah teman yang diabsenkan. HRD dapat melihat siapa yang mengirim.
    </p>
    {temanTertahan?.tahan_pulang && <DialogPengumumanPulang pengumuman={temanTertahan.tahan_pulang}
      teman={formatNamaOrang(temanTertahan.nama)} tutup={() => setTemanTertahan(undefined)} fokusKembali={() => pemicu.current?.focus()} />}
  </section>;
}

export function DialogPengumumanPulang({ pengumuman, teman, tutup, fokusKembali }: {
  pengumuman: PengumumanTahan; teman?: string; tutup: () => void; fokusKembali: () => void;
}) {
  return <Dialog open onOpenChange={(buka) => { if (!buka) tutup(); }}>
    <DialogContent showCloseButton={false} className={wadahKeputusan}
      onCloseAutoFocus={(event) => { event.preventDefault(); fokusKembali(); }}>
      <DialogHeader className={kepalaKeputusan}>
        <DialogTitle>Konfirmasi pengumuman</DialogTitle>
        <StatusKonfirmasi nilai="Belum konfirmasi" />
      </DialogHeader>
      <div className={isiKeputusan}>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm">
          {teman && <><dt className="text-muted-foreground">Teman</dt><dd className="wrap-anywhere font-semibold">{teman}</dd></>}
          <dt className="text-muted-foreground">Pengumuman wajib</dt><dd className="wrap-anywhere font-semibold">{pengumuman.judul}</dd>
          {pengumuman.jumlah > 1 && <dd className="col-start-2 text-muted-foreground">+{pengumuman.jumlah - 1} pengumuman lain</dd>}
        </dl>
        <DialogDescription>{teman
          ? "Teman ini belum mengonfirmasi pengumuman wajib. Dia harus mengonfirmasinya lewat akunnya sendiri sebelum bisa diabsenkan pulang. Jika belum punya akun aktif, pilih Hubungkan akun saat masuk dan hubungi HRD bila perlu. Kamu tetap bisa mengabsenkan kru lain."
          : "Baca dan konfirmasi pengumuman ini sebelum absen pulang."}</DialogDescription>
      </div>
      <DialogFooter className={teman ? "border-t pt-3" : kakiKeputusan}>
        {teman ? <DialogClose asChild><Button>Mengerti</Button></DialogClose> : <>
          <DialogClose asChild><Button variant="outline">Batal</Button></DialogClose>
          <Button asChild><Link href={pengumuman.id ? alamatPengumuman(pengumuman.id) : "/outlet/pengumuman/"}>
            Buka pengumuman
          </Link></Button>
        </>}
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
