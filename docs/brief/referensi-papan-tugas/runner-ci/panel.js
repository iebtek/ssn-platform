
const windowMinutes = 1440;
const number = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });
const tanggal = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short' });
const jamWib = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const statusLabels = { pass: 'Lulus', fail: 'Gagal', running: 'Berjalan', queued: 'Antre', cancelled: 'Dibatalkan', skipped: 'Dilewati', neutral: 'Selesai' };
const byId = id => document.getElementById(id);
const fmt = value => typeof value === 'number' ? number.format(value) : '–';
const durasi = value => typeof value === 'number' ? `${fmt(value)} menit` : '–';
const sumDuration = list => list.reduce((total, job) => total + job.duration, 0);
const failures = list => list.filter(job => job.status === 'fail');
let snapshot;
let tasks = [];
let tasksByCode = new Map();
let agentsByTask = new Map();

function percentile(items, fraction) {
  const sorted = items.map(job => job.wait).filter(value => typeof value === 'number').sort((a, b) => a - b);
  if (!sorted.length) return null;
  const index = (sorted.length - 1) * fraction;
  const low = Math.floor(index);
  return sorted[low] + (sorted[Math.ceil(index)] - sorted[low]) * (index - low);
}
function jam(value) {
  return jamWib.format(new Date(value)).replace(':', '.');
}
function time(value) {
  const date = new Date(value);
  return `${tanggal.format(date)} ${jam(date)}`;
}
function timeSpan(job) {
  const end = tanggal.format(new Date(job.start)) === tanggal.format(new Date(job.end)) ? jam(job.end) : time(job.end);
  return `${time(job.start)} – ${end}`;
}
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function cell(row, text, className) {
  const node = element('td', className, text);
  row.append(node);
  return node;
}
function rowTitle(row) {
  const node = element('th');
  node.scope = 'row';
  row.append(node);
  return node;
}
function badge(job) {
  const label = element('span', `status status-${job.status}`);
  const mark = element('i', `swatch ${job.status}`);
  mark.setAttribute('aria-hidden', 'true');
  label.append(mark, statusLabels[job.status] ?? '–');
  return label;
}
function taskIdentity(slotId, job, showJob) {
  const identity = element('div', 'identity');
  const slot = element('span', 'slot-id', slotId);
  const body = element('span');
  if (job) {
    body.append(element('span', 'task-title', job.taskTitle));
    if (showJob) {
      const meta = element('span', 'job-meta');
      meta.append(`${job.name} · `, element('code', '', job.branch), ' · ', element('strong', '', durasi(job.duration)));
      body.append(meta);
    }
  } else {
    body.append(element('span', 'empty-label', 'Tidak ada job'));
  }
  identity.append(slot, body);
  return identity;
}

const icons = {
  moon: '<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z"/><path d="M15 3h3l-3 3.5h3M19 9h2.2l-2.2 2.5h2.2" stroke-width="1.4"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  pencil: '<path d="M12 20h9m-4.5-16.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  play: '<path d="m9 5 11 7-11 7V5Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  question: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2-3 4m.1 3h.01"/>',
  stop: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
  pause: '<path d="M9 5v14m6-14v14" stroke-width="3"/>',
  minus: '<circle cx="12" cy="12" r="9"/><path d="M9 12h6"/>',
  alert: '<path d="M10.3 4.9 3 17.6a2 2 0 0 0 1.7 3h14.6a2 2 0 0 0 1.7-3L13.7 4.9a2 2 0 0 0-3.4 0ZM12 9v4m0 4h.01"/>',
  blocked: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  filter: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8m-4-4v8"/>',
};
const agentStatuses = {
  working: ['Sedang bekerja', 'running', 'play'],
  waitingCI: ['Menunggu tes CI', 'wait', 'clock'],
  done: ['Selesai', 'pass', 'check'],
  asking: ['Bertanya ke Orchestrator', 'wait', 'question'],
  stopped: ['Berhenti', 'fail', 'stop'],
  idle: ['Idle', 'neutral', 'moon'],
};
const taskStatuses = {
  active: ['Berjalan', 'running', 'play'],
  urgent: ['Mendesak', 'fail', 'alert'],
  pm: ['Menunggu Orchestrator', 'wait', 'clock'],
  owner: ['Menunggu Owner', 'wait', 'clock'],
  todo: ['To Do', 'wait', 'clock'],
  waiting: ['Menunggu', 'running', 'clock'],
  held: ['Draf', 'neutral', 'pause'],
  backlog: ['Backlog', 'neutral', 'list'],
  blocked: ['Terhambat', 'fail', 'blocked'],
  done: ['Selesai', 'pass', 'check'],
};
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = icons[name];
  return svg;
}
function statusPill([label, tone, symbol]) {
  const pill = element('span', `status status-${tone}`);
  pill.append(icon(symbol), label);
  return pill;
}

