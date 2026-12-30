const monthFilter = document.getElementById('monthFilter');
const currentMonthHeading = document.getElementById('currentMonthHeading');
const songsContainer = document.getElementById('songsContainer');
const suggestionForm = document.getElementById('suggestionForm');
const suggestionSongSelect = document.getElementById('suggestionSong');
const suggestionFeedback = document.getElementById('suggestionFeedback');

const modal = document.getElementById('songModal');
const modalTitle = document.getElementById('modalTitle');
const modalMoment = document.getElementById('modalMoment');
const modalMeta = document.getElementById('modalMeta');
const modalNotes = document.getElementById('modalNotes');
const modalVideo = document.getElementById('modalVideo');
const modalLyrics = document.getElementById('modalLyrics');
const modalYoutubeLink = document.getElementById('modalYoutubeLink');
const modalSuggestBtn = document.getElementById('modalSuggestBtn');
const closeModalBtn = document.getElementById('closeModalBtn');

let currentSongs = [];
let activeSongId = null;

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatMonth(monthRef) {
  if (!monthRef) return '';
  const date = new Date(`${monthRef}-01T12:00:00Z`);
  const formatted = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function extractYoutubeId(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');
    let id = null;

    if (host === 'youtu.be') {
      id = parsed.pathname.slice(1).split('/')[0];
    } else if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') {
        id = parsed.searchParams.get('v');
      } else if (parsed.pathname.startsWith('/embed/') || parsed.pathname.startsWith('/shorts/')) {
        id = parsed.pathname.split('/')[2];
      }
    }
    return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

async function loadMonthsAndSongs(selectedMonth) {
  try {
    const monthsRes = await fetch('/api/songs/months');
    const months = await monthsRes.json();

    if (!months.length) {
      monthFilter.innerHTML = '<option value="">Sem meses cadastrados</option>';
      currentMonthHeading.textContent = 'Repertório do Mês';
      songsContainer.innerHTML = '<div class="empty-state">Nenhuma música foi publicada ainda.</div>';
      populateSongSelect([]);
      return;
    }

    const activeMonth = selectedMonth && months.includes(selectedMonth) ? selectedMonth : months[0];
    monthFilter.innerHTML = months
      .map((m) => `<option value="${escapeHtml(m)}" ${m === activeMonth ? 'selected' : ''}>${escapeHtml(formatMonth(m))}</option>`)
      .join('');

    currentMonthHeading.textContent = `Repertório — ${formatMonth(activeMonth)}`;

    const songsRes = await fetch(`/api/songs?month=${encodeURIComponent(activeMonth)}`);
    currentSongs = await songsRes.json();
    renderSongs(currentSongs);
    populateSongSelect(currentSongs);
  } catch {
    songsContainer.innerHTML = '<div class="empty-state">Erro ao carregar o repertório. Tente novamente.</div>';
  }
}

function populateSongSelect(songs) {
  const options = ['<option value="">Sugestão geral para o mês</option>'];
  for (const song of songs) {
    options.push(
      `<option value="${song.id}">${escapeHtml(song.moment)} — ${escapeHtml(song.title)}</option>`
    );
  }
  suggestionSongSelect.innerHTML = options.join('');
}

