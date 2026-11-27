"use client";
import { useEffect, useState } from "react";
import { bolehLihatHarga } from "@ssn/db";
import { DaftarDokumen, FormDokumen } from "../_bersama/dokumen";
import { formatRupiah, Harga, JumlahSatuan, Pemilih } from "../_bersama/isian";
import { Button } from "@ssn/ui/components/button";

const tanggalAwal = "2026-11-27";
const bahan = [{ id: "tepung", nama: "Tepung contoh", sku: "P3A-G", satuan: "gram" }];
const suppliers = [{ id: "supplier", nama: "Pemasok contoh" }];
export default function Contoh() {
  const [form, buka] = useState(false);
  const [tanggal, ubahTanggal] = useState(tanggalAwal);
  const [status, ubahStatus] = useState("Draf");
  const [barang, pilihBarang] = useState("tepung");
  const [supplier, pilihSupplier] = useState("supplier");
  const [qty, ubahQty] = useState("2");
  const [unit, ubahUnit] = useState("pak");
  const [harga, izin] = useState(false);
  const [pesan, beriPesan] = useState<string[]>([]);
  useEffect(() => {
    let aktif = true;
    void bolehLihatHarga()
      .then((v) => {
        if (aktif) izin(v);
      })
      .catch(() => {});
    return () => {
      aktif = false;
    };
  }, []);
  if (!form)
    return (
      <DaftarDokumen
        judul="Contoh komponen CK"
        buat={() => buka(true)}
        status={["Draf", "Diterima", "Void"]}
        daftar={[{ id: "contoh", nomor: "FP-CONTOH", tanggal, status }]}
      />
    );
  return (
    <>
      <FormDokumen
        judul="Contoh faktur"
        tanggal={tanggal}
        ubahTanggal={ubahTanggal}
        nomor="FP-CONTOH"
        status={status}
        kepala={<Pemilih jenis="Supplier" pilihan={suppliers} nilai={supplier} pilih={pilihSupplier} />}
        ringkasan={<Harga boleh={harga}>Harga per pak · {formatRupiah(12000)}</Harga>}
        peringatan={pesan}
        simpan={
          status === "Draf"
            ? (draf) => {
                ubahStatus(draf ? "Draf" : "Diterima");
                beriPesan(["Perubahan contoh disimpan di layar ini."]);
              }
            : undefined
        }
        batalkan={
          status === "Diterima"
            ? (alasan) => {
                ubahStatus("Void");
                beriPesan([alasan]);
              }
            : undefined
        }
      >
        <Pemilih jenis="Bahan" pilihan={bahan} nilai={barang} pilih={pilihBarang} />
        <JumlahSatuan
          units={{ base: "gram", conversions: { pak: 500, dus: 5000 } }}
          jumlah={qty}
          satuan={unit}
          ubah={(q, u) => {
            ubahQty(q);
            ubahUnit(u);
          }}
        />
      </FormDokumen>
      <Button variant="outline" className="self-start" onClick={() => buka(false)}>
        Kembali ke daftar
      </Button>
    </>
  );
}
