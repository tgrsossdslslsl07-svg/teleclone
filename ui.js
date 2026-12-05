const el = (tag, cls, html) => '<' + tag + (cls ? ' class="' + cls + '"' : '') + '>' + html + '</' + tag + '>';

const rarBadge = rCode => {
  const info = RARITY[rCode] || RARITY.common;
  return '<div class="rar-tag" style="background:' + info.color + '22;color:' + info.color + ';border:1px solid ' + info.color + '66">' + info.name + '</div>';
};

function openProfile() {
  const u = getDB().users[me];
  const sc = (u.showcase || new Array()).map(x => el('span', '', x.e)).join(' ');
  const scHtml = sc ? el('div', 'tg-row', el('div', 'tg-lbl', 'Витрина подарков') + el('div', 'tg-val', sc)) : '';
  const muteText = u.muteAll ? '🔕 Все уведомления: ВЫКЛ' : '🔔 Все уведомления: ВКЛ';

  showModal(
    '<div class="tg-prof">' +
      '<div class="tg-p-top">' +
        '<button class="tg-p-back" onclick="closeMod()">‹ Назад</button>' +
        '<div style="display:flex;justify-content:center;margin-top:14px">' + renderAvatar(me, u, 76) + '</div>' +
        '<div class="tg-p-name">' + u.nick + ' ' + (u.b || '') + '</div>' +
        '<div class="tg-p-sub" style="color:#2ecc71">в сети · ' + u.gems + ' 💎</div>' +
      '</div>' +
      '<div class="tg-card">' +
        '<div class="tg-row"><div class="tg-lbl">имя пользователя</div><div class="tg-val">' + u.tag + '</div></div>' +
        scHtml +
        '<div class="tg-row" style="cursor:pointer" onclick="toggleMuteAll()"><div class="tg-val" style="color:' + (u.muteAll ? '#ff6b6b' : '#2ecc71') + ';font-weight:600">' + muteText + '</div></div>' +
      '</div>' +
      '<div style="padding:0 14px 16px">' +
        el('div', 'tg-lbl', 'Отображаемый ник:') +
        '<input type="text" id="prof-nick" value="' + u.nick + '" maxlength="20">' +
        el('div', 'tg-lbl', 'О себе (био):') +
        '<input type="text" id="prof-bio" value="' + (u.bio || '') + '" placeholder="Напишите пару слов о себе..." maxlength="80">' +
        '<button class="btn" onclick="saveProfile()">Сохранить профиль</button>' +
      '</div>' +
    '</div>'
  );
}

function saveProfile() {
  const newNick = document.getElementById('prof-nick').value.trim();
  const newBio = document.getElementById('prof-bio').value.trim();
  if (!newNick) return alert('Введи никнейм!');
  saveDB(db => {
    db.users[me].nick = newNick;
    db.users[me].bio = newBio;
  });
  closeMod();
}

function openCreateGroup() {
  const db = getDB();
  const others = Object.keys(db.users).filter(u => u !== me);
  const list = others.length ? others.map(u => {
    const uo = db.users[u];
    return '<label class="chk-row"><input type="checkbox" class="grp-chk" value="' + u + '"> ' + uo.nick + ' (' + uo.tag + ')</label>';
  }).join('') : el('div', '', 'Пока нет других пользователей');

  showModal(
    el('div', 'm-top', el('b', '', '👥 Создать группу') + '<button class="ico" onclick="closeMod()">✕</button>') +
    el('label', '', 'Название группы:') +
    '<input type="text" id="grp-name" placeholder="Например: Клан победителей" maxlength="25">' +
    el('div', '', 'Выберите участников:') +
    '<div style="max-height:200px;overflow-y:auto;margin:8px 0">' + list + '</div>' +
    '<button class="btn" onclick="createGroupNow()">Создать группу</button>'
  );
}

