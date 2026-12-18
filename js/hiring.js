import { formatDateShort, HIRING_STAGE_META, WORKSPACE_TODAY } from './data.js';
import { icon } from './icons.js';
import { getPositionById, store } from './store.js';
import {
  esc,
  renderButton,
  renderCard,
  renderEmptyState,
  renderInput,
  renderPanel,
  renderRadialMeter,
  renderSelect,
  renderStatusTag,
  renderTable,
  renderTableRow,
  renderTabs,
} from './ui.js';

const HIRING_STAGES = [
  'Applied',
  'Screening',
  'Interview',
  'Assessment',
  'Offer',
  'Hired',
  'Rejected',
];

function getFilteredCandidates() {
  const { stageFilter, positionFilter, search } = store.hiringUi;
  const q = search.trim().toLowerCase();
  return store.candidates.filter((c) => {
    if (stageFilter !== 'all' && c.stage !== stageFilter) return false;
    if (positionFilter !== 'all' && c.positionId !== positionFilter) return false;
    if (!q) return true;
    const posTitle = getPositionById(c.positionId)?.title ?? '';
    return `${c.name} ${c.email} ${posTitle} ${c.recruiter}`.toLowerCase().includes(q);
  });
}

export function renderHiringResults() {
  const filtered = getFilteredCandidates();
  const { selectedId } = store.hiringUi;

  if (filtered.length === 0) {
    return renderEmptyState({
      title: 'No candidates match these filters',
      description: 'Try choosing another stage tab or clearing the search filter.',
      action: renderButton({
        size: 'sm',
        label: 'Show all candidates',
        attrs: 'data-action="hiring-reset"',
      }),
    });
  }

  const rowsHtml = filtered
    .map((cand) => {
      const pos = getPositionById(cand.positionId);
      const meta = HIRING_STAGE_META[cand.stage];
      return renderTableRow({
        clickable: true,
        selected: selectedId === cand.id,
        attrs: `data-action="open-candidate" data-id="${esc(cand.id)}"`,
        cells: [
          `<td>
            <div style="font-weight:500;">${esc(cand.name)}</div>
            <div style="font-size:12px;color:var(--text-muted);">${esc(cand.location)} · ${
              cand.experienceYears
            }y exp</div>
          </td>`,
          `<td>
            <div style="font-weight:500;">${esc(pos?.title ?? 'Role')}</div>
            <div style="font-size:12px;color:var(--text-muted);">${esc(pos?.department ?? '')}</div>
          </td>`,
          `<td class="tabular-nums">${esc(formatDateShort(cand.applicationDate))}</td>`,
          `<td>${renderStatusTag(meta)}</td>`,
          `<td>${
            cand.interviewDate
              ? `<div class="tabular-nums">${esc(formatDateShort(cand.interviewDate))}</div>
                 <div style="font-size:11.5px;color:var(--text-muted);">${esc(
                   cand.interviewTime || ''
                 )}</div>`
              : '<span style="color:var(--text-subtle);">Not scheduled</span>'
          }</td>`,
          `<td>${esc(cand.recruiter)}</td>`,
        ],
      });
    })
    .join('');

  return renderTable({
    headers: [
      { label: 'Candidate' },
      { label: 'Position' },
      { label: 'Application Date' },
      { label: 'Current Stage' },
      { label: 'Interview Date' },
      { label: 'Recruiter' },
    ],
    rowsHtml,
  });
}

function renderCandidateDrawer() {
  const { selectedId } = store.hiringUi;
  const cand = selectedId ? store.candidates.find((c) => c.id === selectedId) : null;
  if (!cand) return '';
  const pos = getPositionById(cand.positionId);

  const body = `
    <div style="display:flex;flex-direction:column;gap:18px;">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
        <div style="display:flex;align-items:center;gap:8px;">
          ${renderStatusTag(HIRING_STAGE_META[cand.stage])}
          <span style="display:inline-flex;align-items:center;gap:4px;font-size:12.5px;color:var(--text-secondary);">
            ${icon('star', 13, 'color:var(--warning);')}
            <span>${cand.rating.toFixed(1)} / 5.0</span>
          </span>
        </div>
        <span style="display:inline-flex;align-items:center;gap:4px;font-size:12.5px;color:var(--accent);">
          ${icon('externalLink', 13)}
          <span>${esc(cand.portfolioUrl)}</span>
        </span>
      </div>

      <p style="font-size:13.5px;color:var(--text-secondary);line-height:1.6;">${esc(cand.summary)}</p>

      <div class="info-grid">
        <div class="ui-card" style="padding:12px;">
          <div class="info-item__label">Update Stage</div>
          <div style="margin-top:4px;">
            ${renderSelect({
              ariaLabel: 'Candidate hiring stage',
              value: cand.stage,
              attrs: `data-change="candidate-stage" data-id="${esc(cand.id)}"`,
              options: HIRING_STAGES.map((st) => ({ value: st, label: st })),
            })}
          </div>
        </div>
        <div class="ui-card" style="padding:12px;">
          <div class="info-item__label">Recruiter &amp; Contact</div>
          <div class="info-item__value">${esc(cand.recruiter)}</div>
          <div style="font-size:12px;color:var(--text-muted);">${esc(cand.email)}</div>
        </div>
      </div>

      ${renderCard({
        title: 'Schedule interview',
        subtitle: "Adds interview directly to Home's upcoming schedule",
        body: `
          <form data-form="candidate-interview" data-candidate-id="${esc(cand.id)}" style="display:flex;flex-direction:column;gap:10px;">
            <div class="info-grid">
              ${renderInput({
                id: 'cand-int-date',
                label: 'Date',
                type: 'date',
                value: WORKSPACE_TODAY,
                required: true,
                attrs: 'name="date"',
              })}
              ${renderInput({
                id: 'cand-int-time',
                label: 'Time',
                value: '04:00 PM',
                required: true,
                attrs: 'name="time"',
              })}
            </div>
            <div style="display:flex;justify-content:flex-end;">
              ${renderButton({
                type: 'submit',
                size: 'sm',
                variant: 'primary',
                label: 'Book interview',
                iconLeft: icon('calendarPlus', 13),
              })}
            </div>
          </form>
        `,
      })}

      ${renderCard({
        title: 'Candidate activity',
        flush: true,
        body: `<div class="feed-list">
          ${cand.activities
            .map(
              (act) => `
            <div class="feed-row">
              <div class="feed-row__main">
                <div class="feed-row__title">${esc(act.note)}</div>
                <div class="feed-row__meta">
                  <span>${esc(act.author)}</span>
                  <span>·</span>
                  <span class="tabular-nums">${esc(formatDateShort(act.date))}</span>
                </div>
              </div>
            </div>
          `
            )
            .join('')}
        </div>`,
      })}
    </div>
  `;

  return renderPanel({
    open: true,
    mode: 'drawer',
    title: cand.name,
    subtitle: `${pos?.title ?? 'Role'} · ${cand.location}`,
    body,
    closeAction: 'close-candidate-drawer',
  });
}

