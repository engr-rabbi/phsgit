/**
 * common.js
 * Shared UI plumbing used by every public page: header/footer injection,
 * mobile navigation, toasts, a confirm dialog, Bengali number/date
 * formatting, loading/skeleton/empty-state helpers, and lightweight form
 * utilities (spam-guard fields, button loading state, error display).
 *
 * Every page includes this after config.js + api.js and before its own
 * page-specific script (home.js, projects.js, ...).
 */

/* ---------------- tiny DOM helpers ---------------- */
function qs(sel, root) { return (root || document).querySelector(sel); }
function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

function escapeHtml(str) {
  if (str === undefined || str === null) return '';
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function debounce(fn, wait) {
  var t;
  return function () {
    var args = arguments, ctx = this;
    clearTimeout(t);
    t = setTimeout(function () { fn.apply(ctx, args); }, wait || 300);
  };
}

function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

/* ---------------- Bengali number / currency / date formatting ---------------- */
var BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toBengaliDigits(input) {
  return String(input).replace(/[0-9]/g, function (d) { return BN_DIGITS[Number(d)]; });
}

/** Groups a number the Bangladeshi/Indian way: 1500000 -> "15,00,000". */
function groupBangladeshiStyle(numStr) {
  var isNegative = numStr.charAt(0) === '-';
  if (isNegative) numStr = numStr.slice(1);
  if (numStr.length <= 3) return (isNegative ? '-' : '') + numStr;
  var lastThree = numStr.slice(-3);
  var rest = numStr.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return (isNegative ? '-' : '') + rest + ',' + lastThree;
}

/** e.g. formatCurrencyBn(150000) -> "৳ ১,৫০,০০০" */
function formatCurrencyBn(amount) {
  var n = Math.round(Number(amount) || 0);
  return '৳ ' + toBengaliDigits(groupBangladeshiStyle(String(Math.abs(n)))) + (n < 0 ? '-' : '');
}

function formatNumberBn(amount) {
  var n = Math.round(Number(amount) || 0);
  return toBengaliDigits(groupBangladeshiStyle(String(n)));
}

var BN_MONTHS = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];

function formatDateBn(isoOrDateLike) {
  if (!isoOrDateLike) return '';
  var d = new Date(isoOrDateLike);
  if (isNaN(d.getTime())) return '';
  return toBengaliDigits(d.getDate()) + ' ' + BN_MONTHS[d.getMonth()] + ', ' + toBengaliDigits(d.getFullYear());
}

/* ---------------- Header / footer injection ---------------- */
function renderHeader() {
  var cfg = window.SITE_CONFIG;
  var activePage = document.body.dataset.page || '';
  if (activePage === 'news-details') activePage = 'news'; // highlight the same nav item as the list page
  var navHtml = cfg.NAV_LINKS.map(function (link) {
    var current = link.page === activePage ? ' aria-current="page"' : '';
    return '<a href="' + cfg.BASE_PATH + link.href + '"' + current + '>' + link.label + '</a>';
  }).join('');

  var html =
    '<header class="site-header">' +
      '<div class="container header-inner">' +
        '<a class="brand" href="' + cfg.BASE_PATH + 'index.html">' +
          '<span class="brand-mark" aria-hidden="true">প</span>' +
          '<span class="brand-text">' +
            '<span class="brand-name-bn">' + cfg.ORG_NAME_BN + '</span>' +
            '<span class="brand-name-en">' + cfg.ORG_NAME_EN + '</span>' +
          '</span>' +
        '</a>' +
        '<nav class="main-nav" aria-label="প্রধান মেনু"><ul>' +
          cfg.NAV_LINKS.map(function (link) {
            var current = link.page === activePage ? ' aria-current="page"' : '';
            return '<li><a href="' + cfg.BASE_PATH + link.href + '"' + current + '>' + link.label + '</a></li>';
          }).join('') +
        '</ul></nav>' +
        '<div class="header-actions">' +
          '<a class="btn btn-accent btn-sm" href="' + cfg.BASE_PATH + 'donate.html">অনুদান দিন</a>' +
          '<button class="nav-toggle" id="navToggle" aria-expanded="false" aria-controls="mobileNav" aria-label="মেনু খুলুন">' +
            '<i class="fa-solid fa-bars" aria-hidden="true"></i>' +
          '</button>' +
        '</div>' +
      '</div>' +
      '<nav class="mobile-nav" id="mobileNav" aria-label="মোবাইল মেনু">' + navHtml + '</nav>' +
    '</header>';

  var mount = qs('#site-header');
  if (mount) mount.outerHTML = html;
}

