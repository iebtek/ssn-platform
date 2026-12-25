export type TitikOutlet = { lintang: number; bujur: number };
export type StatusOutlet = "Buka" | "Tutup" | "Belum lengkap";
export type SyaratStatusOutlet = {
  aktif: boolean;
  lokasi_terisi: boolean;
  jam_terisi: boolean;
  wallet_terisi: boolean;
};

export function statusOutlet(outlet: SyaratStatusOutlet): StatusOutlet {
  if (!outlet.lokasi_terisi || !outlet.jam_terisi || !outlet.wallet_terisi) return "Belum lengkap";
  return outlet.aktif ? "Buka" : "Tutup";
}

export function labelOutlet(kode: string, nama: string): string {
  return [kode.trim(), nama.trim()].filter(Boolean).join(" ");
}

export function koordinatOutlet(titik: TitikOutlet | null): string {
  return titik ? `${titik.lintang},${titik.bujur}` : "";
}

export function tautanPetaOutlet(titik: TitikOutlet | null): string {
  return titik ? `https://www.google.com/maps?q=${koordinatOutlet(titik)}` : "";
}

export function bacaTitikOutlet(teks: string): TitikOutlet | null {
  try {
    const url = new URL(teks.trim());
    if (!/^https?:$/.test(url.protocol)) return null;
    if (!/^(?:(?:www|maps)\.)?google\.(?:com|co\.id)$/.test(url.hostname)) return null;
    const jalur = decodeURIComponent(url.pathname);
    // Titik tempat (!3d!4d) lebih spesifik daripada pusat tampilan peta (@).
    const pasangan =
      jalur.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)(?=[!/?]|$)/) ??
      url.searchParams.get("q")?.trim().match(/^(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)$/) ??
      url.searchParams.get("ll")?.trim().match(/^(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)$/) ??
      jalur.match(/@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)(?=[,/!]|$)/);
    if (!pasangan) return null;
    const lintang = Number(pasangan[1]);
    const bujur = Number(pasangan[2]);
    if (!Number.isFinite(lintang) || !Number.isFinite(bujur)) return null;
    return Math.abs(lintang) <= 90 && Math.abs(bujur) <= 180 ? { lintang, bujur } : null;
  } catch {
    return null;
  }
}
