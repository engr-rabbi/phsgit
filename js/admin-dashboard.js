/**
 * admin-dashboard.js — admin/dashboard.html
 *
 * DESIGN NOTE — search/filter/pagination:
 * Apps Script + Sheets has no full-text search index, and this org's data
 * volume (a single union's NGO records) is small enough that each admin
 * listing action returns up to 500 rows in one call. Search, status
 * filtering, date-range filtering, and pagination all then happen
 * CLIENT-SIDE against that already-loaded set. This keeps the backend
 * simple while still giving real search/filter/pagination/CSV-export, and
 * re-fetches from the server whenever a record is created/updated/deleted
 * so the list never goes stale.
 */

var session = null;
var currentPanel = 'dashboard';
var entityCache = {}; // action -> raw rows from the server, refreshed on demand
var listState = {};   // per-entity: { search, status, dateFrom, dateTo, page }

document.addEventListener('DOMContentLoaded', function () {
  session = AdminSession.requireSession('login.html');
  if (!session) return;

  qs('#adminName').textContent = session.admin.name;
  qs('#adminEmail').textContent = session.admin.email;

  qs('#logoutBtn').addEventListener('click', async function () {
    await Api.apiPost('adminLogout', {}, session.token);
    AdminSession.clear();
    window.location.href = 'login.html';
  });

  qs('#sidebarToggle').addEventListener('click', function () {
    qs('#adminSidebar').classList.toggle('open');
  });

  qsa('.admin-sidebar-nav button').forEach(function (btn) {
    btn.addEventListener('click', function () { switchPanel(btn.dataset.panel); });
  });

  buildEntityPanel(ENTITY_CONFIGS.projects);
  buildEntityPanel(ENTITY_CONFIGS.news);
  buildEntityPanel(ENTITY_CONFIGS.stories);
  buildEntityPanel(ENTITY_CONFIGS.gallery);
  buildEntityPanel(ENTITY_CONFIGS.donations);
  buildEntityPanel(ENTITY_CONFIGS.volunteers);
  buildEntityPanel(ENTITY_CONFIGS.helpRequests);
  buildEntityPanel(ENTITY_CONFIGS.contactMessages);

  loadDashboardStats();
  switchPanel('dashboard');
});

/* ---------------- session-aware API wrapper ---------------- */
async function adminApi(action, payload) {
  var res = await Api.apiPost(action, payload, session.token);
  if (!res.success && res.error && res.error.code === 'UNAUTHORIZED') {
    AdminSession.clear();
    toast('সেশনের মেয়াদ শেষ হয়েছে। আবার লগইন করুন।', 'error');
    setTimeout(function () { window.location.href = 'login.html'; }, 1200);
  }
  return res;
}

/* ---------------- panel switching ---------------- */
function switchPanel(panel) {
  currentPanel = panel;
  qsa('.admin-panel').forEach(function (p) { p.classList.toggle('active', p.dataset.panel === panel); });
  qsa('.admin-sidebar-nav button').forEach(function (b) { b.classList.toggle('active', b.dataset.panel === panel); });
  qs('#adminSidebar').classList.remove('open');
  if (panel === 'dashboard') { loadDashboardStats(); return; }
  var config = ENTITY_CONFIGS[panel];
  if (config) loadEntityList(config, true);
}

