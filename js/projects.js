/**
 * projects.js — projects.html
 * Loads all public projects, offers a client-side category filter (the
 * backend also accepts ?category= directly since getProjects_ supports it).
 */
document.addEventListener('DOMContentLoaded', function () {
  var listEl = qs('#projectsList');
  var filterEl = qs('#categoryFilter');
  var allProjects = [];

  loadProjects();

  if (filterEl) {
    filterEl.addEventListener('change', function () {
      var val = filterEl.value;
      var filtered = val ? allProjects.filter(function (p) { return p.category === val; }) : allProjects;
      renderList(filtered);
    });
  }

  async function loadProjects() {
    renderSkeletonCards(listEl, 6);
    var res = await Api.apiGet('getProjects', {});
    if (!res.success) return renderErrorState(listEl, res.error.message);
    allProjects = res.data;
    populateCategoryFilter(allProjects);
    renderList(allProjects);
  }

  function populateCategoryFilter(projects) {
    if (!filterEl) return;
    var categories = Array.from(new Set(projects.map(function (p) { return p.category; }).filter(Boolean)));
    filterEl.innerHTML = '<option value="">সব ধরনের প্রকল্প</option>' +
      categories.map(function (c) { return '<option value="' + escapeHtml(c) + '">' + escapeHtml(c) + '</option>'; }).join('');
  }

  function renderList(projects) {
    if (!listEl) return;
    if (projects.length === 0) {
      return renderEmptyState(listEl, { icon: 'fa-folder-open', title: 'কোনো প্রকল্প পাওয়া যায়নি', text: 'অন্য একটি বিভাগ নির্বাচন করে দেখুন।' });
    }
    listEl.innerHTML = projects.map(projectCardHtml).join('');
  }
});
