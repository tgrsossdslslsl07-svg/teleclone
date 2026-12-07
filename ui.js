let isRegisterMode = false;
let onlySubsFeed = false;
let weatherParticles = [];
let weatherAnimId = null;

const VERIFIED_BADGE_SVG = `<svg class="verified-icon" viewBox="0 0 24 24" fill="none" xmlns="http://w3.org"><defs><linearGradient id="vGrad" x1="0" y1="0" x2="0" y2="24" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#06b6d4"/><stop offset="100%" stop-color="#2563eb"/></linearGradient></defs><path d="M12 2.5C13.3 2.5 14.3 3.7 15.5 4.2C16.7 4.7 18.2 4.3 19.1 5.2C20 6.1 19.6 7.6 20.1 8.8C20.6 10 21.8 11 21.8 12.3C21.8 13.6 20.6 14.6 20.1 15.8C19.6 17 20 18.5 19.1 19.4C18.2 20.3 16.7 19.9 15.5 20.4C14.3 20.9 13.3 22.1 12 22.1C10.7 22.1 9.7 20.9 8.5 20.4C7.3 19.9 5.8 20.3 4.9 19.4C4 18.5 4.4 17 3.9 15.8C3.4 14.6 2.2 13.6 2.2 12.3C2.2 11 3.4 10 3.9 8.8C4.4 7.6 4 6.1 4.9 5.2C5.8 4.3 7.3 4.7 8.5 4.2C9.7 3.7 10.7 2.5 12 2.5Z" stroke="url(#vGrad)" stroke-width="2.2" stroke-linejoin="round"/><path d="M8.5 12.5L11 15L15.8 9.8" stroke="url(#vGrad)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

// 1. Личный переключатель пользователя (Тёмная / Светлая)
function applyUserColorMode() {
  const isLight = localStorage.getItem('pulse_light_mode') === 'true';
  document.body.classList.toggle('light-mode', isLight);
  const btn = document.getElementById('mode-toggle-btn');
  if (btn) btn.innerText = isLight ? '🌙 Тёмная' : '☀️ Светлая';
}
applyUserColorMode();

document.getElementById('mode-toggle-btn').onclick = () => {
  const nextLight = !document.body.classList.contains('light-mode');
  localStorage.setItem('pulse_light_mode', nextLight);
  applyUserColorMode();
};

// 2. Глобальный сезон от Админа (Обычная / Новый год / Осень)
function applyTheme(themeId) {
  document.body.classList.remove('theme-newyear', 'theme-autumn');
  if (themeId === 'newyear') document.body.classList.add('theme-newyear');
  if (themeId === 'autumn') document.body.classList.add('theme-autumn');
  startWeatherEffect(themeId);
}

function startWeatherEffect(themeId) {
  const canvas = document.getElementById('weather-canvas');
  const ctx = canvas.getContext('2d');
  if (weatherAnimId) cancelAnimationFrame(weatherAnimId);
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (themeId === 'default') return;

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const count = themeId === 'newyear' ? 55 : 28;
  const leafColors = ['#f59e0b', '#ea580c', '#dc2626', '#d97706'];

  weatherParticles = Array.from({ length: count }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: themeId === 'newyear' ? (Math.random() * 3 + 1.5) : (Math.random() * 5 + 4),
    speedY: Math.random() * 1.2 + 0.6,
    speedX: Math.random() * 1 - 0.5,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.04,
    color: leafColors[Math.floor(Math.random() * leafColors.length)]
  }));

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of weatherParticles) {
      p.y += p.speedY;
      p.x += p.speedX + Math.sin(p.angle) * 0.4;
      p.angle += p.spin;

      if (p.y > canvas.height + 10) { p.y = -10; p.x = Math.random() * canvas.width; }
      if (p.x > canvas.width + 10) p.x = -10;
      if (p.x < -10) p.x = canvas.width + 10;

      ctx.save();
      ctx.translate(p.x, p.y);
      if (themeId === 'newyear') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    weatherAnimId = requestAnimationFrame(draw);
  }
  draw();
}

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
  renderMyProfileOverview();
  loadFeed();
}

async function renderMyProfileOverview() {
  const box = document.getElementById('my-profile-overview');
  box.innerHTML = '<p style="color:var(--text-muted)">Загрузка данных профиля...</p>';
  const info = await getFullProfileInfo(currentUser.id);

  if (info.profile.role === 'channel') {
    box.innerHTML = `
      <div style="text-align:center;">
        <img class="avatar" style="width:72px; height:72px; margin:0 auto 8px;" src="${info.profile.avatar_url || ''}">
        <h3 class="username-row">${info.profile.username} ${info.profile.is_verified ? VERIFIED_BADGE_SVG : ''}</h3>
        <div style="font-size:12px; color:var(--text-muted);">${info.profile.is_approved ? 'Одобренный паблик' : '⏳ Ожидает одобрения админа'}</div>
        <div class="stats-grid">
          <div class="stat-box"><div class="stat-num">${info.subsCount}</div><div class="stat-label">Подписчиков</div></div>
          <div class="stat-box"><div class="stat-num">${info.posts.length}</div><div class="stat-label">Постов</div></div>
          <div class="stat-box"><div class="stat-num">${info.totalLikes}</div><div class="stat-label">Лайков</div></div>
        </div>
      </div>
      <h4 style="margin-top:12px;">Мои публикации:</h4>
      <div id="my-channel-posts-list"></div>
    `;
    renderPosts(info.posts, document.getElementById('my-channel-posts-list'));
  } else {
    box.innerHTML = `
      <h3 class="username-row">${info.profile.username} ${info.profile.role === 'admin' ? '👑' : ''}</h3>
      <p style="font-size:13px; color:var(--text-muted); margin-bottom:12px;">Роль: ${info.profile.role === 'admin' ? 'Владелец (Админ)' : 'Читатель'}</p>
      <h4>⭐ Мои подписки (${info.following.length}):</h4>
      ${info.following.length ? info.following.map(ch => `
        <div class="post-header" style="background:var(--bg); padding:10px; border-radius:12px; margin-top:8px; margin-bottom:0;" onclick="openUserOrChannelModal('${ch.id}')">
          <img class="avatar" style="width:36px; height:36px;" src="${ch.avatar_url || ''}">
          <strong class="username-row">${ch.username} ${ch.is_verified ? VERIFIED_BADGE_SVG : ''}</strong>
        </div>
      `).join('') : '<p style="font-size:13px; color:var(--text-muted);">Вы пока ни на кого не подписаны.</p>'}
    `;
  }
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
    if (tab === 'profile') renderMyProfileOverview();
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
async function loadFeed(isSilent = false) {
  const container = document.getElementById('feed-list');
  if (!isSilent && !container.innerHTML) {
    container.innerHTML = '<p style="text-align:center; color:var(--text-muted);">Загрузка ленты...</p>';
  }
  const posts = await fetchPosts({ onlySubs: onlySubsFeed });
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
      <div class="post-header" onclick="openUserOrChannelModal('${post.profiles?.id}')">
        <img class="avatar" src="${post.profiles?.avatar_url || ''}">
        <div>
          <div class="username-row">
            <strong>${post.profiles?.username || 'Канал'}</strong>
            ${post.profiles?.is_verified ? VERIFIED_BADGE_SVG : ''}
          </div>
          <div style="font-size:11px; color:var(--text-muted);">${new Date(post.created_at).toLocaleString('ru-RU', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'})}</div>
        </div>
      </div>

      <p class="post-content">${post.content}</p>
      
      <div class="post-images">
        ${(post.images || []).map(img => `<img src="${img}">`).join('')}
      </div>

      <div class="post-actions">
        <button id="like-btn-${post.id}" class="action-btn ${isLiked ? 'liked' : ''}" onclick="handleLikeClick('${post.id}', ${isLiked}, ${likesCount})">
          ${isLiked ? '❤️' : '🤍'} ${likesCount}
        </button>
        <button class="action-btn" onclick="document.getElementById('comments-${post.id}').classList.toggle('hidden')">
          💬 ${comments.length}
        </button>
      </div>

      <div id="comments-${post.id}" class="comments-box hidden">
        ${comments.map(c => `
          <div class="comment-item">
            <span class="comment-author" onclick="openUserOrChannelModal('${c.author_id}')">${c.profiles?.username || 'Пользователь'}:</span> ${c.content}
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

