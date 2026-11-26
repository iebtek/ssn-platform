import { expect, it } from "vitest";
import { normalisasiAlamat } from "./peran";

it("mencocokkan alamat undangan lengkap termasuk domain dan alias", () => {
  const domain = "kantor.example.test";
  expect(normalisasiAlamat(["  Divisi+CK", domain.toUpperCase() + "  "].join("@"))).toBe(
    ["divisi+ck", domain].join("@"),
  );
});
