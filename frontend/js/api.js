// ============================================================
// api.js: dipakai semua halaman.
// Berisi: sesi (token + role), apiFetch terpusat, dan helper UI.
// ============================================================
const API_BASE_URL = window.APP_CONFIG.API_BASE_URL;

// ---------- Sesi (localStorage) ----------
const Session = {
  getToken: () => localStorage.getItem('token'),
  getRole: () => localStorage.getItem('userRole'),
  getName: () => localStorage.getItem('userName'),
  save(result) {
    localStorage.setItem('token', result.token);
    localStorage.setItem('userRole', result.user.role);
    localStorage.setItem('userName', result.user.name);
  },
  clear() {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    localStorage.removeItem('userName');
  },
};

// Token tidak valid / kedaluwarsa / sudah logout -> bersihkan sesi lalu kembali ke login
function handleExpiredSession() {
  Session.clear();
  window.location.href = 'login.html?msg=expired';
}

// ---------- apiFetch: satu pintu untuk semua request ke backend ----------
// options.redirectOn401 = false -> jangan redirect otomatis (dipakai logout)
async function apiFetch(endpoint, options = {}) {
  const { redirectOn401 = true, ...fetchOptions } = options;
  const token = Session.getToken();

  const headers = { Accept: 'application/json', ...fetchOptions.headers };
  // FormData: biarkan browser mengisi Content-Type (lengkap dengan boundary)
  if (fetchOptions.body && !(fetchOptions.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, { ...fetchOptions, headers });
  } catch (networkError) {
    // "Failed to fetch": server mati atau diblokir CORS
    const error = new Error('Tidak dapat terhubung ke server. Pastikan backend berjalan dan CORS sudah benar.');
    error.status = 0;
    throw error;
  }

  if (response.status === 401 && redirectOn401) {
    handleExpiredSession();
    const error = new Error('Sesi berakhir, silakan login ulang.');
    error.status = 401;
    throw error;
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    const error = new Error(errorBody?.message || 'Terjadi kesalahan pada server');
    error.status = response.status;
    error.body = errorBody;
    throw error;
  }

  if (response.status === 204) return null;
  return response.json();
}

// ---------- Helper UI ----------
// Mencegah XSS: semua teks dari API dimasukkan lewat fungsi ini sebelum masuk innerHTML
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

function showAlert(el, message, type = 'error') {
  if (!el) return;
  el.textContent = message;
  el.className = `alert alert-${type}`;
  el.hidden = !message;
}

function clearFieldErrors(form) {
  form.querySelectorAll('.field-error').forEach((el) => { el.textContent = ''; });
}

// errors: { field: ['pesan', ...] } dari respons 422 Laravel
function showFieldErrors(form, errors = {}) {
  Object.entries(errors).forEach(([field, messages]) => {
    const el = form.querySelector(`#error-${field}`);
    if (el) el.textContent = messages[0];
  });
}

function setLoading(button, isLoading, loadingText = 'Memproses...') {
  if (isLoading) {
    button.dataset.label = button.textContent;
    button.textContent = loadingText;
    button.disabled = true;
  } else {
    button.textContent = button.dataset.label || button.textContent;
    button.disabled = false;
  }
}