function openUserProfile() {
  if (chat === 'general') return;
  const db = getDB();
  const isMuted = Array.isArray(db.users[me]?.muted) && db.users[me].muted.includes(chat);

  if (isGrp(chat)) {
    const g = db.groups?.[chat];
    if (!g) return;
    const amOwner = g.owner === me;
    const amAdmin = Array.isArray(g.admins) && g.admins.includes(me);
    const muteChatBtn = '<button class="btn" style="background:' + (isMuted ? '#27ae60' : '#34495e') + ';margin:8px 0" onclick="toggleMuteChat(\'' + chat + '\')">' + (isMuted ? '🔔 Включить уведомления' : '🔕 Выключить уведомления') + '</button>';

    const memHtml = (g.members || new Array()).map(m => {
      const uo = db.users[m];
      const mIsOwner = m === g.owner;
      const mIsAdmin = Array.isArray(g.admins) && g.admins.includes(m);
      const roleTag = mIsOwner ? ' 👑 Владелец' : (mIsAdmin ? ' 🛡️ Админ' : '');

      let btns = '';
      if (amOwner && !mIsOwner) {
        btns += '<button class="sm-btn" style="margin-left:6px" onclick="toggleGroupAdmin(\'' + g.id + '\',\'' + m + '\')">' + (mIsAdmin ? 'Снять админа' : '🛡️ Админ') + '</button>';
      }
      if ((amOwner && !mIsOwner) || (amAdmin && !mIsOwner && !mIsAdmin && m !== me)) {
        btns += '<button class="sm-btn" style="background:#922b21;margin-left:6px" onclick="kickGroupMember(\'' + g.id + '\',\'' + m + '\')">Кик</button>';
      }

      return el('div', 'u-row', '<div style="display:flex;justify-content:space-between;align-items:center"><span>' + (uo ? uo.nick + ' ' + (uo.b || '') : m) + roleTag + '</span><div>' + btns + '</div></div>');
    }).join('');

    let addHtml = '';
    if (amOwner || amAdmin) {
      const notIn = Object.keys(db.users).filter(u => !(g.members || new Array()).includes(u));
      if (notIn.length) {
        const chkList = notIn.map(u => '<label class="chk-row"><input type="checkbox" class="add-grp-chk" value="' + u + '"> ' + db.users[u].nick + ' (' + db.users[u].tag + ')</label>').join('');
        addHtml = '<div style="margin-top:12px;border-top:1px solid #2b3a4a;padding-top:10px">' +
          el('b', '', '➕ Добавить участников:') +
          '<div style="max-height:130px;overflow-y:auto;margin:6px 0">' + chkList + '</div>' +
          '<button class="sm-btn" onclick="addGroupMembers(\'' + g.id + '\')">Добавить выбранных</button></div>';
      }
    }

    const bottomBtn = amOwner
      ? '<button class="btn" style="background:#922b21;margin-top:10px" onclick="deleteGroup(\'' + g.id + '\')">🗑️ Удалить группу</button>'
      : '<button class="btn" style="background:#922b21;margin-top:10px" onclick="leaveGroup(\'' + g.id + '\')">🚪 Выйти из группы</button>';

    showModal(
      el('div', 'm-top', el('b', '', '👥 ' + g.name) + '<button class="ico" onclick="closeMod()">✕</button>') +
      el('div', '', 'Участников: ' + (g.members || new Array()).length) +
      muteChatBtn +
      '<div style="margin-top:10px">' + memHtml + '</div>' +
      addHtml +
      bottomBtn
    );
    return;
  }

  const u = db.users[chat];
  if (!u) return;
  const isBlocked = Array.isArray(db.users[me]?.blocked) && db.users[me].blocked.includes(chat);
  const sc = u.showcase || new Array();
  const scHtml = sc.length
    ? '<div class="g-grid" style="margin-top:8px">' + sc.map(x => el('div', 'g-opt', rarBadge(x.r) + el('div', '', x.e) + el('b', '', x.t))).join('') + '</div>'
    : '<div style="color:var(--mut);font-size:13px;margin-top:4px">Подарки не закреплены</div>';

  showModal(
    '<div class="tg-prof">' +
      '<div class="tg-p-top">' +
        '<button class="tg-p-back" onclick="closeMod()">‹ Назад</button>' +
        '<div style="display:flex;justify-content:center;margin-top:14px">' + renderAvatar(chat, u, 82) + '</div>' +
        '<div class="tg-p-name">' + u.nick + ' ' + (u.b || '') + '</div>' +
        '<div class="tg-p-sub" style="color:#70b5f9">в сети</div>' +
      '</div>' +
      '<div class="tg-acts">' +
        '<button class="tg-act-btn" onclick="closeMod()"><span class="tg-act-ico">💬</span><span>чат</span></button>' +
        '<button class="tg-act-btn" onclick="openGifts(\'inv\')"><span class="tg-act-ico">🎁</span><span>подарок</span></button>' +
        '<button class="tg-act-btn" onclick="toggleMuteChat(\'' + chat + '\')"><span class="tg-act-ico">' + (isMuted ? '🔕' : '🔔') + '</span><span>' + (isMuted ? 'без звука' : 'звук') + '</span></button>' +
        '<button class="tg-act-btn" onclick="openGifts(\'shop\')"><span class="tg-act-ico">•••</span><span>магазин</span></button>' +
      '</div>' +
      '<div class="tg-card">' +
        '<div class="tg-row"><div class="tg-lbl">имя пользователя</div><div class="tg-val">' + u.tag + '</div></div>' +
        '<div class="tg-row"><div class="tg-lbl">о себе</div><div class="tg-val">' + (u.bio || 'Нет описания') + '</div></div>' +
        '<div class="tg-row"><div class="tg-lbl">витрина подарков</div>' + scHtml + '</div>' +
        '<div class="tg-row tg-danger" onclick="toggleBlockUser(\'' + chat + '\')">' + (isBlocked ? 'Разблокировать' : 'Заблокировать') + '</div>' +
      '</div>' +
    '</div>'
  );
}
function toggleShowcase(idx) {
  saveDB(db => {
    const u = db.users[me];
    if (!u.showcase) u.showcase = new Array();
    const item = u.inv.at(idx);
    if (!item) return;
    const sIdx = u.showcase.findIndex(x => x.uid === item.uid);
    if (sIdx !== -1) u.showcase.splice(sIdx, 1);
    else {
      if (u.showcase.length >= 6) return alert('Максимум 6 подарков в профиле!');
      u.showcase.push(item);
    }
  }).then(() => openInv());
}

