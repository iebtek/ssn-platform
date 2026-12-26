"use client";

import { useRef, useState, type FormEvent } from "react";
import { ExternalLink } from "lucide-react";
import {
  bacaTitikOutlet,
  koordinatOutlet,
  labelOutlet,
  parseNonNegativeNumber,
  statusOutlet,
  tautanPetaOutlet,
  type StatusOutlet,
  type TitikOutlet,
} from "@ssn/domain";
import { labelPeran } from "@ssn/domain/peran";
import { Button } from "@ssn/ui/components/button";
import { Card } from "../../gaya/b/_ui/card";
import { Input } from "../../gaya/b/_ui/input";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Isian, KembaliInduk, PesanInduk, PilihInduk } from "../../central-kitchen/_bersama/induk";
import { kartuIsian, latarIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { DialogKonfirmasi, useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { Status as StatusBadge } from "../../central-kitchen/_bersama/status";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { KepalaDetail } from "../../central-kitchen/_bersama/kepala-detail";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { useJejakDetail } from "../../_kerangka/workspace-shell";
import type { DataOutlet, MuatanSimpanOutlet, RiwayatOutlet } from "../_bersama/data-outlet";

const grid = "grid min-w-0 items-start gap-4 sm:grid-cols-3";
const judul = "text-base font-semibold";
const catatan = "text-sm text-muted-foreground";
const kartu = `${kartuIsian} min-w-0 gap-4`;
const centang = "flex items-center gap-2 text-sm";
const kontak = [
  ["telepon", "Telepon", "tel"],
  ["whatsapp", "WhatsApp", "tel"],
  ["email", "Email", "email"],
] as const;
const formatWaktuRiwayat = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export const outletBaru: DataOutlet = {
  kode: "",
  nama: "",
  aktif: false,
  status: "Belum lengkap",
  telepon: "",
  whatsapp: "",
  email: "",
  provinsi: "",
  kota: "",
  alamat: "",
  lintang: null,
  bujur: null,
  radius_meter: 100,
  lokasi_terisi: false,
  jam_terisi: false,
  wallet_terisi: false,
  karyawan_aktif: 0,
  dipakai: false,
  riwayat: [],
};

export const varianStatusOutlet = {
  Buka: "Aktif",
  Tutup: "Nonaktif",
  "Belum lengkap": "Menunggu",
} as const;

export function BadgeStatusOutlet({ status }: { status: StatusOutlet }) {
  return <StatusBadge nilai={status} varian={varianStatusOutlet[status]} />;
}

function ringkasNilai(data: Record<string, unknown> | null) {
  if (!data) return null;
  const lintang = typeof data.lintang === "number" ? data.lintang : null;
  const bujur = typeof data.bujur === "number" ? data.bujur : null;
  const titik = lintang !== null && bujur !== null ? `${lintang},${bujur}` : "";
  return {
    Kode: String(data.kode ?? ""),
    Nama: String(data.nama ?? ""),
    Status: String(data.status ?? ""),
    Telepon: String(data.telepon ?? ""),
    WhatsApp: String(data.whatsapp ?? ""),
    Email: String(data.email ?? ""),
    Provinsi: String(data.provinsi ?? ""),
    Kota: String(data.kota ?? ""),
    Alamat: String(data.alamat ?? ""),
    Titik: titik,
    Radius: `${data.radius_meter ?? 100} m`,
    "Jam kerja": data.jam_terisi ? "Terisi" : "Belum",
    "Akun Wallet": data.wallet_terisi ? "Terisi" : "Belum",
  };
}

function barisPerubahan(riwayat: RiwayatOutlet) {
  const lama = ringkasNilai(riwayat.sebelum);
  const baru = ringkasNilai(riwayat.sesudah);
  if (!baru) return ["Outlet dihapus"];
  const kunci = Object.keys(baru) as (keyof typeof baru)[];
  if (!lama) {
    return kunci
      .filter((k) => k === "Status" || (baru[k] && k !== "Radius" && k !== "Jam kerja" && k !== "Akun Wallet"))
      .map((k) => `${k} dari belum terdaftar menjadi ${baru[k] || "kosong"}`);
  }
  return kunci
    .filter((k) => lama[k] !== baru[k])
    .map((k) => `${k} dari ${lama[k] || "kosong"} menjadi ${baru[k] || "kosong"}`);
}

export function FormOutlet({
  awal,
  daftar,
  sibuk,
  galatServer,
  simpan,
  kembali,
  hapus,
}: {
  awal: DataOutlet;
  daftar: DataOutlet[];
  sibuk: boolean;
  galatServer: string;
  simpan: (muatan: MuatanSimpanOutlet) => void | Promise<void>;
  kembali: () => void;
  hapus: (outlet: DataOutlet) => void;
}) {
  const titikAwal: TitikOutlet | null =
    awal.lintang !== null && awal.bujur !== null ? { lintang: awal.lintang, bujur: awal.bujur } : null;
  const tautanAwal = tautanPetaOutlet(titikAwal);

  const [kode, setKode] = useState(awal.kode);
  const [nama, setNama] = useState(awal.nama);
  const [statusPilih, setStatusPilih] = useState<"Buka" | "Tutup">(awal.aktif ? "Buka" : "Tutup");
  const [statusDiubah, setStatusDiubah] = useState(false);
  const [telepon, setTelepon] = useState(awal.telepon);
  const [whatsapp, setWhatsapp] = useState(awal.whatsapp);
  const [email, setEmail] = useState(awal.email);
  const [provinsi, setProvinsi] = useState(awal.provinsi);
  const [kota, setKota] = useState(awal.kota);
  const [alamat, setAlamat] = useState(awal.alamat);
  const [titik, setTitik] = useState<TitikOutlet | null>(titikAwal);
  const [radius, setRadius] = useState(String(awal.radius_meter || 100));
  const [tautan, setTautan] = useState(tautanAwal);
  const [terbaca, setTerbaca] = useState(tautanAwal);
  const [benar, setBenar] = useState(!!titikAwal);
  const [galat, setGalat] = useState("");
  const [galatLokasi, setGalatLokasi] = useState("");
  const [konfirmasi, setKonfirmasi] = useState<MuatanSimpanOutlet | null>(null);
  const { batal, dialog } = useBatalUbah();
  const form = useRef<HTMLFormElement>(null);

  const nilaiRadius = parseNonNegativeNumber(radius);
  const radiusSah = nilaiRadius !== undefined && Number.isInteger(nilaiRadius) && nilaiRadius > 0;
  const perluBaca = tautan.trim() !== terbaca;
  const lokasiSiap = !!titik && radiusSah && benar && !perluBaca;
  const statusDraft = statusOutlet({
    aktif: statusPilih === "Buka",
    lokasi_terisi: lokasiSiap,
    jam_terisi: awal.jam_terisi,
    wallet_terisi: awal.wallet_terisi,
  });
  const syarat = [
    ["Lokasi", lokasiSiap],
    ["Jam kerja", awal.jam_terisi],
    ["Akun Wallet", awal.wallet_terisi],
  ] as const;
  const kurang = syarat.filter(([, siap]) => !siap).map(([label]) => label.toLowerCase());
  const tutup = awal.aktif && statusDiubah && statusPilih === "Tutup";
  const titikBerubah = koordinatOutlet(titikAwal) !== koordinatOutlet(titik);
  const radiusBerubah = Number(awal.radius_meter || 100) !== nilaiRadius;
  const pindah = (!!titik && !titikAwal) || (!!titikAwal && (titikBerubah || radiusBerubah));

  const berubah =
    kode !== awal.kode ||
    nama !== awal.nama ||
    statusDiubah ||
    telepon !== awal.telepon ||
    whatsapp !== awal.whatsapp ||
    email !== awal.email ||
    provinsi !== awal.provinsi ||
    kota !== awal.kota ||
    alamat !== awal.alamat ||
    tautan !== tautanAwal ||
    benar !== !!titikAwal ||
    titikBerubah ||
    radius !== String(awal.radius_meter || 100);

  const keluar = () => batal(berubah, kembali);
  useJejakDetail(awal.kode ? `${awal.kode} · ${awal.nama}` : "Buat Outlet", keluar);

  function bacaTautan(teks: string) {
    const hasil = bacaTitikOutlet(teks);
    setGalat("");
    if (!hasil) {
      setGalatLokasi(
        "Titik tidak terbaca. Buka lokasi di Google Maps, lalu salin tautan panjang dari bilah alamat yang memuat koordinat. Titik sebelumnya tetap sama.",
      );
      return;
    }
    setTitik(hasil);
    setTautan(teks.trim());
    setTerbaca(teks.trim());
    setBenar(false);
    setGalatLokasi("");
  }

  function periksa(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sibuk) return;
    const kodeTrim = kode.trim();
    const namaTrim = nama.trim();
    const lain = daftar.filter((o) => o.kode !== awal.kode);
    function gagal(field: string, pesan: string) {
      if (field === "kode" || field === "nama" || field === "email") setGalat(pesan);
      else setGalatLokasi(pesan);
      const el = form.current?.elements.namedItem(field);
      if (el instanceof HTMLElement) {
        el.focus();
        el.scrollIntoView({ block: "center" });
      }
    }
    setGalat("");
    setGalatLokasi("");
    if (!kodeTrim) return gagal("kode", "Kode outlet wajib diisi.");
    if (kodeTrim.toLowerCase() === "semua") return gagal("kode", 'Kode "semua" tidak bisa dipakai.');
    if (kodeTrim === "00" || kodeTrim === "HO") return gagal("kode", "Kode 00 dan HO tidak bisa dipakai di Daftar Outlet.");
    if (!namaTrim) return gagal("nama", "Nama outlet wajib diisi.");
    if (lain.some((o) => o.kode.toLowerCase() === kodeTrim.toLowerCase())) {
      return gagal("kode", "Kode sudah dipakai outlet lain. Gunakan kode lain.");
    }
    if (lain.some((o) => o.nama.toLowerCase() === namaTrim.toLowerCase())) {
      return gagal("nama", "Nama sudah dipakai outlet lain. Gunakan nama lain.");
    }
    if (email.trim() && form.current?.querySelector("input[type=email]:invalid")) {
      return gagal("email", "Periksa format email outlet.");
    }
    if (perluBaca) return gagal("tautan", "Pilih Baca titik untuk memeriksa tautan atau batalkan perubahan tautan.");
    if (titik && !benar) return gagal("benar", "Periksa koordinat lalu centang Titik sudah benar.");
    if (!radiusSah) return gagal("radius", "Isi radius bilangan bulat lebih dari 0 meter.");
    if (statusDiubah && statusPilih === "Buka" && kurang.length > 0 && !awal.aktif) {
      return gagal("tautan", "Lengkapi data sebelum memilih Buka.");
    }
    if (statusDiubah && statusPilih === "Tutup" && !awal.aktif && kurang.length > 0) {
      return gagal("tautan", "Outlet yang belum lengkap dan belum pernah Buka tidak bisa ditutup.");
    }

    const muatan: MuatanSimpanOutlet = {
      ...(awal.kode ? { id_lama: awal.kode } : {}),
      kode: kodeTrim,
      nama: namaTrim,
      ...(statusDiubah ? { status: statusPilih } : {}),
      telepon: telepon.trim(),
      whatsapp: whatsapp.trim(),
      email: email.trim(),
      provinsi: provinsi.trim(),
      kota: kota.trim(),
      alamat: alamat.trim(),
      ...(titik ? { titik } : {}),
      radius_meter: nilaiRadius,
    };
    if (tutup || pindah) setKonfirmasi(muatan);
    else void simpan(muatan);
  }

  const nilaiKontak = { telepon, whatsapp, email };
  const ubahKontak = {
    telepon: (v: string) => setTelepon(v),
    whatsapp: (v: string) => setWhatsapp(v),
    email: (v: string) => setEmail(v),
  };
  const pesanGalatAtas = galat || galatServer;

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
      <KepalaDetail
        judul="Daftar Outlet"
        statusTambahan={<BadgeStatusOutlet status={statusDraft} />}
        identitas={awal.kode ? labelOutlet(awal.kode, awal.nama) : undefined}
        kembali={<KembaliInduk judul="Daftar Outlet" href="/outlet/daftar-outlet/" kembali={keluar} />}
      />
      <form ref={form} noValidate autoComplete="off" onSubmit={periksa} className="flex min-w-0 flex-1 flex-col gap-4">
        <Card className={kartu}>
          <h2 className={judul}>Data outlet</h2>
          {pesanGalatAtas && <PesanInduk gagal>{pesanGalatAtas}</PesanInduk>}
          <div className={grid}>
            <div className="min-w-0 space-y-1.5">
              <Isian label="Kode">
                <Input
                  name="kode"
                  required
                  disabled={awal.dipakai || sibuk}
                  value={kode}
                  onChange={(e) => {
                    setKode(e.target.value);
                    setGalat("");
                  }}
                />
              </Isian>
              {awal.dipakai && <p className={catatan}>Kode terkunci karena outlet sudah dipakai.</p>}
            </div>
            <Isian label="Nama outlet">
              <Input
                name="nama"
                required
                disabled={sibuk}
                value={nama}
                onChange={(e) => {
                  setNama(e.target.value);
                  setGalat("");
                }}
              />
            </Isian>
            <div className="min-w-0 space-y-1.5">
              {!awal.aktif && kurang.length > 0 ? (
                <div className="min-w-0 space-y-1.5">
                  <p className="text-sm font-medium leading-none">Status</p>
                  <div className="flex h-9 items-center">
                    <BadgeStatusOutlet status={statusDraft} />
                  </div>
                </div>
              ) : (
                <Isian label="Status">
                  <PilihInduk
                    name="status"
                    label="Status"
                    disabled={sibuk}
                    className={latarIsian}
                    value={statusPilih}
                    opsi={[
                      { label: "Buka", value: "Buka", disabled: !awal.aktif && kurang.length > 0 },
                      { label: "Tutup", value: "Tutup" },
                    ]}
                    ubah={(v) => {
                      if (v !== "Buka" && v !== "Tutup") return;
                      setStatusPilih(v);
                      setStatusDiubah(true);
                      setGalat("");
                    }}
                  />
                </Isian>
              )}
              {kurang.length > 0 && <p className={catatan}>Lengkapi {kurang.join(", ")} agar bisa memilih Buka.</p>}
            </div>
          </div>
        </Card>

        <Card className={kartu}>
          <h2 className={judul}>Kontak dan alamat</h2>
          <div className={grid}>
            {kontak.map(([k, label, type]) => (
              <Isian key={k} label={label}>
                <Input
                  name={k}
                  type={type}
                  disabled={sibuk}
                  value={nilaiKontak[k]}
                  onChange={(e) => {
                    ubahKontak[k](e.target.value);
                    setGalat("");
                  }}
                />
              </Isian>
            ))}
          </div>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            <Isian label="Provinsi">
              <Input name="provinsi" disabled={sibuk} value={provinsi} onChange={(e) => setProvinsi(e.target.value)} />
            </Isian>
            <Isian label="Kota">
              <Input name="kota" disabled={sibuk} value={kota} onChange={(e) => setKota(e.target.value)} />
            </Isian>
          </div>
          <Isian label="Alamat lengkap">
            <Textarea placeholder="Contoh: Jalan utama nomor 10…"
              name="alamat"
              rows={2}
              disabled={sibuk}
              className={latarIsian}
              value={alamat}
              onChange={(e) => setAlamat(e.target.value)}
            />
          </Isian>
        </Card>

        <Card className={kartu}>
          <h2 className={judul}>Lokasi untuk absen dan CheckPoint</h2>
          <div className={grid}>
            <div className="flex min-w-0 flex-wrap items-end gap-2 sm:col-span-2">
              <div className="min-w-0 flex-1">
                <Isian label="Tautan Google Maps">
                  <Input
                    name="tautan"
                    type="url"
                    disabled={sibuk}
                    placeholder="Tempel tautan panjang"
                    value={tautan}
                    onChange={(e) => {
                      setTautan(e.target.value);
                      setGalat("");
                      setGalatLokasi("");
                    }}
                  />
                </Isian>
              </div>
              <Button type="button" variant="outline" size="sm" disabled={sibuk} onClick={() => bacaTautan(tautan)}>
                Baca titik
              </Button>
            </div>
            <Isian label="Radius (meter)">
              <InputAngka
                name="radius"
                desimal={0}
                disabled={sibuk}
                className={latarIsian}
                value={radius}
                ubah={(nilai) => {
                  setRadius(nilai);
                  setGalatLokasi("");
                }}
              />
            </Isian>
          </div>
          {galatLokasi && <PesanInduk gagal>{galatLokasi}</PesanInduk>}
          {perluBaca && (
            <button
              type="button"
              className="self-start text-sm underline underline-offset-4"
              onClick={() => {
                setTautan(terbaca);
                setGalatLokasi("");
              }}
            >
              Batalkan perubahan tautan
            </button>
          )}
          {titik && (
            <>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                <span>
                  Lintang <strong className="font-medium tabular-nums">{titik.lintang}</strong>
                </span>
                <span>
                  Bujur <strong className="font-medium tabular-nums">{titik.bujur}</strong>
                </span>
                <a
                  className="inline-flex items-center gap-1 underline underline-offset-4"
                  href={tautanPetaOutlet(titik)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Cek di Google Maps <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              </div>
              <label className={centang}>
                <input
                  type="checkbox"
                  name="benar"
                  className="size-4 accent-primary"
                  checked={benar}
                  disabled={perluBaca || sibuk}
                  onChange={(e) => {
                    setBenar(e.target.checked);
                    setGalatLokasi("");
                  }}
                />
                Titik sudah benar
              </label>
            </>
          )}
        </Card>

        <Card className={kartu}>
          <h2 className={judul}>Kelengkapan</h2>
          <div className="divide-y">
            {syarat.map(([label, siap]) => (
              <div key={label} className="flex items-center justify-between gap-2 py-2 text-sm first:pt-0 last:pb-0">
                {label}
                <StatusBadge nilai={siap ? "Terisi" : "Belum"} varian={siap ? "Aktif" : "Belum diisi"} />
              </div>
            ))}
          </div>
          <p className={catatan}>Isi lokasi di halaman ini. Jam kerja dan Akun Wallet diisi di menu masing-masing.</p>
        </Card>

        <Card className={kartu}>
          <h2 className={judul}>Riwayat perubahan</h2>
          {awal.riwayat.length > 0 ? (
            <div className="min-w-0 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Waktu</TableHead>
                    <TableHead>Oleh</TableHead>
                    <TableHead>Perubahan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {awal.riwayat.map((item) => {
                    const perubahan = barisPerubahan(item);
                    const oleh = item.pelaku_peran ? labelPeran[item.pelaku_peran] : "Pengelola";
                    return (
                      <TableRow key={item.id}>
                        <TableCell>{formatWaktuRiwayat.format(new Date(item.waktu))}</TableCell>
                        <TableCell>{oleh}</TableCell>
                        <TableCell>
                          {(perubahan.length ? perubahan : ["Perubahan tersimpan"]).map((teks, indeks) => (
                            <div key={indeks}>
                              <TeksSel bukaSaatDiketuk className="max-w-64 md:max-w-96">
                                {teks}
                              </TeksSel>
                            </div>
                          ))}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <p className={catatan}>Riwayat muncul setelah outlet disimpan.</p>
          )}
        </Card>

        <BilahAksi
          jenis="acuan"
          sekunder={[
            !!awal.kode && {
              aksi: "hapus",
              label: "Hapus",
              merusak: true,
              disabled: sibuk,
              jalankan: () => hapus(awal),
            },
            { aksi: "batal", label: "Batal", disabled: sibuk, jalankan: keluar },
          ]}
          utama={
            <TombolAksi type="submit" aksi="simpan" utama disabled={sibuk}>
              Simpan
            </TombolAksi>
          }
        />
      </form>
      {dialog}
      {konfirmasi && (
        <DialogKonfirmasi
          open
          judul={tutup ? `Tutup outlet ${awal.nama}?` : "Simpan perubahan lokasi?"}
          deskripsi={[
            tutup && "Outlet tidak bisa dipilih untuk dokumen baru. Riwayat tetap tersimpan.",
            tutup && `Ada ${awal.karyawan_aktif} karyawan aktif terdampak. Mereka langsung berstatus Nonaktif sementara dan tidak bisa absen (jadwal dan CheckPoint ikut berhenti). Sebaiknya lakukan Transfer karyawan lebih dulu.`,
            tutup && kurang.length > 0 && `Outlet ini belum lengkap (${kurang.join(", ")}) sehingga tidak bisa dibuka lagi sampai data tersebut dilengkapi.`,
            pindah && (titikAwal
              ? "Perubahan titik atau radius juga berlaku untuk absen dan CheckPoint di outlet ini."
              : "Titik atau radius lokasi juga berlaku untuk absen dan CheckPoint di outlet ini."),
          ]
            .filter(Boolean)
            .join(" ")}
          labelAksi={tutup ? "Ya, tutup" : "Ya, simpan"}
          tutup={() => setKonfirmasi(null)}
          fokusKembali={() => form.current?.querySelector<HTMLButtonElement>("[type=submit]")?.focus()}
          konfirmasi={() => {
            const kirim = konfirmasi;
            setKonfirmasi(null);
            void simpan(kirim);
          }}
        />
      )}
    </section>
  );
}
