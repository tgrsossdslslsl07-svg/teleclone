const SB_ID = 'kicngrvittukfmsnqunc';
const SUPABASE_URL = 'https://' + SB_ID + '.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtpY25ncnZpdHR1a2Ztc25xdW5jIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzOTQyNTIsImV4cCI6MjExMTk3MDI1Mn0.I0AcFuzmAXfuwlBu0bjk8DoPc23tBEFL8T9UJuvOrEg';
const DB_ENDPOINT = SUPABASE_URL + '/rest/v1/app_state?id=eq.1';

const sbHeaders = {
  'apikey': SUPABASE_KEY,
  'Authorization': 'Bearer ' + SUPABASE_KEY,
  'Content-Type': 'application/json',
  'Prefer': 'return=minimal'
};

let isMobileDevice = false;
function detectDevice() {
  const uaMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  isMobileDevice = uaMobile || window.innerWidth <= 768;
  document.body.classList.toggle('is-mobile', isMobileDevice);
  const badge = document.getElementById('dev-badge');
  if (badge) badge.innerText = isMobileDevice ? '📱 Мобильная версия' : '💻 Версия для ПК';
}
detectDevice();
window.addEventListener('resize', detectDevice);

const BADGES = {'':'Нет','☑️':'Галочка','⭐':'Premium','👑':'Корона','🛡️':'Модер','🔥':'Топ','⚜️':'Основатель'};

const RARITY = {
  common:     { name: 'Обычный', color: '#95a5a6', cls: '' },
  rare:       { name: 'Редкий', color: '#3498db', cls: 'r-rare' },
  epic:       { name: 'Эпический', color: '#af7ac5', cls: 'r-epic' },
  legend:     { name: 'Легендарный', color: '#f1c40f', cls: 'r-legend' },
  mythic:     { name: 'Мифический', color: '#ff4757', cls: 'r-mythic' },
  impossible: { name: 'Невозможный', color: '#ffffff', cls: 'r-impossible' }
};

