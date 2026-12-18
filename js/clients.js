import {
  CLIENT_STATUS_META,
  formatCurrency,
  formatDateShort,
  getScheduleTiming,
  INVOICE_STATUS_META,
  PROJECT_STATUS_META,
  SALES_STAGE_META,
  WORKSPACE_TODAY,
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
  renderProgressBar,
  renderRadialMeter,
  renderSelect,
  renderStatusTag,
  renderTable,
  renderTableRow,
  renderTextarea,
} from './ui.js';

function getFilteredClients() {
  const { search, statusFilter, replyOnly } = store.clientsUi;
  const q = search.trim().toLowerCase();
  return store.clients.filter((c) => {
    if (statusFilter !== 'all' && c.status !== statusFilter) return false;
    if (replyOnly && !c.needsResponse) return false;
    if (!q) return true;
    return `${c.name} ${c.company} ${c.contactPerson} ${c.email} ${c.industry}`
      .toLowerCase()
      .includes(q);
  });
}

export function renderClientsResults() {
  const filtered = getFilteredClients();
  if (filtered.length === 0) {
    return renderEmptyState({
      title: 'No clients found',
      description: 'Try clearing filters to view all client accounts.',
      action: renderButton({
        size: 'sm',
        label: 'Reset filters',
        attrs: 'data-action="clients-reset"',
      }),
    });
  }

  const rowsHtml = filtered
    .map((client) => {
      const clientProjects = store.projects.filter((p) => p.clientId === client.id);
      const activeCount = clientProjects.filter((p) => p.status !== 'completed').length;
      const meta = CLIENT_STATUS_META[client.status];
      return renderTableRow({
        clickable: true,
        attrs: `data-nav="clients" data-nav-id="${esc(client.id)}"`,
        cells: [
          `<td>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span style="font-weight:600;">${esc(client.name)}</span>
              ${client.needsResponse ? renderStatusTag({ label: 'Reply due', tone: 'accent' }) : ''}
            </div>
            <div style="font-size:12px;color:var(--text-muted);">${esc(client.company)}</div>
          </td>`,
          `<td>
            <div style="font-weight:500;">${esc(client.contactPerson)}</div>
            <div style="font-size:12px;color:var(--text-muted);">${esc(client.contactRole)}</div>
          </td>`,
          `<td>
            <span style="display:inline-flex;align-items:center;gap:6px;color:var(--text-secondary);">
              ${icon('mail', 13)}
              <span>${esc(client.email)}</span>
            </span>
          </td>`,
          `<td>
            <span class="tabular-nums" style="font-weight:500;">${activeCount} active</span>
            <span style="font-size:12px;color:var(--text-muted);"> · ${clientProjects.length} total</span>
          </td>`,
          `<td>
            <div style="font-size:12.5px;">${esc(client.lastActivitySummary)}</div>
            <div class="tabular-nums" style="font-size:11.5px;color:var(--text-muted);">${esc(
              formatDateShort(client.lastActivityDate)
            )}</div>
          </td>`,
          `<td>${renderStatusTag(meta)}</td>`,
          `<td style="text-align:right;">
            ${renderButton({
              variant: 'ghost',
              size: 'sm',
              label: 'Profile',
              iconRight: icon('arrowRight', 13),
              attrs: `data-nav="clients" data-nav-id="${esc(client.id)}"`,
            })}
          </td>`,
        ],
      });
    })
    .join('');

  return renderTable({
    headers: [
      { label: 'Client / Company' },
      { label: 'Contact Person' },
      { label: 'Email' },
      { label: 'Current Projects' },
      { label: 'Last Activity' },
      { label: 'Status' },
      { label: '' },
    ],
    rowsHtml,
  });
}

