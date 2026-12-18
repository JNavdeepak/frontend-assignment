import { CURRENT_USER, formatCurrency } from './data.js';
import { icon } from './icons.js';
import { getClientById, getPositionById, store } from './store.js';
import { getTheme } from './theme.js';
import { esc, renderButton, renderEmptyState, renderInput, renderPanel, renderStatusTag } from './ui.js';

const BRAND_MARK =
  '<svg viewBox="0 0 38 31" width="34" height="28" aria-hidden="true" fill="currentColor"><path d="M1 5h7.7l5.1 14.4L19 5h7.7l-8.9 23h-8zM20.8 24.5 28.6 5h8.2L27 28h-5z"/></svg>';

const WORKSPACE_NAV = [{ id: 'home', label: 'Home', iconName: 'home' }];

const BUSINESS_NAV = [
  { id: 'projects', label: 'Projects', iconName: 'folderKanban' },
  { id: 'clients', label: 'Clients', iconName: 'building2' },
  { id: 'finance', label: 'Finance', iconName: 'receipt' },
  { id: 'hiring', label: 'Hiring', iconName: 'users' },
  { id: 'sales', label: 'Sales', iconName: 'trendingUp' },
];

const MODULE_LABELS = {
  home: 'Home',
  projects: 'Projects',
  clients: 'Clients',
  finance: 'Finance',
  hiring: 'Hiring',
  sales: 'Sales',
};

function getBadges() {
  return {
    projects: {
      count: store.projects.filter((p) => p.status !== 'completed').length,
      alert: false,
    },
    clients: {
      count: store.clients.filter((c) => c.needsResponse).length || store.clients.length,
      alert: store.clients.some((c) => c.needsResponse),
    },
    finance: {
      count: store.invoices.filter((i) => i.status === 'overdue').length,
      alert: store.invoices.some((i) => i.status === 'overdue'),
    },
    hiring: {
      count: store.candidates.filter((c) => c.stage !== 'Hired' && c.stage !== 'Rejected').length,
      alert: false,
    },
    sales: {
      count: store.opportunities.filter((o) => o.stage !== 'Won' && o.stage !== 'Lost').length,
      alert: false,
    },
  };
}