function elapsed(minutes) {
  if (minutes < 1) return 'kurang dari 1 menit';
  const whole = Math.floor(minutes);
  return whole >= 60 && whole % 60 === 0 ? `${whole / 60} jam` : `${whole} menit`;
}
const agentStages = { agent: 'Agent', push: 'Push', ci: 'Tes CI', main: 'Main', staging: 'Staging', owner: 'OK Owner', production: 'Production' };
const stageStatus = { pass: ['✓', 'Selesai'], fail: ['×', 'Gagal'], running: ['◐', 'Berjalan'], pending: ['○', 'Belum'] };
const taskTagClasses = { modul: 'tag-module', epic: 'tag-epic' };
const agentNotices = {
  review: 'Menunggu Orchestrator meninjau dan menggabungkan',
  release: 'Menunggu rilis Produksi',
  staging: 'Menunggu uji Owner',
  production: 'Menunggu uji Owner di Produksi',
  done: 'Selesai',
  ci_pending: 'Menunggu tes CI',
  ci_failed: 'Tes CI gagal',
  ci_start: 'Menunggu Orchestrator menjalankan tes CI',
  main_pending: 'Menunggu tes CI Main',
  main_failed: 'Tes CI Main gagal',
};
function stageLine(states) {
  const line = element('p', 'agent-stages');
  for (const [key, name] of Object.entries(agentStages)) {
    const state = states?.[key] ?? 'pending';
    const [symbol, label] = stageStatus[state];
    const stage = element('span', `agent-stage stage-${state}`);
    const visible = element('span', '', `${symbol} ${name}`);
    visible.setAttribute('aria-hidden', 'true');
    stage.append(visible, element('span', 'sr-only', `${name} ${label}. `));
    line.append(stage);
  }
  return line;
}

const hariWib = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'full' });

function agentNotice(agent, reference) {
  const held = agent.held;
  if (agent.status === 'done' && agent.stages?.main === 'pending' && held?.reason) {
    const since = new Date(held.since);
    if (Number.isFinite(since.getTime())) {
      const date = hariWib.format(since) === hariWib.format(reference) ? '' : `${tanggal.format(since)} `;
      return [`${held.reason} · sejak ${date}${jamWib.format(since).replace('.', ':')}`, ''];
    }
  }
  if (agent.stages?.main === 'pass' && ['staging', 'production'].includes(agent.notice)) {
    return ['Digabung · Menunggu uji Owner', 'stage-pass'];
  }
  const label = agentNotices[agent.notice];
  if (!label) return null;
  if (['review', 'ci_start'].includes(agent.notice)) {
    const ciPending = ['running', 'queued'].includes(agent.ci?.status) || agent.stages?.ci === 'running';
    if (agent.status === 'done' && agent.stages?.main === 'pending' && !ciPending && agent.quietMinutes > 30) {
      return [`Perlu dicek · ${fmt(agent.quietMinutes)} menit tanpa kabar`, 'stage-fail'];
    }
    return [label, 'stage-pending'];
  }
  const tone = agent.notice === 'done' ? 'stage-pass' : agent.notice.endsWith('_failed') ? 'stage-fail' : '';
  return [label, tone];
}

function agentCard(agent) {
  const stale = agent.status !== 'done' && agent.stale;
  const card = element('article', stale ? 'surface agent stale' : 'surface agent');
  const head = element('header', 'agent-head');
  const status = statusPill(agentStatuses[agent.status]);
  status.classList.add('agent-status');
  head.append(element('h2', '', `Agent ${agent.code}`));
  if (agent.model || agent.priority === 'Alat PM') {
    const model = element('span', 'agent-model', agent.model);
    if (agent.priority === 'Alat PM') model.append(priorityTag());
    head.append(model);
  }
  head.append(status);
  const top = element('div', 'agent-top');
  const detail = element('div', 'agent-detail');
  top.append(head);
  card.append(top);
  if (agent.status === 'idle') {
    card.classList.add('agent-idle');
    const body = element('div', 'agent-idle-body');
    const moon = element('span', 'agent-idle-icon');
    moon.append(icon('moon'));
    body.append(moon, element('strong', '', 'Idle'), element('span', 'small', 'Siap menerima tugas berikutnya'));
    card.append(body);
    return card;
  }
  const task = tasksByCode.get(agent.task?.toLowerCase());
  if (agent.task) {
    top.append(element('p', 'agent-task', task ? `${task.code} ${task.title}` : [agent.task, agent.title].filter(Boolean).join(" ")),
      element('code', 'agent-branch', agent.branch));
    const tags = element('p', 'agent-tags');
    for (const [key, tagClass] of Object.entries(taskTagClasses)) {
      if (agent[key]) tags.append(element('span', `meta-tag ${tagClass}`, agent[key]));
    }
    if (tags.childElementCount) top.append(tags);
  }
  if (agent.modelHistory?.length) {
    const history = element('p', 'agent-history', 'Penjawab:');
    for (const item of agent.modelHistory) {
      history.append(element('span', item.outside ? 'stage-fail' : '',
        [item.name, fmt(item.requests) + ' permintaan', fmt(item.outputTokens) + ' token keluaran'].join(' · ')));
    }
    if (agent.modelHistory.some(item => item.outside)) card.classList.add('agent-outside');
    top.append(history);
  }
  const progress = element('div', 'agent-progress');
  if (agent.progress) {
    const p = agent.progress;
    if (p.percent !== null) {
      const bar = element('progress');
      bar.max = 100;
      bar.value = p.percent;
      bar.setAttribute('aria-label', stale ? 'Progres terakhir, data lama' : 'Progres agent');
      const meterLabel = element('div', 'meter-label');
      meterLabel.append(element('strong', '', `${p.percent}%`), p.step ? `Langkah ${p.step}` : '');
      progress.append(bar, meterLabel);
    }
  } else if (agent.status === 'working') {
    progress.append(element('p', 'small', 'Menunggu progres baru'));
  }
  if (agent.estimate) {
    const label = agent.estimate.kind === 'ci' ? 'Tes CI' : 'Pekerjaan agent';
    const reference = snapshot.example ? Date.parse(snapshot.asOf) : Date.now();
    const minutes = (Date.parse(agent.estimate.at) - reference) / 60000;
    if (minutes > 0) progress.append(element('p', 'agent-eta',
      `Perkiraan · ${label} sekitar ${jam(new Date(agent.estimate.at))} WIB · ±${fmt(Math.ceil(minutes))} menit lagi`));
  }
  card.append(progress);
  if (agent.task) {
    card.append(stageLine(agent.stages), detail);
    const reference = snapshot.example ? Date.parse(snapshot.asOf) : Date.now();
    const notice = agentNotice(agent, reference);
    if (notice) {
      const [message, tone] = notice;
      detail.append(element('p', ['agent-wait', tone].filter(Boolean).join(' '), `▸ ${message}`));
    }
  }
  if (agent.progress) {
    const p = agent.progress;
    if (p.now) {
      const now = element('p', 'agent-now');
      now.append(element('strong', '', stale || agent.status === 'done' ? 'Terakhir' : 'Sekarang'), ` · ${p.now}`);
      detail.append(now);
    }
    const reference = snapshot.example ? Date.parse(snapshot.asOf) : Date.now();
    const minutes = Math.max(0, (reference - Date.parse(p.updatedAt)) / 60000);
    const update = element('p', 'agent-update small');
    const label = element('span', '', `Diperbarui ${elapsed(minutes)} lalu`);
    label.tabIndex = 0;
    label.title = `${time(p.updatedAt)} WIB`;
    label.dataset.tooltip = label.title;
    enableTextTooltip(label);
    update.append(label);
    if (stale) update.append(element('span', 'stale-label', '· Data lama'));
    card.append(update);
  }
  if (agent.ci) {
    const ci = element('p', 'agent-ci');
    const duration = agent.ci.duration;
    ci.append(element('span', 'small', 'Tes CI terakhir'), badge(agent.ci));
    if (typeof duration === 'number') ci.append(element('span', 'small', elapsed(duration)));
    if (agent.ci.run) ci.append(element('code', '', `#${agent.ci.run}`));
    card.append(ci);
  }
  return card;
}

