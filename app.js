// Renders the Wyrd Production workspace from data/work-items.json and data/people-and-clients.json.
'use strict';

const STATUS_LABELS = {
  todo: 'To do',
  in_progress: 'In progress',
  client_review: 'Client review',
  blocked: 'Blocked',
  done: 'Done',
};

const priorities = ['urgent', 'high', 'normal', 'low'];

const groups = {
  shoots: ['Shoot Prep', 'Script', 'Storyboard'],
  posts: [
    'Thumbnail',
    'Caption Copy',
    'Edit Feedback',
    'Offline Cut',
    'Online Cut',
    'Sound Mix',
    'Colour Grade',
  ],
  deliveries: ['Final Delivery'],
  admin: ['Admin'],
  hiring: ['Hiring'],
};

const sections = {
  overview: 'Overview',
  work: 'All work',
  shoots: 'Shoots',
  posts: 'Posts',
  deliveries: 'Deliveries',
  admin: 'Admin',
  hiring: 'Hiring',
};

const isOpen = (j) => j.status !== 'done';
const byPriority = (a, b) => priorities.indexOf(a.priority) - priorities.indexOf(b.priority);
const byDate = (a, b) => a.due.localeCompare(b.due) || byPriority(a, b) || a.id.localeCompare(b.id);
const count = (list, noun = 'job') => `${list.length} ${noun}${list.length === 1 ? '' : 's'}`;
const daySpan = (iso, today) => (Date.parse(iso) - Date.parse(today)) / 86400000;
const shiftDate = (date, n) => new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10);

function formatDue(iso, opts = { month: 'short', day: 'numeric' }) {
  return new Date(iso).toLocaleDateString('en-US', { timeZone: 'UTC', ...opts });
}

function escapeHtml(text) {
  return String(text).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
}
const esc = escapeHtml;

function makeStudio({ items, today }, { clients, people }) {
  const directory = new Map(people.map((p) => [p.initials, p]));
  const work = items.map((j) => ({
    ...j,
    days: daySpan(j.due, today),
    text: [
      j.id,
      j.title,
      j.client,
      j.brand,
      j.type,
      STATUS_LABELS[j.status],
      j.priority,
      ...j.owners,
      ...j.owners.map((key) => directory.get(key)?.name),
    ]
      .join(' ')
      .toLowerCase(),
  }));
  const late = (j) => isOpen(j) && j.days < 0;
  const urgent = (j) => isOpen(j) && j.priority === 'urgent';
  const attention = (j) => late(j) || urgent(j) || ['blocked', 'client_review'].includes(j.status);

  // In the late group, surface blockers and urgent work before ordinary deadlines.
  function rank(j) {
    if (late(j)) return j.status === 'blocked' ? 0 : urgent(j) ? 1 : j.priority === 'high' ? 2 : 3;
    return j.status === 'blocked' ? 4 : urgent(j) ? 5 : 6;
  }
  const triage = (a, b) => rank(a) - rank(b) || byDate(a, b);
  const queue = work.filter(attention).sort(triage);
  const upcoming = work.filter((j) => isOpen(j) && j.days >= 0).sort(byDate);
  const clientsByName = new Map(
    clients.map((c, i) => [c.name, { ...c, i, jobs: work.filter((j) => j.client === c.name) }])
  );
  const dueTests = {
    late,
    today: (j) => isOpen(j) && j.days === 0,
    tomorrow: (j) => isOpen(j) && j.days === 1,
    week: (j) => isOpen(j) && j.days >= 0 && j.days < 7,
    upcoming: (j) => isOpen(j) && j.days >= 0,
  };

  function filter(f = {}, source = work) {
    const terms = (f.q || '').trim().toLowerCase().split(/\s+/);
    return source.filter((j) => {
      if (f.group && !groups[f.group]?.includes(j.type)) return false;
      if (f.owner && !j.owners.includes(f.owner)) return false;
      if (f.focus && !attention(j)) return false;
      if (f.open && !isOpen(j)) return false;
      if (f.due && !(dueTests[f.due]?.(j) ?? (isOpen(j) && j.due === f.due))) return false;
      for (const key of ['client', 'type', 'priority', 'status'])
        if (f[key] && j[key] !== f[key]) return false;
      return terms.every((t) => j.text.includes(t));
    });
  }

  return {
    today,
    work,
    directory,
    people,
    clients: [...clientsByName.values()],
    clientsByName,
    queue,
    upcoming,
    late,
    urgent,
    triage,
    filter,
    byId: new Map(work.map((j) => [j.id, j])),
  };
}

const paths = {
  PanelLeft: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/>',
  LayoutDashboard:
    '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
  Layers:
    '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
  Clapperboard:
    '<path d="m12.296 3.464 3.02 3.956"/><path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3z"/><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="m6.18 5.276 3.1 3.899"/>',
  Film: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/>',
  PackageCheck:
    '<path d="M12 22V12"/><path d="m16 17 2 2 4-4"/><path d="M21 11.127V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.729l7 4a2 2 0 0 0 2 .001l1.32-.753"/><path d="M3.29 7 12 12l8.71-5"/><path d="m7.5 4.27 8.997 5.148"/>',
  BriefcaseBusiness:
    '<path d="M12 12h.01"/><path d="M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><path d="M22 13a18.15 18.15 0 0 1-20 0"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
  Users:
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>',
  UsersRound:
    '<path d="M18 21a8 8 0 0 0-16 0"/><circle cx="10" cy="8" r="5"/><path d="M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3"/>',
  Keyboard:
    '<path d="M10 8h.01"/><path d="M12 12h.01"/><path d="M14 8h.01"/><path d="M16 12h.01"/><path d="M18 8h.01"/><path d="M6 8h.01"/><path d="M7 16h10"/><path d="M8 12h.01"/><rect width="20" height="16" x="2" y="4" rx="2"/>',
  ChevronRight: '<path d="m9 18 6-6-6-6"/>',
  ChevronsUpDown: '<path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/>',
  ChevronDown: '<path d="m6 9 6 6 6-6"/>',
  Search: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
  Bell: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
  Moon: '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
  Sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  Menu: '<path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/>',
  X: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  CalendarDays:
    '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M16 14h.01"/><path d="M8 18h.01"/><path d="M12 18h.01"/><path d="M16 18h.01"/>',
  CircleDashed:
    '<path d="M10.1 2.182a10 10 0 0 1 3.8 0"/><path d="M13.9 21.818a10 10 0 0 1-3.8 0"/><path d="M17.609 3.721a10 10 0 0 1 2.69 2.7"/><path d="M2.182 13.9a10 10 0 0 1 0-3.8"/><path d="M20.279 17.609a10 10 0 0 1-2.7 2.69"/><path d="M21.818 10.1a10 10 0 0 1 0 3.8"/><path d="M3.721 6.391a10 10 0 0 1 2.7-2.69"/><path d="M6.391 20.279a10 10 0 0 1-2.69-2.7"/>',
  Ban: '<circle cx="12" cy="12" r="10"/><path d="M4.929 4.929 19.07 19.071"/>',
  CircleCheck: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  ArrowUpRight: '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
  ChevronLeft: '<path d="m15 18-6-6 6-6"/>',
  CircleDot: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="1"/>',
  Eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
  Info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  Check: '<path d="M20 6 9 17l-5-5"/>',
  ArrowUp: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
  ArrowDown: '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
  ArrowUpDown: '<path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/>',
  SlidersHorizontal:
    '<path d="M10 5H3"/><path d="M12 19H3"/><path d="M14 3v4"/><path d="M16 17v4"/><path d="M21 12h-9"/><path d="M21 19h-5"/><path d="M21 5h-7"/><path d="M8 10v4"/><path d="M8 12H3"/>',
  List: '<path d="M3 5h.01"/><path d="M3 12h.01"/><path d="M3 19h.01"/><path d="M8 5h13"/><path d="M8 12h13"/><path d="M8 19h13"/>',
  LayoutGrid:
    '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
  CircleAlert:
    '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
  Inbox:
    '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  Building2:
    '<path d="M10 12h4"/><path d="M10 8h4"/><path d="M14 21v-3a2 2 0 0 0-4 0v3"/><path d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2"/><path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/>',
  UserRound: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
  ListTodo:
    '<path d="M13 5h8"/><path d="M13 12h8"/><path d="M13 19h8"/><path d="m3 17 2 2 4-4"/><rect x="3" y="4" width="6" height="6" rx="1"/>',
  ClockAlert:
    '<path d="M12 6v6l4 2"/><path d="M20 12v5"/><path d="M20 21h.01"/><path d="M21.25 8.2A10 10 0 1 0 16 21.16"/>',
  CornerDownLeft: '<path d="M20 4v7a4 4 0 0 1-4 4H4"/><path d="m9 10-5 5 5 5"/>',
};

