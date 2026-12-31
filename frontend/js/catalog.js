// Halaman utama: katalog publik GET /api/media (tanpa login), dengan filter dan pagination
const state = { page: 1, search: '', type: '' };

const listEl = document.querySelector('#media-list');
const statusEl = document.querySelector('#status-message');
const paginationEl = document.querySelector('#pagination');

function mediaCard(item) {
  const thumb = item.thumbnail_url
    ? `<img src="${escapeHtml(item.thumbnail_url)}" alt="Thumbnail ${escapeHtml(item.title)}" loading="lazy">`
    : '<div class="thumb-placeholder">Tanpa thumbnail</div>';

  return `
    <article class="card">
      <div class="thumb">${thumb}</div>
      <div class="card-body">
        <h3>${escapeHtml(item.title)}</h3>
        <p class="muted">${escapeHtml(item.type_label)} &middot; ${escapeHtml(item.genre)} &middot; ${escapeHtml(item.year)}</p>
        <p class="muted">${escapeHtml(item.length_label)}</p>
        <div class="card-foot">
          <span class="rating">★ ${escapeHtml(item.rating)}</span>
          ${item.is_available
            ? `<span class="badge badge-ok">${escapeHtml(item.action)}</span>`
            : '<span class="badge badge-soon">Segera hadir</span>'}
        </div>
      </div>
    </article>`;
}

function renderPagination(meta) {
  paginationEl.innerHTML = '';
  if (!meta || meta.last_page <= 1) return;

  const addButton = (label, page, disabled = false) => {
    const btn = document.createElement('button');
    btn.className = 'btn btn-ghost';
    btn.textContent = label;
    btn.disabled = disabled;
    btn.addEventListener('click', () => { state.page = page; loadMedia(); });
    paginationEl.appendChild(btn);
  };

  addButton('« Sebelumnya', meta.current_page - 1, meta.current_page <= 1);
  const info = document.createElement('span');
  info.className = 'muted';
  info.textContent = `Halaman ${meta.current_page} dari ${meta.last_page}`;
  paginationEl.appendChild(info);
  addButton('Berikutnya »', meta.current_page + 1, meta.current_page >= meta.last_page);
}

async function loadMedia() {
  showAlert(statusEl, 'Memuat data...', 'info');
  listEl.innerHTML = '';

  const params = new URLSearchParams({ page: state.page });
  if (state.search) params.set('search', state.search);
  if (state.type) params.set('type', state.type);

  try {
    const result = await apiFetch(`/media?${params}`);
    showAlert(statusEl, '');

    if (result.data.length === 0) {
      showAlert(statusEl, 'Tidak ada konten yang cocok.', 'info');
    }
    listEl.innerHTML = result.data.map(mediaCard).join('');
    renderPagination(result.meta);
  } catch (error) {
    showAlert(statusEl, `Gagal memuat data: ${error.message}`);
    paginationEl.innerHTML = '';
  }
}

document.querySelector('#filter-form').addEventListener('submit', (event) => {
  event.preventDefault();
  state.search = event.target.querySelector('[name="search"]').value.trim();
  state.type = event.target.querySelector('[name="type"]').value;
  state.page = 1;
  loadMedia();
});

loadMedia();