function openInv() {
  const u = getDB().users[me], sc = u.showcase || new Array();
  const canGift = chat !== 'general' && !isGrp(chat);
  const items = u.inv.length ? u.inv.map((item, idx) => {
    const pin = sc.some(x => x.uid === item.uid);
    const rCls = (RARITY[item.r]?.cls || '');
    const btn = '<button class="sm-btn" onclick="toggleShowcase(' + idx + ')">' + (pin ? 'Убрать' : '📌 В профиль') + '</button>';
    const giftBtn = canGift
      ? '<button class="sm-btn" style="background:#27ae60;margin-top:4px" onclick="sendGiftFromInv(' + idx + ')">🎁 Подарить</button>'
      : '';
    return el('div', 'g-opt ' + rCls, rarBadge(item.r) + el('div', '', item.e) + el('b', '', item.t) + el('div', '', 'От: ' + item.from) + btn + '<br>' + giftBtn);
  }).join('') : el('div', '', 'Инвентарь пуст');

  showModal(el('div', 'm-top', el('b', '', '🎒 Мои подарки') + '<button class="ico" onclick="closeMod()">✕</button>') + el('div', 'g-grid', items));
}

function openMarket(tab = 'buy') {
  const db = getDB();
  let body = '';
  if (tab === 'buy') {
    body = !db.market.length ? el('div', '', 'На рынке пусто') :
      el('div', 'g-grid', db.market.map(lot => {
        const seller = db.users[lot.seller]?.nick || lot.seller;
        const rCls = (RARITY[lot.item.r]?.cls || '');
        const btn = lot.seller === me
          ? '<button class="sm-btn" style="background:#922b21" onclick="cancelLot(' + lot.id + ')">Снять</button>'
          : '<button class="sm-btn" onclick="buyLot(' + lot.id + ')">Купить</button>';
        return el('div', 'g-opt ' + rCls, rarBadge(lot.item.r) + el('div', '', lot.item.e) + el('b', '', lot.item.t) + el('div', '', seller) + el('div', 'price-tag', lot.price + ' 💎') + btn);
      }).join(''));
  } else {
    const inv = db.users[me].inv;
    body = !inv.length ? el('div', '', 'Нет подарков для продажи') :
      inv.map((item, idx) => el('div', 'u-row', item.e + ' ' + item.t + ' (' + (RARITY[item.r]?.name || 'Обычный') + ') <input type="number" id="sell-p-' + idx + '" placeholder="Цена" min="1" style="width:80px"> <button class="sm-btn" onclick="listLot(' + idx + ')">Продать</button>')).join('');
  }
  const tabs = el('div', 'tabs',
    '<button class="tab ' + (tab==='buy'?'act':'') + '" onclick="openMarket(\'buy\')">Купить</button>' +
    '<button class="tab ' + (tab==='sell'?'act':'') + '" onclick="openMarket(\'sell\')">Продать</button>'
  );
  showModal(el('div', 'm-top', el('b', '', '🏪 Рынок (' + db.users[me].gems + ' 💎)') + '<button class="ico" onclick="closeMod()">✕</button>') + tabs + body);
}

