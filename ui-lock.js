/* ui-lock.js - App lock (PIN). PIN phone me sirf "hash" ki shakl me rakha jata hai, seedha nahi.
   Settings (gear) > "App lock (PIN)" se lagta, badlta aur hat-ta hai.
   Dhyan rahe: ye app kholne se rokta hai. Phone ka apna screen lock bhi lagakar rakho. */
const PIN_KEYS = ['pos_pin', 'pos_pin_salt', 'pos_pin_len', 'pos_pin_fail', 'pos_pin_until'];
const LK = { buf: '', hiddenAt: 0, timer: 0 };
let LOCKED = false;   // core.js ka back button isse dekhta hai: lock screen par back se kuch nahi badalta
const pinSet = () => !!localStorage.getItem('pos_pin');
const pinLen = () => Number(localStorage.getItem('pos_pin_len')) || 4;
const lockMs = () => { const v = localStorage.getItem('pos_lock_ms'); return v === null ? 60000 : (Number(v) || 0); };

async function hashPin(salt, pin) {
  const s = salt + ':' + pin;
  if (window.crypto && crypto.subtle) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
    return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
  }
  let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return 'x' + h;
}
async function setPinValue(pin) {
  const salt = Array.from((window.crypto && crypto.getRandomValues) ? crypto.getRandomValues(new Uint8Array(12)) : [Date.now() % 251, Math.random() * 251 | 0, 7], x => (x | 0).toString(16)).join('');
  localStorage.setItem('pos_pin_salt', salt);
  localStorage.setItem('pos_pin', await hashPin(salt, pin));
  localStorage.setItem('pos_pin_len', String(pin.length));
  localStorage.removeItem('pos_pin_fail'); localStorage.removeItem('pos_pin_until');
}
async function verifyPin(pin) { return pinSet() && (await hashPin(localStorage.getItem('pos_pin_salt') || '', pin)) === localStorage.getItem('pos_pin'); }
function clearPin() { PIN_KEYS.forEach(k => localStorage.removeItem(k)); }

/* ---------- lock screen ---------- */
const lkBlock = () => Math.max(0, Math.ceil(((Number(localStorage.getItem('pos_pin_until')) || 0) - Date.now()) / 1000));
function lkMsg(t) { $('lk_msg').textContent = t; }
function lkDots() { const n = pinLen(); $('lk_dots').innerHTML = Array.from({ length: n }, (_, i) => '<i class="' + (i < LK.buf.length ? 'on' : '') + '"></i>').join(''); }
function lkTick() {
  clearInterval(LK.timer);
  const msg = l => 'Bahut galat koshish. ' + l + ' second baad try karo';
  const l = lkBlock();
  if (l > 0) { lkMsg(msg(l)); LK.timer = setInterval(() => { const x = lkBlock(); if (x > 0) lkMsg(msg(x)); else { clearInterval(LK.timer); lkMsg('PIN daalo'); } }, 1000); }
  else lkMsg('PIN daalo');
}
function showLock() {
  if (!pinSet()) return;
  LOCKED = true; LK.buf = ''; $('lock').classList.add('show'); $('lk_rec').innerHTML = ''; lkDots(); lkTick();
}
function hideLock() { LOCKED = false; LK.buf = ''; clearInterval(LK.timer); $('lock').classList.remove('show'); }

async function lkKey(k) {
  if (lkBlock() > 0) return;
  const n = pinLen();
  if (k === 'del') LK.buf = LK.buf.slice(0, -1); else if (LK.buf.length < n) LK.buf += k;
  lkDots();
  if (LK.buf.length < n) return;
  const pin = LK.buf; LK.buf = '';
  if (await verifyPin(pin)) { localStorage.removeItem('pos_pin_fail'); localStorage.removeItem('pos_pin_until'); hideLock(); return; }
  const f = (Number(localStorage.getItem('pos_pin_fail')) || 0) + 1;
  localStorage.setItem('pos_pin_fail', String(f));
  if (f >= 5) localStorage.setItem('pos_pin_until', String(Date.now() + 30000 * (f - 4)));
  lkDots(); lkMsg('Galat PIN'); if (f >= 5) lkTick();
}

