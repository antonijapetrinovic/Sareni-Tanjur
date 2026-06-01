// ===== FINGERPRINT =====
function getFingerprint() {
  let fp = localStorage.getItem('st_fp');
  if (!fp) {
    fp = 'fp_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem('st_fp', fp);
  }
  return fp;
}

// ===== TOAST =====
function toast(msg, type = 'info') {
  const c = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.textContent = msg;
  c.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

// ===== STARS RENDER =====
function renderStars(avg, total) {
  let html = '';
  for (let i = 1; i <= 5; i++) {
    html += `<span class="star ${i <= Math.round(avg) ? 'filled' : ''}"
      style="cursor:default">★</span>`;
  }
  html += `<span class="rating-info">${avg > 0 ? avg.toFixed(1) + ' ('+total+' ocjena)' : 'Još nema ocjena'}</span>`;
  return html;
}

// ===== INTERACTIVE STARS =====
function renderInteractiveStars(lunchId, userRating) {
  const liked = localStorage.getItem('st_rated_' + lunchId);
  const cur = userRating || parseInt(liked || '0');
  let html = '<div class="stars-widget" id="stars-' + lunchId + '">';
  for (let i = 1; i <= 5; i++) {
    html += `<span class="star ${i <= cur ? 'filled' : ''}"
      data-val="${i}"
      onmouseover="hoverStar('${lunchId}',${i})"
      onmouseout="unhoverStar('${lunchId}')"
      onclick="rateLunch('${lunchId}',${i})">★</span>`;
  }
  html += '</div>';
  return html;
}

function hoverStar(id, val) {
  const w = document.getElementById('stars-' + id);
  if (!w) return;
  w.querySelectorAll('.star').forEach((s, i) => {
    s.classList.toggle('hover', i < val);
  });
}
function unhoverStar(id) {
  const w = document.getElementById('stars-' + id);
  if (!w) return;
  w.querySelectorAll('.star').forEach(s => s.classList.remove('hover'));
}

async function rateLunch(id, value) {
  const fp = getFingerprint();
  try {
    const r = await fetch('/api/lunches/' + id + '/rate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fingerprint: fp, value })
    });
    const data = await r.json();
    if (r.ok) {
      localStorage.setItem('st_rated_' + id, value);
      toast('⭐ Ocjena ' + value + '/5 zabilježena!', 'success');
      const avg = data.average;
      const total = data.total;
      const w = document.getElementById('stars-' + id);
      if (w) {
        w.querySelectorAll('.star').forEach((s, i) => {
          s.classList.toggle('filled', i < value);
        });
      }
      const ri = document.getElementById('rating-info-' + id);
      if (ri) ri.textContent = avg.toFixed(1) + ' (' + total + ' ocjena)';
    } else {
      toast('Greška: ' + data.error, 'error');
    }
  } catch(e) {
    toast('Greška pri ocjenjivanju', 'error');
  }
}

// ===== LIKE =====
async function likeLunch(id) {
  const fp = getFingerprint();
  try {
    const r = await fetch('/api/lunches/' + id + '/like', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fingerprint: fp })
    });
    const data = await r.json();
    const btn = document.getElementById('like-btn-' + id);
    const cnt = document.getElementById('like-count-' + id);
    if (r.ok) {
      if (data.liked) {
        btn && btn.classList.add('liked');
        localStorage.setItem('st_liked_' + id, '1');
        toast('❤️ Lajkali ste ovu užinu!', 'success');
      } else {
        toast('Već ste lajkali ovu užinu 😊', 'info');
      }
      if (cnt) cnt.textContent = data.total;
    }
  } catch(e) {
    toast('Greška pri lajkanju', 'error');
  }
}

