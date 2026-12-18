import {
  formatCurrency,
  formatDateShort,
  formatRelativeDue,
  getScheduleTiming,
  WORKSPACE_TODAY,
} from './data.js';
import { icon } from './icons.js';
import { getClientById, getPositionById, store } from './store.js';
import {
  esc,
  renderAlert,
  renderButton,
  renderCard,
  renderEmptyState,
  renderInput,
  renderPanel,
  renderPriorityPill,
  renderProgressBar,
  renderRadialMeter,
  renderSelect,
  renderStatusTag,
  renderTabs,
} from './ui.js';

const SOURCE_LABELS = {
  projects: 'Projects',
  clients: 'Clients',
  finance: 'Finance',
  hiring: 'Hiring',
  sales: 'Sales',
};

const SOURCE_TONES = {
  projects: 'info',
  clients: 'accent',
  finance: 'danger',
  hiring: 'success',
  sales: 'warning',
};

// Cached Wyrd two-ink landscape prints (light/dark)
const landscapePrints = new Map();

export function drawLandscape(canvas, dark) {
  if (!canvas || typeof canvas.getContext !== 'function') return;
  canvas.width = 1850;
  canvas.height = 370;
  const theme = dark ? 'night' : 'day';
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  if (landscapePrints.has(theme)) {
    ctx.drawImage(landscapePrints.get(theme), 0, 0);
    return;
  }

  ctx.scale(2.5, 2.5);
  const ink = dark ? '#dddcc6' : '#2d3026';
  const paper = dark ? '#151613' : '#f7f6f1';
  let seed = 247;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function line(x, y, u, v, weight, alpha, color = ink) {
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.stroke();
  }
  function disc(x, y, r, color, alpha = 1) {
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fill();
  }
  disc(478, 78, 55, '#f5c400');
  if (dark) {
    disc(457, 60, 46, paper);
    for (let i = 0; i < 54; i++) {
      disc(90 + 640 * random(), 14 + random() * 87, random() * 0.9, ink, 0.75);
    }
  }
  for (const [x, y, w] of [
    [170, 76, 70],
    [330, 55, 105],
    [541, 40, 62],
    [601, 47, 120],
    [399, 67, 109],
  ]) {
    for (let n = 0; n < 10; n++) {
      const start = x + random() * w * 0.65;
      const yy = y + Math.floor(random() * 6) * 1.35;
      line(start, yy, start + random() * w * 0.6, yy - 0.3, 0.45, 0.18);
    }
  }
  function pine(x, y, h, a) {
    const top = y - h;
    const slant = h * (random() - 0.5) * 0.055;
    line(x, y, x + slant, top, 0.45 + 0.018 * h, a);
    for (let i = 0; i < h * 1.25; i++) {
      const t = random() * 0.88 + 0.03;
      const w = (0.07 + random() * 0.13) * h * t ** 0.85;
      const xx = x + slant * (1 - t);
      const yy = top + t * h;
      line(xx, yy, xx + (random() < 0.5 ? -w : w), yy + w * (random() * 0.65 + 0.35), 0.35 + h * 0.011, a);
    }
  }
  function ridge(points, density, trees = 0, tilt = -1) {
    const ys = [];
    let seg = 1;
    for (let x = 0; x <= 740; x++) {
      if (x > points[seg][0]) seg++;
      const [x0, y0] = points[seg - 1];
      const [x1, y1] = points[seg];
      const f = (x - x0) / (x1 - x0);
      ys.push(
        y0 + (y1 - y0) * f + Math.sin(x * 0.21) * 0.85 + Math.sin(x * 0.59) * 0.52 + random() * 1.15
      );
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = paper;
    ctx.beginPath();
    ctx.moveTo(0, 150);
    ys.forEach((y, x) => ctx.lineTo(x, y));
    ctx.lineTo(741, 150);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = density;
    ctx.lineWidth = 0.75;
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.save();
    ctx.clip();
    ctx.globalAlpha = density * 0.22;
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, 740, 150);
    for (let x = -45; x < 775; x += 0.68 + random() * 0.7) {
      const i = Math.max(0, Math.min(740, Math.round(x)));
      const shade = (ys[Math.max(0, i - 9)] - ys[i]) * tilt > 0;
      const slope = tilt * (0.48 + 0.23 * Math.sin(x * 0.053));
      const len = 2 + random() * (shade ? 45 : 16);
      const y = ys[i] - 1;
      line(x, y, x + len * slope, y + len, 0.42 + random() * 0.6, density * (shade ? 0.93 : 0.46));
      for (let j = 0; j < 14; j++) {
        const yy = y + (151 - y) * random();
        line(x, yy, x + tilt * random() * 4, yy + random() * 2, 0.44, density * (shade ? 0.75 : 0.54));
      }
    }
    ctx.restore();
    if (trees) {
      for (let x = 0; x < 740; x += random() * 3 + 1) {
        pine(
          x,
          ys[Math.floor(x)] + 3,
          2 + trees * (0.32 + random() * 0.68) * (0.8 + 0.3 * Math.sin(0.07 * x)),
          density
        );
      }
    }
    return ys;
  }

  ridge(
    [[0, 154], [173, 108], [202, 97], [268, 109], [320, 89], [352, 86], [389, 68], [409, 80], [422, 79], [450, 92], [477, 83], [515, 72], [553, 82], [609, 61], [740, 113]],
    0.34
  );
  ridge(
    [[0, 156], [124, 134], [240, 101], [269, 92], [306, 101], [331, 100], [358, 109], [397, 103], [430, 92], [490, 111], [527, 96], [556, 82], [573, 84], [630, 61], [659, 70], [688, 64], [740, 76]],
    0.56,
    0,
    1
  );
  ridge(
    [[0, 158], [120, 143], [181, 116], [234, 109], [331, 114], [466, 136], [567, 117], [640, 105], [740, 80]],
    0.58,
    6
  );
  ridge(
    [[0, 163], [168, 148], [258, 123], [292, 125], [358, 140], [453, 144], [532, 114], [594, 106], [645, 87], [700, 87], [740, 68]],
    0.79,
    10,
    1
  );
  const front = ridge(
    [[0, 170], [155, 158], [193, 149], [240, 142], [275, 137], [349, 144], [442, 155], [560, 137], [667, 113], [740, 99]],
    1,
    14
  );
  for (const x of [195, 220, 232, 248, 252, 268, 273, 280, 300, 321, 545, 558, 573, 581, 591, 607, 627, 640, 648, 651, 657, 667, 674, 683, 696, 702, 711, 729, 733]) {
    pine(x, front[x] + 6, (x > 600 ? 27 : 10) + random() * (x > 600 ? 55 : 29), 1);
  }

  if (typeof Path2D !== 'undefined') {
    ctx.fillStyle = ink;
    ctx.globalAlpha = 1;
    for (const [x, y, s, r] of [
      [302, 44, 0.74, -0.3],
      [328, 35, 1.06, 0.16],
      [361, 48, 0.5, 0.25],
      [285, 58, 0.47, 0.05],
      [376, 31, 0.55, -0.2],
    ]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(r);
      ctx.scale(s, s);
      ctx.fill(new Path2D('M-9 -3 Q-4 -4 0 0 Q3 -5 9 -5 Q3 -3 0 3 Q-3 -2 -9 -3'));
      ctx.restore();
    }
  }

  const mask = ctx.createLinearGradient(0, 0, 740, 0);
  mask.addColorStop(0, 'transparent');
  mask.addColorStop(0.11, 'transparent');
  mask.addColorStop(0.37, 'black');
  mask.addColorStop(0.91, 'black');
  mask.addColorStop(1, 'transparent');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, 740, 148);

  if (typeof document.createElement === 'function') {
    const copy = document.createElement('canvas');
    copy.width = canvas.width;
    copy.height = canvas.height;
    copy.getContext?.('2d')?.drawImage(canvas, 0, 0);
    landscapePrints.set(theme, copy);
  }
}

