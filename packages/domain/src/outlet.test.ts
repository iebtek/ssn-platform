import { describe, expect, it } from "vitest";
import {
  bacaTitikOutlet,
  koordinatOutlet,
  labelOutlet,
  statusOutlet,
  tautanPetaOutlet,
} from "#domain/outlet";

describe("outlet domain helpers", () => {
  it("menentukan status berdasarkan kelengkapan dan aktif", () => {
    expect(statusOutlet({ aktif: true, lokasi_terisi: true, jam_terisi: true, wallet_terisi: true })).toBe("Buka");
    expect(statusOutlet({ aktif: false, lokasi_terisi: true, jam_terisi: true, wallet_terisi: true })).toBe("Tutup");
    expect(statusOutlet({ aktif: true, lokasi_terisi: false, jam_terisi: true, wallet_terisi: true })).toBe("Belum lengkap");
    expect(statusOutlet({ aktif: false, lokasi_terisi: true, jam_terisi: false, wallet_terisi: true })).toBe("Belum lengkap");
    expect(statusOutlet({ aktif: true, lokasi_terisi: true, jam_terisi: true, wallet_terisi: false })).toBe("Belum lengkap");
  });

  it("memformat label, koordinat, dan tautan peta", () => {
    expect(labelOutlet("02", "Warujayeng")).toBe("02 Warujayeng");
    expect(koordinatOutlet(null)).toBe("");
    expect(tautanPetaOutlet(null)).toBe("");
    expect(koordinatOutlet({ lintang: -7.6174, bujur: 112.0206 })).toBe("-7.6174,112.0206");
    expect(tautanPetaOutlet({ lintang: -7.6174, bujur: 112.0206 })).toBe("https://www.google.com/maps?q=-7.6174,112.0206");
  });

  it("membaca titik Google Maps panjang dan mengutamakan !3d!4d", () => {
    expect(bacaTitikOutlet("https://www.google.com/maps/place/Contoh/@-7.6,112.0,17z/data=!3d-7.6174!4d112.0206"))
      .toEqual({ lintang: -7.6174, bujur: 112.0206 });
    expect(bacaTitikOutlet("https://www.google.co.id/maps?q=-7.65,111.89"))
      .toEqual({ lintang: -7.65, bujur: 111.89 });
    expect(bacaTitikOutlet("https://maps.google.com/?ll=-7.76,112.19"))
      .toEqual({ lintang: -7.76, bujur: 112.19 });
    expect(bacaTitikOutlet("https://www.google.com/maps/@-7.8322,112.0164,17z"))
      .toEqual({ lintang: -7.8322, bujur: 112.0164 });
  });

  it("menolak tautan pendek, domain asing, protokol lain, dan koordinat tidak sah", () => {
    expect(bacaTitikOutlet("https://maps.app.goo.gl/abc123")).toBeNull();
    expect(bacaTitikOutlet("https://example.com/maps/@-7.6,112.0,17z")).toBeNull();
    expect(bacaTitikOutlet("javascript:alert(1)")).toBeNull();
    expect(bacaTitikOutlet("https://www.google.com/maps/@95,112.0,17z")).toBeNull();
    expect(bacaTitikOutlet("https://www.google.com/maps/@-7.6,190,17z")).toBeNull();
    expect(bacaTitikOutlet("https://www.google.com/maps")).toBeNull();
    expect(bacaTitikOutlet("bukan url")).toBeNull();
  });
});