function openMarket(tab = 'buy') {
  const db = getDB();
  let body = '';
  if (tab === 'buy') {
    body = !db.market.length ? el('div', '', 'На рынке пусто') :
      el('div', 'g-grid', db.market.map(lot => {
        const seller = db.users[lot.seller]?.nick || lot.seller;
        const btn = lot.seller === me
          ? '<button class="sm-btn" style="background:#922b21" onclick="cancelLot(' + lot.id + ')">Снять</button>'
          : '<button class="sm-btn" onclick="buyLot(' + lot.id + ')">Купить</button>';
        return el('div', 'g-opt', rarBadge(lot.item.r) + el('div', '', lot.item.e) + el('b', '', lot.item.t) + el('div', '', seller) + el('div', 'price-tag', lot.price + ' 💎') + btn);
      }).join(''));
  } else {
    const inv = db.users[me].inv;
    body = !inv.length ? el('div', '', 'Нет подарков для продажи') :
      inv.map((item, idx) => el('div', 'u-row', item.e + ' ' + item.t + ' (' + (RARITY[item.r]?.name || 'Обычный') + ') <input type="number" id="sell-p-' + idx + '" placeholder="Цена" min="1" style="width:80px"> <button class="sm-btn" onclick="listLot(' + idx + ')">Продать</button>')).join('');
  }
  const tabs = el('div', 'tabs',
    '<button class="tab ' + (tab==='buy'?'act':'') + '" onclick="openMarket(\'buy\')">Купить</button>' +
    '<button class="tab ' + (tab==='sell'?'act':'') + '" onclick="openMarket(\'sell\')">Продать</button>'
  );
  showModal(el('div', 'm-top', el('b', '', '🏪 Рынок (' + db.users[me].gems + ' 💎)') + '<button class="ico" onclick="closeMod()">✕</button>') + tabs + body);
}