function renderModel() {
  const select = byId('sim-model');
  const examples = snapshot.example ? snapshot.modelExamples : null;
  byId('model-example-switch').hidden = !examples;
  const model = examples?.[select.value] ?? snapshot.model;
  const line = byId('model-event');
  const text = model ? `${model.title} · ${model.body}` : '';
  if (line.textContent !== text) {
    line.replaceChildren();
    if (model) line.append(element('strong', '', model.title), ` · ${model.body}`);
  }
  line.hidden = !model;
}
byId('sim-model').addEventListener('change', renderModel);

function renderAttention() {
  const { tasks: owner, staging, main, review } = snapshot.attention;
  const drafts = snapshot.queue.filter(task => task.queueStatus === 'draft').map(task => task.code);
  const other = owner.filter(code => !staging.includes(code) && !main.includes(code));
  const questions = snapshot.agents.filter(agent => agent.status === 'asking')
    .map(agent => [agent.code, agent.task].filter(Boolean).join(' · '));
  const groups = [
    ['Owner', 'Uji di Staging', staging],
    ['Owner', 'Lock requirement', drafts, true],
    ['Owner', 'Cek temuan', other],
    ['Orchestrator', 'Tinjau dan gabungkan', review],
    ['Orchestrator', 'Pantau CI main', main],
    ['Agent', 'Pertanyaan agent', questions],
  ].filter(([, , codes]) => codes.length);
  const roles = ['Owner', 'Orchestrator', 'Agent'];
  byId('attention-count').textContent = groups.length;
  byId('attention-summary').textContent = roles.map(role =>
    role + ' ' + groups.filter(([group]) => group === role).length).join(' · ');
  const attention = byId('attention-rows');
  attention.replaceChildren();
  for (const [role, action, codes, locked] of groups) {
    const row = element('div', 'attention-row');
    const chips = element('span', 'attention-chips');
    for (const code of codes) {
      const chip = element('span', locked ? 'attention-chip attention-chip-lock' : 'attention-chip');
      if (locked) chip.append(icon('lock'));
      chip.append(code);
      chips.append(chip);
    }
    row.append(element('span', 'attention-role attention-' + role.toLowerCase(), role),
      element('strong', '', action), chips);
    attention.append(row);
  }
  if (!groups.length) attention.append(element('p', 'small attention-message', 'Tidak ada yang menunggu Anda.'));
}

