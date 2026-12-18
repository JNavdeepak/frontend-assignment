import {
  INITIAL_ACTIVITIES,
  INITIAL_CANDIDATES,
  INITIAL_CLIENTS,
  INITIAL_INVOICES,
  INITIAL_OPPORTUNITIES,
  INITIAL_POSITIONS,
  INITIAL_PROJECTS,
  INITIAL_SCHEDULE,
  INITIAL_TRANSACTIONS,
  WORKSPACE_TODAY,
} from './data.js';

const VALID_MODULES = ['home', 'projects', 'clients', 'finance', 'hiring', 'sales'];
const CUSTOM_SCHEDULE_KEY = 'wyrd.customSchedule';

function clone(data) {
  return structuredClone(data);
}

function readCustomSchedule() {
  try {
    const raw = localStorage.getItem(CUSTOM_SCHEDULE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCustomSchedule(events) {
  try {
    localStorage.setItem(CUSTOM_SCHEDULE_KEY, JSON.stringify(events));
  } catch {
    // Ignore storage errors
  }
}

function buildInitialSchedule() {
  const custom = readCustomSchedule();
  return [...clone(INITIAL_SCHEDULE), ...custom].sort(
    (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time)
  );
}

function buildInitialClients() {
  const base = clone(INITIAL_CLIENTS);
  const custom = readCustomSchedule();
  custom.forEach((evt) => {
    if (evt.clientId) {
      const client = base.find((c) => c.id === evt.clientId);
      if (client) {
        client.lastActivityDate = evt.date;
        client.lastActivitySummary = `Call scheduled for ${evt.date} at ${evt.time}`;
      }
    }
  });
  return base;
}

export function parseHash() {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  if (!raw) return { module: 'home', selectedId: null };
  const [mod, id] = raw.split('/');
  if (VALID_MODULES.includes(mod)) {
    return { module: mod, selectedId: id ? decodeURIComponent(id) : null };
  }
  return { module: 'home', selectedId: null };
}

function buildHash(route) {
  return route.selectedId
    ? `#/${route.module}/${encodeURIComponent(route.selectedId)}`
    : `#/${route.module}`;
}

export const store = {
  route: parseHash(),
  sidebarCollapsed: false,
  mobileMenuOpen: false,
  searchOpen: false,
  searchQuery: '',

  clients: buildInitialClients(),
  projects: clone(INITIAL_PROJECTS),
  invoices: clone(INITIAL_INVOICES),
  transactions: clone(INITIAL_TRANSACTIONS),
  positions: clone(INITIAL_POSITIONS),
  candidates: clone(INITIAL_CANDIDATES),
  opportunities: clone(INITIAL_OPPORTUNITIES),
  schedule: buildInitialSchedule(),
  activities: clone(INITIAL_ACTIVITIES),

  // Module UI state
  home: {
    priorityFilter: 'all',
    scheduleModalOpen: false,
  },
  projectsUi: {
    tab: 'all',
    search: '',
    statusFilter: 'all',
    clientFilter: 'all',
    selectedId: null,
  },
  clientsUi: {
    search: '',
    statusFilter: 'all',
    replyOnly: false,
    replyModalOpen: false,
    callModalOpen: false,
  },
  financeUi: {
    tab: 'all',
    search: '',
    selectedId: null,
    notice: null,
  },
  hiringUi: {
    stageFilter: 'all',
    positionFilter: 'all',
    search: '',
    selectedId: null,
  },
  salesUi: {
    view: 'board',
    stageFilter: 'all',
    followUpOnly: false,
    search: '',
    selectedId: null,
  },
};

const listeners = new Set();

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function notify() {
  listeners.forEach((fn) => fn());
}

export function syncRouteFromHash() {
  store.route = parseHash();
  if (store.route.module === 'projects' && store.route.selectedId) {
    store.projectsUi.selectedId = store.route.selectedId;
  }
  if (store.route.module === 'finance' && store.route.selectedId) {
    store.financeUi.selectedId = store.route.selectedId;
  }
  if (store.route.module === 'hiring' && store.route.selectedId) {
    store.hiringUi.selectedId = store.route.selectedId;
  }
  if (store.route.module === 'sales' && store.route.selectedId) {
    store.salesUi.selectedId = store.route.selectedId;
  }
  notify();
}

export function navigate(module, selectedId = null) {
  const next = { module, selectedId };
  const nextHash = buildHash(next);
  if (window.location.hash !== nextHash) {
    window.location.hash = nextHash;
  }
  store.route = next;
  store.mobileMenuOpen = false;

  if (module === 'projects') store.projectsUi.selectedId = selectedId;
  if (module === 'finance') store.financeUi.selectedId = selectedId;
  if (module === 'hiring') store.hiringUi.selectedId = selectedId;
  if (module === 'sales') store.salesUi.selectedId = selectedId;

  notify();
}

export function getClientById(id) {
  return store.clients.find((c) => c.id === id) || null;
}

export function getProjectById(id) {
  return store.projects.find((p) => p.id === id) || null;
}

export function getPositionById(id) {
  return store.positions.find((p) => p.id === id) || null;
}

function pushActivity(event) {
  store.activities.unshift({
    ...event,
    id: `act-${Date.now()}`,
    date: WORKSPACE_TODAY,
    timestampLabel: 'Just now',
  });
}

export function sendClientMessage(clientId, body, channel, subject = '') {
  const trimmed = body.trim();
  const client = getClientById(clientId);
  if (!trimmed || !client) return;

  client.needsResponse = false;
  client.lastActivityDate = WORKSPACE_TODAY;
  client.lastActivitySummary = `Replied via ${channel}`;
  client.communications.unshift({
    id: `msg-${Date.now()}`,
    direction: 'outbound',
    sender: 'Alex Morgan',
    senderRole: 'Managing Partner · Vektor',
    channel,
    date: WORKSPACE_TODAY,
    timeLabel: 'Today · Just now',
    subject: subject.trim() || undefined,
    body: trimmed,
  });

  pushActivity({
    source: 'clients',
    title: `Sent ${channel} reply to ${client.contactPerson} (${client.name})`,
    detail: trimmed.length > 90 ? `${trimmed.slice(0, 87)}...` : trimmed,
    actor: 'Alex Morgan',
    targetRoute: { module: 'clients', itemId: clientId },
  });
  notify();
}

export function scheduleClientCall({ clientId, title, date, time, channel, notes = '' }) {
  const client = getClientById(clientId);
  if (!client) return;

  const newEvent = {
    id: `evt-${Date.now()}`,
    title: (title || '').trim() || `${client.name} — Client Sync`,
    source: 'clients',
    relatedLabel: `${client.name} · ${client.contactPerson}`,
    clientId,
    date,
    time,
    startsInLabel: date === WORKSPACE_TODAY ? 'Scheduled today' : undefined,
    channel,
    notes: notes.trim() || undefined,
  };

  store.schedule = [...store.schedule, newEvent].sort(
    (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time)
  );
  saveCustomSchedule([...readCustomSchedule(), newEvent]);
  client.lastActivityDate = WORKSPACE_TODAY;
  client.lastActivitySummary = `Call scheduled for ${date} at ${time}`;

  pushActivity({
    source: 'clients',
    title: `Scheduled call with ${client.name}`,
    detail: `${newEvent.title} on ${date} at ${time} (${channel}).`,
    actor: 'Alex Morgan',
    targetRoute: { module: 'clients', itemId: clientId },
  });
  notify();
}

export function updateClientStatus(clientId, status) {
  const client = getClientById(clientId);
  if (!client) return;
  client.status = status;
  pushActivity({
    source: 'clients',
    title: `Updated ${client.name} status to ${status.replace('_', ' ')}`,
    detail: 'Client relationship status updated.',
    actor: 'Alex Morgan',
    targetRoute: { module: 'clients', itemId: clientId },
  });
  notify();
}

export function toggleProjectMilestone(projectId, milestoneId) {
  const project = getProjectById(projectId);
  if (!project) return;
  project.milestones = project.milestones.map((m) =>
    m.id === milestoneId ? { ...m, completed: !m.completed } : m
  );
  const doneCount = project.milestones.filter((m) => m.completed).length;
  project.progress = project.milestones.length
    ? Math.round((doneCount / project.milestones.length) * 100)
    : project.progress;
  if (project.progress === 100) project.status = 'completed';
  else if (project.status === 'completed') project.status = 'active';
  notify();
}

export function updateProjectStatus(projectId, status) {
  const project = getProjectById(projectId);
  if (!project) return;
  project.status = status;
  if (status === 'completed') project.progress = 100;
  pushActivity({
    source: 'projects',
    title: `${project.name} marked ${status.replace('_', ' ')}`,
    detail: 'Project status updated in workspace.',
    actor: 'Alex Morgan',
    targetRoute: { module: 'projects', itemId: projectId },
  });
  notify();
}

export function markInvoicePaid(invoiceId) {
  const inv = store.invoices.find((i) => i.id === invoiceId);
  if (!inv || inv.status === 'paid') return;
  const client = getClientById(inv.clientId);
  inv.status = 'paid';
  inv.paidDate = WORKSPACE_TODAY;
  store.transactions.unshift({
    id: `tx-${Date.now()}`,
    date: WORKSPACE_TODAY,
    description: `Payment received — ${client?.name ?? 'Client'} (${inv.invoiceNumber})`,
    clientId: inv.clientId,
    invoiceNumber: inv.invoiceNumber,
    type: 'income',
    amount: inv.amount,
    category: 'Invoice Payment',
  });
  pushActivity({
    source: 'finance',
    title: `Marked ${inv.invoiceNumber} as Paid ($${inv.amount.toLocaleString()})`,
    detail: `Payment recorded for ${client?.name ?? 'client'}.`,
    actor: 'Alex Morgan',
    targetRoute: { module: 'finance', itemId: invoiceId },
  });
  notify();
}

export function sendInvoiceReminder(invoiceId) {
  const inv = store.invoices.find((i) => i.id === invoiceId);
  if (!inv) return;
  const client = getClientById(inv.clientId);
  store.financeUi.notice = `Payment reminder sent for ${inv.invoiceNumber} (${client?.name ?? ''}).`;
  pushActivity({
    source: 'finance',
    title: `Sent payment reminder for ${inv.invoiceNumber}`,
    detail: `Reminder sent to ${client?.contactPerson ?? 'client'} (${client?.name ?? ''}).`,
    actor: 'Alex Morgan',
    targetRoute: { module: 'finance', itemId: invoiceId },
  });
  notify();
}

export function updateCandidateStage(candidateId, stage) {
  const cand = store.candidates.find((c) => c.id === candidateId);
  if (!cand) return;
  cand.stage = stage;
  cand.activities.unshift({
    id: `ca-${Date.now()}`,
    date: WORKSPACE_TODAY,
    author: 'Alex Morgan',
    note: `Moved candidate stage to ${stage}.`,
  });
  pushActivity({
    source: 'hiring',
    title: `${cand.name} moved to ${stage}`,
    detail: 'Hiring stage updated.',
    actor: 'Alex Morgan',
    targetRoute: { module: 'hiring', itemId: candidateId },
  });
  notify();
}

export function scheduleCandidateInterview(candidateId, date, time) {
  const cand = store.candidates.find((c) => c.id === candidateId);
  if (!cand) return;
  const pos = getPositionById(cand.positionId);
  if (cand.stage === 'Applied' || cand.stage === 'Screening') cand.stage = 'Interview';
  cand.interviewDate = date;
  cand.interviewTime = time;
  cand.activities.unshift({
    id: `ca-${Date.now()}`,
    date: WORKSPACE_TODAY,
    author: 'Alex Morgan',
    note: `Interview scheduled for ${date} at ${time}.`,
  });

  const newInterviewEvt = {
    id: `evt-${Date.now()}`,
    title: `${pos?.title ?? 'Candidate'} interview — ${cand.name}`,
    source: 'hiring',
    relatedLabel: `${cand.name} · ${pos?.title ?? 'Hiring'}`,
    candidateId,
    date,
    time,
    channel: 'Google Meet',
  };

  store.schedule = [...store.schedule, newInterviewEvt].sort(
    (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time)
  );
  saveCustomSchedule([...readCustomSchedule(), newInterviewEvt]);

  pushActivity({
    source: 'hiring',
    title: `Scheduled interview with ${cand.name}`,
    detail: `${pos?.title ?? 'Role'} on ${date} at ${time}.`,
    actor: 'Alex Morgan',
    targetRoute: { module: 'hiring', itemId: candidateId },
  });
  notify();
}

export function updateOpportunityStage(opportunityId, stage) {
  const opp = store.opportunities.find((o) => o.id === opportunityId);
  if (!opp) return;
  const probMap = {
    'New Lead': 20,
    Qualified: 45,
    Proposal: 65,
    Negotiation: 85,
    Won: 100,
    Lost: 0,
  };
  opp.stage = stage;
  opp.probability = probMap[stage] ?? opp.probability;
  if (stage === 'Won' || stage === 'Lost') opp.followUpRequired = false;
  opp.lastUpdated = WORKSPACE_TODAY;
  pushActivity({
    source: 'sales',
    title: `${opp.name} moved to ${stage}`,
    detail: `Deal value: $${opp.dealValue.toLocaleString()}.`,
    actor: 'Alex Morgan',
    targetRoute: { module: 'sales', itemId: opportunityId },
  });
  notify();
}

export function logOpportunityFollowUp(opportunityId, nextStep) {
  const opp = store.opportunities.find((o) => o.id === opportunityId);
  if (!opp) return;
  opp.followUpRequired = false;
  if (nextStep.trim()) opp.nextStep = nextStep.trim();
  opp.lastUpdated = WORKSPACE_TODAY;
  pushActivity({
    source: 'sales',
    title: `Completed follow-up on ${opp.name}`,
    detail: opp.nextStep,
    actor: 'Alex Morgan',
    targetRoute: { module: 'sales', itemId: opportunityId },
  });
  notify();
}
