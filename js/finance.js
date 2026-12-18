import {
  formatCurrency,
  formatDateShort,
  formatRelativeDue,
  INVOICE_STATUS_META,
  REVENUE_HISTORY,
} from './data.js';
import { icon } from './icons.js';
import { getClientById, getProjectById, store } from './store.js';
import {
  esc,
  renderAlert,
  renderButton,
  renderCard,
  renderEmptyState,
  renderInput,
  renderPanel,
  renderRadialMeter,
  renderStatusTag,
  renderTable,
  renderTableRow,
  renderTabs,
} from './ui.js';

function getFilteredInvoices() {
  const { tab, search } = store.financeUi;
  const q = search.trim().toLowerCase();
  return store.invoices.filter((inv) => {
    if (tab !== 'all' && inv.status !== tab) return false;
    if (!q) return true;
    const clientName = getClientById(inv.clientId)?.name ?? '';
    return `${inv.invoiceNumber} ${inv.title} ${clientName}`.toLowerCase().includes(q);
  });
}

export function renderFinanceResults() {
  const filtered = getFilteredInvoices();
  const { selectedId } = store.financeUi;

  if (filtered.length === 0) {
    return renderEmptyState({
      title: 'No matching invoices',
      description: 'Try switching payment status tabs or clearing the search box.',
      action: renderButton({
        size: 'sm',
        label: 'Show all invoices',
        attrs: 'data-action="finance-reset"',
      }),
    });
  }

  const rowsHtml = filtered
    .map((inv) => {
      const client = getClientById(inv.clientId);
      const meta = INVOICE_STATUS_META[inv.status];
      return renderTableRow({
        clickable: true,
        selected: selectedId === inv.id,
        attrs: `data-action="open-invoice" data-id="${esc(inv.id)}"`,
        cells: [
          `<td>
            <div class="mono" style="font-weight:600;font-size:12.5px;">${esc(inv.invoiceNumber)}</div>
            <div style="font-size:12px;color:var(--text-muted);">${esc(inv.title)}</div>
          </td>`,
          `<td>
            <button type="button" class="link-btn" data-nav="clients" data-nav-id="${esc(
              client?.id || ''
            )}">${esc(client?.name ?? 'Unknown')}</button>
          </td>`,
          `<td class="tabular-nums" style="font-weight:600;">${esc(formatCurrency(inv.amount))}</td>`,
          `<td class="tabular-nums">${esc(formatDateShort(inv.issueDate))}</td>`,
          `<td>
            <div class="tabular-nums">${esc(formatDateShort(inv.dueDate))}</div>
            ${
              inv.status !== 'paid'
                ? `<div style="font-size:11.5px;color:${
                    inv.status === 'overdue' ? 'var(--danger)' : 'var(--text-muted)'
                  };">${esc(formatRelativeDue(inv.dueDate))}</div>`
                : ''
            }
          </td>`,
          `<td>${renderStatusTag(meta)}</td>`,
          `<td style="text-align:right;" data-stop-row="true">
            ${
              inv.status !== 'paid'
                ? `<div style="display:inline-flex;gap:6px;">
                    ${renderButton({
                      size: 'sm',
                      variant: 'ghost',
                      label: 'Remind',
                      iconLeft: icon('mail', 13),
                      attrs: `data-action="send-invoice-reminder" data-id="${esc(inv.id)}"`,
                    })}
                    ${renderButton({
                      size: 'sm',
                      variant: 'secondary',
                      label: 'Mark paid',
                      iconLeft: icon('checkCircle2', 13),
                      attrs: `data-action="mark-invoice-paid" data-id="${esc(inv.id)}"`,
                    })}
                  </div>`
                : `<span style="font-size:12px;color:var(--text-muted);">Paid ${
                    inv.paidDate ? esc(formatDateShort(inv.paidDate)) : ''
                  }</span>`
            }
          </td>`,
        ],
      });
    })
    .join('');

  return renderTable({
    headers: [
      { label: 'Invoice ID' },
      { label: 'Client' },
      { label: 'Amount' },
      { label: 'Issue Date' },
      { label: 'Due Date' },
      { label: 'Payment Status' },
      { label: 'Action', style: 'text-align:right;' },
    ],
    rowsHtml,
  });
}

function renderInvoiceDrawer() {
  const { selectedId } = store.financeUi;
  const inv = selectedId ? store.invoices.find((i) => i.id === selectedId) : null;
  if (!inv) return '';
  const client = getClientById(inv.clientId);
  const project = inv.projectId ? getProjectById(inv.projectId) : null;

  const body = `
    <div style="display:flex;flex-direction:column;gap:16px;">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        ${renderStatusTag(INVOICE_STATUS_META[inv.status])}
        ${
          project
            ? renderButton({
                size: 'sm',
                variant: 'ghost',
                label: `Project: ${project.name}`,
                attrs: `data-nav="projects" data-nav-id="${esc(project.id)}"`,
              })
            : ''
        }
      </div>

      <div class="info-grid">
        <div class="ui-card" style="padding:12px;">
          <div class="info-item__label">Issue Date</div>
          <div class="info-item__value tabular-nums">${esc(formatDateShort(inv.issueDate))}</div>
        </div>
        <div class="ui-card" style="padding:12px;">
          <div class="info-item__label">Due Date</div>
          <div class="info-item__value tabular-nums">${esc(formatDateShort(inv.dueDate))}</div>
        </div>
        <div class="ui-card" style="padding:12px;">
          <div class="info-item__label">Client Contact</div>
          <div class="info-item__value">${esc(client?.contactPerson ?? '—')}</div>
        </div>
        <div class="ui-card" style="padding:12px;">
          <div class="info-item__label">Billing Email</div>
          <div class="info-item__value">${esc(client?.email ?? '—')}</div>
        </div>
      </div>
    </div>
  `;

  const footer = `
    ${
      client
        ? renderButton({
            variant: 'secondary',
            label: 'Open client',
            attrs: `data-nav="clients" data-nav-id="${esc(client.id)}"`,
          })
        : ''
    }
    ${
      inv.status !== 'paid'
        ? renderButton({
            variant: 'primary',
            label: 'Mark as paid',
            attrs: `data-action="mark-invoice-paid" data-id="${esc(inv.id)}"`,
          })
        : renderButton({
            variant: 'primary',
            label: 'Close',
            attrs: 'data-action="close-invoice-drawer"',
          })
    }
  `;

  return renderPanel({
    open: true,
    mode: 'drawer',
    title: `${inv.invoiceNumber} · ${formatCurrency(inv.amount)}`,
    subtitle: `${client?.name ?? 'Client'} — ${inv.title}`,
    body,
    footer,
    closeAction: 'close-invoice-drawer',
  });
}

export function renderFinance() {
  const { tab, search, notice } = store.financeUi;
  const paidInvoices = store.invoices.filter((i) => i.status === 'paid');
  const pendingInvoices = store.invoices.filter((i) => i.status === 'pending');
  const overdueInvoices = store.invoices.filter((i) => i.status === 'overdue');

  const totalRevenue = paidInvoices.reduce((sum, i) => sum + i.amount, 0);
  const outstandingAmount = [...pendingInvoices, ...overdueInvoices].reduce((sum, i) => sum + i.amount, 0);
  const overdueAmount = overdueInvoices.reduce((sum, i) => sum + i.amount, 0);
  const maxChartVal = Math.max(...REVENUE_HISTORY.map((p) => p.invoiced), 1);

  const chartLegend = `
    <div style="display:flex;align-items:center;gap:12px;font-size:12px;color:var(--text-muted);">
      <span style="display:inline-flex;align-items:center;gap:5px;">
        <span style="width:8px;height:8px;border-radius:2px;background:var(--border-default);"></span>
        Invoiced
      </span>
      <span style="display:inline-flex;align-items:center;gap:5px;">
        <span style="width:8px;height:8px;border-radius:2px;background:var(--accent);"></span>
        Collected
      </span>
    </div>
  `;

  const chartHtml = `
    <div class="chart-bars" role="img" aria-label="6 month invoiced versus collected revenue bar chart">
      ${REVENUE_HISTORY.map(
        (pt) => `
        <div class="chart-col">
          <div class="chart-col__bars">
            <div class="chart-bar chart-bar--invoiced" style="height:${Math.round(
              (pt.invoiced / maxChartVal) * 100
            )}%" title="${esc(pt.month)} invoiced: ${esc(formatCurrency(pt.invoiced))}"></div>
            <div class="chart-bar chart-bar--collected" style="height:${Math.round(
              (pt.collected / maxChartVal) * 100
            )}%" title="${esc(pt.month)} collected: ${esc(formatCurrency(pt.collected))}"></div>
          </div>
          <div style="text-align:center;">
            <div style="font-size:11.5px;font-weight:500;color:var(--text-secondary);">${esc(pt.month)}</div>
            <div class="tabular-nums" style="font-size:11px;color:var(--text-muted);">${esc(
              formatCurrency(pt.collected)
            )}</div>
          </div>
        </div>
      `
      ).join('')}
    </div>
  `;

  const transactionsHtml = `<div class="feed-list">
    ${store.transactions
      .slice(0, 6)
      .map(
        (tx) => `
      <div class="feed-row">
        <div class="feed-row__main">
          <div class="feed-row__top">
            <span style="display:inline-flex;color:${
              tx.type === 'income' ? 'var(--success)' : 'var(--text-muted)'
            };">${icon(tx.type === 'income' ? 'arrowDownLeft' : 'arrowUpRight', 14)}</span>
            <span class="feed-row__title">${esc(tx.description)}</span>
          </div>
          <div class="feed-row__meta">
            <span>${esc(tx.category)}</span>
            <span>·</span>
            <span class="tabular-nums">${esc(formatDateShort(tx.date))}</span>
          </div>
        </div>
        <span class="tabular-nums" style="font-weight:600;font-size:13px;color:${
          tx.type === 'income' ? 'var(--success)' : 'var(--text-primary)'
        };">${tx.type === 'income' ? '+' : '-'}${esc(formatCurrency(tx.amount))}</span>
      </div>
    `
      )
      .join('')}
  </div>`;

  const tabsHtml = `<div style="padding:0 16px;border-bottom:1px solid var(--border-subtle);">${renderTabs({
    ariaLabel: 'Filter invoices by payment status',
    value: tab,
    actionName: 'finance-tab',
    items: [
      { id: 'all', label: 'All Invoices', count: store.invoices.length },
      { id: 'overdue', label: 'Overdue', count: overdueInvoices.length },
      { id: 'pending', label: 'Pending', count: pendingInvoices.length },
      { id: 'paid', label: 'Paid', count: paidInvoices.length },
    ],
  })}</div>`;

  const toolbarHtml = `
    <div style="padding:14px 16px;border-bottom:1px solid var(--border-subtle);">
      <div class="toolbar">
        <div class="toolbar__search">
          ${renderInput({
            id: 'finance-search',
            placeholder: 'Search invoice ID, title, or client...',
            iconLeft: icon('search', 14),
            value: search,
            clearAction: 'finance-clear-search',
            attrs: 'data-input="finance-search"',
          })}
        </div>
        ${
          search || tab !== 'all'
            ? renderButton({
                variant: 'ghost',
                size: 'sm',
                label: 'Reset',
                attrs: 'data-action="finance-reset"',
              })
            : ''
        }
      </div>
    </div>
  `;

  return `
    <div class="page-head">
      <div>
        <h1 class="page-head__title">Finance</h1>
        <p class="page-head__subtitle">Revenue collection, client invoices, overdue follow-ups, and recent ledger transactions.</p>
      </div>
    </div>

    ${
      overdueInvoices.length > 0
        ? renderAlert({
            variant: 'danger',
            title: `${overdueInvoices.length} overdue invoice${
              overdueInvoices.length === 1 ? '' : 's'
            } totaling ${esc(formatCurrency(overdueAmount))}`,
            description: overdueInvoices
              .map((i) => `${esc(i.invoiceNumber)} (${esc(getClientById(i.clientId)?.name ?? '')})`)
              .join(', '),
            actions: renderButton({
              size: 'sm',
              variant: 'secondary',
              label: 'Filter overdue',
              attrs: 'data-action="finance-filter-overdue"',
            }),
          })
        : ''
    }

    ${
      notice
        ? renderAlert({
            variant: 'success',
            title: esc(notice),
            actions: renderButton({
              size: 'sm',
              variant: 'ghost',
              label: 'Dismiss',
              attrs: 'data-action="finance-dismiss-notice"',
            }),
          })
        : ''
    }

    <section class="stats-panel stats-panel--4" aria-label="Finance metrics">
      <div class="metric metric--static tone-total">
        <span class="metric__top">${icon('receipt', 15)}<span>Total Revenue</span></span>
        <strong class="metric__value">${esc(formatCurrency(totalRevenue))}</strong>
        <span class="metric__meta">${paidInvoices.length} paid invoices collected</span>
        ${renderRadialMeter(totalRevenue / Math.max(1, totalRevenue + outstandingAmount))}
      </div>
      <div class="metric metric--static tone-warning">
        <span class="metric__top">${icon('clockAlert', 15)}<span>Outstanding Invoices</span></span>
        <strong class="metric__value">${esc(formatCurrency(outstandingAmount))}</strong>
        <span class="metric__meta">${pendingInvoices.length + overdueInvoices.length} open invoices</span>
        ${renderRadialMeter(outstandingAmount / Math.max(1, totalRevenue + outstandingAmount))}
      </div>
      <div class="metric metric--static tone-success">
        <span class="metric__top">${icon('checkCircle2', 15)}<span>Paid Invoices</span></span>
        <strong class="metric__value">${paidInvoices.length}</strong>
        <span class="metric__meta">100% settled without disputes</span>
        ${renderRadialMeter(paidInvoices.length / Math.max(1, store.invoices.length))}
      </div>
      <div class="metric metric--static tone-danger">
        <span class="metric__top">${icon('ban', 15)}<span>Overdue Invoices</span></span>
        <strong class="metric__value">${overdueInvoices.length}</strong>
        <span class="metric__meta">${esc(formatCurrency(overdueAmount))} past due</span>
        ${renderRadialMeter(overdueInvoices.length / Math.max(1, store.invoices.length))}
      </div>
    </section>

    <div class="home-grid">
      ${renderCard({
        title: 'Revenue overview',
        subtitle: 'Monthly invoiced vs. collected revenue (H2 2026)',
        action: chartLegend,
        body: chartHtml,
      })}

      ${renderCard({
        title: 'Recent transactions',
        subtitle: 'Latest incoming payments & studio expenses',
        flush: true,
        body: transactionsHtml,
      })}
    </div>

    ${renderCard({
      headerExtra: `${tabsHtml}${toolbarHtml}`,
      flush: true,
      body: `<div data-region="module-results">${renderFinanceResults()}</div>`,
    })}

    ${renderInvoiceDrawer()}
  `;
}
