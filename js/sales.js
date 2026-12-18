import { formatCurrency, formatDateShort, SALES_STAGE_META } from './data.js';
import { icon } from './icons.js';
import { getClientById, store } from './store.js';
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
  renderTextarea,
} from './ui.js';

const SALES_STAGES = [
  'New Lead',
  'Qualified',
  'Proposal',
  'Negotiation',
  'Won',
  'Lost',
];

function getFilteredOpportunities() {
  const { stageFilter, followUpOnly, search } = store.salesUi;
  const q = search.trim().toLowerCase();
  return store.opportunities.filter((o) => {
    if (stageFilter !== 'all' && o.stage !== stageFilter) return false;
    if (followUpOnly && !o.followUpRequired) return false;
    if (!q) return true;
    const clientName = getClientById(o.clientId)?.name ?? '';
    return `${o.name} ${clientName} ${o.owner} ${o.nextStep}`.toLowerCase().includes(q);
  });
}

export function renderSalesResults() {
  const filtered = getFilteredOpportunities();
  const { view, selectedId } = store.salesUi;

  if (filtered.length === 0) {
    return renderEmptyState({
      title: 'No opportunities match these filters',
      description: 'Reset search or filters to see your full sales pipeline.',
      action: renderButton({
        size: 'sm',
        label: 'Show all deals',
        attrs: 'data-action="sales-reset"',
      }),
    });
  }

  if (view === 'board') {
    return `
      <div style="padding:16px;">
        <div class="pipeline-board">
          ${SALES_STAGES.map((stage) => {
            const colDeals = filtered.filter((d) => d.stage === stage);
            const colSum = colDeals.reduce((sum, d) => sum + d.dealValue, 0);
            const meta = SALES_STAGE_META[stage];
            return `
              <div class="pipeline-col">
                <div class="pipeline-col__head">
                  ${renderStatusTag(meta)}
                  <span class="tabular-nums" style="font-size:11.5px;color:var(--text-muted);">${
                    colDeals.length
                  } · ${esc(formatCurrency(colSum))}</span>
                </div>
                ${
                  colDeals.length === 0
                    ? `<div style="font-size:12px;color:var(--text-subtle);padding:12px 4px;">No deals in ${esc(
                        stage
                      )}</div>`
                    : colDeals
                        .map((deal) => {
                          const client = getClientById(deal.clientId);
                          return `
                            <button type="button" class="deal-card" data-action="open-opportunity" data-id="${esc(
                              deal.id
                            )}">
                              <div style="font-weight:600;font-size:13px;">${esc(deal.name)}</div>
                              <div style="font-size:12px;color:var(--text-muted);">${esc(
                                client?.name ?? 'Client'
                              )}</div>
                              <div style="display:flex;align-items:center;justify-content:space-between;width:100%;margin-top:2px;">
                                <span class="tabular-nums" style="font-weight:600;font-size:13px;">${esc(
                                  formatCurrency(deal.dealValue)
                                )}</span>
                                <span class="tabular-nums" style="font-size:11.5px;color:var(--text-muted);">${esc(
                                  formatDateShort(deal.expectedCloseDate)
                                )}</span>
                              </div>
                              <div style="display:flex;align-items:center;justify-content:space-between;width:100%;font-size:11.5px;color:var(--text-muted);">
                                <span>${esc(deal.owner)}</span>
                                ${
                                  deal.followUpRequired
                                    ? renderStatusTag({ label: 'Follow-up', tone: 'warning' })
                                    : ''
                                }
                              </div>
                            </button>
                          `;
                        })
                        .join('')
                }
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  const rowsHtml = filtered
    .map((deal) => {
      const client = getClientById(deal.clientId);
      const meta = SALES_STAGE_META[deal.stage];
      return renderTableRow({
        clickable: true,
        selected: selectedId === deal.id,
        attrs: `data-action="open-opportunity" data-id="${esc(deal.id)}"`,
        cells: [
          `<td>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span style="font-weight:500;">${esc(deal.name)}</span>
              ${deal.followUpRequired ? renderStatusTag({ label: 'Follow-up', tone: 'warning' }) : ''}
            </div>
            <div style="font-size:12px;color:var(--text-muted);">${esc(deal.nextStep)}</div>
          </td>`,
          `<td>
            <button type="button" class="link-btn" data-nav="clients" data-nav-id="${esc(
              client?.id || ''
            )}">${esc(client?.name ?? 'Client')}</button>
          </td>`,
          `<td class="tabular-nums" style="font-weight:600;">${esc(formatCurrency(deal.dealValue))}</td>`,
          `<td>${esc(deal.owner)}</td>`,
          `<td>${renderStatusTag(meta)}</td>`,
          `<td class="tabular-nums">${esc(formatDateShort(deal.expectedCloseDate))}</td>`,
        ],
      });
    })
    .join('');

  return renderTable({
    headers: [
      { label: 'Opportunity' },
      { label: 'Company / Client' },
      { label: 'Deal Value' },
      { label: 'Sales Owner' },
      { label: 'Current Stage' },
      { label: 'Expected Close' },
    ],
    rowsHtml,
  });
}

function renderOpportunityDrawer() {
  const { selectedId } = store.salesUi;
  const opp = selectedId ? store.opportunities.find((o) => o.id === selectedId) : null;
  if (!opp) return '';
  const client = getClientById(opp.clientId);

  const body = `
    <div style="display:flex;flex-direction:column;gap:18px;">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        ${renderStatusTag(SALES_STAGE_META[opp.stage])}
        ${renderStatusTag({ label: `${opp.probability}% probability`, tone: 'neutral', dot: false })}
        ${opp.followUpRequired ? renderStatusTag({ label: 'Follow-up required', tone: 'warning' }) : ''}
      </div>

      <div class="info-grid">
        <div class="ui-card" style="padding:12px;">
          <div class="info-item__label">Move Stage</div>
          <div style="margin-top:4px;">
            ${renderSelect({
              ariaLabel: 'Opportunity stage',
              value: opp.stage,
              attrs: `data-change="opportunity-stage" data-id="${esc(opp.id)}"`,
              options: SALES_STAGES.map((st) => ({ value: st, label: st })),
            })}
          </div>
        </div>
        <div class="ui-card" style="padding:12px;">
          <div class="info-item__label">Owner &amp; Expected Close</div>
          <div class="info-item__value">${esc(opp.owner)}</div>
          <div class="tabular-nums" style="font-size:12px;color:var(--text-muted);">Close ${esc(
            formatDateShort(opp.expectedCloseDate)
          )}</div>
        </div>
      </div>

      <form data-form="opportunity-followup" data-opp-id="${esc(opp.id)}" style="display:flex;flex-direction:column;gap:10px;">
        ${renderTextarea({
          id: 'opp-next-step',
          label: 'Next step / follow-up note',
          value: opp.nextStep,
          attrs: 'name="nextStep"',
        })}
        <div style="display:flex;justify-content:flex-end;">
          ${renderButton({
            type: 'submit',
            size: 'sm',
            variant: 'primary',
            label: 'Log follow-up',
            iconLeft: icon('check', 13),
          })}
        </div>
      </form>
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
      attrs: 'data-action="close-opportunity-drawer"',
    })}
  `;

  return renderPanel({
    open: true,
    mode: 'drawer',
    title: opp.name,
    subtitle: `${client?.name ?? 'Client'} · ${formatCurrency(opp.dealValue)}`,
    body,
    footer,
    closeAction: 'close-opportunity-drawer',
  });
}

export function renderSales() {
  const { view, stageFilter, followUpOnly, search } = store.salesUi;
  const activeDeals = store.opportunities.filter((o) => o.stage !== 'Won' && o.stage !== 'Lost');
  const wonDeals = store.opportunities.filter((o) => o.stage === 'Won');
  const lostDeals = store.opportunities.filter((o) => o.stage === 'Lost');
  const followUpsNeeded = activeDeals.filter((o) => o.followUpRequired);

  const pipelineValue = activeDeals.reduce((sum, o) => sum + o.dealValue, 0);
  const wonValue = wonDeals.reduce((sum, o) => sum + o.dealValue, 0);

  const toolbarHtml = `
    <div style="padding:14px 16px;border-bottom:1px solid var(--border-subtle);">
      <div class="toolbar">
        <div class="toolbar__filters">
          <div class="toolbar__search">
            ${renderInput({
              id: 'sales-search',
              placeholder: 'Search opportunity, client, or owner...',
              iconLeft: icon('search', 14),
              value: search,
              clearAction: 'sales-clear-search',
              attrs: 'data-input="sales-search"',
            })}
          </div>
          <div class="toolbar__select">
            ${renderSelect({
              ariaLabel: 'Filter by stage',
              value: stageFilter,
              attrs: 'data-change="sales-stage-filter"',
              options: [
                { value: 'all', label: 'All stages' },
                ...SALES_STAGES.map((st) => ({ value: st, label: st })),
              ],
            })}
          </div>
          ${renderButton({
            variant: followUpOnly ? 'primary' : 'secondary',
            label: `Follow-ups needed (${followUpsNeeded.length})`,
            attrs: 'data-action="sales-toggle-followup"',
          })}
        </div>
        ${
          search || stageFilter !== 'all' || followUpOnly
            ? renderButton({
                variant: 'ghost',
                size: 'sm',
                label: 'Reset',
                attrs: 'data-action="sales-reset"',
              })
            : ''
        }
      </div>
    </div>
  `;

  return `
    <div class="page-head">
      <div>
        <h1 class="page-head__title">Sales</h1>
        <p class="page-head__subtitle">CRM pipeline across active client expansions, proposals, and closed deals.</p>
      </div>

      ${renderTabs({
        variant: 'segmented',
        ariaLabel: 'Sales view mode',
        value: view,
        actionName: 'sales-view-tab',
        items: [
          { id: 'board', label: 'Pipeline Board', icon: icon('kanban', 14) },
          { id: 'table', label: 'Table View', icon: icon('table2', 14) },
        ],
      })}
    </div>

    <section class="stats-panel" aria-label="Sales pipeline metrics">
      <div class="metric metric--static tone-total">
        <span class="metric__top">${icon('layers', 15)}<span>Total Opportunities</span></span>
        <strong class="metric__value">${store.opportunities.length}</strong>
        <span class="metric__meta">${activeDeals.length} active in pipeline</span>
        ${renderRadialMeter(activeDeals.length / Math.max(1, store.opportunities.length))}
      </div>
      <div class="metric metric--static tone-info">
        <span class="metric__top">${icon('trendingUp', 15)}<span>Pipeline Value</span></span>
        <strong class="metric__value">${esc(formatCurrency(pipelineValue))}</strong>
        <span class="metric__meta">Active pipeline stages</span>
        ${renderRadialMeter(pipelineValue / Math.max(1, pipelineValue + wonValue))}
      </div>
      <div class="metric metric--static tone-success">
        <span class="metric__top">${icon('checkCircle2', 15)}<span>Won Deals</span></span>
        <strong class="metric__value">${wonDeals.length}</strong>
        <span class="metric__meta">${esc(formatCurrency(wonValue))} closed won</span>
        ${renderRadialMeter(wonDeals.length / Math.max(1, store.opportunities.length))}
      </div>
      <div class="metric metric--static tone-danger">
        <span class="metric__top">${icon('ban', 15)}<span>Lost Deals</span></span>
        <strong class="metric__value">${lostDeals.length}</strong>
        <span class="metric__meta">${esc(
          formatCurrency(lostDeals.reduce((sum, o) => sum + o.dealValue, 0))
        )} deferred/lost</span>
        ${renderRadialMeter(lostDeals.length / Math.max(1, store.opportunities.length))}
      </div>
      <div class="metric metric--static tone-warning">
        <span class="metric__top">${icon('clockAlert', 15)}<span>Follow-ups Required</span></span>
        <strong class="metric__value">${followUpsNeeded.length}</strong>
        <span class="metric__meta">Need outreach today</span>
        ${renderRadialMeter(followUpsNeeded.length / Math.max(1, activeDeals.length))}
      </div>
    </section>

    ${renderCard({
      headerExtra: toolbarHtml,
      flush: true,
      body: `<div data-region="module-results">${renderSalesResults()}</div>`,
    })}

    ${renderOpportunityDrawer()}
  `;
}