const tooltip = byId('chart-tooltip');
let activeMark;
function showTooltip(mark, job) {
  activeMark?.classList.remove('mark-active');
  activeMark = mark;
  mark.classList.add('mark-active');
  tooltip.dataset.job = job.status;
  tooltip.firstElementChild.textContent = `${job.name} · ${statusLabels[job.status]} · ${durasi(job.duration)}`;
  tooltip.lastElementChild.textContent = `Slot ${job.slot} · ${job.taskTitle} · ${job.branch} · ${timeSpan(job)} WIB · Antre ${durasi(job.wait)}${job.run ? ` · Run #${job.run}` : ''}`;
  positionTooltip(mark);
}
function positionTooltip(target) {
  tooltip.hidden = false;
  const anchor = target.getBoundingClientRect();
  const width = tooltip.offsetWidth;
  const height = tooltip.offsetHeight;
  const left = Math.max(8, Math.min(anchor.left + anchor.width / 2 - width / 2, innerWidth - width - 8));
  const preferredTop = anchor.top - height - 4 >= 8 ? anchor.top - height - 4 : anchor.bottom + 4;
  tooltip.style.left = `${left}px`;
  tooltip.style.top = `${Math.max(8, Math.min(preferredTop, innerHeight - height - 8))}px`;
}
function hideTooltip() {
  activeMark?.classList.remove('mark-active');
  activeMark = undefined;
  delete tooltip.dataset.job;
  tooltip.hidden = true;
}
function timeline(slot) {
  const track = element('div', 'track');
  const marks = slot.map(job => {
    const mark = element('button', `job-mark ${job.status}`);
    mark.type = 'button';
    mark.style.setProperty('--start', job.startMinute);
    mark.style.setProperty('--duration', Math.max(job.windowDuration, .2));
    mark.setAttribute('aria-label', `${job.name}, ${job.taskTitle}, ${job.branch}, ${statusLabels[job.status]}, ${timeSpan(job)} WIB, ${durasi(job.duration)}, antre ${durasi(job.wait)}`);
    mark.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') showTooltip(mark, job);
    });
    mark.addEventListener('focus', () => showTooltip(mark, job));
    mark.addEventListener('blur', hideTooltip);
    mark.addEventListener('click', () => showTooltip(mark, job));
    track.append(mark);
    return { mark, job };
  });
  if (marks.length) {
    const showNearest = event => {
      if (event.target.closest('.job-mark')) {
        const match = marks.find(({ mark }) => mark === event.target);
        if (match) showTooltip(match.mark, match.job);
        return;
      }
      let nearest;
      let distance = 12;
      for (const entry of marks) {
        const { left, right } = entry.mark.getBoundingClientRect();
        const gap = Math.max(left - event.clientX, event.clientX - right, 0);
        if (gap < distance) {
          nearest = entry;
          distance = gap;
        }
      }
      if (nearest) showTooltip(nearest.mark, nearest.job);
      else hideTooltip();
    };
    track.addEventListener('pointermove', event => {
      if (event.pointerType !== 'touch') showNearest(event);
    });
    track.addEventListener('pointerleave', () => {
      if (!track.contains(document.activeElement)) hideTooltip();
    });
    track.addEventListener('click', event => {
      if (event.target === track) showNearest(event);
    });
  }
  return track;
}
document.addEventListener('pointerdown', event => {
  if (!event.target.closest('.track, .cell-text[tabindex], .identity [tabindex], .agent-update [tabindex]')) hideTooltip();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') hideTooltip();
});
document.addEventListener('scroll', hideTooltip, true);
window.addEventListener('resize', () => {
  hideTooltip();
  refreshQueueHint();
  refreshTextTooltips(byId('agent-queue-rows'));
});

function wrappedCell(row, text, tag = 'span') {
  const node = element(tag, 'cell-text', text);
  enableTextTooltip(node);
  cell(row).append(node);
}

