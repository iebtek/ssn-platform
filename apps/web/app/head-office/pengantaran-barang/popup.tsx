"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { db } from "@ssn/db";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { Status } from "../../central-kitchen/_bersama/status";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { alamatCheckPoint } from "../../gaya/workspaces";
import { DialogVoid } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { bacaLokasiLogistik, BuktiLogistik, bucketFotoLogistik, unggahBuktiLogistik, type PosisiLogistik } from "../checkpoint/bukti";
import { formatKoordinat, labelPeranLogistik, PopupLogistik, TabelBarangLogistik, waktuWibLogistik } from "../checkpoint/popup";
import { pesanLogistik, rpcLogistik } from "../checkpoint/rpc";
import { namaTujuanTugas, type DaftarPengantaran, type ModeTugas, type TugasAmbil } from "./tipe";

const tanggalPendek = new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", day: "2-digit", month: "2-digit", year: "2-digit" });

export const varianStatusTugas: Record<string, Parameters<typeof Status>[0]["varian"]> = {
  Menunggu: "Menunggu",
  Tertunda: "Tertunda",
  Terlewat: "Terlewat",
  "Perlu atur ulang": "Perlu atur ulang",
  "Menunggu konfirmasi": "Menunggu konfirmasi",
  "Dalam perjalanan": "Dalam perjalanan",
  Diserahkan: "Diserahkan",
  "Tidak terambil": "Tidak terambil",
  Dikecualikan: "Nonaktif",
  Dibatalkan: "Nonaktif",
  Terambil: "Terambil",
};

export function StatusTugas({ tugas, tanpaTanda, sebaris }: { tugas: TugasAmbil; tanpaTanda?: boolean; sebaris?: boolean }) {
  const label = tugas.status === "Tertunda" && tugas.tertunda_dari
    ? "Tertunda dari " + tanggalPendek.format(new Date(tugas.tertunda_dari + "T00:00:00Z"))
    : tugas.status;
  return <span className={"inline-flex items-center gap-1 " + (sebaris ? "flex-nowrap" : "flex-wrap")}>
    <Status nilai={label} varian={varianStatusTugas[tugas.status] ?? "Nonaktif"} />
    {!tanpaTanda && <>
      {tugas.tanpa_bukti_serah && <Status nilai="Tanpa bukti serah" />}
      {tugas.perlu_dicek && <Status nilai="Perlu dicek" />}
    </>}
  </span>;
}

const dariPo = (tugas: TugasAmbil) => !!(tugas.po_id || tugas.po_outlet_id || tugas.kirim_mutasi_id);

function tautanJadwalUlang(tugas: TugasAmbil) {
  if (!tugas.boleh_jadwal_ulang) return;
  if (tugas.kirim_mutasi_id) return "/outlet/kirim-mutasi/?id=" + encodeURIComponent(tugas.kirim_mutasi_id);
  if (tugas.po_outlet_id) return "/outlet/purchase-order/?id=" + encodeURIComponent(tugas.po_outlet_id);
  if (tugas.po_id) return "/central-kitchen/purchase-order/?id=" + encodeURIComponent(tugas.po_id);
}

export function aksiTugas(tugas: TugasAmbil, data: DaftarPengantaran, pantau: boolean) {
  const aksi: { mode?: ModeTugas; href?: string; nama: string; ikon: typeof ikonAksi.lihat; disabled?: boolean }[] = [];
  if (!pantau && data.lapor && tugas.boleh_lapor) {
    aksi.push({ mode: "ambil", nama: "Sudah diambil", ikon: ikonAksi.setujui });
    if (tugas.boleh_lapor_gagal) {
      aksi.push({ mode: "gagal", nama: "Tidak bisa diambil", ikon: ikonAksi.kirim });
    }
  }
  if (!pantau && data.lapor && tugas.boleh_serah) {
    aksi.push({ mode: "serah", nama: "Sudah diserahkan", ikon: ikonAksi.setujui });
  }
  if (data.konfirmasi && tugas.status === "Menunggu konfirmasi") {
    const sendiri = tugas.dilaporkan_oleh === data.akun_id;
    aksi.push({
      mode: "konfirmasi",
      nama: sendiri ? "Konfirmasi (laporanmu sendiri)" : "Konfirmasi Tidak bisa diambil",
      ikon: ikonAksi.setujui,
      disabled: sendiri,
    });
  }
  const jadwalUlang = tautanJadwalUlang(tugas);
  if (jadwalUlang) {
    aksi.push({ href: jadwalUlang, nama: "Jadwalkan ulang", ikon: ikonAksi.ubah });
  }
  if (pantau && data.koreksi && tugas.boleh_koreksi) {
    aksi.push({ mode: "koreksi", nama: "Koreksi", ikon: ikonAksi.ubah });
  }
  if (tugas.boleh_batal) {
    aksi.push({ mode: "batal", nama: "Batalkan titipan", ikon: ikonAksi.batal });
  }
  return aksi;
}