const GIFTS = new Array(
  {id:'bear', e:'🧸', t:'Плюшевый мишка', p:15, r:'common'},
  {id:'rose', e:'🌹', t:'Красная роза', p:20, r:'common'},
  {id:'coffee', e:'☕', t:'Горячий кофе', p:25, r:'common'},
  {id:'pizza', e:'🍕', t:'Кусок пиццы', p:30, r:'common'},
  {id:'balloon', e:'🎈', t:'Воздушный шар', p:40, r:'common'},
  {id:'cake', e:'🎂', t:'Праздничный торт', p:50, r:'common'},
  {id:'cat', e:'🐱', t:'Милый котик', p:75, r:'rare'},
  {id:'dog', e:'🐶', t:'Верный пёс', p:85, r:'rare'},
  {id:'ring', e:'💍', t:'Кольцо с камнем', p:100, r:'rare'},
  {id:'gamepad', e:'🎮', t:'Геймпад Pro', p:120, r:'rare'},
  {id:'guitar', e:'🎸', t:'Электрогитара', p:140, r:'rare'},
  {id:'rocket', e:'🚀', t:'Ракета на Луну', p:180, r:'epic'},
  {id:'gem', e:'💎', t:'Синий Алмаз', p:250, r:'epic'},
  {id:'watch', e:'⌚', t:'Золотые часы', p:350, r:'epic'},
  {id:'ufo', e:'🛸', t:'НЛО', p:420, r:'epic'},
  {id:'car', e:'🏎️', t:'Спорткар', p:500, r:'epic'},
  {id:'pepe', e:'🐸', t:'Редкий Пепе', p:750, r:'legend'},
  {id:'crown', e:'👑', t:'Корона VIP', p:1000, r:'legend'},
  {id:'lion', e:'🦁', t:'Золотой Лев', p:1200, r:'legend'},
  {id:'dragon', e:'🐉', t:'Золотой Дракон', p:1500, r:'legend'},
  {id:'phoenix', e:'🦅', t:'Огненный Феникс', p:2000, r:'mythic'},
  {id:'cup', e:'🏆', t:'Кубок Создателя', p:2500, r:'mythic'},
  {id:'galaxy', e:'🌌', t:'Галактика', p:3500, r:'mythic'},
  {id:'universe', e:'🪐', t:'Властелин Миров', p:5000, r:'mythic'},
  {id:'imp_pepe', e:'🐸', t:'Черный Пепе', p:10000, r:'impossible', max:100},
  {id:'imp_diamond', e:'💠', t:'Темный Алмаз', p:12000, r:'impossible', max:80},
  {id:'imp_skull', e:'💀', t:'Череп Бездны', p:15000, r:'impossible', max:70},
  {id:'imp_dragon', e:'🐲', t:'Пустотный Дракон', p:18000, r:'impossible', max:60},
  {id:'imp_blade', e:'🗡️', t:'Клинок Тени', p:20000, r:'impossible', max:50},
  {id:'imp_eye', e:'🧿', t:'Око Бездны', p:22000, r:'impossible', max:45},
  {id:'imp_crown', e:'👑', t:'Корона Тьмы', p:25000, r:'impossible', max:40},
  {id:'imp_meteor', e:'☄️', t:'Черный Метеор', p:28000, r:'impossible', max:35},
  {id:'imp_hole', e:'🕳️', t:'Черная Дыра', p:30000, r:'impossible', max:30},
  {id:'imp_ghost', e:'👻', t:'Призрак Эфира', p:33000, r:'impossible', max:25},
  {id:'imp_cube', e:'🧊', t:'Куб Вечности', p:36000, r:'impossible', max:20},
  {id:'imp_mask', e:'🎭', t:'Маска Фантома', p:40000, r:'impossible', max:18},
  {id:'imp_trident', e:'🔱', t:'Трезубец Хаоса', p:45000, r:'impossible', max:15},
  {id:'imp_crystal', e:'🔮', t:'Сфера Времени', p:50000, r:'impossible', max:12},
  {id:'imp_star', e:'🌟', t:'Падшая Звезда', p:55000, r:'impossible', max:10},
  {id:'imp_phoenix', e:'🐦‍🔥', t:'Феникс Пепла', p:60000, r:'impossible', max:8},
  {id:'imp_heart', e:'🖤', t:'Черное Сердце', p:70000, r:'impossible', max:5},
  {id:'imp_infinity', e:'♾️', t:'Знак Бесконечности', p:80000, r:'impossible', max:3},
  {id:'imp_omega', e:'⚜️', t:'Печать Омеги', p:90000, r:'impossible', max:2},
  {id:'imp_god', e:'🌌', t:'Абсолют Создателя', p:100000, r:'impossible', max:1}
);

let me = '', chat = 'general', authMode = 'in';
let mediaRec = null, audioChunks = new Array();
let isSyncing = false, isSaving = false, lastRenderHash = '';
let pendingMutators = new Array(), saveTimer = null, lastTypeSent = 0;
let knownMsgIds = new Set(), isFirstSync = true;

let cacheDB = {
  users: {
    'Founder': { pass: 'admin123', nick: 'Основатель', bio: 'Создатель TeleClone ⚜️', tag: '@founder', b: '⚜️', role: 'founder', contacts: new Array(), gems: 999999, inv: new Array(), showcase: new Array(), muted: new Array(), blocked: new Array() }
  },
  msgs: new Array(
    { id: 1, c: 'general', s: 'Founder', t: 'Supabase подключен! Общайтесь без ограничений 🚀', time: '12:00', type: 'txt' }
  ),
  market: new Array(),
  groups: {},
  minted: {},
  typing: {}
};