// PIN bhool gaye: sync wali Secret key se PIN hataya ja sakta hai
function lkForgot() {
  const c = cfg();
  $('lk_rec').innerHTML = c.key ?
    '<div class="lk-h">PIN hatane ke liye sync wali Secret key daalo</div><input type="password" id="lk_key" autocomplete="off" placeholder="Secret key"><button class="btn" onclick="lkReset()">PIN hatao</button>' :
    '<div class="lk-h">Is phone me secret key nahi mili. PIN hatane ke liye phone ki app storage clear karni hogi. Google Sheet me sync hua data safe rehta hai.</div>';
}
function lkReset() {
  const k = ($('lk_key').value || '').trim();
  if (k && k === cfg().key) { clearPin(); hideLock(); toast('PIN hata diya. Settings me naya PIN laga lo'); }
  else lkMsg('Secret key galat hai');
}

/* ---------- PIN ke forms (Settings se) ---------- */
function openPinMenu() {
  modal('<h3>App lock (PIN)</h3>' + (pinSet() ?
    '<div class="hint">PIN laga hua hai. App band karke kholne par, ya baahar jaakar wapas aane par PIN poochhega.</div>' +
    fld('PIN kab maange', '<select onchange="localStorage.setItem(\'pos_lock_ms\',this.value)">' + optsKV([['0', 'Jaise hi app se baahar jao'], ['60000', '1 minute baad'], ['300000', '5 minute baad'], ['900000', '15 minute baad']], String(lockMs())) + '</select>') +
    '<button class="btn" onclick="openSetPin(true)">PIN badlo</button><button class="btn ghost" onclick="openRemovePin()">PIN hatao</button>' :
    '<div class="hint">4 se 6 ank ka PIN lagao. Bina PIN ke koi app nahi khol payega.</div><button class="btn" onclick="openSetPin(false)">PIN lagao</button>') +
    '<button class="btn add" onclick="closeModal()">Band karo</button>');
}
const pinInput = (id, label) => fld(label, '<input type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" id="' + id + '" autocomplete="off">');
function openSetPin(change) {
  modal('<h3>' + (change ? 'PIN badlo' : 'PIN lagao') + '</h3>' + (change ? pinInput('pn_old', 'Abhi ka PIN') : '') + pinInput('pn_new', 'Naya PIN (4 se 6 ank)') + pinInput('pn_new2', 'Naya PIN dobara') +
    '<div class="hint">' + (cfg().key ? 'PIN bhool gaye to sync wali Secret key se hata sakte ho. Secret key kahin safe rakho.' : 'Dhyan do: abhi sync ki Secret key is phone me nahi hai, isliye PIN bhoolne par reset mushkil hoga. Pehle Settings me sync set kar lo.') + '</div>' +
    '<div id="err" class="err"></div><button class="btn" id="sv" onclick="saveNewPin(' + (change ? 'true' : 'false') + ')">Save</button>');
}
async function saveNewPin(change) {
  const a = $('pn_new').value.trim(), b = $('pn_new2').value.trim();
  if (change && !(await verifyPin($('pn_old').value.trim()))) return showErr('Abhi ka PIN galat hai');
  if (!/^[0-9]{4,6}$/.test(a)) return showErr('PIN 4 se 6 ank ka hona chahiye');
  if (a !== b) return showErr('Dono PIN same nahi hain');
  await setPinValue(a); closeModal(); toast('PIN lag gaya');
}
function openRemovePin() {
  modal('<h3>PIN hatao</h3>' + pinInput('pn_old', 'Abhi ka PIN') + '<div id="err" class="err"></div><button class="btn" id="sv" onclick="removePin()">PIN hatao</button><button class="btn add" onclick="closeModal()">Cancel</button>');
}
async function removePin() {
  if (!(await verifyPin($('pn_old').value.trim()))) return showErr('PIN galat hai');
  clearPin(); closeModal(); toast('PIN hata diya');
}

/* ---------- start aur auto-lock ---------- */
(function initLock() {
  $('lk_pad').innerHTML = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map(k =>
    k === '' ? '<span></span>' : '<button onclick="lkKey(\'' + k + '\')">' + (k === 'del' ? '&#9003;' : k) + '</button>').join('');
  showLock();
  document.addEventListener('visibilitychange', () => {
    if (!pinSet()) return;
    if (document.visibilityState === 'hidden') { LK.hiddenAt = Date.now(); if (lockMs() === 0) showLock(); }
    else if (Date.now() - LK.hiddenAt >= lockMs()) showLock();
  });
})();
