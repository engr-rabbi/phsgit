/**
 * admin-auth.js
 * Handles the login form on admin/login.html AND exposes session helpers
 * (AdminSession.*) used by admin-dashboard.js on the dashboard page.
 *
 * The token itself is only ever validated server-side (requireAdmin_ in
 * Code.gs) — sessionStorage here is just so the browser knows whether to
 * show the login form or the dashboard, and expires automatically when
 * the browser tab is closed.
 */
var AdminSession = (function () {
  var KEY = 'pingna_admin_session';

  function save(token, admin) {
    sessionStorage.setItem(KEY, JSON.stringify({ token: token, admin: admin, savedAt: Date.now() }));
  }
  function get() {
    try {
      var raw = sessionStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function clear() { sessionStorage.removeItem(KEY); }
  function getToken() {
    var s = get();
    return s ? s.token : null;
  }

  /** Redirects to login if there's no local session. Returns the session or null. */
  function requireSession(loginUrl) {
    var s = get();
    if (!s || !s.token) {
      window.location.href = loginUrl || 'login.html';
      return null;
    }
    return s;
  }

  return { save: save, get: get, clear: clear, getToken: getToken, requireSession: requireSession };
})();

document.addEventListener('DOMContentLoaded', function () {
  var form = qs('#adminLoginForm');
  if (!form) return;

  // Already logged in? go straight to the dashboard.
  if (AdminSession.getToken()) {
    window.location.href = 'dashboard.html';
    return;
  }

  var submitBtn = qs('#adminLoginSubmit');

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    clearFormAlert(form);

    var email = qs('#adminEmail').value.trim();
    var password = qs('#adminPassword').value;

    setButtonLoading(submitBtn, true, 'লগইন হচ্ছে...');
    var res = await Api.apiPost('adminLogin', { email: email, password: password });
    setButtonLoading(submitBtn, false);

    if (!res.success) {
      showFormAlert(form, res.error.message);
      return;
    }

    AdminSession.save(res.data.token, res.data.admin);
    window.location.href = 'dashboard.html';
  });
});
