// Navigasi dirender dari JS supaya sama di semua halaman.
// Menu Creator Studio hanya tampil untuk role creator (kosmetik; proteksi sebenarnya di backend).
function renderNavigation() {
  const header = document.querySelector('#site-header');
  if (!header) return;

  const token = Session.getToken();
  const role = Session.getRole();
  const current = location.pathname.split('/').pop() || 'index.html';
  const active = (page) => (current === page ? 'active' : '');

  header.innerHTML = `
    <div class="container nav">
      <a class="brand" href="index.html">Flip<span>Play</span></a>
      <nav class="nav-links">
        <a class="${active('index.html')}" href="index.html">Beranda</a>
        <a id="creator-studio-menu" class="${active('creator.html')} ${role === 'creator' ? '' : 'hidden'}" href="creator.html">Creator Studio</a>
      </nav>
      <div class="nav-user">
        ${token
          ? `<span class="muted">Halo, <strong>${escapeHtml(Session.getName() || 'pengguna')}</strong> <em class="role-badge">${escapeHtml(role)}</em></span>
             <button id="logout-btn" class="btn btn-ghost" type="button">Logout</button>`
          : `<a class="btn btn-ghost" href="login.html">Login</a>
             <a class="btn btn-primary" href="register.html">Daftar</a>`}
      </div>
    </div>`;

  document.querySelector('#logout-btn')?.addEventListener('click', logout);
}

// Panggil endpoint logout (token masuk blacklist), lalu hapus sesi di client
async function logout() {
  try {
    await apiFetch('/auth/logout', { method: 'POST', redirectOn401: false });
  } catch (error) {
    // Tetap lanjut: sesi lokal harus dibersihkan walau request gagal
  } finally {
    Session.clear();
    window.location.href = 'login.html?msg=loggedout';
  }
}

document.addEventListener('DOMContentLoaded', renderNavigation);