/* ---------------- dashboard stats ---------------- */
async function loadDashboardStats() {
  var el = qs('#dashboardStats');
  el.innerHTML = '<div class="loading-row"><span class="spinner dark"></span> লোড হচ্ছে...</div>';
  var res = await adminApi('getDashboardStats', {});
  if (!res.success) return renderErrorState(el, res.error.message);
  var s = res.data;
  var tiles = [
    { icon: 'fa-folder-open', value: formatNumberBn(s.totalProjects), label: 'মোট প্রকল্প' },
    { icon: 'fa-hand-holding-dollar', value: formatNumberBn(s.totalDonations), label: 'যাচাইকৃত অনুদান' },
    { icon: 'fa-sack-dollar', value: formatCurrencyBn(s.totalDonationAmount), label: 'মোট সংগৃহীত' },
    { icon: 'fa-users', value: formatNumberBn(s.totalBeneficiaries), label: 'মোট উপকারভোগী' },
    { icon: 'fa-hand-holding-heart', value: formatNumberBn(s.totalVolunteers), label: 'নিবন্ধিত ভলান্টিয়ার' },
    { icon: 'fa-hands-praying', value: formatNumberBn(s.newHelpRequests), label: 'নতুন সহায়তা আবেদন' },
    { icon: 'fa-envelope', value: formatNumberBn(s.newContactMessages), label: 'নতুন বার্তা' }
  ];
  el.innerHTML = tiles.map(function (t) {
    return '<div class="admin-stat-tile"><div class="icon"><i class="fa-solid ' + t.icon + '" aria-hidden="true"></i></div><div class="value">' + t.value + '</div><div class="label">' + escapeHtml(t.label) + '</div></div>';
  }).join('');
}

/* ==========================================================================
   Generic entity engine — powers every CRUD and management panel.
   ========================================================================== */

function buildEntityPanel(config) {
  var panel = qs('#panel-' + config.key);
  if (!panel) return;

  var hasStatus = config.statuses && config.statuses.length > 0;

  var filterHtml =
    '<div class="filter-bar">' +
      '<input class="input search-input" type="search" placeholder="খুঁজুন..." id="search-' + config.key + '">' +
      (hasStatus ?
        '<select class="select" id="status-' + config.key + '"><option value="">সব অবস্থা</option>' +
          config.statuses.map(function (s) { return '<option value="' + s + '">' + escapeHtml(STATUS_LABEL_MAP[s] || s) + '</option>'; }).join('') +
        '</select>' : '') +
      '<input class="input" type="date" id="dateFrom-' + config.key + '" title="শুরুর তারিখ">' +
      '<input class="input" type="date" id="dateTo-' + config.key + '" title="শেষ তারিখ">' +
      '<button class="btn btn-outline btn-sm" id="export-' + config.key + '"><i class="fa-solid fa-file-csv" aria-hidden="true"></i> CSV এক্সপোর্ট</button>' +
      (config.type === 'crud' ? '<button class="btn btn-primary btn-sm" id="create-' + config.key + '"><i class="fa-solid fa-plus" aria-hidden="true"></i> নতুন যোগ করুন</button>' : '') +
    '</div>';

  panel.innerHTML =
    '<div class="admin-panel-head"><h3 style="margin:0;">' + escapeHtml(config.title) + '</h3></div>' +
    filterHtml +
    '<div class="admin-panel-body">' +
      '<div class="table-wrap"><table class="data-table"><thead><tr>' +
        config.columns.map(function (c) { return '<th>' + escapeHtml(c.label) + '</th>'; }).join('') +
        (hasStatus ? '<th>অবস্থা</th>' : '') + '<th></th>' +
      '</tr></thead><tbody id="tbody-' + config.key + '"></tbody></table></div>' +
      '<div class="data-cards" id="cards-' + config.key + '"></div>' +
      '<div class="pagination" id="pagination-' + config.key + '"></div>' +
    '</div>';

  listState[config.key] = { search: '', status: '', dateFrom: '', dateTo: '', page: 1 };

  qs('#search-' + config.key).addEventListener('input', debounce(function (e) {
    listState[config.key].search = e.target.value.trim().toLowerCase();
    listState[config.key].page = 1;
    renderEntityList(config);
  }, 300));
  if (hasStatus) {
    qs('#status-' + config.key).addEventListener('change', function (e) {
      listState[config.key].status = e.target.value;
      listState[config.key].page = 1;
      renderEntityList(config);
    });
  }
  qs('#dateFrom-' + config.key).addEventListener('change', function (e) {
    listState[config.key].dateFrom = e.target.value;
    listState[config.key].page = 1;
    renderEntityList(config);
  });
  qs('#dateTo-' + config.key).addEventListener('change', function (e) {
    listState[config.key].dateTo = e.target.value;
    listState[config.key].page = 1;
    renderEntityList(config);
  });
  qs('#export-' + config.key).addEventListener('click', function () { exportEntityCsv(config); });
  if (config.type === 'crud') {
    qs('#create-' + config.key).addEventListener('click', function () { openEntityModal(config, null); });
  }
}