function renderFooter() {
  var cfg = window.SITE_CONFIG;
  var year = new Date().getFullYear();
  var html =
    '<footer class="site-footer">' +
      '<div class="container">' +
        '<div class="footer-grid">' +
          '<div class="footer-brand">' +
            '<a class="brand" href="' + cfg.BASE_PATH + 'index.html" style="color:#fff;margin-bottom:.75rem;display:flex;">' +
              '<span class="brand-mark" aria-hidden="true">প</span>' +
              '<span class="brand-text"><span class="brand-name-bn" style="color:#fff;">' + cfg.ORG_NAME_BN + '</span>' +
              '<span class="brand-name-en" style="color:rgba(255,255,255,.6);">' + cfg.ORG_NAME_EN + '</span></span>' +
            '</a>' +
            '<p>' + escapeHtml(cfg.ORG_ADDRESS_BN) + '</p>' +
            '<div class="social-row">' +
              '<a href="#" aria-label="Facebook"><i class="fa-brands fa-facebook-f" aria-hidden="true"></i></a>' +
              '<a href="#" aria-label="YouTube"><i class="fa-brands fa-youtube" aria-hidden="true"></i></a>' +
              '<a href="#" aria-label="WhatsApp"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i></a>' +
            '</div>' +
          '</div>' +
          '<div class="footer-col">' +
            '<h4>দ্রুত লিংক</h4>' +
            '<ul>' +
              '<li><a href="' + cfg.BASE_PATH + 'about.html">আমাদের সম্পর্কে</a></li>' +
              '<li><a href="' + cfg.BASE_PATH + 'activities.html">কার্যক্রম</a></li>' +
              '<li><a href="' + cfg.BASE_PATH + 'projects.html">প্রকল্প</a></li>' +
              '<li><a href="' + cfg.BASE_PATH + 'gallery.html">গ্যালারি</a></li>' +
            '</ul>' +
          '</div>' +
          '<div class="footer-col">' +
            '<h4>জড়িত হোন</h4>' +
            '<ul>' +
              '<li><a href="' + cfg.BASE_PATH + 'donate.html">অনুদান দিন</a></li>' +
              '<li><a href="' + cfg.BASE_PATH + 'volunteer.html">ভলান্টিয়ার হোন</a></li>' +
              '<li><a href="' + cfg.BASE_PATH + 'help-request.html">সহায়তার আবেদন</a></li>' +
              '<li><a href="' + cfg.BASE_PATH + 'contact.html">যোগাযোগ করুন</a></li>' +
            '</ul>' +
          '</div>' +
          '<div class="footer-col">' +
            '<h4>যোগাযোগ</h4>' +
            '<ul class="footer-contact">' +
              '<li><i class="fa-solid fa-location-dot" aria-hidden="true"></i><span>' + escapeHtml(cfg.ORG_ADDRESS_BN) + '</span></li>' +
              '<li><i class="fa-solid fa-envelope" aria-hidden="true"></i><span>' + escapeHtml(cfg.ORG_EMAIL) + '</span></li>' +
              '<li><i class="fa-solid fa-phone" aria-hidden="true"></i><span>' + escapeHtml(cfg.ORG_PHONE) + '</span></li>' +
            '</ul>' +
          '</div>' +
        '</div>' +
        '<div class="footer-bottom">' +
          '<span>&copy; ' + year + ' ' + cfg.ORG_NAME_BN + '। সর্বস্বত্ব সংরক্ষিত।</span>' +
          '<span>' +
            '<a href="' + cfg.BASE_PATH + 'privacy-policy.html">গোপনীয়তা নীতি</a> · ' +
            '<a href="' + cfg.BASE_PATH + 'terms.html">শর্তাবলী</a> · ' +
            '<a href="' + cfg.BASE_PATH + 'admin/login.html">অ্যাডমিন</a>' +
          '</span>' +
        '</div>' +
      '</div>' +
    '</footer>' +
    '<button class="back-to-top" id="backToTop" aria-label="উপরে যান"><i class="fa-solid fa-arrow-up" aria-hidden="true"></i></button>' +
    '<div class="toast-region" id="toastRegion" aria-live="polite"></div>';

  var mount = qs('#site-footer');
  if (mount) mount.outerHTML = html;
}