function renderClientDetail(client) {
  const clientProjects = store.projects.filter((p) => p.clientId === client.id);
  const clientInvoices = store.invoices.filter((i) => i.clientId === client.id);
  const clientDeals = store.opportunities.filter((o) => o.clientId === client.id);
  const clientCalls = store.schedule.filter((e) => e.clientId === client.id);

  const lastInbound = client.communications.find((m) => m.direction === 'inbound');
  const lastMessage = lastInbound || client.communications[0];
  const recentComm = client.communications[0];
  const statusMeta = CLIENT_STATUS_META[client.status];

  const projectsHtml = clientProjects
    .map(
      (prj) => `
      <button type="button" class="project-mini-item" data-nav="projects" data-nav-id="${esc(prj.id)}">
        <div style="min-width:0;flex:1;">
          <div style="font-size:13px;font-weight:500;">${esc(prj.name)}</div>
          <div style="font-size:11.5px;color:var(--text-muted);">Due ${esc(
            formatDateShort(prj.deadline)
          )} · ${esc(prj.owner)}</div>
        </div>
        <div style="width:96px;">${renderProgressBar({ value: prj.progress })}</div>
        ${renderStatusTag(PROJECT_STATUS_META[prj.status])}
      </button>
    `
    )
    .join('');

  const timelineHtml = `<div class="feed-list">
    ${client.communications
      .map(
        (msg) => `
      <div class="feed-row" style="align-items:flex-start;">
        <div class="feed-row__main">
          <div class="feed-row__top">
            ${renderStatusTag({
              label: msg.direction === 'inbound' ? 'Client' : 'Team',
              tone: msg.direction === 'inbound' ? 'accent' : 'neutral',
            })}
            ${renderStatusTag({ label: msg.channel, tone: 'neutral', dot: false })}
            <span style="font-weight:600;font-size:13px;">${esc(msg.sender)}</span>
            <span class="tabular-nums" style="font-size:12px;color:var(--text-muted);">${esc(
              msg.timeLabel
            )}</span>
          </div>
          ${
            msg.subject
              ? `<div style="font-size:12.5px;font-weight:500;color:var(--text-secondary);margin-top:2px;">${esc(
                  msg.subject
                )}</div>`
              : ''
          }
          <p style="font-size:13.5px;color:var(--text-primary);line-height:1.55;margin-top:3px;">${esc(
            msg.body
          )}</p>
        </div>
      </div>
    `
      )
      .join('')}
  </div>`;

  const invoicesHtml =
    clientInvoices.length === 0
      ? '<div style="padding:16px;font-size:13px;color:var(--text-muted);">No invoices issued yet.</div>'
      : `<div class="feed-list">
          ${clientInvoices
            .map(
              (inv) => `
            <div class="feed-row">
              <div class="feed-row__main">
                <div class="feed-row__top">
                  <span class="mono" style="font-weight:600;font-size:12.5px;">${esc(
                    inv.invoiceNumber
                  )}</span>
                  ${renderStatusTag(INVOICE_STATUS_META[inv.status])}
                </div>
                <div class="feed-row__meta">
                  <span>${esc(inv.title)}</span>
                  <span>·</span>
                  <span class="tabular-nums">Due ${esc(formatDateShort(inv.dueDate))}</span>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;">
                <span class="tabular-nums" style="font-weight:600;">${esc(
                  formatCurrency(inv.amount)
                )}</span>
                ${renderButton({
                  variant: 'ghost',
                  size: 'sm',
                  iconLeft: icon('arrowUpRight', 13),
                  attrs: `data-nav="finance" data-nav-id="${esc(inv.id)}" aria-label="Open ${esc(
                    inv.invoiceNumber
                  )}"`,
                })}
              </div>
            </div>
          `
            )
            .join('')}
        </div>`;

  const callsHtml =
    clientCalls.length === 0
      ? '<div style="padding:16px;font-size:13px;color:var(--text-muted);">No scheduled calls yet.</div>'
      : `<div class="feed-list">
          ${clientCalls
            .map((evt) => {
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
                        evt.date === WORKSPACE_TODAY ? 'Today' : esc(formatDateShort(evt.date))
                      } · ${esc(timing.time)}</span>
                      <span>·</span>
                      <span>${esc(evt.channel)}</span>
                    </div>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>`;

  const dealsHtml =
    clientDeals.length === 0
      ? '<div style="padding:16px;font-size:13px;color:var(--text-muted);">No open opportunities.</div>'
      : `<div class="feed-list">
          ${clientDeals
            .map(
              (deal) => `
            <div class="feed-row">
              <div class="feed-row__main">
                <div class="feed-row__top">
                  <span class="feed-row__title">${esc(deal.name)}</span>
                  ${renderStatusTag(SALES_STAGE_META[deal.stage])}
                </div>
                <div class="feed-row__meta">
                  <span class="tabular-nums">${esc(formatCurrency(deal.dealValue))}</span>
                  <span>·</span>
                  <span>Close ${esc(formatDateShort(deal.expectedCloseDate))}</span>
                </div>
              </div>
              ${renderButton({
                variant: 'ghost',
                size: 'sm',
                iconLeft: icon('arrowUpRight', 13),
                attrs: `data-nav="sales" data-nav-id="${esc(deal.id)}" aria-label="Open ${esc(
                  deal.name
                )}"`,
              })}
            </div>
          `
            )
            .join('')}
        </div>`;

  const replyModalHtml = renderPanel({
    open: store.clientsUi.replyModalOpen,
    mode: 'modal',
    title: `Reply to ${client.contactPerson}`,
    subtitle: `${client.name} · Updates communication timeline and clears reply flag`,
    closeAction: 'close-client-reply-modal',
    body: `
      <form data-form="client-reply" data-client-id="${esc(client.id)}" style="display:flex;flex-direction:column;gap:14px;">
        ${renderSelect({
          id: 'client-reply-channel',
          label: 'Channel',
          attrs: 'name="channel"',
          value: 'Email',
          options: [
            { value: 'Email', label: 'Email' },
            { value: 'Slack', label: 'Slack' },
            { value: 'Call', label: 'Call' },
            { value: 'Video Meet', label: 'Video Meet' },
          ],
        })}
        ${renderInput({
          id: 'client-reply-subject',
          label: 'Subject (optional)',
          placeholder: 'e.g. Final pricing breakdown & sign-off',
          attrs: 'name="subject"',
        })}
        ${renderTextarea({
          id: 'client-reply-body',
          label: 'Message',
          placeholder: `Write your message to ${client.contactPerson}...`,
          required: true,
          attrs: 'name="body"',
        })}
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          ${renderButton({
            variant: 'secondary',
            label: 'Cancel',
            attrs: 'data-action="close-client-reply-modal"',
          })}
          ${renderButton({
            type: 'submit',
            variant: 'primary',
            label: 'Send message',
            iconLeft: icon('send', 14),
          })}
        </div>
      </form>
    `,
  });

  const callModalHtml = renderPanel({
    open: store.clientsUi.callModalOpen,
    mode: 'modal',
    title: `Schedule call with ${client.name}`,
    subtitle: "Adds this call directly to Home's Upcoming schedule and Today's priorities",
    closeAction: 'close-client-call-modal',
    body: `
      <form data-form="client-schedule-call" data-client-id="${esc(client.id)}" style="display:flex;flex-direction:column;gap:14px;">
        ${renderInput({
          id: 'client-call-title',
          label: 'Call title',
          value: `${client.name} — Pricing & Scope Alignment`,
          required: true,
          attrs: 'name="title"',
        })}
        <div class="info-grid">
          ${renderInput({
            id: 'client-call-date',
            label: 'Date',
            type: 'date',
            value: WORKSPACE_TODAY,
            required: true,
            attrs: 'name="date"',
          })}
          ${renderInput({
            id: 'client-call-time',
            label: 'Time',
            value: '03:30 PM',
            required: true,
            attrs: 'name="time"',
          })}
        </div>
        ${renderSelect({
          id: 'client-call-channel',
          label: 'Channel',
          attrs: 'name="channel"',
          value: 'Google Meet',
          options: [
            { value: 'Google Meet', label: 'Google Meet' },
            { value: 'Zoom', label: 'Zoom' },
            { value: 'Phone Call', label: 'Phone Call' },
          ],
        })}
        ${renderTextarea({
          id: 'client-call-notes',
          label: 'Agenda notes (optional)',
          placeholder: 'Notes for the call...',
          attrs: 'name="notes"',
        })}
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          ${renderButton({
            variant: 'secondary',
            label: 'Cancel',
            attrs: 'data-action="close-client-call-modal"',
          })}
          ${renderButton({
            type: 'submit',
            variant: 'primary',
            label: 'Confirm call',
            iconLeft: icon('calendarPlus', 14),
          })}
        </div>
      </form>
    `,
  });

  return `
    <div class="page-head">
      <div>
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;flex-wrap:wrap;">
          ${renderButton({
            variant: 'ghost',
            size: 'sm',
            label: 'All Clients',
            iconLeft: icon('arrowLeft', 14),
            attrs: 'data-nav="clients"',
          })}
          ${renderStatusTag(statusMeta)}
          ${client.needsResponse ? renderStatusTag({ label: 'Response needed', tone: 'accent' }) : ''}
        </div>
        <h1 class="page-head__title">${esc(client.name)}</h1>
        <p class="page-head__subtitle">${esc(client.company)} · ${esc(client.industry)} · ${esc(
    client.location
  )}</p>
      </div>

      <div class="page-head__actions">
        <div style="width:150px;">
          ${renderSelect({
            ariaLabel: 'Client relationship status',
            value: client.status,
            attrs: `data-change="client-status" data-id="${esc(client.id)}"`,
            options: [
              { value: 'active', label: 'Active' },
              { value: 'onboarding', label: 'Onboarding' },
              { value: 'at_risk', label: 'At Risk' },
              { value: 'inactive', label: 'Inactive' },
            ],
          })}
        </div>
        ${renderButton({
          variant: 'secondary',
          label: 'Schedule call',
          iconLeft: icon('calendarPlus', 14),
          attrs: 'data-action="open-client-call-modal"',
        })}
        ${renderButton({
          variant: 'primary',
          label: 'Reply to client',
          iconLeft: icon('send', 14),
          attrs: 'data-action="open-client-reply-modal"',
        })}
      </div>
    </div>

    <!-- FIRST VISIBLE VIEWPORT: Last client message + Company, Contact, Status, Projects -->
    <section class="client-hero" aria-label="Client profile summary and last message">
      <div class="last-message-panel">
        <div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
            <div style="display:flex;align-items:center;gap:8px;">
              ${icon('messageSquare', 15, 'color:var(--accent);')}
              <span style="font-size:12.5px;font-weight:600;color:var(--accent);letter-spacing:0.01em;">
                Last message from client
              </span>
            </div>
            ${
              lastMessage
                ? `<div style="display:flex;align-items:center;gap:6px;">
                    ${renderStatusTag({ label: lastMessage.channel, tone: 'accent', dot: false })}
                    <span class="tabular-nums" style="font-size:12px;color:var(--text-muted);">${esc(
                      lastMessage.timeLabel
                    )}</span>
                  </div>`
                : ''
            }
          </div>

          ${
            lastMessage
              ? `<blockquote class="last-message-panel__quote">&ldquo;${esc(lastMessage.body)}&rdquo;</blockquote>
                 <div style="margin-top:10px;font-size:12.5px;color:var(--text-secondary);">
                   <strong>${esc(lastMessage.sender)}</strong> · ${esc(lastMessage.senderRole)}${
                     lastMessage.subject ? ` · Subject: ${esc(lastMessage.subject)}` : ''
                   }
                 </div>`
              : '<p style="font-size:13px;color:var(--text-muted);">No inbound client messages logged yet.</p>'
          }
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-top:10px;border-top:1px solid var(--border-subtle);">
          <div style="font-size:12px;color:var(--text-muted);">
            Recent communication: <strong style="color:var(--text-secondary);">${esc(
              recentComm?.timeLabel ?? formatDateShort(client.lastActivityDate)
            )}</strong> — ${esc(client.lastActivitySummary)}
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            ${renderButton({
              size: 'sm',
              variant: 'secondary',
              label: 'Book call',
              attrs: 'data-action="open-client-call-modal"',
            })}
            ${renderButton({
              size: 'sm',
              variant: 'primary',
              label: 'Send reply',
              attrs: 'data-action="open-client-reply-modal"',
            })}
          </div>
        </div>
      </div>

      ${renderCard({
        title: 'Contact & Associated Projects',
        subtitle: `Account owner: ${esc(client.accountOwner)}`,
        action: renderStatusTag(statusMeta),
        body: `
          <div style="display:flex;flex-direction:column;gap:14px;">
            <div class="info-grid">
              <div>
                <div class="info-item__label">Primary contact</div>
                <div class="info-item__value">${esc(
                  client.contactPerson
                )} · <span style="color:var(--text-muted);font-weight:400;">${esc(
                  client.contactRole
                )}</span></div>
              </div>
              <div>
                <div class="info-item__label">Email</div>
                <div class="info-item__value" style="display:flex;align-items:center;gap:5px;">
                  ${icon('mail', 13, 'color:var(--text-muted);')}
                  <span>${esc(client.email)}</span>
                </div>
              </div>
              <div>
                <div class="info-item__label">Phone &amp; Location</div>
                <div class="info-item__value" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span style="display:inline-flex;align-items:center;gap:4px;">${icon(
                    'phone',
                    12,
                    'color:var(--text-muted);'
                  )} ${esc(client.phone)}</span>
                  <span style="display:inline-flex;align-items:center;gap:4px;color:var(--text-muted);font-weight:400;">${icon(
                    'mapPin',
                    12
                  )} ${esc(client.location)}</span>
                </div>
              </div>
              <div>
                <div class="info-item__label">Company &amp; Website</div>
                <div class="info-item__value" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span style="display:inline-flex;align-items:center;gap:4px;">${icon(
                    'building2',
                    12,
                    'color:var(--text-muted);'
                  )} ${esc(client.company)}</span>
                  <span style="display:inline-flex;align-items:center;gap:4px;color:var(--text-muted);font-weight:400;">${icon(
                    'globe',
                    12
                  )} ${esc(client.website)}</span>
                </div>
              </div>
            </div>

            <div style="border-top:1px solid var(--border-subtle);padding-top:12px;">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
                <span style="font-size:12px;font-weight:600;color:var(--text-secondary);">Associated projects (${
                  clientProjects.length
                })</span>
                ${renderButton({
                  size: 'sm',
                  variant: 'ghost',
                  label: 'View all',
                  attrs: 'data-nav="projects"',
                })}
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${projectsHtml || '<div style="font-size:12.5px;color:var(--text-muted);">No associated projects.</div>'}
              </div>
            </div>
          </div>
        `,
      })}
    </section>

    <!-- BELOW INITIAL VIEWPORT: Full Communication Timeline + Finance + Sales -->
    <div class="home-grid">
      ${renderCard({
        title: 'Communication timeline',
        subtitle: `Full conversation history with ${esc(client.contactPerson)}`,
        action: renderButton({
          size: 'sm',
          variant: 'secondary',
          label: 'Log / Send message',
          iconLeft: icon('send', 13),
          attrs: 'data-action="open-client-reply-modal"',
        }),
        flush: true,
        body: timelineHtml,
      })}

      <div class="home-stack">
        ${renderCard({
          title: 'Scheduled calls',
          subtitle: 'Synchronized with Home Upcoming schedule',
          action: renderButton({
            size: 'sm',
            variant: 'ghost',
            label: 'Schedule call',
            attrs: 'data-action="open-client-call-modal"',
          }),
          flush: true,
          body: callsHtml,
        })}

        ${renderCard({
          title: 'Invoices & Billing',
          subtitle: 'Finance records tied to this client',
          action: renderButton({
            size: 'sm',
            variant: 'ghost',
            label: 'Finance',
            attrs: 'data-nav="finance"',
          }),
          flush: true,
          body: invoicesHtml,
        })}

        ${renderCard({
          title: 'Sales Opportunities',
          subtitle: 'Active and historical deals',
          action: renderButton({
            size: 'sm',
            variant: 'ghost',
            label: 'Sales',
            attrs: 'data-nav="sales"',
          }),
          flush: true,
          body: dealsHtml,
        })}
      </div>
    </div>

    ${replyModalHtml}
    ${callModalHtml}
  `;
}