export function renderShell(mainContentHtml) {
  const { route, sidebarCollapsed, mobileMenuOpen } = store;
  const theme = getTheme();
  const badges = getBadges();

  const selectedClientName =
    route.module === 'clients' && route.selectedId ? getClientById(route.selectedId)?.name : null;

  const urgentCount =
    store.invoices.filter((i) => i.status === 'overdue').length +
    store.clients.filter((c) => c.needsResponse).length;

  const renderNavItem = (entry) => {
    const active = route.module === entry.id;
    const badge = badges[entry.id];
    return `
      <button
        type="button"
        class="nav-item ${active ? 'nav-item--active' : ''}"
        data-nav="${esc(entry.id)}"
        aria-current="${active ? 'page' : 'false'}"
        ${sidebarCollapsed ? `title="${esc(entry.label)}"` : ''}
      >
        <span class="nav-item__left">
          <span class="nav-item__icon">${icon(entry.iconName, 17)}</span>
          <span class="nav-item__label">${esc(entry.label)}</span>
        </span>
        ${
          badge && badge.count > 0
            ? `<span class="nav-item__badge ${badge.alert ? 'nav-item__badge--alert' : ''}">${badge.count}</span>`
            : ''
        }
      </button>
    `;
  };

  return `
    <div class="app-shell">
      ${
        mobileMenuOpen
          ? '<div class="mobile-drawer-backdrop" data-action="close-mobile-menu" aria-hidden="true"></div>'
          : ''
      }

      <aside
        class="sidebar ${sidebarCollapsed ? 'sidebar--collapsed' : ''} ${
          mobileMenuOpen ? 'sidebar--mobile-open' : ''
        }"
        aria-label="Workspace navigation"
      >
        <div class="sidebar__head">
          <button type="button" class="brand" data-nav="home" aria-label="Wyrd home">
            <span class="brand__svg-wrap">${BRAND_MARK}</span>
            <strong>Wyrd</strong>
          </button>
          ${
            mobileMenuOpen
              ? `<button type="button" class="square" data-action="close-mobile-menu" aria-label="Close navigation">${icon(
                  'x',
                  17
                )}</button>`
              : `<button type="button" class="square desktop-collapse-btn" data-action="toggle-sidebar" aria-label="${
                  sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'
                }" title="Toggle sidebar ([)">${icon('panelLeft', 17)}</button>`
          }
        </div>

        <button type="button" class="workspace-pill" data-nav="home" title="Unified Business Workspace">
          <i><span></span></i>
          <span class="workspace-pill__text">Unified workspace</span>
          <span class="workspace-pill__text" style="margin-left:auto;color:var(--soft);display:inline-flex;">${icon(
            'chevronsUpDown',
            14
          )}</span>
        </button>

        <nav class="sidebar__nav">
          <div>
            <div class="nav-group__label">Workspace</div>
            <div class="nav-list">${WORKSPACE_NAV.map(renderNavItem).join('')}</div>
          </div>
          <div>
            <div class="nav-group__label">Business</div>
            <div class="nav-list">${BUSINESS_NAV.map(renderNavItem).join('')}</div>
          </div>
        </nav>

        <div class="sidebar__foot">
          <button
            type="button"
            class="nav-item"
            data-action="toggle-theme"
            aria-label="Switch to ${theme === 'light' ? 'dark' : 'light'} theme"
            ${sidebarCollapsed ? `title="${theme === 'light' ? 'Dark mode' : 'Light mode'}"` : ''}
          >
            <span class="nav-item__left">
              <span class="nav-item__icon">${icon(theme === 'light' ? 'moon' : 'sun', 16)}</span>
              <span class="nav-item__label">${theme === 'light' ? 'Dark mode' : 'Light mode'}</span>
            </span>
          </button>
          <div class="profile-card">
            <span class="avatar" aria-hidden="true">${esc(CURRENT_USER.initials)}</span>
            <div class="profile__meta">
              <div class="profile__name">${esc(CURRENT_USER.name)}</div>
              <div class="profile__role">${esc(CURRENT_USER.role)}</div>
            </div>
          </div>
        </div>
      </aside>

      <div class="main-wrap">
        <header class="topbar">
          <div class="topbar__left">
            <button
              type="button"
              class="square mobile-menu-btn"
              data-action="open-mobile-menu"
              aria-label="Open navigation menu"
            >${icon('menu', 20)}</button>
            <div class="topbar__crumb">
              <button type="button" class="topbar__crumb-btn" data-nav="home">
                ${route.module === 'home' ? 'Workspace' : 'Business'}
              </button>
              ${icon('chevronRight', 13)}
              <button
                type="button"
                class="topbar__crumb-btn"
                data-nav="${esc(route.module)}"
                style="font-weight:${selectedClientName ? '500' : '580'};color:${
                  selectedClientName ? 'var(--soft)' : 'var(--ink)'
                };"
              >
                ${esc(MODULE_LABELS[route.module] || 'Home')}
              </button>
              ${
                selectedClientName
                  ? `${icon('chevronRight', 13)}<span class="topbar__crumb-current">${esc(selectedClientName)}</span>`
                  : ''
              }
            </div>
          </div>

          <div class="topbar__right">
            <button type="button" class="search-trigger" data-action="open-search" aria-label="Search across workspace">
              <span style="display:inline-flex;align-items:center;gap:8px;">
                ${icon('search', 15)}
                <span class="search-trigger__label">Search workspace…</span>
              </span>
              <kbd>⌘ K</kbd>
            </button>

            <button
              type="button"
              class="square"
              data-action="toggle-theme"
              title="Switch theme"
              aria-label="Switch to ${theme === 'light' ? 'dark' : 'light'} theme"
            >${icon(theme === 'light' ? 'moon' : 'sun', 17)}</button>

            <button
              type="button"
              class="square bell"
              data-nav="home"
              title="Workspace alerts"
              aria-label="Workspace alerts"
            >${icon('bell', 17)}${urgentCount > 0 ? '<i></i>' : ''}</button>

            <button type="button" class="profile-pill" data-nav="home" aria-label="${esc(CURRENT_USER.name)}">
              <span class="avatar" aria-hidden="true">${esc(CURRENT_USER.initials)}</span>
              ${icon('chevronDown', 13)}
            </button>
          </div>
        </header>

        <main class="page-content" id="main">${mainContentHtml}</main>
      </div>

      ${renderSearchModal()}
    </div>
  `;
}

export function buildSearchEntries() {
  const entries = [];
  store.clients.forEach((c) => {
    entries.push({
      module: 'clients',
      itemId: c.id,
      iconName: 'building2',
      title: c.name,
      subtitle: `${c.contactPerson} · ${c.company}`,
      tag: 'Clients',
    });
  });
  store.projects.forEach((p) => {
    const client = getClientById(p.clientId);
    entries.push({
      module: 'projects',
      itemId: p.id,
      iconName: 'folderKanban',
      title: p.name,
      subtitle: `${client?.name ?? 'Client'} · Owner: ${p.owner}`,
      tag: 'Projects',
    });
  });
  store.invoices.forEach((inv) => {
    const client = getClientById(inv.clientId);
    entries.push({
      module: 'finance',
      itemId: inv.id,
      iconName: 'receipt',
      title: `${inv.invoiceNumber} — ${formatCurrency(inv.amount)}`,
      subtitle: `${client?.name ?? 'Client'} · ${inv.title}`,
      tag: 'Finance',
    });
  });
  store.candidates.forEach((cand) => {
    const pos = getPositionById(cand.positionId);
    entries.push({
      module: 'hiring',
      itemId: cand.id,
      iconName: 'users',
      title: cand.name,
      subtitle: `${pos?.title ?? 'Role'} · Stage: ${cand.stage}`,
      tag: 'Hiring',
    });
  });
  store.opportunities.forEach((opp) => {
    const client = getClientById(opp.clientId);
    entries.push({
      module: 'sales',
      itemId: opp.id,
      iconName: 'trendingUp',
      title: opp.name,
      subtitle: `${client?.name ?? 'Client'} · ${formatCurrency(opp.dealValue)}`,
      tag: 'Sales',
    });
  });
  return entries;
}

export function renderSearchResultsHtml(query) {
  const q = (query || '').trim().toLowerCase();
  const entries = buildSearchEntries();
  const filtered = q
    ? entries.filter((e) => `${e.title} ${e.subtitle} ${e.tag}`.toLowerCase().includes(q)).slice(0, 12)
    : entries.slice(0, 10);

  if (filtered.length === 0) {
    return renderEmptyState({
      title: 'No matching records',
      description: 'Try searching for Meridian, Kestrel, INV-2041, or a hiring role.',
    });
  }

  return `
    <div style="border:1px solid var(--border);border-radius:10px;overflow:hidden;">
      ${filtered
        .map(
          (item) => `
          <button
            type="button"
            class="feed-row feed-row--btn"
            data-action="search-jump"
            data-module="${esc(item.module)}"
            data-id="${esc(item.itemId)}"
          >
            <div class="feed-row__main">
              <div class="feed-row__top">
                <span style="color:var(--soft);display:inline-flex;">${icon(item.iconName, 14)}</span>
                <span class="feed-row__title">${esc(item.title)}</span>
                ${renderStatusTag({ label: item.tag, tone: 'neutral', dot: false })}
              </div>
              <div class="feed-row__meta">${esc(item.subtitle)}</div>
            </div>
            ${icon('arrowRight', 14, 'color:var(--secondary);flex-shrink:0;')}
          </button>
        `
        )
        .join('')}
    </div>
  `;
}

function renderSearchModal() {
  if (!store.searchOpen) return '';
  const body = `
    <div style="display:flex;flex-direction:column;gap:14px;">
      ${renderInput({
        id: 'global-search-input',
        placeholder: 'Search projects, clients, invoices, candidates, deals…',
        iconLeft: icon('search', 15),
        value: store.searchQuery,
        clearAction: 'clear-global-search',
        attrs: 'data-input="global-search" autocomplete="off"',
      })}
      <div data-region="global-search-results">
        ${renderSearchResultsHtml(store.searchQuery)}
      </div>
    </div>
  `;

  return renderPanel({
    open: true,
    mode: 'modal',
    title: 'Search workspace',
    subtitle: 'Jump directly to any project, client, invoice, candidate, or opportunity',
    body,
    closeAction: 'close-search',
  });
}