function fixArrays(d) {
  if (!d || !d.users) return cacheDB;
  Object.values(d.users).forEach(u => {
    delete u.av;
    if (!Array.isArray(u.contacts)) u.contacts = new Array();
    if (!Array.isArray(u.inv)) u.inv = new Array();
    if (!Array.isArray(u.showcase)) u.showcase = new Array();
    if (!Array.isArray(u.muted)) u.muted = new Array();
    if (!Array.isArray(u.blocked)) u.blocked = new Array();
  });
  if (!Array.isArray(d.msgs)) d.msgs = new Array();

  const seen = new Set();
  let cleaned = new Array();
  for (const m of d.msgs) {
    if (m.type === 'img' || seen.has(m.id)) continue;
    seen.add(m.id);
    cleaned.push(m);
  }
  cleaned = cleaned.slice(-500);

  let voiceCount = 0;
  for (let i = cleaned.length - 1; i >= 0; i--) {
    if (cleaned.at(i).type === 'voice') {
      voiceCount++;
      if (voiceCount > 30) {
        cleaned.at(i).type = 'txt';
        cleaned.at(i).t = '🎤 Голосовое сообщение (архив)';
        delete cleaned.at(i).audio;
      }
    }
  }
  d.msgs = cleaned;
  if (!Array.isArray(d.market)) d.market = new Array();
  if (!d.groups || typeof d.groups !== 'object') d.groups = {};
  if (!d.minted || typeof d.minted !== 'object') d.minted = {};
  if (!d.typing || typeof d.typing !== 'object') d.typing = {};
  return d;
}
const getDB = () => cacheDB;

async function fetchWithTimeout(url, options = {}, ms = 7000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    return res;
  } catch (e) {
    clearTimeout(id);
    throw e;
  }
}

async function fetchCloudData() {
  const res = await fetchWithTimeout(DB_ENDPOINT + '&select=data', { headers: sbHeaders, cache: 'no-store' }, 6500);
  if (!res.ok) return null;
  const rows = await res.json();
  const row = Array.isArray(rows) ? rows.at(0) : null;
  return (row && row.data && row.data.users) ? row.data : null;
}

function playPing() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
  } catch (e) {}
}

function showToast(targetId, avHtml, title, text) {
  const box = document.getElementById('toast-box');
  if (!box) return;
  const div = document.createElement('div');
  div.className = 'toast';
  div.innerHTML = avHtml + '<div class="toast-body"><div class="toast-title">' + title + '</div><div class="toast-text">' + text + '</div></div>';
  div.onclick = () => {
    div.remove();
    closeMod();
    openChat(targetId);
  };
  box.appendChild(div);
  playPing();
  setTimeout(() => { if (div.parentNode) div.remove(); }, 4500);
}

function checkNotifications(data) {
  const msgs = data.msgs || new Array();
  if (isFirstSync) {
    msgs.forEach(m => knownMsgIds.add(m.id));
    isFirstSync = false;
    return;
  }

  const myObj = data.users?.[me];
  if (!myObj) return;
  const mutedList = Array.isArray(myObj.muted) ? myObj.muted : new Array();
  const blockedList = Array.isArray(myObj.blocked) ? myObj.blocked : new Array();
  const globalOff = !!myObj.muteAll;
  const modalOpen = document.getElementById('modal')?.style.display === 'flex';

  msgs.forEach(m => {
    if (knownMsgIds.has(m.id)) return;
    knownMsgIds.add(m.id);
    if (m.s === me || globalOff || blockedList.includes(m.s)) return;

    let targetChat = null;
    if (m.c === 'general') targetChat = 'general';
    else if (isGrp(m.c) && data.groups?.[m.c]?.members?.includes(me)) targetChat = m.c;
    else if (m.c && m.c.includes('__')) {
      const parts = m.c.split('__');
      if (parts.includes(me)) targetChat = parts.find(p => p !== me);
    }

    if (!targetChat || mutedList.includes(targetChat)) return;
    if (chat === targetChat && !modalOpen) return;

    const senderObj = data.users?.[m.s];
    const sName = senderObj?.nick || m.s;
    const title = isGrp(targetChat) ? (data.groups[targetChat]?.name + ' · ' + sName) : (targetChat === 'general' ? 'Общий чат · ' + sName : sName);
    const preview = m.type === 'gift' ? ('🎁 Подарок: ' + m.t) : (m.type === 'voice' ? '🎤 Голосовое сообщение' : m.t);
    const avHtml = isGrp(targetChat) ? '<div class="av grp" style="width:36px;height:36px">👥</div>' : renderAvatar(m.s, senderObj, 36);

    showToast(targetChat, avHtml, title, preview);
  });
}

function toggleMuteAll() {
  saveDB(db => { db.users[me].muteAll = !db.users[me].muteAll; }).then(() => openProfile());
}