function Peringatan({ children }: { children: ReactNode }) {
  return <p className="rounded-lg bg-warning p-3 text-sm text-warning-foreground">{children}</p>;
}

function TombolFotoBukti({ path, label }: { path: string; label: string }) {
  const [tautan, setTautan] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  if (tautan) {
    return <a href={tautan} target="_blank" rel="noreferrer" className="w-fit text-sm underline">{label}</a>;
  }
  return <div className="grid gap-1">
    <TombolAksi aksi="lihat" disabled={sibuk} onClick={async () => {
      setSibuk(true); setGalat("");
      const { data } = await db().storage.from(bucketFotoLogistik).createSignedUrl(path, 60);
      setSibuk(false);
      if (data) setTautan(data.signedUrl);
      else setGalat("Foto sudah kedaluwarsa atau belum dapat dibuka.");
    }}>{sibuk ? "Menyiapkan…" : "Siapkan " + label.toLowerCase()}</TombolAksi>
    {galat && <p role="alert" className="text-sm text-warning-foreground">{galat}</p>}
  </div>;
}

function BlokBukti({ judul, nama, peran, waktu, alasan, lintang, bujur, alasanLokasi, keterangan, foto, dariTiba, kosong }: {
  judul: string;
  nama?: string | null;
  peran?: string | null;
  waktu?: string | null;
  alasan?: string | null;
  lintang?: number | null;
  bujur?: number | null;
  alasanLokasi?: string | null;
  keterangan?: string | null;
  foto?: string | null;
  dariTiba?: boolean;
  kosong: string;
}) {
  return <section aria-label={judul} className="grid gap-2 rounded-lg border p-3 text-sm">
    <h3 className="font-semibold">{judul}</h3>
    {!waktu ? <p className="text-muted-foreground">{kosong}</p> : <>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">
        <dt className="text-muted-foreground">Pencatat</dt><dd className="wrap-anywhere">{nama ?? "Pengguna"}</dd>
        <dt className="text-muted-foreground">Peran</dt><dd>{labelPeranLogistik(peran)}</dd>
        <dt className="text-muted-foreground">Waktu</dt><dd>{waktuWibLogistik.format(new Date(waktu))}</dd>
        {alasan && <><dt className="text-muted-foreground">Alasan</dt><dd className="wrap-anywhere">{alasan}</dd></>}
        <dt className="text-muted-foreground">Lokasi</dt><dd className="wrap-anywhere">{formatKoordinat(lintang, bujur)}</dd>
        {alasanLokasi && <><dt className="text-muted-foreground">Alasan lokasi</dt><dd className="wrap-anywhere">{alasanLokasi}</dd></>}
        {keterangan && <><dt className="text-muted-foreground">Keterangan</dt><dd className="wrap-anywhere">{keterangan}</dd></>}
      </dl>
      {foto && <TombolFotoBukti path={foto} label={"Foto " + judul.toLowerCase()} />}
      {dariTiba && <p className="text-muted-foreground">Memakai foto catat tiba di Checkpoint.</p>}
    </>}
  </section>;
}

