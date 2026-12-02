/* core.js - chhote helpers, screen router aur navigation.
   NAYI SCREEN jodna ho: (1) ui-screens.js me function likho, (2) SCREENS['naam'] = function me register karo,
   (3) neeche NAV list me ['naam','Label'] jodo. Bas. */
const S = { tab: 'home', person: '', acc: '', pb: '', pbFrom: '', pbTo: '', month: '', nikMonth: '', nikDest: '', ledMonth: '' };
const SCREENS = {};
const NAV = [['home', 'Home'], ['people', 'People'], ['schemes', 'Schemes'], ['nikasi', 'Nikasi']];

const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => Number(v) || 0;
const pad = n => String(n).padStart(2, '0');
const round2 = n => Math.round(n * 100) / 100;
const byId = (list, id) => list.find(x => x.ID === id);
function inr(n) { return (n < 0 ? '-' : '') + '₹' + Math.abs(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function inr0(n) { return '₹' + Math.round(n).toLocaleString('en-IN'); }
function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function today() { return ymd(new Date()); }
function dmy(s) { const p = String(s).slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : s; }
function addYears(s, n) {
  const p = String(s).slice(0, 10).split('-').map(Number), y = p[0] + n, m = p[1] - 1;
  return ymd(new Date(y, m, Math.min(p[2], new Date(y, m + 1, 0).getDate())));
}
function daysTo(s) { return Math.round((new Date(s + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 864e5); }
function opts(list, sel) { return list.map(x => '<option value="' + esc(x) + '"' + (x === sel ? ' selected' : '') + '>' + esc(x) + '</option>').join(''); }
function optsKV(list, sel) { return list.map(x => '<option value="' + esc(x[0]) + '"' + (x[0] === sel ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join(''); }
function fld(label, inner) { return '<label class="f">' + label + '</label>' + inner; }
function toast(m) { const t = $('toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(t._h); t._h = setTimeout(() => t.style.display = 'none', 2600); }
/* ---------- phone ka back button ----------
   Har nayi screen/popup history me jodta hai, isliye back dabane par pichli screen par jaate hain (app band nahi hoti).
   Home par back dabane par hi app band hogi. */
let MODAL = false, SKIP = 0;
const snap = () => ({ tab: S.tab, person: S.person, acc: S.acc, pb: S.pb });
function pushNav() {
  const cur = history.state || { d: 0 }, sn = snap();
  if (!cur.m && cur.tab === sn.tab && cur.person === sn.person && cur.acc === sn.acc && (cur.pb || '') === (sn.pb || '')) return;
  sn.d = (cur.d || 0) + 1;
  history.pushState(sn, '');
}
function goBack() {
  if (history.state && history.state.d > 0) history.back();
  else { S.person = ''; S.acc = ''; S.pb = ''; S.ledMonth = ''; render(); }
}
function modal(h) {
  if (!MODAL) { MODAL = true; history.pushState(Object.assign(snap(), { d: (history.state && history.state.d) || 0, m: 1 }), ''); }
  $('sheet').innerHTML = h; $('ov').classList.add('show');
}
function closeModal() {
  $('ov').classList.remove('show');
  if (MODAL) { MODAL = false; SKIP++; history.back(); setTimeout(() => { SKIP = 0; }, 400); }
}
window.addEventListener('popstate', e => {
  if (SKIP) { SKIP--; return; }
  if (MODAL) { MODAL = false; $('ov').classList.remove('show'); return; }   // popup khula ho to back sirf use band karta hai
  const st = e.state;
  if (st && st.tab) { S.tab = st.tab; S.person = st.person || ''; S.acc = st.acc || ''; S.pb = st.pb || ''; S.ledMonth = ''; render(); window.scrollTo(0, 0); }
});
function showErr(m) { if ($('err')) $('err').textContent = m; else toast(m); }

/* ---------- navigation ---------- */
function buildNav() {
  const mk = t => '<button data-tab="' + t[0] + '" onclick="go(\'' + t[0] + '\')">' + t[1] + '</button>';
  const half = Math.ceil(NAV.length / 2);
  $('nav').innerHTML = NAV.slice(0, half).map(mk).join('') +
    '<button class="fab" onclick="openAddMenu()" aria-label="Add">+</button>' + NAV.slice(half).map(mk).join('');
}

function go(t) { S.tab = t; S.person = ''; S.acc = ''; S.pb = ''; pushNav(); render(); window.scrollTo(0, 0); }
function openAcc(id) { S.acc = id; S.pb = ''; pushNav(); render(); window.scrollTo(0, 0); }
function openPassbook() { S.pb = 1; pushNav(); render(); window.scrollTo(0, 0); }
function backAcc() { goBack(); }

function render() {
  const v = $('view'), a = S.acc ? byId(D.accounts, S.acc) : null;
  if (a) { if (S.pb && a.Kind === 'Savings') rPassbook(v, a); else rAccount(v, a); }
  else { S.acc = ''; S.pb = ''; (SCREENS[S.tab] || SCREENS.home)(v); }
  document.querySelectorAll('nav button[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === S.tab));
}
