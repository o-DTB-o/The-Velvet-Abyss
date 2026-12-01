const $ = (selector, scope = document) => scope.querySelector(selector);
const main = $('#main');
const editor = $('#editor');
const search = $('#search');
const form = $('#entry-form');
const fields = form.elements;
const areas = ['Game logic', 'Screen design', 'Slot animation', 'Mini-game balance', 'Shop & mobile'];
const sections = {
  priority: 'Current priorities', pending: 'Pending changes', backlog: 'Backlog',
  constraint: 'Known constraints', test: 'Test results', decision: 'Decision log', reference: 'Screenshots & notes',
};
const lanes = [
  ['priority', 'target'], ['pending', 'clock'], ['backlog', 'stack'],
];
const navGroups = [
  ['Development', [['overview', 'Overview', 'grid'], ['queue', 'Review queue', 'stack'], ['workstreams', 'Workstreams', 'sliders'], ['screens', 'Screen tracker', 'grid'], ['references', 'Screenshots & notes', 'image']]],
  ['Build & validation', [['build', 'Play game', 'play'], ['tests', 'Test results', 'test'], ['constraints', 'Constraints', 'shield'], ['decisions', 'Decision log', 'book']]],
];
const routes = new Map(navGroups.flatMap(([, items]) => items.map(item => [item[0], item[1]])));
const routeSections = { tests: 'test', constraints: 'constraint', decisions: 'decision', references: 'reference' };
const routeDetails = {
  tests: ['Test results', 'Log what you tested, on which build and viewport, and what happened.'],
  constraints: ['Known constraints', 'Record the boundaries each candidate needs to respect.'],
  decisions: ['Decision log', 'Record what was decided, why, and which build the decision applies to.'],
};
const icons = {
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1"/>',
  stack: '<path d="m3 8 9-4 9 4-9 4-9-4Zm0 4 9 4 9-4M3 16l9 4 9-4"/>',
  sliders: '<path d="M5 4v16M12 4v16M19 4v16"/><path fill="#201b30" d="M3 7h4v4H3zM10 13h4v4h-4zM17 8h4v4h-4z"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m3 16 5-5 4 4 3-3 6 6"/><circle cx="16.5" cy="8.5" r="1"/>',
  play: '<path d="m8 5 12 7-12 7V5Z"/>',
  test: '<path d="M8 3h8m-6 0v7l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3m-6 13h8"/>',
  shield: '<path d="m12 3 8 3v5c0 5-3 8-8 10-5-2-8-5-8-10V6l8-3Z"/><path d="m9 12 2 2 4-4"/>',
  book: '<path d="M6 4h13v16H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm-2 13h15M8 8h7m-7 4h5"/>',
  search: '<circle cx="10.8" cy="10.8" r="5.8"/><path d="m15.3 15.3 4 4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".6"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  external: '<path d="M13 5h6v6m0-6-8 8m6 0v6H5V7h6"/>',
};
const art = [
  ['abyss', 'Casino floor', 'Neon casino environment art'],
  ['slots', 'Slots', '5 × 5 reel artwork'],
  ['plinko', 'Plinko', 'Peg board artwork'],
  ['wheel', 'Wheel', 'Prize wheel artwork'],
  ['bj', 'Blackjack', 'Card table artwork'],
  ['crash', 'Crash', 'Multiplier chart artwork'],
  ['mines', 'Mines', 'Crystal tile artwork'],
  ['hilo', 'Hi-Lo', 'Card reveal artwork'],
  ['roul', 'Roulette', 'Roulette wheel artwork'],
];
const screens = [
  ['Title screen', 'Start and continue controls, audio and CRT settings.'],
  ['Casino floor', 'Lobby navigation, HUD, floor progression and transaction ledger.'],
  ['Deck & Contracts', 'Inventory presentation and optional Countermeasure contracts.'],
  ['Slots & Paytable', 'Reel motion, 25-line paytable and winning-line inspection.'],
  ['Plinko', 'Chip travel, peg readability and landing feedback.'],
  ['Wheel', 'Prize labels, spin motion and payout feedback.'],
  ['Blackjack', 'Card readability and round controls.'],
  ['Crash', 'Multiplier chart and cash-out feedback.'],
  ['Mines', 'Tile states and reveal feedback.'],
  ['Hi-Lo', 'Card reveal and odds display.'],
  ['Roulette', 'Bet placement, wheel motion and winning-number feedback.'],
  ['Black Market', 'Item cards, buy and sell inputs, and mobile layout.'],
  ['Bonus round', 'Dice controls and exit states.'],
  ['Game over', 'Run summary, dismissible popups and restart.'],
];
const metadata = {
  priority: ['Current behavior and proposal', 'Review criteria'],
  pending: ['Current behavior and proposal', 'Review criteria'],
  backlog: ['Idea and context', 'What to check'],
  constraint: ['Constraint and rationale', 'Review check'],
  test: ['Steps and observed result', 'Expected result'],
  decision: ['Decision and rationale', 'Follow-up'],
  reference: ['Reference notes', 'Implementation or capture notes'],
};
const dateFormatter = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });
let currentBuild = { version: 'V14', title: 'Countermeasure Protocol' };
let entries = [];
let loading = true;
let loadError = '';
let activeRoute = '';
let areaFilter = '';
let statusFilter = '';
let editing = null;
let saving = false;
let toastTimeout;