function PopupLapor({ tugas, akunId, hariIni, awal, tutup, fokus, selesai }: {
  tugas: TugasAmbil;
  akunId: string;
  hariIni: string;
  awal: "ambil" | "gagal";
  tutup: () => void;
  fokus?: HTMLElement | null;
  selesai: (pesan: string) => void;
}) {
  const [mode, setMode] = useState(awal);
  const [foto, setFoto] = useState<Blob | null>(null);
  const [alasan, setAlasan] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [setujuTanggal, setSetujuTanggal] = useState(false);
  const [posisiTertahan, setPosisiTertahan] = useState<boolean>(false);
  const [alasanLokasi, setAlasanLokasi] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);

  const ambil = mode === "ambil";
  const tempatTutup = tugas.jenis === "Titipan" ? "Tempat ambil tutup"
    : tugas.jenis === "CK" ? "Central Kitchen tutup" : "Supplier tutup";
  const alasanGagal = [tempatTutup, "Barang belum siap", "Lainnya"];
  const bedaHari = !!tugas.tanggal && tugas.tanggal !== hariIni;
  const kendala = bedaHari && !setujuTanggal ? "Centang konfirmasi tanggal terlebih dahulu." :
    ambil ? (!foto ? "Ambil foto barang terlebih dahulu." : "") : !alasan ? "Pilih alasan terlebih dahulu." : "";
  const berubah = !!foto || !!alasan || !!keterangan.trim() || setujuTanggal || !!alasanLokasi.trim();

  async function kirim(posisi: PosisiLogistik | null, alasanLoc?: string) {
    setSibuk(true); setGalat("");
    try {
      let fotoId: string | undefined;
      if (foto) {
        fotoId = crypto.randomUUID();
        await unggahBuktiLogistik(akunId, fotoId, foto);
      }
      const hasil = await rpcLogistik<string>("hrd_lapor_ambil", {
        id: tugas.id,
        dari_po: dariPo(tugas),
        hasil: ambil ? "Sudah diambil" : "Tidak bisa diambil",
        alasan: ambil ? undefined : alasan,
        keterangan: keterangan.trim(),
        foto_id: fotoId,
        lintang: posisi?.lintang ?? null,
        bujur: posisi?.bujur ?? null,
        alasan_lokasi: alasanLoc,
        konfirmasi_tanggal: bedaHari ? setujuTanggal : undefined,
      });
      selesai(hasil === "Dalam perjalanan"
        ? tugas.nomor + " tersimpan, Dalam perjalanan."
        : "Laporan " + tugas.nomor + " menunggu konfirmasi.");
    } catch (masalah) {
      setGalat(pesanLogistik(masalah));
    } finally {
      setSibuk(false);
    }
  }

  async function simpan() {
    if (sibuk) return;
    if (posisiTertahan) {
      if (!alasanLokasi.trim()) return;
      await kirim(null, alasanLokasi.trim());
      return;
    }
    if (kendala) return;
    setSibuk(true); setGalat("");
    const posisi = await bacaLokasiLogistik();
    if (!posisi) {
      setPosisiTertahan(true);
      setSibuk(false);
      return;
    }
    await kirim(posisi);
  }

  return <PopupLogistik
    judul={(ambil ? "Sudah diambil" : "Tidak bisa diambil") + " · " + tugas.nomor}
    keterangan={(tugas.supplier ?? "Supplier") + " · antar ke " + namaTujuanTugas(tugas)}
    berubah={berubah}
    sibuk={sibuk}
    fokus={fokus}
    tutup={tutup}
    kaki={(batalkan) => <>
      {posisiTertahan
        ? <TombolAksi aksi="batal" disabled={sibuk} onClick={() => setPosisiTertahan(false)}>Kembali</TombolAksi>
        : <TombolAksi aksi="batal" disabled={sibuk} onClick={batalkan}>Batal</TombolAksi>}
      <TombolAksi
        aksi={ambil ? "simpan" : "kirim"}
        utama
        disabled={sibuk || (posisiTertahan ? !alasanLokasi.trim() : !!kendala)}
        onClick={() => void simpan()}
      >
        {sibuk ? "Menyimpan…" : ambil ? "Simpan" : "Kirim laporan"}
      </TombolAksi>
    </>}
  >
    {posisiTertahan ? <>
      <Peringatan>Lokasi tidak terbaca. Isi alasan; tugas ditandai Perlu dicek. Isian lain tetap tersimpan di popup ini.</Peringatan>
      <label className="grid gap-1 text-sm">Alasan lokasi (wajib)
        <Textarea maxLength={500} placeholder="Contoh: Jelaskan alasan lokasi…" value={alasanLokasi} disabled={sibuk} onChange={(e) => setAlasanLokasi(e.target.value)} />
      </label>
    </> : <>
      {tugas.boleh_lapor_gagal && <ToggleGroup type="single" variant="outline" aria-label="Hasil pengambilan"
        value={mode} className="flex-wrap" disabled={sibuk}
        onValueChange={(v) => { if (v === "ambil" || v === "gagal") setMode(v); }}>
        <ToggleGroupItem value="ambil">Sudah diambil</ToggleGroupItem>
        <ToggleGroupItem value="gagal">Tidak bisa diambil</ToggleGroupItem>
      </ToggleGroup>}
      <TabelBarangLogistik barang={tugas.barang} />
      {bedaHari && tugas.tanggal && <label className="flex items-start gap-2 rounded-lg bg-warning p-3 text-sm text-warning-foreground">
        <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-foreground"
          checked={setujuTanggal} disabled={sibuk} onChange={(e) => setSetujuTanggal(e.target.checked)} />
        <span>Saya mengonfirmasi pengambilan di luar jadwal {formatTanggal(tugas.tanggal)}.</span>
      </label>}
      {!ambil && <div className="grid gap-2">
        <p className="text-sm font-medium">Alasan</p>
        <ToggleGroup type="single" aria-label="Alasan" variant="outline" value={alasan}
          className="flex-wrap" disabled={sibuk} onValueChange={setAlasan}>
          {alasanGagal.map((a) => <ToggleGroupItem key={a} value={a}>{a}</ToggleGroupItem>)}
        </ToggleGroup>
      </div>}
      <label className="grid gap-1 text-sm">Keterangan
        <Textarea maxLength={500} placeholder="Contoh: Tambahkan keterangan pengantaran…" value={keterangan} disabled={sibuk} onChange={(e) => setKeterangan(e.target.value)} />
      </label>
      <BuktiLogistik label={ambil ? "Foto barang" : "Foto bukti (tidak wajib)"} foto={foto}
        aturFoto={setFoto} galat={setGalat} sibuk={sibuk} />
      <p className="text-sm text-muted-foreground" aria-live="polite">{kendala || "Lokasi diambil otomatis saat dikirim."}</p>
    </>}
    {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-sm text-warning-foreground">{galat}</p>}
  </PopupLogistik>;
}

