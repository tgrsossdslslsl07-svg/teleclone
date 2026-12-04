const BIN_URL = 'https://' + 'api.npoint.io/2103af1d737d158bce32';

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
  common: { name: 'Обычный', color: '#95a5a6', cls: '' },
  rare:   { name: 'Редкий', color: '#3498db', cls: 'r-rare' },
  epic:   { name: 'Эпический', color: '#af7ac5', cls: 'r-epic' },
  legend: { name: 'Легендарный', color: '#f1c40f', cls: 'r-legend' },
  mythic: { name: 'Мифический', color: '#ff4757', cls: 'r-mythic' }
};

const GIFTS = [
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
  {id:'universe', e:'🪐', t:'Властелин Миров', p:5000, r:'mythic'}
];

let me = '', chat = 'general', authMode = 'in';
let mediaRec = null, audioChunks = [];
let isSyncing = false, isSaving = false, lastRenderHash = '';
let pendingMutators = [], saveTimer = null, lastTypeSent = 0;

let cacheDB = {
  users: {
    'Founder': { pass: 'admin123', nick: 'Основатель', tag: '@founder', b: '⚜️', role: 'founder', contacts: [], gems: 999999, inv: [], showcase: [] }
  },
  msgs: [
    { id: 1, c: 'general', s: 'Founder', t: 'Онлайн-чат запущен! Общайтесь с любых устройств 🚀', time: '12:00', type: 'txt' }
  ],
  market: [],
  groups: {},
  typing: {}
};

function fixArrays(d) {
  if (!d || !d.users) return cacheDB;
  Object.values(d.users).forEach(u => {
    delete u.av;
    if (!Array.isArray(u.contacts)) u.contacts = [];
    if (!Array.isArray(u.inv)) u.inv = [];
    if (!Array.isArray(u.showcase)) u.showcase = [];
  });
  if (!Array.isArray(d.msgs)) d.msgs = [];
  d.msgs = d.msgs.filter(m => m.type !== 'img').slice(-150);
  if (!Array.isArray(d.market)) d.market = [];
  if (!d.groups || typeof d.groups !== 'object') d.groups = {};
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

async function syncFromCloud() {
  if (isSaving || isSyncing || pendingMutators.length > 0 || !me) return;
  isSyncing = true;
  try {
    const res = await fetchWithTimeout(BIN_URL + '?t=' + Date.now(), {}, 6000);
    if (!res.ok) return;
    const data = await res.json();
    if (data && data.users) {
      cacheDB = fixArrays(data);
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
    let fresh = cacheDB;
    try {
      const res = await fetchWithTimeout(BIN_URL + '?t=' + Date.now(), {}, 6000);
      if (res.ok) {
        const data = await res.json();
        if (data && data.users) fresh = fixArrays(data);
      }
    } catch (e) {}

    batch.forEach(fn => {
      if (typeof fn === 'function') fn(fresh);
      else fresh = fn;
    });
    cacheDB = fixArrays(fresh);

    const postRes = await fetchWithTimeout(BIN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cacheDB)
    }, 8000);

    if (postRes.status === 429) {
      pendingMutators.unshift(...batch);
      setTimeout(flushSaveQueue, 2500);
    }
    if (me) render(true);
  } catch (e) {
    pendingMutators.unshift(...batch);
    setTimeout(flushSaveQueue, 2500);
  } finally {
    isSaving = false;
    if (pendingMutators.length > 0 && !saveTimer) {
      saveTimer = setTimeout(() => { saveTimer = null; flushSaveQueue(); }, 1200);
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
  saveTimer = setTimeout(() => {
    saveTimer = null;
    flushSaveQueue();
  }, 1000);

  return Promise.resolve();
}

setInterval(syncFromCloud, 2500);

const isF = u => getDB().users[u]?.role === 'founder';
const isGrp = c => c && c.startsWith('grp_');
const cKey = t => (t === 'general' || isGrp(t)) ? t : [me, t].sort().join('__');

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
  err.innerText = 'Подключение...';
  try {
    const res = await fetchWithTimeout(BIN_URL + '?t=' + Date.now(), {}, 7000);
    if (res.ok) {
      const data = await res.json();
      if (data && data.users) cacheDB = fixArrays(data);
    }
  } catch (e) {} finally {
    btn.disabled = false;
  }

  const db = getDB();
  if (authMode === 'reg') {
    if (db.users[login]) return err.innerText = 'Этот логин уже занят!';
    err.innerText = 'Создание аккаунта...';
    await saveDB(d => {
      d.users[login] = { pass, nick: login, tag: genTag(d), b: '', role: 'user', contacts: [], gems: 100, inv: [], showcase: [] };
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
  const members = Array.from(new Set([me, ...checks]));
  const gid = 'grp_' + Date.now();
  const now = new Date().toLocaleTimeString(undefined, {hour:'2-digit', minute:'2-digit'});

  closeMod();
  saveDB(db => {
    if (!db.groups) db.groups = {};
    db.groups[gid] = { id: gid, name, owner: me, admins: [], members };
    db.msgs.push({ id: Date.now() + Math.random(), c: gid, s: me, t: 'Группа «' + name + '» создана! Участников: ' + members.length, time: now, type: 'txt' });
  });
  openChat(gid);
}

function toggleGroupAdmin(gid, targetUser) {
  saveDB(db => {
    const g = db.groups?.[gid];
    if (!g || g.owner !== me || targetUser === me) return;
    if (!Array.isArray(g.admins)) g.admins = [];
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

    g.members = Array.from(new Set([...g.members, ...checks]));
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
    audioChunks = [];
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

function buyAndSendGift(giftId) {
  const gift = GIFTS.find(g => g.id === giftId);
  if (!gift) return;
  const senderLocal = getDB().users[me];
  if (!senderLocal || senderLocal.gems < gift.p) {
    return alert('Нужно ' + gift.p + ' 💎');
  }
  const targetChat = chat;
  closeMod();
  saveDB(db => {
    const sender = db.users[me];
    if (!sender || sender.gems < gift.p) return;
    sender.gems -= gift.p;
    ensureContact(db, targetChat);
    const rCode = gift.r || 'common';
    const newGift = { uid: Date.now() + Math.random(), e: gift.e, t: gift.t, r: rCode, from: sender.nick };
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
  const myInv = getDB().users[me]?.inv || [];
  if (!myInv[idx]) return;
  closeMod();
  saveDB(db => {
    const sender = db.users[me];
    const receiver = db.users[targetChat];
    if (!sender || !receiver || !sender.inv[idx]) return;
    const item = sender.inv.splice(idx, 1)[0];
    if (!item) return;
    if (sender.showcase) sender.showcase = sender.showcase.filter(x => x.uid !== item.uid);
    item.from = sender.nick;
    receiver.inv.push(item);
    ensureContact(db, targetChat);
    const now = new Date().toLocaleTimeString(undefined, {hour:'2-digit', minute:'2-digit'});
    db.msgs.push({ id: Date.now() + Math.random(), c: cKey(targetChat), s: me, e: item.e, t: item.t, r: item.r || 'common', time: now, type: 'gift' });
  });
}
