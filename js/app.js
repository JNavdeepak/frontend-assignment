import { renderClients, renderClientsResults } from './clients.js';
import { renderFinance, renderFinanceResults } from './finance.js';
import { renderHiring, renderHiringResults } from './hiring.js';
import { drawLandscape, renderHome } from './home.js';
import { renderSearchResultsHtml, renderShell } from './navigation.js';
import { renderProjects, renderProjectsResults } from './projects.js';
import { renderSales, renderSalesResults } from './sales.js';
import {
  logOpportunityFollowUp,
  markInvoicePaid,
  navigate,
  notify,
  scheduleCandidateInterview,
  scheduleClientCall,
  sendClientMessage,
  sendInvoiceReminder,
  store,
  subscribe,
  syncRouteFromHash,
  toggleProjectMilestone,
  updateCandidateStage,
  updateClientStatus,
  updateOpportunityStage,
  updateProjectStatus,
} from './store.js';
import { getTheme, toggleTheme } from './theme.js';

const root = document.getElementById('app');

function renderActiveModule() {
  switch (store.route.module) {
    case 'projects':
      return renderProjects();
    case 'clients':
      return renderClients();
    case 'finance':
      return renderFinance();
    case 'hiring':
      return renderHiring();
    case 'sales':
      return renderSales();
    case 'home':
    default:
      return renderHome();
  }
}

function renderApp() {
  if (!root) return;
  const activeEl = document.activeElement;
  const shouldRestoreFocus =
    activeEl &&
    activeEl.id === 'global-search-input' &&
    store.searchOpen;
  const selStart = shouldRestoreFocus ? activeEl.selectionStart : null;
  const selEnd = shouldRestoreFocus ? activeEl.selectionEnd : null;

  root.innerHTML = renderShell(renderActiveModule());

  if (store.route.module === 'home') {
    drawLandscape(document.getElementById('landscape'), getTheme() === 'dark');
  }

  if (store.searchOpen) {
    const searchInput = document.getElementById('global-search-input');
    if (searchInput) {
      searchInput.focus({ preventScroll: true });
      if (selStart !== null && selEnd !== null) {
        try {
          searchInput.setSelectionRange(selStart, selEnd);
        } catch {
          // Ignore range errors
        }
      }
    }
  }
}

function updateModuleResultsRegion() {
  const region = root?.querySelector('[data-region="module-results"]');
  if (!region) {
    renderApp();
    return;
  }
  switch (store.route.module) {
    case 'projects':
      region.innerHTML = renderProjectsResults();
      break;
    case 'clients':
      region.innerHTML = renderClientsResults();
      break;
    case 'finance':
      region.innerHTML = renderFinanceResults();
      break;
    case 'hiring':
      region.innerHTML = renderHiringResults();
      break;
    case 'sales':
      region.innerHTML = renderSalesResults();
      break;
    default:
      renderApp();
  }
}

function isTypingTarget(target) {
  return target instanceof HTMLElement && target.matches('input, textarea, select, [contenteditable="true"]');
}

function closeActiveOverlays() {
  if (store.searchOpen) {
    store.searchOpen = false;
    store.searchQuery = '';
    notify();
    return true;
  }
  if (store.mobileMenuOpen) {
    store.mobileMenuOpen = false;
    notify();
    return true;
  }
  if (store.home.scheduleModalOpen) {
    store.home.scheduleModalOpen = false;
    notify();
    return true;
  }
  if (store.clientsUi.replyModalOpen || store.clientsUi.callModalOpen) {
    store.clientsUi.replyModalOpen = false;
    store.clientsUi.callModalOpen = false;
    notify();
    return true;
  }
  if (store.projectsUi.selectedId) {
    store.projectsUi.selectedId = null;
    if (store.route.selectedId) navigate('projects');
    else notify();
    return true;
  }
  if (store.financeUi.selectedId) {
    store.financeUi.selectedId = null;
    if (store.route.selectedId) navigate('finance');
    else notify();
    return true;
  }
  if (store.hiringUi.selectedId) {
    store.hiringUi.selectedId = null;
    if (store.route.selectedId) navigate('hiring');
    else notify();
    return true;
  }
  if (store.salesUi.selectedId) {
    store.salesUi.selectedId = null;
    if (store.route.selectedId) navigate('sales');
    else notify();
    return true;
  }
  return false;
}