// ===== LOAD TODAY =====
async function loadToday() {
  const sec = document.getElementById('today-section');
  try {
    const r = await fetch('/api/lunches/today');
    const data = await r.json();
    if (!data.lunch) {
      sec.innerHTML = `
        <div class="no-lunch">
          <div class="emoji">🍃</div>
          <h2>Danas nema užine</h2>
          <p>Uživajte u svom obroku od kuće! 😊<br>Sutra će biti nešto ukusno!</p>
        </div>`;
      return;
    }
    const l = data.lunch;
    const fp = getFingerprint();
    const alreadyLiked = localStorage.getItem('st_liked_' + l.id) === '1' || l.likes.includes(fp);
    const userRating = parseInt(localStorage.getItem('st_rated_' + l.id) || '0');
    const avg = l.ratings.length > 0
      ? (l.ratings.reduce((s, r) => s + r.value, 0) / l.ratings.length)
      : 0;

    sec.innerHTML = `
      <div class="today-card">
        <div class="today-badge">🌟 Današnja užina</div>
        <img class="today-img" src="${escHtml(l.image)}" alt="${escHtml(l.name)}" onerror="this.src='/img/placeholder.svg'"/>
        <div class="today-body">
          <div class="today-name">${escHtml(l.name)}</div>
          <div class="today-desc">${escHtml(l.description)}</div>
          <div class="interaction-row">
            <button id="like-btn-${l.id}" class="like-btn ${alreadyLiked ? 'liked' : ''}" onclick="likeLunch('${l.id}')">
              <span class="heart">❤️</span>
              <span id="like-count-${l.id}">${l.likes.length}</span> lajkova
            </button>
            ${renderInteractiveStars(l.id, userRating)}
          </div>
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:8px">
            <span class="stars-small">${'★'.repeat(Math.round(avg))}${'☆'.repeat(5 - Math.round(avg))}</span>
            <span id="rating-info-${l.id}" class="rating-info">
              ${avg > 0 ? avg.toFixed(1) + ' (' + l.ratings.length + ' ocjena)' : 'Još nema ocjena'}
            </span>
          </div>
          <button class="btn btn-purple" style="font-size:0.88rem;padding:8px 16px" onclick="openReviews('${l.id}')">
            💬 Recenzije (${l.reviews.length})
          </button>
        </div>
      </div>`;
  } catch(e) {
    sec.innerHTML = '<div class="no-lunch"><div class="emoji">😢</div><h2>Greška pri učitavanju</h2><p>Pokušajte ponovo.</p></div>';
  }
}

// ===== SEARCH =====
async function doSearch() {
  const q = document.getElementById('search-input').value.trim();
  const res = document.getElementById('search-results');
  if (!q) {
    await loadAllLunches();
    return;
  }
  res.innerHTML = '<div class="loading-center"><div class="spinner"></div></div>';
  try {
    const r = await fetch('/api/lunches/search?q=' + encodeURIComponent(q));
    const data = await r.json();
    renderLunchList(data.lunches, res, 'Nema rezultata za "' + escHtml(q) + '"');
  } catch(e) {
    res.innerHTML = '<div class="empty-state"><div class="emoji">😢</div><p>Greška pri pretraživanju</p></div>';
  }
}

async function loadAllLunches() {
  const res = document.getElementById('search-results');
  res.innerHTML = '<div class="loading-center"><div class="spinner"></div></div>';
  try {
    const r = await fetch('/api/lunches');
    const data = await r.json();
    renderLunchList(data.lunches, res, 'Nema dostupnih užina');
  } catch(e) {
    res.innerHTML = '<div class="empty-state"><div class="emoji">😢</div><p>Greška pri učitavanju</p></div>';
  }
}

function renderLunchList(lunches, container, emptyMsg) {
  if (!lunches || lunches.length === 0) {
    container.innerHTML = `<div class="empty-state"><div class="emoji">🍽️</div><p>${emptyMsg}</p></div>`;
    return;
  }
  const fp = getFingerprint();
  const html = lunches.map(l => {
    const avg = l.ratings.length > 0
      ? (l.ratings.reduce((s, r) => s + r.value, 0) / l.ratings.length).toFixed(1)
      : null;
    const dateStr = formatDate(l.date);
    const today = new Date().toISOString().split('T')[0];
    const isToday = l.date === today;
    return `
      <div class="lunch-card" style="border-left-color:${isToday ? 'var(--orange)' : 'var(--green)'}">
        <img class="lunch-card-img" src="${escHtml(l.image)}" alt="${escHtml(l.name)}" onerror="this.src=''"/>
        <div class="lunch-card-body">
          <div class="lunch-card-name">${escHtml(l.name)} ${isToday ? '⭐' : ''}</div>
          <div class="lunch-card-date">📅 ${dateStr}</div>
          <div class="lunch-card-desc">${escHtml(l.description)}</div>
          <div style="display:flex;gap:10px;align-items:center;margin-top:6px;flex-wrap:wrap">
            <span class="stars-small">${avg ? '★ ' + avg : '☆ bez ocjene'}</span>
            <span style="font-size:0.78rem;color:var(--muted)">❤️ ${l.likes.length}</span>
            <button class="btn btn-purple" style="font-size:0.75rem;padding:4px 10px" onclick="openReviews('${l.id}')">
              💬 ${l.reviews.length}
            </button>
          </div>
        </div>
      </div>`;
  }).join('');
  container.innerHTML = `<div class="lunch-grid">${html}</div>`;
}