function renderCi() {
  for (const id of ['slot-rows', 'history-rows', 'type-rows']) byId(id).replaceChildren();
  const jobs = snapshot.jobs;
  const slots = Array.from({ length: snapshot.slotCount }, (_, i) => jobs.filter(job => Number(job.slot) === i + 1));
  const jobNames = [...new Set(jobs.map(job => job.name))];
  const { peak, occupied, minutes, failed } = snapshot.stats;
  const p50 = percentile(jobs, .5);
  const summary = {
    'peak-jobs': peak, 'wait-p50': fmt(p50), 'wait-p90': fmt(percentile(jobs, .9)),
    'failed-jobs': failed, 'total-jobs': jobs.length, 'total-minutes': fmt(minutes),
    'used-slots': `${occupied}/${snapshot.slotCount}`, 'capacity-peak': peak,
    'warning-p50': fmt(p50), 'slot-count': snapshot.slotCount,
  };
  for (const [id, value] of Object.entries(summary)) byId(id).textContent = value;
  byId('capacity-meter').max = snapshot.slotCount;
  byId('capacity-meter').value = occupied;
  byId('slot-table').setAttribute('aria-label', `${snapshot.slotCount} slot GitHub`);
  byId('queue-warning').hidden = !(p50 > 5) || !byId('data-status').hidden;
  byId('wait-p50').classList.toggle('wait-high', p50 > 5);
  const beginning = new Date(Date.parse(snapshot.asOf) - windowMinutes * 60000);
  byId('axis').replaceChildren(...[0, 6, 12, 18, 24].map(hours =>
    element('span', '', jam(new Date(+beginning + hours * 3600000)))));
  slots.forEach((slot, index) => {
    const row = byId('slot-rows').insertRow();
    const slotId = String(index + 1).padStart(2, '0');
    const current = slot.find(job => job.status === 'running');
    rowTitle(row).append(taskIdentity(slotId, current, true));
    const status = cell(row);
    if (current) status.append(badge(current));
    cell(row).append(timeline(slot));
    cell(row, `${fmt(slot.reduce((total, job) => total + job.windowDuration, 0) / windowMinutes * 100)}%`, 'numeric');
    cell(row, slot.length, 'numeric');
    const count = failures(slot).length;
    cell(row, count, count ? 'numeric has-fails' : 'numeric');
    const wait = percentile(slot, .5);
    cell(row, fmt(wait), 'numeric');
  });

  for (const job of [...jobs].reverse()) {
    const row = byId('history-rows').insertRow();
    rowTitle(row).append(taskIdentity(job.slot, job, false));
    cell(row).append(badge(job));
    wrappedCell(row, job.name);
    wrappedCell(row, job.branch, 'code');
    cell(row, timeSpan(job));
    cell(row, durasi(job.duration), 'numeric');
    cell(row, durasi(job.wait), 'numeric');
  }
  for (const name of jobNames) {
    const group = jobs.filter(job => job.name === name);
    const finished = group.filter(job => job.status !== 'running' && job.status !== 'queued');
    const failed = failures(group);
    const lastFailure = failed.reduce((latest, job) => !latest || job.end > latest.end ? job : latest, null);
    const row = byId('type-rows').insertRow();
    const title = element('span', 'cell-text', name);
    enableTextTooltip(title);
    rowTitle(row).append(title);
    cell(row, durasi(finished.length ? Math.round(sumDuration(finished) / finished.length) : null), 'numeric');
    cell(row, durasi(percentile(group, .5)), 'numeric');
    cell(row, failed.length, failed.length ? 'numeric has-fails' : 'numeric');
    wrappedCell(row, lastFailure?.branch ?? '–', 'code');
  }

  for (const node of document.querySelectorAll('.identity .task-title, .identity .job-meta')) enableTextTooltip(node);
  for (const [id, span] of [['history-rows', 7], ['type-rows', 5]]) {
    if (!byId(id).rows.length) cell(byId(id).insertRow(), 'Tidak ada job dalam 24 jam.', 'small').colSpan = span;
  }
}

const taskQuery = matchMedia('(max-width: 920px)');
const pageSizes = [25, 50, 75, 100];
const todoPreview = 3;
const filters = new Set();
const statusFilter = byId('status-filter');
const taskPanel = byId('panel-tasks');
const taskScroll = byId('task-scroll');
const taskBody = byId('task-rows');
const todoFold = byId('todo-fold');
const doneFold = byId('done-fold');
const pageSize = byId('task-page-size');
let page = 1;
let pageCount = 1;
let todoOpen = false;
let doneOpen = false;

function revealText(node) {
  hideTooltip();
  tooltip.firstElementChild.textContent = '';
  tooltip.lastElementChild.textContent = node.dataset.tooltip ?? node.textContent;
  positionTooltip(node);
}
function enableTextTooltip(node) {
  node.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'touch' && node.hasAttribute('tabindex')) revealText(node);
  });
  node.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'touch' && document.activeElement !== node) hideTooltip();
  });
  node.addEventListener('focus', () => revealText(node));
  node.addEventListener('blur', hideTooltip);
  node.addEventListener('click', () => {
    if (node.hasAttribute('tabindex')) revealText(node);
  });
}
function refreshTextTooltips(container) {
  for (const node of container.querySelectorAll('.cell-text, .identity .task-title, .identity .job-meta')) {
    node.toggleAttribute('tabindex', node.scrollWidth > node.clientWidth);
    if (node.hasAttribute('tabindex')) node.tabIndex = 0;
  }
}

function taskCellText(value, tagClass) {
  const text = element('span', value && tagClass ? `cell-text meta-tag ${tagClass}` : 'cell-text', value || '–');
  enableTextTooltip(text);
  return text;
}
const queueDay = task => tanggal.format(new Date(task.queuedSince));
const urgentTag = () => element('span', 'meta-tag tag-urgent', 'Mendesak');
function refreshQueueHint() {
  const scroll = byId('agent-queue-table');
  byId('agent-queue-hint').hidden = scroll.hidden || scroll.scrollWidth <= scroll.clientWidth;
}
function taskDocument(task, kind, label) {
  const url = snapshot.documents?.[task.code?.toLowerCase()]?.[kind];
  if (!url) return null;
  const link = element('a', 'task-document', label);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.title = `${label} · Buka dokumen di tab baru`;
  return link;
}
const queueRequirements = {
  locked: ['Locked', 'lock'],
  draft: ['Draf', 'pencil'],
};
const queueStatuses = {
  ready: ['Siap jalan', 'ready', 'Tidak ada syarat yang ditunggu.'],
  waiting: ['Menunggu', 'waiting', 'Sudah Locked. Jalan begitu tugas yang jadi syarat digabung.'],
  draft: ['Belum antre', 'unlisted', 'Menunggu LOCK Owner.'],
};
function queuePill(label, style, symbol) {
  const pill = element('span', 'queue-pill queue-' + style);
  if (symbol) pill.append(icon(symbol));
  pill.append(label);
  return pill;
}
function queueRequirement(key) {
  const [label, symbol] = queueRequirements[key];
  return queuePill(label, key, symbol);
}
function renderQueueLegend() {
  const requirements = byId('queue-guide-requirements');
  for (const [key, text] of [
    ['locked', 'Sudah di-lock Owner = izin jalan.'],
    ['draft', 'Jalan setelah Owner membalas “LOCK <kode>”.'],
  ]) {
    const item = element('p');
    item.append(queueRequirement(key), element('span', '', text));
    requirements.append(item);
  }
  const statuses = byId('queue-guide-statuses');
  for (const [label, style, text] of Object.values(queueStatuses)) {
    const item = element('p');
    item.append(queuePill(label, style), element('span', '', text));
    statuses.append(item);
  }
  const priority = element('p');
  priority.append(priorityTag(), element('span', '', 'C#6 diutamakan untuk tugas alat PM dan boleh mengerjakan tugas lain. Tugas alat PM menunggu jika agent ini sedang sibuk.'));
  byId('queue-guide-priority').append(priority);
}
renderQueueLegend();

