let isRegisterMode = false;

// Переключение Вход / Регистрация
document.getElementById('toggle-auth-btn').onclick = () => {
  isRegisterMode = !isRegisterMode;
  document.getElementById('auth-title').innerText = isRegisterMode ? 'Регистрация' : 'Вход';
  document.getElementById('reg-fields').classList.toggle('hidden', !isRegisterMode);
  document.getElementById('auth-submit-btn').innerText = isRegisterMode ? 'Зарегистрироваться' : 'Войти';
  document.getElementById('toggle-auth-btn').innerText = isRegisterMode ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Регистрация';
};

// Отправка формы Входа / Регистрации (Ник + Пароль, затем Почта)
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

  // Настройка прав интерфейса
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

// Навигация по 3 вкладкам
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

// Счетчик символов поста
document.getElementById('post-text').oninput = (e) => {
  document.getElementById('char-count').innerText = `${e.target.value.length} / 1000`;
};

// Публикация поста
document.getElementById('publish-btn').onclick = async () => {
  const text = document.getElementById('post-text').value;
  const files = document.getElementById('post-images').files;
  await createPost(text, files);
  document.getElementById('post-text').value = '';
  document.getElementById('post-images').value = '';
  document.getElementById('char-count').innerText = '0 / 1000';
};

// Отрисовка ленты
async function loadFeed() {
  const posts = await fetchPosts();
  renderPosts(posts, document.getElementById('feed-list'));
}

function renderPosts(posts, container) {
  container.innerHTML = posts.map(post => `
    <div class="card">
      <div class="post-header">
        <img class="avatar" src="${post.profiles?.avatar_url || 'https://placehold.co'}">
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

// Поиск новостей и каналов
document.getElementById('search-input').oninput = async (e) => {
  const q = e.target.value.trim();
  const resDiv = document.getElementById('search-results');
  if (!q) return resDiv.innerHTML = '';

  const channels = await searchChannels(q);
  const posts = await fetchPosts(q);

  let html = '<h4>Каналы:</h4>';
  html += channels.map(c => `
    <div class="card post-header">
      <img class="avatar" src="${c.avatar_url || 'https://placehold.co'}">
      <strong>${c.username} ${c.is_verified ? '<span class="badge">✔</span>' : ''}</strong>
    </div>
  `).join('') || '<p>Каналов не найдено</p>';

  html += '<h4>Новости:</h4><div id="search-posts-container"></div>';
  resDiv.innerHTML = html;
  renderPosts(posts, document.getElementById('search-posts-container'));
};

// Сохранение профиля
document.getElementById('save-profile-btn').onclick = () => {
  const newName = document.getElementById('edit-username').value;
  const avatarFile = document.getElementById('avatar-input').files[0];
  updateProfile(newName, avatarFile);
};

document.getElementById('logout-btn').onclick = logout;

// Отрисовка админ-панели
async function renderAdminPanel() {
  const channels = await adminGetChannels();
  document.getElementById('admin-channels-list').innerHTML = channels.map(c => `
    <div class="card" style="border: 1px solid #eee;">
      <strong>${c.username}</strong> ${c.is_verified ? '✔' : ''} ${c.is_banned ? '(ЗАБАНЕН)' : ''}
      <br><small>Почта: ${c.contact_email || 'не указана'}</small>
      <div style="display:flex; gap:5px; margin-top:8px;">
        <button class="secondary" onclick="adminToggleField('${c.id}', 'is_approved', ${c.is_approved})">
          ${c.is_approved ? 'Снять одобрение' : 'Одобрить канал'}
        </button>
        <button class="secondary" onclick="adminToggleField('${c.id}', 'is_verified', ${c.is_verified})">
          ${c.is_verified ? 'Убрать галочку' : 'Выдать галочку'}
        </button>
        <button class="danger" onclick="adminToggleField('${c.id}', 'is_banned', ${c.is_banned})">
          ${c.is_banned ? 'Разбанить' : 'Забанить'}
        </button>
      </div>
    </div>
  `).join('');
}

// Запуск
initApp();
