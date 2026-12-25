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
const p80Screenshots = process.env.P80_QA_DIR;
const p81Screenshots = process.env.P81_QA_DIR;
const p93Screenshots = process.env.P93_QA_DIR;

before(async () => {
  server = spawn('python3', ['-B', '-c', [
    "import runpy",
    "panel = runpy.run_path('web-runner-ci.py')",
    "data = panel['snapshot_contoh']()",
    "data['agents'][0]['model'] = panel['model_agent']({'model': 'claude/claude-sonnet-5-5', 'effort': 'medium'})",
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
  if (p80Screenshots) await mkdir(p80Screenshots, { recursive: true });
  if (p81Screenshots) await mkdir(p81Screenshots, { recursive: true });
  if (p93Screenshots) await mkdir(p93Screenshots, { recursive: true });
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
      await expect(cards.nth(0).locator('.agent-model')).toHaveText('Claude Sonnet 5.5 · Medium');
      await expect(cards.nth(1).locator('.agent-model')).toHaveText('GPT 6.2 Sol · High');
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
      const screenshotDir = [360, 1280].includes(width) && p93Screenshots ? p93Screenshots : screenshots;
      if (screenshotDir) {
        const panel = await page.locator('#agent-cards').boundingBox();
        const height = Math.ceil(panel.y + panel.height + 12);
        if (height > page.viewportSize().height) await page.setViewportSize({ width, height });
        await page.screenshot({
          path: join(screenshotDir, `panel-${width}.png`),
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

for (const width of [1500, 640, 390, 360]) {
  test(`P80 Chrome ${width} px mempertahankan keterangan dan tautan Tugas`, async () => {
    const browser = await chromium.launch({ channel: 'chrome' });
    try {
      const page = await browser.newPage({
        viewport: { width, height: 960 },
        hasTouch: width <= 640,
        isMobile: width <= 640,
      });
      const source = await (await page.request.get(origin + '/api/data')).json();
      const data = scenario(source, 5, true);
      const task = data.tasks.find(item => item.code === 'P47');
      task.title = 'Riwayat tugas dan dokumen contoh';
      data.documents.p47 = { brief: '/contoh/brief', dev: '/contoh/dev', qa: '/contoh/qa' };
      const plainTask = data.tasks.find(item => !data.documents[item.code.toLowerCase()]);
      assert.ok(plainTask, 'Data contoh harus memiliki kode tanpa brief');
      await page.route('**/api/data', route => route.fulfill({ json: data }));
      await page.goto(origin);
      await expect(page.locator('#agent-count')).toHaveText('5/6 aktif');

      const guide = page.locator('#ci-guide');
      const summary = guide.locator('summary');
      const guideBody = guide.getByRole('heading', { name: 'Antrean agent' });
      const taskTab = page.getByRole('tab', { name: /^Tugas/ });
      const screenshot = async (state) => {
        if (p80Screenshots && [1500, 390].includes(width)) {
          await page.screenshot({ path: join(p80Screenshots, `${state}-${width}.png`) });
        }
      };
      assert.ok(await guide.evaluate(node => node === document.querySelector('main').lastElementChild));
      await expect(page.locator('.agent-queue .queue-legend')).toHaveCount(0);
      await expect(summary).toHaveText('Keterangan antrean dan cara baca angka');
      await expect(guide).toHaveJSProperty('open', false);
      await expect(guideBody).toBeHidden();
      await taskTab.click();
      await expect(summary).toBeVisible();
      await guide.evaluate(node => node.scrollIntoView({ block: 'end' }));
      await screenshot('keterangan-tertutup');

      await summary.click();
      await expect(guide).toHaveJSProperty('open', true);
      await expect(guideBody).toBeVisible();
      const boxes = guide.locator('.queue-legend > div');
      await expect(boxes.locator('h3')).toHaveText(['Requirement', 'Status antrean', 'Agent prioritas']);
      await expect(guide.locator('.queue-legend p > :last-child')).toHaveCount(6);
      await expect(guide.locator('dl dd')).toHaveCount(7);
      const layout = await guide.evaluate(node => {
        const panels = [...node.querySelectorAll('.queue-legend > div')];
        const rows = [...node.querySelectorAll('.queue-legend p, dl > div')];
        return {
          boxColumns: new Set(panels.map(panel => panel.getBoundingClientRect().x)).size,
          stacked: rows.every(row => {
            const [label, description] = row.children;
            return description.getBoundingClientRect().top >= label.getBoundingClientRect().bottom;
          }),
          sideBySide: rows.every(row => {
            const [label, description] = row.children;
            return description.getBoundingClientRect().left > label.getBoundingClientRect().left;
          }),
          punctuation: rows.every(row => row.lastElementChild.textContent.endsWith('.')),
          fits: [...node.querySelectorAll('summary, section, .queue-legend > div, .queue-legend p, dl > div')]
            .every(item => item.scrollWidth <= item.clientWidth),
        };
      });
      assert.equal(layout.boxColumns, width <= 640 ? 1 : 3);
      assert.ok(width <= 640 ? layout.stacked : layout.sideBySide);
      assert.ok(layout.punctuation && layout.fits);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);

      data.agents[0] = { ...data.agents[0], status: 'idle' };
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      await expect(page.locator('#agent-count')).toHaveText('4/6 aktif');
      await expect(guide).toHaveJSProperty('open', true);
      for (const tab of await page.getByRole('tab').all()) {
        await tab.click();
        await expect(summary).toBeVisible();
        await expect(guide).toHaveJSProperty('open', true);
      }
      if (width === 390) {
        const openedHeight = await guide.evaluate(node => Math.ceil(node.getBoundingClientRect().height));
        await page.setViewportSize({ width, height: openedHeight + 70 });
      }
      await guide.evaluate(node => node.scrollIntoView({ block: 'end' }));
      await screenshot('keterangan-terbuka');
      await summary.click();
      await expect(guide).toHaveJSProperty('open', false);

      await taskTab.click();
      const tasks = page.locator('#task-rows');
      const row = tasks.getByRole('row').filter({ has: page.getByRole('link', { name: 'P47', exact: true }) });
      const title = row.locator('.task-table-title');
      await expect(title).toHaveText(task.title);
      await expect(row.getByRole('link', { name: task.title, exact: true })).toHaveCount(0);
      await expect(tasks.getByRole('rowheader', { name: plainTask.code, exact: true }).getByRole('link')).toHaveCount(0);
      const styles = await row.evaluate(node => {
        const title = node.querySelector('.task-table-title');
        return {
          title: [getComputedStyle(title).color, getComputedStyle(title).textDecorationLine],
          links: [...node.querySelectorAll('a')].map(link => [
            getComputedStyle(link).color, getComputedStyle(link).textDecorationLine,
          ]),
          strong: getComputedStyle(node).getPropertyValue('--strong').trim(),
        };
      });
      const rgb = styles.strong.slice(1).match(/../g).map(channel => parseInt(channel, 16));
      const strong = `rgb(${rgb.join(', ')})`;
      assert.deepEqual(styles.title, [strong, 'none']);
      assert.deepEqual(styles.links, Array.from({ length: 3 }, () => [strong, 'underline']));
      for (const [name, path] of [['P47', 'brief'], ['Catatan pengerjaan', 'dev'], ['Hasil uji', 'qa']]) {
        await expect(row.getByRole('link', { name, exact: true })).toHaveAttribute('href', '/contoh/' + path);
      }
      if (width === 390) await page.setViewportSize({ width, height: 800 });
      await page.locator('#task-scroll').evaluate(scroll => {
        scroll.closest('.lanes-panel').scrollIntoView({ block: 'start' });
        scroll.scrollLeft = matchMedia('(max-width: 640px)').matches ? 214 : 0;
      });
      await screenshot('tabel-tugas');
    } finally {
      await browser.close();
    }
  });
}

for (const width of [1440, 1280, 390, 360]) {
  test('P81 Chrome ' + width + ' px menampilkan status dan keterangan agent', async () => {
    const browser = await chromium.launch({ channel: 'chrome' });
    try {
      const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: width <= 390 });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const source = await (await page.request.get(origin + '/api/data')).json();
      const base = {
        status: 'done',
        model: 'GPT 6.2 Sol · Medium',
        progress: { percent: 100, step: '6/6', now: 'Laporan contoh tersedia', updatedAt: '2026-12-13T06:00:00+07:00' },
        stages: { agent: 'pass', push: 'pass', ci: 'pass', main: 'pending' },
        notice: 'review',
        quietMinutes: 31,
        stale: true,
      };
      const held = { reason: 'Menunggu tinjauan laporan contoh', since: '2026-12-13T06:12:00+07:00' };
      const examples = [
        { held },
        {},
        { quietMinutes: 30 },
        { status: 'waitingCI', notice: 'ci_pending', ci: { status: 'running', duration: 5 },
          stages: { ...base.stages, ci: 'running' } },
        { notice: 'staging', held, stages: { ...base.stages, main: 'pass', staging: 'pass', owner: 'running' } },
        { notice: 'ci_start', stages: { ...base.stages, ci: 'pending' } },
      ];
      const data = {
        ...source,
        asOf: '2026-12-13T07:46:00+07:00',
        agents: examples.map((example, i) => ({
          ...base, ...example, code: 'C#' + (i + 1),
          task: 'P90' + (i + 1), title: 'Tugas contoh ' + (i + 1), branch: 'codex/p90' + (i + 1),
        })),
      };
      await page.route('**/api/data', route => route.fulfill({ json: data }));
      await page.goto(origin);
      const cards = page.locator('#agent-cards > .agent');
      const row = i => cards.nth(i).locator('.agent-wait');
      await expect(row(0)).toHaveText('▸ Menunggu tinjauan laporan contoh · sejak 06:12');
      await expect(row(1)).toHaveText('▸ Perlu dicek · 31 menit tanpa kabar');
      await expect(row(1)).toHaveClass('agent-wait stage-fail');
      await expect(row(2)).toHaveText('▸ Menunggu Orchestrator meninjau dan menggabungkan');
      await expect(row(2)).toHaveClass('agent-wait stage-pending');
      await expect(row(3)).toHaveText('▸ Menunggu tes CI');
      await expect(row(3)).toHaveClass('agent-wait');
      await expect(row(4)).toHaveText('▸ Digabung · Menunggu uji Owner');
      await expect(row(4)).toHaveClass('agent-wait stage-pass');
      await expect(row(5)).toHaveText('▸ Perlu dicek · 31 menit tanpa kabar');
      await expect(cards.nth(0).locator('.agent-now')).toContainText('Terakhir');
      await expect(cards.locator('.stale-label')).toHaveText(['· Data lama']);
      await expect(cards.nth(1).locator('progress')).toHaveAccessibleName('Progres agent');
      await expect(cards.nth(3).locator('progress')).toHaveAccessibleName('Progres terakhir, data lama');
      await expect(cards.nth(3)).toHaveClass('surface agent stale');
      await expect(cards.nth(1)).toHaveClass('surface agent');

      const guide = page.locator('#ci-guide');
      await guide.locator('summary').click();
      const explanation = guide.locator('[aria-labelledby="queue-guide-title"] dl');
      await expect(explanation).toHaveText('Status agent Selesai: Kuning berarti tugas sengaja tertahan dan alasannya tercatat. Merah berarti perlu dicek setelah lebih dari 30 menit tanpa gerakan dan tanpa alasan tertulis.');
      assert.ok(await explanation.evaluate(node => node.scrollWidth <= node.clientWidth));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      const color = locator => locator.evaluate(node => getComputedStyle(node).color);
      assert.equal(await color(row(0)), await color(explanation.getByText('Kuning')));
      assert.equal(await color(row(1)), await color(explanation.getByText('Merah')));
      assert.equal(await color(row(2)), await color(cards.nth(2).locator('.agent-stage.stage-pending').first()));
      assert.equal(await color(row(4)), await color(cards.nth(4).locator('.agent-stage.stage-pass').first()));
      assert.equal(new Set(await Promise.all([0, 1, 2, 4].map(i => color(row(i))))).size, 4);

      if (p81Screenshots && [1440, 390].includes(width)) {
        await page.evaluate(() => scrollTo(0, 0));
        for (const [name, section] of [['kartu', page.locator('#agent-cards')], ['keterangan', guide]]) {
          const box = await section.boundingBox();
          const y = Math.floor(box.y);
          await page.screenshot({
            path: join(p81Screenshots, name + '-' + width + '.png'),
            fullPage: true,
            clip: { x: 0, y, width, height: Math.ceil(box.y + box.height) - y },
          });
        }
      }

      data.agents[0].held = { ...held, reason: 'Pemeriksaan'.repeat(24), since: '2026-12-12T06:12:00+07:00' };
      data.agents[4].notice = 'production';
      data.agents[5].held = { reason: 'Rusak', since: 'keliru' };
      data.agents[5].quietMinutes = 30;
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      await expect(row(0)).toContainText('· sejak 12 Des 06:12');
      assert.ok(await row(0).evaluate(node => node.scrollWidth <= node.clientWidth));
      await expect(row(4)).toHaveText('▸ Digabung · Menunggu uji Owner');
      await expect(row(5)).toHaveText('▸ Menunggu Orchestrator menjalankan tes CI');
      await expect(row(5)).toHaveClass('agent-wait stage-pending');
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
    }
  });
}

for (const width of [1280, 360]) {
  test('P152 Chrome ' + width + ' px menampilkan riwayat penjawab dan menandai di luar rantai', async () => {
    const browser = await chromium.launch({ channel: 'chrome' });
    try {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const data = await (await page.request.get(origin + '/api/data')).json();
      data.agents[0].modelHistory = [
        { name: 'GPT 6.2 Sol', requests: 12, outputTokens: 3400, outside: false },
        { name: '⚠ Claude Haiku 5.5 (di luar rantai)', requests: 1, outputTokens: 5, outside: true },
      ];
      await page.route('**/api/data', route => route.fulfill({ json: data }));
      await page.goto(origin);
      const card = page.locator('#agent-cards > .agent').first();
      await expect(card.locator('.agent-history span').first())
        .toHaveText('GPT 6.2 Sol · 12 permintaan · 3.400 token keluaran');
      await expect(card.locator('.agent-history .stage-fail')).toContainText('di luar rantai');
      await expect(card).toHaveClass(/agent-outside/);
      await expect(page.locator('#agent-cards > .agent').nth(1)).not.toHaveClass(/agent-outside/);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      if (process.env.P152_QA_DIR) await card.screenshot({ path: join(process.env.P152_QA_DIR, 'kartu-' + width + '.png') });
    } finally {
      await browser.close();
    }
  });
}