async function loadEntityList(config, forceRefresh) {
  var tbody = qs('#tbody-' + config.key);
  tbody.innerHTML = '<tr><td colspan="' + (config.columns.length + 2) + '"><div class="loading-row"><span class="spinner dark"></span> লোড হচ্ছে...</div></td></tr>';

  if (forceRefresh || !entityCache[config.listAction]) {
    var res = await adminApi(config.listAction, { page: 1, pageSize: 500 });
    if (!res.success) {
      tbody.innerHTML = '';
      renderErrorState(qs('#cards-' + config.key), res.error.message);
      return;
    }
    entityCache[config.listAction] = res.data.items;
  }
  renderEntityList(config);
}

function renderEntityList(config) {
  var state = listState[config.key];
  var all = entityCache[config.listAction] || [];

  var hasStatus = config.statuses && config.statuses.length > 0;
  var filtered = all.filter(function (row) {
    if (hasStatus && state.status && row.status !== state.status) return false;
    if (state.dateFrom && new Date(row.createdAt) < new Date(state.dateFrom)) return false;
    if (state.dateTo && new Date(row.createdAt) > new Date(state.dateTo + 'T23:59:59')) return false;
    if (state.search) {
      var haystack = config.searchFields.map(function (f) { return String(row[f] || ''); }).join(' ').toLowerCase();
      if (haystack.indexOf(state.search) === -1) return false;
    }
    return true;
  });

  var pageSize = 10;
  var totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  if (state.page > totalPages) state.page = totalPages;
  var pageItems = filtered.slice((state.page - 1) * pageSize, state.page * pageSize);

  var tbody = qs('#tbody-' + config.key);
  var cards = qs('#cards-' + config.key);
  var colCount = config.columns.length + (hasStatus ? 1 : 0) + 1;

  if (pageItems.length === 0) {
    tbody.innerHTML = '<tr><td colspan="' + colCount + '"><div class="empty-state"><i class="fa-solid fa-inbox" aria-hidden="true"></i><h3>কোনো তথ্য পাওয়া যায়নি</h3></div></td></tr>';
    cards.innerHTML = '';
    qs('#pagination-' + config.key).innerHTML = '';
    return;
  }

  tbody.innerHTML = pageItems.map(function (row) { return entityTableRow(config, row); }).join('');
  cards.innerHTML = pageItems.map(function (row) { return entityDataCard(config, row); }).join('');

  bindRowActions(config, tbody);
  bindRowActions(config, cards);

  renderPagination(qs('#pagination-' + config.key), state.page, totalPages, function (p) {
    state.page = p;
    renderEntityList(config);
  });
}

function entityTableRow(config, row) {
  var hasStatus = config.statuses && config.statuses.length > 0;
  var cells = config.columns.map(function (c) {
    return '<td>' + (c.render ? c.render(row) : escapeHtml(row[c.key])) + '</td>';
  }).join('');
  return (
    '<tr>' + cells +
      (hasStatus ? '<td>' + statusSelectHtml(config, row) + '</td>' : '') +
      '<td><div class="row-actions">' + rowActionButtons(config, row) + '</div></td>' +
    '</tr>'
  );
}

function entityDataCard(config, row) {
  var hasStatus = config.statuses && config.statuses.length > 0;
  var rows = config.columns.map(function (c) {
    return '<div class="data-card-row"><span class="k">' + escapeHtml(c.label) + '</span><span class="v">' + (c.render ? c.render(row) : escapeHtml(row[c.key])) + '</span></div>';
  }).join('');
  return (
    '<div class="data-card">' + rows +
      (hasStatus ? '<div class="data-card-row"><span class="k">অবস্থা</span><span class="v">' + statusSelectHtml(config, row) + '</span></div>' : '') +
      '<div class="data-card-actions">' + rowActionButtons(config, row) + '</div>' +
    '</div>'
  );
}

