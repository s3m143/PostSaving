/* core.js - chhote helpers, screen router aur navigation.
   NAYI SCREEN jodna ho: (1) ui-screens.js me function likho, (2) SCREENS['naam'] = function me register karo,
   (3) neeche NAV list me ['naam','Label'] jodo. Bas. */
const S = { tab: 'home', person: '', acc: '', month: '', nikMonth: '', nikDest: '', ledMonth: '' };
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
function modal(h) { $('sheet').innerHTML = h; $('ov').classList.add('show'); }
function closeModal() { $('ov').classList.remove('show'); }
function showErr(m) { if ($('err')) $('err').textContent = m; else toast(m); }

/* ---------- navigation ---------- */
function buildNav() {
  const mk = t => '<button data-tab="' + t[0] + '" onclick="go(\'' + t[0] + '\')">' + t[1] + '</button>';
  const half = Math.ceil(NAV.length / 2);
  $('nav').innerHTML = NAV.slice(0, half).map(mk).join('') +
    '<button class="fab" onclick="openAddMenu()" aria-label="Add">+</button>' + NAV.slice(half).map(mk).join('');
}

function go(t) { S.tab = t; S.person = ''; S.acc = ''; render(); window.scrollTo(0, 0); }
function openAcc(id) { S.acc = id; render(); window.scrollTo(0, 0); }
function backAcc() { S.acc = ''; S.ledMonth = ''; render(); }

function render() {
  const v = $('view');
  if (S.acc && byId(D.accounts, S.acc)) rAccount(v, byId(D.accounts, S.acc));
  else { S.acc = ''; (SCREENS[S.tab] || SCREENS.home)(v); }
  document.querySelectorAll('nav button[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === S.tab));
}
