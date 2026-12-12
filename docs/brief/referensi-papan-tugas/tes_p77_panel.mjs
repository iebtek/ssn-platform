import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { chromium, expect } from '@playwright/test';

let server;
let origin;
const screenshots = process.env.P77_QA_DIR;

before(async () => {
  server = spawn('python3', ['-B', '-c', [
    "import runpy",
    "panel = runpy.run_path('web-runner-ci.py')",
    "data = panel['snapshot_contoh']()",
    "server = panel['server_panel'](0, lambda: data)",
    "print(f'http://127.0.0.1:{server.server_port}', flush=True)",
    "server.serve_forever()",
  ].join('\n')], { cwd: import.meta.dirname });
  origin = await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.once('exit', () => reject(new Error('Server contoh gagal dimulai')));
    server.stdout.once('data', chunk => resolve(String(chunk).trim()));
  });
  if (screenshots) await mkdir(screenshots, { recursive: true });
});
after(() => server?.kill());

for (const [width, columns] of [[1280, 3], [900, 2], [360, 1]]) {
  test(`Chrome ${width} px menampilkan enam kartu dalam ${columns} kolom`, async () => {
    const browser = await chromium.launch({ channel: 'chrome' });
    try {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(origin);
      const cards = page.locator('#agent-cards > .agent');
      await expect(cards).toHaveCount(6);
      await expect(cards.nth(4)).toContainText('Siaga');
      await expect(cards.nth(5)).toContainText('Siaga');

      const metrics = await cards.evaluateAll(nodes => nodes.map(card => {
        const rect = card.getBoundingClientRect();
        const title = card.querySelector('.agent-task');
        const progress = card.querySelector('.agent-progress');
        const slot = progress.getBoundingClientRect();
        return {
          x: rect.x,
          y: rect.y,
          titleHeight: title?.getBoundingClientRect().height,
          tags: card.querySelectorAll('.agent-tags .meta-tag').length,
          slotBottom: slot.bottom,
          slotHeight: slot.height,
          barY: progress.querySelector('progress')?.getBoundingClientRect().y,
          percentY: progress.querySelector('.meter-label strong')?.getBoundingClientRect().y,
        };
      }));
      assert.equal(new Set(metrics.map(card => card.x)).size, columns);
      assert.equal(new Set(metrics.map(card => card.y)).size, 6 / columns);
      assert.ok(metrics[1].titleHeight > metrics[0].titleHeight);
      assert.ok(metrics[1].tags > 0);
      assert.equal(metrics[2].tags, 0);
      if (columns > 1) {
        for (let start = 0; start < metrics.length; start += columns) {
          const row = metrics.slice(start, start + columns);
          const withBar = row.filter(card => card.barY !== undefined);
          assert.ok(row.every(card => card.slotHeight > 0));
          assert.equal(new Set(withBar.map(card => card.barY)).size, Math.min(1, withBar.length));
          assert.equal(new Set(withBar.map(card => card.percentY)).size, Math.min(1, withBar.length));
          assert.equal(new Set(row.map(card => card.slotBottom)).size, 1);
        }
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert.deepEqual(errors, []);
      if (screenshots) {
        const panel = await page.locator('#agent-cards').boundingBox();
        const height = Math.ceil(panel.y + panel.height + 12);
        if (height > page.viewportSize().height) await page.setViewportSize({ width, height });
        await page.screenshot({
          path: join(screenshots, `panel-${width}.png`),
          clip: { x: 0, y: 0, width, height },
        });
      }
    } finally {
      await browser.close();
    }
  });
}