function handleAction(actionEl) {
  const action = actionEl.dataset.action;
  const id = actionEl.dataset.id || '';
  const value = actionEl.dataset.value || '';

  switch (action) {
    case 'toggle-theme':
      toggleTheme();
      renderApp();
      break;
    case 'toggle-sidebar':
      store.sidebarCollapsed = !store.sidebarCollapsed;
      notify();
      break;
    case 'open-mobile-menu':
      store.mobileMenuOpen = true;
      notify();
      break;
    case 'close-mobile-menu':
      store.mobileMenuOpen = false;
      notify();
      break;
    case 'open-search':
      store.searchOpen = true;
      notify();
      break;
    case 'close-search':
      store.searchOpen = false;
      store.searchQuery = '';
      notify();
      break;
    case 'clear-global-search':
      store.searchQuery = '';
      notify();
      break;
    case 'search-jump': {
      const mod = actionEl.dataset.module || 'home';
      store.searchOpen = false;
      store.searchQuery = '';
      navigate(mod, id || null);
      break;
    }

    // Home
    case 'home-priority-tab':
      store.home.priorityFilter = value || 'all';
      notify();
      break;
    case 'open-home-schedule-modal':
      store.home.scheduleModalOpen = true;
      notify();
      break;
    case 'close-home-schedule-modal':
      store.home.scheduleModalOpen = false;
      notify();
      break;

    // Projects
    case 'projects-tab':
      store.projectsUi.tab = value || 'all';
      notify();
      break;
    case 'projects-clear-search':
      store.projectsUi.search = '';
      notify();
      break;
    case 'projects-reset':
      store.projectsUi.tab = 'all';
      store.projectsUi.search = '';
      store.projectsUi.statusFilter = 'all';
      store.projectsUi.clientFilter = 'all';
      notify();
      break;
    case 'open-project':
      store.projectsUi.selectedId = id;
      notify();
      break;
    case 'close-project-drawer':
      store.projectsUi.selectedId = null;
      if (store.route.selectedId) navigate('projects');
      else notify();
      break;
    case 'toggle-milestone':
      toggleProjectMilestone(actionEl.dataset.projectId || '', actionEl.dataset.milestoneId || '');
      break;

    // Clients
    case 'clients-clear-search':
      store.clientsUi.search = '';
      notify();
      break;
    case 'clients-toggle-reply':
      store.clientsUi.replyOnly = !store.clientsUi.replyOnly;
      notify();
      break;
    case 'clients-reset':
      store.clientsUi.search = '';
      store.clientsUi.statusFilter = 'all';
      store.clientsUi.replyOnly = false;
      notify();
      break;
    case 'open-client-reply-modal':
      store.clientsUi.replyModalOpen = true;
      notify();
      break;
    case 'close-client-reply-modal':
      store.clientsUi.replyModalOpen = false;
      notify();
      break;
    case 'open-client-call-modal':
      store.clientsUi.callModalOpen = true;
      notify();
      break;
    case 'close-client-call-modal':
      store.clientsUi.callModalOpen = false;
      notify();
      break;

    // Finance
    case 'finance-tab':
      store.financeUi.tab = value || 'all';
      notify();
      break;
    case 'finance-filter-overdue':
      store.financeUi.tab = 'overdue';
      notify();
      break;
    case 'finance-clear-search':
      store.financeUi.search = '';
      notify();
      break;
    case 'finance-reset':
      store.financeUi.tab = 'all';
      store.financeUi.search = '';
      notify();
      break;
    case 'finance-dismiss-notice':
      store.financeUi.notice = null;
      notify();
      break;
    case 'open-invoice':
      store.financeUi.selectedId = id;
      notify();
      break;
    case 'close-invoice-drawer':
      store.financeUi.selectedId = null;
      if (store.route.selectedId) navigate('finance');
      else notify();
      break;
    case 'mark-invoice-paid':
      markInvoicePaid(id);
      break;
    case 'send-invoice-reminder':
      sendInvoiceReminder(id);
      break;

    // Hiring
    case 'hiring-stage-tab':
      store.hiringUi.stageFilter = value || 'all';
      notify();
      break;
    case 'hiring-clear-search':
      store.hiringUi.search = '';
      notify();
      break;
    case 'hiring-reset':
      store.hiringUi.stageFilter = 'all';
      store.hiringUi.positionFilter = 'all';
      store.hiringUi.search = '';
      notify();
      break;
    case 'open-candidate':
      store.hiringUi.selectedId = id;
      notify();
      break;
    case 'close-candidate-drawer':
      store.hiringUi.selectedId = null;
      if (store.route.selectedId) navigate('hiring');
      else notify();
      break;

    // Sales
    case 'sales-view-tab':
      store.salesUi.view = value || 'board';
      notify();
      break;
    case 'sales-clear-search':
      store.salesUi.search = '';
      notify();
      break;
    case 'sales-toggle-followup':
      store.salesUi.followUpOnly = !store.salesUi.followUpOnly;
      notify();
      break;
    case 'sales-reset':
      store.salesUi.stageFilter = 'all';
      store.salesUi.followUpOnly = false;
      store.salesUi.search = '';
      notify();
      break;
    case 'open-opportunity':
      store.salesUi.selectedId = id;
      notify();
      break;
    case 'close-opportunity-drawer':
      store.salesUi.selectedId = null;
      if (store.route.selectedId) navigate('sales');
      else notify();
      break;
  }
}