// ===== REVIEWS =====
let currentLunchId = null;

async function openReviews(lunchId) {
  currentLunchId = lunchId;
  const modal = document.getElementById('review-modal');
  const list = document.getElementById('reviews-list-modal');
  modal.style.display = 'block';
  list.innerHTML = '<div class="loading-center"><div class="spinner"></div></div>';
  document.body.style.overflow = 'hidden';
  try {
    const r = await fetch('/api/lunches/' + lunchId + '/reviews');
    const data = await r.json();
    if (!data.reviews || data.reviews.length === 0) {
      list.innerHTML = '<div class="empty-state"><div class="emoji">💬</div><p>Još nema recenzija. Budite prvi!</p></div>';
    } else {
      list.innerHTML = data.reviews.map(rv => `
        <div class="review-item">
          <div style="display:flex;justify-content:space-between">
            <span class="review-author">👤 ${escHtml(rv.author)}</span>
            <span class="review-date">${formatDate(rv.date)}</span>
          </div>
          <div class="review-text">${escHtml(rv.text)}</div>
        </div>`).join('');
    }
  } catch(e) {
    list.innerHTML = '<div class="empty-state"><p>Greška pri učitavanju</p></div>';
  }
}

function closeReviewModal() {
  document.getElementById('review-modal').style.display = 'none';
  document.body.style.overflow = '';
  currentLunchId = null;
}

async function submitReview() {
  if (!currentLunchId) return;
  const author = document.getElementById('rev-author').value.trim() || 'Anonimni učenik';
  const text = document.getElementById('rev-text').value.trim();
  if (!text) { toast('Napišite recenziju!', 'error'); return; }
  try {
    const r = await fetch('/api/lunches/' + currentLunchId + '/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ author, text })
    });
    const data = await r.json();
    if (r.ok) {
      toast('✅ Recenzija objavljena!', 'success');
      document.getElementById('rev-author').value = '';
      document.getElementById('rev-text').value = '';
      await openReviews(currentLunchId);
      loadToday();
    } else {
      toast('Greška: ' + data.error, 'error');
    }
  } catch(e) {
    toast('Greška pri slanju recenzije', 'error');
  }
}

// ===== SUGGESTIONS =====
async function submitSuggestion() {
  const author = document.getElementById('sugg-author').value.trim();
  const text = document.getElementById('sugg-text').value.trim();
  if (!text) { toast('Napišite prijedlog!', 'error'); return; }
  try {
    const r = await fetch('/api/suggestions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ author: author || 'Anonimni učenik', text })
    });
    const data = await r.json();
    if (r.ok) {
      toast('💌 Prijedlog poslan! Hvala! 🎉', 'success');
      document.getElementById('sugg-author').value = '';
      document.getElementById('sugg-text').value = '';
    } else {
      toast('Greška: ' + data.error, 'error');
    }
  } catch(e) {
    toast('Greška pri slanju prijedloga', 'error');
  }
}

// ===== HELPERS =====
function escHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  const months = ['sij','velj','ožu','tra','svi','lip','srp','kol','ruj','lis','stu','pro'];
  return `${d}. ${months[parseInt(m)-1]}. ${y}.`;
}

// ===== KEYBOARD SEARCH =====
document.getElementById('search-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') doSearch();
});

// ===== CLOSE MODAL ON BACKDROP =====
document.getElementById('review-modal').addEventListener('click', e => {
  if (e.target === document.getElementById('review-modal')) closeReviewModal();
});

// ===== INIT =====
loadToday();
loadAllLunches();
