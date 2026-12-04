const BIN_URL = 'https://' + 'api.npoint.io/2103af1d737d158bce32';

const BADGES = {'':'Нет','☑️':'Галочка','⭐':'Premium','👑':'Корона','🛡️':'Модер','🔥':'Топ','⚜️':'Основатель'};
const GIFTS = [
  {id:'bear', e:'🧸', t:'Плюшевый мишка', p:15, v:0},
  {id:'rose', e:'🌹', t:'Красная роза', p:25, v:0},
  {id:'cake', e:'🎂', t:'Праздничный торт', p:50, v:0},
  {id:'ring', e:'💍', t:'Кольцо с камнем', p:100, v:0},
  {id:'rocket', e:'🚀', t:'Ракета на Луну', p:150, v:0},
  {id:'gem', e:'💎', t:'Синий Алмаз', p:250, v:0},
  {id:'watch', e:'⌚', t:'Золотые часы', p:350, v:0},
  {id:'car', e:'🏎️', t:'Спорткар', p:500, v:0},
  {id:'pepe', e:'🐸', t:'Редкий Пепе', p:750, v:1},
  {id:'crown', e:'👑', t:'Корона VIP', p:1000, v:1},
  {id:'dragon', e:'🐉', t:'Золотой Дракон', p:1500, v:1},
  {id:'cup', e:'🏆', t:'Кубок Создателя', p:2500, v:1}
];

let me = '', chat = 'general', authMode = 'in';
let mediaRec = null, audioChunks = [];
let isSaving = false, lastRenderHash = '';

let cacheDB = {
  users: {
    'Founder': { pass: 'admin123', nick: 'Основатель', tag: '@founder', av: '', b: '⚜️', role: 'founder', contacts: [], gems: 999999, inv: [], showcase: [] }
  },
  msgs: [
    { id: 1, c: 'general', s: 'Founder', t: 'Онлайн-чат запущен! Общайтесь с любых устройств 🚀', time: '12:00', type: 'txt' }
  ],
  market: []
};

function fixArrays(d) {
  if (!d || !d.users) return cacheDB;
  Object.values(d.users).forEach(u => {
    if (!Array.isArray(u.contacts)) u.contacts = [];
    if (!Array.isArray(u.inv)) u.inv = [];
    if (!Array.isArray(u.showcase)) u.showcase = [];
  });
  if (!Array.isArray(d.msgs)) d.msgs = [];
  if (!Array.isArray(d.market)) d.market = [];
  return d;
}

const getDB = () => cacheDB;

async function syncFromCloud() {
  if (isSaving) return;
  try {
    const res = await fetch(BIN_URL + '?t=' + Date.now());
    if (!res.ok) return;
    const data = await res.json();
    if (data && data.users) {
      cacheDB = fixArrays(data);
      if (me) render();
    }
  } catch (e) {
    console.error('Ошибка загрузки:', e);
  }
}

async function saveDB(dbOrMutator) {
  isSaving = true;
  try {
    // 1. Сначала берем самые свежие данные с сервера, чтобы не стереть чужие сообщения
    let fresh = cacheDB;
    try {
      const res = await fetch(BIN_URL + '?t=' + Date.now());
      if (res.ok) {
        const data = await res.json();
        if (data && data.users) fresh = fixArrays(data);
      }
    } catch (e) {}

    // 2. Применяем изменения
    if (typeof dbOrMutator === 'function') {
      dbOrMutator(fresh);
      cacheDB = fixArrays(fresh);
    } else {
      cacheDB = fixArrays(dbOrMutator);
    }

    if (me) render(true);

    // 3. Отправляем в облако
    const postRes = await fetch(BIN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cacheDB)
    });
    if (!postRes.ok) {
      alert('Ошибка сервера базы данных (код ' + postRes.status + '). Возможно, файл слишком большой.');
    }
  } catch (e) {
    console.error('Ошибка сохранения:', e);
  } finally {
    isSaving = false;
  }
}

syncFromCloud();
setInterval(syncFromCloud, 2500);

