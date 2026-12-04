const el = (tag, cls, html) => '<' + tag + (cls ? ' class="' + cls + '"' : '') + '>' + html + '</' + tag + '>';

function openProfile() {
  const u = getDB().users[me];
  const sc = (u.showcase || []).map(x => '<span title="' + x.t + '" style="font-size:26px">' + x.e + '</span>').join(' ');
  const scHtml = sc ? '<div style="margin:8px 0 12px;padding:8px;background:var(--bg);border-radius:10px;text-align:center"><div style="font-size:11px;color:var(--mut);margin-bottom:4px">Витрина подарков:</div>' + sc + '</div>' : '';

  showModal(
    '<div class="m-top"><b>Настройки профиля ⚙️</b><button class="ico" onclick="closeMod()">✕</button></div>' +
    '<div style="font-size:13px;color:var(--mut);margin-bottom:10px">Юзернейм: <b style="color:#fff">' + u.tag + '</b> | Баланс: <b style="color:var(--gem)">' + u.gems + ' 💎</b></div>' +
    scHtml +
    '<label style="font-size:13px">Отображаемый ник:</label>' +
    '<input type="text" id="prof-nick" value="' + u.nick + '" maxlength="20">' +
    '<label style="font-size:13px">Загрузить аватарку:</label>' +
    '<input type="file" id="prof-av" accept="image/*" style="margin:8px 0 15px;font-size:13px">' +
    '<button class="btn" onclick="saveProfile()">Сохранить</button>'
  );
}

function openUserProfile() {
  if (chat === 'general') return;
  const u = getDB().users[chat];
  if (!u) return;
  const sc = u.showcase || [];
  const scHtml = sc.length
    ? sc.map(x => el('div', 'g-opt', '<span style="font-size:28px;display:block">' + x.e + '</span><b style="font-size:11px">' + x.t + '</b>')).join('')
    : '<div style="grid-column:1/-1;color:var(--mut);font-size:12px;padding:10px">Подарки не закреплены</div>';

  showModal(
    '<div class="m-top"><b>Профиль</b><button class="ico" onclick="closeMod()">✕</button></div>' +
    '<div style="display:flex;flex-direction:column;align-items:center;gap:8px;margin-bottom:14px">' +
      renderAvatar(chat, u, 68) + el('b', '', u.nick + ' ' + (u.b || '')) + '<span style="color:var(--acc);font-size:13px">' + u.tag + '</span>' +
    '</div>' +
    '<div style="font-size:13px;margin-bottom:8px;color:var(--mut)">🎁 Витрина подарков:</div>' +
    el('div', 'g-grid', scHtml)
  );
}

function saveProfile() {
  const newNick = document.getElementById('prof-nick').value.trim();
  const file = document.getElementById('prof-av').files[0];
  const db = getDB();
  if (newNick) db.users[me].nick = newNick;
  if (file) {
    const r = new FileReader();
    r.onload = e => { db.users[me].av = e.target.result; saveDB(db); closeMod(); };
    r.readAsDataURL(file);
  } else {
    saveDB(db); closeMod();
  }
}

function toggleShowcase(idx) {
  const db = getDB(), u = db.users[me];
  if (!u.showcase) u.showcase = [];
  const item = u.inv[idx];
  if (!item) return;
  const sIdx = u.showcase.findIndex(x => x.uid === item.uid);
  if (sIdx !== -1) u.showcase.splice(sIdx, 1);
  else {
    if (u.showcase.length >= 6) return alert('Максимум 6 подарков в профиле!');
    u.showcase.push(item);
  }
  saveDB(db); openInv();
}

function openInv() {
  const u = getDB().users[me], sc = u.showcase || [];
  const items = u.inv.length ? u.inv.map((item, idx) => {
    const pin = sc.some(x => x.uid === item.uid);
    return el('div', 'g-opt', '<span style="font-size:32px;display:block">' + item.e + '</span><b>' + item.t + '</b><div style="font-size:10px;color:var(--mut);margin:3px 0 6px">От: ' + item.from + '</div><button class="sm-btn" style="font-size:11px;padding:4px 7px;' + (pin ? 'background:#202b36' : '') + '" onclick="toggleShowcase(' + idx + ')">' + (pin ? 'Убрать' : '📌 В профиль') + '</button>');
  }).join('') : '<div style="grid-column:1/-1;text-align:center;color:var(--mut);padding:20px">Инвентарь пуст</div>';

  showModal('<div class="m-top"><b>🎒 Мои подарки</b><button class="ico" onclick="closeMod()">✕</button></div>' + el('div', 'g-grid', items));
}

