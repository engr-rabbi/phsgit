/**
 * success-stories.js — success-stories.html
 * There is no separate "story details" page in the spec, so full stories
 * are shown inline as expandable cards.
 */
document.addEventListener('DOMContentLoaded', function () {
  var listEl = qs('#storiesList');
  var paginationEl = qs('#storiesPagination');

  loadPage(1);

  async function loadPage(page) {
    renderSkeletonCards(listEl, 4);
    var res = await Api.apiGet('getSuccessStories', { page: page, pageSize: 9 });
    if (!res.success) return renderErrorState(listEl, res.error.message);
    var items = res.data.items;
    if (items.length === 0) {
      renderEmptyState(listEl, { icon: 'fa-heart', title: 'সাফল্যগাথা শীঘ্রই আসছে', text: 'আমাদের উপকারভোগীদের গল্প এখানে প্রকাশিত হবে।' });
      paginationEl.innerHTML = '';
      return;
    }
    listEl.innerHTML = items.map(storyCardHtml).join('');
    qsa('.story-toggle', listEl).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var body = qs('#' + btn.dataset.target);
        var expanded = body.classList.toggle('open');
        btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
        btn.innerHTML = expanded
          ? 'সংক্ষিপ্ত করুন <i class="fa-solid fa-chevron-up" aria-hidden="true"></i>'
          : 'পুরো গল্প পড়ুন <i class="fa-solid fa-chevron-down" aria-hidden="true"></i>';
      });
    });
    renderPagination(paginationEl, res.data.page, res.data.totalPages, loadPage);
  }

  function storyCardHtml(s) {
    var domId = 'story-' + s.storyId;
    var isLong = (s.story || '').length > 220;
    return (
      '<article class="card">' +
        '<div class="card-media">' + mediaOrPlaceholder(s.imageUrl, 'fa-user', s.beneficiaryName) + '</div>' +
        '<div class="card-body">' +
          '<span class="card-category">' + escapeHtml(s.location || 'পিংনা ইউনিয়ন') + '</span>' +
          '<h3 class="card-title">' + escapeHtml(s.title) + '</h3>' +
          '<p class="card-desc story-text' + (isLong ? '' : ' open') + '" id="' + domId + '">' + escapeHtml(s.story) + '</p>' +
          '<p style="font-size:var(--fs-xs);color:var(--color-ink-500);margin:0 0 .5rem;">— ' + escapeHtml(s.beneficiaryName) + '</p>' +
          (isLong ? '<button type="button" class="btn btn-ghost btn-sm story-toggle" data-target="' + domId + '" aria-expanded="false" style="align-self:flex-start;padding-left:0;">পুরো গল্প পড়ুন <i class="fa-solid fa-chevron-down" aria-hidden="true"></i></button>' : '') +
        '</div>' +
      '</article>'
    );
  }
});
