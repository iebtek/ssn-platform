"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { db, galatKoneksiCK, LoginBelumDisiapkan, type Peran } from "@ssn/db";
import Link from "next/link";
import { alamatAmbilBarangLama, alamatCheckPoint, alamatCheckPointLama, alamatKompensasiFinanceLama, alamatLaporanPembayaranLama, alamatPembayaranSupplier, alamatPengantaranBarang, areaPeran, centralKitchen, headOffice, menuItems, menuPath, outlet, workspaceAwal, workspaces, type Workspace } from "../gaya/workspaces";
import { WorkspaceShell } from "../_kerangka/workspace-shell";
import { WorkspaceShell as KerangkaPrototipe } from "../gaya/workspace-shell";
import { alamatLayarProduksi } from "../central-kitchen/log-produksi/alamat";
import { GalatMuat } from "../central-kitchen/_bersama/muat";
import { rpcHrd } from "../head-office/data-karyawan/data";
import { komunikasi } from "../_hrd/komunikasi-data";

import { idSesi, pantauAktivitas } from "./aktivitas-sesi";
import { AksesContext, tujuan, tujuanDaftar, type Akses } from "./sesi";
const alamatPendaftar = "/masuk/pendaftar/";

function areaHalaman(areas: Workspace[], pathname: string) {
  const path = pathname.endsWith("/") ? pathname : pathname + "/";
  if (path === alamatLayarProduksi) return areas.find((a) => a.slug === centralKitchen.slug);
  if (path === "/gaya/" || path === "/gaya/b/") return areas.find((a) => a.slug === centralKitchen.slug);
  if (path === "/outlet/pengumuman/") return areas.find((a) => a.slug === outlet.slug);
  if (path === "/head-office/pengguna/") {
    const kantor = areas.find((a) => a.slug === headOffice.slug);
    return kantor && menuItems(kantor).some((i) => i.path === "/head-office/data-karyawan/") ? kantor : undefined;
  }
  const menu = path === "/head-office/sumber-dokumen/" ? "/head-office/dokumen/"
    : path === alamatCheckPointLama ? alamatCheckPoint
      : path === alamatAmbilBarangLama ? alamatPengantaranBarang
      : path === alamatLaporanPembayaranLama ? alamatPembayaranSupplier
        : path === alamatKompensasiFinanceLama ? "/head-office/transfer-karyawan/" : path;
  return areas.find((a) => menuPath(a, a.home) === menu || menuItems(a).some((i) => i.path === menu));
}

// Kenali semua rute statis, lalu periksa izin memakai area akun yang aktif.
const semuaArea = workspaces;
type AksesPintu = Akses | { status: "galat-periksa" };

function galatSementara(error: unknown) {
  if (!(error instanceof Error)) return false;
  return error.name === "AuthRetryableFetchError" ||
    error.name === "AbortError" ||
    error.name === "TimeoutError" ||
    error.message === galatKoneksiCK ||
    ("status" in error && typeof error.status === "number" && error.status >= 500 && error.status < 600);
}

function kembali(peran: Peran, teamOutlet: boolean, bolehKompensasi: boolean) {
  const areas = areaPeran(peran, teamOutlet, bolehKompensasi);
  const pertama = workspaceAwal(areas, peran);
  let href = menuPath(pertama, pertama.home);
  const path = sessionStorage.getItem(tujuan);
  sessionStorage.removeItem(tujuan);
  sessionStorage.removeItem(tujuanDaftar);
  if (path?.startsWith("/") && URL.canParse(path, location.origin)) {
    const url = new URL(path, location.origin);
    if (url.origin === location.origin && areaHalaman(areas, url.pathname)) href = url.href;
  }
  location.replace(href);
}

