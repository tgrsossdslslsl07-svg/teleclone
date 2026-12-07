// Ваши данные Supabase
const SB_ID = 'kicngrvittukfmsnqunc';
const SUPABASE_URL = 'https://' + SB_ID + '.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtpY25ncnZpdHR1a2Ztc25xdW5jIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzOTQyNTIsImV4cCI6MjExMTk3MDI1Mn0.I0AcFuzmAXfuwlBu0bjk8DoPc23tBEFL8T9UJuvOrEg';

let supabaseClient = null;
let currentUser = null;
let currentProfile = null;

// Загружаем библиотеку Supabase целиком
const sbScript = document.createElement('script');
sbScript.src = 'https://' + 'cdn.jsdelivr.net' + '/npm/' + '@supabase/supabase-js@2' + '/dist/umd/supabase.min.js';
sbScript.onload = () => {
  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  initApp();
};
document.head.appendChild(sbScript);

// 1. Инициализируем клиент Supabase (этой строчки не хватало!)

let currentUser = null;
let currentProfile = null;

// Превращаем ник в технический email для обхода ограничения Supabase Auth
function makeTechEmail(username) {
  const clean = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
  return `${clean}@newsapp.local`;
}

// Инициализация сессии
async function initApp() {
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (session) {
    currentUser = session.user;
    await loadCurrentProfile();
    if (currentProfile) {
      showApp();
    } else {
      showAuth();
    }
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

// 2. Регистрация и вход по Нику + Паролю
async function handleAuth(isRegister, username, password, contactEmail, role) {
  if (!username || !password) return alert('Введите ник и пароль!');
  
  if (!/^[a-zA-Z0-9_]+$/.test(username.trim())) {
    return alert('Ник должен содержать только английские буквы, цифры или _');
  }

  const techEmail = makeTechEmail(username);

  if (isRegister) {
    if (!contactEmail) return alert('Укажите вашу почту!');

    // Проверяем, не занят ли ник
    const { data: existing } = await supabaseClient
      .from('profiles')
      .select('username')
      .ilike('username', username.trim())
      .maybeSingle();
      
    if (existing) return alert('Этот ник уже занят!');

    const { data, error } = await supabaseClient.auth.signUp({ 
      email: techEmail, 
      password: password 
    });
    if (error) return alert('Ошибка регистрации: ' + error.message);

    const isApproved = role === 'user';
    const { error: profError } = await supabaseClient.from('profiles').insert([{
      id: data.user.id,
      username: username.trim(),
      contact_email: contactEmail.trim(),
      role: role,
      is_approved: isApproved
    }]);

    if (profError) return alert('Ошибка создания профиля: ' + profError.message);
    alert(isApproved ? 'Регистрация успешна!' : 'Заявка на паблик отправлена. Ожидайте одобрения админа.');
  } else {
    // Вход по нику
    const { error } = await supabaseClient.auth.signInWithPassword({ 
      email: techEmail, 
      password: password 
    });
    if (error) return alert('Неверный ник или пароль!');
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
  if (!/^[a-zA-Z0-9_]+$/.test(newUsername.trim())) {
    return alert('Ник должен содержать только английские буквы, цифры или _');
  }

  const updates = { username: newUsername.trim() };
  
  const newTechEmail = makeTechEmail(newUsername);
  await supabaseClient.auth.updateUser({ email: newTechEmail });

  if (currentProfile.role === 'channel' && avatarFile) {
    updates.avatar_url = await uploadFile(avatarFile);
  }
  
  const { error } = await supabaseClient.from('profiles').update(updates).eq('id', currentUser.id);
  if (error) return alert('Ошибка: ' + error.message);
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
