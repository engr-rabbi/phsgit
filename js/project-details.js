/**
 * project-details.js — project-details.html?id=PRJ-xxxx
 */
document.addEventListener('DOMContentLoaded', async function () {
  var container = qs('#projectDetail');
  var id = getQueryParam('id');

  if (!id) {
    return renderErrorState(container, 'কোনো প্রকল্প নির্বাচন করা হয়নি। প্রকল্প তালিকা থেকে একটি প্রকল্প নির্বাচন করুন।');
  }

  container.innerHTML = '<div class="loading-row"><span class="spinner dark"></span> লোড হচ্ছে...</div>';
  var res = await Api.apiGet('getProjectById', { projectId: id });

  if (!res.success || !res.data) {
    return renderErrorState(container, 'এই প্রকল্পটি খুঁজে পাওয়া যায়নি। এটি সরিয়ে ফেলা হয়ে থাকতে পারে।');
  }

  var p = res.data;
  document.title = p.title + ' — পিংনা হিতৈষী সংঘ';
  var metaDesc = qs('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', (p.description || '').slice(0, 155));

  container.innerHTML =
    '<div class="two-col">' +
      '<div>' +
        '<div class="card-media" style="border-radius:var(--radius-lg);margin-bottom:1.5rem;">' + mediaOrPlaceholder(p.imageUrl, 'fa-hand-holding-heart', p.title) + '</div>' +
        '<span class="card-category">' + escapeHtml(p.category) + '</span> ' + statusBadgeHtml(p.status) +
        '<h1 style="margin-top:.5rem;">' + escapeHtml(p.title) + '</h1>' +
        '<div class="card-meta" style="margin-bottom:1rem;">' +
          '<span><i class="fa-solid fa-location-dot" aria-hidden="true"></i> ' + escapeHtml(p.location || '—') + '</span>' +
          '<span><i class="fa-solid fa-users" aria-hidden="true"></i> ' + formatNumberBn(p.beneficiaryCount) + ' জন উপকারভোগী</span>' +
          (p.startDate ? '<span><i class="fa-solid fa-calendar" aria-hidden="true"></i> ' + formatDateBn(p.startDate) + '</span>' : '') +
        '</div>' +
        '<p style="white-space:pre-line;">' + escapeHtml(p.description) + '</p>' +
      '</div>' +
      '<aside>' +
        '<div class="form-card">' +
          '<h3>অর্থায়নের অগ্রগতি</h3>' +
          '<div class="progress-track"><div class="progress-fill" style="width:' + p.progressPercent + '%"></div></div>' +
          '<div class="progress-row" style="margin-bottom:1rem;">' +
            '<span>সংগৃহীত: <strong>' + formatCurrencyBn(p.collectedAmount) + '</strong></span>' +
            '<span>লক্ষ্যমাত্রা: ' + formatCurrencyBn(p.targetAmount) + '</span>' +
          '</div>' +
          '<div class="stat-card" style="background:var(--color-paddy-50);border-color:var(--color-line);margin-bottom:1.25rem;">' +
            '<div class="stat-value" style="color:var(--color-paddy-700);">' + formatCurrencyBn(p.remainingAmount) + '</div>' +
            '<div class="stat-label" style="color:var(--color-ink-500);">এখনও প্রয়োজন</div>' +
          '</div>' +
          '<a class="btn btn-primary btn-block" href="donate.html?projectId=' + encodeURIComponent(p.projectId) + '">এই প্রকল্পে অনুদান দিন</a>' +
          '<a class="btn btn-outline btn-block" style="margin-top:.6rem;" href="volunteer.html">ভলান্টিয়ার হয়ে যুক্ত হোন</a>' +
        '</aside>' +
      '</div>' +
    '</div>';
});
