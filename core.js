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
let mediaRec = null, audioChunks = new Array();

let cacheDB = {
  users: {
    'Founder': { pass: 'admin123', nick: 'Основатель', tag: '@founder', av: '', b: '⚜️', role: 'founder', contacts: new Array(), gems: 999999, inv: new Array(), showcase: new Array() }
  },
  msgs: [
    { id: 1, c: 'general', s: 'Founder', t: 'Онлайн-чат запущен! Общайтесь с любых устройств 🚀', time: '12:00', type: 'txt' }
  ],
  market: new Array()
};

function fixArrays(d) {
  if (!d || !d.users) return cacheDB;
  Object.values(d.users).forEach(u => {
    if (!u.contacts) u.contacts = new Array();
    if (!u.inv) u.inv = new Array();
    if (!u.showcase) u.showcase = new Array();
  });
  if (!d.msgs) d.msgs = new Array();
  if (!d.market) d.market = new Array();
  return d;
}

const getDB = () => cacheDB;

async function syncFromCloud() {
  try {
    const res = await fetch(BIN_URL);
    const data = await res.json();
    if (data && data.users) {
      const oldStr = JSON.stringify(cacheDB);
      cacheDB = fixArrays(data);
      if (me && JSON.stringify(cacheDB) !== oldStr) render();
    } else {
      await saveDB(cacheDB);
    }
  } catch (e) {}
}

async function saveDB(db) {
  cacheDB = fixArrays(db);
  if (me) render();
  try {
    await fetch(BIN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cacheDB)
    });
  } catch (e) {}
}

syncFromCloud();
setInterval(syncFromCloud, 3000);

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
    db.users[login] = { pass, nick: login, tag: genTag(db), av: '', b: '', role: 'user', contacts: new Array(), gems: 100, inv: new Array(), showcase: new Array() };
    await saveDB(db);
    enter(login);
  } else {
    if (!db.users[login] || db.users[login].pass !== pass) return err.innerText = 'Неверный логин или пароль!';
    enter(login);
  }
}

function enter(login) {
  me = login;
  document.getElementById('auth').style.display = 'none';
  document.getElementById('f-btn').style.display = isF(me) ? 'block' : 'none';
  document.getElementById('l-in').value = '';
  document.getElementById('p-in').value = '';
  render();
}

function logout() { me = ''; chat = 'general'; document.getElementById('auth').style.display = 'flex'; }

function ensureContact(db, target) {
  if (target === 'general') return;
  if (!db.users[me].contacts.includes(target)) db.users[me].contacts.push(target);
  if (db.users[target] && !db.users[target].contacts.includes(me)) db.users[target].contacts.push(me);
}

function sendMsg() {
  const inp = document.getElementById('m-in'), t = inp.value.trim();
  if (!t) return;
  const db = getDB();
  ensureContact(db, chat);
  const now = new Date().toLocaleTimeString(undefined, {hour:'2-digit', minute:'2-digit'});
  db.msgs.push({ id: Date.now(), c: cKey(chat), s: me, t, time: now, type: 'txt' });
  inp.value = ''; saveDB(db);
}

function sendImg(input) {
  const file = input.files.item(0);
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const max = 400;
      let w = img.width, h = img.height;
      if (w > max || h > max) {
        if (w > h) { h = Math.round(h * max / w); w = max; }
        else { w = Math.round(w * max / h); h = max; }
      }
      canvas.width = w; canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
      const db = getDB();
      ensureContact(db, chat);
      const now = new Date().toLocaleTimeString(undefined, {hour:'2-digit', minute:'2-digit'});
      db.msgs.push({ id: Date.now(), c: cKey(chat), s: me, img: dataUrl, time: now, type: 'img' });
      input.value = ''; saveDB(db);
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
    audioChunks = new Array();
    mediaRec.ondataavailable = e => { if (e.data.size > 0) audioChunks.push(e.data); };
    mediaRec.onstop = () => {
      const blob = new Blob(audioChunks, { type: 'audio/webm' });
      const reader = new FileReader();
      reader.onloadend = () => {
        const db = getDB();
        ensureContact(db, chat);
        const now = new Date().toLocaleTimeString(undefined, {hour:'2-digit', minute:'2-digit'});
        db.msgs.push({ id: Date.now(), c: cKey(chat), s: me, audio: reader.result, time: now, type: 'voice' });
        saveDB(db);
      };
      reader.readAsDataURL(blob);
      stream.getTracks().forEach(tr => tr.stop());
    };
    mediaRec.start(); btn.classList.add('rec-act');
  } catch (err) { alert('Нет доступа к микрофону!'); }
}

function buyAndSendGift(giftId) {
  const db = getDB(), gift = GIFTS.find(g => g.id === giftId), sender = db.users[me];
  if (!gift) return;
  if (sender.gems < gift.p) return alert('Нужно ' + gift.p + ' 💎, у тебя ' + sender.gems + ' 💎.');
  sender.gems -= gift.p;
  ensureContact(db, chat);
  const newGift = { uid: Date.now() + Math.random(), e: gift.e, t: gift.t, v: gift.v, from: sender.nick };
  if (chat !== 'general' && db.users[chat]) db.users[chat].inv.push(newGift);
  else if (chat === 'general') { newGift.from = 'Магазин'; sender.inv.push(newGift); }
  const now = new Date().toLocaleTimeString(undefined, {hour:'2-digit', minute:'2-digit'});
  db.msgs.push({ id: Date.now(), c: cKey(chat), s: me, e: gift.e, t: gift.t, v: gift.v, time: now, type: 'gift' });
  closeMod(); saveDB(db);
}

function startChat(uKey) {
  const db = getDB();
  if (!db.users[me].contacts.includes(uKey)) { db.users[me].contacts.push(uKey); saveDB(db); }
  document.getElementById('search-in').value = '';
  chat = uKey; render();
}