function toggleMuteChat(targetId) {
  saveDB(db => {
    const u = db.users[me];
    if (!Array.isArray(u.muted)) u.muted = new Array();
    const idx = u.muted.indexOf(targetId);
    if (idx !== -1) u.muted.splice(idx, 1);
    else u.muted.push(targetId);
  }).then(() => openUserProfile());
}

function toggleBlockUser(targetId) {
  saveDB(db => {
    const u = db.users[me];
    if (!Array.isArray(u.blocked)) u.blocked = new Array();
    const idx = u.blocked.indexOf(targetId);
    if (idx !== -1) u.blocked.splice(idx, 1);
    else u.blocked.push(targetId);
  }).then(() => openUserProfile());
}

async function syncFromCloud() {
  if (isSaving || isSyncing || pendingMutators.length > 0 || !me) return;
  isSyncing = true;
  try {
    const data = await fetchCloudData();
    if (data) {
      cacheDB = fixArrays(data);
      checkNotifications(cacheDB);
      render();
    }
  } catch (e) {} finally {
    isSyncing = false;
  }
}

async function flushSaveQueue() {
  if (isSaving || pendingMutators.length === 0) return;
  isSaving = true;
  const batch = pendingMutators.splice(0, pendingMutators.length);

  try {
    let fresh = null;
    try { fresh = await fetchCloudData(); } catch (e) {}
    if (fresh) {
      batch.forEach(fn => {
        if (typeof fn === 'function') fn(fresh);
        else fresh = fn;
      });
      cacheDB = fixArrays(fresh);
    }

    const res = await fetchWithTimeout(SUPABASE_URL + '/rest/v1/app_state?on_conflict=id', {
      method: 'POST',
      headers: { ...sbHeaders, 'Prefer': 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ id: 1, data: cacheDB })
    }, 8000);

    if (!res.ok) throw new Error('HTTP ' + res.status);
    if (me) render(true);
  } catch (e) {
    pendingMutators.unshift(...batch);
    setTimeout(flushSaveQueue, 1500);
  } finally {
    isSaving = false;
    if (pendingMutators.length > 0 && !saveTimer) {
      saveTimer = setTimeout(() => { saveTimer = null; flushSaveQueue(); }, 700);
    }
  }
}

function saveDB(dbOrMutator, immediate = false) {
  if (typeof dbOrMutator === 'function') {
    dbOrMutator(cacheDB);
    cacheDB = fixArrays(cacheDB);
  } else {
    cacheDB = fixArrays(dbOrMutator);
  }
  if (me) render(true);

  pendingMutators.push(dbOrMutator);
  if (immediate) {
    clearTimeout(saveTimer);
    saveTimer = null;
    return flushSaveQueue();
  }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { saveTimer = null; flushSaveQueue(); }, 600);
  return Promise.resolve();
}

setInterval(syncFromCloud, 2500);

const isF = u => getDB().users[u]?.role === 'founder';
const isGrp = c => c && c.startsWith('grp_');
const cKey = t => (t === 'general' || isGrp(t)) ? t : new Array(me, t).sort().join('__');

function showModal(html) {
  document.getElementById('m-content').innerHTML = html;
  document.getElementById('modal').style.display = 'flex';
}
function closeMod() { document.getElementById('modal').style.display = 'none'; }

function genTag(db) {
  let tag;
  do { tag = '@user_' + Math.floor(1000 + Math.random() * 9000); }
  while (Object.values(db.users).some(u => u.tag === tag));
  return tag;
}

function renderAvatar(uKey, uObj, size = 42) {
  const cls = 'av ' + (isF(uKey) ? 'gold' : '');
  const style = 'width:' + size + 'px;height:' + size + 'px;font-size:' + Math.floor(size * 0.4) + 'px';
  const letter = (uObj?.nick || uKey || '?').charAt(0).toUpperCase();
  return '<div class="' + cls + '" style="' + style + '">' + letter + '</div>';
}