function statusSelectHtml(config, row) {
  var options = config.statuses.map(function (s) {
    return '<option value="' + s + '" ' + (s === row.status ? 'selected' : '') + '>' + escapeHtml(STATUS_LABEL_MAP[s] || s) + '</option>';
  }).join('');
  return '<select class="status-select" data-id="' + escapeHtml(row[config.idField]) + '">' + options + '</select>';
}

function rowActionButtons(config, row) {
  var html = '';
  if (config.type === 'crud') {
    html += '<button class="icon-btn" data-action="edit" data-id="' + escapeHtml(row[config.idField]) + '" aria-label="সম্পাদনা করুন"><i class="fa-solid fa-pen" aria-hidden="true"></i></button>';
    html += '<button class="icon-btn danger" data-action="delete" data-id="' + escapeHtml(row[config.idField]) + '" aria-label="মুছুন"><i class="fa-solid fa-trash" aria-hidden="true"></i></button>';
  }
  if (config.key === 'helpRequests' && row.attachmentUrl) {
    html += '<a class="icon-btn" href="' + escapeHtml(row.attachmentUrl) + '" target="_blank" rel="noopener" aria-label="সংযুক্তি দেখুন"><i class="fa-solid fa-paperclip" aria-hidden="true"></i></a>';
  }
  return html;
}

function bindRowActions(config, root) {
  qsa('.status-select', root).forEach(function (select) {
    select.addEventListener('change', async function () {
      var id = select.dataset.id;
      var newStatus = select.value;
      var action = config.type === 'crud' ? config.updateAction : config.statusAction;
      var payload = {};
      payload[config.idField] = id;
      payload.status = newStatus;
      var res = await adminApi(action, payload);
      if (!res.success) { toast(res.error.message, 'error'); return; }
      toast('অবস্থা হালনাগাদ হয়েছে।', 'success');
      updateCachedRow(config, id, { status: newStatus });
    });
  });
  qsa('[data-action="edit"]', root).forEach(function (btn) {
    btn.addEventListener('click', function () {
      var row = findCachedRow(config, btn.dataset.id);
      if (row) openEntityModal(config, row);
    });
  });
  qsa('[data-action="delete"]', root).forEach(function (btn) {
    btn.addEventListener('click', async function () {
      var ok = await confirmDialog('এই তথ্যটি মুছে ফেলা হবে। এই কাজটি ফিরিয়ে নেওয়া যাবে না।', { title: 'নিশ্চিত মুছে ফেলুন?' });
      if (!ok) return;
      var payload = {};
      payload[config.idField] = btn.dataset.id;
      var res = await adminApi(config.deleteAction, payload);
      if (!res.success) { toast(res.error.message, 'error'); return; }
      toast('সফলভাবে মুছে ফেলা হয়েছে।', 'success');
      await loadEntityList(config, true);
    });
  });
}

function findCachedRow(config, id) {
  return (entityCache[config.listAction] || []).filter(function (r) { return String(r[config.idField]) === String(id); })[0];
}
function updateCachedRow(config, id, updates) {
  var row = findCachedRow(config, id);
  if (row) Object.assign(row, updates);
}

/* ---------------- create/edit modal (CRUD entities only) ---------------- */
function ensureEntityModal() {
  var modal = qs('#entityModal');
  if (modal) return modal;
  modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.id = 'entityModal';
  modal.innerHTML =
    '<div class="modal modal-lg" role="dialog" aria-modal="true" aria-labelledby="entityModalTitle">' +
      '<h3 id="entityModalTitle"></h3>' +
      '<form id="entityForm" class="form-grid modal-body-scroll" style="margin-top:1rem;"></form>' +
      '<div class="modal-actions">' +
        '<button type="button" class="btn btn-outline" id="entityModalCancel">বাতিল</button>' +
        '<button type="submit" form="entityForm" class="btn btn-primary" id="entityModalSubmit">সংরক্ষণ করুন</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(modal);
  qs('#entityModalCancel', modal).addEventListener('click', function () { modal.classList.remove('open'); });
  modal.addEventListener('click', function (e) { if (e.target === modal) modal.classList.remove('open'); });
  return modal;
}