function listLot(idx) {
  const price = parseInt(document.getElementById('sell-p-' + idx).value);
  if (!price || price < 1) return alert('Укажи цену!');
  saveDB(db => {
    const item = db.users[me].inv.splice(idx, 1).at(0);
    if (!item) return;
    if (db.users[me].showcase) db.users[me].showcase = db.users[me].showcase.filter(x => x.uid !== item.uid);
    db.market.push({ id: Date.now(), seller: me, price, item });
  }).then(() => openMarket('buy'));
}

function cancelLot(id) {
  saveDB(db => {
    const idx = db.market.findIndex(l => l.id === id);
    if (idx !== -1) {
      const removed = db.market.splice(idx, 1).at(0);
      if (removed) db.users[me].inv.push(removed.item);
    }
  }).then(() => openMarket('buy'));
}

function buyLot(id) {
  let bought = false;
  saveDB(db => {
    const idx = db.market.findIndex(l => l.id === id);
    if (idx === -1) return alert('Этот лот уже купили или сняли!');
    const lot = db.market.at(idx);
    if (db.users[me].gems < lot.price) return alert('Мало кристаллов!');
    db.users[me].gems -= lot.price;
    if (db.users[lot.seller]) db.users[lot.seller].gems += lot.price;
    db.users[me].inv.push(lot.item);
    db.market.splice(idx, 1);
    bought = true;
  }).then(() => {
    if (bought) alert('Подарок куплен!');
    openMarket('buy');
  });
}

function openGifts(tab = 'shop') {
  const db = getDB();
  const canInv = chat !== 'general' && !isGrp(chat);
  const tabs = canInv ? el('div', 'tabs',
    '<button class="tab ' + (tab==='shop'?'act':'') + '" onclick="openGifts(\'shop\')">Магазин</button>' +
    '<button class="tab ' + (tab==='inv'?'act':'') + '" onclick="openGifts(\'inv\')">Из инвентаря (' + db.users[me].inv.length + ')</button>'
  ) : '';

  let body = '';
  if (tab === 'inv' && canInv) {
    const inv = db.users[me].inv;
    body = inv.length
      ? el('div', 'g-grid', inv.map((item, idx) => '<div class="g-opt" onclick="sendGiftFromInv(' + idx + ')">' + rarBadge(item.r) + el('div', '', item.e) + el('b', '', item.t) + el('div', 'price-tag', 'Подарить 🎁') + '</div>').join(''))
      : el('div', '', 'В инвентаре пусто');
  } else {
    const grid = GIFTS.map(g => '<div class="g-opt" onclick="buyAndSendGift(\'' + g.id + '\')">' + rarBadge(g.r) + el('div', '', g.e) + el('div', '', g.t) + el('div', 'price-tag', g.p + ' 💎') + '</div>').join('');
    body = el('div', 'g-grid', grid);
  }

  showModal(el('div', 'm-top', el('b', '', 'Подарки 🎁 (' + db.users[me].gems + ' 💎)') + '<button class="ico" onclick="closeMod()">✕</button>') + tabs + body);
}

function setB(u, b) { if (isF(me)) saveDB(db => { db.users[u].b = b; }).then(() => openAdmin()); }
function addGems(u, a) { if (isF(me)) saveDB(db => { db.users[u].gems += a; }).then(() => openAdmin()); }
function delU(u) { if (isF(me) && u !== me) saveDB(db => { delete db.users[u]; if (chat === u) chat = 'general'; }).then(() => openAdmin()); }
function clearMsgs() { if (isF(me)) saveDB(db => { db.msgs = new Array(); }).then(() => closeMod()); }

function grantGift(u) {
  if (!isF(me)) return;
  const gift = GIFTS.find(g => g.id === document.getElementById('adm-g-' + u).value);
  saveDB(db => {
    db.users[u].inv.push({ uid: Date.now() + Math.random(), e: gift.e, t: gift.t, r: gift.r || 'common', from: 'Основатель ⚜️' });
    if (u !== me) {
      const now = new Date().toLocaleTimeString(undefined, {hour:'2-digit', minute:'2-digit'});
      db.msgs.push({ id: Date.now(), c: cKey(u), s: me, e: gift.e, t: gift.t, r: gift.r || 'common', time: now, type: 'gift' });
    }
  }).then(() => alert('Выдано: ' + gift.t));
}

