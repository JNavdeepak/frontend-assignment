import {
  formatCurrency,
  formatDateShort,
  formatRelativeDue,
  PRIORITY_META,
  PROJECT_STATUS_META,
} from './data.js';
import { icon } from './icons.js';
import { getClientById, store } from './store.js';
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
  renderTable,
  renderTableRow,
  renderTabs,
} from './ui.js';

function getFilteredProjects() {
  const { tab, statusFilter, clientFilter, search } = store.projectsUi;
  const q = search.trim().toLowerCase();
  return store.projects.filter((p) => {
    if (tab === 'active_group' && p.status === 'completed') return false;
    if (tab === 'completed' && p.status !== 'completed') return false;
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (clientFilter !== 'all' && p.clientId !== clientFilter) return false;
    if (!q) return true;
    const clientName = getClientById(p.clientId)?.name ?? '';
    return `${p.name} ${clientName} ${p.owner} ${p.summary}`.toLowerCase().includes(q);
  });
}

export function renderProjectsResults() {
  const filtered = getFilteredProjects();
  const { selectedId } = store.projectsUi;

  if (filtered.length === 0) {
    return renderEmptyState({
      title: 'No projects match these filters',
      description: 'Clear your search or switch status filters to see all client projects.',
      action: renderButton({
        size: 'sm',
        label: 'Show all projects',
        attrs: 'data-action="projects-reset"',
      }),
    });
  }

  const rowsHtml = filtered
    .map((project) => {
      const client = getClientById(project.clientId);
      const statusMeta = PROJECT_STATUS_META[project.status];
      const progressTone =
        project.status === 'at_risk'
          ? 'danger'
          : project.status === 'completed'
            ? 'success'
            : 'accent';

      return renderTableRow({
        clickable: true,
        selected: selectedId === project.id,
        attrs: `data-action="open-project" data-id="${esc(project.id)}"`,
        cells: [
          `<td>
            <div style="font-weight:500;">${esc(project.name)}</div>
            <div style="font-size:12px;color:var(--text-muted);">${
              project.milestones.filter((m) => m.completed).length
            }/${project.milestones.length} milestones</div>
          </td>`,
          `<td>
            <button type="button" class="link-btn" data-nav="clients" data-nav-id="${esc(
              client?.id || ''
            )}">${esc(client?.name ?? 'Unknown')}</button>
          </td>`,
          `<td>${renderStatusTag({ label: statusMeta.label, tone: statusMeta.tone })}</td>`,
          `<td>${renderPriorityPill(project.priority)}</td>`,
          `<td>${esc(project.owner)}</td>`,
          `<td>
            <div class="tabular-nums">${esc(formatDateShort(project.deadline))}</div>
            <div style="font-size:11.5px;color:var(--text-muted);">${
              project.status === 'completed' ? 'Delivered' : esc(formatRelativeDue(project.deadline))
            }</div>
          </td>`,
          `<td>${renderProgressBar({ value: project.progress, tone: progressTone })}</td>`,
        ],
      });
    })
    .join('');

  return renderTable({
    headers: [
      { label: 'Project' },
      { label: 'Client' },
      { label: 'Status' },
      { label: 'Priority' },
      { label: 'Owner' },
      { label: 'Deadline' },
      { label: 'Progress', style: 'min-width:150px;' },
    ],
    rowsHtml,
  });
}

