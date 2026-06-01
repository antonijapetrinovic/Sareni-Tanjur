// ===== STATE =====
let adminPassword = null;

// ===== TOAST =====
function toast(msg, type = 'info') {
  const c = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.textContent = msg;
  c.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

// ===== LOGIN =====
async function doLogin() {
  const pw = document.getElementById('pw-input').value;
  const errEl = document.getElementById('login-error');
  try {
    const r = await fetch('/api/admin/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: pw })
    });
    const data = await r.json();
    if (data.ok) {
      adminPassword = pw;
      sessionStorage.setItem('admin_pw', pw);
      document.getElementById('login-section').style.display = 'none';
      document.getElementById('admin-section').style.display = 'block';
      errEl.style.display = 'none';
      initAdmin();
    } else {
      errEl.style.display = 'block';
      document.getElementById('pw-input').value = '';
    }
  } catch(e) {
    errEl.style.display = 'block';
    errEl.textContent = '❌ Greška pri povezivanju';
  }
}

function doLogout() {
  adminPassword = null;
  sessionStorage.removeItem('admin_pw');
  document.getElementById('login-section').style.display = 'block';
  document.getElementById('admin-section').style.display = 'none';
  document.getElementById('pw-input').value = '';
  toast('Odjavljeni ste 👋', 'info');
}

// ===== AUTO-LOGIN FROM SESSION =====
const savedPw = sessionStorage.getItem('admin_pw');
if (savedPw) {
  fetch('/api/admin/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: savedPw })
  }).then(r => r.json()).then(data => {
    if (data.ok) {
      adminPassword = savedPw;
      document.getElementById('login-section').style.display = 'none';
      document.getElementById('admin-section').style.display = 'block';
      initAdmin();
    } else {
      sessionStorage.removeItem('admin_pw');
    }
  }).catch(() => {});
}

// ===== INIT ADMIN =====
function initAdmin() {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('lunch-date').value = today;
  loadAdminLunches();
  loadAdminSuggestions();
}

// ===== PANELS =====
function showPanel(name) {
  document.querySelectorAll('.section-panel').forEach(p => p.classList.remove('active'));
  document.getElementById('panel-' + name).classList.add('active');
  if (name === 'lunches') loadAdminLunches();
  if (name === 'suggestions') loadAdminSuggestions();
}

// ===== IMAGE HANDLING =====
let customImageUploaded = false;
let autoGenDebounce = null;

function onFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const dataUrl = e.target.result;
    customImageUploaded = true;
    document.getElementById('lunch-image').value = dataUrl;
    const prev = document.getElementById('img-preview');
    prev.src = dataUrl;
    prev.classList.add('visible');
  };
  reader.readAsDataURL(file);
}

async function generateAutoImage(silent = false) {
  const name = document.getElementById('lunch-name').value.trim();
  if (!name) {
    if (!silent) toast('Unesite naziv jela!', 'error');
    return;
  }
  if (!silent) toast('🎨 Generiranje clipart slike...', 'info');
  try {
    const r = await fetch('/api/lunches/generate-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name })
    });
    const data = await r.json();
    if (r.ok && data.image) {
      document.getElementById('lunch-image').value = data.image;
      const prev = document.getElementById('img-preview');
      prev.src = data.image;
      prev.classList.add('visible');
      if (!silent) toast('✅ Clipart slika generirana!', 'success');
    }
  } catch(e) {
    if (!silent) toast('Greška pri generiranju slike', 'error');
  }
}

function onNameChange() {
  if (customImageUploaded) return;
  clearTimeout(autoGenDebounce);
  const name = document.getElementById('lunch-name').value.trim();
  if (!name) {
    document.getElementById('lunch-image').value = '';
    document.getElementById('img-preview').classList.remove('visible');
    return;
  }
  autoGenDebounce = setTimeout(() => generateAutoImage(true), 600);
}

// ===== ADD LUNCH =====
async function addLunch() {
  const date = document.getElementById('lunch-date').value;
  const name = document.getElementById('lunch-name').value.trim();
  const description = document.getElementById('lunch-desc').value.trim();
  const image = document.getElementById('lunch-image').value;

  if (!date || !name || !description) {
    toast('Molimo ispunite sva polja!', 'error');
    return;
  }

  try {
    const r = await fetch('/api/lunches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: adminPassword, date, name, description, image })
    });
    const data = await r.json();
    if (r.ok) {
      toast('✅ Užina uspješno dodana! 🎉', 'success');
      document.getElementById('lunch-name').value = '';
      document.getElementById('lunch-desc').value = '';
      document.getElementById('lunch-image').value = '';
      customImageUploaded = false;
      const prev = document.getElementById('img-preview');
      prev.classList.remove('visible');
      const today = new Date().toISOString().split('T')[0];
      document.getElementById('lunch-date').value = today;
    } else {
      toast('Greška: ' + data.error, 'error');
    }
  } catch(e) {
    toast('Greška pri dodavanju užine', 'error');
  }
}

