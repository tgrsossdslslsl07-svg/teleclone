const SB_ID = 'kicngrvittukfmsnqunc';
const SUPABASE_URL = 'https://' + SB_ID + '.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtpY25ncnZpdHR1a2Ztc25xdW5jIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzOTQyNTIsImV4cCI6MjExMTk3MDI1Mn0.I0AcFuzmAXfuwlBu0bjk8DoPc23tBEFL8T9UJuvOrEg';

let supabaseClient = null;
let currentUser = null;
let currentProfile = null;
let mySubscriptions = [];

const MAX_ONLINE_USERS = 200;
let presenceJoined = false;
let currentOnlineCount = 1;

function loadSupabaseLib(url, fallbackUrl) {
  let done = false;
  const s = document.createElement('script');
  s.src = url;
  
  const timer = setTimeout(() => {
    if (!done && fallbackUrl) {
      done = true;
      s.remove();
      loadSupabaseLib(fallbackUrl, null);
    }
  }, 3000);

  s.onload = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    initApp();
  };
  s.onerror = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    if (fallbackUrl) loadSupabaseLib(fallbackUrl, null);
    else alert('Ошибка сети: не удалось загрузить базу данных.');
  };
  document.head.appendChild(s);
}

loadSupabaseLib(
  'https://' + 'cdn.jsdelivr.net' + '/npm/' + '@supabase/supabase-js@2' + '/dist/umd/supabase.min.js',
  'https://' + 'unpkg.com' + '/@supabase/supabase-js@2' + '/dist/umd/supabase.js'
);

function makeTechEmail(username) {
  const clean = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
  return clean + '@newsapp.local';
}

async function initApp() {
  await loadGlobalTheme();

  const room = supabaseClient.channel('pulse-online-limit', {
    config: { presence: { key: Math.random().toString(36).substring(2) } }
  });

  room
    .on('presence', { event: 'sync' }, async () => {
      const state = room.presenceState();
      const onlineCount = Object.keys(state).length;
      currentOnlineCount = onlineCount;

      const badge = document.getElementById('admin-online-counter');
      if (badge) badge.innerText = onlineCount + ' / ' + MAX_ONLINE_USERS;

      if (presenceJoined) return;

      const { data: { session } } = await supabaseClient.auth.getSession();
      if (session) {
        currentUser = session.user;
        await loadCurrentProfile();
      }

      const isAdmin = currentProfile && currentProfile.role === 'admin';
      if (onlineCount > MAX_ONLINE_USERS && !isAdmin) {
        await room.untrack();
        const fullScreen = document.getElementById('server-full-screen');
        if (fullScreen) fullScreen.classList.remove('hidden');
        return;
      }

      presenceJoined = true;
      if (currentProfile) {
        await loadMySubscriptions();
        setupRealtimeSync();
        showApp();
      } else {
        showAuth();
      }
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await room.track({ online_at: new Date().toISOString() });
      }
    });
}

let syncTimer = null;
function setupRealtimeSync() {
  supabaseClient
    .channel('realtime-pulse')
    .on('postgres_changes', { event: '*', schema: 'public' }, () => {
      clearTimeout(syncTimer);
      syncTimer = setTimeout(() => {
        loadGlobalTheme();
        const feedTab = document.getElementById('tab-feed');
        if (feedTab && !feedTab.classList.contains('hidden')) {
          loadFeed(true);
        }
      }, 500);
    })
    .subscribe();
}
async function loadGlobalTheme() {
  const { data } = await supabaseClient.from('app_settings').select('current_theme').eq('id', 1).single();
  if (data && typeof applyTheme === 'function') {
    applyTheme(data.current_theme);
  }
}

async function adminSetGlobalTheme(themeId) {
  const { error } = await supabaseClient.from('app_settings').update({ current_theme: themeId }).eq('id', 1);
  if (error) return alert('Ошибка смены темы: ' + error.message);
  applyTheme(themeId);
}

async function loadCurrentProfile() {
  const { data } = await supabaseClient.from('profiles').select('*').eq('id', currentUser.id).single();
  currentProfile = data;
}

async function loadMySubscriptions() {
  const { data } = await supabaseClient.from('subscriptions').select('channel_id').eq('user_id', currentUser.id);
  mySubscriptions = (data || []).map(s => s.channel_id);
}

async function handleAuth(isRegister, username, password, contactEmail, role) {
  if (!supabaseClient) return alert('База загружается...');
  if (!username || !password) return alert('Введите ник и пароль!');
  if (!/^[a-zA-Z0-9_]+$/.test(username.trim())) return alert('Ник должен быть на английском!');

  const techEmail = makeTechEmail(username);

  if (isRegister) {
    if (!contactEmail) return alert('Укажите вашу почту!');
    const { data, error } = await supabaseClient.rpc('register_user_no_email', {
      p_username: username.trim(),
      p_password: password,
      p_contact_email: contactEmail.trim(),
      p_role: role
    });
    if (error) return alert('Ошибка: ' + error.message);
    if (data && data.error) return alert(data.error);

    await supabaseClient.auth.signInWithPassword({ email: techEmail, password: password });
    alert(role === 'user' ? 'Регистрация успешна!' : 'Заявка на паблик отправлена. Ожидайте одобрения админа.');
  } else {
    const { error } = await supabaseClient.auth.signInWithPassword({ email: techEmail, password: password });
    if (error) return alert('Неверный ник или пароль!');
  }
  await initApp();
}