function openEntityModal(config, existingRow) {
  var modal = ensureEntityModal();
  qs('#entityModalTitle', modal).textContent = existingRow ? (config.title + ' সম্পাদনা করুন') : ('নতুন ' + config.title);
  var form = qs('#entityForm', modal);
  form.innerHTML = config.formFields.map(function (f) {
    var value = existingRow ? (existingRow[f.key] !== undefined ? existingRow[f.key] : '') : '';
    var required = f.required ? '<span class="required">*</span>' : '';
    var field = '<div class="field"><label for="ef-' + f.key + '">' + escapeHtml(f.label) + required + '</label>';
    if (f.type === 'textarea') {
      field += '<textarea class="textarea" id="ef-' + f.key + '" ' + (f.required ? 'required' : '') + '>' + escapeHtml(value) + '</textarea>';
    } else if (f.type === 'select') {
      field += '<select class="select" id="ef-' + f.key + '">' +
        f.options.map(function (o) { return '<option value="' + o + '" ' + (o === value ? 'selected' : '') + '>' + escapeHtml(STATUS_LABEL_MAP[o] || o) + '</option>'; }).join('') +
        '</select>';
    } else {
      field += '<input class="input" type="' + (f.type || 'text') + '" id="ef-' + f.key + '" value="' + escapeHtml(value) + '" ' + (f.required ? 'required' : '') + '>';
    }
    field += '</div>';
    return field;
  }).join('');

  form.onsubmit = async function (e) {
    e.preventDefault();
    var payload = {};
    config.formFields.forEach(function (f) {
      var el = qs('#ef-' + f.key, form);
      payload[f.key] = f.type === 'number' ? Number(el.value) : el.value.trim();
    });
    var submitBtn = qs('#entityModalSubmit', modal);
    setButtonLoading(submitBtn, true);
    var res;
    if (existingRow) {
      payload[config.idField] = existingRow[config.idField];
      res = await adminApi(config.updateAction, payload);
    } else {
      res = await adminApi(config.createAction, payload);
    }
    setButtonLoading(submitBtn, false);
    if (!res.success) { toast(res.error.message, 'error'); return; }
    toast(existingRow ? 'হালনাগাদ সম্পন্ন হয়েছে।' : 'সফলভাবে যোগ করা হয়েছে।', 'success');
    modal.classList.remove('open');
    await loadEntityList(config, true);
  };

  modal.classList.add('open');
}

