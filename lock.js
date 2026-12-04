/* lock.js - app ka PIN lock.
   - PIN 4 se 6 ank ka. Settings (gear) me se lagta/badalta/hatta hai.
   - App kholte hi aur background me LOCK_AFTER_MS se zyada rehne ke baad PIN poochta hai.
   - 5 galat try ke baad kuch der ruknaa padta hai (har galti par waqt badhta hai).
   - PIN bhool jao to sync ki Secret key daalkar PIN hata sakte ho.
   Dhyan rakho: ye PIN us insaan ko rokta hai jo aapka phone haath me leke app kholna chahe. Data phone me
   encrypt nahi hota, isliye phone ka screen lock bhi lagakar rakho. */
const LOCK_AFTER_MS = 60000;                 // background me itni der (milli-second) rehne par dobara lock. 60000 = 1 minute
const LK = { pin: 'pos_pin', salt: 'pos_salt', len: 'pos_pinlen', fails: 'pos_fails', until: 'pos_until' };
let LOCKED = false, lkBuf = '', lkBusy = false, lkEl = null, hiddenAt = 0;

const pinSet = () => !!localStorage.getItem(LK.pin);
const pinLen = () => Number(localStorage.getItem(LK.len)) || 4;

async function hashPin(pin, salt) {
  const b = new TextEncoder().encode(salt + ':' + pin);
  const h = await crypto.subtle.digest('SHA-256', b);
  return Array.from(new Uint8Array(h)).map(x => x.toString(16).padStart(2, '0')).join('');
}
async function verifyPin(pin) {
  return pinSet() && (await hashPin(pin, localStorage.getItem(LK.salt) || '')) === localStorage.getItem(LK.pin);
}
function clearPin() { [LK.pin, LK.salt, LK.len, LK.fails, LK.until].forEach(k => localStorage.removeItem(k)); }

/* ---------- lock screen ---------- */
function lkMount() {
  if (lkEl) return lkEl;
  lkEl = document.createElement('div'); lkEl.id = 'lock';
  document.body.appendChild(lkEl);
  return lkEl;
}
function waitLeft() { return Math.max(0, Math.ceil((Number(localStorage.getItem(LK.until)) || 0) - Date.now()) / 1000); }

function lockNow() {
  if (!pinSet() || LOCKED) return;
  closeModal();
  LOCKED = true; lkBuf = '';
  document.body.classList.add('locked');
  lkMount().classList.add('show');
  lkDraw('');
}
function lkUnlock() {
  LOCKED = false; lkBuf = '';
  document.body.classList.remove('locked');
  lkMount().classList.remove('show');
  try { render(); } catch (e) { /* app abhi shuru ho rahi ho to */ }
}

function lkDraw(msg) {
  const n = pinLen(), w = waitLeft();
  let dots = '';
  for (let i = 0; i < n; i++) dots += '<i class="' + (i < lkBuf.length ? 'on' : '') + '"></i>';
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '&#9003;'].map(k =>
    k === '' ? '<span></span>' : '<button onclick="lkKey(\'' + (k === '&#9003;' ? 'back' : k) + '\')">' + k + '</button>').join('');
  lkMount().innerHTML = '<div class="lk"><h2>Post Office Accounts</h2><div class="lksub">PIN daalo</div><div class="lkdots">' + dots + '</div>' +
    '<div class="lkmsg">' + (w > 0 ? 'Bahut galat try. ' + Math.ceil(w) + ' second baad dobara try karo' : msg) + '</div>' +
    '<div class="lkkeys">' + keys + '</div><button class="lkforgot" onclick="lkForgot()">PIN bhool gaye?</button></div>';
}

async function lkKey(k) {
  if (lkBusy || waitLeft() > 0) { lkDraw(''); return; }
  if (k === 'back') lkBuf = lkBuf.slice(0, -1);
  else if (lkBuf.length < pinLen()) lkBuf += k;
  lkDraw('');
  if (lkBuf.length < pinLen()) return;
  lkBusy = true;
  const ok = await verifyPin(lkBuf);
  lkBusy = false;
  if (ok) { localStorage.removeItem(LK.fails); localStorage.removeItem(LK.until); return lkUnlock(); }
  const f = (Number(localStorage.getItem(LK.fails)) || 0) + 1;
  localStorage.setItem(LK.fails, String(f));
  if (f >= 5) localStorage.setItem(LK.until, String(Date.now() + Math.min(30 * Math.pow(2, f - 5), 600) * 1000));
  lkBuf = '';
  if (navigator.vibrate) navigator.vibrate(200);
  lkDraw('Galat PIN' + (f < 5 ? ' (' + (5 - f) + ' try baaki)' : ''));
  if (f >= 5) setTimeout(() => { if (LOCKED) lkDraw(''); }, 1000 * Math.min(30 * Math.pow(2, f - 5), 600) + 200);
}

