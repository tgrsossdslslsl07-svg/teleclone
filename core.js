// ВСТАВЬТЕ СВОИ ДАННЫЕ ИЗ SUPABASE (Settings -> API)
const SB_ID = 'kicngrvittukfmsnqunc';
const SUPABASE_URL = 'https://' + SB_ID + '.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtpY25ncnZpdHR1a2Ztc25xdW5jIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzOTQyNTIsImV4cCI6MjExMTk3MDI1Mn0.I0AcFuzmAXfuwlBu0bjk8DoPc23tBEFL8T9UJuvOrEg';
const DB_ENDPOINT = SUPABASE_URL + '/rest/v1/app_state?id=eq.1';

let currentUser = null;
let currentProfile = null;

// Инициализация сессии
async function initApp() {
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (session) {
    currentUser = session.user;
    await loadCurrentProfile();
    showApp();
  } else {
    showAuth();
  }
}

async function loadCurrentProfile() {
  const { data } = await supabaseClient
    .from('profiles')
    .select('*')
    .eq('id', currentUser.id)
    .single();
  currentProfile = data;
}

// Регистрация и вход
async function handleAuth(isRegister, email, password, username, role) {
  if (isRegister) {
    const { data, error } = await supabaseClient.auth.signUp({ email, password });
    if (error) return alert(error.message);

    // Если регистрируется паблик, ставим is_approved = false
    const isApproved = role === 'user';
    const { error: profError } = await supabaseClient.from('profiles').insert([{
      id: data.user.id,
      username: username,
      role: role,
      is_approved: isApproved
    }]);
    if (profError) return alert(profError.message);
    alert(isApproved ? 'Регистрация успешна!' : 'Заявка на создание паблика отправлена. Ожидайте одобрения админа.');
  } else {
    const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) return alert(error.message);
  }
  await initApp();
}

async function logout() {
  await supabaseClient.auth.signOut();
  location.reload();
}

// Загрузка фото в Storage
async function uploadFile(file) {
  const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}`;
  const { error } = await supabaseClient.storage.from('media').upload(fileName, file);
  if (error) throw error;
  const { data } = supabaseClient.storage.from('media').getPublicUrl(fileName);
  return data.publicUrl;
}

// Создание поста (только паблики, до 1000 символов, до 3 фото)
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

// Получение ленты новостей
async function fetchPosts(query = '') {
  let req = supabaseClient
    .from('posts')
    .select('*, profiles(username, avatar_url, is_verified, is_banned)')
    .order('created_at', { ascending: false });

  if (query) {
    req = req.ilike('content', `%${query}%`);
  }
  const { data } = await req;
  // Скрываем посты забаненных каналов
  return (data || []).filter(p => !p.profiles?.is_banned);
}

// Поиск каналов
async function searchChannels(query) {
  if (!query) return [];
  const { data } = await supabaseClient
    .from('profiles')
    .select('*')
    .eq('role', 'channel')
    .eq('is_banned', false)
    .ilike('username', `%${query}%`);
  return data || [];
}

// Обновление профиля
async function updateProfile(newUsername, avatarFile) {
  const updates = { username: newUsername };
  if (currentProfile.role === 'channel' && avatarFile) {
    updates.avatar_url = await uploadFile(avatarFile);
  }
  const { error } = await supabaseClient.from('profiles').update(updates).eq('id', currentUser.id);
  if (error) return alert(error.message);
  await loadCurrentProfile();
  alert('Профиль обновлен!');
}

// --- АДМИН ФУНКЦИИ ---
async function adminGetChannels() {
  const { data } = await supabaseClient.from('profiles').select('*').eq('role', 'channel');
  return data || [];
}

async function adminToggleField(channelId, field, currentValue) {
  await supabaseClient.from('profiles').update({ [field]: !currentValue }).eq('id', channelId);
  renderAdminPanel();
}

async function deletePost(postId) {
  await supabaseClient.from('posts').delete().eq('id', postId);
  loadFeed();
}