function renderProjectDrawer() {
  const { selectedId } = store.projectsUi;
  const project = selectedId ? store.projects.find((p) => p.id === selectedId) : null;
  if (!project) return '';

  const client = getClientById(project.clientId);
  const linkedInvoices = store.invoices.filter((i) => i.projectId === project.id);

  const body = `
    <div style="display:flex;flex-direction:column;gap:18px;">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        ${renderStatusTag(PROJECT_STATUS_META[project.status])}
        ${renderStatusTag({
          label: `${PRIORITY_META[project.priority].label} priority`,
          tone: PRIORITY_META[project.priority].tone,
        })}
        ${renderStatusTag({
          label: `Budget ${formatCurrency(project.budget)}`,
          tone: 'neutral',
          dot: false,
        })}
      </div>

      <p style="font-size:13.5px;color:var(--text-secondary);line-height:1.6;">${esc(project.summary)}</p>

      <div class="info-grid">
        <div class="ui-card" style="padding:12px;">
          <div class="info-item__label">Deadline</div>
          <div class="info-item__value tabular-nums" style="display:flex;align-items:center;gap:6px;">
            ${icon('calendar', 14)}
            <span>${esc(formatDateShort(project.deadline))} (${esc(formatRelativeDue(project.deadline))})</span>
          </div>
        </div>
        <div class="ui-card" style="padding:12px;">
          <div class="info-item__label">Update status</div>
          <div style="margin-top:4px;">
            ${renderSelect({
              ariaLabel: 'Project status',
              value: project.status,
              attrs: `data-change="project-status" data-id="${esc(project.id)}"`,
              options: [
                { value: 'active', label: 'Active' },
                { value: 'in_review', label: 'In Review' },
                { value: 'at_risk', label: 'At Risk' },
                { value: 'completed', label: 'Completed' },
              ],
            })}
          </div>
        </div>
      </div>

      ${renderCard({
        title: 'Milestones',
        subtitle: 'Toggle milestones to update live project completion',
        action: `<span class="tabular-nums" style="font-size:12.5px;font-weight:600;">${project.progress}%</span>`,
        flush: true,
        body: `<div class="feed-list">
          ${project.milestones
            .map(
              (ms) => `
            <button
              type="button"
              class="feed-row feed-row--btn"
              data-action="toggle-milestone"
              data-project-id="${esc(project.id)}"
              data-milestone-id="${esc(ms.id)}"
            >
              <div style="display:flex;align-items:center;gap:10px;">
                ${
                  ms.completed
                    ? icon('checkSquare', 16, 'color:var(--success);flex-shrink:0;')
                    : icon('square', 16, 'color:var(--text-subtle);flex-shrink:0;')
                }
                <span style="font-size:13px;${
                  ms.completed
                    ? 'text-decoration:line-through;color:var(--text-muted);'
                    : 'color:var(--text-primary);'
                }">${esc(ms.title)}</span>
              </div>
              <span class="tabular-nums" style="font-size:12px;color:var(--text-muted);">${esc(
                formatDateShort(ms.dueDate)
              )}</span>
            </button>
          `
            )
            .join('')}
        </div>`,
      })}

      ${
        linkedInvoices.length > 0
          ? renderCard({
              title: 'Linked Invoices',
              flush: true,
              body: `<div class="feed-list">
                ${linkedInvoices
                  .map(
                    (inv) => `
                  <div class="feed-row">
                    <div>
                      <div style="font-weight:500;font-size:13px;">${esc(inv.invoiceNumber)}</div>
                      <div style="font-size:12px;color:var(--text-muted);">${esc(inv.title)}</div>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px;">
                      <span class="tabular-nums" style="font-weight:600;">${esc(formatCurrency(inv.amount))}</span>
                      ${renderButton({
                        variant: 'ghost',
                        size: 'sm',
                        label: 'Open',
                        attrs: `data-nav="finance" data-nav-id="${esc(inv.id)}"`,
                      })}
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>`,
            })
          : ''
      }
    </div>
  `;

  const footer = `
    ${
      client
        ? renderButton({
            variant: 'secondary',
            label: 'Open client profile',
            iconRight: icon('arrowUpRight', 14),
            attrs: `data-nav="clients" data-nav-id="${esc(client.id)}"`,
          })
        : ''
    }
    ${renderButton({
      variant: 'primary',
      label: 'Done',
      attrs: 'data-action="close-project-drawer"',
    })}
  `;

  return renderPanel({
    open: true,
    mode: 'drawer',
    title: project.name,
    subtitle: `${client?.name ?? 'Client'} · Owner: ${project.owner}`,
    body,
    footer,
    closeAction: 'close-project-drawer',
  });
}

export function renderProjects() {
  const { tab, search, statusFilter, clientFilter } = store.projectsUi;
  const activeProjects = store.projects.filter((p) => p.status !== 'completed');
  const completedProjects = store.projects.filter((p) => p.status === 'completed');
  const atRiskProjects = store.projects.filter((p) => p.status === 'at_risk');
  const avgProgress = activeProjects.length
    ? Math.round(activeProjects.reduce((sum, p) => sum + p.progress, 0) / activeProjects.length)
    : 100;

  const hasFilters = Boolean(search || statusFilter !== 'all' || clientFilter !== 'all');

  const tabsHtml = `<div style="padding:0 16px;border-bottom:1px solid var(--border-subtle);">${renderTabs({
    ariaLabel: 'Project scope tabs',
    value: tab,
    actionName: 'projects-tab',
    items: [
      { id: 'all', label: 'All Projects', count: store.projects.length },
      { id: 'active_group', label: 'Active', count: activeProjects.length },
      { id: 'completed', label: 'Completed', count: completedProjects.length },
    ],
  })}</div>`;

  const toolbarHtml = `
    <div style="padding:14px 16px;border-bottom:1px solid var(--border-subtle);">
      <div class="toolbar">
        <div class="toolbar__filters">
          <div class="toolbar__search">
            ${renderInput({
              id: 'projects-search',
              placeholder: 'Search project, client, or owner...',
              iconLeft: icon('search', 14),
              value: search,
              clearAction: 'projects-clear-search',
              attrs: 'data-input="projects-search"',
            })}
          </div>
          <div class="toolbar__select">
            ${renderSelect({
              ariaLabel: 'Filter by status',
              value: statusFilter,
              attrs: 'data-change="projects-status-filter"',
              options: [
                { value: 'all', label: 'All statuses' },
                { value: 'active', label: 'Active' },
                { value: 'in_review', label: 'In Review' },
                { value: 'at_risk', label: 'At Risk' },
                { value: 'completed', label: 'Completed' },
              ],
            })}
          </div>
          <div class="toolbar__select">
            ${renderSelect({
              ariaLabel: 'Filter by client',
              value: clientFilter,
              attrs: 'data-change="projects-client-filter"',
              options: [
                { value: 'all', label: 'All clients' },
                ...store.clients.map((c) => ({ value: c.id, label: c.name })),
              ],
            })}
          </div>
        </div>
        ${
          hasFilters
            ? renderButton({
                variant: 'ghost',
                size: 'sm',
                label: 'Reset filters',
                attrs: 'data-action="projects-reset"',
              })
            : ''
        }
      </div>
    </div>
  `;

  return `
    <div class="page-head">
      <div>
        <h1 class="page-head__title">Projects</h1>
        <p class="page-head__subtitle">Delivery status, deadlines, and client-linked milestones across all active workstreams.</p>
      </div>
    </div>

    ${
      atRiskProjects.length > 0
        ? renderAlert({
            variant: 'warning',
            title: `${atRiskProjects.length} project currently flagged At Risk`,
            description: `${esc(atRiskProjects[0].name)} (${esc(
              getClientById(atRiskProjects[0].clientId)?.name ?? ''
            )}) is due ${esc(formatDateShort(atRiskProjects[0].deadline))}.`,
            actions: renderButton({
              size: 'sm',
              variant: 'secondary',
              label: 'Inspect project',
              attrs: `data-action="open-project" data-id="${esc(atRiskProjects[0].id)}"`,
            }),
          })
        : ''
    }

    <section class="stats-panel stats-panel--4" aria-label="Projects overview">
      <div class="metric metric--static tone-total">
        <span class="metric__top">${icon('layers', 15)}<span>Total Projects</span></span>
        <strong class="metric__value">${store.projects.length}</strong>
        <span class="metric__meta">Across ${store.clients.length} client accounts</span>
        ${renderRadialMeter(1)}
      </div>
      <div class="metric metric--static tone-info">
        <span class="metric__top">${icon('circleDot', 15)}<span>Active Workstreams</span></span>
        <strong class="metric__value">${activeProjects.length}</strong>
        <span class="metric__meta">${atRiskProjects.length} at risk · ${
          store.projects.filter((p) => p.status === 'in_review').length
        } in review</span>
        ${renderRadialMeter(activeProjects.length / Math.max(1, store.projects.length))}
      </div>
      <div class="metric metric--static tone-success">
        <span class="metric__top">${icon('checkCircle2', 15)}<span>Completed</span></span>
        <strong class="metric__value">${completedProjects.length}</strong>
        <span class="metric__meta">Delivered on schedule</span>
        ${renderRadialMeter(completedProjects.length / Math.max(1, store.projects.length))}
      </div>
      <div class="metric metric--static tone-total">
        <span class="metric__top">${icon('trendingUp', 15)}<span>Average Progress</span></span>
        <strong class="metric__value">${avgProgress}%</strong>
        <div style="width:100%;max-width:140px;">${renderProgressBar({ value: avgProgress, showLabel: false })}</div>
      </div>
    </section>

    ${renderCard({
      headerExtra: `${tabsHtml}${toolbarHtml}`,
      flush: true,
      body: `<div data-region="module-results">${renderProjectsResults()}</div>`,
    })}

    ${renderProjectDrawer()}
  `;
}