function esc(value = '') {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
}
function badge(status) {
  return `<span class="badge" data-state="${esc(status)}">${esc(status)}</span>`;
}
function dateText(value) {
  if (!value) return '';
  const parsed = new Date(value);
  return Number.isNaN(parsed.valueOf()) ? '' : dateFormatter.format(parsed);
}
function getRoute() {
  const page = location.hash.slice(1).split('/')[0];
  return routes.has(page) ? page : 'overview';
}
function bySection(name) {
  return entries.filter(entry => entry.section === name);
}
function mediaUrl(key) {
  return '/media/' + encodeURIComponent(key);
}
function showToast(message) {
  clearTimeout(toastTimeout);
  $('#toast').textContent = message;
  toastTimeout = setTimeout(() => { $('#toast').textContent = ''; }, 4200);
}
function options(values, selected) {
  return values.map(([key, label]) => `<option value="${esc(key)}"${key === selected ? ' selected' : ''}>${esc(label)}</option>`).join('');
}
function updateNav(page) {
  $('#crumb').textContent = routes.get(page);
  $('#nav').innerHTML = navGroups.map(([label, links]) => `
    <div class="nav-group"><p class="nav-label">${label}</p>
      ${links.map(([href, title, glyph]) => `<a class="nav-link" href="#${href}"${page === href ? ' aria-current="page"' : ''}>${icon(glyph)}${title}</a>`).join('')}
    </div>`).join('');
}
function task(entry) {
  return `<button class="task" type="button" data-edit="${esc(entry.id)}">
    <span class="area">${esc(entry.area)}</span><strong>${esc(entry.title)}</strong>
    ${entry.notes ? `<p>${esc(entry.notes)}</p>` : ''}
    <footer>${badge(entry.status)}<span class="entry-build">${esc(entry.build)}</span></footer>
  </button>`;
}
function board(filter = false) {
  return `<div class="columns">
    ${lanes.map(([section, glyph]) => {
      const cards = bySection(section).filter(entry => !filter || ((!areaFilter || entry.area === areaFilter) && (!statusFilter || entry.status === statusFilter)));
      return `<section class="lane">
        <div class="lane-head"><span class="lane-icon">${icon(glyph)}</span><h3>${sections[section]}</h3><span class="count">${cards.length}</span><button class="icon-button" type="button" data-add="${section}" aria-label="Add to ${sections[section].toLowerCase()}">+</button></div>
        <div class="stack">${cards.length ? cards.map(task).join('') : '<p class="empty">No entries here.</p>'}</div>
      </section>`;
    }).join('')}
  </div>`;
}
function stat(number, label, glyph, color, href) {
  return `<a class="stat" href="${href}"><span class="stat-icon ${color}">${icon(glyph)}</span><span><strong>${number}</strong><small>${label}</small></span></a>`;
}
function panel(title, href, items) {
  return `<section class="panel"><div class="panel-top"><h2>${title}</h2><a class="text-link" href="#${href}">View all</a></div>
    <div class="simple-list">${items.length ? items.slice(0, 3).map(entry => `
      <button class="simple-row" data-edit="${esc(entry.id)}" type="button"><span>${esc(entry.title)}<small>${esc(entry.build)} ${esc(dateText(entry.date))}</small></span>${badge(entry.status)}</button>`).join('') : '<p class="empty">No entries yet.</p>'}</div>
  </section>`;
}
function overview() {
  return `<section class="hero" aria-labelledby="overview-title">
    <img src="/abyss.webp" alt="" class="hero-img">
    <div class="hero-copy"><div class="eyebrow"><span class="build-signal"></span> <span data-build-label>${esc(currentBuild.version)} · ${esc(currentBuild.title)}</span></div>
      <h1 id="overview-title">The Velvet Abyss</h1>
      <p>Track gameplay changes, compare visual iterations, and review each candidate against the playable build.</p>
      <div class="hero-actions"><a href="#build" class="button primary">${icon('play')} Play latest build</a><a href="#queue" class="button secondary">${icon('stack')} Review queue</a></div>
    </div><span class="hero-tag"><span data-build-version>${esc(currentBuild.version)}</span> / LIVE BUILD</span>
  </section>
  <div class="overview-counts">
    ${stat(bySection('priority').length, 'Current priorities', 'target', '', '#queue')}
    ${stat(entries.filter(entry => entry.status === 'In review').length, 'In review', 'clock', 'gold', '#queue')}
    ${stat(bySection('test').filter(entry => entry.status === 'Pass').length, 'Passed tests', 'test', 'green', '#tests')}
    ${stat(bySection('decision').length, 'Recorded decisions', 'book', 'pink', '#decisions')}
  </div>
  <section><div class="section-head"><div><h2>Development board</h2><p>Open an item to review its proposal, status and acceptance checks.</p></div></div>${board()}</section>
  <div class="lower">${panel('Known constraints', 'constraints', bySection('constraint'))}${panel('Test results', 'tests', bySection('test'))}</div>`;
}
function pageHead(title, description, action = '') {
  return `<header class="page-head"><div><h1>${title}</h1><p>${description}</p></div>${action}</header>`;
}
function addButton(section, label) {
  return `<button class="button primary" data-add="${section}" type="button">${icon('plus')} ${label}</button>`;
}
function filters(includeStatus = false) {
  return `<div class="toolbar"><label class="filter"><span>Workstream</span><select data-filter="area">${options([['', 'All workstreams'], ...areas.map(name => [name, name])], areaFilter)}</select></label>
    ${includeStatus ? `<label class="filter"><span>Status</span><select data-filter="status">${options(['', ...stages('priority')].map(name => [name, name || 'All statuses']), statusFilter)}</select></label>` : ''}</div>`;
}
function record(entry) {
  const detail = [entry.build, entry.screen, entry.viewport, dateText(entry.date || entry.updatedAt)].filter(Boolean).join(' · ');
  return `<button class="record" data-edit="${esc(entry.id)}" type="button">
    <div><span class="area">${esc(entry.area)} · ${sections[entry.section]}</span><h2>${esc(entry.title)}</h2>${entry.notes ? `<p>${esc(entry.notes.slice(0, 205))}${entry.notes.length > 205 ? '…' : ''}</p>` : ''}</div>
    <div class="record-meta">${badge(entry.status)}${detail ? `<small>${esc(detail)}</small>` : ''}</div>
  </button>`;
}
function records(items, empty = 'No entries match this view.') {
  return `<div class="records">${items.length ? items.map(record).join('') : `<p class="empty">${empty}</p>`}</div>`;
}
function collection(page) {
  const section = routeSections[page];
  const items = bySection(section).filter(entry => !areaFilter || entry.area === areaFilter);
  items.sort((a, b) => (b.date || b.updatedAt || '').localeCompare(a.date || a.updatedAt || ''));
  const label = { test: 'Log test', constraint: 'Add constraint', decision: 'Log decision' };
  return pageHead(...routeDetails[page], addButton(section, label[section])) + filters() + records(items);
}
function galleryItem(title, caption, url, entry) {
  const context = entry ? [entry.build, entry.screen, entry.viewport, dateText(entry.date)].filter(Boolean).join(' · ') : '';
  return `<article class="gallery-card">
    ${url ? `<button class="gallery-image" type="button" data-image="${esc(url)}" data-title="${esc(title)}" aria-label="View ${esc(title)} image"><img src="${esc(url)}" alt="" loading="lazy"></button>` : ''}
    <div class="gallery-copy"><strong>${esc(title)}</strong>${context ? `<p class="entry-build">${esc(context)}</p>` : ''}${caption ? `<p>${esc(caption)}</p>` : ''}
    ${entry ? `<button class="text-link" type="button" data-edit="${esc(entry.id)}">Edit note</button>` : ''}
    ${entry?.link ? `<a class="text-link" href="${esc(entry.link)}" target="_blank" rel="noopener noreferrer">Open reference</a>` : ''}</div>
  </article>`;
}
function references() {
  const uploads = bySection('reference');
  return pageHead('Screenshots & notes', 'Attach screenshots and reference notes to a screen, build or viewport.', addButton('reference', 'Add reference')) +
    `<div class="section-head"><h2>Saved references</h2></div>
    ${uploads.length ? `<div class="gallery">${uploads.map(entry => galleryItem(entry.title, entry.notes, entry.image ? mediaUrl(entry.image) : '', entry)).join('')}</div>` : '<p class="notice">No screenshots or notes saved yet.</p>'}
    <div class="section-head"><div><h2>V14 artwork</h2><p>Original art embedded in the Countermeasure Protocol build.</p></div></div>
    <div class="gallery">${art.map(([file, title, caption]) => galleryItem(title, caption, '/' + file + '.webp')).join('')}</div>`;
}
function workstreams() {
  const items = entries.filter(entry => !areaFilter || entry.area === areaFilter);
  const groups = areaFilter ? [areaFilter] : areas;
  return pageHead('Workstreams', 'Browse proposals, test results and decisions by development area.') + filters() +
    `<div class="workstream-list">${groups.map(area => `<section class="panel"><div class="panel-top"><h2>${esc(area)}</h2></div>${records(items.filter(entry => entry.area === area))}</section>`).join('')}</div>`;
}
function screenTracker() {
  const key = filter => 'screen-' + filter.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return pageHead('Screen tracker', 'Review implementation screen by screen. Attach a proposal, test result or reference to any screen.') +
    '<div class="screen-jump" aria-label="Jump to a screen">' + screens.map(([screen]) => `<a class="button secondary" href="#screens/${key(screen)}">${esc(screen)}</a>`).join('') + '</div>' +
    '<div class="workstream-list">' + screens.map(([screen, context]) => {
      const items = entries.filter(entry => entry.screen === screen);
      return `<section class="panel screen-panel" id="${key(screen)}"><div class="panel-top"><div><h2>${esc(screen)}</h2><p>${esc(context)}</p></div>
        <button class="button secondary" data-add="pending" data-screen="${esc(screen)}" type="button">${icon('plus')} Add entry</button></div>
        ${records(items, 'No work logged for this screen.')}</section>`;
    }).join('') + '</div>';
}
function play() {
  return pageHead('Play <span data-build-version>' + esc(currentBuild.version) + '</span>', '<span data-build-label>' + esc(currentBuild.version + ' · ' + currentBuild.title) + '</span> is the approved build for gameplay and visual review.',
    `<a class="button secondary" href="/game.html" target="_blank" rel="noopener">${icon('external')} Full window</a>`) +
    '<div class="game-shell"><iframe title="The Velvet Abyss playable build" src="/game.html" allow="fullscreen; autoplay"></iframe></div><p class="game-note">The game stores its run save in this browser. Use Full window for the largest play area.</p>';
}
function render(page = getRoute(), force = false) {
  const changed = page !== activeRoute;
  if (!changed && !force) return;
  if (changed) {
    areaFilter = '';
    statusFilter = '';
    updateNav(page);
    activeRoute = page;
  }
  const notice = loadError ? `<p class="notice error" role="alert">${esc(loadError)} <button class="button secondary" type="button" data-retry>Retry</button></p>` : loading ? '<p class="notice" role="status">Loading workspace entries…</p>' : '';
  let content = '';
  if (page === 'overview') content = overview();
  else if (page === 'queue') content = pageHead('Review queue', 'Capture baseline behavior, the proposed change and its acceptance checks before implementation.', addButton('priority', 'Add item')) + filters(true) + board(true);
  else if (page === 'workstreams') content = workstreams();
  else if (page === 'references') content = references();
  else if (page === 'screens') content = screenTracker();
  else if (page === 'build') content = play();
  else content = collection(page);
  main.innerHTML = (page === 'build' ? '' : notice) + content;
  if (changed) {
    window.scrollTo(0, 0);
    if (main.dataset.ready) main.focus({ preventScroll: true });
    main.dataset.ready = 'true';
  }
}

