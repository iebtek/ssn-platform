// Pratinjau manual pada Chrome terpisah. Sesi QA hanya berada di memori browser ini.
import { chromium } from "@playwright/test";
import { sesiUji, storageUji } from "./local-auth.mjs";

const port = 4189;
const tamu = "http://127.0.0.1:" + port;
const roles = ["owner", "manager", "hrd", "logistik", "inventory"];
const origins = [];
for (const role of roles) {
  const session = await sesiUji("qa-demo-" + role, role, true);
  origins.push({
    ...storageUji(session).origins[0],
    origin: "http://" + role + ".localhost:" + port,
  });
}
const browser = await chromium.launch({ channel: "chrome", headless: false });
try {
  const context = await browser.newContext({ viewport: null, storageState: { cookies: [], origins } });
  for (const { origin } of origins) {
    const page = await context.newPage();
    await page.goto(origin);
    await page.getByRole("heading", { name: /Beranda Central Kitchen|Dashboard Head Office/ }).waitFor();
  }
  const page = await context.newPage();
  await page.goto(tamu);
  await page.getByRole("heading", { name: "Beranda Team Outlet/CK" }).waitFor();
  await page.bringToFront();
  console.log("Siap. Tab pengunjung dan lima tab peran lokal sudah terbuka.");
  await new Promise((resolve) => browser.once("disconnected", resolve));
} finally {
  await browser.close();
}
