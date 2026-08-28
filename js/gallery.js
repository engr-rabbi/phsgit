/**
 * gallery.js — gallery.html
 */
document.addEventListener('DOMContentLoaded', function () {
  var gridEl = qs('#galleryGrid');
  var paginationEl = qs('#galleryPagination');
  var filterEl = qs('#galleryCategoryFilter');
  var lightbox = qs('#lightbox');
  var currentCategory = '';

  ensureLightbox();
  loadPage(1);

  if (filterEl) {
    filterEl.addEventListener('change', function () {
      currentCategory = filterEl.value;
      loadPage(1);
    });
  }

  async function loadPage(page) {
    renderSkeletonCards(gridEl, 8);
    var res = await Api.apiGet('getGallery', { page: page, pageSize: 12, category: currentCategory });
    if (!res.success) return renderErrorState(gridEl, res.error.message);
    var items = res.data.items;

    if (page === 1 && filterEl && filterEl.options.length <= 1) {
      populateCategories();
    }

    if (items.length === 0) {
      renderEmptyState(gridEl, { icon: 'fa-images', title: 'কোনো ছবি পাওয়া যায়নি', text: 'অন্য একটি বিভাগ নির্বাচন করে দেখুন।' });
      paginationEl.innerHTML = '';
      return;
    }
    gridEl.innerHTML = items.map(function (g) {
      return (
        '<button type="button" class="gallery-item" data-img="' + escapeHtml(g.imageUrl || '') + '" data-title="' + escapeHtml(g.title) + '" data-desc="' + escapeHtml(g.description || '') + '" style="border:none;padding:0;cursor:pointer;text-align:left;">' +
          '<div class="card"><div class="card-media">' + mediaOrPlaceholder(g.imageUrl, 'fa-image', g.title) + '</div>' +
          '<div class="card-body" style="padding:.85rem 1rem;"><h4 class="card-title" style="font-size:var(--fs-sm);margin:0;">' + escapeHtml(g.title) + '</h4></div></div>' +
        '</button>'
      );
    }).join('');
    qsa('.gallery-item', gridEl).forEach(function (item) {
      item.addEventListener('click', function () { openLightbox(item.dataset); });
    });
    renderPagination(paginationEl, res.data.page, res.data.totalPages, loadPage);
  }

  async function populateCategories() {
    var res = await Api.apiGet('getGallery', { page: 1, pageSize: 200 });
    if (!res.success) return;
    var categories = Array.from(new Set(res.data.items.map(function (g) { return g.category; }).filter(Boolean)));
    filterEl.innerHTML = '<option value="">সব বিভাগ</option>' +
      categories.map(function (c) { return '<option value="' + escapeHtml(c) + '">' + escapeHtml(c) + '</option>'; }).join('');
  }

  function ensureLightbox() {
    if (lightbox) return;
    lightbox = document.createElement('div');
    lightbox.className = 'modal-overlay';
    lightbox.id = 'lightbox';
    lightbox.innerHTML =
      '<div class="modal modal-lg" role="dialog" aria-modal="true" aria-labelledby="lightboxTitle">' +
        '<div id="lightboxMedia" style="border-radius:var(--radius-md);overflow:hidden;margin-bottom:1rem;aspect-ratio:16/10;"></div>' +
        '<h3 id="lightboxTitle"></h3><p id="lightboxDesc"></p>' +
        '<div class="modal-actions"><button class="btn btn-outline" id="lightboxClose">বন্ধ করুন</button></div>' +
      '</div>';
    document.body.appendChild(lightbox);
    qs('#lightboxClose', lightbox).addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', function (e) { if (e.target === lightbox) closeLightbox(); });
  }

  function openLightbox(data) {
    qs('#lightboxMedia', lightbox).innerHTML = mediaOrPlaceholder(data.img, 'fa-image', data.title);
    qs('#lightboxTitle', lightbox).textContent = data.title;
    qs('#lightboxDesc', lightbox).textContent = data.desc || '';
    lightbox.classList.add('open');
  }
  function closeLightbox() { lightbox.classList.remove('open'); }
});
