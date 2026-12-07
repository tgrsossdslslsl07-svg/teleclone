let isRegisterMode = false;

document.getElementById('toggle-auth-btn').onclick = () => {
  isRegisterMode = !isRegisterMode;
  document.getElementById('auth-title').innerText = isRegisterMode ? 'Регистрация' : 'Вход';
  document.getElementById('reg-fields').classList.toggle('hidden', !isRegisterMode);
  document.getElementById('auth-submit-btn').innerText = isRegisterMode ? 'Зарегистрироваться' : 'Войти';
  document.getElementById('toggle-auth-btn').innerText = isRegisterMode ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Регистрация';
};

document.getElementById('auth-submit-btn').onclick = () => {
  const user = document.getElementById('username').value;
  const pass = document.getElementById('password').value;
  const email = document.getElementById('contact-email').value;
  const role = document.getElementById('role-select').value;
  handleAuth(isRegisterMode, user, pass, email, role);
};

function showAuth() {
  document.getElementById('auth-screen').classList.remove('hidden');
  document.getElementById('app-screen').classList.add('hidden');
  document.getElementById('bottom-nav').classList.add('hidden');
}

function showApp() {
  if (currentProfile.is_banned) {
    document.body.innerHTML = '<h2 style="text-align:center;margin-top:50px;">Ваш аккаунт заблокирован администратором.</h2>';
    return;
  }
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('app-screen').classList.remove('hidden');
  document.getElementById('bottom-nav').classList.remove('hidden');

  if (currentProfile.role === 'channel' && currentProfile.is_approved) {
    document.getElementById('create-post-box').classList.remove('hidden');
  }
  if (currentProfile.role === 'channel') {
    document.getElementById('channel-avatar-upload').classList.remove('hidden');
  }
  if (currentProfile.role === 'admin') {
    document.getElementById('admin-panel').classList.remove('hidden');
    renderAdminPanel();
  }

  document.getElementById('edit-username').value = currentProfile.username;
  document.getElementById('profile-role-badge').innerText = `Статус: ${currentProfile.role.toUpperCase()} ${currentProfile.role === 'channel' && !currentProfile.is_approved ? '(Ожидает одобрения)' : ''}`;
  
  loadFeed();
}

document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const tab = btn.dataset.tab;
    ['feed', 'search', 'profile'].forEach(t => {
      document.getElementById(`tab-${t}`).classList.toggle('hidden', t !== tab);
    });
    if (tab === 'feed') loadFeed();
  };
});

document.getElementById('post-text').oninput = (e) => {
  document.getElementById('char-count').innerText = `${e.target.value.length} / 1000`;
};

document.getElementById('publish-btn').onclick = async () => {
  const text = document.getElementById('post-text').value;
  const files = document.getElementById('post-images').files;
  await createPost(text, files);
  document.getElementById('post-text').value = '';
  document.getElementById('post-images').value = '';
  document.getElementById('char-count').innerText = '0 / 1000';
};

async function loadFeed() {
  const posts = await fetchPosts();
  renderPosts(posts, document.getElementById('feed-list'));
}

function renderPosts(posts, container) {
  container.innerHTML = posts.map(post => `
    <div class="card">
      <div class="post-header">
        <img class="avatar" src="${post.profiles?.avatar_url || ''}" onerror="this.style.background='#0084ff'">
        <div>
          <strong>${post.profiles?.username || 'Канал'}</strong>
          ${post.profiles?.is_verified ? '<span class="badge">✔</span>' : ''}
        </div>
      </div>
      <p style="white-space: pre-wrap;">${post.content}</p>
      <div class="post-images">
        ${(post.images || []).map(img => `<img src="${img}">`).join('')}
      </div>
      ${currentProfile.role === 'admin' ? `<button class="danger" style="margin-top:10px" onclick="deletePost('${post.id}')">Удалить пост</button>` : ''}
    </div>
  `).join('');
}

document.getElementById('search-input').oninput = async (e) => {
  const q = e.target.value.trim();
  const resDiv = document.getElementById('search-results');
  if (!q) return resDiv.innerHTML = '';

  const channels = await searchChannels(q);
  const posts = await fetchPosts(q);

  let html = '<h4>Каналы:</h4>';
  html += channels.map(c => `
    <div class="card post-header">
      <img class="avatar" src="${c.avatar_url || ''}" onerror="this.style.background='#0084ff'">
      <strong>${c.username} ${c.is_verified ? '<span class="badge">✔</span>' : ''}</strong>
    </div>
  `).join('') || '<p>Каналов не найдено</p>';

  html += '<h4>Новости:</h4><div id="search-posts-container"></div>';
  resDiv.innerHTML = html;
  renderPosts(posts, document.getElementById('search-posts-container'));
};

document.getElementById('save-profile-btn').onclick = () => {
  const newName = document.getElementById('edit-username').value;
  const avatarFile = document.getElementById('avatar-input').files[0];
  updateProfile(newName, avatarFile);
};

document.getElementById('logout-btn').onclick = logout;

async function renderAdminPanel() {
  const channels = await adminGetChannels();
  const container = document.getElementById('admin-channels-list');
  
  if (!channels.length) {
    container.innerHTML = '<p style="color:var(--text-muted); margin-top:10px;">Пока нет ни одного паблика.</p>';
    return;
  }

  container.innerHTML = channels.map(c => `
    <div class="admin-item">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <div>
          <strong>${c.username}</strong> ${c.is_verified ? '<span class="badge">✔</span>' : ''}
          <div style="font-size:12px; color:var(--text-muted);">${c.contact_email || 'Без почты'}</div>
        </div>
        <div>
          ${c.is_banned 
            ? '<span class="status-pill pill-ban">Забанен</span>' 
            : (c.is_approved 
                ? '<span class="status-pill pill-ok">Одобрен</span>' 
                : '<span class="status-pill pill-wait">Ждёт одобрения</span>')}
        </div>
      </div>

      <div class="admin-actions">
        <button class="${c.is_approved ? 'secondary' : 'success'}" onclick="adminToggleField('${c.id}', 'is_approved', ${c.is_approved})">
          ${c.is_approved ? 'Отозвать доступ' : '✅ Одобрить паблик'}
        </button>
        <button class="secondary" onclick="adminToggleField('${c.id}', 'is_verified', ${c.is_verified})">
          ${c.is_verified ? 'Снять галочку' : '☑️ Выдать галочку'}
        </button>
        <button class="danger" style="grid-column: span 2;" onclick="adminToggleField('${c.id}', 'is_banned', ${c.is_banned})">
          ${c.is_banned ? '🔓 Разблокировать паблик' : '🚫 Заблокировать паблик'}
        </button>
      </div>
    </div>
  `).join('');
}
