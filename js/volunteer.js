/**
 * volunteer.js — volunteer.html
 */
document.addEventListener('DOMContentLoaded', function () {
  var form = qs('#volunteerForm');
  if (!form) return;
  initFormSpamGuard(form);
  var submitBtn = qs('#volunteerSubmit');
  var successEl = qs('#volunteerSuccess');

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    clearFormAlert(form);

    var payload = Object.assign({
      name: qs('#volName').value.trim(),
      phone: qs('#volPhone').value.trim(),
      email: qs('#volEmail').value.trim(),
      address: qs('#volAddress').value.trim(),
      interest: qs('#volInterest').value.trim(),
      experience: qs('#volExperience').value.trim(),
      availability: qs('#volAvailability').value.trim()
    }, collectSpamFields(form));

    setButtonLoading(submitBtn, true, 'জমা হচ্ছে...');
    var res = await Api.apiPost('createVolunteer', payload);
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
      '<span>আবেদনের জন্য ধন্যবাদ! আপনার আবেদন নম্বর: <strong>' + escapeHtml(res.data.volunteerId) + '</strong>। ' +
      'আমাদের টিম শীঘ্রই আপনার সাথে যোগাযোগ করবে।</span></div>';
    toast('আবেদন সফলভাবে জমা হয়েছে।', 'success');
  });
});