function initMobileNav() {
  var toggle = qs('#navToggle');
  var nav = qs('#mobileNav');
  if (!toggle || !nav) return;
  toggle.addEventListener('click', function () {
    var isOpen = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    toggle.innerHTML = isOpen
      ? '<i class="fa-solid fa-xmark" aria-hidden="true"></i>'
      : '<i class="fa-solid fa-bars" aria-hidden="true"></i>';
  });
  qsa('a', nav).forEach(function (a) {
    a.addEventListener('click', function () {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.innerHTML = '<i class="fa-solid fa-bars" aria-hidden="true"></i>';
    });
  });
}

function initBackToTop() {
  var btn = qs('#backToTop');
  if (!btn) return;
  window.addEventListener('scroll', debounce(function () {
    btn.classList.toggle('visible', window.scrollY > 480);
  }, 100));
  btn.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

/* ---------------- Toasts ---------------- */
function toast(message, type) {
  var region = qs('#toastRegion');
  if (!region) return;
  var icons = { success: 'fa-circle-check', error: 'fa-circle-exclamation', info: 'fa-circle-info' };
  var el = document.createElement('div');
  el.className = 'toast ' + (type || 'info');
  el.innerHTML =
    '<i class="fa-solid ' + (icons[type] || icons.info) + '" aria-hidden="true"></i>' +
    '<span>' + escapeHtml(message) + '</span>' +
    '<button aria-label="বন্ধ করুন">&times;</button>';
  el.querySelector('button').addEventListener('click', function () { el.remove(); });
  region.appendChild(el);
  setTimeout(function () { el.remove(); }, 6000);
}

/* ---------------- Confirm dialog ---------------- */
function confirmDialog(message, opts) {
  opts = opts || {};
  return new Promise(function (resolve) {
    var overlay = qs('#confirmOverlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'modal-overlay';
      overlay.id = 'confirmOverlay';
      overlay.innerHTML =
        '<div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="confirmTitle">' +
          '<h3 id="confirmTitle"></h3><p id="confirmMsg"></p>' +
          '<div class="modal-actions">' +
            '<button class="btn btn-outline" id="confirmCancel">বাতিল</button>' +
            '<button class="btn btn-danger" id="confirmOk">নিশ্চিত করুন</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(overlay);
    }
    qs('#confirmTitle', overlay).textContent = opts.title || 'আপনি কি নিশ্চিত?';
    qs('#confirmMsg', overlay).textContent = message || '';
    var okBtn = qs('#confirmOk', overlay);
    var cancelBtn = qs('#confirmCancel', overlay);
    okBtn.textContent = opts.confirmLabel || 'নিশ্চিত করুন';
    overlay.classList.add('open');

    function cleanup(result) {
      overlay.classList.remove('open');
      okBtn.removeEventListener('click', onOk);
      cancelBtn.removeEventListener('click', onCancel);
      resolve(result);
    }
    function onOk() { cleanup(true); }
    function onCancel() { cleanup(false); }
    okBtn.addEventListener('click', onOk);
    cancelBtn.addEventListener('click', onCancel);
  });
}

/* ---------------- Loading / skeleton / empty states ---------------- */
function renderSkeletonCards(container, count) {
  if (!container) return;
  var html = '';
  for (var i = 0; i < (count || 3); i++) {
    html += '<div class="skeleton skeleton-card"></div>';
  }
  container.innerHTML = html;
}

function renderEmptyState(container, opts) {
  if (!container) return;
  opts = opts || {};
  container.innerHTML =
    '<div class="empty-state">' +
      '<i class="fa-solid ' + (opts.icon || 'fa-inbox') + '" aria-hidden="true"></i>' +
      '<h3>' + escapeHtml(opts.title || 'কিছু পাওয়া যায়নি') + '</h3>' +
      '<p>' + escapeHtml(opts.text || '') + '</p>' +
    '</div>';
}

function renderErrorState(container, message) {
  if (!container) return;
  container.innerHTML =
    '<div class="empty-state">' +
      '<i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>' +
      '<h3>তথ্য লোড করা যায়নি</h3>' +
      '<p>' + escapeHtml(message || 'সার্ভারে সংযোগ করা যাচ্ছে না। পরে আবার চেষ্টা করুন।') + '</p>' +
    '</div>';
}

/* ---------------- Pagination ---------------- */
function renderPagination(container, page, totalPages, onChange) {
  if (!container) return;
  if (totalPages <= 1) { container.innerHTML = ''; return; }
  var html = '';
  html += '<button class="page-btn" data-page="' + (page - 1) + '" ' + (page <= 1 ? 'disabled' : '') + ' aria-label="পূর্ববর্তী পৃষ্ঠা"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>';
  var start = Math.max(1, page - 2);
  var end = Math.min(totalPages, start + 4);
  for (var p = start; p <= end; p++) {
    html += '<button class="page-btn" data-page="' + p + '" aria-current="' + (p === page ? 'true' : 'false') + '">' + toBengaliDigits(p) + '</button>';
  }
  html += '<button class="page-btn" data-page="' + (page + 1) + '" ' + (page >= totalPages ? 'disabled' : '') + ' aria-label="পরবর্তী পৃষ্ঠা"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>';
  container.innerHTML = html;
  qsa('.page-btn', container).forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (btn.disabled) return;
      onChange(Number(btn.dataset.page));
    });
  });
}