async function handleLikeClick(postId, isLiked, currentCount) {
  const btn = document.getElementById(`like-btn-${postId}`);
  if (btn) {
    const nextLiked = !isLiked;
    const nextCount = nextLiked ? currentCount + 1 : Math.max(0, currentCount - 1);
    btn.classList.toggle('liked', nextLiked);
    btn.innerHTML = `${nextLiked ? '❤️' : '🤍'} ${nextCount}`;
    btn.onclick = () => handleLikeClick(postId, nextLiked, nextCount);
  }
  await toggleLike(postId, isLiked);
}

async function handleSendComment(postId) {
  const input = document.getElementById(`comm-input-${postId}`);
  const text = input.value;
  if (!text.trim()) return;
  input.value = '';
  await addComment(postId, text);
  await loadFeed(true);
  document.getElementById(`comments-${postId}`)?.classList.remove('hidden');
}

async function openUserOrChannelModal(targetId) {
  if (!targetId) return;
  const modal = document.getElementById('channel-modal');
  const body = document.getElementById('channel-modal-body');
  modal.classList.remove('hidden');
  body.innerHTML = '<p style="text-align:center; color:var(--text-muted);">Загрузка профиля...</p>';

  const info = await getFullProfileInfo(targetId);

  if (info.profile.role === 'channel') {
    document.getElementById('modal-title').innerText = 'Профиль канала';
    const isSub = mySubscriptions.includes(targetId);

    body.innerHTML = `
      <div style="text-align:center; margin-bottom:16px;">
        <img class="avatar" style="width:76px; height:76px; margin:0 auto 10px;" src="${info.profile.avatar_url || ''}">
        <h2 class="username-row" style="margin-bottom:4px;">${info.profile.username} ${info.profile.is_verified ? VERIFIED_BADGE_SVG : ''}</h2>
        ${info.profile.bio ? `<p style="margin-top:6px; font-size:14px; color:var(--text-muted);">${info.profile.bio}</p>` : ''}
        <div class="stats-grid">
          <div class="stat-box"><div class="stat-num">${info.subsCount}</div><div class="stat-label">Подписчиков</div></div>
          <div class="stat-box"><div class="stat-num">${info.posts.length}</div><div class="stat-label">Постов</div></div>
          <div class="stat-box"><div class="stat-num">${info.totalLikes}</div><div class="stat-label">Лайков</div></div>
        </div>
        ${info.profile.id !== currentUser.id ? `
          <button id="modal-sub-btn" class="${isSub ? 'secondary' : ''}">
            ${isSub ? '✓ Вы подписаны' : '+ Подписаться'}
          </button>
        ` : ''}
      </div>
      <h4 style="margin-bottom:10px;">Публикации:</h4>
      <div id="modal-channel-posts"></div>
    `;

    if (document.getElementById('modal-sub-btn')) {
      document.getElementById('modal-sub-btn').onclick = async () => {
        await toggleSubscribe(targetId);
        openUserOrChannelModal(targetId);
      };
    }
    renderPosts(info.posts, document.getElementById('modal-channel-posts'));
  } else {
    document.getElementById('modal-title').innerText = 'Профиль пользователя';
    body.innerHTML = `
      <div style="text-align:center; margin-bottom:16px;">
        <div class="avatar" style="width:68px; height:68px; margin:0 auto 10px; display:flex; align-items:center; justify-content:center; font-size:26px;">👤</div>
        <h2>${info.profile.username} ${info.profile.role === 'admin' ? '👑' : ''}</h2>
        <p style="font-size:13px; color:var(--text-muted);">${info.profile.role === 'admin' ? 'Владелец платформы' : 'Читатель'}</p>
      </div>
      <h4>⭐ Подписки пользователя (${info.following.length}):</h4>
      ${info.following.length ? info.following.map(ch => `
        <div class="post-header" style="background:var(--bg); padding:10px; border-radius:12px; margin-top:8px; margin-bottom:0;" onclick="openUserOrChannelModal('${ch.id}')">
          <img class="avatar" style="width:36px; height:36px;" src="${ch.avatar_url || ''}">
          <strong class="username-row">${ch.username} ${ch.is_verified ? VERIFIED_BADGE_SVG : ''}</strong>
        </div>
      `).join('') : '<p style="font-size:13px; color:var(--text-muted); margin-top:8px;">Ни на кого не подписан.</p>'}
    `;
  }
}