async function fetchJson(path, init) {
  const response = await fetch(path, init);
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'The workspace could not complete that request.');
  return result;
}
async function loadEntries() {
  loading = true;
  loadError = '';
  if (activeRoute !== 'build') render(getRoute(), true);
  try {
    entries = await fetchJson('/api/entries');
    if (!Array.isArray(entries)) throw new Error('The workspace data could not be read.');
  } catch (error) {
    entries = [];
    loadError = error.message;
  } finally {
    loading = false;
    if (activeRoute !== 'build') render(getRoute(), true);
    if (search.open) updateSearch();
  }
}
async function refreshBuild() {
  try {
    const info = await fetchJson('/api/build');
    if (typeof info.version !== 'string' || typeof info.title !== 'string') return;
    currentBuild = info;
    for (const node of document.querySelectorAll('[data-build-label]')) node.textContent = info.version + ' · ' + info.title;
    for (const node of document.querySelectorAll('[data-build-version]')) node.textContent = info.version;
  } catch {
    // The bundled game remains playable if build metadata is temporarily unavailable.
  }
}
function stages(section) {
  return section === 'test' ? ['Not run', 'Pass', 'Fail', 'Blocked'] : ['Proposal', 'In review', 'Approved', 'Implemented'];
}
function configureFields(section, value = '') {
  const statuses = stages(section);
  fields.status.innerHTML = options(statuses.map(status => [status, status]), statuses.includes(value) ? value : statuses[0]);
  $('#notes-label').textContent = metadata[section][0];
  $('#review-label').textContent = metadata[section][1];
  $('#image-field').hidden = section !== 'reference';
  fields.image.disabled = section !== 'reference';
  fields.removeImage.disabled = section !== 'reference';
}
function setError(message = '') {
  const error = $('#form-error');
  error.textContent = message;
  error.hidden = !message;
}
function openEditor(entry = null, section = routeSections[activeRoute] || 'priority', screen = '') {
  form.reset();
  editing = entry;
  setError();
  const selected = entry?.section || section;
  fields.section.innerHTML = options(Object.entries(sections), selected);
  fields.area.innerHTML = options(areas.map(area => [area, area]), entry?.area || (screen ? 'Screen design' : areaFilter || areas[0]));
  configureFields(selected, entry?.status);
  fields.build.value = entry?.build ?? currentBuild.version;
  fields.screen.innerHTML = options([['', 'No screen selected'], ...screens.map(([name]) => [name, name])], entry?.screen || screen);
  fields.date.value = entry?.date ?? '';
  for (const name of ['title', 'notes', 'review', 'viewport', 'link']) fields[name].value = entry?.[name] || '';
  $('#delete-entry').hidden = !entry;
  $('#existing-image').hidden = !entry?.image;
  if (entry?.image) $('#existing-preview').src = mediaUrl(entry.image);
  else $('#existing-preview').removeAttribute('src');
  $('#editor-title').textContent = entry ? 'Edit entry' : 'New entry';
  $('#editor-subtitle').textContent = sections[selected];
  editor.showModal();
  fields.title.focus();
}
function setSaving(value) {
  saving = value;
  $('#save-entry').disabled = value;
  $('#delete-entry').disabled = value;
}
async function saveEntry(event) {
  event.preventDefault();
  if (saving) return;
  const id = editing?.id || crypto.randomUUID();
  const data = {};
  for (const name of ['section', 'area', 'title', 'status', 'build', 'screen', 'date', 'viewport', 'notes', 'review', 'link']) data[name] = fields[name].value;
  data.revision = editing?.revision ?? 0;
  data.removeImage = fields.removeImage.checked;
  const payload = new FormData();
  payload.append('entry', JSON.stringify(data));
  const image = fields.image.files[0];
  if (image && data.section === 'reference') {
    if (image.size > 5 * 1024 * 1024) return setError('Image must be 5 MB or smaller.');
    payload.append('image', image);
  }
  if (!data.title.trim()) return setError('Enter a title.');
  setError();
  setSaving(true);
  try {
    const saved = await fetchJson('/api/entries/' + id, { method: 'PUT', body: payload });
    const index = entries.findIndex(entry => entry.id === id);
    if (index < 0) entries.unshift(saved);
    else entries[index] = saved;
    editor.close();
    if (activeRoute !== 'build') render(getRoute(), true);
    showToast('Entry saved');
  } catch (error) {
    setError(error.message);
  } finally {
    setSaving(false);
  }
}
async function deleteEntry() {
  if (saving || !editing || !window.confirm('Delete this workspace entry?')) return;
  setSaving(true);
  try {
    await fetchJson('/api/entries/' + editing.id, {
      method: 'DELETE', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ revision: editing.revision }),
    });
    entries = entries.filter(entry => entry.id !== editing.id);
    editor.close();
    if (activeRoute !== 'build') render(getRoute(), true);
    showToast('Entry deleted');
  } catch (error) {
    setError(error.message);
  } finally {
    setSaving(false);
  }
}
function updateSearch() {
  const words = $('#query').value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const items = words.length ? entries.filter(entry => {
    const searchable = [entry.title, entry.notes, entry.review, entry.area, entry.status, entry.build, entry.screen, entry.viewport, sections[entry.section]].join(' ').toLowerCase();
    return words.every(word => searchable.includes(word));
  }) : entries.slice(0, 7);
  $('#search-results').innerHTML = records(items, 'No matching entries.');
}
function openSearch() {
  if (editor.open || search.open || $('#lightbox').open) return;
  $('#query').value = '';
  updateSearch();
  search.showModal();
  $('#query').focus();
}
$('#search-icon').innerHTML = icon('search');
$('#plus-icon').innerHTML = icon('plus');
$('#search-open').addEventListener('click', openSearch);
$('#new-entry').addEventListener('click', () => openEditor());
$('#query').addEventListener('input', updateSearch);
$('#delete-entry').addEventListener('click', deleteEntry);
form.addEventListener('submit', saveEntry);
fields.section.addEventListener('change', () => {
  configureFields(fields.section.value, fields.status.value);
  $('#editor-subtitle').textContent = sections[fields.section.value];
});
editor.addEventListener('cancel', event => { if (saving) event.preventDefault(); });
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    openSearch();
  }
});
document.addEventListener('click', event => {
  const action = event.target.closest('[data-add], [data-edit], [data-close], [data-image], [data-retry]');
  if (!action) return;
  if (action.dataset.add) openEditor(null, action.dataset.add, action.dataset.screen);
  else if (action.dataset.edit) {
    const entry = entries.find(item => item.id === action.dataset.edit);
    if (entry) {
      if (search.open) search.close();
      openEditor(entry);
    }
  } else if (action.dataset.close) {
    if (action.dataset.close !== 'editor' || !saving) document.getElementById(action.dataset.close).close();
  } else if (action.dataset.image) {
    $('#lightbox-title').textContent = action.dataset.title;
    const image = $('#lightbox-img');
    image.src = action.dataset.image;
    image.alt = action.dataset.title;
    $('#lightbox').showModal();
  } else if ('retry' in action.dataset) loadEntries();
});
main.addEventListener('change', event => {
  const filter = event.target.dataset.filter;
  if (!filter) return;
  if (filter === 'area') areaFilter = event.target.value;
  else statusFilter = event.target.value;
  render(getRoute(), true);
  main.querySelector('[data-filter="' + filter + '"]').focus();
});
function navigate() {
  render();
  const [page, anchor] = location.hash.slice(1).split('/');
  if (page === 'screens' && anchor) document.getElementById(anchor)?.scrollIntoView();
}
window.addEventListener('hashchange', navigate);
navigate();
loadEntries();
refreshBuild();