/* ---------------- CSV export ---------------- */
function exportEntityCsv(config) {
  var all = entityCache[config.listAction] || [];
  if (all.length === 0) { toast('এক্সপোর্ট করার মতো কোনো তথ্য নেই।', 'info'); return; }
  var columns = config.csvColumns || config.columns.map(function (c) { return { key: c.key, label: c.label }; });
  var header = columns.map(function (c) { return csvEscape(c.label); }).join(',');
  var rows = all.map(function (row) {
    return columns.map(function (c) { return csvEscape(row[c.key]); }).join(',');
  });
  var csv = '\uFEFF' + [header].concat(rows).join('\r\n');
  var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = config.key + '-' + new Date().toISOString().slice(0, 10) + '.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
function csvEscape(value) {
  var str = value === undefined || value === null ? '' : String(value);
  if (/[",\n]/.test(str)) str = '"' + str.replace(/"/g, '""') + '"';
  return str;
}

/* ==========================================================================
   Entity configuration — one place defining every panel's shape.
   ========================================================================== */
var ENTITY_CONFIGS = {
  projects: {
    key: 'projects', type: 'crud', title: 'প্রকল্প', idField: 'projectId',
    listAction: 'getProjectsAdmin', createAction: 'createProject', updateAction: 'updateProject', deleteAction: 'deleteProject',
    statuses: ['draft', 'active', 'completed', 'paused'],
    searchFields: ['title', 'category', 'location'],
    columns: [
      { key: 'title', label: 'শিরোনাম' },
      { key: 'category', label: 'ধরন' },
      { key: 'targetAmount', label: 'লক্ষ্যমাত্রা', render: function (r) { return formatCurrencyBn(r.targetAmount); } },
      { key: 'collectedAmount', label: 'সংগৃহীত', render: function (r) { return formatCurrencyBn(r.collectedAmount); } },
      { key: 'createdAt', label: 'তৈরির তারিখ', render: function (r) { return formatDateBn(r.createdAt); } }
    ],
    formFields: [
      { key: 'title', label: 'শিরোনাম', required: true },
      { key: 'category', label: 'ধরন', required: true },
      { key: 'location', label: 'স্থান', required: true },
      { key: 'description', label: 'বিস্তারিত বিবরণ', type: 'textarea', required: true },
      { key: 'targetAmount', label: 'লক্ষ্যমাত্রা (টাকা)', type: 'number', required: true },
      { key: 'collectedAmount', label: 'সংগৃহীত (টাকা)', type: 'number' },
      { key: 'beneficiaryCount', label: 'উপকারভোগী সংখ্যা', type: 'number' },
      { key: 'startDate', label: 'শুরুর তারিখ', type: 'date' },
      { key: 'endDate', label: 'শেষের তারিখ', type: 'date' },
      { key: 'imageUrl', label: 'ছবির URL', type: 'url' },
      { key: 'status', label: 'অবস্থা', type: 'select', options: ['draft', 'active', 'completed', 'paused'] }
    ]
  },
  news: {
    key: 'news', type: 'crud', title: 'সংবাদ', idField: 'newsId',
    listAction: 'getNewsAdmin', createAction: 'createNews', updateAction: 'updateNews', deleteAction: 'deleteNews',
    statuses: ['draft', 'published'],
    searchFields: ['title', 'summary'],
    columns: [
      { key: 'title', label: 'শিরোনাম' },
      { key: 'summary', label: 'সারাংশ' },
      { key: 'publishedDate', label: 'প্রকাশের তারিখ', render: function (r) { return formatDateBn(r.publishedDate); } }
    ],
    formFields: [
      { key: 'title', label: 'শিরোনাম', required: true },
      { key: 'summary', label: 'সংক্ষিপ্ত সারাংশ', type: 'textarea', required: true },
      { key: 'content', label: 'পুরো বিবরণ', type: 'textarea', required: true },
      { key: 'publishedDate', label: 'প্রকাশের তারিখ', type: 'date' },
      { key: 'imageUrl', label: 'ছবির URL', type: 'url' },
      { key: 'status', label: 'অবস্থা', type: 'select', options: ['draft', 'published'] }
    ]
  },
  stories: {
    key: 'stories', type: 'crud', title: 'সাফল্যগাথা', idField: 'storyId',
    listAction: 'getSuccessStoriesAdmin', createAction: 'createSuccessStory', updateAction: 'updateSuccessStory', deleteAction: 'deleteSuccessStory',
    statuses: ['draft', 'published'],
    searchFields: ['beneficiaryName', 'title', 'location'],
    columns: [
      { key: 'beneficiaryName', label: 'উপকারভোগীর নাম' },
      { key: 'title', label: 'শিরোনাম' },
      { key: 'location', label: 'স্থান' }
    ],
    formFields: [
      { key: 'beneficiaryName', label: 'উপকারভোগীর নাম', required: true },
      { key: 'location', label: 'স্থান' },
      { key: 'title', label: 'শিরোনাম', required: true },
      { key: 'story', label: 'পুরো গল্প (সম্মতি নিশ্চিত করার পরই প্রকাশ করুন)', type: 'textarea', required: true },
      { key: 'imageUrl', label: 'ছবির URL', type: 'url' },
      { key: 'status', label: 'অবস্থা', type: 'select', options: ['draft', 'published'] }
    ]
  },
  gallery: {
    key: 'gallery', type: 'crud', title: 'গ্যালারি', idField: 'galleryId',
    listAction: 'getGalleryAdmin', createAction: 'createGalleryItem', updateAction: 'updateGalleryItem', deleteAction: 'deleteGalleryItem',
    statuses: [], // Gallery has no status column — dropdown will simply be empty/hidden
    searchFields: ['title', 'category'],
    columns: [
      { key: 'title', label: 'শিরোনাম' },
      { key: 'category', label: 'বিভাগ' },
      { key: 'createdAt', label: 'যোগ করার তারিখ', render: function (r) { return formatDateBn(r.createdAt); } }
    ],
    formFields: [
      { key: 'title', label: 'শিরোনাম', required: true },
      { key: 'imageUrl', label: 'ছবির URL', type: 'url', required: true },
      { key: 'category', label: 'বিভাগ' },
      { key: 'description', label: 'বিবরণ', type: 'textarea' }
    ]
  },
  donations: {
    key: 'donations', type: 'management', title: 'অনুদান', idField: 'donationId',
    listAction: 'getDonationsAdmin', statusAction: 'updateDonationStatus',
    statuses: ['pending', 'verified', 'rejected'],
    searchFields: ['donorName', 'donorEmail', 'donorPhone', 'transactionId'],
    columns: [
      { key: 'donorName', label: 'দাতার নাম' },
      { key: 'amount', label: 'পরিমাণ', render: function (r) { return formatCurrencyBn(r.amount); } },
      { key: 'paymentMethod', label: 'মাধ্যম' },
      { key: 'transactionId', label: 'ট্রানজেকশন আইডি' },
      { key: 'donorPhone', label: 'ফোন' },
      { key: 'createdAt', label: 'তারিখ', render: function (r) { return formatDateBn(r.createdAt); } }
    ]
  },
  volunteers: {
    key: 'volunteers', type: 'management', title: 'ভলান্টিয়ার', idField: 'volunteerId',
    listAction: 'getVolunteersAdmin', statusAction: 'updateVolunteerStatus',
    statuses: ['pending', 'approved', 'rejected', 'inactive'],
    searchFields: ['name', 'phone', 'email', 'interest'],
    columns: [
      { key: 'name', label: 'নাম' },
      { key: 'phone', label: 'ফোন' },
      { key: 'interest', label: 'আগ্রহের ক্ষেত্র' },
      { key: 'availability', label: 'সময়' },
      { key: 'createdAt', label: 'তারিখ', render: function (r) { return formatDateBn(r.createdAt); } }
    ]
  },
  helpRequests: {
    key: 'helpRequests', type: 'management', title: 'সহায়তার আবেদন', idField: 'requestId',
    listAction: 'getHelpRequestsAdmin', statusAction: 'updateHelpRequestStatus',
    statuses: ['pending', 'reviewing', 'approved', 'rejected', 'completed'],
    searchFields: ['applicantName', 'phone', 'village', 'upazila'],
    columns: [
      { key: 'applicantName', label: 'আবেদনকারীর নাম' },
      { key: 'phone', label: 'ফোন' },
      { key: 'assistanceType', label: 'সহায়তার ধরন' },
      { key: 'monthlyIncome', label: 'মাসিক আয়', render: function (r) { return r.monthlyIncome ? formatCurrencyBn(r.monthlyIncome) : '—'; } },
      { key: 'createdAt', label: 'তারিখ', render: function (r) { return formatDateBn(r.createdAt); } }
    ]
  },
  contactMessages: {
    key: 'contactMessages', type: 'management', title: 'যোগাযোগ বার্তা', idField: 'messageId',
    listAction: 'getContactMessagesAdmin', statusAction: 'updateContactMessageStatus',
    statuses: ['new', 'read', 'replied', 'archived'],
    searchFields: ['name', 'email', 'subject', 'message'],
    columns: [
      { key: 'name', label: 'নাম' },
      { key: 'email', label: 'ইমেইল' },
      { key: 'subject', label: 'বিষয়' },
      { key: 'createdAt', label: 'তারিখ', render: function (r) { return formatDateBn(r.createdAt); } }
    ]
  }
};