export function Pintu({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/privasi/" || pathname === "/privasi") return children;
  return <PintuSesi pathname={pathname}>{children}</PintuSesi>;
}

function PintuSesi({ children, pathname }: { children: ReactNode; pathname: string }) {
  const login = pathname === "/masuk/" || pathname === "/masuk";
  const layarPendaftar = pathname === alamatPendaftar || pathname + "/" === alamatPendaftar;
  const layarProduksi = pathname === alamatLayarProduksi || pathname + "/" === alamatLayarProduksi;
  const dikenal = areaHalaman(semuaArea, pathname);
  const hilang = !login && !layarPendaftar && pathname !== "/" && !dikenal;
  const publikTanpaAkar = hilang;
  const publik = pathname === "/" || publikTanpaAkar;
  const [akses, setAkses] = useState<AksesPintu>({ status: "memeriksa" });
  const statusTerakhir = useRef<AksesPintu["status"]>("memeriksa");
  const cobaLagi = useRef<(() => void) | null>(null);
  const layarDibuka = useRef<(() => void) | null>(null);
  const [pengguna, setPengguna] = useState<string | null>(null);
  const [lokasi, setLokasi] = useState<{ pengguna: string; kode: string | null } | null>(null);
  const lokasiDiminta = useRef<string | null>(null);
  const areas = areaPeran(akses.status === "aktif" ? akses.peran : undefined, akses.status === "aktif" && akses.teamOutlet,
    akses.status === "aktif" && akses.bolehKompensasi);
  const pertama = workspaceAwal(areas, akses.status === "aktif" ? akses.peran : undefined);
  const awal = menuPath(pertama, pertama.home);
  const perluLokasi = akses.status === "aktif" && akses.teamOutlet && !login && !layarPendaftar && !hilang &&
    pathname !== "/" && (areaHalaman(areas, pathname) ?? pertama).slug === outlet.slug ? pengguna : null;

  useEffect(() => {
    if (!perluLokasi || lokasiDiminta.current === perluLokasi) return;
    lokasiDiminta.current = perluLokasi;
    void komunikasi<{ outlet_id: string } | null>("hrd_data_diri")
      .then((data) => data?.outlet_id ?? null, () => null)
      .then((kode) => {
        if (lokasiDiminta.current === perluLokasi) setLokasi({ pengguna: perluLokasi, kode });
      });
  }, [perluLokasi]);

  const lokasiKaryawan = lokasi?.pengguna === pengguna ? lokasi?.kode : undefined;
  const nilaiAkses = useMemo(
    () => akses.status === "aktif"
      ? { ...akses, lokasiKaryawan: akses.teamOutlet ? lokasiKaryawan : null }
      : akses as Akses,
    [akses, lokasiKaryawan],
  );

  useEffect(() => {
    // Dokumen 404 statis juga memuat pintu ini. Pertahankan hasil OAuth sampai SDK membacanya.
    if (location.pathname !== "/masuk/" && /^\/+masuk(?:\/|,|%2c)*$/i.test(location.pathname)) {
      location.replace("/masuk/" + location.search + location.hash);
      return;
    }
    let alive = true;
    let unsubscribe: (() => void) | undefined;
    const params = [new URLSearchParams(location.search), new URLSearchParams(location.hash.slice(1))];
    const error = params.find((p) => p.has("error") || p.has("error_description") || p.has("error_code"));
    const message = error?.get("error_description") ?? "";
    const callbackStatus = message.includes("BELUM_DIUNDANG")
      ? "belum"
      : message.includes("AKSES_DICABUT")
        ? "dicabut"
        : "gagal";
    if (error && !login && !hilang) {
      location.replace(
        "/masuk/?error=access_denied&error_description=" +
          (callbackStatus === "belum"
            ? "BELUM_DIUNDANG"
            : callbackStatus === "dicabut"
              ? "AKSES_DICABUT"
              : "GAGAL"),
      );
      return;
    }
    // Simpan hanya kategori galat selama halaman hidup, termasuk saat efek React dijalankan ulang.
    if (error && !hilang) history.replaceState({ ...history.state, ssnMasuk: callbackStatus }, "", location.pathname);
    const saved = history.state?.ssnMasuk;
    const callback = saved === "belum" || saved === "dicabut" || saved === "gagal" ? saved : null;
    const berakhir = login && params[0].get("sesi") === "berakhir";
    const aktivitas = pantauAktivitas();
    let sesiDipantau: string | null = null;
    let checking = false;
    let mengakhiri = false;
    function tampilkan(berikutnya: AksesPintu) {
      statusTerakhir.current = berikutnya.status;
      setAkses(berikutnya);
    }
    function keMasuk() {
      if (layarProduksi) {
        tampilkan({ status: "masuk" });
        return;
      }
      alive = false;
      sessionStorage.setItem(tujuan, location.pathname + location.search + location.hash);
      location.replace("/masuk/");
    }
    async function akhiriSesi(sudahDiperiksa = false) {
      if (!alive || mengakhiri) return;
      mengakhiri = true;
      try {
        const auth = db().auth;
        if (!sudahDiperiksa) {
          const lama = sesiDipantau;
          const { data } = await auth.getSession();
          if (!alive || lama !== sesiDipantau) return;
          if (data.session && idSesi(data.session.access_token) !== lama) {
            void periksa(true);
            return;
          }
          if (!aktivitas.cek()) return;
        }
        alive = false;
        aktivitas.berhenti();
        tampilkan({ status: "memeriksa" });
        // Supabase meneruskan SIGNED_OUT ke tab lain yang memakai sesi yang sama.
        await auth.signOut({ scope: "local" });
      } catch {
        // Waktu lama tetap mencegah sesi dibuka bila penyimpanan sesi belum terhapus.
        if (alive) return;
      } finally {
        mengakhiri = false;
      }
      if (berakhir || layarProduksi) tampilkan({ status: "sesi-berakhir" });
      else location.replace("/masuk/?sesi=berakhir");
    }
    async function periksa(bolehLewatiGalat = false) {
      if (!alive || checking || (!bolehLewatiGalat && statusTerakhir.current === "galat-periksa")) return;
      checking = true;
      try {
        const client = db();
        const { data, error: sessionError } = await client.auth.getSession();
        if (!alive) return;
        if (sessionError) throw sessionError;
        if (!data.session || callback) {
          sesiDipantau = null;
          aktivitas.berhenti();
          if (publik && !callback) {
            tampilkan({ status: "masuk" });
          } else if (!login) {
            keMasuk();
          } else {
            tampilkan({ status: callback ?? (berakhir ? "sesi-berakhir" : "masuk") });
          }
          return;
        }
        const sesi = idSesi(data.session.access_token);
        if (sesi !== sesiDipantau) {
          sesiDipantau = sesi;
          aktivitas.berhenti();
          if (sesi && aktivitas.mulai(sesi)) {
            await akhiriSesi(true);
            return;
          }
        }
        const { data: peran, error: roleError, status } = await client.rpc("peran_saya");
        if (!alive) return;
        if (roleError) {
          // PostgREST memakai status 0 ketika fetch gagal sebelum ada respons HTTP.
          if (status === 0 || (status >= 500 && status < 600)) {
            throw new Error(galatKoneksiCK, { cause: roleError });
          }
          throw roleError;
        }
        if (!peran) {
          const pendaftar = await rpcHrd("hrd_status_pendaftar");
          if (!alive) return;
          if (pendaftar.error && (pendaftar.status === 0 || pendaftar.status >= 500)) {
            throw new Error(galatKoneksiCK, { cause: pendaftar.error });
          }
          if (pendaftar.data) {
            if (layarPendaftar) tampilkan({ status: "pendaftar" });
            else {
              const daftar = sessionStorage.getItem(tujuanDaftar);
              sessionStorage.removeItem(tujuanDaftar);
              alive = false;
              location.replace(alamatPendaftar + (daftar ? "?daftar=baru" : ""));
            }
          } else {
            // SIGNED_OUT dan fokus tidak boleh menimpa pengalihan yang membawa alasan pencabutan.
            alive = false;
            aktivitas.berhenti();
            try {
              await client.auth.signOut({ scope: "local" });
            } finally {
              if (hilang) tampilkan({ status: "masuk" });
              else if (!login) location.replace("/masuk/?error=access_denied&error_description=AKSES_DICABUT");
              else tampilkan({ status: "dicabut" });
            }
          }
        } else {
          const tim = await client.rpc("hrd_team_outlet");
          if (!alive) return;
          if (tim.error && (tim.status === 0 || tim.status >= 500)) {
            throw new Error(galatKoneksiCK, { cause: tim.error });
          }
          const teamOutlet = tim.data === true;
          let bolehKompensasi = false;
          if (teamOutlet) {
            const kompensasi = await client.rpc("hrd_boleh_ajukan_kompensasi");
            if (!alive) return;
            if (kompensasi.error && (kompensasi.status === 0 || kompensasi.status >= 500)) {
              throw new Error(galatKoneksiCK, { cause: kompensasi.error });
            }
            bolehKompensasi = !kompensasi.error && kompensasi.data === true;
          }
          if (login || layarPendaftar) {
            alive = false;
            kembali(peran, teamOutlet, bolehKompensasi);
          } else {
            setPengguna(data.session.user.id);
            tampilkan({ status: "aktif", nama: data.session.user.user_metadata.full_name || "Pengguna", peran, teamOutlet, bolehKompensasi });
          }
        }
      } catch (error) {
        if (!alive) return;
        if (login && callback) {
          tampilkan({ status: callback });
        } else if (galatSementara(error)) {
          if (statusTerakhir.current !== "aktif" && statusTerakhir.current !== "galat-periksa") {
            tampilkan({ status: "galat-periksa" });
          }
        } else if (login) {
          tampilkan({ status: error instanceof LoginBelumDisiapkan ? "konfigurasi" : "gagal" });
        } else if (publikTanpaAkar) {
          tampilkan({ status: "masuk" });
        } else {
          keMasuk();
        }
      } finally {
        checking = false;
      }
    }
    // Setelah galat awal, fokus dan interval tidak boleh menutup layar sebelum tombol diklik.
    cobaLagi.current = () => { void periksa(true); };
    try {
      const { data } = db().auth.onAuthStateChange((event) => {
        if (event === "INITIAL_SESSION") return; // Sudah diperiksa saat efek dimulai.
        // Tunggu callback Auth melepas kunci sesi sebelum meminta peran.
        setTimeout(() => {
          void periksa(event === "SIGNED_OUT");
        }, 0);
      });
      unsubscribe = () => data.subscription.unsubscribe();
    } catch {
      /* periksa menampilkan kesalahan konfigurasi */
    }
    void periksa(true);
    const catat = () => { if (alive && aktivitas.catat()) void akhiriSesi(); };
    layarDibuka.current = () => { if (alive && aktivitas.catat(true)) void akhiriSesi(); };
    const refresh = () => {
      if (document.hidden) {
        aktivitas.simpan();
        return;
      }
      layarDibuka.current?.();
      void periksa();
    };
    // Gulir otomatis monitor tidak memperpanjang sesi tanpa operator.
    const kegiatan = ["pointerdown", "keydown", "input", layarProduksi ? "wheel" : "scroll"] as const;
    for (const event of kegiatan) window.addEventListener(event, catat, { capture: true, passive: true });
    window.addEventListener("focus", refresh);
    window.addEventListener("pagehide", aktivitas.simpan);
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    const timer = window.setInterval(() => {
      if (!alive) return;
      if (aktivitas.cek()) void akhiriSesi();
      else if (!document.hidden) void periksa();
    }, 60_000);
    return () => {
      alive = false;
      cobaLagi.current = null;
      layarDibuka.current = null;
      aktivitas.simpan();
      for (const event of kegiatan) window.removeEventListener(event, catat, true);
      window.removeEventListener("pagehide", aktivitas.simpan);
      window.removeEventListener("pageshow", refresh);
      unsubscribe?.();
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [login, publik, publikTanpaAkar, hilang, layarProduksi, layarPendaftar]);

  useEffect(() => {
    layarDibuka.current?.();
  }, [pathname]);

  let content: ReactNode = (
    <main aria-label="Memeriksa sesi" aria-busy="true" className="min-h-dvh animate-pulse bg-muted/30" />
  );
  if (login && akses.status !== "aktif" && akses.status !== "memeriksa") content = children;
  useEffect(() => {
    if (pathname === "/" && (akses.status === "aktif" || akses.status === "masuk")) location.replace(akses.status === "aktif" ? awal : "/masuk/");
  }, [pathname, akses.status, awal]);
  if (akses.status === "galat-periksa") {
    return (
      <main className="grid min-h-dvh place-items-center bg-background p-4">
        <section className="w-full max-w-lg space-y-4">
          <h1 className="text-2xl font-semibold">Akses belum berhasil diperiksa</h1>
          <GalatMuat galat={galatKoneksiCK} coba={() => cobaLagi.current?.()} />
        </section>
      </main>
    );
  }
  if (layarProduksi && (akses.status === "masuk" || akses.status === "sesi-berakhir" ||
    (akses.status === "aktif" && areaHalaman(areas, pathname)))) {
    return <AksesContext.Provider value={nilaiAkses}>{children}</AksesContext.Provider>;
  }
  if (layarPendaftar && akses.status === "pendaftar") {
    return <AksesContext.Provider value={akses}>{children}</AksesContext.Provider>;
  }
  if (!login && pathname !== "/" && (akses.status === "aktif" || (publik && akses.status === "masuk"))) {
    const area = areaHalaman(areas, pathname);
    const Kerangka = /^\/gaya(?:\/|$)/.test(pathname) ? KerangkaPrototipe : WorkspaceShell;
    content = hilang ? (
      <main className="grid min-h-dvh place-content-center gap-3 bg-background p-4 text-center">
        <p className="text-sm text-muted-foreground">404</p>
        <h1 className="text-2xl font-semibold">Halaman tidak ditemukan</h1>
        <Link href={awal} className="underline">
          Kembali ke {pertama.name}
        </Link>
      </main>
    ) : (
      <Kerangka space={area ?? pertama} areas={areas}>
        {area ? (
          children
        ) : (
          <section className="space-y-3">
            <h1 className="text-2xl font-semibold">Halaman ini bukan untuk peranmu</h1>
            <Link href={awal} className="underline">
              Kembali ke {pertama.name}
            </Link>
          </section>
        )}
      </Kerangka>
    );
  }
  return <AksesContext.Provider value={nilaiAkses}>{content}</AksesContext.Provider>;
}
