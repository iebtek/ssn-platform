import assert from "node:assert/strict";
import { kerjakanWallet } from "../../supabase/functions/wallet-kirim/kirim.ts";
import { walletTiruan } from "./wallet-tiruan.mjs";

const kutip = (teks) => "'" + teks.replaceAll("'", "''") + "'";

export async function ujiAntreanWallet(sql, sqlApi, actor, supplier) {
  const mock = await walletTiruan();
  async function rpc(nama, data = nama === "fin_wallet_ambil" ? { versi_catatan: 2 } : {}) {
    const panggil = "public." + nama + "(" + kutip(JSON.stringify(data)) + "::jsonb)";
    const pilih = nama === "fin_wallet_selesai" ? panggil : "to_jsonb(" + panggil + ")";
    const hasil = await sqlApi("set role service_role; select " + pilih + ";");
    return hasil ? JSON.parse(hasil) : null;
  }
  async function kerjakan(tugas) {
    assert.ok(tugas, "Klaim Wallet harus tersedia");
    const { klaim, generasi } = tugas;
    const hasil = await kerjakanWallet(tugas, mock.alamat, () => rpc("fin_wallet_kuota", { klaim, generasi }));
    await rpc("fin_wallet_selesai", { klaim, generasi, ...hasil });
    return hasil.hasil;
  }
  async function sambungkan() {
    await sqlApi(`begin; set local role authenticated;
      select set_config('request.jwt.claim.sub',${kutip(actor)},true);
      select public.fin_simpan_pengaturan_wallet(jsonb_build_object(
        'aksi','simpan','akun','["contoh-kasir"]'::jsonb,'token',gen_random_uuid()::text));
      commit;`);
  }

  try {
    await sql(`insert into fin.pembayaran(nomor,supplier_id,tanggal,total,metode,akun_wallet,kategori_wallet,catatan,bukti,dibuat_oleh)
      select 'BYR-KLON-'||n,${kutip(supplier)}::uuid,current_date-n,155000,'tunai','contoh-kasir',
        'Bahan Pasar dan Bahan','Beras 10kg @15,5rb · Supplier contoh · FP-20261207-00'||n,'uji-bukti-'||n,${kutip(actor)}::uuid
      from generate_series(1,2) n;`);
    assert.equal(await rpc("fin_wallet_ambil"), null);
    await sambungkan();
    mock.otorisasiGagal(true);
    assert.equal(await kerjakan(await rpc("fin_wallet_ambil")), "terputus");
    assert.equal(await rpc("fin_wallet_ambil"), null);
    assert.equal(mock.kiriman.length, 0);

    mock.otorisasiGagal(false);
    await sambungkan();
    assert.equal(await kerjakan(await rpc("fin_wallet_ambil")), "daftar");
    const paralel = await Promise.all([rpc("fin_wallet_ambil"), rpc("fin_wallet_ambil")]);
    assert.equal(paralel.filter(Boolean).length, 1, "Dua koneksi database hanya mendapat satu klaim aktif");
    mock.skenario.push("tersimpan-putus");
    assert.equal(await kerjakan(paralel.find(Boolean)), "ulang");
    await sql("update fin.pembayaran set wallet_coba_pada=now() where nomor='BYR-KLON-2'");
    assert.equal(await kerjakan(await rpc("fin_wallet_ambil")), "tercatat");
    assert.equal(await kerjakan(await rpc("fin_wallet_ambil")), "tercatat");
    assert.equal(await rpc("fin_wallet_ambil"), null);
    assert.equal(mock.kiriman.length, 2, "Hanya satu POST untuk setiap pembayaran");
    assert.equal(mock.records.length, 2);
    assert.equal(mock.records[0].note, "Beras 10kg @15,5rb · Supplier contoh · BYR-KLON-2");
    assert.equal(await sql("select transaksi_wallet_id from fin.pembayaran where nomor='BYR-KLON-2'"), "record-1");
    assert.equal(await sql("select transaksi_wallet_id from fin.pembayaran where nomor='BYR-KLON-1'"), "record-2");
    await sql(`insert into fin.pembayaran(nomor,supplier_id,tanggal,total,metode,akun_wallet,kategori_wallet,catatan,bukti,dibuat_oleh)
      values('BYR-KLON-GAGAL',${kutip(supplier)}::uuid,current_date,15000,'qris','contoh-kasir',
        'Bahan Pasar dan Bahan','Beras 1kg @15rb · FP-20261207-003','uji-bukti-gagal',${kutip(actor)}::uuid);`);
    mock.skenario.push(429, 500, 500, 500);
    for (let i = 0; i < 4; i++) {
      assert.equal(await kerjakan(await rpc("fin_wallet_ambil")), "ulang");
      assert.equal(await rpc("fin_wallet_ambil"), null, "Jeda sebelum retry harus berlaku");
      await sql("update fin.pembayaran set wallet_coba_pada=now() where nomor='BYR-KLON-GAGAL';"
        + "update fin.pengaturan_wallet set tahan_sampai=null where tunggal;");
    }
    assert.equal(await kerjakan(await rpc("fin_wallet_ambil")), "gagal");
    assert.equal(await sql("select status_wallet from fin.pembayaran where nomor='BYR-KLON-GAGAL'"), "gagal");
    assert.equal(mock.kiriman.length, 6, "Percobaan terakhir hanya pencocokan, tanpa POST tambahan");
    assert.equal(mock.records.length, 2);
    console.log("Wallet tiruan: klaim tunggal, respons putus dipulihkan tanpa ganda, dan retry 429/500 berakhir setelah batas.");
  } finally {
    await mock.tutup();
  }
}
