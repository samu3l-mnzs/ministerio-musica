const TOKEN_KEY = 'ministerio_admin_token';

const loginSection = document.getElementById('loginSection');
const adminDashboard = document.getElementById('adminDashboard');
const logoutBtn = document.getElementById('logoutBtn');
const loginForm = document.getElementById('loginForm');
const loginFeedback = document.getElementById('loginFeedback');

const songForm = document.getElementById('songForm');
const songIdInput = document.getElementById('songId');
const formHeading = document.getElementById('formHeading');
const saveSongBtn = document.getElementById('saveSongBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const songFeedback = document.getElementById('songFeedback');
const songsTableBody = document.getElementById('songsTableBody');
const suggestionsList = document.getElementById('suggestionsList');

let adminSongs = [];

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function authHeaders() {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${getToken()}`
  };
}

function formatDateTime(sqliteDate) {
  if (!sqliteDate) return '';
  const iso = sqliteDate.includes('T') ? sqliteDate : `${sqliteDate.replace(' ', 'T')}Z`;
  return new Date(iso).toLocaleString('pt-BR');
}

function setDefaultMonth() {
  document.getElementById('songMonth').value = new Date().toISOString().slice(0, 7);
}

function showLogin() {
  localStorage.removeItem(TOKEN_KEY);
  loginSection.classList.remove('hidden');
  adminDashboard.classList.add('hidden');
  logoutBtn.classList.add('hidden');
}

function showDashboard() {
  loginSection.classList.add('hidden');
  adminDashboard.classList.remove('hidden');
  logoutBtn.classList.remove('hidden');
  setDefaultMonth();
  loadSongs();
  loadSuggestions();
}

async function checkSession() {
  const token = getToken();
  if (!token) {
    showLogin();
    return;
  }

  const res = await fetch('/api/auth/me', { headers: authHeaders() });
  if (!res.ok) {
    showLogin();
    return;
  }
  showDashboard();
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  loginFeedback.textContent = '';
  loginFeedback.className = 'feedback';

  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;

  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  const data = await res.json();

  if (!res.ok) {
    loginFeedback.textContent = data.error || 'Falha no login.';
    loginFeedback.classList.add('err');
    return;
  }

  localStorage.setItem(TOKEN_KEY, data.token);
  loginForm.reset();
  showDashboard();
});

logoutBtn.addEventListener('click', showLogin);

function resetSongForm() {
  songForm.reset();
  songIdInput.value = '';
  formHeading.textContent = 'Adicionar Música ao Repertório';
  saveSongBtn.textContent = 'Publicar música';
  cancelEditBtn.classList.add('hidden');
  setDefaultMonth();
}

cancelEditBtn.addEventListener('click', () => {
  resetSongForm();
  songFeedback.textContent = '';
});

async function loadSongs() {
  const res = await fetch('/api/songs');
  adminSongs = await res.json();

  if (!adminSongs.length) {
    songsTableBody.innerHTML = '<tr><td colspan="5">Nenhuma música cadastrada.</td></tr>';
    return;
  }

  songsTableBody.innerHTML = adminSongs
    .map(
      (song) => `
      <tr>
        <td>${escapeHtml(song.month_ref)}</td>
        <td><span class="badge">${escapeHtml(song.moment)}</span></td>
        <td><strong>${escapeHtml(song.title)}</strong></td>
        <td>${escapeHtml(song.musical_key || '-')}</td>
        <td style="white-space:nowrap;">
          <button class="btn btn-outline" type="button" data-edit="${song.id}">Editar</button>
          <button class="btn btn-danger" type="button" data-delete="${song.id}">Excluir</button>
        </td>
      </tr>`
    )
    .join('');

  songsTableBody.querySelectorAll('[data-edit]').forEach((btn) => {
    btn.addEventListener('click', () => startEdit(Number(btn.dataset.edit)));
  });

  songsTableBody.querySelectorAll('[data-delete]').forEach((btn) => {
    btn.addEventListener('click', () => deleteSong(Number(btn.dataset.delete)));
  });
}

function startEdit(id) {
  const song = adminSongs.find((item) => item.id === id);
  if (!song) return;

  songIdInput.value = String(song.id);
  document.getElementById('songTitle').value = song.title;
  document.getElementById('songMoment').value = song.moment;
  document.getElementById('songMonth').value = song.month_ref;
  document.getElementById('songKey').value = song.musical_key || '';
  document.getElementById('songArtist').value = song.artist || '';
  document.getElementById('songYoutube').value = song.youtube_url || '';
  document.getElementById('songNotes').value = song.notes || '';
  document.getElementById('songLyrics').value = song.lyrics;

  formHeading.textContent = `Editando: ${song.title}`;
  saveSongBtn.textContent = 'Salvar alterações';
  cancelEditBtn.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

songForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  songFeedback.textContent = '';
  songFeedback.className = 'feedback';

  const id = songIdInput.value;
  const payload = {
    title: document.getElementById('songTitle').value.trim(),
    moment: document.getElementById('songMoment').value,
    month_ref: document.getElementById('songMonth').value,
    musical_key: document.getElementById('songKey').value.trim(),
    artist: document.getElementById('songArtist').value.trim(),
    youtube_url: document.getElementById('songYoutube').value.trim(),
    notes: document.getElementById('songNotes').value.trim(),
    lyrics: document.getElementById('songLyrics').value.trim()
  };

  const url = id ? `/api/songs/${id}` : '/api/songs';
  const method = id ? 'PUT' : 'POST';

  const res = await fetch(url, {
    method,
    headers: authHeaders(),
    body: JSON.stringify(payload)
  });

  if (res.status === 401 || res.status === 403) {
    showLogin();
    return;
  }

  const data = await res.json();
  if (!res.ok) {
    songFeedback.textContent = data.error || 'Erro ao salvar música.';
    songFeedback.classList.add('err');
    return;
  }

  resetSongForm();
  songFeedback.textContent = id ? 'Música atualizada com sucesso!' : 'Música publicada com sucesso!';
  songFeedback.classList.add('ok');
  await loadSongs();
});

async function deleteSong(id) {
  if (!confirm('Deseja realmente excluir esta música?')) return;

  const res = await fetch(`/api/songs/${id}`, {
    method: 'DELETE',
    headers: authHeaders()
  });

  if (res.status === 401 || res.status === 403) {
    showLogin();
    return;
  }
  await loadSongs();
  await loadSuggestions();
}

async function loadSuggestions() {
  const res = await fetch('/api/suggestions', { headers: authHeaders() });
  if (res.status === 401 || res.status === 403) {
    showLogin();
    return;
  }

  const suggestions = await res.json();
  if (!suggestions.length) {
    suggestionsList.innerHTML = '<div class="empty-state">Nenhuma sugestão recebida ainda.</div>';
    return;
  }

  suggestionsList.innerHTML = suggestions
    .map(
      (item) => `
      <div class="suggestion-item">
        <div class="suggestion-head">
          <div>
            <strong>${escapeHtml(item.author_name)}</strong>
            <span class="song-artist">
              • ${item.song_title ? `Música: ${escapeHtml(item.song_title)} (${escapeHtml(item.song_month_ref)})` : 'Sugestão geral'}
            </span>
          </div>
          <span class="song-artist">${escapeHtml(formatDateTime(item.created_at))}</span>
        </div>
        <p style="margin:8px 0; white-space:pre-wrap;">${escapeHtml(item.message)}</p>
        <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
          <select style="width:auto;" data-status="${item.id}">
            <option value="pendente" ${item.status === 'pendente' ? 'selected' : ''}>Pendente</option>
            <option value="lida" ${item.status === 'lida' ? 'selected' : ''}>Lida</option>
            <option value="aprovada" ${item.status === 'aprovada' ? 'selected' : ''}>Aprovada</option>
          </select>
          <button class="btn btn-danger" type="button" data-del-sug="${item.id}">Excluir</button>
        </div>
      </div>`
    )
    .join('');

  suggestionsList.querySelectorAll('[data-status]').forEach((select) => {
    select.addEventListener('change', async () => {
      const resUpdate = await fetch(`/api/suggestions/${select.dataset.status}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ status: select.value })
      });
      if (resUpdate.status === 401 || resUpdate.status === 403) showLogin();
    });
  });

  suggestionsList.querySelectorAll('[data-del-sug]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('Excluir esta sugestão?')) return;
      const resDel = await fetch(`/api/suggestions/${btn.dataset.delSug}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      if (resDel.status === 401 || resDel.status === 403) {
        showLogin();
        return;
      }
      loadSuggestions();
    });
  });
}

checkSession();