/* ---------------- Form helpers ---------------- */

/** Adds a honeypot field + load-timestamp to a form for spam protection. */
function initFormSpamGuard(form) {
  if (!form) return;
  form.dataset.loadedAt = String(Date.now());
  if (!qs('[name="website"]', form)) {
    var hp = document.createElement('div');
    hp.className = 'hp-field';
    hp.innerHTML = '<label for="website_' + form.id + '">Website</label>' +
      '<input type="text" id="website_' + form.id + '" name="website" tabindex="-1" autocomplete="off">';
    form.appendChild(hp);
  }
}

function collectSpamFields(form) {
  var hp = qs('[name="website"]', form);
  return {
    website: hp ? hp.value : '',
    formLoadedAt: Number(form.dataset.loadedAt) || Date.now()
  };
}

function setButtonLoading(btn, isLoading, loadingText) {
  if (!btn) return;
  if (isLoading) {
    btn.dataset.originalHtml = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner dark" aria-hidden="true"></span> ' + escapeHtml(loadingText || 'অপেক্ষা করুন...');
  } else {
    btn.disabled = false;
    if (btn.dataset.originalHtml) btn.innerHTML = btn.dataset.originalHtml;
  }
}

function showFormAlert(container, message, type) {
  if (!container) return;
  clearFormAlert(container);
  var el = document.createElement('div');
  el.className = 'alert alert-' + (type || 'error');
  el.id = 'formAlert';
  var icon = type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation';
  el.innerHTML = '<i class="fa-solid ' + icon + '" aria-hidden="true"></i><span>' + escapeHtml(message) + '</span>';
  container.prepend(el);
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function clearFormAlert(container) {
  if (!container) return;
  var existing = qs('#formAlert', container);
  if (existing) existing.remove();
}

/** Generic status → badge class map shared by cards across pages. */
var STATUS_BADGE_MAP = {
  active: 'badge-green', completed: 'badge-blue', paused: 'badge-gold', draft: 'badge-gray',
  pending: 'badge-gold', verified: 'badge-green', rejected: 'badge-red', approved: 'badge-green',
  reviewing: 'badge-blue', inactive: 'badge-gray', published: 'badge-green'
};
var STATUS_LABEL_MAP = {
  active: 'চলমান', completed: 'সম্পন্ন', paused: 'বিরতিতে', draft: 'খসড়া',
  pending: 'অপেক্ষমাণ', verified: 'যাচাইকৃত', rejected: 'বাতিল', approved: 'অনুমোদিত',
  reviewing: 'পর্যালোচনাধীন', inactive: 'নিষ্ক্রিয়', published: 'প্রকাশিত', deleted: 'মুছে ফেলা হয়েছে',
  new: 'নতুন', read: 'পঠিত', replied: 'উত্তর দেওয়া হয়েছে', archived: 'আর্কাইভ'
};
function statusBadgeHtml(status) {
  var cls = STATUS_BADGE_MAP[status] || 'badge-gray';
  var label = STATUS_LABEL_MAP[status] || status;
  return '<span class="badge ' + cls + '">' + escapeHtml(label) + '</span>';
}

/** Shows a real <img> if imageUrl exists, otherwise a labeled placeholder tile.
 *  Used by home.js, projects.js, project-details.js, news.js,
 *  success-stories.js, and gallery.js. */
function mediaOrPlaceholder(imageUrl, icon, label) {
  if (imageUrl) {
    return '<img src="' + escapeHtml(imageUrl) + '" alt="' + escapeHtml(label || '') + '" loading="lazy">';
  }
  return '<div class="placeholder-media" role="img" aria-label="' + escapeHtml(label || 'ছবি শীঘ্রই যুক্ত হবে') + '"><i class="fa-solid ' + icon + '" aria-hidden="true"></i></div>';
}

/** Shared project card markup — used on the home page and the full projects listing. */
function projectCardHtml(p) {
  return (
    '<article class="card">' +
      '<div class="card-media">' + mediaOrPlaceholder(p.imageUrl, 'fa-hand-holding-heart', p.title) + '</div>' +
      '<div class="card-body">' +
        '<span class="card-category">' + escapeHtml(p.category) + '</span>' +
        '<h3 class="card-title">' + escapeHtml(p.title) + '</h3>' +
        '<p class="card-desc">' + escapeHtml((p.description || '').slice(0, 90)) + (p.description && p.description.length > 90 ? '…' : '') + '</p>' +
        '<div class="progress-track"><div class="progress-fill" style="width:' + p.progressPercent + '%"></div></div>' +
        '<div class="progress-row"><span>সংগৃহীত: <strong>' + formatCurrencyBn(p.collectedAmount) + '</strong></span><span>' + toBengaliDigits(Math.round(p.progressPercent)) + '%</span></div>' +
      '</div>' +
      '<div class="card-footer">' +
        '<a class="btn btn-outline btn-sm" href="project-details.html?id=' + encodeURIComponent(p.projectId) + '">বিস্তারিত</a>' +
        '<a class="btn btn-primary btn-sm" href="donate.html?projectId=' + encodeURIComponent(p.projectId) + '">অনুদান দিন</a>' +
      '</div>' +
    '</article>'
  );
}

/* ---------------- SEO tags ----------------
 * Canonical / og:url are filled in from the live URL at runtime so the
 * actual GitHub Pages domain never has to be hand-typed into 16 files.
 * <title> and the description meta tag are still set per-page in HTML,
 * since that content must be unique per page (see spec section 29).
 */
function initSeoTags() {
  var cleanUrl = window.location.href.split('?')[0].split('#')[0];
  var canonical = qs('link[rel="canonical"]');
  if (canonical) canonical.setAttribute('href', cleanUrl);
  var ogUrl = qs('meta[property="og:url"]');
  if (ogUrl) ogUrl.setAttribute('content', cleanUrl);
  var ogTitle = qs('meta[property="og:title"]');
  if (ogTitle && !ogTitle.getAttribute('content')) ogTitle.setAttribute('content', document.title);
  var ogDesc = qs('meta[property="og:description"]');
  var metaDesc = qs('meta[name="description"]');
  if (ogDesc && !ogDesc.getAttribute('content') && metaDesc) ogDesc.setAttribute('content', metaDesc.getAttribute('content'));
  var ogImage = qs('meta[property="og:image"]');
  if (ogImage && !ogImage.getAttribute('content')) {
    ogImage.setAttribute('content', window.location.origin + window.SITE_CONFIG.BASE_PATH + 'assets/images/og-default.svg');
  }
}

/* ---------------- Boot sequence common to every public page ---------------- */
document.addEventListener('DOMContentLoaded', function () {
  renderHeader();
  renderFooter();
  initMobileNav();
  initBackToTop();
  initSeoTags();
});