function PopupSerah({ tugas, akunId, tutup, fokus, selesai }: {
  tugas: TugasAmbil;
  akunId: string;
  tutup: () => void;
  fokus?: HTMLElement | null;
  selesai: (pesan: string) => void;
}) {
  const [foto, setFoto] = useState<Blob | null>(null);
  const [keterangan, setKeterangan] = useState("");
  const [posisiTertahan, setPosisiTertahan] = useState(false);
  const [alasanLokasi, setAlasanLokasi] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);

  const keOutlet = !["00", "HO", "lain"].includes(tugas.tujuan);
  const kendala = !foto ? "Ambil foto serah terlebih dahulu." : "";
  const berubah = !!foto || !!keterangan.trim() || !!alasanLokasi.trim();

  async function kirim(posisi: PosisiLogistik | null, alasanLoc?: string) {
    if (!foto) return;
    setSibuk(true); setGalat("");
    try {
      const fotoId = crypto.randomUUID();
      await unggahBuktiLogistik(akunId, fotoId, foto);
      await rpcLogistik<string>("hrd_serah_ambil", {
        id: tugas.id,
        dari_po: dariPo(tugas),
        foto_id: fotoId,
        keterangan: keterangan.trim(),
        lintang: posisi?.lintang ?? null,
        bujur: posisi?.bujur ?? null,
        alasan_lokasi: alasanLoc,
      });
      selesai(tugas.nomor + " sudah Diserahkan.");
    } catch (masalah) {
      setGalat(pesanLogistik(masalah));
    } finally {
      setSibuk(false);
    }
  }

  async function simpan() {
    if (sibuk) return;
    if (posisiTertahan) {
      if (!alasanLokasi.trim()) return;
      await kirim(null, alasanLokasi.trim());
      return;
    }
    if (kendala) return;
    setSibuk(true); setGalat("");
    const posisi = await bacaLokasiLogistik();
    if (!posisi) {
      setPosisiTertahan(true);
      setSibuk(false);
      return;
    }
    await kirim(posisi);
  }

  return <PopupLogistik
    judul={"Sudah diserahkan · " + tugas.nomor}
    keterangan={(tugas.supplier ?? "Supplier") + " · diserahkan ke " + namaTujuanTugas(tugas)}
    berubah={berubah}
    sibuk={sibuk}
    fokus={fokus}
    tutup={tutup}
    kaki={(batalkan) => <>
      {posisiTertahan
        ? <TombolAksi aksi="batal" disabled={sibuk} onClick={() => setPosisiTertahan(false)}>Kembali</TombolAksi>
        : <TombolAksi aksi="batal" disabled={sibuk} onClick={batalkan}>Batal</TombolAksi>}
      <TombolAksi aksi="simpan" utama disabled={sibuk || (posisiTertahan ? !alasanLokasi.trim() : !!kendala)} onClick={() => void simpan()}>
        {sibuk ? "Menyimpan…" : "Simpan"}
      </TombolAksi>
    </>}
  >
    {posisiTertahan ? <>
      <Peringatan>Lokasi tidak terbaca. Isi alasan; tugas ditandai Perlu dicek. Isian lain tetap tersimpan di popup ini.</Peringatan>
      <label className="grid gap-1 text-sm">Alasan lokasi (wajib)
        <Textarea maxLength={500} placeholder="Contoh: Jelaskan alasan lokasi…" value={alasanLokasi} disabled={sibuk} onChange={(e) => setAlasanLokasi(e.target.value)} />
      </label>
    </> : <>
      {tugas.alasan_belum_serah && <Peringatan>Belum diserahkan saat catat tiba: {tugas.alasan_belum_serah}.</Peringatan>}
      {keOutlet && <div className="grid gap-2 rounded-lg border p-3 text-sm">
        <p>Lewat Checkpoint, satu foto tiba berlaku untuk semua dokumen outlet ini.</p>
        <Link href={alamatCheckPoint} className="inline-flex w-fit items-center underline">Buka Checkpoint</Link>
      </div>}
      <TabelBarangLogistik barang={tugas.barang} />
      <label className="grid gap-1 text-sm">Keterangan
        <Textarea maxLength={500} placeholder="Contoh: Tambahkan keterangan pengantaran…" value={keterangan} disabled={sibuk} onChange={(e) => setKeterangan(e.target.value)} />
      </label>
      <BuktiLogistik label="Foto serah" foto={foto} aturFoto={setFoto} galat={setGalat} sibuk={sibuk} />
      <p className="text-sm text-muted-foreground" aria-live="polite">{kendala || "Lokasi diambil otomatis saat dikirim."}</p>
    </>}
    {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-sm text-warning-foreground">{galat}</p>}
  </PopupLogistik>;
}