document.getElementById('close-modal-btn').onclick = () => {
  document.getElementById('channel-modal').classList.add('hidden');
};

document.getElementById('search-input').oninput = async (e) => {
  const q = e.target.value.trim();
  const resDiv = document.getElementById('search-results');
  if (!q) return resDiv.innerHTML = '';

  const channels = await searchChannels(q);
  const posts = await fetchPosts({ query: q });

  let html = '<h4 style="margin:10px 0;">Каналы:</h4>';
  html += channels.map(c => `
    <div class="card post-header" onclick="openUserOrChannelModal('${c.id}')">
      <img class="avatar" src="${c.avatar_url || ''}">
      <strong class="username-row">${c.username} ${c.is_verified ? VERIFIED_BADGE_SVG : ''}</strong>
    </div>
  `).join('') || '<p style="color:var(--text-muted)">Каналов не найдено</p>';

  html += '<h4 style="margin:14px 0 10px;">Новости:</h4><div id="search-posts-container"></div>';
  resDiv.innerHTML = html;
  renderPosts(posts, document.getElementById('search-posts-container'));
};

document.getElementById('save-profile-btn').onclick = () => {
  const newName = document.getElementById('edit-username').value;
  const newBio = document.getElementById('edit-bio').value;
  const avatarFile = document.getElementById('avatar-input').files[0];
  updateProfile(newName, newBio, avatarFile);
};

