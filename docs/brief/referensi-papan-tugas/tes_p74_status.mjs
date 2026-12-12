import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { chromium, expect } from '@playwright/test';

const origin = 'http://panel-p74.test';
const screenshots = process.env.P74_QA_DIR;
const screenshotsDependensi = process.env.P74_DEPENDENSI_QA_DIR;
const assets = new URL('./runner-ci/', import.meta.url);
const contoh = JSON.parse(await readFile(new URL('contoh.json', assets), 'utf-8'));
const asOf = '2026-12-12T05:00:00Z';
const tasks = [
  { code: 'P91', title: 'Uji panel', status: 'active' },
  { code: 'BUG-1', title: 'Aksi contoh perlu diperbaiki', status: 'urgent', urgent: true, queueRank: 1, queuedSince: asOf },
  { code: 'P92', title: 'Rapikan tabel contoh', status: 'todo', queueRank: 2, queuedSince: asOf },
  { code: 'P93', title: 'Perbarui panduan contoh', status: 'todo' },
  { code: 'P94', title: 'Cek tombol contoh', status: 'todo' },
  { code: 'P95', title: 'Cek dialog contoh', status: 'todo' },
  { code: 'P96', title: 'Cek pencarian contoh', status: 'todo' },
  contoh.tasks.find(task => task.code === 'P98'),
  { code: 'P97', title: 'Uji gelombang berikutnya', status: 'held', wait: 'Menunggu LOCK Owner' },
  { code: null, title: 'Penyaring riwayat contoh', modul: 'Alat Orchestrator', note: 'Dibahas setelah uji panel.', status: 'backlog' },
  contoh.tasks.find(task => task.code === 'P21j'),
];
const data = {
  asOf, example: true, slotCount: 20, tasks, queue: tasks.filter(task => task.queueRank).map(task => ({ ...task, queueStatus: 'ready' })),
  agents: [], jobs: [], stats: { peak: 0, occupied: 0, minutes: 0, failed: 0 },
  attention: { tasks: [], review: [], staging: [], main: [], questions: 0 },
};

for (const width of [1280, 360]) {
  test(`Chrome ${width} px: status, hitungan, dan antrean tugas`, async () => {
    const browser = await chromium.launch({ channel: 'chrome' });
    try {
      const page = await browser.newPage({ viewport: { width, height: 740 }, hasTouch: width === 360 });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) return route.abort();
        if (url.pathname === '/api/data') return route.fulfill({ json: data });
        if (url.pathname === '/') return route.fulfill({ body: await readFile(new URL('panel.html', assets)), contentType: 'text/html' });
        if (url.pathname === '/geist.woff2') return route.fulfill({ body: await readFile(new URL('geist.woff2', assets)), contentType: 'font/woff2' });
        if (url.pathname === '/panel.js') return route.fulfill({ body: await readFile(new URL('panel.js', assets)), contentType: 'text/javascript' });
        return route.abort();
      });
      await page.goto(origin);
      await expect(page.locator('#data-status')).toBeHidden();
      await page.getByRole('tab', { name: /Tugas/ }).click();
      const count = page.locator('#task-count');
      await expect(count).toHaveText('11');
      await expect(page.locator('#agent-queue-title')).toHaveText('Antrean agent (2)');
      const table = page.locator('#task-rows');
      const row = code => table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: code, exact: true }) });
      await expect(row('BUG-1').locator('.task-queue-status')).toHaveText('Mendesak#1');
      await expect(row('P92').locator('.task-queue-status')).toHaveText('To Do#2');
      await expect(row('P93').locator('.status')).toHaveText('To Do');
      await expect(row('P96')).toHaveCount(0);
      await expect(row('P97').locator('.status')).toHaveText('Draf');
      await expect(table.locator('.status')).toHaveText(['Berjalan', 'Mendesak', 'To Do', 'To Do', 'To Do', 'To Do',
        'Menunggu', 'Draf', 'Backlog', 'Terhambat']);

      await page.locator('#status-trigger').click();
      const options = page.locator('#status-options label');
      await expect(options).toHaveText(['Berjalan', 'Mendesak', 'Menunggu Orchestrator', 'Menunggu Owner',
        'To Do', 'Menunggu', 'Draf', 'Backlog', 'Terhambat', 'Selesai']);
      await expect(options.filter({ hasText: /^To Do$/ }).locator('.status-wait svg')).toHaveCount(1);
      await expect(options.filter({ hasText: /^Backlog$/ }).locator('.status-neutral svg')).toHaveCount(1);
      const todo = page.getByRole('checkbox', { name: 'To Do', exact: true });
      await todo.check();
      await expect(count).toHaveText('5');
      await expect(row('P96')).toHaveCount(1);
      await todo.uncheck();
      const backlog = page.getByRole('checkbox', { name: 'Backlog', exact: true });
      await backlog.check();
      await expect(count).toHaveText('1');
      await expect(row('–')).toContainText('Penyaring riwayat contoh');
      await expect(row('–')).toContainText('Alat Orchestrator');
      await expect(row('–')).toContainText('Dibahas setelah uji panel.');
      await expect(row('–').locator('a')).toHaveCount(0);

      if (width === 360) {
        await expect(page.locator('#task-head th').nth(1)).toHaveText('Status');
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await expect(page.locator('#data-status')).toBeHidden();
      assert.deepEqual(errors, []);

      await page.locator('#status-clear').click();
      await page.getByRole('checkbox', { name: 'Terhambat', exact: true }).check();
      await expect(count).toHaveText('1');
      await expect(row('P21j').locator('.status')).toHaveText('Terhambat');
      await page.getByRole('checkbox', { name: 'Terhambat', exact: true }).uncheck();
      await page.getByRole('checkbox', { name: 'Menunggu', exact: true }).check();
      await expect(count).toHaveText('1');
      await expect(row('P98').locator('.status')).toHaveText('Menunggu');
      await expect(row('P98').locator('.queue-rank')).toHaveCount(0);
      await page.locator('#status-trigger').click();
      if (width === 360) {
        await page.locator('#task-scroll').evaluate(scroll => scroll.scrollLeft = scroll.scrollWidth);
      }
      const wait = row('P98').getByText('Menunggu P49 digabung', { exact: true });
      await expect(wait).toBeInViewport();
      if (screenshotsDependensi) {
        await page.locator('.lanes-panel').evaluate(panel => panel.scrollIntoView({ block: 'center' }));
        await mkdir(screenshotsDependensi, { recursive: true });
        await page.screenshot({ path: join(screenshotsDependensi, `tugas-dependensi-${width}.png`) });
      }
      if (screenshots) {
        await page.locator('#status-trigger').click();
        await page.locator('#status-clear').click();
        await todo.check();
        await page.getByRole('checkbox', { name: 'Mendesak', exact: true }).check();
        await page.getByRole('checkbox', { name: 'Draf', exact: true }).check();
        await backlog.check();
        await page.locator('.lanes-panel').evaluate(panel => panel.scrollIntoView({ block: 'start' }));
        await mkdir(screenshots, { recursive: true });
        await page.screenshot({ path: join(screenshots, `tugas-status-${width}.png`) });
      }
    } finally {
      await browser.close();
    }
  });
}
