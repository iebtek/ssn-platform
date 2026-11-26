import { mkdir } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator } from "@playwright/test";

const evidence = "docs/modul/produksi-ck/qa-screenshot/p0e";

async function rect(locator: Locator) {
  return locator.evaluate((el) => el.getBoundingClientRect().toJSON() as DOMRect);
}

for (const mode of ["terang", "gelap"]) {
  test(mode + " · tata letak dan ringkasan faktur enam barang", async ({ page }, info) => {
    const width = page.viewportSize()!.width;
    const mobile = width === 360;
    await page.goto("/gaya/b/faktur/");
    if (mode === "gelap") await page.getByRole("button", { name: "Ganti tema terang atau gelap" }).click();
    await page.evaluate(() => document.fonts.ready.then(() => true));

    const cards = page.locator("form > [data-slot=card]");
    const rows = page.getByTestId("baris-barang");
    const bar = page.getByRole("region", { name: "Ringkasan" });
    const add = page.getByRole("button", { name: "Tambah barang" });
    const draft = bar.getByRole("button", { name: "Simpan draf" });
    const final = bar.getByRole("button", { name: "Simpan final" });
    const total = bar.getByTestId("total");
    const scroller = page.locator("main > header + div");

    async function checkBar() {
      const footer = await rect(bar);
      const card = await rect(cards.first());
      const viewport = await rect(scroller);
      expect(Math.abs(footer.bottom - viewport.bottom)).toBeLessThanOrEqual(1);
      expect(Math.abs(footer.left - (mobile ? 0 : card.left))).toBeLessThanOrEqual(1);
      expect(Math.abs(footer.width - (mobile ? width : card.width))).toBeLessThanOrEqual(1);
      const value = await rect(total);
      const saveDraft = await rect(draft);
      const saveFinal = await rect(final);
      expect(saveDraft.top).toBe(saveFinal.top);
      expect(saveDraft.right).toBeLessThan(saveFinal.left);
      if (mobile) {
        const label = await rect(bar.getByText("Total faktur", { exact: true }));
        expect(value.bottom).toBeLessThan(saveDraft.top);
        expect(saveDraft.left).toBe(label.left);
        expect(saveFinal.right).toBe(value.right);
        expect(saveDraft.width).toBe(saveFinal.width);
      } else {
        expect(value.right).toBeLessThan(saveDraft.left);
        expect(value.top).toBeLessThan(saveDraft.bottom);
        expect(value.bottom).toBeGreaterThan(saveDraft.top);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
    async function capture(state: string) {
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
      if (process.env.P0E_SCREENSHOTS && info.project.name.startsWith("chromium")) {
        await mkdir(evidence, { recursive: true });
        await page.screenshot({ path: evidence + "/" + mode + "-" + width + "-" + state + ".png" });
      }
    }

    await expect(cards).toHaveCount(2);
    for (const card of await cards.all()) {
      await expect(card).toHaveCSS("background-color", mode === "terang" ? "rgb(250, 250, 250)" : "rgb(17, 17, 17)");
    }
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
    const buttons = [add, ...await rows.getByRole("button", { name: /^Hapus baris/ }).all(), draft, final];
    const dimensions = await Promise.all(buttons.map((button) => button.evaluate((el) => {
      const css = getComputedStyle(el);
      return [el.getBoundingClientRect().height, css.padding, css.columnGap];
    })));
    expect(dimensions[0][0]).toBe(28);
    for (const size of dimensions) expect(size).toEqual(dimensions[0]);
    for (const row of await rows.all()) {
      const remove = row.getByRole("button", { name: /^Hapus baris/ });
      const heading = await rect(row.getByRole("heading"));
      const removeBox = await rect(remove);
      expect(Math.abs((heading.top + heading.bottom - removeBox.top - removeBox.bottom) / 2)).toBeLessThanOrEqual(1);
      expect(Math.abs((await rect(add)).right - (await rect(row)).right)).toBeLessThanOrEqual(1);
      const price = await rect(row.getByLabel("Harga", { exact: true }));
      const subtotal = row.getByLabel("Subtotal", { exact: true });
      const area = await rect(subtotal);
      const digits = await subtotal.evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return range.getBoundingClientRect().toJSON() as DOMRect;
      });
      const fieldsEdge = mobile ? await rect(row.getByLabel("Satuan", { exact: true })) : area;
      expect(Math.abs(removeBox.right - fieldsEdge.right)).toBeLessThanOrEqual(1);
      expect(area.height).toBe(price.height);
      expect(Math.abs((digits.top + digits.bottom - price.top - price.bottom) / 2)).toBeLessThanOrEqual(2);
      expect(Math.abs(digits.right - area.right)).toBeLessThanOrEqual(1);
      expect((await rect(row.getByText("Harga", { exact: true }))).top)
        .toBe((await rect(row.getByText("Subtotal", { exact: true }))).top);
      await expect(row).toHaveCSS("background-color", mode === "terang" ? "rgb(255, 255, 255)" : "rgb(10, 10, 10)");
      await expect(row).toHaveCSS("border-top-style", "solid");
      for (const button of [add, remove]) {
        await expect(button.locator("svg")).toHaveCSS("width", "16px");
        await expect(button.locator("svg")).toHaveCSS("height", "16px");
      }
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
}
