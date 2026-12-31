// Halaman login.html dan register.html
const MESSAGES = {
  expired: ['Sesi kamu telah berakhir, silakan login kembali.', 'error'],
  forbidden: ['Halaman Creator Studio hanya bisa dibuka oleh akun Creator. Silakan login dengan akun Creator.', 'error'],
  loggedout: ['Kamu berhasil logout.', 'success'],
  registered: ['Registrasi berhasil, silakan login.', 'success'],
};

// Login memakai fetch manual (bukan apiFetch): 401 di sini berarti email/password salah, bukan sesi berakhir
async function login(email, password) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email, password }),
    });
  } catch (e) {
    const error = new Error('Tidak dapat terhubung ke server. Pastikan backend berjalan dan CORS sudah benar.');
    error.status = 0;
    throw error;
  }

  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(result?.message || 'Login gagal');
    error.status = response.status;
    error.body = result;
    throw error;
  }

  // Respons auth tidak dibungkus { data: ... }: ambil result.token dan result.user
  Session.save(result);
  return result;
}

async function register(name, email, password) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
  } catch (e) {
    const error = new Error('Tidak dapat terhubung ke server. Pastikan backend berjalan dan CORS sudah benar.');
    error.status = 0;
    throw error;
  }
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(result?.message || 'Registrasi gagal');
    error.status = response.status;
    error.body = result;
    throw error;
  }
  return result;
}

function afterLoginRedirect(role) {
  window.location.href = role === 'creator' ? 'creator.html' : 'index.html';
}

// ---------- login.html ----------
const loginForm = document.querySelector('#login-form');
if (loginForm) {
  const alertEl = document.querySelector('#form-alert');
  const msg = MESSAGES[new URLSearchParams(location.search).get('msg')];
  if (msg) showAlert(alertEl, msg[0], msg[1]);

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const btn = loginForm.querySelector('button[type="submit"]');
    setLoading(btn, true, 'Masuk...');
    clearFieldErrors(loginForm);
    showAlert(alertEl, '');

    try {
      const result = await login(loginForm.querySelector('[name="email"]').value.trim(), loginForm.querySelector('[name="password"]').value);
      afterLoginRedirect(result.user.role);
    } catch (error) {
      if (error.status === 422) {
        showFieldErrors(loginForm, error.body.errors);
      } else if (error.status === 401) {
        showAlert(alertEl, 'Email atau password salah.');
      } else {
        showAlert(alertEl, error.message);
      }
    } finally {
      setLoading(btn, false);
    }
  });
}

// ---------- register.html ----------
const registerForm = document.querySelector('#register-form');
if (registerForm) {
  const alertEl = document.querySelector('#form-alert');

  registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const btn = registerForm.querySelector('button[type="submit"]');
    setLoading(btn, true, 'Mendaftar...');
    clearFieldErrors(registerForm);
    showAlert(alertEl, '');

    try {
      // Role TIDAK dikirim: backend selalu memberi role "user"
      await register(registerForm.querySelector('[name="name"]').value.trim(), registerForm.querySelector('[name="email"]').value.trim(), registerForm.querySelector('[name="password"]').value);
      window.location.href = 'login.html?msg=registered';
    } catch (error) {
      if (error.status === 422) {
        showFieldErrors(registerForm, error.body.errors);
      } else {
        showAlert(alertEl, error.message);
      }
    } finally {
      setLoading(btn, false);
    }
  });
}