function openMarket(tab = 'buy') {
  const db = getDB();
  let body = '';
  if (tab === 'buy') {
    body = !db.market.length ? '<div style="text-align:center;color:var(--mut);padding:25px">На рынке пусто</div>' :
      el('div', 'g-grid', db.market.map(lot => {
        const seller = db.users[lot.seller]?.nick || lot.seller;
        const btn = lot.seller === me
          ? '<button class="sm-btn" style="background:#922b21" onclick="cancelLot(' + lot.id + ')">Снять</button>'
          : '<button class="sm-btn" onclick="buyLot(' + lot.id + ')">Купить</button>';
        return el('div', 'g-opt', '<span style="font-size:32px;display:block">' + lot.item.e + '</span><b>' + lot.item.t + '</b><div style="font-size:10px;color:var(--mut)">' + seller + '</div><div class="price-tag">' + lot.price + ' 💎</div><div style="margin-top:6px">' + btn + '</div>');
      }).join(''));
  } else {
    const inv = db.users[me].inv;
    body = !inv.length ? '<div style="text-align:center;color:var(--mut);padding:25px">Нет подарков для продажи</div>' :
      inv.map((item, idx) => '<div class="u-row" style="display:flex;justify-content:space-between;align-items:center"><div><span style="font-size:22px;margin-right:8px">' + item.e + '</span><b>' + item.t + '</b></div><div style="display:flex;gap:6px;align-items:center"><input type="number" id="sell-p-' + idx + '" placeholder="Цена 💎" min="1" style="width:90px;margin:0;padding:5px"><button class="sm-btn" onclick="listLot(' + idx + ')">Продать</button></div></div>').join('');
  }
  showModal(
    '<div class="m-top"><b>🏪 Рынок</b><span style="color:var(--gem);font-weight:700;font-size:13px">' + db.users[me].gems + ' 💎</span><button class="ico" onclick="closeMod()">✕</button></div>' +
    '<div class="tabs"><button class="tab ' + (tab==='buy'?'act':'') + '" onclick="openMarket(\'buy\')">Купить</button><button class="tab ' + (tab==='sell'?'act':'') + '" onclick="openMarket(\'sell\')">Продать</button></div>' +
    body
  );
}

function listLot(idx) {
  const price = parseInt(document.getElementById('sell-p-' + idx).value);
  if (!price || price < 1) return alert('Укажи цену!');
  const db = getDB(), item = db.users[me].inv.splice(idx, 1)[0];
  if (db.users[me].showcase) db.users[me].showcase = db.users[me].showcase.filter(x => x.uid !== item.uid);
  db.market.push({ id: Date.now(), seller: me, price, item });
  saveDB(db); openMarket('buy');
}

function cancelLot(id) {
  const db = getDB(), idx = db.market.findIndex(l => l.id === id);
  if (idx === -1) return;
  db.users[me].inv.push(db.market.splice(idx, 1)[0].item);
  saveDB(db); openMarket('buy');
}

function buyLot(id) {
  const db = getDB(), idx = db.market.findIndex(l => l.id === id);
  if (idx === -1) return;
  const lot = db.market[idx];
  if (db.users[me].gems < lot.price) return alert('Мало кристаллов!');
  db.users[me].gems -= lot.price;
  if (db.users[lot.seller]) db.users[lot.seller].gems += lot.price;
  db.users[me].inv.push(lot.item);
  db.market.splice(idx, 1);
  saveDB(db); openMarket('buy');
}

function openGifts() {
  const db = getDB();
  const grid = GIFTS.map(g => '<div class="g-opt" onclick="buyAndSendGift(\'' + g.id + '\')"><span style="font-size:30px;display:block">' + g.e + '</span><div>' + g.t + '</div><div class="price-tag">' + g.p + ' 💎</div></div>').join('');
  showModal('<div class="m-top"><b>Подарки 🎁</b><span style="color:var(--gem);font-weight:700;font-size:13px">' + db.users[me].gems + ' 💎</span><button class="ico" onclick="closeMod()">✕</button></div>' + el('div', 'g-grid', grid));
}

function setB(u, b) { if (isF(me)) { const db = getDB(); db.users[u].b = b; saveDB(db); openAdmin(); } }
function addGems(u, a) { if (isF(me)) { const db = getDB(); db.users[u].gems += a; saveDB(db); openAdmin(); } }
function delU(u) { if (isF(me) && u !== me) { const db = getDB(); delete db.users[u]; if (chat === u) chat = 'general'; saveDB(db); openAdmin(); } }
function clearMsgs() { if (isF(me)) { const db = getDB(); db.msgs = []; saveDB(db); closeMod(); } }

function grantGift(u) {
  if (!isF(me)) return;
  const gift = GIFTS.find(g => g.id === document.getElementById('adm-g-' + u).value);
  const db = getDB();
  db.users[u].inv.push({ uid: Date.now() + Math.random(), e: gift.e, t: gift.t, v: gift.v, from: 'Основатель ⚜️' });
  if (u !== me) {
    const now = new Date().toLocaleTimeString(undefined, {hour:'2-digit', minute:'2-digit'});
    db.msgs.push({ id: Date.now(), c: cKey(u), s: me, e: gift.e, t: gift.t, v: gift.v, time: now, type: 'gift' });
  }
  saveDB(db); alert('Выдано: ' + gift.t);
}

