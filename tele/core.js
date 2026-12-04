const BIN_ID = '6b12c3699ae09061bb977437';
const API_KEY = '$2a$10$BznpByddX5.uk5nUE6eOlO93RMFwvdt0y6liUFsu57AK3n228Sr8q';
const BIN_URL = 'https://' + 'api.jsonbin.io/v3/b/' + BIN_ID;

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
    const res = await fetch(BIN_URL + '/latest', {
      headers: { 'X-Master-Key': API_KEY }
    });
    const json = await res.json();
    if (json && json.record && json.record.users) {
      const oldStr = JSON.stringify(cacheDB);
      cacheDB = fixArrays(json.record);
      if (me && JSON.stringify(cacheDB) !== oldStr) render();
    } else {
      await saveDB(cacheDB);
    }
  } catch (e) { console.error('Ошибка чтения:', e); }
}

async function saveDB(db) {
  cacheDB = fixArrays(db);
  if (me) render();
  try {
    await fetch(BIN_URL, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-Master-Key': API_KEY
      },
      body: JSON.stringify(cacheDB)
    });
  } catch (e) { alert('Ошибка сохранения в облако!'); }
}

syncFromCloud();
setInterval(syncFromCloud, 3000);
