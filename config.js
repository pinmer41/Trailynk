// Resolve API and media URLs from this page's host so LAN clients call XAMPP,
// not their own localhost. Pages under /web share the sibling api/assets dirs.
const API_BASE = new URL('../api/', window.location.href).href;
const ASSETS_BASE = new URL('../assets/', window.location.href).href;

const Api = {
  url(path) { return API_BASE + path; },
  trailGpxUrl(filename) { return filename ? ASSETS_BASE + 'trails/' + filename : null; },
  trailImageUrl(filename) { return filename ? ASSETS_BASE + 'trail_images/' + filename : null; },
  geotagImageUrl(filename) { return filename ? ASSETS_BASE + 'geotags/' + filename : null; },

  async postForm(path, formData) {
    const res = await fetch(this.url(path), { method: 'POST', body: formData, credentials: 'same-origin' });
    return res.json();
  },

  async get(path) {
    const res = await fetch(this.url(path), { credentials: 'same-origin' });
    return res.json();
  },

  async postJson(path, body) {
    const res = await fetch(this.url(path), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      credentials: 'same-origin',
    });
    return res.json();
  },
};

// Very simple client-side gate (mirrors the rest of this project, which
// has no server-side session/token layer either). Swap in real PHP
// sessions or JWT before deploying anywhere public.
function requireAdminAuth() {
  if (sessionStorage.getItem('trailynk_admin_logged_in') !== '1') {
    window.location.href = 'index.html';
  }
}

function logoutAdmin() {
  sessionStorage.removeItem('trailynk_admin_logged_in');
  sessionStorage.removeItem('trailynk_admin_username');
  window.location.href = 'index.html';
}
