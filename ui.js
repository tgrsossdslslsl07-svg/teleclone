let isRegisterMode = false;
let onlySubsFeed = false;

// SVG-галочка (волнистый голубой контур с градиентом)
const VERIFIED_BADGE_SVG = `
<svg class="verified-icon" viewBox="0 0 24 24" fill="none" xmlns="http://w3.org">
  <defs>
    <linearGradient id="vGrad" x1="0" y1="0" x2="0" y2="24" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#06b6d4"/>
      <stop offset="100%" stop-color="#2563eb"/>
    </linearGradient>
  </defs>
  <path d="M12 2.5C13.3 2.5 14.3 3.7 15.5 4.2C16.7 4.7 18.2 4.3 19.1 5.2C20 6.1 19.6 7.6 20.1 8.8C20.6 10 21.8 11 21.8 12.3C21.8 13.6 20.6 14.6 20.1 15.8C19.6 17 20 18.5 19.1 19.4C18.2 20.3 16.7 19.9 15.5 20.4C14.3 20.9 13.3 22.1 12 22.1C10.7 22.1 9.7 20.9 8.5 20.4C7.3 19.9 5.8 20.3 4.9 19.4C4 18.5 4.4 17 3.9 15.8C3.4 14.6 2.2 13.6 2.2 12.3C2.2 11 3.4 10 3.9 8.8C4.4 7.6 4 6.1 4.9 5.2C5.8 4.3 7.3 4.7 8.5 4.2C9.7 3.7 10.7 2.5 12 2.5Z" stroke="url(#vGrad)" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M8.5 12.5L11 15L15.8 9.8" stroke="url(#vGrad)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

// --- СОХРАНЕНИЕ ТЕМЫ ---
function applySavedTheme() {
  const saved = localStorage.getItem('newsline_theme');
  if (saved === 'light') document.body.classList.add('light-theme');
}
applySavedTheme();

document.getElementById('theme-toggle-btn').onclick = () => {
  document.body.classList.toggle('light-theme');
  const isLight = document.body.classList.contains('light-theme');
  localStorage.setItem('newsline_theme', isLight ? 'light' : 'dark');
};

// --- АВТОРИЗАЦИЯ ---
document.getElementById('toggle-auth-btn').onclick = () => {
  isRegisterMode = !isRegisterMode;
  document.getElementById('auth-title').innerText = isRegisterMode ? 'Регистрация' : 'Вход в аккаунт';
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
    document.getElementById('channel-settings').classList.remove('hidden');
    document.getElementById('edit-bio').value = currentProfile.bio || '';
  }
  if (currentProfile.role === 'admin') {
    document.getElementById('admin-panel').classList.remove('hidden');
    renderAdminPanel();
  }

  document.getElementById('edit-username').value = currentProfile.username;
  document.getElementById('profile-role-badge').innerText = `Статус: ${currentProfile.role.toUpperCase()} ${currentProfile.role === 'channel' && !currentProfile.is_approved ? '(Ожидает одобрения)' : ''}`;
  
  loadFeed();
}

// --- НАВИГАЦИЯ ---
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

document.getElementById('filter-all-btn').onclick = () => {
  onlySubsFeed = false;
  document.getElementById('filter-all-btn').classList.add('active');
  document.getElementById('filter-subs-btn').classList.remove('active');
  loadFeed();
};

document.getElementById('filter-subs-btn').onclick = () => {
  onlySubsFeed = true;
  document.getElementById('filter-subs-btn').classList.add('active');
  document.getElementById('filter-all-btn').classList.remove('active');
  loadFeed();
};

// --- ПОСТЫ, ЛАЙКИ, КОММЕНТАРИИ ---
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
  const posts = await fetchPosts({ onlySubs: onlySubsFeed });
  const container = document.getElementById('feed-list');
  if (!posts.length && onlySubsFeed) {
    container.innerHTML = '<div class="card"><p style="color:var(--text-muted);text-align:center;">Вы ещё не подписаны ни на один канал или в них пока нет постов.</p></div>';
    return;
  }
  renderPosts(posts, container);
}

function renderPosts(posts, container) {
  container.innerHTML = posts.map(post => {
    const likesCount = post.likes?.length || 0;
    const isLiked = (post.likes || []).some(l => l.user_id === currentUser.id);
    const comments = post.comments || [];

    return `
    <div class="card">
      <div class="post-header" onclick="openChannelModal('${post.profiles?.id}')">
        <img class="avatar" src="${post.profiles?.avatar_url || ''}" onerror="this.style.background='linear-gradient(135deg, #06b6d4, #2563eb)'">
        <div>
          <strong>${post.profiles?.username || 'Канал'}</strong>
          ${post.profiles?.is_verified ? VERIFIED_BADGE_SVG : ''}
          <div style="font-size:11px; color:var(--text-muted);">${new Date(post.created_at).toLocaleString('ru-RU', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'})}</div>
        </div>
      </div>

      <p class="post-content">${post.content}</p>
      
      <div class="post-images">
        ${(post.images || []).map(img => `<img src="${img}">`).join('')}
      </div>

      <div class="post-actions">
        <button class="action-btn ${isLiked ? 'liked' : ''}" onclick="handleLikeClick('${post.id}', ${isLiked})">
          ${isLiked ? '❤️' : '🤍'} ${likesCount}
        </button>
        <button class="action-btn" onclick="document.getElementById('comments-${post.id}').classList.toggle('hidden')">
          💬 ${comments.length}
        </button>
      </div>

      <div id="comments-${post.id}" class="comments-box hidden">
        ${comments.map(c => `
          <div class="comment-item">
            <strong>${c.profiles?.username || 'Пользователь'}:</strong> ${c.content}
          </div>
        `).join('')}
        <div class="comment-form">
          <input type="text" id="comm-input-${post.id}" placeholder="Написать комментарий...">
          <button onclick="handleSendComment('${post.id}')">➤</button>
        </div>
      </div>

      ${currentProfile.role === 'admin' ? `<button class="danger" style="margin-top:10px" onclick="deletePost('${post.id}')">🗑 Удалить пост</button>` : ''}
    </div>
  `}).join('');
}

async function handleLikeClick(postId, isLiked) {
  await toggleLike(postId, isLiked);
  loadFeed();
}

async function handleSendComment(postId) {
  const input = document.getElementById(`comm-input-${postId}`);
  if (!input.value.trim()) return;
  await addComment(postId, input.value);
  await loadFeed();
  document.getElementById(`comments-${postId}`)?.classList.remove('hidden');
}

// --- ПРОФИЛЬ КАНАЛА ПО КЛИКУ ---
async function openChannelModal(channelId) {
  if (!channelId) return;
  const modal = document.getElementById('channel-modal');
  const body = document.getElementById('channel-modal-body');
  modal.classList.remove('hidden');
  body.innerHTML = '<p style="text-align:center;">Загрузка профиля...</p>';

  const { profile, subsCount } = await getChannelProfile(channelId);
  const posts = await fetchPosts({ channelId });
  const isSub = mySubscriptions.includes(channelId);

  body.innerHTML = `
    <div style="text-align:center; margin-bottom:16px;">
      <img class="avatar" style="width:76px; height:76px; margin:0 auto 10px;" src="${profile.avatar_url || ''}">
      <h2 style="margin-bottom:4px;">${profile.username} ${profile.is_verified ? VERIFIED_BADGE_SVG : ''}</h2>
      <p style="font-size:13px; color:var(--text-muted);">Подписчиков: <strong>${subsCount}</strong></p>
      ${profile.bio ? `<p style="margin-top:8px; font-size:14px;">${profile.bio}</p>` : ''}
      ${profile.id !== currentUser.id ? `
        <button id="modal-sub-btn" class="${isSub ? 'secondary' : ''}" style="margin-top:12px;">
          ${isSub ? '✓ Вы подписаны' : '+ Подписаться'}
        </button>
      ` : ''}
    </div>
    <h4 style="margin-bottom:10px;">Публикации канала (${posts.length}):</h4>
    <div id="modal-channel-posts"></div>
  `;

  if (document.getElementById('modal-sub-btn')) {
    document.getElementById('modal-sub-btn').onclick = async () => {
      await toggleSubscribe(channelId);
      openChannelModal(channelId);
    };
  }
  renderPosts(posts, document.getElementById('modal-channel-posts'));
}

document.getElementById('close-modal-btn').onclick = () => {
  document.getElementById('channel-modal').classList.add('hidden');
};

// --- ПОИСК ---
document.getElementById('search-input').oninput = async (e) => {
  const q = e.target.value.trim();
  const resDiv = document.getElementById('search-results');
  if (!q) return resDiv.innerHTML = '';

  const channels = await searchChannels(q);
  const posts = await fetchPosts({ query: q });

  let html = '<h4 style="margin:10px 0;">Каналы:</h4>';
  html += channels.map(c => `
    <div class="card post-header" onclick="openChannelModal('${c.id}')">
      <img class="avatar" src="${c.avatar_url || ''}">
      <strong>${c.username} ${c.is_verified ? VERIFIED_BADGE_SVG : ''}</strong>
    </div>
  `).join('') || '<p style="color:var(--text-muted)">Каналов не найдено</p>';

  html += '<h4 style="margin:14px 0 10px;">Новости:</h4><div id="search-posts-container"></div>';
  resDiv.innerHTML = html;
  renderPosts(posts, document.getElementById('search-posts-container'));
};

// --- СОХРАНЕНИЕ ПРОФИЛЯ ---
document.getElementById('save-profile-btn').onclick = () => {
  const newName = document.getElementById('edit-username').value;
  const newBio = document.getElementById('edit-bio').value;
  const avatarFile = document.getElementById('avatar-input').files[0];
  updateProfile(newName, newBio, avatarFile);
};

document.getElementById('logout-btn').onclick = logout;

// --- АДМИН-ПАНЕЛЬ ---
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
          <strong>${c.username}</strong> ${c.is_verified ? VERIFIED_BADGE_SVG : ''}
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
