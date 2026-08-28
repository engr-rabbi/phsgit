/**
 * help-request.js — help-request.html
 * If a file is attached, it is uploaded to Drive first (uploadFileToDrive),
 * and the returned fileUrl is then sent as attachmentUrl with
 * createHelpRequest. Nothing here echoes the applicant's data back beyond
 * a reference number — the backend never returns full help-request
 * details through any public action either (see HelpRequests.gs).
 */
document.addEventListener('DOMContentLoaded', function () {
  var form = qs('#helpForm');
  if (!form) return;
  initFormSpamGuard(form);

  var typeSelect = qs('#hrAssistanceType');
  if (typeSelect) {
    typeSelect.innerHTML = '<option value="">নির্বাচন করুন</option>' +
      window.SITE_CONFIG.ASSISTANCE_TYPES.map(function (t) { return '<option value="' + escapeHtml(t) + '">' + escapeHtml(t) + '</option>'; }).join('');
  }

  var fileInput = qs('#hrAttachment');
  var fileDrop = qs('#hrFileDrop');
  var filePreview = qs('#hrFilePreview');
  var selectedFile = null;

  if (fileDrop && fileInput) {
    fileDrop.addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', function () {
      selectedFile = fileInput.files[0] || null;
      if (selectedFile) {
        filePreview.innerHTML = '<i class="fa-solid fa-paperclip" aria-hidden="true"></i> ' + escapeHtml(selectedFile.name) +
          ' <button type="button" class="btn-ghost btn-sm" id="hrRemoveFile" style="border:none;background:none;color:var(--color-danger);cursor:pointer;">সরান</button>';
        qs('#hrRemoveFile').addEventListener('click', function () {
          selectedFile = null; fileInput.value = ''; filePreview.innerHTML = '';
        });
      }
    });
  }

  var submitBtn = qs('#helpSubmit');
  var successEl = qs('#helpSuccess');

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    clearFormAlert(form);
    setButtonLoading(submitBtn, true, 'জমা হচ্ছে...');

    var attachmentUrl = '';
    if (selectedFile) {
      if (selectedFile.size > 5 * 1024 * 1024) {
        setButtonLoading(submitBtn, false);
        showFormAlert(form, 'ফাইলের আকার সর্বোচ্চ ৫ MB এর মধ্যে হতে হবে।');
        return;
      }
      var base64 = await readFileAsBase64(selectedFile);
      var uploadRes = await Api.apiPost('uploadFileToDrive', {
        fileData: base64, fileName: selectedFile.name, mimeType: selectedFile.type
      });
      if (!uploadRes.success) {
        setButtonLoading(submitBtn, false);
        showFormAlert(form, uploadRes.error.message);
        return;
      }
      attachmentUrl = uploadRes.data.fileUrl;
    }

    var payload = Object.assign({
      applicantName: qs('#hrName').value.trim(),
      phone: qs('#hrPhone').value.trim(),
      village: qs('#hrVillage').value.trim(),
      union: qs('#hrUnion').value.trim(),
      upazila: qs('#hrUpazila').value.trim(),
      district: qs('#hrDistrict').value.trim(),
      familyMembers: qs('#hrFamilyMembers').value,
      monthlyIncome: qs('#hrMonthlyIncome').value,
      assistanceType: typeSelect.value,
      description: qs('#hrDescription').value.trim(),
      attachmentUrl: attachmentUrl
    }, collectSpamFields(form));

    var res = await Api.apiPost('createHelpRequest', payload);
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
      '<span>আবেদন সফলভাবে জমা হয়েছে। আপনার আবেদন নম্বর: <strong>' + escapeHtml(res.data.requestId) + '</strong>। ' +
      'অনুগ্রহ করে এই নম্বরটি সংরক্ষণ করুন — ভবিষ্যতে যোগাযোগের সময় এটি প্রয়োজন হবে।</span></div>';
    toast('আবেদন সফলভাবে জমা হয়েছে।', 'success');
  });
});

function readFileAsBase64(file) {
  return new Promise(function (resolve, reject) {
    var reader = new FileReader();
    reader.onload = function () { resolve(reader.result); };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
