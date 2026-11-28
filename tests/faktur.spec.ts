import { mkdir } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator } from "@playwright/test";

const evidence = "docs/modul/produksi-ck/qa-screenshot/p0e";

async function rect(locator: Locator) {
  return locator.evaluate((el) => el.getBoundingClientRect().toJSON() as DOMRect);
}

function centerY(box: DOMRect) {
  return (box.top + box.bottom) / 2;
}

test("tata letak dan ringkasan faktur enam barang", async ({ page }, info) => {
  const width = page.viewportSize()!.width;
  const mobile = width === 360;
  await page.goto("/gaya/b/faktur/");

  await page.evaluate(() => document.fonts.ready.then(() => true));

  const cards = page.locator("form > [data-slot=card]");
  const rows = page.getByTestId("baris-barang");
  const bar = page.getByRole("region", { name: "Ringkasan" });
  const add = page.getByRole("button", { name: "Tambah barang" });
  const draft = bar.getByRole("button", { name: "Simpan draf" });
  const final = bar.getByRole("button", { name: "Simpan final" });
  const total = bar.getByTestId("total");
  const totalLabel = bar.getByText("Total faktur", { exact: true });
  const scroller = page.locator("main > header + div");

  async function checkBar() {
    const footer = await rect(bar);
    const card = await rect(cards.first());
    const viewport = await rect(scroller);
    expect(Math.abs(footer.bottom - viewport.bottom)).toBeLessThanOrEqual(1);
    expect(Math.abs(footer.left - (mobile ? 0 : card.left))).toBeLessThanOrEqual(1);
    expect(Math.abs(footer.width - (mobile ? width : card.width))).toBeLessThanOrEqual(1);
    const value = await rect(total);
    const label = await rect(totalLabel);
    const saveDraft = await rect(draft);
    const saveFinal = await rect(final);
    expect(saveDraft.top).toBe(saveFinal.top);
    expect(saveDraft.right).toBeLessThan(saveFinal.left);
    if (mobile) {
      expect(value.bottom).toBeLessThan(saveDraft.top);
      expect(saveDraft.left).toBe(label.left);
      expect(saveFinal.right).toBe(value.right);
      expect(saveDraft.width).toBe(saveFinal.width);
    } else {
      expect(value.right).toBeLessThan(saveDraft.left);
      expect(centerY(value)).toBe(centerY(saveDraft));
      expect(centerY(label)).toBe(centerY(saveDraft));
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  async function capture(state: string) {
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
    if (process.env.P0E_SCREENSHOTS && info.project.name.startsWith("chromium")) {
      await mkdir(evidence, { recursive: true });
      await page.screenshot({ path: evidence + "/terang-" + width + "-" + state + ".png" });
    }
  }

  await expect(cards).toHaveCount(2);
  await checkBar();
  if (!mobile) {
    const menu = page.locator("header").getByRole("button", { name: "Buka atau tutup menu" });
    await expect(bar).toHaveCSS("width", "1100px");
    await menu.click();
    await expect.poll(async () => (await rect(cards.first())).width).toBeLessThan(1100);
    // Lebar panel dan formulir masih berubah selama transisi menu.
    await page.evaluate(async () => {
      const transitions = document.getAnimations().filter((animation) => animation instanceof CSSTransition);
      await Promise.all(transitions.map((transition) => transition.finished));
    });
    await checkBar();
  }
  await capture("atas");

  for (let i = 0; i < 4; i++) {
    await add.click();
    const row = rows.last();
    await row.getByRole("combobox", { name: "Bahan" }).click();
    await page.getByRole("option", { name: "Bawang Putih" }).click();
    await row.getByLabel("Jumlah", { exact: true }).fill("2,5");
    await row.getByLabel("Harga", { exact: true }).fill("12.000");
  }
  await expect(rows).toHaveCount(6);
  await expect(total).toHaveText("Rp1.220.000");
  await scroller.evaluate((el) => { el.scrollTop = 0; });
  await checkBar();
  await scroller.evaluate((el) => { el.scrollTop = (el.scrollHeight - el.clientHeight) / 2; });
  expect(await scroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await checkBar();
  await scroller.evaluate((el) => { el.scrollTop = el.scrollHeight; });
  await checkBar();
  expect((await rect(rows.last())).bottom).toBeLessThanOrEqual((await rect(bar)).top);
  await capture("enam-barang");

  await final.click();
  await page.getByRole("button", { name: "Ya, simpan final" }).click();
  await expect(bar.getByText("Faktur final disimpan di pratinjau.")).toBeVisible();
  await expect(bar).toBeFocused();
  await expect(final).toBeDisabled();
  await expect(draft).toBeDisabled();
  await expect(rows.last().getByLabel("Harga", { exact: true })).toBeDisabled();
  await scroller.evaluate((el) => { el.scrollTop = el.scrollHeight; });
  await checkBar();
  expect((await rect(rows.last())).bottom).toBeLessThanOrEqual((await rect(bar)).top);
  await capture("final");
});