export function renderHiring() {
  const { stageFilter, positionFilter, search } = store.hiringUi;
  const openPositions = store.positions.filter((p) => p.status === 'open');
  const interviewsScheduled = store.candidates.filter(
    (c) => Boolean(c.interviewDate) && c.stage !== 'Rejected' && c.stage !== 'Hired'
  );
  const awaitingReview = store.candidates.filter(
    (c) => c.stage === 'Applied' || c.stage === 'Assessment'
  );

  const tabsHtml = `<div style="padding:0 16px;border-bottom:1px solid var(--border-subtle);">${renderTabs({
    ariaLabel: 'Filter candidates by hiring stage',
    value: stageFilter,
    actionName: 'hiring-stage-tab',
    items: [
      { id: 'all', label: 'All', count: store.candidates.length },
      ...HIRING_STAGES.map((st) => ({
        id: st,
        label: st,
        count: store.candidates.filter((c) => c.stage === st).length,
      })),
    ],
  })}</div>`;

  const toolbarHtml = `
    <div style="padding:14px 16px;border-bottom:1px solid var(--border-subtle);">
      <div class="toolbar">
        <div class="toolbar__filters">
          <div class="toolbar__search">
            ${renderInput({
              id: 'hiring-search',
              placeholder: 'Search candidate, role, or recruiter...',
              iconLeft: icon('search', 14),
              value: search,
              clearAction: 'hiring-clear-search',
              attrs: 'data-input="hiring-search"',
            })}
          </div>
          <div class="toolbar__select">
            ${renderSelect({
              ariaLabel: 'Filter by open position',
              value: positionFilter,
              attrs: 'data-change="hiring-position-filter"',
              options: [
                { value: 'all', label: 'All positions' },
                ...store.positions.map((pos) => ({ value: pos.id, label: pos.title })),
              ],
            })}
          </div>
        </div>
        ${
          search || stageFilter !== 'all' || positionFilter !== 'all'
            ? renderButton({
                variant: 'ghost',
                size: 'sm',
                label: 'Reset',
                attrs: 'data-action="hiring-reset"',
              })
            : ''
        }
      </div>
    </div>
  `;

  return `
    <div class="page-head">
      <div>
        <h1 class="page-head__title">Hiring</h1>
        <p class="page-head__subtitle">Open roles, candidate progression across hiring stages, and interview scheduling.</p>
      </div>
    </div>

    <section class="stats-panel stats-panel--4" aria-label="Hiring metrics">
      <div class="metric metric--static tone-total">
        <span class="metric__top">${icon('users', 15)}<span>Total Candidates</span></span>
        <strong class="metric__value">${store.candidates.length}</strong>
        <span class="metric__meta">Across ${store.positions.length} active reqs</span>
        ${renderRadialMeter(1)}
      </div>
      <div class="metric metric--static tone-info">
        <span class="metric__top">${icon('layers', 15)}<span>Open Positions</span></span>
        <strong class="metric__value">${openPositions.length}</strong>
        <span class="metric__meta">Design, Engineering, Delivery, Ops</span>
        ${renderRadialMeter(openPositions.length / Math.max(1, store.positions.length))}
      </div>
      <div class="metric metric--static tone-success">
        <span class="metric__top">${icon('calendarClock', 15)}<span>Interviews Scheduled</span></span>
        <strong class="metric__value">${interviewsScheduled.length}</strong>
        <span class="metric__meta">Synced with Home schedule</span>
        ${renderRadialMeter(interviewsScheduled.length / Math.max(1, store.candidates.length))}
      </div>
      <div class="metric metric--static tone-warning">
        <span class="metric__top">${icon('clockAlert', 15)}<span>Awaiting Review</span></span>
        <strong class="metric__value">${awaitingReview.length}</strong>
        <span class="metric__meta">New applications &amp; assessments</span>
        ${renderRadialMeter(awaitingReview.length / Math.max(1, store.candidates.length))}
      </div>
    </section>

    ${renderCard({
      headerExtra: `${tabsHtml}${toolbarHtml}`,
      flush: true,
      body: `<div data-region="module-results">${renderHiringResults()}</div>`,
    })}

    ${renderCandidateDrawer()}
  `;
}