document.getElementById('logout-btn').onclick = logout;

async function renderAdminPanel() {
  const channels = await adminGetChannels();
  const container = document.getElementById('admin-channels-list');

  const themeControlsHtml = `
    <div class="admin-item" style="margin-bottom: 16px; border-color: var(--primary);">
      <strong>🎨 Тема оформления для всех пользователей:</strong>
      <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:6px; margin-top:10px;">
        <button class="secondary" style="margin:0; padding:8px; font-size:12px;" onclick="adminSetGlobalTheme('default')">🌑 Обычная</button>
        <button class="secondary" style="margin:0; padding:8px; font-size:12px;" onclick="adminSetGlobalTheme('newyear')">❄️ Новый год</button>
        <button class="secondary" style="margin:0; padding:8px; font-size:12px;" onclick="adminSetGlobalTheme('autumn')">🍂 Осень</button>
      </div>
    </div>
  `;

  if (!channels.length) {
    container.innerHTML = themeControlsHtml + '<p style="color:var(--text-muted); margin-top:10px;">Пока нет ни одного паблика.</p>';
    return;
  }

  container.innerHTML = themeControlsHtml + channels.map(c => `
    <div class="admin-item">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <div>
          <div class="username-row"><strong>${c.username}</strong> ${c.is_verified ? VERIFIED_BADGE_SVG : ''}</div>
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