function PopupKonfirmasi({ tugas, akunId, tutup, fokus, selesai }: {
  tugas: TugasAmbil;
  akunId: string;
  tutup: () => void;
  fokus?: HTMLElement | null;
  selesai: (pesan: string) => void;
}) {
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const sendiri = tugas.dilaporkan_oleh === akunId;

  async function putuskan(keputusan: "Terima" | "Tolak") {
    if (sendiri || sibuk) return;
    setSibuk(true); setGalat("");
    try {
      await rpcLogistik<string>("hrd_konfirmasi_ambil", {
        id: tugas.id,
        dari_po: dariPo(tugas),
        keputusan,
        dilaporkan_pada: tugas.dilaporkan_pada,
      });
      selesai("Laporan " + tugas.nomor + (keputusan === "Terima" ? " diterima." : " ditolak."));
    } catch (masalah) {
      setGalat(pesanLogistik(masalah));
    } finally {
      setSibuk(false);
    }
  }

  return <PopupLogistik
    judul={"Konfirmasi Tidak bisa diambil · " + tugas.nomor}
    keterangan={tugas.mode === "otomatis"
      ? "Jika laporan ditolak, pengambilan dijadwalkan lagi pada hari rute berikutnya."
      : "Terima laporan atau tandai pengambilan gagal."}
    sibuk={sibuk}
    fokus={fokus}
    tutup={tutup}
    kaki={() => <>
      <TombolAksi aksi="batal" disabled={sendiri || sibuk} onClick={() => void putuskan("Tolak")}>Tolak</TombolAksi>
      <TombolAksi aksi="setujui" utama disabled={sendiri || sibuk} onClick={() => void putuskan("Terima")}>Terima</TombolAksi>
    </>}
  >
    {sendiri && <Peringatan>Ini laporanmu sendiri. Konfirmasi dilakukan akun Purchasing lain, Manager, atau Owner.</Peringatan>}
    <TabelBarangLogistik barang={tugas.barang} />
    <BlokBukti
      judul="Laporan Tidak bisa diambil"
      nama={tugas.nama_lapor}
      peran={tugas.peran_lapor}
      waktu={tugas.dilaporkan_pada}
      alasan={tugas.alasan}
      lintang={tugas.lintang}
      bujur={tugas.bujur}
      alasanLokasi={tugas.alasan_lokasi}
      keterangan={tugas.keterangan}
      foto={tugas.foto}
      kosong="Belum ada laporan."
    />
    {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-sm text-warning-foreground">{galat}</p>}
  </PopupLogistik>;
}

function PopupKoreksi({ tugas, tutup, fokus, selesai }: {
  tugas: TugasAmbil;
  tutup: () => void;
  fokus?: HTMLElement | null;
  selesai: (pesan: string) => void;
}) {
  const [akhir, setAkhir] = useState("");
  const [alasan, setAlasan] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const opsi = tugas.versi_alur === 1
    ? ["Terambil", "Tidak terambil", "Dikecualikan", "Dibatalkan"]
    : [...(tugas.foto ? ["Dalam perjalanan", "Diserahkan"] : []), "Tidak terambil", "Dikecualikan", "Dibatalkan"];

  async function simpan() {
    if (!akhir || !alasan.trim() || sibuk) return;
    setSibuk(true); setGalat("");
    try {
      await rpcLogistik<string>("hrd_koreksi_ambil", {
        id: tugas.id,
        dari_po: dariPo(tugas),
        koreksi: akhir,
        alasan: alasan.trim(),
        status_sebelum: tugas.status,
      });
      selesai("Koreksi " + tugas.nomor + " tersimpan.");
    } catch (masalah) {
      setGalat(pesanLogistik(masalah));
    } finally {
      setSibuk(false);
    }
  }

  return <PopupLogistik
    judul={"Koreksi · " + tugas.nomor}
    keterangan={(tugas.supplier ?? "Supplier") + " · " + namaTujuanTugas(tugas)}
    berubah={!!akhir || !!alasan.trim()}
    sibuk={sibuk}
    fokus={fokus}
    tutup={tutup}
    kaki={(batalkan) => <>
      <TombolAksi aksi="batal" disabled={sibuk} onClick={batalkan}>Batal</TombolAksi>
      <TombolAksi aksi="simpan" utama disabled={sibuk || !akhir || !alasan.trim()} onClick={() => void simpan()}>
        {sibuk ? "Menyimpan…" : "Simpan"}
      </TombolAksi>
    </>}
  >
    <div className="flex flex-wrap items-center gap-2 text-sm">Status sekarang <StatusTugas tugas={tugas} tanpaTanda /></div>
    <Pilihan label="Status akhir" placeholder="Pilih status akhir" value={akhir} ubah={setAkhir} disabled={sibuk}
      opsi={opsi.filter((s) => s !== tugas.status).map((s) => ({ label: s, value: s }))} />
    {akhir === "Diserahkan" && !tugas.foto_serah &&
      <Peringatan>Belum ada foto serah. Status Diserahkan akan diberi tanda Tanpa bukti serah.</Peringatan>}
    <label className="grid gap-1 text-sm">Alasan koreksi (wajib)
      <Textarea maxLength={500} placeholder="Contoh: Jelaskan alasan…" value={alasan} disabled={sibuk} onChange={(e) => setAlasan(e.target.value)} />
    </label>
    {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-sm text-warning-foreground">{galat}</p>}
  </PopupLogistik>;
}

function PopupBatal({ tugas, tutup, fokus, selesai }: {
  tugas: TugasAmbil;
  tutup: () => void;
  fokus?: HTMLElement | null;
  selesai: (pesan: string) => void;
}) {
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [alasan, setAlasan] = useState("");

  // DialogVoid tidak mengatur fokus. Pemicunya ada di rincian yang sudah ditutup, jadi kembali ke tombol baris.
  const kembalikanFokus = () => setTimeout(() => fokus?.focus());

  async function batalkan() {
    if (sibuk) return;
    setSibuk(true); setGalat("");
    try {
      await rpcLogistik("hrd_batalkan_titipan", { id: tugas.id, alasan });
      selesai("Titipan " + tugas.nomor + " dibatalkan.");
      kembalikanFokus();
    } catch (masalah) {
      setGalat(pesanLogistik(masalah));
    } finally {
      setSibuk(false);
    }
  }

  return <DialogVoid
    open
    nama={"titipan " + tugas.nomor}
    deskripsi={galat || "Tugas ini dibatalkan dan tidak bisa diambil lagi."}
    labelAksi="Batalkan titipan"
    alasan={alasan}
    isiAlasan={setAlasan}
    sibuk={sibuk}
    tutup={() => { tutup(); kembalikanFokus(); }}
    konfirmasi={batalkan}
  />;
}

function PopupRincian({ tugas, data, pantau, ubahMode, tutup, fokus }: {
  tugas: TugasAmbil;
  data: DaftarPengantaran;
  pantau: boolean;
  ubahMode: (mode: ModeTugas) => void;
  tutup: () => void;
  fokus?: HTMLElement | null;
}) {
  // U31: tombol merusak paling kiri.
  const aksi = aksiTugas(tugas, data, pantau).filter((a) => a.mode)
    .sort((a, b) => Number(b.mode === "batal") - Number(a.mode === "batal"));
  const aksiUtama = aksi.find((a) => a.mode !== "batal");
  const jadwalUlang = tautanJadwalUlang(tugas);
  const satuBukti = tugas.versi_alur === 1;
  const adaLaporanGagal = tugas.hasil === "Tidak bisa diambil";

  return <PopupLogistik
    judul={"Rincian · " + tugas.nomor}
    keterangan={(tugas.jenis === "Titipan" || tugas.jenis === "CK" || tugas.jenis === "Mutasi" ? tugas.jenis : "PO Supplier") + " · " +
      (tugas.supplier ?? "Supplier") + " ke " + namaTujuanTugas(tugas)}
    fokus={fokus}
    tutup={tutup}
    kaki={aksi.length || jadwalUlang ? () => <>
      {aksi.map((a) => <TombolAksi
        key={a.mode}
        utama={a === aksiUtama && !a.disabled}
        disabled={a.disabled}
        aksi={a.mode === "koreksi" ? "ubah" : a.mode === "gagal" ? "kirim" : a.mode === "batal" ? "void" : "setujui"}
        onClick={() => a.mode && ubahMode(a.mode)}
      >{a.nama}</TombolAksi>)}
      {jadwalUlang && <Link href={jadwalUlang}
        className="inline-flex h-9 items-center justify-center rounded-md border px-3 text-sm font-medium hover:bg-accent">
        Jadwalkan ulang
      </Link>}
    </> : undefined}
  >
    <div className="flex flex-wrap items-center gap-2"><StatusTugas tugas={tugas} />
      {data.peran !== "logistik" && tugas.po_outlet_id && <Link className="text-sm text-action-primary hover:underline"
        href={"/outlet/purchase-order/?id=" + encodeURIComponent(tugas.po_outlet_id)}>Buka PO Outlet</Link>}
      {["owner", "manager", "purchasing", "finance"].includes(data.peran) && tugas.kirim_mutasi_id && <Link className="text-sm text-action-primary hover:underline"
        href={"/outlet/kirim-mutasi/?id=" + encodeURIComponent(tugas.kirim_mutasi_id)}>Buka Kirim Mutasi</Link>}
    </div>
    {tugas.nota_void && <Peringatan>Nota Penjualan di-Void sesudah barang diambil. Perlu dicek.</Peringatan>}
    {tugas.tanpa_bukti_serah && <Peringatan>Tertutup tanpa bukti serah. Owner atau Manager perlu memeriksa.</Peringatan>}
    {tugas.alasan_belum_serah && <Peringatan>Belum diserahkan saat catat tiba: {tugas.alasan_belum_serah}.</Peringatan>}
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
      <dt className="text-muted-foreground">Ambil kapan</dt><dd>{tugas.tanggal ? formatTanggal(tugas.tanggal) : "—"}</dd>
      <dt className="text-muted-foreground">Ambil di</dt><dd className="wrap-anywhere">{tugas.supplier ?? "—"}</dd>
      <dt className="text-muted-foreground">Antar ke</dt><dd className="wrap-anywhere">{namaTujuanTugas(tugas)}</dd>
      {tugas.catatan && <><dt className="text-muted-foreground">Catatan</dt><dd className="wrap-anywhere">{tugas.catatan}</dd></>}
      {tugas.alasan_batal && <><dt className="text-muted-foreground">Alasan Void</dt><dd className="wrap-anywhere">{tugas.alasan_batal}</dd></>}
    </dl>
    <TabelBarangLogistik barang={tugas.barang} />
    {tugas.foto_titipan && <TombolFotoBukti path={tugas.foto_titipan} label="Foto barang titipan" />}
    {adaLaporanGagal && <BlokBukti
      judul="Laporan Tidak bisa diambil"
      nama={tugas.nama_lapor}
      peran={tugas.peran_lapor}
      waktu={tugas.dilaporkan_pada}
      alasan={tugas.alasan}
      lintang={tugas.lintang}
      bujur={tugas.bujur}
      alasanLokasi={tugas.alasan_lokasi}
      keterangan={tugas.keterangan}
      foto={tugas.foto}
      kosong="Belum ada laporan."
    />}
    <BlokBukti
      judul="Bukti ambil"
      nama={!adaLaporanGagal ? tugas.nama_lapor : null}
      peran={!adaLaporanGagal ? tugas.peran_lapor : null}
      waktu={!adaLaporanGagal ? tugas.dilaporkan_pada : null}
      lintang={!adaLaporanGagal ? tugas.lintang : null}
      bujur={!adaLaporanGagal ? tugas.bujur : null}
      alasanLokasi={!adaLaporanGagal ? tugas.alasan_lokasi : null}
      keterangan={!adaLaporanGagal ? tugas.keterangan : null}
      foto={!adaLaporanGagal ? tugas.foto : null}
      kosong="Belum ada bukti ambil."
    />
    {!satuBukti && <BlokBukti
      judul="Bukti serah"
      nama={tugas.nama_serah}
      peran={tugas.peran_serah}
      waktu={tugas.diserahkan_pada}
      lintang={tugas.lintang_serah}
      bujur={tugas.bujur_serah}
      alasanLokasi={tugas.alasan_lokasi_serah}
      keterangan={tugas.keterangan_serah}
      foto={tugas.foto_serah}
      dariTiba={!!tugas.checkpoint_id}
      kosong="Belum ada bukti serah."
    />}
    {tugas.alasan_koreksi && <section aria-label="Koreksi" className="grid gap-1 rounded-lg border p-3 text-sm">
      <h3 className="font-semibold">Alasan koreksi</h3>
      <p className="wrap-anywhere">{tugas.alasan_koreksi}</p>
    </section>}
    {tugas.riwayat.length > 0 && <section aria-label="Riwayat" className="grid gap-1 text-sm">
      <h3 className="font-semibold">Riwayat</h3>
      <ul className="divide-y">
        {tugas.riwayat.map((r, i) => <li key={r.waktu + "-" + i} className="grid gap-0.5 py-2">
          <span className="font-medium">
            {r.aksi}{r.keputusan ? " · " + r.keputusan : ""}
            {r.aksi === "Koreksi" && r.laporan_lama && typeof r.laporan_lama.status_akhir === "string"
              ? " · " + r.laporan_lama.status_akhir : ""}
          </span>
          <span className="text-muted-foreground">
            {r.nama_pelaku ?? "Pengguna"}{r.peran_pelaku ? " (" + labelPeranLogistik(r.peran_pelaku) + ")" : ""} · {waktuWibLogistik.format(new Date(r.waktu))}
          </span>
          {r.aksi === "Koreksi" && r.laporan_lama && typeof r.laporan_lama.alasan_koreksi === "string" &&
            <span className="wrap-anywhere">{r.laporan_lama.alasan_koreksi}</span>}
          {r.aksi === "Tutup percobaan" && r.laporan_lama && typeof r.laporan_lama.penutup === "string" &&
            <span className="wrap-anywhere">{r.laporan_lama.penutup}</span>}
        </li>)}
      </ul>
    </section>}
  </PopupLogistik>;
}

export function PopupTugas({ tugas, mode, data, pantau, fokus, ubahMode, tutup, selesai }: {
  tugas: TugasAmbil;
  mode: ModeTugas;
  data: DaftarPengantaran;
  pantau: boolean;
  fokus?: HTMLElement | null;
  ubahMode: (mode: ModeTugas) => void;
  tutup: () => void;
  selesai: (pesan: string) => void;
}) {
  if (mode === "ambil" || mode === "gagal") {
    return <PopupLapor tugas={tugas} akunId={data.akun_id} hariIni={data.hari_ini} awal={mode} tutup={tutup} fokus={fokus} selesai={selesai} />;
  }
  if (mode === "serah") {
    return <PopupSerah tugas={tugas} akunId={data.akun_id} tutup={tutup} fokus={fokus} selesai={selesai} />;
  }
  if (mode === "konfirmasi") {
    return <PopupKonfirmasi tugas={tugas} akunId={data.akun_id} tutup={tutup} fokus={fokus} selesai={selesai} />;
  }
  if (mode === "koreksi") {
    return <PopupKoreksi tugas={tugas} tutup={tutup} fokus={fokus} selesai={selesai} />;
  }
  if (mode === "batal") {
    return <PopupBatal tugas={tugas} tutup={tutup} fokus={fokus} selesai={selesai} />;
  }
  return <PopupRincian tugas={tugas} data={data} pantau={pantau} ubahMode={ubahMode} tutup={tutup} fokus={fokus} />;
}
