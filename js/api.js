/**
 * api.js
 * The ONLY place in the frontend that calls fetch() against the backend.
 * Every page/JS module should go through apiGet() / apiPost() instead of
 * writing its own fetch() calls, so error handling and the CORS
 * workaround stay in one place.
 *
 * CORS note: POST requests are sent with Content-Type: text/plain so the
 * browser treats them as a CORS "simple request" and never sends a
 * preflight OPTIONS request (which Apps Script cannot answer correctly).
 * See PHASE1-DOCUMENTATION.md → Troubleshooting for details.
 */

var Api = (function () {
  function buildUrl(action, params) {
    var url = new URL(window.SITE_CONFIG.WEB_APP_URL);
    url.searchParams.set('action', action);
    Object.keys(params || {}).forEach(function (key) {
      var value = params[key];
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, value);
      }
    });
    return url.toString();
  }

  function normalizeError(err) {
    return {
      success: false,
      error: {
        code: 'NETWORK_ERROR',
        message: 'ইন্টারনেট সংযোগ পরীক্ষা করুন অথবা কিছুক্ষণ পর আবার চেষ্টা করুন। (' + (err && err.message ? err.message : 'unknown') + ')'
      }
    };
  }

  /** Public GET (read-only) request. Returns the parsed API envelope. */
  async function apiGet(action, params) {
    try {
      var response = await fetch(buildUrl(action, params), { method: 'GET' });
      return await response.json();
    } catch (err) {
      return normalizeError(err);
    }
  }

  /**
   * POST request (public write or admin action).
   * @param {string} action
   * @param {object} payload
   * @param {string} [token] - admin session token, omit for public actions
   */
  async function apiPost(action, payload, token) {
    try {
      var body = { action: action, payload: payload || {} };
      if (token) body.token = token;
      var response = await fetch(window.SITE_CONFIG.WEB_APP_URL, {
        method: 'POST',
        // IMPORTANT: text/plain avoids a CORS preflight (see note above).
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(body)
      });
      return await response.json();
    } catch (err) {
      return normalizeError(err);
    }
  }

  return { apiGet: apiGet, apiPost: apiPost };
})();