function setMode(m) {
  authMode = m;
  document.getElementById('t-in').className = m === 'in' ? 'tab act' : 'tab';
  document.getElementById('t-reg').className = m === 'reg' ? 'tab act' : 'tab';
  document.getElementById('a-btn').innerText = m === 'in' ? 'Войти' : 'Создать аккаунт';
  document.getElementById('err').innerText = '';
}
async function submitAuth() {
  const login = document.getElementById('l-in').value.trim();
  const pass = document.getElementById('p-in').value.trim();
  const err = document.getElementById('err');
  const btn = document.getElementById('a-btn');
  if (!login || !pass) return err.innerText = 'Заполни логин и пароль!';

  btn.disabled = true;
  err.innerText = 'Подключение к базе...';
  try {
    const data = await fetchCloudData();
    if (data) cacheDB = fixArrays(data);
  } catch (e) {} finally {
    btn.disabled = false;
  }

  const db = getDB();
  if (authMode === 'reg') {
    if (db.users[login]) return err.innerText = 'Этот логин уже занят!';
    err.innerText = 'Создание аккаунта...';
    await saveDB(d => {
      d.users[login] = { pass, nick: login, bio: '', tag: genTag(d), b: '', role: 'user', contacts: new Array(), gems: 100, inv: new Array(), showcase: new Array(), muted: new Array(), blocked: new Array() };
    }, true);
    err.innerText = '';
    enter(login);
  } else {
    if (!db.users[login] || db.users[login].pass !== pass) return err.innerText = 'Неверный логин или пароль!';
    err.innerText = '';
    enter(login);
  }
}

function enter(login) {
  me = login;
  lastRenderHash = '';
  knownMsgIds.clear();
  isFirstSync = true;
  detectDevice();
  document.body.classList.remove('mob-chat');
  document.getElementById('auth').style.display = 'none';
  document.getElementById('f-btn').style.display = isF(me) ? 'block' : 'none';
  document.getElementById('l-in').value = '';
  document.getElementById('p-in').value = '';
  render(true);
}

function logout() {
  me = '';
  chat = 'general';
  document.body.classList.remove('mob-chat');
  document.getElementById('auth').style.display = 'flex';
}

function openChat(target) {
  chat = target;
  if (isMobileDevice) {
    document.body.classList.add('mob-chat');
  }
  render(true);
}

function closeMobileChat() {
  document.body.classList.remove('mob-chat');
}

function ensureContact(db, target) {
  if (target === 'general' || isGrp(target) || !db.users[me]) return;
  if (!db.users[me].contacts.includes(target)) db.users[me].contacts.push(target);
  if (db.users[target] && !db.users[target].contacts.includes(me)) db.users[target].contacts.push(me);
}

function startChat(u) {
  if (!u || u === me) return;
  const searchInp = document.getElementById('search-in');
  if (searchInp) searchInp.value = '';
  saveDB(db => ensureContact(db, u));
  openChat(u);
}

function createGroupNow() {
  const name = document.getElementById('grp-name').value.trim();
  if (!name) return alert('Введи название группы!');
  const checks = Array.from(document.querySelectorAll('.grp-chk:checked')).map(c => c.value);
  const members = Array.from(new Set(new Array(me, ...checks)));
  const gid = 'grp_' + Date.now();
  const now = new Date().toLocaleTimeString(undefined, {hour:'2-digit', minute:'2-digit'});

  closeMod();
  saveDB(db => {
    if (!db.groups) db.groups = {};
    db.groups[gid] = { id: gid, name, owner: me, admins: new Array(), members };
    db.msgs.push({ id: Date.now() + Math.random(), c: gid, s: me, t: 'Группа «' + name + '» создана! Участников: ' + members.length, time: now, type: 'txt' });
  });
  openChat(gid);
}

function toggleGroupAdmin(gid, targetUser) {
  saveDB(db => {
    const g = db.groups?.[gid];
    if (!g || g.owner !== me || targetUser === me) return;
    if (!Array.isArray(g.admins)) g.admins = new Array();
    const idx = g.admins.indexOf(targetUser);
    if (idx !== -1) g.admins.splice(idx, 1);
    else g.admins.push(targetUser);
  }).then(() => openUserProfile());
}

