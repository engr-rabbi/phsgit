/**
 * contact.js — contact.html
 */
document.addEventListener('DOMContentLoaded', function () {
  var form = qs('#contactForm');
  if (!form) return;
  initFormSpamGuard(form);
  var submitBtn = qs('#contactSubmit');
  var successEl = qs('#contactSuccess');

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    clearFormAlert(form);

    var payload = Object.assign({
      name: qs('#cName').value.trim(),
      phone: qs('#cPhone').value.trim(),
      email: qs('#cEmail').value.trim(),
      subject: qs('#cSubject').value.trim(),
      message: qs('#cMessage').value.trim()
    }, collectSpamFields(form));

    setButtonLoading(submitBtn, true, 'পাঠানো হচ্ছে...');
    var res = await Api.apiPost('createContactMessage', payload);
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
      '<span>আপনার বার্তা পাঠানো হয়েছে। আমরা শীঘ্রই যোগাযোগ করব।</span></div>';
    toast('বার্তা পাঠানো হয়েছে।', 'success');
  });
});