function openAdmin() {
  if (!isF(me)) return;
  const db = getDB();
  const opts = GIFTS.map(g => '<option value="' + g.id + '">' + g.e + ' ' + g.t + '</option>').join('');
  const list = Object.keys(db.users).map(u => {
    const uo = db.users[u], cb = uo.b;
    const btns = Object.keys(BADGES).map(b => '<button class="' + (cb===b?'sel':'') + '" onclick="setB(\'' + u + '\',\'' + b + '\')">' + (b||'✖️') + '</button>').join('');
    const del = u !== me ? '<button class="sm-btn" style="background:#922b21" onclick="delU(\'' + u + '\')">Удалить</button>' : '';
    return el('div', 'u-row',
      '<div style="display:flex;justify-content:space-between"><b>' + uo.nick + ' (' + uo.tag + ') ' + cb + '</b><span style="color:var(--gem);font-size:12px">' + uo.gems + ' 💎</span></div>' +
      el('div', 'b-btns', btns) +
      '<div style="margin-top:8px;display:flex;gap:5px"><button class="sm-btn" onclick="addGems(\'' + u + '\',100)">+100 💎</button><button class="sm-btn" onclick="addGems(\'' + u + '\',1000)">+1000 💎</button>' + del + '</div>' +
      '<div style="margin-top:8px;display:flex;gap:5px"><select id="adm-g-' + u + '" style="margin:0;padding:4px;font-size:12px">' + opts + '</select><button class="sm-btn" style="background:#6c3483" onclick="grantGift(\'' + u + '\')">🎁 Выдать</button></div>'
    );
  }).join('');
  showModal(
    el('div', 'm-top', el('b', '', '⚜️ Админка') + '<button class="ico" onclick="closeMod()">✕</button>') +
    list +
    '<button class="btn" style="background:#922b21;margin-top:10px" onclick="clearMsgs()">🗑️ Очистить чаты</button>'
  );
}

function render() {
  if (!me) return;
  const db = getDB(), myObj = db.users[me];
  document.getElementById('me').innerHTML = renderAvatar(me, myObj, 36) + el('div', '', el('b', '', myObj.nick + ' ' + myObj.b) + el('div', '', myObj.gems + ' 💎 ' + myObj.tag));

  const q = document.getElementById('search-in').value.trim().toLowerCase();
  let list = '';
  if (q) {
    const found = Object.keys(db.users).filter(u => u !== me && db.users[u].tag.toLowerCase().includes(q));
    list = found.length ? found.map(u => {
      const uo = db.users[u];
      return '<div class="c-item" onclick="startChat(\'' + u + '\')">' + renderAvatar(u, uo) + el('div', '', el('b', '', uo.nick + ' ' + uo.b) + el('div', '', uo.tag)) + '</div>';
    }).join('') : el('div', '', 'Никого не найдено');
  } else {
    list = '<div class="c-item ' + (chat==='general'?'act':'') + '" onclick="chat=\'general\';render()">' + el('div', 'av', '🌍') + el('div', '', el('b', '', 'Общий чат') + el('div', '', 'Открытый канал')) + '</div>';
    (myObj.contacts || []).forEach(u => {
      const uo = db.users[u];
      if (uo) list += '<div class="c-item ' + (chat===u?'act':'') + '" onclick="chat=\'' + u + '\';render()">' + renderAvatar(u, uo) + el('div', '', el('b', '', uo.nick + ' ' + uo.b) + el('div', '', uo.tag)) + '</div>';
    });
  }
  document.getElementById('c-list').innerHTML = list;

  const hAv = document.getElementById('h-av'), hBar = document.getElementById('c-head-bar');
  if (chat === 'general') {
    hBar.style.cursor = 'default';
    hAv.outerHTML = '<div class="av" id="h-av">🌍</div>';
    document.getElementById('h-name').innerText = 'Общий чат';
    document.getElementById('h-sub').innerText = 'все пользователи';
  } else {
    const co = db.users[chat];
    hBar.style.cursor = 'pointer';
    hAv.outerHTML = renderAvatar(chat, co, 42).replace('<div ', '<div id="h-av" ');
    document.getElementById('h-name').innerHTML = (co?.nick || chat) + ' ' + (co?.b || '');
    document.getElementById('h-sub').innerText = (co?.tag || '') + ' (профиль)';
  }

  const box = document.getElementById('msgs');
  box.innerHTML = db.msgs.filter(m => m.c === cKey(chat)).map(m => {
    const out = m.s === me, so = db.users[m.s], sName = so?.nick || m.s, sb = so?.b || '';
    const snd = !out ? el('div', 'm-snd', sName + ' ' + sb) : '';
    const cls = 'msg ' + (out?'out':'in'), tm = el('div', 'm-time', m.time);
    if (m.type === 'gift') return el('div', cls, el('div', 'gift ' + (m.v?'vip':''), snd + el('div', 'g-ico', m.e) + el('b', '', m.t) + el('div', '', 'От: ' + sName) + tm));
    if (m.type === 'img') return el('div', cls, snd + '<img src="' + m.img + '" class="chat-img" onclick="window.open(this.src)">' + tm);
    if (m.type === 'voice') return el('div', cls, snd + '<audio controls src="' + m.audio + '"></audio>' + tm);
    return el('div', cls, snd + el('div', '', m.t) + tm);
  }).join('');
  box.scrollTop = box.scrollHeight;
}

window.addEventListener('storage', e => { if (e.key === 'tc_db_v6') render(); });