function buildPriorities() {
  const items = [];

  store.schedule
    .filter((evt) => evt.date === WORKSPACE_TODAY && evt.source !== 'hiring')
    .forEach((evt) => {
      const timing = getScheduleTiming(evt);
      items.push({
        id: `pri-evt-${evt.id}`,
        title: evt.title,
        source: evt.source,
        relatedLabel: `${evt.relatedLabel} · ${evt.channel}`,
        whenLabel: timing.startsInLabel
          ? `${timing.startsInLabel} (${timing.time})`
          : `Today · ${timing.time}`,
        priority: timing.isImminent || timing.isStartingNow ? 'urgent' : 'high',
        actionLabel: evt.clientId ? 'Open client' : 'View details',
        targetModule: evt.clientId ? 'clients' : evt.source,
        targetId: evt.clientId || '',
      });
    });

  store.invoices
    .filter((inv) => inv.status === 'overdue')
    .forEach((inv) => {
      const client = getClientById(inv.clientId);
      items.push({
        id: `pri-inv-${inv.id}`,
        title: `Overdue invoice ${inv.invoiceNumber} (${formatCurrency(inv.amount)})`,
        source: 'finance',
        relatedLabel: client?.name ?? 'Client',
        whenLabel: `Due ${formatDateShort(inv.dueDate)} · ${formatRelativeDue(inv.dueDate)}`,
        priority: 'urgent',
        actionLabel: 'Review invoice',
        targetModule: 'finance',
        targetId: inv.id,
      });
    });

  store.projects
    .filter((p) => p.status === 'at_risk' || p.status === 'in_review')
    .forEach((p) => {
      const client = getClientById(p.clientId);
      items.push({
        id: `pri-prj-${p.id}`,
        title:
          p.status === 'at_risk'
            ? `${p.name} requires risk check`
            : `${p.name} awaiting final review`,
        source: 'projects',
        relatedLabel: `${client?.name ?? 'Client'} · Owner: ${p.owner}`,
        whenLabel: `Deadline ${formatDateShort(p.deadline)} (${formatRelativeDue(p.deadline)})`,
        priority: p.priority,
        actionLabel: 'Open project',
        targetModule: 'projects',
        targetId: p.id,
      });
    });

  store.clients
    .filter((c) => c.needsResponse)
    .forEach((c) => {
      const lastMsg = c.communications[0];
      const preview = lastMsg
        ? lastMsg.body.length > 68
          ? `${lastMsg.body.slice(0, 65)}...`
          : lastMsg.body
        : c.lastActivitySummary;
      items.push({
        id: `pri-cl-${c.id}`,
        title: `Reply to ${c.contactPerson}: "${preview}"`,
        source: 'clients',
        relatedLabel: `${c.name} · ${lastMsg?.channel ?? 'Message'}`,
        whenLabel: lastMsg?.timeLabel ?? formatDateShort(c.lastActivityDate),
        priority: c.status === 'at_risk' ? 'urgent' : 'high',
        actionLabel: 'Reply to client',
        targetModule: 'clients',
        targetId: c.id,
      });
    });

  store.candidates
    .filter((c) => c.interviewDate === WORKSPACE_TODAY || c.stage === 'Assessment')
    .forEach((c) => {
      const pos = getPositionById(c.positionId);
      items.push({
        id: `pri-cand-${c.id}`,
        title:
          c.interviewDate === WORKSPACE_TODAY
            ? `Interview with ${c.name} — ${pos?.title ?? 'Role'}`
            : `Review ${c.name}'s assessment (${pos?.title ?? 'Role'})`,
        source: 'hiring',
        relatedLabel: `Recruiter: ${c.recruiter}`,
        whenLabel:
          c.interviewDate === WORKSPACE_TODAY && c.interviewTime
            ? `Today · ${c.interviewTime}`
            : 'Awaiting review',
        priority: c.interviewDate === WORKSPACE_TODAY ? 'high' : 'normal',
        actionLabel: 'Open candidate',
        targetModule: 'hiring',
        targetId: c.id,
      });
    });

  store.opportunities
    .filter((o) => o.followUpRequired && o.stage !== 'Won' && o.stage !== 'Lost')
    .forEach((o) => {
      const client = getClientById(o.clientId);
      items.push({
        id: `pri-opp-${o.id}`,
        title: `Follow up: ${o.name} (${formatCurrency(o.dealValue)})`,
        source: 'sales',
        relatedLabel: `${client?.name ?? 'Client'} · ${o.stage}`,
        whenLabel: `Close ${formatDateShort(o.expectedCloseDate)}`,
        priority: o.stage === 'Negotiation' ? 'urgent' : 'high',
        actionLabel: 'Open deal',
        targetModule: 'sales',
        targetId: o.id,
      });
    });

  const rank = { urgent: 0, high: 1, normal: 2, low: 3 };
  return items.sort((a, b) => rank[a.priority] - rank[b.priority]);
}