export function renderClients() {
  const selectedClient = store.route.selectedId ? getClientById(store.route.selectedId) : null;
  if (selectedClient) {
    return renderClientDetail(selectedClient);
  }

  const { search, statusFilter, replyOnly } = store.clientsUi;
  const needingReply = store.clients.filter((c) => c.needsResponse);
  const hasFilters = Boolean(search || statusFilter !== 'all' || replyOnly);

  const toolbarHtml = `
    <div style="padding:14px 16px;border-bottom:1px solid var(--border-subtle);">
      <div class="toolbar">
        <div class="toolbar__filters">
          <div class="toolbar__search">
            ${renderInput({
              id: 'clients-search',
              placeholder: 'Search client, company, contact, or email...',
              iconLeft: icon('search', 14),
              value: search,
              clearAction: 'clients-clear-search',
              attrs: 'data-input="clients-search"',
            })}
          </div>
          <div class="toolbar__select">
            ${renderSelect({
              ariaLabel: 'Filter by client status',
              value: statusFilter,
              attrs: 'data-change="clients-status-filter"',
              options: [
                { value: 'all', label: 'All statuses' },
                { value: 'active', label: 'Active' },
                { value: 'onboarding', label: 'Onboarding' },
                { value: 'at_risk', label: 'At Risk' },
                { value: 'inactive', label: 'Inactive' },
              ],
            })}
          </div>
          ${renderButton({
            variant: replyOnly ? 'primary' : 'secondary',
            label: `Needs reply (${needingReply.length})`,
            attrs: 'data-action="clients-toggle-reply"',
          })}
        </div>
        ${
          hasFilters
            ? renderButton({
                variant: 'ghost',
                size: 'sm',
                label: 'Reset',
                attrs: 'data-action="clients-reset"',
              })
            : ''
        }
      </div>
    </div>
  `;

  return `
    <div class="page-head">
      <div>
        <h1 class="page-head__title">Clients</h1>
        <p class="page-head__subtitle">Client relationships, active engagements, and latest inbound communications.</p>
      </div>
    </div>

    ${
      needingReply.length > 0
        ? renderAlert({
            variant: 'info',
            iconName: 'messageSquare',
            title: `${needingReply.length} client${needingReply.length === 1 ? '' : 's'} waiting on your response`,
            description: `${esc(needingReply[0].name)} (${esc(needingReply[0].contactPerson)}): "${esc(
              needingReply[0].communications[0]?.body ?? ''
            )}"`,
            actions: renderButton({
              size: 'sm',
              variant: 'primary',
              label: `Open ${needingReply[0].name}`,
              attrs: `data-nav="clients" data-nav-id="${esc(needingReply[0].id)}"`,
            }),
          })
        : ''
    }

    <section class="stats-panel stats-panel--4" aria-label="Client summary">
      <div class="metric metric--static tone-total">
        <span class="metric__top">${icon('building2', 15)}<span>Total Clients</span></span>
        <strong class="metric__value">${store.clients.length}</strong>
        <span class="metric__meta">${
          store.clients.filter((c) => c.status === 'active').length
        } active accounts</span>
        ${renderRadialMeter(1)}
      </div>
      <div class="metric metric--static tone-warning">
        <span class="metric__top">${icon('messageSquare', 15)}<span>Needs Response</span></span>
        <strong class="metric__value">${needingReply.length}</strong>
        <span class="metric__meta">Inbound messages awaiting reply</span>
        ${renderRadialMeter(needingReply.length / Math.max(1, store.clients.length))}
      </div>
      <div class="metric metric--static tone-danger">
        <span class="metric__top">${icon('alertCircle', 15)}<span>Onboarding / At Risk</span></span>
        <strong class="metric__value">${
          store.clients.filter((c) => c.status === 'onboarding' || c.status === 'at_risk').length
        }</strong>
        <span class="metric__meta">${
          store.clients.filter((c) => c.status === 'at_risk').length
        } at risk · ${store.clients.filter((c) => c.status === 'onboarding').length} onboarding</span>
        ${renderRadialMeter(
          store.clients.filter((c) => c.status === 'onboarding' || c.status === 'at_risk').length /
            Math.max(1, store.clients.length)
        )}
      </div>
      <div class="metric metric--static tone-info">
        <span class="metric__top">${icon('folderKanban', 15)}<span>Active Projects</span></span>
        <strong class="metric__value">${
          store.projects.filter((p) => p.status !== 'completed').length
        }</strong>
        <span class="metric__meta">Linked across client profiles</span>
        ${renderRadialMeter(
          store.projects.filter((p) => p.status !== 'completed').length / Math.max(1, store.projects.length)
        )}
      </div>
    </section>

    ${renderCard({
      headerExtra: toolbarHtml,
      flush: true,
      body: `<div data-region="module-results">${renderClientsResults()}</div>`,
    })}
  `;
}