function attachListeners() {
  window.addEventListener('hashchange', syncRouteFromHash);

  document.addEventListener('click', (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;

    // Backdrop click closes panel
    const backdrop = target.closest('[data-backdrop-close]');
    if (backdrop && target === backdrop) {
      handleAction({ dataset: { action: backdrop.getAttribute('data-backdrop-close') } });
      return;
    }

    // Navigation link click (takes priority inside row links)
    const navEl = target.closest('[data-nav]');
    if (navEl) {
      e.stopPropagation();
      const mod = navEl.getAttribute('data-nav');
      const navId = navEl.getAttribute('data-nav-id') || null;
      if (mod) navigate(mod, navId);
      return;
    }

    const actionEl = target.closest('[data-action]');
    if (actionEl instanceof Element) {
      e.stopPropagation();
      handleAction(actionEl);
      return;
    }
  });

  document.addEventListener('input', (e) => {
    const target = e.target;
    if (!(target instanceof HTMLInputElement)) return;
    const inputType = target.dataset.input;
    if (!inputType) return;

    const clearBtn = target.parentElement?.querySelector('.ui-input-clear');
    if (clearBtn instanceof HTMLElement) {
      clearBtn.hidden = target.value.length === 0;
    }

    switch (inputType) {
      case 'global-search': {
        store.searchQuery = target.value;
        const container = root?.querySelector('[data-region="global-search-results"]');
        if (container) container.innerHTML = renderSearchResultsHtml(store.searchQuery);
        break;
      }
      case 'projects-search':
        store.projectsUi.search = target.value;
        updateModuleResultsRegion();
        break;
      case 'clients-search':
        store.clientsUi.search = target.value;
        updateModuleResultsRegion();
        break;
      case 'finance-search':
        store.financeUi.search = target.value;
        updateModuleResultsRegion();
        break;
      case 'hiring-search':
        store.hiringUi.search = target.value;
        updateModuleResultsRegion();
        break;
      case 'sales-search':
        store.salesUi.search = target.value;
        updateModuleResultsRegion();
        break;
    }
  });

  document.addEventListener('change', (e) => {
    const target = e.target;
    if (!(target instanceof HTMLSelectElement)) return;
    const changeType = target.dataset.change;
    const id = target.dataset.id || '';

    switch (changeType) {
      case 'projects-status-filter':
        store.projectsUi.statusFilter = target.value;
        notify();
        break;
      case 'projects-client-filter':
        store.projectsUi.clientFilter = target.value;
        notify();
        break;
      case 'project-status':
        updateProjectStatus(id, target.value);
        break;
      case 'clients-status-filter':
        store.clientsUi.statusFilter = target.value;
        notify();
        break;
      case 'client-status':
        updateClientStatus(id, target.value);
        break;
      case 'hiring-position-filter':
        store.hiringUi.positionFilter = target.value;
        notify();
        break;
      case 'candidate-stage':
        updateCandidateStage(id, target.value);
        break;
      case 'sales-stage-filter':
        store.salesUi.stageFilter = target.value;
        notify();
        break;
      case 'opportunity-stage':
        updateOpportunityStage(id, target.value);
        break;
    }
  });

  document.addEventListener('submit', (e) => {
    const form = e.target;
    if (!(form instanceof HTMLFormElement)) return;
    const formType = form.dataset.form;
    if (!formType) return;
    e.preventDefault();

    const fd = new FormData(form);
    switch (formType) {
      case 'home-schedule-call':
        scheduleClientCall({
          clientId: String(fd.get('clientId') || ''),
          title: String(fd.get('title') || ''),
          date: String(fd.get('date') || ''),
          time: String(fd.get('time') || ''),
          channel: String(fd.get('channel') || 'Google Meet'),
        });
        store.home.scheduleModalOpen = false;
        notify();
        break;
      case 'client-reply': {
        const clientId = form.dataset.clientId || '';
        sendClientMessage(
          clientId,
          String(fd.get('body') || ''),
          String(fd.get('channel') || 'Email'),
          String(fd.get('subject') || '')
        );
        store.clientsUi.replyModalOpen = false;
        notify();
        break;
      }
      case 'client-schedule-call': {
        const clientId = form.dataset.clientId || '';
        scheduleClientCall({
          clientId,
          title: String(fd.get('title') || ''),
          date: String(fd.get('date') || ''),
          time: String(fd.get('time') || ''),
          channel: String(fd.get('channel') || 'Google Meet'),
          notes: String(fd.get('notes') || ''),
        });
        store.clientsUi.callModalOpen = false;
        notify();
        break;
      }
      case 'candidate-interview': {
        const candId = form.dataset.candidateId || '';
        scheduleCandidateInterview(
          candId,
          String(fd.get('date') || ''),
          String(fd.get('time') || '')
        );
        break;
      }
      case 'opportunity-followup': {
        const oppId = form.dataset.oppId || '';
        logOpportunityFollowUp(oppId, String(fd.get('nextStep') || ''));
        break;
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (closeActiveOverlays()) e.preventDefault();
      return;
    }
    if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !isTypingTarget(e.target))) {
      e.preventDefault();
      store.searchOpen = true;
      notify();
      return;
    }
    if (e.key === '[' && !isTypingTarget(e.target)) {
      store.sidebarCollapsed = !store.sidebarCollapsed;
      notify();
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target instanceof HTMLElement) {
      if (e.target.matches('tr.ui-table-row--clickable')) {
        e.preventDefault();
        e.target.click();
      }
    }
  });
}

subscribe(renderApp);
attachListeners();
syncRouteFromHash();
renderApp();

// Keep imminent call countdowns accurate while viewing Home or Client Detail
if (typeof setInterval === 'function') {
  setInterval(() => {
    const active = document.activeElement;
    const isEditing =
      active &&
      active instanceof HTMLElement &&
      active.matches('input, textarea, select, [contenteditable="true"]');
    if (
      !isEditing &&
      !store.searchOpen &&
      !store.home.scheduleModalOpen &&
      !store.clientsUi.replyModalOpen &&
      !store.clientsUi.callModalOpen &&
      (store.route.module === 'home' || (store.route.module === 'clients' && store.route.selectedId))
    ) {
      renderApp();
    }
  }, 30000);
}