function icon(name, size = 16) {
  return `<svg aria-hidden="true" class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
}

const brand = `<svg viewBox="0 0 38 31" width="38" height="31" aria-hidden="true" fill="currentColor"><path d="M1 5h7.7l5.1 14.4L19 5h7.7l-8.9 23h-8zM20.8 24.5 28.6 5h8.2L27 28h-5z"/></svg>`;

const clientArt = [
  '<path d="M2 15h20M5 18h14M9 21h6M12 2v2M4 6l2 2m14-2-2 2M2 11h2m16 0h2"/><path d="M6 15a6 6 0 0 1 12 0" fill="currentColor"/>',
  '<path fill="currentColor" stroke="none" d="M1 4l22-2-7 5-10 2 12-1-5 5-5 1 5 .2-2.5 7z"/>',
  '<g fill="currentColor" stroke="none">' +
    [0, 60, 120, 180, 240, 300]
      .map((r) => `<ellipse cx="12" cy="6.4" rx="3.4" ry="5.1" transform="rotate(${r} 12 12)"/>`)
      .join('') +
    '</g>',
  '<path d="M2 18 9 5l5 10L21 3M7 21l3-6 4 5 8-13" stroke-width="2.5"/>',
  '<path d="M2 9 7 3h10l5 6-10 12L2 9Zm0 0h20M8 9l4-6 4 6-4 12z"/>',
];

const initial = (name) =>
  name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2);

function logo(c) {
  const glyph = clientArt[c.i % clientArt.length];
  return `<span aria-hidden="true" class="logo c${c.i % 5}">${glyph ? `<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${glyph}</svg>` : esc(initial(c.name))}</span>`;
}

function avatar(p, i) {
  return `<span class="avatar a${i % 7}" title="${esc(p.name)}" aria-label="${esc(p.name)}" role="img">${esc(p.initials)}</span>`;
}

function owners(j, d) {
  return `<span class="owners" data-tip="${esc(j.owners.map((k) => d.directory.get(k)?.name || k).join(', '))}">${j.owners
    .map((k) => {
      const person = d.directory.get(k);
      return person ? avatar(person, d.people.indexOf(person)) : esc(k);
    })
    .join('')}</span>`;
}

const clientName = (j, d) => {
  const c = d.clientsByName.get(j.client);
  return `<span class="clientName cut"><i class="dot c${c ? c.i % 5 : 0}"></i>${esc(j.client)}</span>`;
};

const status = (s) =>
  `<span class="status ${s}">${icon({ in_progress: 'CircleDot', blocked: 'Ban', done: 'CircleCheck', todo: 'CircleDashed', client_review: 'Eye' }[s], 13)}${STATUS_LABELS[s]}</span>`;

function priority(p) {
  const glyph = p === 'urgent' ? '<b aria-hidden="true">!</b>' : '<i aria-hidden="true"></i>';
  return `<span class="priority ${p}">${glyph}${esc(p)}</span>`;
}

function due(j, relative = false) {
  const late = j.days < 0 && j.status !== 'done';
  const label = relative && j.days === 0 ? 'Today' : relative && j.days === 1 ? 'Tomorrow' : formatDue(j.due);
  return `<time class="${late ? 'late' : ''}" datetime="${j.due}" title="${j.due}">${label}${late ? `<span class="${relative ? '' : 'sr'}">${-j.days}d late</span>` : ''}</time>`;
}

function item(j, d) {
  return `<button class="jobRow" data-job="${esc(j.id)}" title="${esc(j.id + ' · ' + j.title)}">
    <span class="jobText"><strong class="cut">${esc(j.title)}</strong><span class="meta">${clientName(j, d)}<i class="sep"></i>${status(j.status)}</span></span>
    ${priority(j.priority)}${owners(j, d)}${due(j, true)}
  </button>`;
}

function empty(title, detail, action = '', glyph = 'Inbox') {
  return `<section class="empty"><span>${icon(glyph, 30)}</span><h2>${esc(title)}</h2><p>${esc(detail)}</p>${action}</section>`;
}

function chevrons(prev, next, leftDisabled, rightDisabled, what) {
  return `<div class="steps"><button class="square" data-act="${prev}" aria-label="Previous ${what}" ${leftDisabled ? 'disabled' : ''}>${icon('ChevronLeft')}</button>
    <button class="square" data-act="${next}" aria-label="Next ${what}" ${rightDisabled ? 'disabled' : ''}>${icon('ChevronRight')}</button></div>`;
}

const link = (label, action) =>
  `<button class="textLink" data-act="${action}">${label} ${icon('ArrowUpRight', 15)}</button>`;

const closeBtn = `<button class="square" data-act="close" aria-label="Close">${icon('X', 19)}</button>`;

function details(j, d) {
  const properties = [
    ['Client', clientName(j, d)],
    ['Brand', esc(j.brand)],
    ['Type', esc(j.type)],
    ['Status', status(j.status)],
    ['Priority', priority(j.priority)],
    [
      'Due date',
      `<span class="${d.late(j) ? 'late' : ''}">${formatDue(j.due, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}${d.late(j) ? ` · ${-j.days}d late` : ''}</span>`,
    ],
  ];
  return `<header class="modalHead"><span class="id">${esc(j.id)}</span>${closeBtn}</header>
    <div class="detail"><h2 id="dialog-title">${esc(j.title)}</h2>
    <dl>${properties.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    <h3>Owners</h3>${j.owners.map((k) => personRow(d, d.directory.get(k))).join('')}</div>`;
}

function personRow(d, p) {
  if (!p) return '';
  return `<button class="person" data-owner="${esc(p.initials)}">${avatar(p, d.people.indexOf(p))}<span><strong>${esc(p.name)}</strong><small>${esc(p.role)}</small></span><small>${count(d.filter({ owner: p.initials }))}</small>${icon('ChevronRight', 14)}</button>`;
}

const glyphs = {
  overview: 'LayoutDashboard',
  work: 'Layers',
  shoots: 'Clapperboard',
  posts: 'Film',
  deliveries: 'PackageCheck',
  admin: 'BriefcaseBusiness',
  hiring: 'UsersRound',
};

function sidebar(d, state, mobile = false) {
  const nav = (id) =>
    `<button class="nav" data-page="${id}" ${state.page === id ? 'aria-current="page"' : ''} aria-label="${sections[id]}" data-hint="${sections[id]}">
    ${icon(glyphs[id], 17)}<span>${sections[id]}</span>${id === 'work' ? `<small>${d.work.length}</small>` : ''}</button>`;
  return `<div class="masthead"><button class="brand" data-page="overview" aria-label="Wyrd overview">${brand}<strong>Wyrd</strong></button>
    <button class="square fold" data-act="${mobile ? 'close' : 'collapse'}" aria-label="${mobile ? 'Close navigation' : state.collapsed ? 'Expand sidebar' : 'Collapse sidebar'}">${icon(mobile ? 'X' : 'PanelLeft', 17)}</button></div>
    <button class="workspace" data-act="workspace" aria-label="Select workspace" data-hint="Select workspace" aria-expanded="false">
      <i><span></span></i><span>Studio workspace</span>${icon('ChevronsUpDown', 14)}</button>
    <nav aria-label="Main">
      <div><h2>Production</h2>${['overview', 'work', 'shoots', 'posts', 'deliveries'].map(nav).join('')}</div>
      <div><h2>Clients</h2>${d.clients
        .map(
          (c) =>
            `<button class="nav" aria-label="${esc(c.name)}" data-hint="${esc(c.name)}" data-client="${c.i}" ${state.page === 'client' && state.filters.client === c.name ? 'aria-current="page"' : ''}>
        <i class="dot c${c.i % 5}"></i><span>${esc(c.name)}</span></button>`
        )
        .join('')}</div>
      <div><h2>Internal</h2>${nav('admin')}${nav('hiring')}</div>
    </nav>
    <div class="sideFoot"><button class="nav" data-act="team" data-hint="Studio team" aria-label="Studio team">${icon('Users', 17)}<span>Studio team</span><small>${d.people.length}</small></button>
    <button class="nav" data-act="keys" data-hint="Keyboard shortcuts" aria-label="Keyboard shortcuts">${icon('Keyboard', 17)}<span>Shortcuts</span><kbd>?</kbd></button></div>`;
}

function header(d, s, profile) {
  const title = s.page === 'client' ? s.filters.client : sections[s.page];
  const path =
    s.page === 'client' ? 'Clients' : ['admin', 'hiring'].includes(s.page) ? 'Internal' : 'Production';
  return `<button class="square mobileMenu" aria-label="Open navigation" data-act="mobile">${icon('Menu', 21)}</button>
    <div class="crumb"><button data-page="overview">${path}</button>${icon('ChevronRight', 13)}<b class="cut">${esc(title)}</b></div>
    <button class="searchBtn" data-act="search" aria-label="Search workspace" aria-keyshortcuts="Control+k Meta+k">
      ${icon('Search', 16)}<span>Search work…</span><kbd>${/Mac|iPhone/.test(navigator.platform) ? '⌘' : 'Ctrl'} K</kbd></button>
    <button class="square" data-act="theme" title="Switch theme" aria-label="Switch to ${s.dark ? 'light' : 'dark'} theme">${icon(s.dark ? 'Sun' : 'Moon', 18)}</button>
    <button class="square bell" data-act="alerts" title="Work alerts" aria-label="Work alerts, ${d.queue.length} jobs">${icon('Bell', 18)}${d.queue.length ? '<i></i>' : ''}</button>
    <button class="profile" data-act="profile" aria-label="Profile menu" aria-expanded="false">${profile ? avatar(profile, d.people.indexOf(profile)) : icon('UserRound')}${icon('ChevronDown', 14)}</button>`;
}

function popup(type, d, s, p) {
  if (type === 'workspace')
    return `<strong>Workspace</strong><button data-page="overview">${icon('Building2')}Studio workspace</button>
    <button data-owner="${p.initials}">${icon('UserRound')}My work</button><hr><strong>Client work</strong>${d.clients.map((c) => `<button data-client="${c.i}"><i class="dot c${c.i % 5}"></i>${esc(c.name)}</button>`).join('')}`;
  return `<div class="identity">${avatar(p, d.people.indexOf(p))}<div>${esc(p.name)}<small>${esc(p.role)}</small></div></div>
    <button data-owner="${p.initials}">${icon('ListTodo')}My work</button>
    <button data-act="switch">${icon('Users')}Switch profile</button>
    <button data-act="keys">${icon('Keyboard')}Keyboard shortcuts</button>`;
}

function profiles(d, p) {
  return `<div class="people"><p>Choose a team member for the greeting and My work on this device.</p>${d.people
    .map(
      (u, i) => `<button class="person" data-user="${u.initials}" aria-pressed="${p === u}">
    ${avatar(u, i)}<span><strong>${esc(u.name)}</strong><small>${esc(u.role)}</small></span>${p === u ? icon('Check') : ''}</button>`
    )
    .join('')}</div>`;
}

function searchResults(d, q) {
  const results = q ? d.filter({ q }) : d.queue;
  return `<div class="searchNote" role="status">${q ? count(results) + ' found' : 'Needs your attention'}</div>
    ${results
      .slice(0, 6)
      .map((j) => item(j, d))
      .join('')}
    ${results.length ? `<button class="allResults" data-act="results">${q ? `See all results (${results.length})` : 'See all work'} ${icon('CornerDownLeft')}</button>` : empty(q ? 'No matches' : 'No jobs need attention', q ? 'Try a title, job ID, brand or owner.' : 'Search all jobs above.', q ? link('Clear search', 'clearSearch') : '', 'Search')}`;
}

const shortcuts = `<dl class="shortcuts">${[
  ['Search workspace', 'Ctrl / ⌘ + K'],
  ['Search workspace', '/'],
  ['Toggle sidebar', '['],
  ['Keyboard shortcuts', '?'],
  ['Close panel', 'Esc'],
]
  .map(([name, key]) => `<div><dt>${name}</dt><dd><kbd>${key}</kbd></dd></div>`)
  .join('')}</dl>`;

const queueTabs = {
  all: ['All', {}],
  late: ['Overdue', { due: 'late' }],
  blocked: ['Blocked', { status: 'blocked' }],
  urgent: ['Urgent', { priority: 'urgent' }],
  review: ['In review', { status: 'client_review' }],
};

const metrics = [
  ['Total jobs', 'Layers', {}, 'total'],
  ['In progress', 'CircleDot', { status: 'in_progress' }, 'in_progress'],
  ['Overdue', 'ClockAlert', { due: 'late' }, 'overdue'],
  ['Blocked', 'Ban', { status: 'blocked' }, 'blocked'],
  ['Completed', 'CircleCheck', { status: 'done' }, 'done'],
];

function stats(d) {
  return `<section class="stats panel" aria-label="Job totals">${metrics
    .map(([label, glyph, f, tone], index) => {
      const n = d.filter(f).length;
      const ratio = n / (d.work.length || 1);
      const segments = Array.from(
        { length: 36 },
        (_, i) =>
          `<path stroke="${i < Math.round(36 * ratio) ? 'currentColor' : 'var(--track)'}" d="M22 1v6" transform="rotate(${i * 10} 22 22)"/>`
      ).join('');
      return `<button class="metric ${tone}" data-metric="${index}" title="View ${label.toLowerCase()}">
      <span>${icon(glyph, 16)}${label}</span><strong>${n}</strong>
      <svg viewBox="0 0 44 44" stroke-width="2.1" aria-hidden="true" class="meter">${segments}</svg>
    </button>`;
    })
    .join('')}</section>`;
}

function attention(d, s) {
  const tabs = Object.entries(queueTabs).map(([id, [label, f]]) => [id, label, d.filter(f, d.queue)]);
  const jobs = tabs.find(([id]) => id === s.tab)[2];
  const start = s.batch * 5;
  return `<header class="panelHead"><h2><span class="burst" aria-hidden="true"></span>Needs your attention</h2>${link('View all', 'queue')}</header>
    <div class="tabs" role="group" aria-label="Reasons for attention">${tabs.map(([id, label, rows]) => `<button aria-pressed="${id === s.tab}" data-tab="${id}">${label} <span>${rows.length}</span></button>`).join('')}</div>
    <div class="queueBody">${
      jobs.length
        ? jobs
            .slice(start, start + 5)
            .map((j) => item(j, d))
            .join('')
        : empty('All clear', 'No open jobs need attention in this group.', '', 'CircleCheck')
    }</div>
    ${
      jobs.length
        ? `<footer class="panelFoot"><span aria-live="polite">${start + 1}–${Math.min(start + 5, jobs.length)} of ${count(jobs)}</span>
      ${chevrons('qPrev', 'qNext', start === 0, start + 5 >= jobs.length, 'jobs')}</footer>`
        : ''
    }`;
}

function workload(d) {
  const keys = ['in_progress', 'blocked', 'done', 'rest'];
  const labels = ['In progress', 'Blocked', 'Done', 'Other'];
  return `<section class="panel clients"><header class="panelHead"><h2>Client workload</h2>
    <button class="square" data-act="workload" aria-label="Workload breakdown" title="Workload breakdown">${icon('Info', 17)}</button></header>
    <div class="legend">${keys.map((k, i) => `<span><i class="dot ${k}"></i>${labels[i]}</span>`).join('')}</div>
    <div class="clientsList">${d.clients
      .map((c) => {
        const counts = keys.map(
          (k) =>
            c.jobs.filter((j) =>
              k === 'rest' ? ['todo', 'client_review'].includes(j.status) : j.status === k
            ).length
        );
        const breakdown = counts.map((v, i) => v + ' ' + labels[i].toLowerCase()).join(' · ');
        return `<button data-client="${c.i}" class="workload" aria-label="${esc(c.name)}, ${count(c.jobs)}, ${breakdown}" data-tip="${breakdown}">
        ${logo(c)}<span class="load"><span><strong>${esc(c.name)}</strong><small>${count(c.jobs)}</small></span>
        <span class="bar" aria-hidden="true">${counts.map((v, i) => (v ? `<i class="${keys[i]}" style="flex:${v}"></i>` : '')).join('')}</span></span>
      </button>`;
      })
      .join('')}</div>
    <footer class="panelFoot">${link('View breakdown', 'workload')}<span>${count(d.clients, 'client')}</span></footer></section>`;
}

function breakdown(d) {
  return `<div class="breakdown"><p>Other includes jobs in To do and Client review.</p>${d.clients
    .map((c) => {
      const tuples = [
        ['in_progress', 'In progress'],
        ['blocked', 'Blocked'],
        ['done', 'Done'],
        ['todo', 'To do'],
        ['client_review', 'In review'],
      ];
      return `<button data-client="${c.i}"><strong>${logo(c)} ${esc(c.name)}<small>${count(c.jobs)}</small></strong><span>${tuples.map(([k, label]) => `<span><b>${c.jobs.filter((j) => j.status === k).length}</b>${label}</span>`).join('')}</span></button>`;
    })
    .join('')}</div>`;
}

function deadlines(d, s) {
  const date = shiftDate(d.today, s.day);
  const jobs = d.upcoming.filter((j) => j.due === date);
  const weekStart = s.day - (s.day % 7);
  return `<header class="panelHead"><h2>Upcoming deadlines</h2>${link('View all', 'upcoming')}</header>
    <div class="week">${chevrons('wPrev', 'wNext', !weekStart, !d.upcoming.some((j) => j.days >= weekStart + 7), 'week')}
    ${Array.from({ length: 7 }, (_, i) => {
      const n = i + weekStart;
      const day = shiftDate(d.today, n);
      const tasks = d.upcoming.filter((j) => j.days === n);
      return `<button data-day="${n}" aria-pressed="${s.day === n}" aria-label="${formatDue(day)}, ${count(tasks)}">
       <span>${n === 0 ? 'Today' : formatDue(day, { weekday: 'short' })}</span><b>${formatDue(day)}</b><small>${count(tasks)}</small></button>`;
    }).join('')}</div>
    <div class="schedule">${jobs.length ? jobs.map((j) => item(j, d)).join('') : empty('No deadlines', 'Choose another day to see upcoming work.', '', 'CalendarDays')}</div>`;
}

function overview(d, s, profile) {
  const hour = new Date().getHours();
  const today = d.filter({ due: 'today' });
  const clients = new Set(today.map((j) => j.client)).size;
  return `<div class="welcome">
    <canvas aria-hidden="true" id="landscape"></canvas>
    <div class="date">${icon('CalendarDays', 14)}${formatDue(d.today, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</div>
    <h1>Good ${hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'}${profile ? `, <em>${esc(profile.name.split(' ')[0])}</em>` : ''}.</h1>
    <p>${today.length ? `<button data-act="today">${count(today)} due today</button> across ${clients} client${clients === 1 ? '' : 's'}.` : 'No open jobs due today.'}</p>
  </div>
  ${
    d.work.length
      ? `${stats(d)}
    <div class="overviewGrid"><section class="panel attention" id="attention">${attention(d, s)}</section>${workload(d)}</div>
    <section class="panel deadlines" id="deadlines">${deadlines(d, s)}</section>`
      : `<div class="panel">${empty('No jobs in this workspace', 'The overview will appear when the first job is added.', link('All work', 'all'))}</div>`
  }`;
}

// A small two-ink landscape. All coordinates are in a 740 × 148 artboard.
// Cache the two prints so navigating and changing theme never resample the hills.
const prints = new Map();
function landscape(canvas, dark) {
  if (!canvas) return;
  canvas.width = 1850;
  canvas.height = 370;
  const theme = dark ? 'night' : 'day';
  if (prints.has(theme)) {
    canvas.getContext('2d').drawImage(prints.get(theme), 0, 0);
    return;
  }
  const c = canvas.getContext('2d');
  c.scale(2.5, 2.5);
  const ink = dark ? '#dddcc6' : '#2d3026',
    paper = dark ? '#151613' : '#f7f6f1';
  let seed = 247;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function line(x, y, u, v, weight, alpha, color = ink) {
    c.strokeStyle = color;
    c.lineWidth = weight;
    c.globalAlpha = alpha;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  }
  function disc(x, y, r, color, alpha = 1) {
    c.fillStyle = color;
    c.globalAlpha = alpha;
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    c.fill();
  }
  disc(478, 78, 55, '#f5c400');
  if (dark) {
    disc(457, 60, 46, paper);
    for (let i = 0; i < 54; i++) disc(90 + 640 * random(), 14 + random() * 87, random() * 0.9, ink, 0.75);
  }
  // Clouds in horizontal pencil strokes.
  for (const [x, y, w] of [
    [170, 76, 70],
    [330, 55, 105],
    [541, 40, 62],
    [601, 47, 120],
    [399, 67, 109],
  ]) {
    for (let n = 0; n < 10; n++) {
      const start = x + random() * w * 0.65,
        yy = y + Math.floor(random() * 6) * 1.35;
      line(start, yy, start + random() * w * 0.6, yy - 0.3, 0.45, 0.18);
    }
  }
  function pine(x, y, h, a) {
    const top = y - h,
      slant = h * (random() - 0.5) * 0.055;
    line(x, y, x + slant, top, 0.45 + 0.018 * h, a);
    for (let i = 0; i < h * 1.25; i++) {
      const t = random() * 0.88 + 0.03;
      const w = (0.07 + random() * 0.13) * h * t ** 0.85;
      const xx = x + slant * (1 - t),
        yy = top + t * h;
      line(xx, yy, xx + (random() < 0.5 ? -w : w), yy + w * (random() * 0.65 + 0.35), 0.35 + h * 0.011, a);
    }
  }
  function ridge(points, density, trees = 0, tilt = -1) {
    const ys = [];
    let seg = 1;
    for (let x = 0; x <= 740; x++) {
      if (x > points[seg][0]) seg++;
      const [x0, y0] = points[seg - 1],
        [x1, y1] = points[seg];
      const f = (x - x0) / (x1 - x0);
      ys.push(y0 + (y1 - y0) * f + Math.sin(x * 0.21) * 0.85 + Math.sin(x * 0.59) * 0.52 + random() * 1.15);
    }
    c.globalAlpha = 1;
    c.fillStyle = paper;
    c.beginPath();
    c.moveTo(0, 150);
    ys.forEach((y, x) => c.lineTo(x, y));
    c.lineTo(741, 150);
    c.closePath();
    c.fill();
    c.globalAlpha = density;
    c.lineWidth = 0.75;
    c.strokeStyle = ink;
    c.stroke();
    c.save();
    c.clip();
    c.globalAlpha = density * 0.22;
    c.fillStyle = ink;
    c.fillRect(0, 0, 740, 150);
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
    c.restore();
    if (trees)
      for (let x = 0; x < 740; x += random() * 3 + 1)
        pine(
          x,
          ys[Math.floor(x)] + 3,
          2 + trees * (0.32 + random() * 0.68) * (0.8 + 0.3 * Math.sin(0.07 * x)),
          density
        );
    return ys;
  }
  ridge(
    [
      [0, 154],
      [173, 108],
      [202, 97],
      [268, 109],
      [320, 89],
      [352, 86],
      [389, 68],
      [409, 80],
      [422, 79],
      [450, 92],
      [477, 83],
      [515, 72],
      [553, 82],
      [609, 61],
      [740, 113],
    ],
    0.34
  );
  ridge(
    [
      [0, 156],
      [124, 134],
      [240, 101],
      [269, 92],
      [306, 101],
      [331, 100],
      [358, 109],
      [397, 103],
      [430, 92],
      [490, 111],
      [527, 96],
      [556, 82],
      [573, 84],
      [630, 61],
      [659, 70],
      [688, 64],
      [740, 76],
    ],
    0.56,
    0,
    1
  );
  ridge(
    [
      [0, 158],
      [120, 143],
      [181, 116],
      [234, 109],
      [331, 114],
      [466, 136],
      [567, 117],
      [640, 105],
      [740, 80],
    ],
    0.58,
    6
  );
  ridge(
    [
      [0, 163],
      [168, 148],
      [258, 123],
      [292, 125],
      [358, 140],
      [453, 144],
      [532, 114],
      [594, 106],
      [645, 87],
      [700, 87],
      [740, 68],
    ],
    0.79,
    10,
    1
  );
  const front = ridge(
    [
      [0, 170],
      [155, 158],
      [193, 149],
      [240, 142],
      [275, 137],
      [349, 144],
      [442, 155],
      [560, 137],
      [667, 113],
      [740, 99],
    ],
    1,
    14
  );
  for (const x of [
    195, 220, 232, 248, 252, 268, 273, 280, 300, 321, 545, 558, 573, 581, 591, 607, 627, 640, 648, 651, 657,
    667, 674, 683, 696, 702, 711, 729, 733,
  ]) {
    pine(x, front[x] + 6, (x > 600 ? 27 : 10) + random() * (x > 600 ? 55 : 29), 1);
  }
  c.fillStyle = ink;
  c.globalAlpha = 1;
  for (const [x, y, s, r] of [
    [302, 44, 0.74, -0.3],
    [328, 35, 1.06, 0.16],
    [361, 48, 0.5, 0.25],
    [285, 58, 0.47, 0.05],
    [376, 31, 0.55, -0.2],
  ]) {
    c.save();
    c.translate(x, y);
    c.rotate(r);
    c.scale(s, s);
    c.fill(new Path2D('M-9 -3 Q-4 -4 0 0 Q3 -5 9 -5 Q3 -3 0 3 Q-3 -2 -9 -3'));
    c.restore();
  }
  const mask = c.createLinearGradient(0, 0, 740, 0);
  mask.addColorStop(0, 'transparent');
  mask.addColorStop(0.11, 'transparent');
  mask.addColorStop(0.37, 'black');
  mask.addColorStop(0.91, 'black');
  mask.addColorStop(1, 'transparent');
  c.globalCompositeOperation = 'destination-in';
  c.fillStyle = mask;
  c.fillRect(0, 0, 740, 148);
  const copy = document.createElement('canvas');
  copy.width = canvas.width;
  copy.height = canvas.height;
  copy.getContext('2d').drawImage(canvas, 0, 0);
  prints.set(theme, copy);
}

const dueOptions = {
  late: 'Overdue',
  today: 'Due today',
  tomorrow: 'Tomorrow',
  week: 'Next 7 days',
  upcoming: 'Today & later',
};
const labels = {
  client: 'Client',
  status: 'Status',
  priority: 'Priority',
  type: 'Type',
  due: 'Due date',
  owner: 'Owner',
};
const columns = {
  id: 'ID',
  title: 'Job',
  client: 'Client',
  brand: 'Brand',
  type: 'Type',
  status: 'Status',
  priority: 'Priority',
  owners: 'Owners',
  due: 'Due date',
};

const options = (d) => ({
  client: d.clients.map((c) => [c.name, c.name]),
  status: Object.entries(STATUS_LABELS),
  priority: priorities.map((p) => [p, p[0].toUpperCase() + p.slice(1)]),
  type: [...new Set(d.work.map((j) => j.type))].sort().map((t) => [t, t]),
  due: Object.entries(dueOptions),
  owner: d.people.map((p) => [p.initials, p.name]),
});

const pageSize = 20;

function workView(d, s) {
  const page = s.page;
  const title = page === 'client' ? s.filters.client : sections[page];
  const base = page === 'client' ? { client: title } : groups[page] ? { group: page } : {};
  const subset = d.filter(base);
  const description =
    page === 'work'
      ? `${count(d.clients, 'client')} in the studio`
      : page === 'client'
        ? d.clientsByName.get(title).brands.join(' · ')
        : {
            shoots: 'Scripts, storyboards and shoot prep',
            posts: 'Editing, sound, colour, thumbnails and copy',
            deliveries: 'Final exports and deliveries',
          }[page] || 'Internal work';
  const choices = options(d);
  const filters = Object.entries(choices)
    .map(
      ([key, opts]) => `<label class="select ${s.filters[key] ? 'chosen' : ''}"><span>${labels[key]}</span>${icon('ChevronDown', 14)}
    <select aria-label="${labels[key]}" data-filter="${key}"><option value="">Any ${labels[key].toLowerCase()}</option>
      ${opts.map(([v, name]) => `<option value="${esc(v)}" ${s.filters[key] === v ? 'selected' : ''}>${esc(name)}</option>`).join('')}</select></label>`
    )
    .join('');
  return `<div class="workHead"><div><h1>${esc(title)}</h1><p>${count(subset)} <span>·</span> ${esc(description)}</p></div>
    <div class="switch" role="group" aria-label="Display jobs">${['table', 'cards'].map((v, i) => `<button class="square" data-layout="${v}" aria-pressed="${s.layout === v}" aria-label="${v} view" title="${v} view">${icon(i ? 'LayoutGrid' : 'List', 17)}</button>`).join('')}</div></div>
    ${
      d.work.length
        ? `<section class="panel sheet">
      <div class="toolbar"><label class="localSearch">${icon('Search')}<input type="search" id="query" aria-label="Search jobs" placeholder="Search jobs or ID…" value="${esc(s.filters.q || '')}"></label>
        <button data-act="filters" aria-expanded="${s.expand}" aria-controls="filters" class="btn filterBtn">${icon('SlidersHorizontal')} Filters</button>
        <div id="filters" class="${s.expand ? 'expanded' : ''}">${filters}</div>
      </div><div id="results">${results(d, s)}</div></section>`
        : `<div class="panel">${empty('No work yet', 'The studio has no jobs. Once there are records, they will appear here.', link('Overview', 'home'))}</div>`
    }`;
}

function chips(f, d) {
  const choices = options(d);
  return Object.entries(f)
    .filter(([, v]) => v)
    .map(([k, v]) => {
      const label =
        k === 'q'
          ? `“${v}”`
          : k === 'focus'
            ? 'Needs attention'
            : k === 'open'
              ? 'Open jobs'
              : k === 'group'
                ? sections[v]
                : choices[k]?.find(([id]) => id === v)?.[1] || v;
      return `<button class="chip" data-remove="${k}" aria-label="Remove ${esc(label)} filter"><span class="cut">${esc(label)}</span>${icon('X', 13)}</button>`;
    })
    .join('');
}

function sorted(d, s) {
  const jobs = d.filter(s.filters);
  const key = s.sort;
  const compare =
    { attention: d.triage, priority: byPriority, due: byDate }[key] ||
    ((a, b) => String(a[key]).localeCompare(String(b[key]), 'en', { numeric: true }));
  return jobs.sort((a, b) => s.dir * compare(a, b));
}

function table(d, s, rows) {
  const headings = Object.entries(columns)
    .map(
      ([k, label]) =>
        `<th scope="col" class="col-${k}" aria-sort="${s.sort === k ? (s.dir === 1 ? 'ascending' : 'descending') : 'none'}"><button data-sort="${k}">${label}${icon(s.sort !== k ? 'ArrowUpDown' : s.dir === 1 ? 'ArrowUp' : 'ArrowDown', 12)}</button></th>`
    )
    .join('');
  return `<div class="scroll" role="region" tabindex="0" aria-label="Scrollable jobs">
    <table><thead><tr>${headings}</tr></thead><tbody>${rows
      .map(
        (j) => `<tr class="${j.status === 'done' ? 'complete' : ''}" data-job="${esc(j.id)}">
      <td class="id">${esc(j.id)}</td>
      <td><button class="jobTitle cut" data-tip="${esc(j.title)}" aria-label="Open ${esc(j.id + ' ' + j.title)}">${esc(j.title)}</button></td>
      <td title="${esc(j.client)}">${clientName(j, d)}</td>
      <td class="cut" title="${esc(j.brand)}">${esc(j.brand)}</td>
      <td class="cut" title="${esc(j.type)}">${esc(j.type)}</td>
      <td>${status(j.status)}</td><td>${priority(j.priority)}</td><td>${owners(j, d)}</td><td>${due(j)}</td>
      </tr>`
      )
      .join('')}</tbody></table></div>`;
}

function cards(d, rows) {
  return `<div class="cards">${rows
    .map(
      (j) => `<button data-job="${esc(j.id)}" class="jobCard ${j.status === 'done' ? 'complete' : ''}">
    <span><span class="id">${esc(j.id)}</span>${status(j.status)}</span>
    <strong>${esc(j.title)}</strong>${clientName(j, d)}
    <span class="secondary">${esc(j.brand)} · ${esc(j.type)}</span>
    <span>${priority(j.priority)}${owners(j, d)}${due(j, true)}</span>
    </button>`
    )
    .join('')}</div>`;
}

function results(d, s) {
  const list = sorted(d, s),
    start = s.index * pageSize;
  const rows = list.slice(start, start + pageSize);
  const active = chips(s.filters, d);
  const group = s.filters.group;
  const noGroup = group && !d.filter({ group }).length;
  const noClient = s.page === 'client' && !d.filter({ client: s.filters.client }).length;
  const showCards = s.layout === 'cards' || s.phone;
  return `<div class="filtersLine">
    <strong role="status">${count(list, 'result')}</strong>${active}${active ? '<button class="reset" data-act="reset">Clear filters</button>' : ''}
    ${
      list.length
        ? `<label class="sort">Sort by
      <select aria-label="Sort jobs">${Object.entries({ attention: 'Attention', ...columns })
        .map(([key, name]) =>
          [1, -1]
            .map(
              (dir) =>
                `<option value="${key},${dir}" ${s.sort === key && s.dir === dir ? 'selected' : ''}>${name} ${dir === 1 ? '↑' : '↓'}</option>`
            )
            .join('')
        )
        .join('')}</select></label>`
        : ''
    }</div>
    ${
      !rows.length
        ? noGroup || noClient
          ? empty(
              `No ${noGroup ? sections[group].toLowerCase() : s.filters.client} jobs`,
              'There are no jobs in this section. Clear filters to see all work.',
              '<button class="btn primary" data-act="reset">Clear filters</button>'
            )
          : empty(
              'No matching jobs',
              'Try a different search or clear the filters to see all jobs.',
              '<button class="btn primary" data-act="reset">Clear filters</button>',
              'Search'
            )
        : `${showCards ? cards(d, rows) : table(d, s, rows)}<footer class="panelFoot">
      <span>${start + 1}–${start + rows.length} of ${count(list)}</span>
      <span class="pager">Page ${s.index + 1} of ${Math.ceil(list.length / pageSize)} ${chevrons('prev', 'next', !start, start + pageSize >= list.length, 'page')}</span></footer>`
    }`;
}

const $ = (selector) => document.querySelector(selector);
const root = document.documentElement,
  dialog = $('#dialog'),
  menu = $('#menu'),
  tip = $('#tip');
const phone = matchMedia('(max-width: 700px)'),
  tablet = matchMedia('(max-width: 1040px)');

function read(key) {
  try {
    return localStorage.getItem('wyrd.' + key);
  } catch {
    return null;
  }
}
function save(key, value) {
  try {
    localStorage.setItem('wyrd.' + key, value);
  } catch {}
}

const s = {
  page: 'overview',
  filters: {},
  sort: 'id',
  dir: 1,
  index: 0,
  layout: 'table',
  expand: false,
  tab: 'all',
  batch: 0,
  day: 0,
  dark: root.dataset.theme === 'dark',
  phone: phone.matches,
  collapsed: tablet.matches || read('collapsed') === 'true',
};
let d, profile, trigger, returnFocus;

function closeMenu(focus = false) {
  menu.hidden = true;
  if (trigger) {
    trigger.setAttribute('aria-expanded', 'false');
    if (focus) trigger.focus();
    trigger = null;
  }
}
function close() {
  closeMenu();
  tip.hidden = true;
  if (dialog.open) dialog.close();
}
function modal(kind, html) {
  closeMenu();
  tip.hidden = true;
  if (!dialog.open) returnFocus = document.activeElement;
  dialog.className = kind;
  dialog.innerHTML = html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  (dialog.querySelector('input') || dialog.querySelector('[data-act="close"]'))?.focus({
    preventScroll: true,
  });
}

dialog.addEventListener('close', () => {
  if (!dialog.open) {
    dialog.innerHTML = '';
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  }
});
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) {
    const box = dialog.getBoundingClientRect();
    if (e.clientX < box.x || e.clientX > box.right || e.clientY < box.y || e.clientY > box.bottom) close();
  }
});

function sheet(title, html, kind = 'drawer') {
  modal(kind, `<header class="modalHead"><h2 id="dialog-title">${title}</h2>${closeBtn}</header>${html}`);
}

function toggleMenu(btn, type) {
  if (trigger === btn) return closeMenu(true);
  if (dialog.open) dialog.close();
  closeMenu();
  trigger = btn;
  trigger.setAttribute('aria-expanded', 'true');
  menu.innerHTML = popup(type, d, s, profile);
  menu.hidden = false;
  const r = btn.getBoundingClientRect();
  menu.style.left = Math.max(10, Math.min(r.left, innerWidth - menu.offsetWidth - 14)) + 'px';
  menu.style.top = r.bottom + 8 + 'px';
  menu.querySelector('button')?.focus();
}

function paint() {
  root.classList.toggle('collapsed', s.collapsed);
  $('#side').innerHTML = sidebar(d, s);
  $('#top').innerHTML = header(d, s, profile);
  $('#main').innerHTML = s.page === 'overview' ? overview(d, s, profile) : workView(d, s);
  landscape($('#landscape'), s.dark);
  document.title = `${sections[s.page] || s.filters.client} · Wyrd`;
}

function route(replace = false) {
  // Keep search state in the fragment so a static host needs no routing rules.
  const params = new URLSearchParams(s.filters);
  if (s.sort !== 'id' || s.dir !== 1) params.set('order', s.sort + ',' + s.dir);
  if (s.index) params.set('page', s.index + 1);
  if (s.layout !== 'table' && s.page !== 'overview') params.set('view', s.layout);
  const hash = '#' + s.page + (params.size ? '?' + params : '');
  if (location.hash !== hash) {
    try {
      history[replace ? 'replaceState' : 'pushState'](null, '', hash);
    } catch {}
  }
}

function restore() {
  close();
  const [page, query] = location.hash.slice(1).split(/\?(.*)/);
  const params = new URLSearchParams(query);
  s.page = Object.hasOwn(sections, page) || page === 'client' ? page : 'overview';
  const [key, dir] = (params.get('order') || 'id,1').split(',');
  s.sort = Object.hasOwn(columns, key) || key === 'attention' ? key : 'id';
  s.dir = dir === '-1' ? -1 : 1;
  s.layout = params.get('view') === 'cards' ? 'cards' : 'table';
  s.filters = {};
  for (const k of ['q', 'client', 'status', 'type', 'priority', 'owner', 'due', 'focus', 'open']) {
    if (params.get(k)) s.filters[k] = params.get(k);
  }
  if (Object.hasOwn(groups, s.page)) s.filters.group = s.page;
  if (s.page === 'client' && !d.clientsByName.has(s.filters.client)) s.page = 'work';
  s.index = Math.max(
    0,
    Math.min(Math.ceil(d.filter(s.filters).length / pageSize) - 1, Math.floor(+params.get('page') || 1) - 1)
  );
  paint();
  window.scrollTo(0, 0);
}

function go(page = 'work', filters = {}, sort = 'id') {
  close();
  if (groups[page]) filters.group = page;
  Object.assign(s, { page, filters: { ...filters }, sort, dir: 1, index: 0, expand: false });
  route();
  paint();
  window.scrollTo(0, 0);
  $('#main').focus({ preventScroll: true });
}

function refresh(target, html, query) {
  tip.hidden = true;
  $(target).innerHTML = html;
  if (query) $(target)?.querySelector(query)?.focus({ preventScroll: true });
}

function updateFilter(k, v) {
  const before = window.scrollY;
  if (v) s.filters[k] = v;
  else delete s.filters[k];
  s.index = 0;
  if ((!s.filters.group && groups[s.page]) || (s.page === 'client' && !s.filters.client)) s.page = 'work';
  route(true);
  if (k === 'q' && document.activeElement === $('#query')) refresh('#results', results(d, s));
  else {
    paint();
    window.scrollTo(0, before);
    ($('#filters select[data-filter="' + k + '"]') || $('#query'))?.focus({ preventScroll: true });
  }
}

function changeSort(key, dir) {
  s.sort = key;
  s.dir = dir;
  s.index = 0;
  route(true);
  const old = $('.scroll')?.scrollLeft || 0;
  refresh('#results', results(d, s), '.sort select');
  if ($('.scroll')) $('.scroll').scrollLeft = old;
}

function search() {
  modal(
    'finder',
    `<h2 class="sr" id="dialog-title">Search workspace</h2><div class="globalSearch">${icon('Search', 19)}
    <input type="search" id="global" aria-label="Search workspace" placeholder="Search jobs, clients, people or IDs…">${closeBtn}</div>
    <div id="matches">${searchResults(d, '')}</div>`
  );
}

function showQueue(action) {
  refresh(
    '#attention',
    attention(d, s),
    '[data-act="' + action + '"]:not(:disabled),[data-tab="' + action + '"]'
  );
}

function act(name, btn) {
  switch (name) {
    case 'close':
      close();
      break;
    case 'home':
      go('overview');
      break;
    case 'reset':
    case 'all':
      go();
      break;
    case 'retry':
      location.reload();
      break;
    case 'mobile':
      modal('mobileSide', `<h2 class="sr" id="dialog-title">Navigation</h2>${sidebar(d, s, true)}`);
      break;
    case 'theme':
      s.dark = !s.dark;
      root.dataset.theme = s.dark ? 'dark' : 'light';
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', s.dark ? '#151613' : '#f7f6f1');
      save('theme', root.dataset.theme);
      $('#top').innerHTML = header(d, s, profile);
      $('[data-act="theme"]').focus({ preventScroll: true });
      landscape($('#landscape'), s.dark);
      break;
    case 'collapse':
      s.collapsed = !s.collapsed;
      save('collapsed', s.collapsed);
      root.classList.toggle('collapsed', s.collapsed);
      $('#side').innerHTML = sidebar(d, s);
      $('#side .fold').focus({ preventScroll: true });
      break;
    case 'workspace':
    case 'profile':
      if (!profile)
        sheet(
          'Studio workspace',
          empty('No team members', 'No profiles are available yet.', link('All work', 'all'))
        );
      else toggleMenu(btn, name);
      break;
    case 'team':
      sheet('Studio team', `<div class="people">${d.people.map((p) => personRow(d, p)).join('')}</div>`);
      break;
    case 'switch':
      sheet('Switch profile', profiles(d, profile));
      break;
    case 'keys':
      sheet('Keyboard shortcuts', shortcuts, 'center');
      break;
    case 'alerts':
      sheet(
        'Work alerts',
        `<div class="alerts">${d.queue.length ? d.queue.map((j) => item(j, d)).join('') : empty('All clear', 'No active alerts.')} </div>`
      );
      break;
    case 'search':
      search();
      break;
    case 'clearSearch':
      $('#global').value = '';
      $('#global').focus();
      $('#matches').innerHTML = searchResults(d, '');
      break;
    case 'results': {
      const q = $('#global').value.trim();
      go('work', q ? { q } : {});
      break;
    }
    case 'today':
      go('work', { due: 'today' }, 'due');
      break;
    case 'upcoming':
      go('work', { due: 'upcoming' }, 'due');
      break;
    case 'queue':
      go('work', { focus: '1', ...queueTabs[s.tab][1] }, 'attention');
      break;
    case 'workload':
      sheet('Client workload', breakdown(d));
      break;
    case 'qNext':
    case 'qPrev':
      s.batch += name === 'qNext' ? 1 : -1;
      showQueue(name);
      break;
    case 'wNext':
    case 'wPrev': {
      const start = s.day - (s.day % 7) + (name === 'wNext' ? 7 : -7);
      s.day = d.upcoming.find((j) => j.days >= start && j.days < start + 7)?.days ?? start;
      refresh('#deadlines', deadlines(d, s), '[data-day="' + s.day + '"]');
      break;
    }
    case 'filters':
      s.expand = !s.expand;
      btn.setAttribute('aria-expanded', s.expand);
      $('#filters').classList.toggle('expanded', s.expand);
      break;
    case 'prev':
    case 'next':
      s.index += name === 'next' ? 1 : -1;
      route(true);
      refresh('#results', results(d, s), '.jobTitle,.jobCard');
      $('.sheet').scrollIntoView({ block: 'start' });
      break;
  }
}

function click(e) {
  const el = e.target.closest('button,[data-job]');
  if (!menu.contains(e.target) && el !== trigger) closeMenu();
  if (!el || el.disabled) return;
  tip.hidden = true;
  const a = el.dataset,
    job = el.closest('[data-job]');
  if (job) return modal('drawer', details(d.byId.get(job.dataset.job), d));
  if (a.act) return act(a.act, el);
  if (a.page) return go(a.page);
  if (a.client != null) return go('client', { client: d.clients[+a.client].name });
  if (a.owner) return go('work', { owner: a.owner }, 'due');
  if (a.user) {
    profile = d.directory.get(a.user);
    save('profile', a.user);
    close();
    paint();
    return;
  }
  if (a.metric != null) return go('work', { ...metrics[a.metric][2] }, a.metric === '2' ? 'due' : 'id');
  if (a.tab) {
    s.tab = a.tab;
    s.batch = 0;
    showQueue(a.tab);
    return;
  }
  if (a.day != null) {
    s.day = +a.day;
    refresh('#deadlines', deadlines(d, s), '[data-day="' + a.day + '"]');
    return;
  }
  if (a.remove) return updateFilter(a.remove, '');
  if (a.layout) {
    s.layout = a.layout;
    route(true);
    paint();
    $('[data-layout="' + s.layout + '"]').focus({ preventScroll: true });
    return;
  }
  if (a.sort) {
    changeSort(a.sort, s.sort === a.sort ? -s.dir : 1);
    $('[data-sort="' + a.sort + '"]').focus({ preventScroll: true });
  }
}

function keys(e) {
  if (!menu.hidden && e.key === 'Escape') {
    closeMenu(true);
    return;
  }
  if (dialog.open) {
    if (e.target.id === 'global' && e.key === 'Enter') act('results');
    return;
  }
  if (e.target.matches('input,select,textarea')) return;
  if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || e.key === '/') {
    e.preventDefault();
    search();
  }
  if (e.key === '?') act('keys');
  if (e.key === '[') act(phone.matches ? 'mobile' : 'collapse');
}

function tooltip(e) {
  const n = e.target.closest('[data-tip],.collapsed #side [data-hint]');
  tip.hidden = true;
  if (!n || dialog.open || !menu.hidden || phone.matches) return;
  tip.textContent = n.dataset.tip || n.dataset.hint;
  tip.hidden = false;
  const r = n.getBoundingClientRect();
  const x = n.dataset.hint ? r.right + 12 : r.left;
  tip.style.left = Math.max(6, Math.min(x, innerWidth - tip.offsetWidth - 8)) + 'px';
  tip.style.top = Math.max(6, n.dataset.hint ? r.top : r.top - tip.offsetHeight - 5) + 'px';
}

function listen() {
  document.addEventListener('click', click);
  window.addEventListener('hashchange', restore);
  document.addEventListener('keydown', keys);
  document.addEventListener('input', (e) => {
    if (e.target.id === 'global') $('#matches').innerHTML = searchResults(d, e.target.value.trim());
    if (e.target.id === 'query') updateFilter('q', e.target.value);
  });
  document.addEventListener('change', (e) => {
    if (e.target.dataset.filter) updateFilter(e.target.dataset.filter, e.target.value);
    if (e.target.matches('.sort select')) {
      const [k, dir] = e.target.value.split(',');
      changeSort(k, +dir);
    }
  });
  document.addEventListener('pointerover', tooltip);
  document.addEventListener('focusin', (e) => {
    if (trigger && e.target !== trigger && !menu.contains(e.target)) closeMenu();
    if (e.target.matches(':focus-visible')) tooltip(e);
  });
  document.addEventListener('focusout', () => (tip.hidden = true));
  window.addEventListener('scroll', () => (tip.hidden = true), true);
  window.addEventListener('resize', () => {
    tip.hidden = true;
    closeMenu();
  });
  tablet.addEventListener('change', () => {
    s.collapsed = tablet.matches || read('collapsed') === 'true';
    paint();
  });
  phone.addEventListener('change', () => {
    s.phone = phone.matches;
    if (dialog.className === 'mobileSide') close();
    paint();
  });
}

async function load(file) {
  const res = await fetch(`data/${file}.json`);
  if (!res.ok) throw new Error(`Failed to load ${file}.json (${res.status})`);
  return res.json();
}

async function main() {
  try {
    const [jobs, directory] = await Promise.all([load('work-items'), load('people-and-clients')]);
    d = makeStudio(jobs, directory);
    profile = d.directory.get(read('profile')) || d.people[0];
    restore();
    listen();
  } catch (error) {
    console.error(error);
    $('#main').innerHTML = empty(
      'Couldn’t load the workspace',
      'Check the connection and try again.',
      '<button class="btn primary" onclick="location.reload()">Try again</button>',
      'CircleAlert'
    );
  }
}

main();
