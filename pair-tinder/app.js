// ===== Deck =====
const DECK = [
  { id: 'm1', kind: 'movie', title: 'Дюна', sub: 'Фантастика · эпическая сага', emoji: '🐍', tag: 'Фантастика' },
  { id: 'm2', kind: 'movie', title: 'Во все тяжкие', sub: 'Боевик · криминал', emoji: '💥', tag: 'Боевик' },
  { id: 'm3', kind: 'movie', title: 'О чём говорят мужчины', sub: 'Комедия · отношения', emoji: '😄', tag: 'Комедия' },
  { id: 'm4', kind: 'movie', title: 'Побег из Шоушенка', sub: 'Драма · побег', emoji: '🏃', tag: 'Драма' },
  { id: 'm5', kind: 'movie', title: 'Кубок огня', sub: 'Фантастика · драконы', emoji: '🐉', tag: 'Фантастика' },
  { id: 'm6', kind: 'movie', title: 'Зелёная миля', sub: 'Драма · семья', emoji: '🌿', tag: 'Драма' },
  { id: 'm7', kind: 'movie', title: 'Пятница 13-е', sub: 'Жутрость · хоррор', emoji: '😱', tag: 'Жутрость' },
  { id: 'm8', kind: 'movie', title: 'Тайна Коко', sub: 'Комедия · семейка', emoji: '🦘', tag: 'Комедия' },
  { id: 'f1', kind: 'food', title: 'Сырники с икрой', sub: 'Ужин · сытно', emoji: '🍽️', tag: 'Ужин' },
  { id: 'f2', kind: 'food', title: 'Куриный суп-пюре', sub: 'Ужин · тёплый', emoji: '🍲', tag: 'Ужин' },
  { id: 'f3', kind: 'food', title: 'Пицца на тостер', sub: 'Ужин · быстро', emoji: '🍕', tag: 'Ужин' },
  { id: 'f4', kind: 'food', title: 'Салат «Цезарь»', sub: 'Обед · легко', emoji: '🥗', tag: 'Обед' },
  { id: 'f5', kind: 'food', title: 'Смузи-банан', sub: 'Перекус · быстро', emoji: '🥤', tag: 'Перекус' },
  { id: 'f6', kind: 'food', title: 'Бефстроганов', sub: 'Ужин · сытно', emoji: '🥩', tag: 'Ужин' },
  { id: 'f7', kind: 'food', title: 'Омлет с овощами', sub: 'Ужин · быстро', emoji: '🍳', tag: 'Ужин' },
  { id: 'f8', kind: 'food', title: 'Торт «Медовик»', sub: 'Десерт · праздник', emoji: '🍰', tag: 'Десерт' }
];

const DECK_BY_ID = new Map(DECK.map((c) => [c.id, c]));

// ===== State =====
const state = {
  paired: false,
  consumed: new Set(),
  skipped: new Set(),
  skippedTags: new Set(),
  liked: new Set(),
  otherLiked: new Set(),
  matched: new Set(),
  anchor: null,
  current: null,
  filter: 'all'
};

// ===== Helpers =====
function isSimilar(a, b) {
  return !!a && !!b && a.kind === b.kind && a.tag === b.tag && a.id !== b.id;
}

function cardVisible(c) {
  if (state.consumed.has(c.id)) return false;
  if (state.skipped.has(c.id)) return false;
  if (state.skippedTags.has(c.tag)) return false;
  if (state.filter !== 'all' && c.kind !== state.filter) return false;
  return true;
}

function nextCard() {
  let list = DECK.filter(cardVisible);
  if (state.anchor && !state.matched.has(state.anchor)) {
    const anchor = DECK_BY_ID.get(state.anchor);
    if (anchor) {
      const similar = list.filter((c) => isSimilar(c, anchor));
      if (similar.length) return similar[0];
    }
  }
  return list[0] || null;
}

// ===== Sync (BroadcastChannel) =====
let bc = null;
function initSync() {
  if (typeof BroadcastChannel === 'undefined') return;
  bc = new BroadcastChannel('pairtinder-sync');
  bc.onmessage = (e) => handleSyncMessage(e.data);
  bc.postMessage({ type: 'hello' });
}
function sendSync(msg) {
  if (bc) bc.postMessage(msg);
}
function handleSyncMessage(msg) {
  if (!msg || typeof msg.type !== 'string') return;
  if (msg.type === 'hello') return;
  if (msg.type === 'pass') {
    // other device skipped this card -> skip it too
    if (!state.consumed.has(msg.cardId)) {
      state.consumed.add(msg.cardId);
      state.skipped.add(msg.cardId);
      const c = DECK_BY_ID.get(msg.cardId);
      if (c && !state.liked.has(msg.cardId)) state.skippedTags.add(c.tag);
    }
    advance();
  } else if (msg.type === 'like') {
    state.otherLiked.add(msg.cardId);
    checkMatch(msg.cardId);
    advance();
  }
}