function renderSongs(songs) {
  if (!songs.length) {
    songsContainer.innerHTML = '<div class="empty-state">Nenhuma música publicada para este mês.</div>';
    return;
  }

  songsContainer.innerHTML = songs
    .map(
      (song) => `
      <article class="song-card">
        <div class="song-meta">
          <span class="badge">${escapeHtml(song.moment)}</span>
          ${song.musical_key ? `<span class="key-badge">Tom: ${escapeHtml(song.musical_key)}</span>` : ''}
        </div>
        <h3>${escapeHtml(song.title)}</h3>
        ${song.artist ? `<p class="song-artist">Referência: ${escapeHtml(song.artist)}</p>` : ''}
        ${song.notes ? `<div class="song-notes">${escapeHtml(song.notes)}</div>` : ''}
        <div class="card-actions">
          <button type="button" class="btn btn-primary" data-open="${song.id}">
            Ver letra e vídeo
          </button>
          <button type="button" class="btn btn-outline" data-suggest="${song.id}">
            Sugerir ajuste
          </button>
        </div>
      </article>`
    )
    .join('');

  songsContainer.querySelectorAll('[data-open]').forEach((btn) => {
    btn.addEventListener('click', () => openSongModal(Number(btn.dataset.open)));
  });

  songsContainer.querySelectorAll('[data-suggest]').forEach((btn) => {
    btn.addEventListener('click', () => {
      suggestionSongSelect.value = btn.dataset.suggest;
      document.getElementById('sugestoes').scrollIntoView({ behavior: 'smooth' });
      document.getElementById('authorName').focus();
    });
  });
}

function openSongModal(songId) {
  const song = currentSongs.find((item) => item.id === songId);
  if (!song) return;

  activeSongId = song.id;
  modalMoment.textContent = song.moment;
  modalTitle.textContent = song.title;

  const details = [];
  if (song.artist) details.push(`Referência: ${song.artist}`);
  if (song.musical_key) details.push(`Tom: ${song.musical_key}`);
  details.push(formatMonth(song.month_ref));
  modalMeta.textContent = details.join(' • ');

  if (song.notes) {
    modalNotes.textContent = `Orientações: ${song.notes}`;
    modalNotes.classList.remove('hidden');
  } else {
    modalNotes.classList.add('hidden');
  }

  modalLyrics.textContent = song.lyrics;

  const videoId = extractYoutubeId(song.youtube_url);
  if (videoId) {
    modalVideo.innerHTML = `
      <div class="video-wrapper">
        <iframe
          src="https://www.youtube-nocookie.com/embed/${videoId}"
          title="${escapeHtml(song.title)}"
          allowfullscreen
          loading="lazy">
        </iframe>
      </div>`;
  } else {
    modalVideo.innerHTML = '';
  }

  if (song.youtube_url && /^https?:\/\//i.test(song.youtube_url)) {
    modalYoutubeLink.href = song.youtube_url;
    modalYoutubeLink.classList.remove('hidden');
  } else {
    modalYoutubeLink.classList.add('hidden');
  }

  modal.classList.remove('hidden');
}

function closeSongModal() {
  modal.classList.add('hidden');
  modalVideo.innerHTML = '';
}

closeModalBtn.addEventListener('click', closeSongModal);
modal.addEventListener('click', (event) => {
  if (event.target === modal) closeSongModal();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !modal.classList.contains('hidden')) closeSongModal();
});

modalSuggestBtn.addEventListener('click', () => {
  if (activeSongId) suggestionSongSelect.value = String(activeSongId);
  closeSongModal();
  document.getElementById('sugestoes').scrollIntoView({ behavior: 'smooth' });
  document.getElementById('authorName').focus();
});

monthFilter.addEventListener('change', () => {
  if (monthFilter.value) loadMonthsAndSongs(monthFilter.value);
});

suggestionForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  suggestionFeedback.textContent = '';
  suggestionFeedback.className = 'feedback';

  const payload = {
    author_name: document.getElementById('authorName').value.trim(),
    song_id: suggestionSongSelect.value ? Number(suggestionSongSelect.value) : null,
    message: document.getElementById('suggestionMessage').value.trim()
  };

  try {
    const res = await fetch('/api/suggestions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (!res.ok) {
      suggestionFeedback.textContent = data.error || 'Não foi possível enviar sua sugestão.';
      suggestionFeedback.classList.add('err');
      return;
    }

    suggestionForm.reset();
    suggestionFeedback.textContent = data.message;
    suggestionFeedback.classList.add('ok');
  } catch {
    suggestionFeedback.textContent = 'Erro de conexão com o servidor.';
    suggestionFeedback.classList.add('err');
  }
});

loadMonthsAndSongs();