async function logout() {
  await supabaseClient.auth.signOut();
  location.reload();
}

async function uploadFile(file) {
  const fileName = Date.now() + '_' + Math.random().toString(36).substring(7);
  const { error } = await supabaseClient.storage.from('media').upload(fileName, file);
  if (error) throw error;
  const { data } = supabaseClient.storage.from('media').getPublicUrl(fileName);
  return data.publicUrl;
}

async function createPost(text, files) {
  if (!text.trim() || text.length > 1000) return alert('Текст должен быть от 1 до 1000 символов');
  if (files.length > 3) return alert('Максимум 3 фотографии!');

  const imageUrls = [];
  for (let i = 0; i < files.length; i++) {
    const url = await uploadFile(files[i]);
    imageUrls.push(url);
  }

  const { error } = await supabaseClient.from('posts').insert([{
    author_id: currentUser.id,
    content: text,
    images: imageUrls
  }]);

  if (error) return alert('Ошибка публикации: ' + error.message);
  loadFeed();
}

async function fetchPosts(options = {}) {
  let req = supabaseClient
    .from('posts')
    .select('*, profiles:author_id (id, username, avatar_url, is_verified, is_banned), likes (user_id), comments (id, content, created_at, author_id, profiles:author_id (username))')
    .order('created_at', { ascending: false });

  if (options.query) req = req.ilike('content', '%' + options.query + '%');
  if (options.channelId) req = req.eq('author_id', options.channelId);
  if (options.onlySubs) {
    if (mySubscriptions.length === 0) return [];
    req = req.in('author_id', mySubscriptions);
  }

  const { data, error } = await req;
  if (error) {
    console.error('Ошибка загрузки постов:', error);
    return [];
  }
  return (data || []).filter(p => !(p.profiles && p.profiles.is_banned));
}

async function toggleLike(postId, isLiked) {
  if (isLiked) {
    await supabaseClient.from('likes').delete().eq('user_id', currentUser.id).eq('post_id', postId);
  } else {
    await supabaseClient.from('likes').insert([{ user_id: currentUser.id, post_id: postId }]);
  }
}

async function addComment(postId, text) {
  if (!text.trim()) return;
  await supabaseClient.from('comments').insert([{
    post_id: postId,
    author_id: currentUser.id,
    content: text.trim()
  }]);
}

async function toggleSubscribe(channelId) {
  const isSub = mySubscriptions.includes(channelId);
  if (isSub) {
    mySubscriptions = mySubscriptions.filter(id => id !== channelId);
    await supabaseClient.from('subscriptions').delete().eq('user_id', currentUser.id).eq('channel_id', channelId);
  } else {
    mySubscriptions.push(channelId);
    await supabaseClient.from('subscriptions').insert([{ user_id: currentUser.id, channel_id: channelId }]);
  }
}

async function getFullProfileInfo(targetId) {
  const { data: profile } = await supabaseClient.from('profiles').select('*').eq('id', targetId).single();
  
  if (profile.role === 'channel') {
    const [{ count: subsCount }, posts] = await Promise.all([
      supabaseClient.from('subscriptions').select('*', { count: 'exact', head: true }).eq('channel_id', targetId),
      fetchPosts({ channelId: targetId })
    ]);
    const totalLikes = posts.reduce((sum, p) => sum + (p.likes ? p.likes.length : 0), 0);
    return { profile, subsCount: subsCount || 0, posts, totalLikes };
  } else {
    const { data: subs } = await supabaseClient
      .from('subscriptions')
      .select('channel_id, profiles:channel_id (id, username, avatar_url, is_verified)')
      .eq('user_id', targetId);
    const following = (subs || []).map(s => s.profiles).filter(Boolean);
    return { profile, following };
  }
}

async function searchChannels(query) {
  if (!query) return [];
  const { data } = await supabaseClient
    .from('profiles')
    .select('*')
    .eq('role', 'channel')
    .eq('is_banned', false)
    .ilike('username', '%' + query + '%');
  return data || [];
}

async function updateProfile(newUsername, newBio, avatarFile) {
  if (!/^[a-zA-Z0-9_]+$/.test(newUsername.trim())) return alert('Ник должен быть на английском!');

  const updates = { username: newUsername.trim() };
  const newTechEmail = makeTechEmail(newUsername);
  await supabaseClient.auth.updateUser({ email: newTechEmail });

  if (currentProfile.role === 'channel') {
    updates.bio = newBio.trim();
    if (avatarFile) updates.avatar_url = await uploadFile(avatarFile);
  }
  
  const { error } = await supabaseClient.from('profiles').update(updates).eq('id', currentUser.id);
  if (error) return alert('Ошибка: ' + error.message);
  await loadCurrentProfile();
  renderMyProfileOverview();
  alert('Профиль обновлен!');
}

async function adminGetChannels() {
  const { data } = await supabaseClient.from('profiles').select('*').eq('role', 'channel');
  return data || [];
}

async function adminToggleField(channelId, field, currentValue) {
  const { error } = await supabaseClient.from('profiles').update({ [field]: !currentValue }).eq('id', channelId);
  if (error) alert('Ошибка админки: ' + error.message);
  else await renderAdminPanel();
}

async function deletePost(postId) {
  await supabaseClient.from('posts').delete().eq('id', postId);
  loadFeed();
}