function openAdmin() {
  if (!isF(me)) return;
  const db = getDB();
  const opts = GIFTS.map(g => el('option', '', g.e + ' ' + g.t + ' (' + (RARITY[g.r]?.name || 'Обычный') + ')').replace('<option>', '<option value="' + g.id + '">')).join('');
  const list = Object.keys(db.users).map(u => {
    const uo = db.users[u], cb = uo.b;
    const btns = Object.keys(BADGES).map(b => '<button class="' + (cb===b?'sel':'') + '" onclick="setB(\'' + u + '\',\'' + b + '\')">' + (b||'✖️') + '</button>').join('');
    const del = u !== me ? '<button class="sm-btn" style="background:#922b21" onclick="delU(\'' + u + '\')">Удалить</button>' : '';
    const gems = '<button class="sm-btn" onclick="addGems(\'' + u + '\',100)">+100 💎</button><button class="sm-btn" onclick="addGems(\'' + u + '\',1000)">+1000 💎</button>' + del;
    const giftSel = '<select id="adm-g-' + u + '">' + opts + '</select><button class="sm-btn" onclick="grantGift(\'' + u + '\')">🎁 Выдать</button>';
    return el('div', 'u-row', el('b', '', uo.nick + ' (' + uo.tag + ') ' + cb + ' — ' + uo.gems + ' 💎') + el('div', 'b-btns', btns) + el('div', '', gems) + el('div', '', giftSel));
  }).join('');
  showModal(el('div', 'm-top', el('b', '', '⚜️ Админка') + '<button class="ico" onclick="closeMod()">✕</button>') + list + '<button class="btn" style="background:#922b21;margin-top:10px" onclick="clearMsgs()">🗑️ Очистить чаты</button>');
}