// ===== LOAD ADMIN LUNCHES =====
async function loadAdminLunches() {
  const container = document.getElementById('admin-lunches-list');
  container.innerHTML = '<div class="loading-center"><div class="spinner"></div></div>';
  try {
    const r = await fetch('/api/lunches');
    const data = await r.json();
    if (!data.lunches || data.lunches.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="emoji">🍽️</div><p>Nema dodanih užina</p></div>';
      return;
    }
    const today = new Date().toISOString().split('T')[0];
    container.innerHTML = data.lunches.map(l => {
      const avg = l.ratings.length > 0
        ? (l.ratings.reduce((s, r) => s + r.value, 0) / l.ratings.length).toFixed(1)
        : '-';
      const isToday = l.date === today;
      return `
        <div class="admin-lunch-item" style="border-left-color:${isToday ? 'var(--orange)' : 'var(--green)'}">
          <img src="${escHtml(l.image)}" alt="${escHtml(l.name)}" onerror="this.style.display='none'"/>
          <div class="admin-lunch-info">
            <div class="admin-lunch-name">${escHtml(l.name)} ${isToday ? '⭐' : ''}</div>
            <div class="admin-lunch-date">📅 ${formatDate(l.date)} | ❤️ ${l.likes.length} | ⭐ ${avg} | 💬 ${l.reviews.length}</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px">
            <button class="btn btn-blue" style="font-size:0.78rem;padding:5px 11px" onclick='openEditModal(${JSON.stringify(l).replace(/'/g,"&#39;")})'>✏️ Uredi</button>
            <button class="delete-btn" onclick="deleteLunch('${l.id}', '${escHtml(l.name)}')">🗑️ Briši</button>
          </div>
        </div>`;
    }).join('');
  } catch(e) {
    container.innerHTML = '<div class="empty-state"><p>Greška pri učitavanju</p></div>';
  }
}

// ===== EDIT LUNCH =====
let editCustomImage = false;
let editAutoGenDebounce = null;

function openEditModal(lunch) {
  document.getElementById('edit-id').value = lunch.id;
  document.getElementById('edit-date').value = lunch.date;
  document.getElementById('edit-name').value = lunch.name;
  document.getElementById('edit-desc').value = lunch.description;
  document.getElementById('edit-image').value = lunch.image;
  const prev = document.getElementById('edit-img-preview');
  prev.src = lunch.image;
  prev.style.display = 'block';
  editCustomImage = false;
  document.getElementById('edit-modal').style.display = 'block';
  document.body.style.overflow = 'hidden';
}

function closeEditModal() {
  document.getElementById('edit-modal').style.display = 'none';
  document.body.style.overflow = '';
}

function onEditFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    editCustomImage = true;
    document.getElementById('edit-image').value = e.target.result;
    document.getElementById('edit-img-preview').src = e.target.result;
  };
  reader.readAsDataURL(file);
}

async function generateEditImage() {
  const name = document.getElementById('edit-name').value.trim();
  if (!name) { toast('Unesite naziv jela!', 'error'); return; }
  toast('🎨 Generiranje slike...', 'info');
  try {
    const r = await fetch('/api/lunches/generate-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name })
    });
    const data = await r.json();
    if (r.ok && data.image) {
      document.getElementById('edit-image').value = data.image;
      document.getElementById('edit-img-preview').src = data.image;
      toast('✅ Slika generirana!', 'success');
    }
  } catch(e) { toast('Greška pri generiranju', 'error'); }
}

