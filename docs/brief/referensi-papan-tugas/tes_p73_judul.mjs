import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { after, before, test } from 'node:test';
import { join } from 'node:path';
import { chromium, webkit, expect } from '@playwright/test';

const screenshots = process.env.P73_QA_DIR;
let server;
let origin;

before(async () => {
  server = spawn('python3', ['-B', '-c', [
    "import runpy",
    "panel = runpy.run_path('web-runner-ci.py')",
    "data = panel['snapshot_contoh']()",
    "server = panel['server_panel'](0, lambda: data)",
    "print(f'http://127.0.0.1:{server.server_port}', flush=True)",
    'server.serve_forever()',
  ].join('\n')], { cwd: import.meta.dirname });
  origin = await new Promise((ready, fail) => {
    server.once('error', fail);
    server.once('exit', () => fail(new Error('Server contoh tidak berjalan')));
    server.stdout.once('data', chunk => ready(String(chunk).trim()));
  });
});

after(() => server?.kill());

function ukurJudul(title) {
  return title.evaluate(link => {
    const scroll = document.querySelector('#task-scroll');
    const row = link.closest('tr');
    return {
      scrollLeft: scroll.scrollLeft,
      width: link.clientWidth,
      height: link.offsetHeight,
      lines: Math.round(link.offsetHeight / parseFloat(getComputedStyle(link).lineHeight)),
      row: row.offsetHeight,
      codeX: row.cells[0].getBoundingClientRect().x,
      titleX: link.getBoundingClientRect().x,
    };
  });
}

for (const engine of [chromium, webkit]) {
  test(engine.name() + ' 360 px: judul satu baris dan dokumen tetap terbuka', async () => {
    const browser = await engine.launch();
    try {
      const context = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });
      const panel = await context.newPage();
      const data = await (await context.request.get(origin + '/api/data')).json();
      await context.route('**/api/data', route => route.fulfill({ json: data }));
      await context.route('https://github.com/iebtek/ssn-platform/blob/**', route =>
        route.fulfill({ body: '<h1>Dokumen fiktif</h1>', contentType: 'text/html' }));
      const scroll = panel.locator('#task-scroll');
      const row = panel.locator('#task-rows tr').first();
      const title = row.locator('.document-title');

      async function bukaTugas() {
        await panel.goto(origin);
        await panel.locator('#agent-cards article').first().waitFor();
        await panel.locator('#tab-tasks').evaluate(tab => tab.click());
        await expect(title).toBeVisible();
        await scroll.evaluate(el => {
          el.closest('.lanes-panel').scrollIntoView();
          el.scrollLeft = 0;
        });
      }
      async function bukaDokumen(link, url) {
        const popupPromise = panel.waitForEvent('popup');
        await link.tap();
        const popup = await popupPromise;
        await expect(popup.locator('h1')).toHaveText('Dokumen fiktif');
        assert.match(popup.url(), url);
        await popup.close();
      }

      await bukaTugas();
      await expect(panel.locator('#task-head th').nth(1)).toHaveText('Status');
      const awal = await ukurJudul(title);
      assert.equal(awal.scrollLeft, 0);
      assert.ok(awal.width >= 200);
      assert.equal(awal.lines, 1);
      assert.ok(awal.height <= 20 && awal.row <= 56);
      assert.ok(await panel.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (screenshots) await panel.screenshot({ path: join(screenshots, 'tugas-awal-' + engine.name() + '-360.png') });

      await scroll.evaluate(el => { el.scrollLeft = 214; });
      const geser = await ukurJudul(title);
      assert.equal(geser.scrollLeft, 214);
      assert.equal(geser.codeX, awal.codeX);
      assert.equal(geser.titleX, awal.titleX - geser.scrollLeft);
      assert.equal(geser.row, awal.row);
      assert.equal(geser.height, awal.height);
      assert.equal(geser.lines, 1);
      if (screenshots) await panel.screenshot({ path: join(screenshots, 'tugas-geser-' + engine.name() + '-360.png') });
      console.log(engine.name(), { awal, geser });

      const brief = /\/P47-hrd-m4-riwayat-banding\.md$/;
      const codeLink = row.getByRole('link', { name: 'P47', exact: true });
      await bukaDokumen(codeLink, brief);
      await bukaDokumen(title, brief);
      await bukaDokumen(row.getByRole('link', { name: 'Catatan pengerjaan' }), /\/DEV-P47\.md$/);
      await bukaDokumen(row.getByRole('link', { name: 'Hasil uji' }), /\/QA-P47\.md$/);

      const judulPanjang = 'Judul fiktif yang harus tetap satu baris dan bisa dibaca penuh dengan ketukan';
      data.tasks.find(task => task.code === 'P47').title = judulPanjang;
      await bukaTugas();
      await scroll.evaluate(el => { el.scrollLeft = 214; });
      await expect(title).toHaveAttribute('tabindex', '0');
      assert.equal((await ukurJudul(title)).lines, 1);
      assert.ok(await title.evaluate(el => el.scrollWidth > el.clientWidth));
      await title.tap();
      await expect(panel.getByRole('tooltip')).toHaveText(judulPanjang);
      assert.equal(context.pages().length, 1);
      await bukaDokumen(title, brief);
    } finally {
      await browser.close();
    }
  });
}