function priorityTag() {
  return element('span', 'meta-tag tag-epic agent-priority', 'Prioritas alat PM');
}
function renderAgentNext(queue, slots, preferred) {
  const note = byId('agent-next');
  const idle = slots.filter(agent => agent.status === 'idle');
  const ready = queue.filter(task => task.queueStatus === 'ready');
  const pm = preferred && ready.find(task => task.modul === 'Alat PM');
  const regular = ready.find(task => !(preferred && task.modul === 'Alat PM'));
  const available = idle.find(agent => !pm || agent !== preferred);
  const messages = [];
  if (pm) {
    messages.push(pm.code + ' siap jalan dan ' + (preferred.status === 'idle' ?
      'otomatis diambil ' + preferred.code + '.' : 'diambil ' + preferred.code + ' begitu tugasnya selesai.'));
  }
  if (regular) {
    messages.push(regular.code + ' siap jalan' + (available ?
      ' dan dapat diambil ' + available.code + '.' : ', menunggu agent Idle.'));
  }
  if (!ready.length) {
    const waiting = queue.find(task => task.queueStatus === 'waiting');
    if (waiting) messages.push(waiting.code + ' sudah Locked. ' + waiting.wait + '.');
    messages.push('Tidak ada tugas siap jalan.');
  }
  note.textContent = messages.join(' ');
  note.hidden = false;
}

function renderQueue(queue, preferred) {
  byId('agent-queue-title').textContent = 'Antrean agent (' + queue.length + ')';
  byId('agent-queue-empty').hidden = queue.length > 0;
  byId('agent-queue-table').hidden = !queue.length;
  const rows = byId('agent-queue-rows');
  rows.replaceChildren();
  for (const [index, task] of queue.entries()) {
    const row = rows.insertRow();
    cell(row, '#' + (index + 1), 'queue-rank');
    const code = rowTitle(row);
    code.className = 'queue-code';
    code.append(taskDocument(task, 'brief', task.code) ?? element('code', '', task.code));
    cell(row).append(taskCellText(task.title));
    cell(row).append(taskCellText(task.modul, 'tag-module'));
    const isDraft = task.queueStatus === 'draft';
    const requirement = queueRequirement(isDraft ? 'draft' : 'locked');
    if (!isDraft && task.lockedSince) {
      const since = element('time', '', tanggal.format(new Date(task.lockedSince)));
      since.dateTime = task.lockedSince;
      requirement.append(' ', since);
    }
    cell(row, undefined, 'queue-requirement').append(requirement);
    const status = element('span', 'queue-inline');
    const [label, style] = queueStatuses[task.queueStatus];
    status.append(queuePill(label, style));
    let explanation = task.wait;
    if (task.queueStatus === 'ready') {
      explanation = 'Siap diambil agent';
      if (preferred && task.modul === 'Alat PM') {
        explanation = (preferred.status === 'idle' ? 'Otomatis ke ' : 'Menunggu ') + preferred.code +
          (preferred.status === 'idle' ? '' : ' selesai');
      }
    }
    if (explanation) {
      const text = taskCellText(explanation);
      text.classList.add('small');
      status.append(text);
    }
    cell(row).append(status);
  }
  refreshTextTooltips(rows);
  refreshQueueHint();
}

