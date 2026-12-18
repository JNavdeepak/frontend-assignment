import { icon } from './icons.js';

export function esc(value) {
  return String(value ?? '').replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])
  );
}

// 1. Button
export function renderButton({
  label = '',
  variant = 'secondary',
  size = 'md',
  iconLeft = '',
  iconRight = '',
  type = 'button',
  className = '',
  attrs = '',
}) {
  return `<button type="${type}" class="ui-btn ui-btn--${variant} ui-btn--${size} ${className}" ${attrs}>${iconLeft}${
    label ? `<span>${esc(label)}</span>` : ''
  }${iconRight}</button>`;
}

// 2. Input / Select / Textarea
export function renderInput({
  id = '',
  label = '',
  type = 'text',
  value = '',
  placeholder = '',
  iconLeft = '',
  clearAction = '',
  attrs = '',
  required = false,
}) {
  const hasVal = String(value).length > 0;
  const hasClear = Boolean(clearAction);
  const inputClasses = [
    'ui-input',
    iconLeft ? 'ui-input--with-icon' : '',
    hasClear ? 'ui-input--with-clear' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return `
    <div class="ui-field">
      ${label ? `<label class="ui-field__label" ${id ? `for="${esc(id)}"` : ''}>${esc(label)}</label>` : ''}
      <div class="ui-input-wrap">
        ${iconLeft ? `<span class="ui-input-wrap__icon">${iconLeft}</span>` : ''}
        <input
          ${id ? `id="${esc(id)}"` : ''}
          type="${esc(type)}"
          class="${inputClasses}"
          value="${esc(value)}"
          ${placeholder ? `placeholder="${esc(placeholder)}"` : ''}
          ${required ? 'required' : ''}
          ${attrs}
        />
        ${
          hasClear
            ? `<button type="button" class="ui-input-clear" data-action="${esc(clearAction)}" aria-label="Clear input"${
                hasVal ? '' : ' hidden'
              }>${icon('x', 13)}</button>`
            : ''
        }
      </div>
    </div>
  `;
}

export function renderSelect({ id = '', label = '', options = [], value = '', ariaLabel = '', attrs = '' }) {
  return `
    <div class="ui-field">
      ${label ? `<label class="ui-field__label" ${id ? `for="${esc(id)}"` : ''}>${esc(label)}</label>` : ''}
      <select ${id ? `id="${esc(id)}"` : ''} class="ui-select" ${ariaLabel ? `aria-label="${esc(ariaLabel)}"` : ''} ${attrs}>
        ${options
          .map(
            (opt) =>
              `<option value="${esc(opt.value)}" ${opt.value === value ? 'selected' : ''}>${esc(opt.label)}</option>`
          )
          .join('')}
      </select>
    </div>
  `;
}

export function renderTextarea({ id = '', label = '', value = '', placeholder = '', required = false, attrs = '' }) {
  return `
    <div class="ui-field">
      ${label ? `<label class="ui-field__label" ${id ? `for="${esc(id)}"` : ''}>${esc(label)}</label>` : ''}
      <textarea
        ${id ? `id="${esc(id)}"` : ''}
        class="ui-textarea"
        ${placeholder ? `placeholder="${esc(placeholder)}"` : ''}
        ${required ? 'required' : ''}
        ${attrs}
      >${esc(value)}</textarea>
    </div>
  `;
}

// 3. StatusTag
export function renderStatusTag({ label, tone = 'neutral', dot = true }) {
  return `<span class="ui-tag ui-tag--${tone}">${dot ? '<span class="ui-tag__dot" aria-hidden="true"></span>' : ''}<span>${esc(
    label
  )}</span></span>`;
}

// 4. Card
export function renderCard({ title = '', subtitle = '', action = '', headerExtra = '', body = '', flush = false, className = '' }) {
  return `
    <div class="ui-card ${className}">
      ${
        title
          ? `<div class="ui-card__header">
              <div>
                <div class="ui-card__title">${title}</div>
                ${subtitle ? `<div class="ui-card__subtitle">${subtitle}</div>` : ''}
              </div>
              ${action ? `<div>${action}</div>` : ''}
            </div>`
          : ''
      }
      ${headerExtra}
      <div class="ui-card__body ${flush ? 'ui-card__body--flush' : ''}">${body}</div>
    </div>
  `;
}

// 5. Tabs
export function renderTabs({ items = [], value = '', variant = 'underline', ariaLabel = 'Tabs', actionName = 'set-tab', extraAttrs = '' }) {
  return `
    <div class="ui-tabs ui-tabs--${variant}" role="tablist" aria-label="${esc(ariaLabel)}">
      ${items
        .map((item) => {
          const active = item.id === value;
          return `
            <button
              type="button"
              role="tab"
              aria-selected="${active ? 'true' : 'false'}"
              class="ui-tab ${active ? 'ui-tab--active' : ''}"
              data-action="${esc(actionName)}"
              data-value="${esc(item.id)}"
              ${extraAttrs}
            >
              ${item.icon || ''}
              <span>${esc(item.label)}</span>
              ${typeof item.count === 'number' ? `<span class="ui-tab__count">${item.count}</span>` : ''}
            </button>
          `;
        })
        .join('')}
    </div>
  `;
}

// 6. Table & TableRow
export function renderTable({ headers = [], rowsHtml = '' }) {
  return `
    <div class="ui-table-scroll">
      <table class="ui-table">
        <thead>
          <tr>${headers.map((h) => `<th${h.style ? ` style="${h.style}"` : ''}>${h.label}</th>`).join('')}</tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
}

export function renderTableRow({ cells = [], clickable = false, selected = false, attrs = '' }) {
  const classes = [
    'ui-table-row',
    clickable ? 'ui-table-row--clickable' : '',
    selected ? 'ui-table-row--selected' : '',
  ]
    .filter(Boolean)
    .join(' ');
  return `<tr class="${classes}" ${clickable ? 'tabindex="0"' : ''} ${attrs}>${cells.join('')}</tr>`;
}

// 7. EmptyState
export function renderEmptyState({ iconName = 'inbox', title, description, action = '' }) {
  return `
    <div class="ui-empty">
      <div class="ui-empty__icon" aria-hidden="true">${icon(iconName, 18)}</div>
      <div class="ui-empty__title">${esc(title)}</div>
      <div class="ui-empty__desc">${esc(description)}</div>
      ${action ? `<div>${action}</div>` : ''}
    </div>
  `;
}

// 8. Alert
export function renderAlert({ variant = 'info', iconName = '', title, description = '', actions = '' }) {
  const defaultIcon = {
    info: 'info',
    warning: 'alertTriangle',
    danger: 'alertCircle',
    success: 'checkCircle2',
  }[variant];
  return `
    <div class="ui-alert ui-alert--${variant}" role="status">
      <div class="ui-alert__main">
        <span class="ui-alert__icon" aria-hidden="true">${icon(iconName || defaultIcon, 16)}</span>
        <div>
          <div class="ui-alert__title">${title}</div>
          ${description ? `<div class="ui-alert__body">${description}</div>` : ''}
        </div>
      </div>
      ${actions ? `<div class="ui-alert__actions">${actions}</div>` : ''}
    </div>
  `;
}

export function renderProgressBar({ value, tone = 'accent', showLabel = true }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const toneClass = tone === 'accent' ? '' : `ui-progress__fill--${tone}`;
  return `
    <div class="ui-progress">
      <div class="ui-progress__track" aria-hidden="true">
        <div class="ui-progress__fill ${toneClass}" style="width: ${clamped}%"></div>
      </div>
      ${showLabel ? `<span class="tabular-nums ui-progress__label">${clamped}%</span>` : ''}
    </div>
  `;
}

export function renderPriorityPill(priority) {
  const glyph = priority === 'urgent' ? '<b aria-hidden="true">!</b>' : '<i aria-hidden="true"></i>';
  return `<span class="priority-pill ${esc(priority)}">${glyph}<span>${esc(priority)}</span></span>`;
}

export function renderRadialMeter(ratio = 0.5) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const lit = Math.round(36 * clamped);
  const segments = Array.from(
    { length: 36 },
    (_, i) =>
      `<path stroke="${i < lit ? 'currentColor' : 'var(--track)'}" d="M22 1v6" transform="rotate(${
        i * 10
      } 22 22)"/>`
  ).join('');
  return `<svg viewBox="0 0 44 44" stroke-width="2.1" aria-hidden="true" class="meter">${segments}</svg>`;
}

export function renderPanel({ open, mode = 'drawer', title, subtitle = '', body = '', footer = '', closeAction = 'close-panel' }) {
  if (!open) return '';
  return `
    <div class="ui-backdrop ${mode === 'drawer' ? 'ui-backdrop--drawer' : ''}" data-backdrop-close="${esc(closeAction)}">
      <div class="${mode === 'drawer' ? 'ui-drawer' : 'ui-modal'}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="ui-panel__head">
          <div>
            <h2 class="ui-panel__title">${esc(title)}</h2>
            ${subtitle ? `<p class="ui-panel__subtitle">${esc(subtitle)}</p>` : ''}
          </div>
          ${renderButton({
            variant: 'ghost',
            size: 'sm',
            iconLeft: icon('x', 16),
            attrs: `data-action="${esc(closeAction)}" aria-label="Close panel"`,
          })}
        </div>
        <div class="ui-panel__body">${body}</div>
        ${footer ? `<div class="ui-panel__foot">${footer}</div>` : ''}
      </div>
    </div>
  `;
}