function render(force = false) {
  if (!me) return;
  const db = getDB(), myObj = db.users[me];
  if (!myObj) return;

  const q = document.getElementById('search-in').value.trim().toLowerCase();
  const currentMsgs = db.msgs.filter(m => m.c === cKey(chat));
  const peerTypeTime = (chat !== 'general' && !isGrp(chat)) ? (db.typing?.[cKey(chat) + '__' + chat] || 0) : 0;
  const isPeerTyping = (Date.now() - peerTypeTime) < 4000;
  const myGroups = Object.values(db.groups || {}).filter(g => Array.isArray(g.members) && g.members.includes(me));

  const newHash = JSON.stringify({ me, chat, q, myObj, chatUser: db.users[chat], myGroups, msgs: currentMsgs, isPeerTyping });
  if (!force && newHash === lastRenderHash) return;
  lastRenderHash = newHash;

  document.getElementById('me').innerHTML = renderAvatar(me, myObj, 36) + el('div', '', el('b', '', myObj.nick + ' ' + myObj.b) + el('div', '', myObj.gems + ' 💎 ' + myObj.tag));

  const cList = document.getElementById('c-list');
  cList.innerHTML = '';

  const makeItem = (avHtml, title, sub, isAct, onClickFn) => {
    const div = document.createElement('div');
    div.className = 'c-item' + (isAct ? ' act' : '');
    div.innerHTML = avHtml + el('div', '', el('b', '', title) + el('div', '', sub));
    div.onclick = onClickFn;
    cList.appendChild(div);
  };

  if (q) {
    const found = Object.keys(db.users).filter(u => u !== me && (db.users[u].tag.toLowerCase().includes(q) || db.users[u].nick.toLowerCase().includes(q)));
    if (found.length) {
      found.forEach(u => {
        const uo = db.users[u];
        makeItem(renderAvatar(u, uo), uo.nick + ' ' + (uo.b || ''), uo.tag, false, () => startChat(u));
      });
    } else {
      cList.innerHTML = el('div', '', 'Никого не найдено');
    }
  } else {
    const muted = Array.isArray(myObj.muted) ? myObj.muted : new Array();
    const mMark = id => (myObj.muteAll || muted.includes(id)) ? ' 🔕' : '';

    makeItem(el('div', 'av', '🌍'), 'Общий чат' + mMark('general'), 'Открытый канал', chat === 'general', () => openChat('general'));
    myGroups.forEach(g => {
      makeItem(el('div', 'av grp', '👥'), g.name + mMark(g.id), 'Группа · ' + g.members.length + ' уч.', chat === g.id, () => openChat(g.id));
    });
    (myObj.contacts || new Array()).forEach(u => {
      const uo = db.users[u];
      if (uo) {
        makeItem(renderAvatar(u, uo), uo.nick + ' ' + (uo.b || '') + mMark(u), uo.tag, chat === u, () => openChat(u));
      }
    });
  }

  const hAv = document.getElementById('h-av'), hBar = document.getElementById('c-head-bar'), hSub = document.getElementById('h-sub');
  if (hAv) {
    if (chat === 'general') {
      hBar.style.cursor = 'default';
      hAv.className = 'av';
      hAv.style.cssText = '';
      hAv.innerText = '🌍';
      document.getElementById('h-name').innerText = 'Общий чат';
      hSub.style.color = 'var(--mut)';
      hSub.innerText = 'все пользователи';
    } else if (isGrp(chat)) {
      const g = db.groups?.[chat];
      hBar.style.cursor = 'pointer';
      hAv.className = 'av grp';
      hAv.style.cssText = '';
      hAv.innerText = '👥';
      document.getElementById('h-name').innerText = g?.name || 'Группа';
      hSub.style.color = 'var(--mut)';
      hSub.innerText = (g?.members?.length || 1) + ' участников (управление)';
    } else {
      const co = db.users[chat];
      hBar.style.cursor = 'pointer';
      hAv.className = 'av ' + (isF(chat) ? 'gold' : '');
      hAv.style.cssText = 'width:42px;height:42px;font-size:16px';
      hAv.innerText = (co?.nick || chat || '?').charAt(0).toUpperCase();
      document.getElementById('h-name').innerHTML = (co?.nick || chat) + ' ' + (co?.b || '');
      if (isPeerTyping) {
        hSub.style.color = '#2ecc71';
        hSub.innerText = 'печатает...';
      } else {
        hSub.style.color = 'var(--mut)';
        hSub.innerText = (co?.tag || '') + ' (профиль)';
      }
    }
  }

  const box = document.getElementById('msgs');
  box.innerHTML = currentMsgs.map(m => {
    const out = m.s === me, so = db.users[m.s], sName = so?.nick || m.s, sb = so?.b || '';
    const snd = !out ? el('div', 'm-snd', sName + ' ' + sb) : '';
    const cls = 'msg ' + (out ? 'out' : 'in'), tm = el('div', 'm-time', m.time);
    if (m.type === 'gift') {
      const rInfo = RARITY[m.r] || RARITY.common;
      return el('div', cls, el('div', 'gift ' + rInfo.cls, snd + rarBadge(m.r) + el('div', 'g-ico', m.e) + el('b', '', m.t) + el('div', '', 'От: ' + sName) + tm));
    }
    if (m.type === 'voice') {
      const audTag = document.createElement('audio');
      audTag.setAttribute('controls', '');
      audTag.src = m.audio;
      return el('div', cls, snd + audTag.outerHTML + tm);
    }
    return el('div', cls, snd + el('div', '', m.t) + tm);
  }).join('');
  box.scrollTop = box.scrollHeight;
}