const columnLabels = { code: 'Kode', title: 'Judul', status: 'Status', modul: 'Modul', epic: 'Epic', agent: 'Agent', wait: 'Menunggu siapa' };
function paintTaskTable(visible) {
  const columns = taskQuery.matches ? ['code', 'status', 'title', 'modul', 'epic', 'agent', 'wait'] : Object.keys(columnLabels);
  byId('task-columns').replaceChildren(...columns.map(key => element('col', `task-${key}-col`)));
  byId('task-head').replaceChildren(...columns.map(key => {
    const head = element('th', '', columnLabels[key]);
    head.scope = 'col';
    return head;
  }));
  taskBody.replaceChildren();
  for (const task of visible) {
    const row = taskBody.insertRow();
    const identity = rowTitle(row);
    identity.append(taskDocument(task, 'brief', task.code) ?? element('code', '', task.code ?? '–'));
    for (const key of columns.slice(1)) {
      const item = cell(row);
      if (key === 'status') {
        const pill = statusPill(taskStatuses[task.status]);
        if (task.queueRank) {
          const status = element('span', 'task-queue-status');
          status.append(pill, element('span', 'queue-rank', `#${task.queueRank}`));
          item.append(status);
        } else {
          item.append(pill);
        }
      } else if (key === 'title') {
        const title = taskCellText(task.title);
        title.classList.add('task-table-title');
        item.append(title);
        if (task.note) {
          const note = taskCellText(task.note);
          note.classList.add('small');
          item.append(note);
        }
        const links = [
          taskDocument(task, 'dev', 'Catatan pengerjaan'),
          taskDocument(task, 'qa', 'Hasil uji'),
        ].filter(Boolean);
        if (links.length) {
          const list = element('div', 'document-list');
          list.append(...links);
          item.append(list);
        }
      } else if (key === 'agent') {
        item.append(element('code', '', (task.code && agentsByTask.get(task.code.toLowerCase())?.code) || '–'));
      } else {
        const value = key === 'wait' && task.queueRank
          ? `Menunggu agent kosong · sejak ${queueDay(task)}` : task[key];
        item.append(taskCellText(value, taskTagClasses[key]));
      }
    }
  }
  if (!visible.length) {
    const empty = cell(taskBody.insertRow(), 'Tidak ada tugas untuk status ini.', 'small');
    empty.colSpan = columns.length;
  }
  refreshTextTooltips(taskBody);
}
function foldLabel(button, open, label) {
  button.setAttribute('aria-expanded', open);
  button.replaceChildren(icon('chevron'), label);
}
function renderTasks() {
  hideTooltip();
  const doneRows = tasks.filter(task => task.status === 'done');
  const filtered = tasks.filter(task => !filters.size || filters.has(task.status));
  const todoCount = filtered.filter(task => task.status === 'todo' && !task.queueRank).length;
  const hasDone = filtered.some(task => task.status === 'done');
  const showTodo = todoOpen || filters.has('todo');
  const showDone = doneOpen || filters.has('done');
  let todosShown = 0;
  const visible = filtered.filter(task => {
    if (task.status === 'done') return showDone;
    if (task.status === 'todo' && !task.queueRank) return showTodo || todosShown++ < todoPreview;
    return true;
  });
  const needsPagination = visible.length > pageSizes[0];
  const size = Number(pageSize.value);
  pageCount = needsPagination ? Math.ceil(visible.length / size) : 1;
  page = Math.min(page, pageCount);
  const start = (page - 1) * size;
  const end = needsPagination ? Math.min(start + size, visible.length) : visible.length;
  paintTaskTable(visible.slice(start, end));
  byId('task-count').textContent = filtered.length;
  byId('filter-count').hidden = !filters.size;
  const filterCount = byId('filter-count');
  const [onlySelected] = filters;
  filterCount.classList.toggle('filter-count', filters.size !== 1);
  filterCount.replaceChildren(filters.size === 1 ? statusPill(taskStatuses[onlySelected]) : `${filters.size} dipilih`);
  byId('status-clear').hidden = !filters.size;
  todoFold.hidden = todoCount <= todoPreview || filters.has('todo');
  doneFold.hidden = !hasDone || filters.has('done');
  byId('task-folds').hidden = todoFold.hidden && doneFold.hidden;
  foldLabel(todoFold, todoOpen, todoOpen ? 'To Do · Ringkas' : `To Do · Tampilkan ${todoCount - todoPreview} lagi`);
  foldLabel(doneFold, doneOpen, doneOpen ? 'Selesai · Lipat' : `Selesai · ${doneRows.length} terbaru`);
  taskPanel.classList.toggle('paginated', needsPagination);
  byId('task-pagination').hidden = !needsPagination;
  byId('task-range').textContent = `${start + 1}–${end} dari ${visible.length}`;
  byId('first-page').disabled = byId('prev-page').disabled = page === 1;
  byId('last-page').disabled = byId('next-page').disabled = page === pageCount;
}
byId('status-trigger').prepend(icon('filter'));
for (const [key, status] of Object.entries(taskStatuses)) {
  const check = element('input');
  check.type = 'checkbox';
  const label = element('label');
  label.append(check, statusPill(status));
  check.addEventListener('change', () => {
    if (check.checked) filters.add(key);
    else filters.delete(key);
    page = 1;
    taskScroll.scrollTop = 0;
    renderTasks();
  });
  byId('status-options').append(label);
}
const statusSearch = byId('status-search');
function searchStatuses() {
  const query = statusSearch.value.trim().toLocaleLowerCase('id-ID');
  const options = [...byId('status-options').children];
  for (const option of options) option.hidden = !option.textContent.toLocaleLowerCase('id-ID').includes(query);
  byId('status-empty').hidden = options.some(option => !option.hidden);
}
statusSearch.addEventListener('input', searchStatuses);
statusFilter.addEventListener('toggle', () => {
  if (statusFilter.open) statusSearch.focus();
  else {
    statusSearch.value = '';
    searchStatuses();
  }
});
byId('status-clear').addEventListener('click', () => {
  filters.clear();
  for (const check of byId('status-options').querySelectorAll('input')) check.checked = false;
  statusSearch.value = '';
  searchStatuses();
  statusSearch.focus();
  goToPage(1);
});
document.addEventListener('pointerdown', event => {
  if (!statusFilter.contains(event.target)) statusFilter.open = false;
});
statusFilter.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  statusFilter.open = false;
  byId('status-trigger').focus();
});
pageSize.append(...pageSizes.map(size => element('option', '', size)));
pageSize.addEventListener('change', () => goToPage(1));
function goToPage(next) {
  page = next;
  taskScroll.scrollTop = 0;
  renderTasks();
}
byId('first-page').addEventListener('click', () => goToPage(1));
byId('prev-page').addEventListener('click', () => goToPage(page - 1));
byId('next-page').addEventListener('click', () => goToPage(page + 1));
byId('last-page').addEventListener('click', () => goToPage(pageCount));
todoFold.addEventListener('click', () => {
  todoOpen = !todoOpen;
  goToPage(1);
});
doneFold.addEventListener('click', () => {
  doneOpen = !doneOpen;
  renderTasks();
  if (doneOpen) goToPage(pageCount);
});
taskQuery.addEventListener('change', () => {
  if (!taskPanel.hidden) renderTasks();
});
function refreshVisibleText() {
  const panel = document.querySelector('[role="tabpanel"]:not([hidden])');
  refreshTextTooltips(panel);
  refreshTextTooltips(byId('agent-queue-rows'));
}
window.addEventListener('resize', refreshVisibleText);
document.fonts.ready.then(refreshVisibleText);
renderTasks();