export function renderHome() {
  const activeProjects = store.projects.filter((p) => p.status !== 'completed');
  const avgProjectProgress = activeProjects.length
    ? Math.round(activeProjects.reduce((sum, p) => sum + p.progress, 0) / activeProjects.length)
    : 100;

  const openInvoices = store.invoices.filter((i) => i.status !== 'paid');
  const overdueInvoices = store.invoices.filter((i) => i.status === 'overdue');
  const outstandingAmount = openInvoices.reduce((sum, i) => sum + i.amount, 0);
  const paidAmount = store.invoices
    .filter((i) => i.status === 'paid')
    .reduce((sum, i) => sum + i.amount, 0);

  const openPositions = store.positions.filter((p) => p.status === 'open');
  const activeOpportunities = store.opportunities.filter(
    (o) => o.stage !== 'Won' && o.stage !== 'Lost'
  );
  const pipelineValue = activeOpportunities.reduce((sum, o) => sum + o.dealValue, 0);
  const wonDeals = store.opportunities.filter((o) => o.stage === 'Won');

  const priorities = buildPriorities();
  const filter = store.home.priorityFilter;
  const filteredPriorities =
    filter === 'all' ? priorities : priorities.filter((p) => p.source === filter);

  const urgentCallEvt = store.schedule.find((e) => {
    if (e.date !== WORKSPACE_TODAY) return false;
    const t = getScheduleTiming(e);
    return e.id === 'evt-1' || t.isImminent || t.isStartingNow;
  });
  const urgentCallTiming = urgentCallEvt ? getScheduleTiming(urgentCallEvt) : null;

  const prioritiesListHtml =
    filteredPriorities.length === 0
      ? renderEmptyState({
          iconName: 'checkCircle2',
          title: 'All clear',
          description: 'No open priority items require your attention in this area.',
        })
      : `<div class="feed-list">
          ${filteredPriorities
            .map(
              (item) => `
                <div class="feed-row">
                  <div class="feed-row__main">
                    <div class="feed-row__top">
                      ${renderStatusTag({
                        label: SOURCE_LABELS[item.source],
                        tone: SOURCE_TONES[item.source],
                        dot: false,
                      })}
                      ${renderPriorityPill(item.priority)}
                      <span class="feed-row__title">${esc(item.title)}</span>
                    </div>
                    <div class="feed-row__meta">
                      <span>${esc(item.relatedLabel)}</span>
                      <span>·</span>
                      <span class="tabular-nums">${esc(item.whenLabel)}</span>
                    </div>
                  </div>
                  ${renderButton({
                    variant: 'secondary',
                    size: 'sm',
                    label: item.actionLabel,
                    iconRight: icon('arrowUpRight', 13),
                    attrs: `data-nav="${esc(item.targetModule)}" data-nav-id="${esc(item.targetId)}"`,
                  })}
                </div>
              `
            )
            .join('')}
        </div>`;

  const scheduleHtml = `<div class="feed-list">
    ${store.schedule
      .slice(0, 6)
      .map((evt) => {
        const targetMod = evt.clientId ? 'clients' : evt.candidateId ? 'hiring' : evt.projectId ? 'projects' : '';
        const targetId = evt.clientId || evt.candidateId || evt.projectId || '';
        const timing = getScheduleTiming(evt);
        return `
          <div class="feed-row">
            <div class="feed-row__main">
              <div class="feed-row__top">
                <span class="feed-row__title">${esc(evt.title)}</span>
                ${
                  timing.startsInLabel
                    ? renderStatusTag({
                        label: timing.startsInLabel,
                        tone: timing.isPassed
                          ? 'warning'
                          : timing.isImminent || timing.isStartingNow
                            ? 'danger'
                            : 'accent',
                      })
                    : ''
                }
              </div>
              <div class="feed-row__meta">
                ${icon('calendarClock', 12)}
                <span class="tabular-nums">${
                  evt.date === WORKSPACE_TODAY ? 'Today' : formatDateShort(evt.date)
                } · ${esc(timing.time)}</span>
                <span>·</span>
                <span>${esc(evt.relatedLabel)}</span>
                <span>·</span>
                <span>${esc(evt.channel)}</span>
              </div>
            </div>
            ${
              targetMod
                ? renderButton({
                    variant: 'ghost',
                    size: 'sm',
                    label: 'Open',
                    attrs: `data-nav="${esc(targetMod)}" data-nav-id="${esc(targetId)}"`,
                  })
                : ''
            }
          </div>
        `;
      })
      .join('')}
  </div>`;

  const activityHtml = `<div class="feed-list">
    ${store.activities
      .slice(0, 6)
      .map(
        (act) => `
        <div class="feed-row">
          <div class="feed-row__main">
            <div class="feed-row__top">
              ${renderStatusTag({
                label: SOURCE_LABELS[act.source],
                tone: SOURCE_TONES[act.source],
                dot: false,
              })}
              <span class="feed-row__title">${esc(act.title)}</span>
            </div>
            <div class="feed-row__meta"><span>${esc(act.detail)}</span></div>
            <div class="feed-row__meta">
              <span>${esc(act.actor)}</span>
              <span>·</span>
              <span class="tabular-nums">${esc(act.timestampLabel)}</span>
            </div>
          </div>
          ${
            act.targetRoute
              ? renderButton({
                  variant: 'ghost',
                  size: 'sm',
                  label: 'View',
                  attrs: `data-nav="${esc(act.targetRoute.module)}" data-nav-id="${esc(
                    act.targetRoute.itemId || ''
                  )}"`,
                })
              : ''
          }
        </div>
      `
      )
      .join('')}
  </div>`;

  const scheduleModalHtml = renderPanel({
    open: store.home.scheduleModalOpen,
    mode: 'modal',
    title: 'Schedule client call',
    subtitle: "New calls appear immediately in Upcoming schedule and Today's priorities",
    closeAction: 'close-home-schedule-modal',
    body: `
      <form data-form="home-schedule-call" style="display:flex;flex-direction:column;gap:14px;">
        ${renderSelect({
          id: 'home-call-client',
          label: 'Client',
          attrs: 'name="clientId"',
          value: store.clients[0]?.id ?? '',
          options: store.clients.map((c) => ({
            value: c.id,
            label: `${c.name} (${c.contactPerson})`,
          })),
        })}
        ${renderInput({
          id: 'home-call-title',
          label: 'Call agenda / title',
          placeholder: 'e.g. Q1 Scope & Pricing Alignment',
          required: true,
          attrs: 'name="title"',
        })}
        <div class="info-grid">
          ${renderInput({
            id: 'home-call-date',
            label: 'Date',
            type: 'date',
            value: WORKSPACE_TODAY,
            required: true,
            attrs: 'name="date"',
          })}
          ${renderInput({
            id: 'home-call-time',
            label: 'Time',
            value: '04:00 PM',
            required: true,
            attrs: 'name="time"',
          })}
        </div>
        ${renderSelect({
          id: 'home-call-channel',
          label: 'Channel',
          attrs: 'name="channel"',
          value: 'Google Meet',
          options: [
            { value: 'Google Meet', label: 'Google Meet' },
            { value: 'Zoom', label: 'Zoom' },
            { value: 'Phone Call', label: 'Phone Call' },
          ],
        })}
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px;">
          ${renderButton({
            variant: 'secondary',
            label: 'Cancel',
            attrs: 'data-action="close-home-schedule-modal"',
          })}
          ${renderButton({ type: 'submit', variant: 'primary', label: 'Schedule call' })}
        </div>
      </form>
    `,
  });

  const dateFormatted = new Date(`${WORKSPACE_TODAY}T12:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

  return `
    <div class="welcome">
      <canvas aria-hidden="true" id="landscape"></canvas>
      <div class="welcome__date">${icon('calendar', 14)}<span>${esc(dateFormatted)}</span></div>
      <h1>Good morning, <em>Alex</em></h1>
      <p>Here&apos;s what needs your attention today.</p>
      <div class="welcome__actions">
        ${renderButton({
          variant: 'secondary',
          size: 'sm',
          label: 'Schedule client call',
          iconLeft: icon('phoneCall', 13),
          attrs: 'data-action="open-home-schedule-modal"',
        })}
        ${renderButton({
          variant: 'primary',
          size: 'sm',
          label: 'Check Meridian message',
          iconLeft: icon('messageSquare', 13),
          attrs: 'data-nav="clients" data-nav-id="cl-meridian"',
        })}
      </div>
    </div>

    ${
      urgentCallEvt && urgentCallTiming
        ? renderAlert({
            variant: urgentCallTiming.isPassed ? 'warning' : 'info',
            iconName: 'clock',
            title: `${esc(urgentCallEvt.title)} · ${esc(urgentCallTiming.startsInLabel)} (${esc(
              urgentCallTiming.time
            )})`,
            description: `${esc(urgentCallEvt.relatedLabel)} via ${esc(urgentCallEvt.channel)}${
              urgentCallEvt.notes ? ` — ${esc(urgentCallEvt.notes)}` : ''
            }`,
            actions: urgentCallEvt.clientId
              ? renderButton({
                  variant: 'primary',
                  size: 'sm',
                  label: 'Prepare brief',
                  attrs: `data-nav="clients" data-nav-id="${esc(urgentCallEvt.clientId)}"`,
                })
              : '',
          })
        : ''
    }

    <section aria-label="Overview metrics" class="stats-panel">
      <button type="button" class="metric tone-info" data-nav="projects">
        <span class="metric__top">${icon('folderKanban', 15)}<span>Active Projects</span></span>
        <strong class="metric__value">${activeProjects.length}</strong>
        <span class="metric__meta">${avgProjectProgress}% avg progress</span>
        ${renderRadialMeter(activeProjects.length / Math.max(1, store.projects.length))}
      </button>

      <button type="button" class="metric tone-total" data-nav="clients">
        <span class="metric__top">${icon('building2', 15)}<span>Total Clients</span></span>
        <strong class="metric__value">${store.clients.length}</strong>
        <span class="metric__meta">${store.clients.filter((c) => c.needsResponse).length} awaiting reply</span>
        ${renderRadialMeter(
          store.clients.filter((c) => c.status === 'active').length / Math.max(1, store.clients.length)
        )}
      </button>

      <button type="button" class="metric tone-danger" data-nav="finance">
        <span class="metric__top">${icon('receipt', 15)}<span>Outstanding Invoices</span></span>
        <strong class="metric__value">${esc(formatCurrency(outstandingAmount))}</strong>
        <span class="metric__meta">${openInvoices.length} open · ${overdueInvoices.length} overdue</span>
        ${renderRadialMeter(
          outstandingAmount / Math.max(1, outstandingAmount + paidAmount)
        )}
      </button>

      <button type="button" class="metric tone-success" data-nav="hiring">
        <span class="metric__top">${icon('users', 15)}<span>Open Positions</span></span>
        <strong class="metric__value">${openPositions.length}</strong>
        <span class="metric__meta">${
          store.candidates.filter((c) => c.stage === 'Interview').length
        } interviews booked</span>
        ${renderRadialMeter(0.65)}
      </button>

      <button type="button" class="metric tone-warning" data-nav="sales">
        <span class="metric__top">${icon('trendingUp', 15)}<span>Active Opportunities</span></span>
        <strong class="metric__value">${activeOpportunities.length}</strong>
        <span class="metric__meta">${esc(formatCurrency(pipelineValue))} pipeline</span>
        ${renderRadialMeter(activeOpportunities.length / Math.max(1, store.opportunities.length))}
      </button>
    </section>

    <div class="home-grid">
      ${renderCard({
        title: '<span class="burst" aria-hidden="true"></span><span>Today\'s priorities</span>',
        subtitle: 'Cross-workspace attention items ranked by urgency',
        action: renderStatusTag({
          label: `${priorities.length} items`,
          tone: priorities.some((p) => p.priority === 'urgent') ? 'danger' : 'neutral',
        }),
        headerExtra: `<div style="padding:0 20px;border-bottom:1px solid var(--line);">${renderTabs({
          ariaLabel: 'Filter priorities by module',
          value: filter,
          actionName: 'home-priority-tab',
          items: [
            { id: 'all', label: 'All', count: priorities.length },
            { id: 'clients', label: 'Clients', count: priorities.filter((p) => p.source === 'clients').length },
            { id: 'projects', label: 'Projects', count: priorities.filter((p) => p.source === 'projects').length },
            { id: 'finance', label: 'Finance', count: priorities.filter((p) => p.source === 'finance').length },
            { id: 'hiring', label: 'Hiring', count: priorities.filter((p) => p.source === 'hiring').length },
            { id: 'sales', label: 'Sales', count: priorities.filter((p) => p.source === 'sales').length },
          ],
        })}</div>`,
        flush: true,
        body: prioritiesListHtml,
      })}

      <div class="home-stack">
        ${renderCard({
          title: 'Upcoming schedule',
          subtitle: 'Calls, reviews, and candidate interviews',
          action: renderButton({
            variant: 'ghost',
            size: 'sm',
            label: 'Add call',
            iconLeft: icon('plus', 14),
            attrs: 'data-action="open-home-schedule-modal"',
          }),
          flush: true,
          body: scheduleHtml,
        })}

        ${renderCard({
          title: 'Recent activity',
          subtitle: 'Sample workspace events across all five modules',
          flush: true,
          body: activityHtml,
        })}
      </div>
    </div>

    <section aria-label="Business overview">
      ${renderCard({
        title: 'Business overview',
        subtitle: 'Compact pulse across Projects, Clients, Finance, Hiring, and Sales',
        body: `
          <div class="summary-grid-5">
            <button type="button" class="summary-tile" data-nav="projects">
              <div class="summary-tile__top"><span>Project progress</span><span class="tabular-nums">${avgProjectProgress}%</span></div>
              ${renderProgressBar({ value: avgProjectProgress, showLabel: false })}
              <div class="summary-tile__meta">${activeProjects.length} active · ${
                store.projects.filter((p) => p.status === 'completed').length
              } completed</div>
            </button>

            <button type="button" class="summary-tile" data-nav="clients">
              <div class="summary-tile__top">
                <span>Client activity</span>
                ${renderStatusTag({
                  label: `${store.clients.filter((c) => c.needsResponse).length} pending`,
                  tone: store.clients.some((c) => c.needsResponse) ? 'warning' : 'success',
                  dot: false,
                })}
              </div>
              <div class="summary-tile__val">${
                store.clients.filter((c) => c.status === 'active').length
              } active</div>
              <div class="summary-tile__meta">${
                store.clients.filter((c) => c.status === 'at_risk').length
              } at risk · ${
                store.clients.filter((c) => c.status === 'onboarding').length
              } onboarding</div>
            </button>

            <button type="button" class="summary-tile" data-nav="finance">
              <div class="summary-tile__top">
                <span>Finance status</span>
                ${renderStatusTag({
                  label: `${overdueInvoices.length} overdue`,
                  tone: overdueInvoices.length > 0 ? 'danger' : 'success',
                  dot: false,
                })}
              </div>
              ${renderProgressBar({
                value: Math.round((paidAmount / Math.max(1, paidAmount + outstandingAmount)) * 100),
                tone: 'success',
                showLabel: false,
              })}
              <div class="summary-tile__meta">${esc(formatCurrency(paidAmount))} collected · ${esc(
                formatCurrency(outstandingAmount)
              )} open</div>
            </button>

            <button type="button" class="summary-tile" data-nav="hiring">
              <div class="summary-tile__top">
                <span>Hiring pipeline</span>
                ${renderStatusTag({ label: `${openPositions.length} open`, tone: 'info', dot: false })}
              </div>
              <div class="summary-tile__val">${store.candidates.length} candidates</div>
              <div class="summary-tile__meta">${
                store.candidates.filter((c) => c.stage === 'Offer').length
              } offer · ${
                store.candidates.filter((c) => c.stage === 'Applied' || c.stage === 'Assessment').length
              } awaiting review</div>
            </button>

            <button type="button" class="summary-tile" data-nav="sales">
              <div class="summary-tile__top">
                <span>Sales pipeline</span>
                ${renderStatusTag({ label: `${wonDeals.length} won`, tone: 'success', dot: false })}
              </div>
              <div class="summary-tile__val">${esc(formatCurrency(pipelineValue))}</div>
              <div class="summary-tile__meta">${
                store.opportunities.filter((o) => o.followUpRequired).length
              } follow-ups needed</div>
            </button>
          </div>
        `,
      })}
    </section>

    ${scheduleModalHtml}
  `;
}