const isF = u => getDB().users[u]?.role === 'founder';
const cKey = t => t === 'general' ? 'general' : [me, t].sort().join('__');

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
  if (uObj?.av) return '<div class="' + cls + '" style="' + style + '"><img src="' + uObj.av + '"></div>';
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
  if (!login || !pass) return err.innerText = 'Заполни логин и пароль!';

  err.innerText = 'Подключение...';
  await syncFromCloud();
  err.innerText = '';
  const db = getDB();

  if (authMode === 'reg') {
    if (db.users[login]) return err.innerText = 'Этот логин уже занят!';
    await saveDB(d => {
      d.users[login] = { pass, nick: login, tag: genTag(d), av: '', b: '', role: 'user', contacts: [], gems: 100, inv: [], showcase: [] };
    });
    enter(login);
  } else {
    if (!db.users[login] || db.users[login].pass !== pass) return err.innerText = 'Неверный логин или пароль!';
    enter(login);
  }
}

function enter(login) {
  me = login;
  lastRenderHash = '';
  document.getElementById('auth').style.display = 'none';
  document.getElementById('f-btn').style.display = isF(me) ? 'block' : 'none';
  document.getElementById('l-in').value = '';
  document.getElementById('p-in').value = '';
  render(true);
}

function logout() { me = ''; chat = 'general'; document.getElementById('auth').style.display = 'flex'; }

function ensureContact(db, target) {
  if (target === 'general' || !db.users[me]) return;
  if (!db.users[me].contacts.includes(target)) db.users[me].contacts.push(target);
  if (db.users[target] && !db.users[target].contacts.includes(me)) db.users[target].contacts.push(me);
}

// ИСПРАВЛЕНО: добавлена недостающая функция открытия чата из поиска
function startChat(u) {
  if (!u || u === me) return;
  const searchInp = document.getElementById('search-in');
  if (searchInp) searchInp.value = '';
  chat = u;
  saveDB(db => ensureContact(db, u));
  render(true);
}

function sendMsg() {
  const inp = document.getElementById('m-in'), t = inp.value.trim();
  if (!t || !me) return;
  inp.value = '';
  const now = new Date().toLocaleTimeString(undefined, {hour:'2-digit', minute:'2-digit'});
  const targetChat = chat;
  saveDB(db => {
    ensureContact(db, targetChat);
    db.msgs.push({ id: Date.now(), c: cKey(targetChat), s: me, t, time: now, type: 'txt' });
  });
}

function sendImg(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const max = 350;
      let w = img.width, h = img.height;
      if (w > max || h > max) {
        if (w > h) { h = Math.round(h * max / w); w = max; }
        else { w = Math.round(w * max / h); h = max; }
      }
      canvas.width = w; canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.6);
      const now = new Date().toLocaleTimeString(undefined, {hour:'2-digit', minute:'2-digit'});
      const targetChat = chat;
      input.value = '';
      saveDB(db => {
        ensureContact(db, targetChat);
        db.msgs.push({ id: Date.now(), c: cKey(targetChat), s: me, img: dataUrl, time: now, type: 'img' });
      });
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

async function toggleVoice() {
  const btn = document.getElementById('mic-btn');
  if (mediaRec && mediaRec.state === 'recording') {
    mediaRec.stop(); btn.classList.remove('rec-act'); return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRec = new MediaRecorder(stream);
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
    mediaRec.start(); btn.classList.add('rec-act');
  } catch (err) { alert('Нет доступа к микрофону!'); }
}

function buyAndSendGift(giftId) {
  const gift = GIFTS.find(g => g.id === giftId);
  if (!gift) return;
  const targetChat = chat;
  saveDB(db => {
    const sender = db.users[me];
    if (!sender || sender.gems < gift.p) {
      alert('Нужно ' + gift.p + ' 💎');
      return;
    }
    sender.gems -= gift.p;
    ensureContact(db, targetChat);
    const newGift = { uid: Date.now() + Math.random(), e: gift.e, t: gift.t, v: gift.v, from: sender.nick };
    if (targetChat !== 'general' && db.users[targetChat]) db.users[targetChat].inv.push(newGift);
    else { newGift.from = 'Магазин'; sender.inv.push(newGift); }
    const now = new Date().toLocaleTimeString(undefined, {hour:'2-digit', minute:'2-digit'});
    db.msgs.push({ id: Date.now(), c: cKey(targetChat), s: me, e: gift.e, t: gift.t, v: gift.v, time: now, type: 'gift' });
    closeMod();
  });
}
