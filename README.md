# Wyrd — Unified Business Workspace (Five Apps, One Home)

A unified **HTML5, CSS3, and Vanilla ES6+ JavaScript** business management application bringing **Projects**, **Clients**, **Finance**, **Hiring**, and **Sales** together inside a single cohesive workspace with zero frameworks or build tools.

## Setup Instructions

Because the application uses native ES modules (`<script type="module" src="js/app.js">`), serve the repository root over any local static HTTP server:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser. No `npm install` or build step is required.

## Architecture & Project Structure

- [index.html](index.html) — Application entry shell and pre-render theme hydration (`wyrd.theme`).
- `css/`
  - [fonts.css](css/fonts.css) — Embedded `Geist` (sans) and `Editorial` (serif) `@font-face` definitions.
  - [styles.css](css/styles.css) — Light/dark design tokens, typography, sidebar/topbar shell, welcome canvas hero, and module layouts.
  - [components.css](css/components.css) — Shared UI component styles (`Button`, `Input`/`Select`/`Textarea`, `Card`, `StatusTag`, `Tabs`, `Table`/`TableRow`, `EmptyState`, `Alert`, `ProgressBar`, `Panel`).
  - [responsive.css](css/responsive.css) — Breakpoints for desktop (`1440px`), laptop (`1280px`), tablet (`768px`), and mobile (`390px` / `360px`), including the mobile drawer.
- `js/`
  - [app.js](js/app.js) — Render loop, central delegated DOM event handling, keyboard shortcuts (`⌘K`/`/`, `[`, `Escape`), and 30-second countdown refresh on Home.
  - [data.js](js/data.js) — Relational sample datasets, currency/date/countdown formatters, and semantic status metadata.
  - [store.js](js/store.js) — Reactive state store, hash router (`#/home`, `#/projects`, `#/clients`, `#/clients/:id`, `#/finance`, `#/hiring`, `#/sales`), and cross-module mutations.
  - [navigation.js](js/navigation.js) — Persistent collapsible sidebar, topbar breadcrumb, theme & alert triggers, mobile drawer, and global search modal.
  - [theme.js](js/theme.js) — Light/dark theme persistence via `localStorage` (`wyrd.theme`).
  - [ui.js](js/ui.js) & [icons.js](js/icons.js) — Reusable shared component renderers and inline SVG icon library.
  - [home.js](js/home.js), [projects.js](js/projects.js), [clients.js](js/clients.js), [finance.js](js/finance.js), [hiring.js](js/hiring.js), [sales.js](js/sales.js) — Dedicated views and detail panels for Home and all five business applications.

*(Note: `data/` and `docs/` remain from Part 1 as archival reference assets and are not loaded by Part 2.)*

## Five Applications

1. **Projects (`js/projects.js`)** — Tracks active and completed client workstreams, priorities, deadlines, owners, milestone progress bars, search/status/client filters, and an interactive milestone drawer linked to clients and invoices.
2. **Clients (`js/clients.js`)** — CRM directory with search, status filter, and "Needs reply" filtering, plus a dedicated **Client Detail Page** connected to projects, invoices, deals, and communication history.
3. **Finance (`js/finance.js`)** — Tracks collected revenue, outstanding/overdue balances, a 6-month invoiced vs. collected comparison chart, recent ledger transactions, invoice tabs (`All`, `Overdue`, `Pending`, `Paid`), payment reminders, and live "Mark paid" settlement.
4. **Hiring (`js/hiring.js`)** — Candidate pipeline across all 7 stages (`Applied`, `Screening`, `Interview`, `Assessment`, `Offer`, `Hired`, `Rejected`), open position filters, candidate detail drawer, stage updates, and interview booking synced to Home's schedule.
5. **Sales (`js/sales.js`)** — CRM pipeline with KPIs, toggleable **Pipeline Board** and **Table View** across all 6 stages (`New Lead` → `Lost`), follow-up filter, and deal drawer for moving stages and logging next steps.

## Shared Design System

All five modules render through shared primitives in [js/ui.js](js/ui.js) and [css/components.css](css/components.css):

- `renderButton` (Button — primary `#f5c400`, secondary, ghost, danger)
- `renderInput` / `renderSelect` / `renderTextarea` (Input controls with clear button and focus ring)
- `renderTable` / `renderTableRow` (Table row with keyboard and hover states)
- `renderStatusTag` (Status tag with semantic tone dot)
- `renderCard` (Card surface with header/subtitle/action slots)
- `renderTabs` (Underline and segmented interactive tabs)
- `renderEmptyState` (Empty state with reset/recovery action)
- `renderAlert` (Contextual banner for urgent calls, overdue invoices, and at-risk items)

## Design Decisions

- **Pure HTML5, CSS3, and ES6+ Modules**: Zero runtime or build dependencies keep the codebase transparent, immediately runnable via a static file server, and free of framework boilerplate.
- **Centralized Store + Targeted DOM Updates**: Mutations in [js/store.js](js/store.js) update cross-module views immediately (e.g., marking an invoice paid removes it from Home's urgent priorities; booking a client call adds it to Home's schedule), while search input typing updates only `[data-region="module-results"]` so inputs retain focus without cursor jumps.
- **Wyrd Visual Language**: Warm paper (`#f7f6f1` / `#efeee5`) and deep olive-charcoal dark surfaces (`#151613` / `#1c1d19`), Editorial serif display headings paired with Geist body copy, tabular numerals, and restrained `#f5c400` accents keep attention on actionable hierarchy rather than decorative charts.

## How the Unified Home Improves Workflow

Instead of opening five separate apps every morning, **Home** answers *"What needs my attention today?"* in one screen:

- **Top Banner & Dynamic 10-Minute Call Alert**: Anchors `evt-1` to `Date.now() + 10 min`, displaying the exact clock time, live countdown (`In 10 min`), client/contact (`Meridian Health · Elena Vance`), meeting purpose, channel, and a direct **Prepare brief** button to jump to the client profile.
- **Today's Priorities Feed**: Aggregates and urgency-ranks today's scheduled calls, overdue invoices, at-risk/in-review projects, clients awaiting a reply, today's candidate interviews/assessments, and sales follow-ups, filterable by source module.
- **Upcoming Schedule, Business Overview & Recent Activity**: Combines scheduled calls/interviews with cross-app progress gauges and live activity logs.

## How the Client Last-Message Requirement Is Satisfied

On the Client Detail Page (`#/clients/<clientId>`), the **first visible viewport** uses a two-column `.client-hero` layout so the user never needs to scroll or open a sub-tab to read what the client last said:

- Left prominent `.last-message-panel` renders **"Last message from client"** with the full quoted message, sender name/role, timestamp, communication channel tag (`Email`, `Slack`, `Call`, `Video Meet`), and immediate **Send reply** and **Book call** actions.
- Right summary card displays company metadata, contact details, relationship status, and associated projects within the same initial viewport, while the full communication timeline, linked invoices, and sales opportunities sit directly below.

## AI Tools Used

An AI coding assistant was used during this project for architecture planning, implementing the vanilla HTML/CSS/JS modules and shared UI primitives, migrating styling tokens to the Wyrd design system, and running automated syntax, module smoke, and headless browser QA checks alongside manual code inspection.
