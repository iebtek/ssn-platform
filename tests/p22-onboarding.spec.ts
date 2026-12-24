import { bukaPengajuanKaryawan } from "./p59-aksi-karyawan";
import { periksaTabelKartuHP } from "./p35-tabel-kartu";
import { buktiKartu, cekTabelKartu } from "./p22c-bukti";
import { expect, test, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { bandingP22 } from "./p22-banding";
import { sesiUji, storageUji } from "./local-auth.mjs";

const kantor = "/head-office/data-karyawan/";
const dibuat = "2026-12-03T08:00:00+07:00";
const outlet = { id: "04", nama: "Pare" };
const contoh = [
  { id: "4-31", nama: "Karyawan Contoh A", jumlah: 4, tunggu: "lewat_5_hari", sop: true },
  { id: "4-32", nama: "Karyawan Contoh B", jumlah: 3, tunggu: "menunggu_karyawan", sop: false },
  { id: "4-33", nama: "Karyawan Contoh C", jumlah: 4, tunggu: "menunggu_hrd", sop: true },
  { id: "4-34", nama: "Karyawan Contoh D", jumlah: 7, tunggu: "menunggu_hrd", sop: true },
];
const keluar = [
  { id: "4-35", nama: "Karyawan Contoh E", status: "Segera keluar" },
  { id: "4-36", nama: "Karyawan Contoh F", status: "Sudah keluar" },
  { id: "4-37", nama: "Karyawan Contoh G", status: "Sudah keluar" },
].map((k) => ({ ...k, outlet_id: outlet.id, outlet_nama: "04-Pare", tanggal_keluar: "2026-12-14" }));
const pengajuan = { id: "pengajuan-uji", jenis: "daftar_baru", nama_lengkap: "Karyawan Contoh I", outlet_id: outlet.id, jabatan: "Staff", dibuat_pada: dibuat };

async function selalu(page: Page, rpc: string, jawab: (data: Record<string, unknown>) => unknown) {
  await page.route("**/rest/v1/rpc/" + rpc, (r) => r.fulfill({ json: jawab(r.request().postDataJSON()?.data ?? {}) ?? null }));
}

test("P22 · ringkasan, detail onboarding, dan pengganti dari outlet yang sama", async ({ browser }, info) => {
  const sesi = await sesiUji("qa-p22-layar", "owner", true);
  const konteks = await browser.newContext({ ...info.project.use, storageState: storageUji(sesi) });
  try {
    const page = await konteks.newPage();
    let tanpaOnboarding = false;
    let kandidat = [...keluar];
    let disetujui = "";
    let jumlahBukaSPK = 0;
    const nikUji = "0".repeat(16);
    let keputusan: { id?: unknown; alasan?: unknown } = {};
    const daftar = () => contoh.map((k) => ({
      id: k.id, nama_lengkap: k.nama, outlet_id: outlet.id, outlet: outlet.nama, jabatan: "Staff", akun: "Aktif", onboarding_jumlah: k.jumlah, onboarding_selesai: k.jumlah === 7,
    }));
    await selalu(page, "hrd_outlet", () => [outlet]);
    await selalu(page, "hrd_daftar_karyawan", () => ({ karyawan: daftar(), pengajuan: disetujui ? [] : [pengajuan] }));
    await selalu(page, "hrd_ringkasan_onboarding", () => ({
      kelompok_tanpa_sop: ["central_kitchen"],
      berjalan: tanpaOnboarding ? [] : contoh.filter((k) => k.jumlah < 7).map((k) => ({ ...k, mulai: dibuat, outlet: "04-Pare",
        outlet_id: outlet.id, kelompok: "team_outlet", yang_ditunggu: k.tunggu })),
    }));
    await selalu(page, "hrd_perlu_pengganti", ({ outlet_id }) => !outlet_id || outlet_id === outlet.id ? kandidat : []);
    await selalu(page, "hrd_tandai_tidak_perlu_pengganti", ({ id, alasan }) => {
      keputusan = { id, alasan };
      kandidat = kandidat.filter((k) => k.id !== id);
    });
    await selalu(page, "hrd_detail_karyawan", ({ id }) => daftar().find((k) => k.id === id));
    await selalu(page, "hrd_detail_onboarding", ({ id }) => {
      const k = contoh.find((k) => k.id === id)!;
      return { mulai: dibuat, jumlah: k.jumlah, selesai: k.jumlah === 7 ? dibuat : null, spk: k.jumlah >= 4 ? "salinan-uji" : null,
        kelompok: "team_outlet", langkah: Array.from({ length: 7 }, (_, i) => {
          const tuntas = i < k.jumlah + (k.sop ? 0 : 1) && (k.sop || i !== 2);
          return { langkah: i + 1, mulai: dibuat, tuntas, selesai: tuntas ? dibuat : null,
            dibaca: i === 1 || i === 2 ? Number(tuntas) : null, total: i === 1 ? 1 : i === 2 ? Number(k.sop) : null };
        }) };
    });
    await selalu(page, "hrd_spk_karyawan", ({ id }) => {
      expect(id).toBe(contoh[0].id);
      jumlahBukaSPK++;
      return { id: "salinan-uji", isi: [{ jenis: "paragraf", teks: "Isi SPK contoh · NIK uji " + nikUji },
        ...Array.from({ length: 18 }, (_, i) => ({ jenis: "paragraf", teks: "Bagian contoh " + (i + 1) }))],
        png: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2CYAAAAASUVORK5CYII=",
        ditandatangani: dibuat, sidik: "a".repeat(64) };
    });
    await selalu(page, "hrd_detail_pengajuan", () => ({ ...pengajuan, kandidat: [], baru: { nama_lengkap: pengajuan.nama_lengkap, jabatan: "Staff" } }));
    await selalu(page, "hrd_foto_pengajuan", () => null);
    await selalu(page, "hrd_periksa_pengajuan", ({ menggantikan_id }) => { disetujui = String(menggantikan_id); return "4-38"; });
    await page.goto(kantor);
    const tabBerjalan = page.getByRole("tab", { name: /^Onboarding( berjalan)?( \d+)?$/i });
    const tabPengganti = page.getByRole("tab", { name: /^(Perlu )?pengganti( \d+)?$/i });
    const lipat = page.getByRole("button", { name: "Buka atau tutup Onboarding berjalan" });
    const kartu = page.getByRole("region", { name: "Ringkasan karyawan" });
    const catatanSop = kartu.getByText(/Belum ada SOP/);
    const cekLatar = async () => {
      const panel = kartu.getByRole("tabpanel").locator("[data-slot=card]").first();
      await expect.poll(() => kartu.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain("linear-gradient");
      await expect(panel).toHaveCSS("background-image", "none");
      await expect(panel).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    };
    await cekLatar();
    const gambar = async (nama: string, bagian = kartu) => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
      const folder = process.env.P22B_BUKTI;
      if (!folder || !info.project.name.startsWith("chromium")) return;
      await mkdir(folder, { recursive: true });
      await bagian.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()!.width + ".png", animations: "disabled", style: "[data-sonner-toaster] { visibility: hidden }" });
    };
    await expect(lipat).toHaveAttribute("aria-expanded", "false");
    await expect(catatanSop).toHaveCount(0);
    await buktiKartu(page, kartu, "hrd-tutup");
    await gambar("hrd-tutup");
    await bandingP22(page, info, "a-kartu");
    await lipat.click();
    await expect(lipat).toHaveAttribute("aria-expanded", "true");
    await expect(catatanSop).toBeVisible();
    await cekLatar();
    const posisiIkon = await catatanSop.evaluate((el) => {
      const ikon = el.parentElement!.querySelector("svg")!.getBoundingClientRect();
      const teks = el.getBoundingClientRect();
      return { diKiri: ikon.right <= teks.left, bedaAtas: Math.abs(ikon.top - teks.top) };
    });
    expect(posisiIkon.diKiri).toBe(true);
    expect(posisiIkon.bedaAtas).toBeLessThanOrEqual(3);
    await expect(kartu.getByRole("link", { name: "Atur di Kelola kategori" })).toHaveAttribute("href", "/head-office/dokumen/?kelola=kategori");
    if (page.viewportSize()!.width === 360) {
      const buka = kartu.getByRole("button", { name: "Buka " + contoh[0].nama });
      expect((await buka.boundingBox())!.height).toBeGreaterThanOrEqual(36);
      await expect(buka.locator(":scope > svg")).toHaveClass(/lucide-eye/);
      const tautan = kartu.getByRole("link", { name: "Atur di Kelola kategori" });
      const kelompok = tautan.locator("..");
      await expect(kelompok).toHaveText("· Atur di Kelola kategori");
      await expect(kelompok).toHaveCSS("white-space", "nowrap");
    }
    const cekTinggiBaris = async () => {
      const baris = kartu.getByRole("tabpanel").getByRole("table").locator("tbody tr");
      await expect(baris).toHaveCount(3);
      await cekTabelKartu(kartu.getByRole("tabpanel").getByRole("table"));
    };
    if (page.viewportSize()!.width === 1280) await cekTinggiBaris();
    await expect(kartu.getByRole("tabpanel").getByRole("table").getByRole("columnheader")).toHaveText(["Karyawan", "Outlet", "Mulai", "Kemajuan", "Yang ditunggu", "Aksi"]);
    await periksaTabelKartuHP(page, kartu.getByRole("tabpanel").getByRole("table"), "onboarding");
    await buktiKartu(page, kartu, "hrd-onboarding");
    await gambar("hrd-onboarding");
    await bandingP22(page, info, "a-kartu-onb");
    await tabBerjalan.focus();
    await page.keyboard.press("ArrowRight");
    await expect(tabPengganti).toBeFocused();
    await expect(tabPengganti).toHaveAttribute("aria-selected", "true");
    await cekLatar();
    const lipatPengganti = kartu.getByRole("button", { name: "Buka atau tutup Perlu pengganti", exact: true });
    await expect(lipatPengganti).toHaveAttribute("aria-expanded", "false");
    await lipatPengganti.click();
    if (page.viewportSize()!.width === 1280) {
      const label = kartu.getByRole("button", { name: "Perlu pengganti", exact: true });
      const keterangan = kartu.getByText("keluar ≤30 hari lagi atau belum ada pengganti", { exact: true });
      const [judul, subjudul] = await Promise.all([label.boundingBox(), keterangan.boundingBox()]);
      expect(subjudul!.x).toBeGreaterThanOrEqual(judul!.x + judul!.width);
      expect(Math.abs(subjudul!.y - judul!.y)).toBeLessThan(4);
      await cekTinggiBaris();
    }
    await expect(kartu.getByRole("tabpanel").getByRole("table").getByRole("columnheader")).toHaveText(["Karyawan", "Outlet", "Jabatan", "Keluar", "Aksi"]);
    await periksaTabelKartuHP(page, kartu.getByRole("tabpanel").getByRole("table"), "pengganti");
    await buktiKartu(page, kartu, "hrd-pengganti");
    await gambar("hrd-pengganti");
    await bandingP22(page, info, "a-kartu-ganti");
    const aksiTidakPerlu = kartu.getByRole("button", { name: "Tandai tidak perlu " + keluar[0].nama });
    if (page.viewportSize()!.width === 360) {
      expect((await aksiTidakPerlu.boundingBox())!.height).toBeGreaterThanOrEqual(36);
      await expect(aksiTidakPerlu.locator(":scope > svg")).toHaveClass(/lucide-x/);
    }
    await aksiTidakPerlu.click();
    const tidakPerlu = page.getByRole("dialog", { name: "Tandai tidak perlu pengganti?" });
    await expect(tidakPerlu).toBeVisible();
    await bandingP22(page, info, "a-tidakperlu");
    await tidakPerlu.getByRole("textbox", { name: "Alasan (opsional)" }).fill("Posisi digabung");
    await tidakPerlu.getByRole("button", { name: "Tandai tidak perlu" }).click();
    await expect(tabPengganti.locator("span").last()).toHaveText("2");
    expect(keputusan).toEqual({ id: keluar[0].id, alasan: "Posisi digabung" });

    await bukaPengajuanKaryawan(page, pengajuan.nama_lengkap);
    const setuju = page.getByRole("button", { name: "Setujui", exact: true });
    const pilihan = page.getByRole("combobox", { name: "Menggantikan *" });
    await expect(pilihan).toBeVisible();
    await expect(page.getByText(/04-Pare masih punya 2 karyawan keluar/)).toContainText(keluar[1].nama + " dan " + keluar[2].nama);
    await expect(setuju).toBeDisabled();
    await bandingP22(page, info, "a-setuju");
    await pilihan.click();
    await expect(page.getByRole("option")).toHaveCount(3);
    await page.getByRole("option", { name: keluar[1].nama }).click();
    await setuju.click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(disetujui).toBe(keluar[1].id);

    kandidat = [];
    await page.reload();
    await expect(tabPengganti).toHaveAttribute("aria-selected", "true");
    const penggantiKosong = kartu.getByRole("region", { name: "Perlu pengganti", exact: true });
    await expect(penggantiKosong.getByText("0 karyawan", { exact: true })).toBeVisible();
    await expect(penggantiKosong.getByRole("img", { name: "0 sudah keluar, 0 segera keluar" })).toBeVisible();
    await expect(penggantiKosong.getByRole("button")).toHaveCount(0);
    await expect(penggantiKosong.getByRole("table")).toHaveCount(0);
    await expect(penggantiKosong.getByRole("list")).toHaveCount(0);
    await expect(page.getByText("Semua posisi sudah ada penggantinya")).toHaveCount(0);
    const bilahKosong = penggantiKosong.getByRole("img");
    expect(await bilahKosong.evaluate((el) => el.firstElementChild?.getBoundingClientRect().width))
      .toBe(await bilahKosong.evaluate((el) => el.getBoundingClientRect().width));
    const posisiBilah = (bilah: typeof bilahKosong) => bilah.evaluate((el) => {
      const posisi = el.getBoundingClientRect();
      const asal = el.closest("section[aria-label='Ringkasan karyawan']")!.getBoundingClientRect();
      return [posisi.x - asal.x, posisi.y - asal.y];
    });
    const posisiPengganti = await posisiBilah(bilahKosong);
    await buktiKartu(page, kartu, "hrd-kosong");
    await gambar("hrd-kosong");
    await bandingP22(page, info, "a-kartu-ganti-nol");

    await tabBerjalan.click();
    const posisiOnboarding = await posisiBilah(kartu.getByRole("img"));
    expect(Math.abs(posisiOnboarding[0] - posisiPengganti[0])).toBeLessThanOrEqual(1);
    expect(Math.abs(posisiOnboarding[1] - posisiPengganti[1])).toBeLessThanOrEqual(1);
    await expect(lipat).toHaveAttribute("aria-expanded", "false");
    await lipat.click();
    await kartu.getByRole("button", { name: "Buka " + contoh[0].nama }).click();
    await expect(page.getByText("4 dari 7 langkah", { exact: false })).toBeVisible();
    await gambar("detail", page.getByRole("region", { name: "Onboarding", exact: true }));
    await bandingP22(page, info, "a-detail");
    await page.getByRole("button", { name: "Lihat SPK" }).click();
    const spk = page.getByRole("dialog", { name: "Salinan SPK" });
    await expect(spk.getByRole("article", { name: "Pratinjau cetak SPK" })).toContainText("Isi SPK contoh · NIK uji " + nikUji);
    expect(jumlahBukaSPK).toBe(1);
    await expect(spk.getByRole("button", { name: "Cetak SPK" })).toBeInViewport();
    expect(await spk.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(await spk.evaluate((el) => el.clientWidth));
    const folderAudit = process.env.P24_AUDIT_BUKTI;
    if (folderAudit) {
      await mkdir(folderAudit, { recursive: true });
      await page.screenshot({ path: folderAudit + "/salinan-spk-ho-" + page.viewportSize()?.width + ".png",
        animations: "disabled", style: "[data-sonner-toaster] { visibility: hidden }" });
    }
    await page.evaluate(() => { window.print = () => document.body.setAttribute("data-uji-cetak-spk", "ya"); });
    await spk.getByRole("button", { name: "Cetak SPK" }).click();
    await expect(page.locator("body")).toHaveAttribute("data-uji-cetak-spk", "ya");
    await page.emulateMedia({ media: "print" });
    const lembar = page.locator("article[aria-label='Lembar cetak SPK']");
    await expect(lembar).toBeVisible();
    await expect(lembar).toContainText("Isi SPK contoh · NIK uji " + nikUji);
    expect(jumlahBukaSPK).toBe(1);
    await page.emulateMedia({ media: "screen" });
    await spk.getByRole("button", { name: "Tutup", exact: true }).click();
    await expect(lembar).toHaveCount(0);
    await page.getByRole("button", { name: "Lihat SPK" }).click();
    await expect(spk.getByRole("button", { name: "Cetak SPK" })).toBeVisible();
    expect(jumlahBukaSPK).toBe(2);
    await spk.getByRole("button", { name: "Tutup", exact: true }).click();
    await page.getByRole("button", { name: "Centang Terima seragam", exact: true }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await bandingP22(page, info, "a-centang");
    await page.getByRole("dialog").getByRole("button", { name: "Batal", exact: true }).click();

    await page.getByRole("link", { name: "Kembali ke Data Karyawan" }).click();
    await expect(lipat).toHaveAttribute("aria-expanded", "false");
    await lipat.click();
    await kartu.getByRole("button", { name: "Buka " + contoh[1].nama }).click();
    await expect(page.getByText(/Belum ada SOP/)).toBeVisible();
    await expect(page.getByRole("link", { name: "Atur dokumen" })).toBeVisible();
    await expect(page.getByText("Baca SOP", { exact: true })).toBeVisible();
    await gambar("detail-sop", page.getByRole("region", { name: "Onboarding", exact: true }));
    await bandingP22(page, info, "a-detail-sop");
    await page.getByRole("link", { name: "Kembali ke Data Karyawan" }).click();
    await expect(page.getByRole("row").filter({ hasText: contoh[3].nama })).toContainText("Selesai · 7/7");
    await page.getByRole("button", { name: "Lihat detail " + contoh[3].nama }).click();
    const selesai = page.getByRole("heading", { name: /Onboarding selesai.*7 dari 7 langkah/i });
    await expect(selesai).toBeVisible();
    await selesai.scrollIntoViewIfNeeded();
    await expect(page.getByRole("progressbar", { name: "Kemajuan onboarding" })).toHaveCount(0);
    await bandingP22(page, info, "a-selesai");
    await page.getByRole("button", { name: "Lihat langkah" }).click();
    await expect(page.getByRole("button", { name: "Batalkan centang Terima seragam", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Tutup", exact: true })).toBeVisible();
    await expect(page.getByRole("progressbar", { name: "Kemajuan onboarding" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: /Onboarding selesai 7 dari 7/i })).toBeVisible();
    await page.locator("[data-slot=card][aria-label=Onboarding]").evaluate((el) => el.scrollIntoView({ block: "start" }));
    await bandingP22(page, info, "a-selesai-buka");
    await page.getByRole("button", { name: "Batalkan centang Terima seragam", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Batalkan centang Terima seragam?" })).toBeVisible();
    await bandingP22(page, info, "a-batal");
    await page.getByRole("dialog").getByRole("button", { name: "Batal", exact: true }).click();
    await page.getByRole("button", { name: "Ganti tema terang atau gelap" }).click();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await expect(page.getByRole("button", { name: "Batalkan centang Terima seragam", exact: true })).toBeVisible();
    await page.locator("[data-slot=card][aria-label=Onboarding]").evaluate((el) => el.scrollIntoView({ block: "start" }));
    await bandingP22(page, info, "a-selesai-buka", true);
    tanpaOnboarding = true;
    await page.getByRole("link", { name: "Kembali ke Data Karyawan" }).click();
    await expect(kartu.getByRole("img", { name: "0 lewat 5 hari, 0 menunggu HRD, 0 menunggu karyawan" })).toBeVisible();
    await expect(kartu.getByRole("button")).toHaveCount(0);
    await expect(catatanSop).toHaveCount(0);
  } finally { await konteks.close(); }
});