// ===== Match =====
function checkMatch(id) {
  if (state.liked.has(id) && state.otherLiked.has(id) && !state.matched.has(id)) {
    state.matched.add(id);
    showMatch(id);
    if (state.anchor === id) state.anchor = null;
  }
}
function checkAllMatches() {
  for (const id of Array.from(state.liked)) {
    if (state.otherLiked.has(id)) checkMatch(id);
  }
}

// ===== Advance / render =====
function advance() {
  checkAllMatches();
  if (state.anchor && state.matched.has(state.anchor)) state.anchor = null;
  state.current = nextCard();
  render();
}

function render() {
  const cardEl = document.getElementById('card');
  const emptyEl = document.getElementById('deck-empty');
  const c = state.current;
  if (!c) {
    if (cardEl) cardEl.classList.add('hidden');
    if (emptyEl) emptyEl.classList.remove('hidden');
    return;
  }
  if (emptyEl) emptyEl.classList.add('hidden');
  if (cardEl) cardEl.classList.remove('hidden');
  document.getElementById('card-emoji').textContent = c.emoji;
  document.getElementById('card-title').textContent = c.title;
  document.getElementById('card-sub').textContent = c.sub;
  const hintEl = document.getElementById('card-hint');
  if (state.anchor && !state.matched.has(state.anchor)) {
    const anchor = DECK_BY_ID.get(state.anchor);
    if (anchor && isSimilar(c, anchor)) {
      hintEl.textContent = 'Показываю похожее под «' + anchor.title + '»';
    } else {
      hintEl.textContent = '';
    }
  } else {
    hintEl.textContent = '';
  }
  const badgeEl = document.getElementById('card-badge');
  if (state.otherLiked.has(c.id)) {
    badgeEl.textContent = '🔥 Нравится другой';
  } else {
    badgeEl.textContent = '';
  }
}

function showMatch(id) {
  const c = DECK_BY_ID.get(id);
  if (!c) return;
  const emojiEl = document.getElementById('match-emoji');
  const cardEl = document.getElementById('match-card');
  if (emojiEl) emojiEl.textContent = c.emoji;
  if (cardEl) cardEl.textContent = c.title + ' — ' + c.sub;
  const m = document.getElementById('match');
  if (m) m.classList.remove('hidden');
}

// ===== Swipe =====
function doSwipe(dir) {
  const c = state.current;
  if (!c) return;
  if (dir === 'left') {
    state.consumed.add(c.id);
    state.skipped.add(c.id);
    state.skippedTags.add(c.tag);
    sendSync({ type: 'pass', cardId: c.id });
  } else {
    state.consumed.add(c.id);
    state.liked.add(c.id);
    state.anchor = c.id;
    sendSync({ type: 'like', cardId: c.id });
  }
  advance();
}

// ===== Pairing =====
function connectPair() {
  const input = document.getElementById('pair-input');
  const val = (input && input.value ? input.value : '').trim();
  if (!val) return;
  state.paired = true;
  document.getElementById('pair-screen').classList.add('hidden');
  document.getElementById('main-screen').classList.remove('hidden');
  initSync();
  const conn = document.getElementById('conn');
  if (conn) conn.textContent = 'Синхронизация: BroadcastChannel';
  advance();
}

// ===== Init =====
function init() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () {});
    });
  }

  document.getElementById('pair-btn').addEventListener('click', connectPair);
  document.getElementById('pair-input').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') connectPair();
  });

  document.getElementById('btn-no').addEventListener('click', function () { doSwipe('left'); });
  document.getElementById('btn-yes').addEventListener('click', function () { doSwipe('right'); });
  document.getElementById('match-close').addEventListener('click', function () {
    document.getElementById('match').classList.add('hidden');
  });

  document.querySelectorAll('.filter').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.filter').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      state.filter = btn.dataset.filter;
      advance();
    });
  });

  // pointer swipe on the card
  const cardEl = document.getElementById('card');
  if (cardEl) {
    let startX = null;
    let startY = null;
    cardEl.addEventListener('pointerdown', function (e) {
      startX = e.clientX;
      startY = e.clientY;
    });
    cardEl.addEventListener('pointerup', function (e) {
      if (startX === null) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      startX = null;
      startY = null;
      if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) doSwipe('left');
        else doSwipe('right');
      }
    });
  }

  advance();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