function onEditNameChange() {
  if (editCustomImage) return;
  clearTimeout(editAutoGenDebounce);
  const name = document.getElementById('edit-name').value.trim();
  if (!name) return;
  editAutoGenDebounce = setTimeout(async () => {
    try {
      const r = await fetch('/api/lunches/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      const data = await r.json();
      if (r.ok && data.image) {
        document.getElementById('edit-image').value = data.image;
        document.getElementById('edit-img-preview').src = data.image;
      }
    } catch(e) {}
  }, 600);
}

async function saveEdit() {
  const id = document.getElementById('edit-id').value;
  const date = document.getElementById('edit-date').value;
  const name = document.getElementById('edit-name').value.trim();
  const description = document.getElementById('edit-desc').value.trim();
  const image = document.getElementById('edit-image').value;

  if (!date || !name || !description) {
    toast('Ispunite sva obavezna polja!', 'error');
    return;
  }
  try {
    const r = await fetch('/api/lunches/' + id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: adminPassword, date, name, description, image })
    });
    const data = await r.json();
    if (r.ok) {
      toast('✅ Užina uspješno ažurirana!', 'success');
      closeEditModal();
      loadAdminLunches();
    } else {
      toast('Greška: ' + data.error, 'error');
    }
  } catch(e) {
    toast('Greška pri spremanju', 'error');
  }
}

// ===== DELETE LUNCH =====
async function deleteLunch(id, name) {
  if (!confirm(`Sigurno želite obrisati užinu "${name}"?`)) return;
  try {
    const r = await fetch('/api/lunches/' + id, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: adminPassword })
    });
    const data = await r.json();
    if (r.ok) {
      toast('🗑️ Užina obrisana', 'success');
      loadAdminLunches();
    } else {
      toast('Greška: ' + data.error, 'error');
    }
  } catch(e) {
    toast('Greška pri brisanju', 'error');
  }
}

// ===== LOAD SUGGESTIONS =====
async function loadAdminSuggestions() {
  const container = document.getElementById('admin-suggestions-list');
  container.innerHTML = '<div class="loading-center"><div class="spinner"></div></div>';
  try {
    const r = await fetch('/api/suggestions?password=' + encodeURIComponent(adminPassword));
    const data = await r.json();
    if (!r.ok) {
      container.innerHTML = '<div class="empty-state"><p>Greška: ' + (data.error || 'Neispravna lozinka') + '</p></div>';
      return;
    }
    if (!data.suggestions || data.suggestions.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="emoji">💡</div><p>Nema prijedloga učenika</p></div>';
      return;
    }
    container.innerHTML = data.suggestions.map(s => `
      <div class="suggestions-admin-item">
        <div style="flex:1">
          <div class="suggestion-text">💡 ${escHtml(s.text)}</div>
          <div class="suggestion-author">👤 ${escHtml(s.author)} — ${formatDate(s.date)}</div>
        </div>
        <button class="delete-btn" onclick="deleteSuggestion('${s.id}')">🗑️ Briši</button>
      </div>`).join('');
  } catch(e) {
    container.innerHTML = '<div class="empty-state"><p>Greška pri učitavanju</p></div>';
  }
}

// ===== DELETE SUGGESTION =====
async function deleteSuggestion(id) {
  if (!confirm('Sigurno želite obrisati ovaj prijedlog?')) return;
  try {
    const r = await fetch('/api/suggestions/' + id, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: adminPassword })
    });
    const data = await r.json();
    if (r.ok) {
      toast('🗑️ Prijedlog obrisan', 'success');
      loadAdminSuggestions();
    } else {
      toast('Greška: ' + data.error, 'error');
    }
  } catch(e) {
    toast('Greška pri brisanju', 'error');
  }
}

// ===== CHANGE PASSWORD =====
async function changePassword() {
  const cur = document.getElementById('cur-pw').value;
  const nw1 = document.getElementById('new-pw').value;
  const nw2 = document.getElementById('new-pw2').value;
  if (!cur || !nw1 || !nw2) { toast('Ispunite sva polja!', 'error'); return; }
  if (nw1 !== nw2) { toast('Nove lozinke se ne podudaraju!', 'error'); return; }
  if (nw1.length < 4) { toast('Nova lozinka mora imati barem 4 znaka!', 'error'); return; }
  try {
    const r = await fetch('/api/admin/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: cur, newPassword: nw1 })
    });
    const data = await r.json();
    if (r.ok) {
      adminPassword = nw1;
      sessionStorage.setItem('admin_pw', nw1);
      toast('✅ Lozinka uspješno promijenjena!', 'success');
      document.getElementById('cur-pw').value = '';
      document.getElementById('new-pw').value = '';
      document.getElementById('new-pw2').value = '';
    } else {
      toast('Greška: ' + data.error, 'error');
    }
  } catch(e) {
    toast('Greška pri promjeni lozinke', 'error');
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

// ===== KEYBOARD ENTER FOR LOGIN =====
document.getElementById('pw-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') doLogin();
});