/* PIN bhool gaye: sync ki Secret key se PIN hatao */
function lkForgot() {
  const hasKey = !!cfg().key;
  lkMount().innerHTML = '<div class="lk"><h2>PIN bhool gaye?</h2>' + (hasKey ?
    '<div class="lksub">Sync ki Secret key daalo. Sahi hone par PIN hat jayega, phir Settings se naya PIN laga sakte ho.</div>' +
    '<input type="password" id="lk_key" autocomplete="off" placeholder="Secret key"><div class="lkmsg" id="lk_err"></div>' +
    '<button class="lkbtn" onclick="lkReset()">PIN hatao</button>' :
    '<div class="lksub">Is phone me sync ki Secret key set nahi hai, isliye PIN yahan se nahi hat sakta. Phone Settings > Apps > Post Office Accounts > Storage > Clear data karna padega. Dhyan rakho: agar sync kabhi nahi kiya to phone ka data bhi hat jayega.</div>') +
    '<button class="lkforgot" onclick="lkDraw(\'\')">&larr; Wapas PIN par</button></div>';
}
function lkReset() {
  if ($('lk_key').value.trim() !== cfg().key) { $('lk_err').textContent = 'Key galat hai'; return; }
  clearPin(); lkUnlock(); toast('PIN hat gaya');
}

/* ---------- settings me PIN ke options ---------- */
function lockSettingsHtml() {
  return '<h2 style="margin-top:18px">PIN lock</h2><div class="hint">' + (pinSet() ?
    'PIN laga hua hai. App kholte hi aur 1 minute background me rehne ke baad PIN poochega.' :
    'Abhi PIN nahi hai. PIN lagane se koi aur aapki app nahi khol payega.') + '</div>' +
    (pinSet() ? '<button class="btn add" onclick="openSetPin()">PIN badlo</button><button class="btn add" onclick="lockNow()">App abhi lock karo</button><button class="btn ghost" onclick="openRemovePin()">PIN hatao</button>' :
      '<button class="btn" onclick="openSetPin()">PIN lagao</button>');
}
const pinInput = id => '<input type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" id="' + id + '" autocomplete="off">';

function openSetPin() {
  modal('<h3>' + (pinSet() ? 'PIN badlo' : 'PIN lagao') + '</h3>' + (pinSet() ? fld('Abhi ka PIN', pinInput('pn_cur')) : '') +
    fld('Naya PIN (4 se 6 ank)', pinInput('pn_a')) + fld('Naya PIN dobara', pinInput('pn_b')) +
    '<div id="err" class="err"></div><button class="btn" id="sv" onclick="savePin()">Save</button>');
}
async function savePin() {
  if (pinSet() && !(await verifyPin($('pn_cur').value))) return showErr('Abhi ka PIN galat hai');
  const a = $('pn_a').value, b = $('pn_b').value;
  if (!/^\d{4,6}$/.test(a)) return showErr('PIN 4 se 6 ank ka hona chahiye (sirf number)');
  if (a !== b) return showErr('Dono PIN barabar nahi hain');
  const salt = Array.from(crypto.getRandomValues(new Uint8Array(12))).map(x => x.toString(16).padStart(2, '0')).join('');
  localStorage.setItem(LK.salt, salt); localStorage.setItem(LK.pin, await hashPin(a, salt)); localStorage.setItem(LK.len, String(a.length));
  localStorage.removeItem(LK.fails); localStorage.removeItem(LK.until);
  closeModal(); toast('PIN lag gaya');
}
function openRemovePin() {
  modal('<h3>PIN hatao</h3>' + fld('Abhi ka PIN', pinInput('pn_cur')) + '<div id="err" class="err"></div><button class="btn" style="background:var(--exp)" onclick="removePin()">PIN hatao</button><button class="btn add" onclick="closeModal()">Cancel</button>');
}
async function removePin() {
  if (!(await verifyPin($('pn_cur').value))) return showErr('PIN galat hai');
  clearPin(); closeModal(); toast('PIN hat gaya');
}

/* ---------- apne aap lock ---------- */
document.addEventListener('visibilitychange', () => {
  if (!pinSet()) return;
  if (document.visibilityState === 'hidden') hiddenAt = Date.now();
  else if (hiddenAt && Date.now() - hiddenAt > LOCK_AFTER_MS) lockNow();
});

if (pinSet()) lockNow();   // app kholte hi
