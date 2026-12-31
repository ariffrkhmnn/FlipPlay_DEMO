// ============================================================
// Creator Studio: CRUD konten + upload thumbnail (FormData)
// ============================================================

// ---------- Route guard (kosmetik; proteksi sebenarnya di backend role:creator) ----------
if (!Session.getToken() || Session.getRole() !== 'creator') {
  // replace: halaman ini tidak masuk riwayat browser, jadi tombol Back tidak membukanya lagi
  window.location.replace('login.html?msg=forbidden');
} else {
  document.querySelector('#studio').hidden = false;
  initStudio();
}

function initStudio() {
  const form = document.querySelector('#media-form');
  const submitBtn = form.querySelector('button[type="submit"]');
  const cancelBtn = document.querySelector('#cancel-edit');
  const formTitle = document.querySelector('#form-title');
  const alertEl = document.querySelector('#form-alert');
  const listAlert = document.querySelector('#list-alert');
  const tbody = document.querySelector('#media-rows');
  const paginationEl = document.querySelector('#pagination');
  const previewEl = document.querySelector('#thumb-preview');

  // Akses field lewat name: form.title / form.length bisa bentrok dengan properti bawaan DOM
  const field = (name) => form.querySelector(`[name="${name}"]`);

  let editingId = null;
  let page = 1;
  const items = new Map(); // id -> data media, dipakai saat klik Edit

  // ---------- Daftar konten ----------
  async function loadList() {
    showAlert(listAlert, 'Memuat data...', 'info');
    tbody.innerHTML = '';
    try {
      const result = await apiFetch(`/creator/media?page=${page}`);
      showAlert(listAlert, result.data.length ? '' : 'Belum ada konten.', 'info');

      items.clear();
      result.data.forEach((item) => items.set(item.id, item));

      tbody.innerHTML = result.data.map((item) => `
        <tr>
          <td>${item.thumbnail_url
            ? `<a href="${escapeHtml(item.thumbnail_url)}" target="_blank" rel="noopener"><img class="mini" src="${escapeHtml(item.thumbnail_url)}" alt="Thumbnail ${escapeHtml(item.title)}"></a>`
            : '<span class="muted">-</span>'}</td>
          <td><strong>${escapeHtml(item.title)}</strong><br><span class="muted">${escapeHtml(item.genre)} &middot; ${escapeHtml(item.year)}</span></td>
          <td>${escapeHtml(item.type_label)}<br><span class="muted">${escapeHtml(item.length_label)}</span></td>
          <td>★ ${escapeHtml(item.rating)}</td>
          <td>${item.is_available ? '<span class="badge badge-ok">Tersedia</span>' : '<span class="badge badge-soon">Segera hadir</span>'}</td>
          <td class="actions">
            <button class="btn btn-ghost" data-action="edit" data-id="${item.id}" type="button">Edit</button>
            <button class="btn btn-danger" data-action="delete" data-id="${item.id}" type="button">Hapus</button>
          </td>
        </tr>`).join('');

      renderPagination(result.meta);
    } catch (error) {
      if (error.status === 403) {
        showAlert(listAlert, 'Akses ditolak: akun kamu tidak memiliki hak Creator.');
      } else {
        showAlert(listAlert, `Gagal memuat data: ${error.message}`);
      }
    }
  }

  function renderPagination(meta) {
    paginationEl.innerHTML = '';
    if (!meta || meta.last_page <= 1) return;
    const add = (label, target, disabled) => {
      const b = document.createElement('button');
      b.className = 'btn btn-ghost';
      b.textContent = label;
      b.disabled = disabled;
      b.addEventListener('click', () => { page = target; loadList(); });
      paginationEl.appendChild(b);
    };
    add('« Sebelumnya', meta.current_page - 1, meta.current_page <= 1);
    const info = document.createElement('span');
    info.className = 'muted';
    info.textContent = `Halaman ${meta.current_page} dari ${meta.last_page}`;
    paginationEl.appendChild(info);
    add('Berikutnya »', meta.current_page + 1, meta.current_page >= meta.last_page);
  }

  // ---------- Mode form: tambah / edit ----------
  function resetForm() {
    editingId = null;
    form.reset();
    clearFieldErrors(form);
    previewEl.hidden = true;
    previewEl.removeAttribute('src');
    formTitle.textContent = 'Tambah Konten';
    submitBtn.textContent = 'Simpan';
    submitBtn.dataset.label = 'Simpan';
    cancelBtn.hidden = true;
    document.querySelector('#thumb-hint').textContent = 'jpg, jpeg, png, atau webp. Maksimal 2 MB.';
  }

  function startEdit(id) {
    const item = items.get(id);
    if (!item) return;
    editingId = id;
    clearFieldErrors(form);
    showAlert(alertEl, '');

    field('title').value = item.title;
    field('type').value = item.type;
    field('genre').value = item.genre;
    field('year').value = item.year;
    field('length').value = item.length;
    field('rating').value = item.rating;
    field('is_available').checked = item.is_available;
    field('thumbnail').value = '';

    if (item.thumbnail_url) {
      previewEl.src = item.thumbnail_url;
      previewEl.hidden = false;
    } else {
      previewEl.hidden = true;
    }

    formTitle.textContent = `Edit: ${item.title}`;
    submitBtn.textContent = 'Simpan Perubahan';
    submitBtn.dataset.label = 'Simpan Perubahan';
    cancelBtn.hidden = false;
    document.querySelector('#thumb-hint').textContent = 'Kosongkan jika tidak ingin mengganti thumbnail.';
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // Pratinjau file yang dipilih sebelum diunggah
  field('thumbnail').addEventListener('change', () => {
    const file = field('thumbnail').files[0];
    if (file) {
      previewEl.src = URL.createObjectURL(file);
      previewEl.hidden = false;
    }
  });

  // ---------- Submit (POST atau PATCH via method spoofing) ----------
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    setLoading(submitBtn, true, 'Menyimpan...');
    cancelBtn.disabled = true;
    clearFieldErrors(form);
    showAlert(alertEl, '');

    try {
      const formData = new FormData(form);

      // Buang field kosong: rating kosong tidak boleh menimpa default, file kosong tidak dikirim
      for (const [key, value] of [...formData.entries()]) {
        if (value instanceof File ? value.size === 0 : value === '') formData.delete(key);
      }
      // Checkbox yang tidak dicentang tidak dikirim browser, jadi kirim eksplisit
      formData.set('is_available', field('is_available').checked ? '1' : '0');

      let endpoint = '/creator/media';
      if (editingId) {
        // PHP tidak mem-parse multipart untuk PATCH asli: kirim POST + _method=PATCH
        endpoint = `/creator/media/${editingId}`;
        formData.append('_method', 'PATCH');
      }

      const result = await apiFetch(endpoint, { method: 'POST', body: formData });

      const saved = result.data;
      const fileInfo = saved.thumbnail_url ? ` File: ${saved.thumbnail_url}` : '';
      showAlert(alertEl, `${editingId ? 'Perubahan disimpan' : 'Konten ditambahkan'}: ${saved.title}.${fileInfo}`, 'success');
      resetForm();
      await loadList();
    } catch (error) {
      if (error.status === 422) {
        showFieldErrors(form, error.body.errors);
        showAlert(alertEl, 'Periksa kembali isian form.');
      } else if (error.status === 403) {
        showAlert(alertEl, 'Akses ditolak: hanya akun Creator yang boleh mengelola konten.');
      } else if (error.status !== 401) { // 401 sudah dialihkan ke login oleh apiFetch
        showAlert(alertEl, `Gagal menyimpan: ${error.message}`);
      }
    } finally {
      setLoading(submitBtn, false);
      cancelBtn.disabled = false;
    }
  });

  cancelBtn.addEventListener('click', () => { resetForm(); showAlert(alertEl, ''); });

  // ---------- Edit / Hapus (event delegation) ----------
  tbody.addEventListener('click', async (event) => {
    const btn = event.target.closest('button[data-action]');
    if (!btn) return;
    const id = Number(btn.dataset.id);

    if (btn.dataset.action === 'edit') return startEdit(id);

    const item = items.get(id);
    if (!confirm(`Hapus "${item?.title}"? Tindakan ini tidak bisa dibatalkan.`)) return;

    btn.disabled = true;
    try {
      await apiFetch(`/creator/media/${id}`, { method: 'DELETE' });
      if (editingId === id) resetForm();
      // kembali ke halaman sebelumnya kalau halaman ini kosong setelah penghapusan
      if (items.size === 1 && page > 1) page -= 1;
      await loadList();
      showAlert(listAlert, 'Konten berhasil dihapus.', 'success');
    } catch (error) {
      btn.disabled = false;
      if (error.status === 403) showAlert(listAlert, 'Akses ditolak untuk menghapus konten ini.');
      else if (error.status === 404) { showAlert(listAlert, 'Konten sudah tidak ada (mungkin sudah dihapus).'); loadList(); }
      else if (error.status !== 401) showAlert(listAlert, `Gagal menghapus: ${error.message}`);
    }
  });

  loadList();
}