const tabs = [...document.querySelectorAll('[role="tab"]')];
function activateTab(active) {
  for (const tab of tabs) {
    const selected = tab === active;
    tab.setAttribute('aria-selected', selected);
    tab.tabIndex = selected ? 0 : -1;
    byId(tab.getAttribute('aria-controls')).hidden = !selected;
  }
  byId('task-filter').hidden = active.id !== 'tab-tasks';
  if (active.id === 'tab-tasks') renderTasks();
  else refreshTextTooltips(byId(active.getAttribute('aria-controls')));
  hideTooltip();
}
activateTab(byId('tab-slots'));
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => activateTab(tab));
  tab.addEventListener('keydown', event => {
    const next = { ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    activateTab(tabs[next]);
    tabs[next].focus();
  });
});


function renderCheckpoint(data) {
  const node = byId('checkpoint');
  node.className = 'small checkpoint';
  node.replaceChildren(element('span', 'cp-label', 'Orchestrator Checkpoint'), ' ',
    element('span', 'cp-time', data?.time ?? '—'));
  if (!data) return;
  const state = element('span', 'cp-state');
  if (data.status === 'segar') {
    state.append(element('span', 'cp-ok', '✓'), ` ${data.minutes} menit lalu`);
  } else {
    node.classList.add(`cp-${data.status}`);
    state.textContent = `⚠ sudah ${data.minutes} menit`;
  }
  node.append(' ', state);
}

function render(data) {
  snapshot = data;
  tasks = data.tasks;
  tasksByCode = new Map(tasks.filter(task => task.code).map(task => [task.code.toLowerCase(), task]));
  agentsByTask = new Map(data.agents.map(agent => [agent.task?.toLowerCase(), agent]));
  const start = new Date(Date.parse(data.asOf) - windowMinutes * 60000);
  byId('page-interval').textContent = `${time(start)} – ${time(data.asOf)} WIB${data.example ? ' · Data contoh' : ''}`;
  const status = byId('data-status');
  status.hidden = !data.error;
  status.textContent = data.error ? data.error + (data.updatedAt ? ` Data GitHub terakhir: ${time(data.updatedAt)} WIB.` : '') : '';
  hideTooltip();
  renderCheckpoint(data.checkpoint);
  renderAttention();
  renderModel();
  const agentSlots = new Map(data.agents.map(agent => [agent.code, agent]));
  const slots = Array.from({ length: 6 }, (_, index) => {
    const code = 'C#' + (index + 1);
    return agentSlots.get(code) ?? { code, status: 'idle' };
  });
  byId('agent-count').textContent = slots.filter(agent => agent.status !== 'idle').length + '/6 aktif';
  byId('agent-cards').replaceChildren(...slots.map(agentCard));
  const preferred = slots.find(agent => agent.code === 'C#6' && agent.priority === 'Alat PM');
  renderAgentNext(data.queue, slots, preferred);
  renderQueue(data.queue, preferred);
  renderCi();
  renderTasks();
  const panel = document.querySelector('[role="tabpanel"]:not([hidden])');
  refreshTextTooltips(panel);
}

byId('attention-title').prepend(icon('alert'));
byId('attention-chevron').append(icon('chevron'));
byId('guide-chevron').append(icon('chevron'));
const status = byId('data-status');
status.textContent = 'Memuat data panel…';
status.hidden = false;
let timer;
let request;
async function refresh() {
  if (document.hidden || request) return;
  const controller = new AbortController();
  request = controller;
  try {
    const response = await fetch('/api/data', { signal: controller.signal, cache: 'no-store' });
    if (!response.ok) throw new Error();
    render(await response.json());
  } catch {
    if (!controller.signal.aborted) {
      status.hidden = false;
      status.textContent = 'Panel lokal belum bisa menyegarkan data. Panel akan mencoba lagi.';
      if (snapshot?.updatedAt) status.append(` Data GitHub terakhir: ${time(snapshot.updatedAt)} WIB.`);
      byId('queue-warning').hidden = true;
    }
  } finally {
    request = undefined;
    if (!document.hidden) timer = setTimeout(refresh, controller.signal.aborted ? 0 : 30000);
  }
}
document.addEventListener('visibilitychange', () => {
  clearTimeout(timer);
  if (document.hidden) request?.abort();
  else refresh();
});
refresh();
