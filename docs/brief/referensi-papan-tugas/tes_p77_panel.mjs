import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { chromium, expect } from '@playwright/test';

let server;
let origin;
const screenshots = process.env.P77_QA_DIR;
const p79Screenshots = process.env.P79_QA_DIR;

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
  if (p79Screenshots) await mkdir(p79Screenshots, { recursive: true });
});
after(() => server?.kill());

for (const [width, columns] of [[1280, 3], [1100, 3], [1099, 2], [900, 2], [360, 1]]) {
  test(`Chrome ${width} px menampilkan enam kartu dalam ${columns} kolom`, async () => {
    const browser = await chromium.launch({ channel: 'chrome' });
    try {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(origin);
      const cards = page.locator('#agent-cards > .agent');
      await expect(cards).toHaveCount(6);
      await expect(cards.nth(4)).toContainText('Idle');
      await expect(cards.nth(5)).toContainText('Idle');

      const metrics = await cards.evaluateAll(nodes => nodes.map(card => {
        const rect = card.getBoundingClientRect();
        const title = card.querySelector('.agent-task');
        const progress = card.querySelector('.agent-progress');
        const slot = progress?.getBoundingClientRect();
        return {
          x: rect.x,
          y: rect.y,
          titleHeight: title?.getBoundingClientRect().height,
          tags: card.querySelectorAll('.agent-tags .meta-tag').length,
          slotBottom: slot?.bottom,
          slotHeight: slot?.height,
          height: rect.height,
          barY: progress?.querySelector('progress')?.getBoundingClientRect().y,
          percentY: progress?.querySelector('.meter-label strong')?.getBoundingClientRect().y,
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
          const withSlot = row.filter(card => card.slotHeight !== undefined);
          assert.ok(withSlot.every(card => card.slotHeight > 0));
          assert.equal(new Set(row.map(card => card.height)).size, 1);
          assert.equal(new Set(withBar.map(card => card.barY)).size, Math.min(1, withBar.length));
          assert.equal(new Set(withBar.map(card => card.percentY)).size, Math.min(1, withBar.length));
          assert.equal(new Set(withSlot.map(card => card.slotBottom)).size, Math.min(1, withSlot.length));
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

const states = [
  ['kondisi-sekarang', 4, false],
  ['enam-aktif', 6, true],
  ['semua-idle', 0, false],
  ['alat-pm-c6-idle', 5, true],
];

function scenario(source, active, pm) {
  const lockedSince = '2026-12-11T08:00:00+07:00';
  const tasks = [
    { code: 'P58', title: 'G5 · Payslip, Payslip saya, Kirim WA', status: 'held', queueStatus: 'draft' },
    { code: 'P60', title: 'G5 · Pindah data dan go-live', status: 'held', queueStatus: 'draft' },
  ].map(task => ({ ...task, modul: 'HRD', wait: 'Menunggu LOCK Owner' }));
  if (pm) {
    tasks.unshift({ code: 'P99', title: 'Perapian Monitoring Dashboard (contoh)', status: 'todo',
      queueStatus: 'ready', modul: 'Alat PM', lockedSince: '2026-12-13T08:00:00+07:00' });
  } else {
    tasks.unshift(
      { code: 'P55', title: 'G4 · Tunjangan dan penyesuaian', status: 'waiting', queueStatus: 'waiting',
        modul: 'HRD', lockedSince, wait: 'Menunggu P54 digabung' },
      { code: 'P57', title: 'G4 · Transfer karyawan', status: 'waiting', queueStatus: 'waiting',
        modul: 'HRD', lockedSince, wait: 'Menunggu P54, P56 digabung' },
    );
  }
  const agents = source.agents.map((agent, index) => {
    if (index >= active) return { code: agent.code, status: 'idle', priority: agent.priority, model: 'GPT 6.2 Sol · High' };
    if (agent.status !== 'idle') return agent;
    return { ...source.agents[0], code: agent.code, priority: agent.priority,
      task: index === 5 ? 'P57' : index === 4 ? 'P77' : 'P76',
      title: index === 5 ? 'G4 · Transfer karyawan' : 'Perapian alur contoh',
      branch: index === 5 ? 'codex/p57' : index === 4 ? 'codex/p77' : 'codex/p76' };
  });
  const documents = Object.fromEntries(tasks.map(task => [
    task.code.toLowerCase(), { brief: '/contoh/' + task.code },
  ]));
  return {
    ...source, modelExamples: undefined,
    model: { title: 'Claude Sonnet aktif', body: 'Balasan Orchestrator terkonfirmasi pukul 01.25 WIB' },
    tasks: [...tasks, ...source.tasks.filter(task => !task.queueStatus)],
    agents, queue: tasks, documents,
  };
}

test('P79: empat keadaan dan kolom Kode beku di HP', async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const width of [1500, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 950 }, hasTouch: width === 390 });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const source = await (await page.request.get(origin + '/api/data')).json();
      for (const [name, active, pm] of states) {
        await page.unrouteAll();
        const data = scenario(source, active, pm);
        await page.route('**/api/data', route => route.fulfill({ json: data }));
        await page.goto(origin);
        await expect(page.locator('h1')).toHaveText('Monitoring Dashboard');
        await expect(page).toHaveTitle('Monitoring Dashboard');
        assert.ok(await page.evaluate(async () => {
          await document.fonts.ready;
          return [...document.fonts].some(font => font.family.includes('Geist') && font.status === 'loaded');
        }));
        await expect(page.locator('#agent-count')).toHaveText(active + '/6 aktif');
        await expect(page.locator('.agent-idle')).toHaveCount(6 - active);
        assert.ok(await page.locator('.agent').evaluateAll(cards =>
          cards.every(card => card.getBoundingClientRect().height >= 352)));
        const c6 = page.locator('.agent').last();
        await expect(c6.getByText('Prioritas alat PM')).toBeVisible();
        if (active < 6) {
          await expect(c6.locator('.agent-idle-icon svg')).toBeVisible();
          const centered = await c6.evaluate(card => {
            const shell = card.getBoundingClientRect();
            const moon = card.querySelector('.agent-idle-icon').getBoundingClientRect();
            return Math.abs((shell.left + shell.width / 2) - (moon.left + moon.width / 2)) < 1;
          });
          assert.ok(centered);
        }

        const attention = page.locator('.attention');
        await expect(attention).toHaveAttribute('open', '');
        const lock = attention.locator('.attention-row').filter({ hasText: 'Lock requirement' });
        await expect(lock.locator('.attention-chip svg')).toHaveCount(2);
        const height = await lock.evaluate(row => row.getBoundingClientRect().height);
        assert.ok(width === 1500 ? height === 46 : height > 46);
        await attention.locator('summary').click();
        await expect(attention.locator('.attention-summary')).toHaveText(/Owner \d+ · Orchestrator \d+ · Agent \d+/);
        await expect(lock).toBeHidden();
        await attention.locator('summary').click();

        const rows = page.locator('#agent-queue-rows tr');
        await expect(rows).toHaveCount(data.queue.length);
        await expect(rows.locator('a')).toHaveText(data.queue.map(task => task.code));
        await expect(rows.locator('a')).toHaveCount(data.queue.length);
        await expect(rows.locator('.queue-requirement-col a, td a')).toHaveCount(0);
        await expect(rows.locator('.queue-pill').filter({ hasText: /^Belum antre$/ })).toHaveCount(2);
        if (pm) {
          await expect(rows.first()).toContainText('Siap jalan');
          await expect(rows.first()).toContainText(active === 6 ? 'Menunggu C#6 selesai' : 'Otomatis ke C#6');
          await expect(page.locator('#agent-next')).toContainText('P99 siap jalan');
        } else {
          await expect(rows.first()).toContainText('Menunggu P54 digabung');
          await expect(rows.first()).toContainText('Locked 11 Des');
        }

        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
        const codes = page.locator('#agent-queue-table .queue-code');
        if (width === 390) {
          const scroll = page.locator('#agent-queue-table');
          const positions = await scroll.evaluate(table => {
            const head = table.querySelector('thead .queue-code');
            const code = table.querySelector('tbody .queue-code');
            const title = code.nextElementSibling;
            const left = table.getBoundingClientRect().left + table.clientLeft;
            const initial = title.getBoundingClientRect().left;
            table.scrollLeft = 180;
            const first = { head: head.getBoundingClientRect().left, code: code.getBoundingClientRect().left };
            table.scrollLeft = 300;
            const second = { head: head.getBoundingClientRect().left, code: code.getBoundingClientRect().left };
            return { left, initial, first, second, title: title.getBoundingClientRect().left };
          });
          assert.deepEqual(positions.first, { head: positions.left, code: positions.left });
          assert.deepEqual(positions.second, positions.first);
          assert.equal(positions.title, positions.initial - 300);
        } else {
          await expect(codes.first()).toHaveCSS('position', 'static');
        }

        if (p79Screenshots) {
          if (width === 390) {
            await page.locator('#agent-queue-table').evaluate(table => {
              const code = table.querySelector('thead .queue-code');
              const status = table.querySelector('thead th:last-child');
              table.scrollLeft += status.getBoundingClientRect().left - code.getBoundingClientRect().right - 8;
            });
          }
          const queue = await page.locator('.agent-queue').boundingBox();
          const height = Math.ceil(queue.y + queue.height + 12);
          await page.evaluate(() => scrollTo(0, 0));
          await page.screenshot({ path: join(p79Screenshots, name + '-' + width + '.png'),
            fullPage: true, clip: { x: 0, y: 0, width, height } });
        }

        assert.deepEqual(errors, []);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
});
