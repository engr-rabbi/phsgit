/**
 * news.js — shared by news.html (list) and news-details.html (single
 * article), distinguished by document.body.dataset.page.
 */
document.addEventListener('DOMContentLoaded', function () {
  var page = document.body.dataset.page;
  if (page === 'news-details') {
    loadNewsDetail();
  } else {
    initNewsList();
  }
});

function initNewsList() {
  var listEl = qs('#newsList');
  var paginationEl = qs('#newsPagination');
  var currentPage = 1;

  loadPage(1);

  async function loadPage(page) {
    currentPage = page;
    renderSkeletonCards(listEl, 6);
    var res = await Api.apiGet('getNews', { page: page, pageSize: window.SITE_CONFIG.DEFAULT_PAGE_SIZE });
    if (!res.success) return renderErrorState(listEl, res.error.message);
    var items = res.data.items;
    if (items.length === 0) {
      renderEmptyState(listEl, { icon: 'fa-newspaper', title: 'কোনো সংবাদ নেই', text: 'শীঘ্রই নতুন সংবাদ যুক্ত হবে।' });
      paginationEl.innerHTML = '';
      return;
    }
    listEl.innerHTML = items.map(function (n) {
      return (
        '<article class="card">' +
          '<div class="card-media">' + mediaOrPlaceholder(n.imageUrl, 'fa-newspaper', n.title) + '</div>' +
          '<div class="card-body">' +
            '<span class="card-category">' + formatDateBn(n.publishedDate) + '</span>' +
            '<h3 class="card-title">' + escapeHtml(n.title) + '</h3>' +
            '<p class="card-desc">' + escapeHtml(n.summary || '') + '</p>' +
          '</div>' +
          '<div class="card-footer"><a class="btn btn-outline btn-sm" href="news-details.html?id=' + encodeURIComponent(n.newsId) + '">বিস্তারিত পড়ুন</a></div>' +
        '</article>'
      );
    }).join('');
    renderPagination(paginationEl, res.data.page, res.data.totalPages, loadPage);
  }
}

async function loadNewsDetail() {
  var container = qs('#newsDetail');
  var id = getQueryParam('id');
  if (!id) return renderErrorState(container, 'কোনো সংবাদ নির্বাচন করা হয়নি।');

  container.innerHTML = '<div class="loading-row"><span class="spinner dark"></span> লোড হচ্ছে...</div>';
  var res = await Api.apiGet('getNewsById', { newsId: id });
  if (!res.success || !res.data) {
    return renderErrorState(container, 'এই সংবাদটি খুঁজে পাওয়া যায়নি।');
  }
  var n = res.data;
  document.title = n.title + ' — পিংনা হিতৈষী সংঘ';
  var metaDesc = qs('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', (n.summary || '').slice(0, 155));

  container.innerHTML =
    '<span class="badge badge-green">' + formatDateBn(n.publishedDate) + '</span>' +
    '<h1 style="margin-top:.75rem;">' + escapeHtml(n.title) + '</h1>' +
    '<div class="card-media" style="border-radius:var(--radius-lg);margin:1.25rem 0;max-height:420px;">' + mediaOrPlaceholder(n.imageUrl, 'fa-newspaper', n.title) + '</div>' +
    '<p style="white-space:pre-line;font-size:var(--fs-md);">' + escapeHtml(n.content) + '</p>' +
    '<a class="btn btn-outline" href="news.html"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> সব সংবাদ দেখুন</a>';
}
