/**
 * donate.js — donate.html
 * Phase 1 uses MANUAL payment verification (see spec §13): the donor pays
 * via bKash/Nagad/Rocket/bank transfer using the organization's own
 * account details (configured by an admin in the Settings sheet — never
 * hard-coded here), submits the form with their transaction ID, and an
 * admin later verifies it from the dashboard.
 */
document.addEventListener('DOMContentLoaded', async function () {
  var form = qs('#donateForm');
  if (!form) return;
  initFormSpamGuard(form);

  var projectSelect = qs('#donationProject');
  var methodInputs = qsa('input[name="paymentMethod"]', form);
  var paymentInfoEl = qs('#paymentInstructions');
  var submitBtn = qs('#donateSubmit');
  var successEl = qs('#donateSuccess');

  var settingsRes = await Api.apiGet('getSettings', {});
  var settings = settingsRes.success ? settingsRes.data : {};

  loadProjects();
  renderPaymentInstructions(settings, currentMethod());
  methodInputs.forEach(function (input) {
    input.addEventListener('change', function () { renderPaymentInstructions(settings, currentMethod()); });
  });

  var presetProjectId = getQueryParam('projectId');

  async function loadProjects() {
    var res = await Api.apiGet('getProjects', {});
    if (!res.success) return;
    projectSelect.innerHTML = '<option value="">সাধারণ তহবিল (নির্দিষ্ট প্রকল্প নয়)</option>' +
      res.data.map(function (p) {
        return '<option value="' + escapeHtml(p.projectId) + '">' + escapeHtml(p.title) + '</option>';
      }).join('');
    if (presetProjectId) projectSelect.value = presetProjectId;
  }

  function currentMethod() {
    var checked = methodInputs.filter(function (i) { return i.checked; })[0];
    return checked ? checked.value : '';
  }

  function renderPaymentInstructions(settings, method) {
    if (!paymentInfoEl) return;
    if (!method) { paymentInfoEl.innerHTML = ''; return; }
    var keyMap = { bKash: 'bkash_number', Nagad: 'nagad_number', Rocket: 'rocket_number', 'Bank Transfer': 'bank_details' };
    var key = keyMap[method];
    var value = key ? settings[key] : '';
    if (value) {
      paymentInfoEl.innerHTML = '<div class="alert alert-info"><i class="fa-solid fa-circle-info" aria-hidden="true"></i><span><strong>' + escapeHtml(method) + '</strong> এ পাঠান: ' + escapeHtml(value) + '। পাঠানোর পর নিচে ট্রানজেকশন আইডি লিখুন।</span></div>';
    } else {
      paymentInfoEl.innerHTML = '<div class="alert alert-info"><i class="fa-solid fa-circle-info" aria-hidden="true"></i><span>' + escapeHtml(method) + ' এর বিস্তারিত জানতে আমাদের সাথে <a href="contact.html">যোগাযোগ করুন</a>। অনুদান পাঠানোর পর ট্রানজেকশন আইডি নিচে লিখুন।</span></div>';
    }
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    clearFormAlert(form);

    var payload = Object.assign({
      donorName: qs('#donorName').value.trim(),
      donorEmail: qs('#donorEmail').value.trim(),
      donorPhone: qs('#donorPhone').value.trim(),
      amount: Number(qs('#donationAmount').value),
      paymentMethod: currentMethod(),
      transactionId: qs('#transactionId').value.trim(),
      projectId: projectSelect.value,
      donorMessage: qs('#donorMessage').value.trim(),
      anonymous: qs('#anonymousDonation').checked
    }, collectSpamFields(form));

    if (!qs('#termsCheck').checked) {
      showFormAlert(form, 'অনুদান দেওয়ার আগে শর্তাবলীতে সম্মত হতে হবে।');
      return;
    }

    setButtonLoading(submitBtn, true, 'সংরক্ষণ হচ্ছে...');
    var res = await Api.apiPost('createDonation', payload);
    setButtonLoading(submitBtn, false);

    if (!res.success) {
      showFormAlert(form, res.error.message);
      toast(res.error.message, 'error');
      return;
    }

    form.hidden = true;
    successEl.hidden = false;
    successEl.innerHTML =
      '<div class="alert alert-success"><i class="fa-solid fa-circle-check" aria-hidden="true"></i>' +
      '<span>ধন্যবাদ! আপনার অনুদান রেফারেন্স নম্বর: <strong>' + escapeHtml(res.data.donationId) + '</strong>। ' +
      'যাচাইয়ের পর এটি নিশ্চিত করা হবে। প্রশ্ন থাকলে এই নম্বরটি উল্লেখ করে <a href="contact.html">যোগাযোগ করুন</a>।</span></div>';
    toast('অনুদানের জন্য ধন্যবাদ!', 'success');
  });
});
