/**
 * home.js — index.html only.
 * Loads projects, success stories, news, gallery, and settings in parallel
 * and fills in the dynamic sections. Activities/Services on the home page
 * are static content (there is no Activities/Services sheet in the
 * database — see spec section 16), so they are written directly in HTML.
 */
document.addEventListener('DOMContentLoaded', async function () {
  var projectsEl = qs('#homeProjects');
  var storiesEl = qs('#homeStories');
  var newsEl = qs('#homeNews');
  var galleryEl = qs('#homeGallery');
  var statsEl = qs('#homeStats');

  renderSkeletonCards(projectsEl, 3);
  renderSkeletonCards(storiesEl, 3);
  renderSkeletonCards(newsEl, 3);

  var results = await Promise.all([
    Api.apiGet('getProjects', {}),
    Api.apiGet('getSuccessStories', { page: 1, pageSize: 3 }),
    Api.apiGet('getNews', { page: 1, pageSize: 3 }),
    Api.apiGet('getGallery', { page: 1, pageSize: 6 }),
    Api.apiGet('getSettings', {})
  ]);

  renderStats(statsEl, results[0], results[4]);
  renderProjects(projectsEl, results[0]);
  renderStories(storiesEl, results[1]);
  renderNews(newsEl, results[2]);
  renderGalleryPreview(galleryEl, results[3]);
});

function renderStats(container, projectsRes, settingsRes) {
  if (!container) return;
  var projects = (projectsRes && projectsRes.success) ? projectsRes.data : [];
  var totalBeneficiaries = projects.reduce(function (s, p) { return s + (Number(p.beneficiaryCount) || 0); }, 0);
  var totalCollected = projects.reduce(function (s, p) { return s + (Number(p.collectedAmount) || 0); }, 0);
  var settings = (settingsRes && settingsRes.success) ? settingsRes.data : {};

  var stats = [
    { value: formatNumberBn(projects.length), label: 'সক্রিয় ও সম্পন্ন প্রকল্প' },
    { value: formatNumberBn(totalBeneficiaries), label: 'উপকারভোগী পরিবার' },
    { value: formatCurrencyBn(totalCollected), label: 'সংগৃহীত অনুদান' },
    { value: settings.stat_founding_year ? formatNumberBn(new Date().getFullYear() - Number(settings.stat_founding_year)) : '১', label: settings.stat_founding_year ? 'বছর ধরে কার্যক্রম' : 'ইউনিয়নে সক্রিয়' }
  ];

  container.innerHTML = stats.map(function (s) {
    return '<div class="stat-card"><div class="stat-value">' + s.value + '</div><div class="stat-label">' + escapeHtml(s.label) + '</div></div>';
  }).join('');
}

function renderProjects(container, res) {
  if (!container) return;
  if (!res.success) return renderErrorState(container, res.error.message);
  var projects = res.data.slice(0, 3);
  if (projects.length === 0) return renderEmptyState(container, { icon: 'fa-folder-open', title: 'শীঘ্রই নতুন প্রকল্প যুক্ত হবে', text: 'আমাদের প্রকল্পগুলো এখানে প্রদর্শিত হবে।' });
  container.innerHTML = projects.map(projectCardHtml).join('');
}

function renderStories(container, res) {
  if (!container) return;
  if (!res.success) return renderErrorState(container, res.error.message);
  var items = (res.data && res.data.items) || [];
  if (items.length === 0) return renderEmptyState(container, { icon: 'fa-heart', title: 'সাফল্যগাথা শীঘ্রই আসছে', text: '' });
  container.innerHTML = items.map(function (s) {
    return (
      '<article class="card">' +
        '<div class="card-media">' + mediaOrPlaceholder(s.imageUrl, 'fa-user', s.beneficiaryName) + '</div>' +
        '<div class="card-body">' +
          '<span class="card-category">' + escapeHtml(s.location || 'পিংনা ইউনিয়ন') + '</span>' +
          '<h3 class="card-title">' + escapeHtml(s.title) + '</h3>' +
          '<p class="card-desc">' + escapeHtml((s.story || '').slice(0, 100)) + (s.story && s.story.length > 100 ? '…' : '') + '</p>' +
        '</div>' +
        '<div class="card-footer"><a class="btn btn-ghost btn-sm" href="success-stories.html">পুরো গল্প পড়ুন <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a></div>' +
      '</article>'
    );
  }).join('');
}

function renderNews(container, res) {
  if (!container) return;
  if (!res.success) return renderErrorState(container, res.error.message);
  var items = (res.data && res.data.items) || [];
  if (items.length === 0) return renderEmptyState(container, { icon: 'fa-newspaper', title: 'কোনো সংবাদ নেই', text: '' });
  container.innerHTML = items.map(function (n) {
    return (
      '<article class="card">' +
        '<div class="card-media">' + mediaOrPlaceholder(n.imageUrl, 'fa-newspaper', n.title) + '</div>' +
        '<div class="card-body">' +
          '<span class="card-category">' + formatDateBn(n.publishedDate) + '</span>' +
          '<h3 class="card-title">' + escapeHtml(n.title) + '</h3>' +
          '<p class="card-desc">' + escapeHtml(n.summary || '') + '</p>' +
        '</div>' +
        '<div class="card-footer"><a class="btn btn-ghost btn-sm" href="news-details.html?id=' + encodeURIComponent(n.newsId) + '">বিস্তারিত পড়ুন <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a></div>' +
      '</article>'
    );
  }).join('');
}

function renderGalleryPreview(container, res) {
  if (!container) return;
  if (!res.success || !((res.data && res.data.items) || []).length) {
    return renderEmptyState(container, { icon: 'fa-images', title: 'গ্যালারি শীঘ্রই আসছে', text: '' });
  }
  var items = res.data.items;
  container.innerHTML = items.map(function (g) {
    return '<a class="gallery-thumb" href="gallery.html" aria-label="' + escapeHtml(g.title) + '"><div class="card-media">' + mediaOrPlaceholder(g.imageUrl, 'fa-image', g.title) + '</div></a>';
  }).join('');
}
