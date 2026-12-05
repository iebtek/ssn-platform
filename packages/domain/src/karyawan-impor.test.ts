import { expect, test } from "vitest";
import { parseImporKaryawan, tanggalKaryawan } from "./karyawan-impor";

const judul = "\n\n\nID,Nama,Tampil di Web,Outlet saat ini,Jabatan,Email,Tgl keluar,Tgl tercatat di web\n";
const gmail = ["contoh.p15a", "gmail.com"].join("@");
test("Master_Karyawan membedakan calon undangan dan email bermasalah", () => {
  const { data, temuan, undangan } = parseImporKaryawan(judul + [
    'UJI-01,"Contoh, Teratai",Ya,03-Kaliombo,Staff,,31/02/2026,4 Des 2026',
    "UJI-02,Contoh Melati,Ya,04-Pare,Kasir," + gmail + ",,2026-12-04",
    "UJI-03,Contoh Mawar,Tidak,HO,SPV," + gmail.toUpperCase() + ",,",
    "UJI-04,Contoh Kamboja,Ya,05-Caruban,Wakil SPV," + ["contoh", "example.invalid"].join("@") + ",,",
    "UJI-05,Contoh Cendana,Ya,CK,Staff," + ["contoh.p15a.valid", "gmail.com"].join("@") + ",,",
  ].join("\r\n"));
  expect(data[0]).toMatchObject({ id: "UJI-01", nama_lengkap: "Contoh, Teratai", tanggal_tercatat: "2026-12-04", tanggal_keluar: null });
  expect(undangan).toBe(1);
  expect(temuan.map((t) => [t.baris,!!t.fatal])).toEqual([[5,true],[5,false],[6,false],[8,false]]);
});

test("ID ganda diblokir dan tanggal Sheet dinormalisasi", () => {
  const { temuan } = parseImporKaryawan(judul + "UJI-01,Contoh Mawar,Tidak,CK,Staff\nUJI-01,Contoh Melati,Tidak,CK,Staff");
  expect(temuan).toContainEqual({ baris: 6, pesan: "ID kosong atau ganda.", fatal: true });
  expect(tanggalKaryawan("46360")).toBe("2026-12-04");
  expect(tanggalKaryawan("4/12/26")).toBe("2026-12-04");
  expect(tanggalKaryawan("")).toBeNull();
  expect(() => parseImporKaryawan("Nama,ID\n")).toThrow(
    "Judul wajib Master_Karyawan hilang di baris ke-4: ID, Nama, Tampil di Web, Outlet saat ini, Jabatan, Email.",
  );
});

test("Kode lama Head Office masuk ke HO dan kode outlet asing tetap ditolak", () => {
  const { data, temuan } = parseImporKaryawan(judul + ["09", "HO-Head Office", "090-Head Office"]
    .map((outlet, i) => `UJI-${i},Contoh,Tidak,${outlet},Staff,,,`).join("\n"));
  expect(data.map((baris) => baris.outlet_id)).toEqual(["HO", "HO", ""]);
  expect(temuan).toEqual([{ baris: 7, pesan: "Outlet belum dikenali.", fatal: true }]);
});