function kickGroupMember(gid, targetUser) {
  saveDB(db => {
    const g = db.groups?.[gid];
    if (!g || targetUser === g.owner) return;
    const amOwner = g.owner === me;
    const amAdmin = Array.isArray(g.admins) && g.admins.includes(me);
    const targetIsAdmin = Array.isArray(g.admins) && g.admins.includes(targetUser);
    if (!amOwner && (!amAdmin || targetIsAdmin)) return;

    g.members = g.members.filter(m => m !== targetUser);
    if (Array.isArray(g.admins)) g.admins = g.admins.filter(a => a !== targetUser);
    const now = new Date().toLocaleTimeString(undefined, {hour:'2-digit', minute:'2-digit'});
    const nick = db.users[targetUser]?.nick || targetUser;
    db.msgs.push({ id: Date.now() + Math.random(), c: gid, s: me, t: 'Исключен участник: ' + nick, time: now, type: 'txt' });
  }).then(() => openUserProfile());
}

function addGroupMembers(gid) {
  const checks = Array.from(document.querySelectorAll('.add-grp-chk:checked')).map(c => c.value);
  if (!checks.length) return alert('Выбери хотя бы одного пользователя!');
  saveDB(db => {
    const g = db.groups?.[gid];
    if (!g) return;
    const amOwner = g.owner === me;
    const amAdmin = Array.isArray(g.admins) && g.admins.includes(me);
    if (!amOwner && !amAdmin) return;

    g.members = Array.from(new Set(new Array(...g.members, ...checks)));
    const now = new Date().toLocaleTimeString(undefined, {hour:'2-digit', minute:'2-digit'});
    db.msgs.push({ id: Date.now() + Math.random(), c: gid, s: me, t: 'Добавлены новые участники (+' + checks.length + ')', time: now, type: 'txt' });
  }).then(() => openUserProfile());
}

function leaveGroup(gid) {
  closeMod();
  saveDB(db => {
    const g = db.groups?.[gid];
    if (!g || g.owner === me) return;
    g.members = g.members.filter(m => m !== me);
    if (Array.isArray(g.admins)) g.admins = g.admins.filter(a => a !== me);
    const now = new Date().toLocaleTimeString(undefined, {hour:'2-digit', minute:'2-digit'});
    const nick = db.users[me]?.nick || me;
    db.msgs.push({ id: Date.now() + Math.random(), c: gid, s: me, t: nick + ' покинул(а) группу', time: now, type: 'txt' });
  });
  chat = 'general';
  closeMobileChat();
  render(true);
}

function deleteGroup(gid) {
  const g = getDB().groups?.[gid];
  if (!g || g.owner !== me) return;
  if (!confirm('Точно удалить группу «' + g.name + '»?')) return;
  closeMod();
  saveDB(db => {
    delete db.groups[gid];
    db.msgs = db.msgs.filter(m => m.c !== gid);
  });
  chat = 'general';
  closeMobileChat();
  render(true);
}

function onType() {
  if (!me || chat === 'general' || isGrp(chat)) return;
  const now = Date.now();
  if (now - lastTypeSent < 2200) return;
  lastTypeSent = now;
  const key = cKey(chat) + '__' + me;
  saveDB(db => {
    if (!db.typing) db.typing = {};
    db.typing[key] = now;
  });
}

function sendMsg() {
  const inp = document.getElementById('m-in'), t = inp.value.trim();
  if (!t || !me) return;
  const dbNow = getDB();
  if (chat !== 'general' && !isGrp(chat)) {
    if (dbNow.users[me]?.blocked?.includes(chat)) return alert('Вы заблокировали этого пользователя!');
    if (dbNow.users[chat]?.blocked?.includes(me)) return alert('Пользователь ограничил вам отправку сообщений.');
  }
  inp.value = '';
  lastTypeSent = 0;
  const now = new Date().toLocaleTimeString(undefined, {hour:'2-digit', minute:'2-digit'});
  const targetChat = chat;
  const typeKey = cKey(targetChat) + '__' + me;
  saveDB(db => {
    ensureContact(db, targetChat);
    if (db.typing) delete db.typing[typeKey];
    db.msgs.push({ id: Date.now() + Math.random(), c: cKey(targetChat), s: me, t, time: now, type: 'txt' });
  });
}

async function toggleVoice() {
  const btn = document.getElementById('mic-btn');
  if (mediaRec && mediaRec.state === 'recording') {
    mediaRec.stop(); btn.classList.remove('rec-act'); return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRec = new MediaRecorder(stream, { audioBitsPerSecond: 16000 });
    audioChunks = new Array();
    mediaRec.ondataavailable = e => { if (e.data.size > 0) audioChunks.push(e.data); };
    mediaRec.onstop = () => {
      const blob = new Blob(audioChunks, { type: 'audio/webm' });
      const reader = new FileReader();
      reader.onloadend = () => {
        const now = new Date().toLocaleTimeString(undefined, {hour:'2-digit', minute:'2-digit'});
        const targetChat = chat;
        saveDB(db => {
          ensureContact(db, targetChat);
          db.msgs.push({ id: Date.now(), c: cKey(targetChat), s: me, audio: reader.result, time: now, type: 'voice' });
        });
      };
      reader.readAsDataURL(blob);
      stream.getTracks().forEach(tr => tr.stop());
    };
    mediaRec.start();
    btn.classList.add('rec-act');
    setTimeout(() => {
      if (mediaRec && mediaRec.state === 'recording') {
        mediaRec.stop();
        btn.classList.remove('rec-act');
      }
    }, 10000);
  } catch (err) { alert('Нет доступа к микрофону!'); }
}

function getGiftLeft(gift, db = getDB()) {
  if (!gift.max) return null;
  const sold = db.minted?.[gift.id] || 0;
  return Math.max(0, gift.max - sold);
}

function resetGiftLimits() {
  if (!isF(me)) return;
  if (!confirm('Сбросить счетчик купленных лимитированных подарков?')) return;
  saveDB(db => { db.minted = {}; }).then(() => alert('Все лимиты подарков восстановлены!'));
}

function buyAndSendGift(giftId) {
  const gift = GIFTS.find(g => g.id === giftId);
  if (!gift) return;
  const dbLocal = getDB();
  const senderLocal = dbLocal.users[me];
  if (!senderLocal || senderLocal.gems < gift.p) return alert('Нужно ' + gift.p + ' 💎');
  if (gift.max && getGiftLeft(gift, dbLocal) <= 0) return alert('Этот эксклюзивный подарок полностью раскуплен (' + gift.max + '/' + gift.max + ')!');

  const targetChat = chat;
  closeMod();
  saveDB(db => {
    const sender = db.users[me];
    if (!sender || sender.gems < gift.p) return;
    if (gift.max) {
      if (!db.minted) db.minted = {};
      if ((db.minted[gift.id] || 0) >= gift.max) return;
      db.minted[gift.id] = (db.minted[gift.id] || 0) + 1;
    }
    sender.gems -= gift.p;
    ensureContact(db, targetChat);
    const rCode = gift.r || 'common';
    const newGift = { uid: Date.now() + Math.random(), gid: gift.id, e: gift.e, t: gift.t, r: rCode, from: sender.nick };
if (targetChat !== 'general' && !isGrp(targetChat) && db.users[targetChat]) db.users[targetChat].inv.push(newGift);
else { newGift.from = 'Магазин'; sender.inv.push(newGift); }
const now = new Date().toLocaleTimeString(undefined, {hour:'2-digit', minute:'2-digit'});
db.msgs.push({ id: Date.now() + Math.random(), c: cKey(targetChat), s: me, e: gift.e, t: gift.t, r: rCode, time: now, type: 'gift' });
});
}
function sendGiftFromInv(idx, targetUser = null) {
const targetChat = targetUser || chat;
if (!targetChat || targetChat === 'general' || isGrp(targetChat)) {
return alert('Зайди в личный чат с другом, чтобы подарить подарок из инвентаря!');
}
const myInv = getDB().users[me]?.inv || new Array();
if (!myInv.at(idx)) return;
closeMod();
saveDB(db => {
const sender = db.users[me];
const receiver = db.users[targetChat];
if (!sender || !receiver || !sender.inv.at(idx)) return;
const item = sender.inv.splice(idx, 1).at(0);
if (!item) return;
if (sender.showcase) sender.showcase = sender.showcase.filter(x => x.uid !== item.uid);
item.from = sender.nick;
receiver.inv.push(item);
ensureContact(db, targetChat);
const now = new Date().toLocaleTimeString(undefined, {hour:'2-digit', minute:'2-digit'});
db.msgs.push({ id: Date.now() + Math.random(), c: cKey(targetChat), s: me, e: item.e, t: item.t, r: item.r || 'common', time: now, type: 'gift' });
});
}
