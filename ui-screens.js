/* ui-screens.js - saari screens (sirf dikhane ka kaam; hisaab calc.js me hai) */
const PAL = ['#0f3d3e', '#e8a33d', '#b83a2e', '#3b5ba5', '#1e7b4f', '#8a5a9e', '#7d8b84'];

function viewPerson(id) { S.tab = 'people'; S.person = id; S.acc = ''; render(); window.scrollTo(0, 0); }

/* ---------- chhote tukde ---------- */
function pieHtml(by, title) {
  let items = Object.keys(by).map(k => ({ n: k, v: by[k] })).sort((a, b) => b.v - a.v), tot = 0;
  items.forEach(x => tot += x.v);
  if (!tot) return '<div class="empty" style="padding:10px">Is mahine koi nikasi nahi</div>';
  if (items.length > 6) { const rest = items.slice(6).reduce((x, y) => x + y.v, 0); items = items.slice(0, 6); items.push({ n: 'Baaki', v: rest }); }
  let off = 25;
  let svg = '<svg viewBox="0 0 42 42" width="170" height="170"><circle cx="21" cy="21" r="15.9155" fill="none" stroke="#edf1f0" stroke-width="6"/>';
  items.forEach((x, i) => {
    const p = x.v / tot * 100;
    svg += '<circle cx="21" cy="21" r="15.9155" fill="none" stroke="' + PAL[i] + '" stroke-width="6" stroke-dasharray="' + p + ' ' + (100 - p) + '" stroke-dashoffset="' + off + '"/>';
    off -= p;
  });
  svg += '<text x="21" y="20" text-anchor="middle" font-size="3" fill="#68766f">' + esc(title) + '</text><text x="21" y="24.5" text-anchor="middle" font-size="3.4" font-weight="700" fill="#18231f">' + inr0(tot) + '</text></svg>';
  return '<div class="pie">' + svg + '</div>' + items.map((x, i) =>
    '<div class="leg"><i style="background:' + PAL[i] + '"></i><span>' + esc(x.n) + '</span><b>' + inr(x.v) + '</b><em>' + Math.round(x.v / tot * 100) + '%</em></div>').join('');
}

function entRow(e, showAcc, bal) {
  const s = eff(e), cls = e.Type === 'Adjust' ? 'Transfer' : (s >= 0 ? 'Income' : 'Expense');
  const sch = e.Scheme ? byId(D.accounts, e.Scheme) : null, acc = byId(D.accounts, e.Account);
  const sub = [dmy(e.Date)];
  if (showAcc && acc) sub.push(accLabel(acc));
  if (sch) sub.push(sch.Kind + ' ' + sch.Name + (acc && sch.Person !== acc.Person ? ' (' + personName(sch.Person) + ')' : ''));
  if (e.Type === 'Nikasi') sub.push('Gaya: ' + (e.Dest || 'bataya nahi'));
  const note = String(e.Note || '').trim();
  return '<div class="rec" onclick="openEntry(\'' + e.ID + '\')"><div class="dot ' + cls + '"></div><div class="mid"><div class="t">' + esc(TLABEL[e.Type] || e.Type) + '</div><div class="s">' + esc(sub.join(' | ')) + '</div>' +
    (note ? '<div class="n">' + esc(note) + '</div>' : '') + (bal !== undefined ? '<div class="s">Balance ' + inr(bal) + '</div>' : '') +
    '</div><div class="amt ' + cls + '">' + (s >= 0 ? '+' : '-') + inr(Math.abs(s)) + '</div></div>';
}

function savCard(a, showPerson) {
  const b = savBal(a.ID);
  return '<div class="card" onclick="openAcc(\'' + a.ID + '\')"><div class="row"><b>' + (showPerson ? esc(personName(a.Person)) + ': ' : '') + esc(a.Name) + '</b><span class="tag">Savings</span></div>' +
    '<div class="lbl">Balance</div><div class="big ' + (b < 0 ? 'neg' : '') + '">' + inr(b) + '</div></div>';
}

function schemeCard(s, showPerson) {
  const i = schemeInfo(s), nx = i.next, d = nx ? daysTo(nx.date) : 0;
  return '<div class="card" onclick="openAcc(\'' + s.ID + '\')"><div class="row"><b>' + (showPerson ? esc(personName(s.Person)) + ': ' : '') + s.Kind + ' ' + esc(s.Name) + '</b><span class="tag">' + (i.closed ? 'Band' : 'Chalu') + '</span></div>' +
    '<div class="lbl">Jama rakam</div><div class="big">' + inr(i.P) + '</div>' +
    '<div class="sub">' + i.r + '% | ' + i.Y + ' saal | Maturity ' + dmy(i.matDate) + (i.closed ? '' : ' | ' + inr(i.matValue)) + '</div>' +
    (nx ? '<div class="sub ' + (d < 0 ? 'warn' : '') + '">Agla: ' + (nx.type === 'Interest' ? 'Interest' : 'Maturity') + ' ' + dmy(nx.date) + ' (' + dueText(d) + ')</div>' : '') + '</div>';
}

function dueCard(x) {
  return '<div class="card due' + (x.days < 0 ? ' late' : '') + '" onclick="openSchemeEntry(\'' + x.s.ID + '\')"><div class="row"><b>' + esc(personName(x.s.Person)) + ': ' + x.s.Kind + ' ' + esc(x.s.Name) + '</b><span class="tag">' + dueText(x.days) + '</span></div>' +
    '<div class="sub">' + (x.ev.type === 'Interest' ? 'Interest' : 'Maturity') + ' | ' + dmy(x.ev.date) + ' | andaaza ' + inr(x.ev.est) + '</div><div class="sub"><b>Paisa aa gaya? Yahan tap karo</b></div></div>';
}

function personRow(p) {
  const t = personTotals(p.ID);
  return '<div class="rec" onclick="viewPerson(\'' + p.ID + '\')"><div class="dot Person"></div><div class="mid"><div class="t">' + esc(p.Name) + '</div>' +
    '<div class="s">Savings ' + inr0(t.sav) + ' | Schemes ' + inr0(t.inv) + '</div></div><div class="amt Person">' + inr0(t.sav + t.inv) + '</div></div>';
}

/* ---------- Home ---------- */
SCREENS.home = function (v) {
  let sav = 0, inv = 0, mat = 0;
  savAccounts().forEach(a => sav += savBal(a.ID));
  schemeList().forEach(s => { const i = schemeInfo(s); if (!i.closed) { inv += i.P; mat += i.matValue; } });
  const ym = S.month || today().slice(0, 7);
  let h = '<div class="hero"><div class="lbl">Poore parivar ka kul paisa</div><div class="net">' + inr(sav + inv) + '</div><div class="note">Savings + schemes me lagaya hua</div>' +
    '<div class="two"><div>Savings me<b>' + inr(sav) + '</b></div><div>Schemes me<b>' + inr(inv) + '</b></div></div></div>';
  if (inv > 0) h += '<div class="card"><div class="lbl" style="margin-top:0">Chalu schemes se maturity par milega (andaaza)</div><div class="big">' + inr(mat) + '</div></div>';
  const due = dueItems(30);
  if (due.length) h += '<h2>Aane wale paise (30 din)</h2>' + due.map(dueCard).join('');
  h += '<h2>Parivar</h2>' + (D.people.length ? D.people.map(personRow).join('') :
    '<div class="empty">Abhi koi person nahi. Neeche + dabao aur pehle person jodo.</div>');
  const by = {};
  D.entries.forEach(e => { if (e.Type === 'Nikasi' && String(e.Date).slice(0, 7) === ym) { const k = e.Dest || 'Bataya nahi'; by[k] = (by[k] || 0) + num(e.Amount); } });
  h += '<h2>Paisa kahan gaya</h2><div class="mrow"><span>Month</span><input type="month" value="' + ym + '" onchange="S.month=this.value;render()"></div><div class="card">' + pieHtml(by, 'Nikasi') + '</div>';
  v.innerHTML = h;
};

/* ---------- People ---------- */
SCREENS.people = function (v) {
  if (S.person && !byId(D.people, S.person)) S.person = '';
  if (S.person) return rPerson(v);
  v.innerHTML = (D.people.length ? '<div class="hint">Kisi par tap karo to uske accounts dikhenge</div>' + D.people.map(personRow).join('') : '<div class="empty">Abhi koi person nahi.</div>') +
    '<button class="btn add" onclick="openPerson()">+ Person jodo</button>';
};

function rPerson(v) {
  const p = byId(D.people, S.person), t = personTotals(p.ID);
  const sv = savAccounts().filter(a => a.Person === p.ID), sc = schemeList().filter(a => a.Person === p.ID);
  const act = sc.filter(s => !schemeInfo(s).closed).sort((a, b) => schemeInfo(a).matDate.localeCompare(schemeInfo(b).matDate)), cl = sc.filter(s => schemeInfo(s).closed);
  let h = '<button class="link" onclick="S.person=\'\';render()">&larr; Sab log</button>';
  h += '<div class="card"><div class="row"><b>' + esc(p.Name) + '</b><button class="link" onclick="openPerson(\'' + p.ID + '\')">Edit</button></div>' +
    (p.Phone || p.Note ? '<div class="sub">' + esc([p.Phone, p.Note].filter(Boolean).join(' | ')) + '</div>' : '') +
    '<div class="two2" style="margin-top:10px"><div>Savings me<b>' + inr(t.sav) + '</b></div><div>Schemes me<b>' + inr(t.inv) + '</b></div></div></div>';
  h += '<div class="pgrid"><button class="btn" onclick="openSavings(\'\',\'' + p.ID + '\')">+ Savings account</button><button class="btn" onclick="openScheme(\'\',\'' + p.ID + '\')">+ Naya TD / NSC</button></div>';
  h += '<h2>Savings accounts</h2>' + (sv.length ? sv.map(a => savCard(a, false)).join('') : '<div class="empty">Pehle savings account jodo</div>');
  h += '<h2>Chalu schemes</h2>' + (act.length ? act.map(s => schemeCard(s, false)).join('') : '<div class="empty">Koi chalu scheme nahi</div>');
  if (cl.length) h += '<h2>Band schemes</h2>' + cl.map(s => schemeCard(s, false)).join('');
  v.innerHTML = h;
}

/* ---------- Schemes (sab logon ki) ---------- */
SCREENS.schemes = function (v) {
  const all = schemeList(), act = all.filter(s => !schemeInfo(s).closed).sort((a, b) => schemeInfo(a).matDate.localeCompare(schemeInfo(b).matDate)), cl = all.filter(s => schemeInfo(s).closed);
  let h = '<div class="hint">Jo pehle mature hoga wo upar</div>' + (act.length ? act.map(s => schemeCard(s, true)).join('') : '<div class="empty">Abhi koi chalu scheme nahi</div>');
  if (cl.length) h += '<h2>Band schemes</h2>' + cl.map(s => schemeCard(s, true)).join('');
  v.innerHTML = h + '<button class="btn add" onclick="openScheme()">+ Naya TD / NSC</button>';
};

/* ---------- Nikasi report ---------- */
SCREENS.nikasi = function (v) {
  let list = D.entries.filter(e => e.Type === 'Nikasi' && (!S.nikMonth || String(e.Date).slice(0, 7) === S.nikMonth));
  const by = {};
  list.forEach(e => { const k = e.Dest || 'Bataya nahi'; by[k] = (by[k] || 0) + num(e.Amount); });
  const keys = Object.keys(by).sort((a, b) => by[b] - by[a]);
  if (S.nikDest && keys.indexOf(S.nikDest) < 0) S.nikDest = '';
  let tot = 0; keys.forEach(k => tot += by[k]);
  let h = '<div class="filter"><input type="month" value="' + esc(S.nikMonth) + '" onchange="S.nikMonth=this.value;render()"><select onchange="S.nikDest=this.value;render()"><option value="">Sab jagah</option>' + opts(keys, S.nikDest) + '</select></div>';
  if (S.nikMonth || S.nikDest) h += '<button class="link" onclick="S.nikMonth=\'\';S.nikDest=\'\';render()">Filter hatao</button>';
  h += '<div class="card"><div class="lbl" style="margin-top:0">Kul nikasi' + (S.nikMonth ? ' (' + dmy(S.nikMonth + '-01').slice(3) + ')' : '') + '</div><div class="big">' + inr(tot) + '</div>' +
    keys.map(k => '<div class="srow"><span>' + esc(k) + '</span><b>' + inr(by[k]) + '</b></div>').join('') + '</div>';
  if (S.nikDest) list = list.filter(e => (e.Dest || 'Bataya nahi') === S.nikDest);
  list.sort((a, b) => String(b.Date).localeCompare(String(a.Date)));
  h += '<h2>Nikasi ki list</h2>' + (list.length ? list.slice(0, 300).map(e => entRow(e, true)).join('') : '<div class="empty">Koi nikasi nahi mili</div>');
  v.innerHTML = h + '<button class="btn add" onclick="openHeads()">Nikasi ke options badlo</button>';
};

/* ---------- ek account ka page ---------- */
function rAccount(v, a) { return a.Kind === 'Savings' ? rSavings(v, a) : rScheme(v, a); }

function rSavings(v, a) {
  const b = savBal(a.ID);
  let rows = ledger(a.ID);
  if (S.ledMonth) rows = rows.filter(e => String(e.Date).slice(0, 7) === S.ledMonth);
  let h = '<button class="link" onclick="backAcc()">&larr; Wapas</button>';
  h += '<div class="card"><div class="row"><b>' + esc(a.Name) + '</b><span class="tag">' + esc(personName(a.Person)) + '</span></div><div class="lbl">Balance</div><div class="big ' + (b < 0 ? 'neg' : '') + '">' + inr(b) + '</div>' +
    '<div class="pgrid"><button class="btn" onclick="openEntry(\'\',\'Jama\',\'' + a.ID + '\')">Paisa jama</button><button class="btn" onclick="openEntry(\'\',\'Nikasi\',\'' + a.ID + '\')">Paisa nikala</button>' +
    '<button class="btn add" style="margin-top:0" onclick="openMatch(\'' + a.ID + '\')">Passbook balance milao</button><button class="btn add" style="margin-top:0" onclick="openSavings(\'' + a.ID + '\')">Edit account</button></div></div>';
  h += '<div class="mrow"><span>Month</span><input type="month" value="' + esc(S.ledMonth) + '" onchange="S.ledMonth=this.value;render()"></div>';
  h += rows.length ? rows.slice(0, 300).map(e => entRow(e, false, S.ledMonth ? undefined : e._bal)).join('') : '<div class="empty">Koi entry nahi</div>';
  v.innerHTML = h;
}

function rScheme(v, s) {
  const i = schemeInfo(s), sav = byId(D.accounts, s.Link);
  const row = (l, val, sm) => '<div class="srow"><span>' + l + (sm ? '<small>' + sm + '</small>' : '') + '</span><b>' + val + '</b></div>';
  let h = '<button class="link" onclick="backAcc()">&larr; Wapas</button>';
  h += '<div class="card"><div class="row"><b>' + s.Kind + ' ' + esc(s.Name) + '</b><span class="tag">' + (i.closed ? 'Band' : 'Chalu') + '</span></div>' +
    '<div class="sub">' + esc(personName(s.Person)) + '</div><div class="lbl">Jama rakam</div><div class="big">' + inr(i.P) + '</div><div class="stm">' +
    row('Khuli', dmy(i.open)) + row('Rate', i.r + '%') + row('Samay', i.Y + ' saal') + row('Maturity date', dmy(i.matDate)) +
    (s.Kind === 'TD' ? row('Interest kaise milta hai', i.yearly ? 'Har saal' : 'Maturity par') : '') +
    row(i.closed ? 'Maturity value (andaaza)' : 'Maturity par milega (andaaza)', inr(i.matValue), i.yearly ? 'Aakhri saal ka interest + jama rakam' : '') +
    row('Ab tak mila', inr(i.received)) + row('Savings account', sav ? esc(accLabel(sav)) : 'Juda nahi') + '</div>' +
    '<div class="pgrid">' + (i.closed ? '' : '<button class="btn add" style="margin-top:0" onclick="openSchemeEntry(\'' + s.ID + '\',\'Premature\')">Samay se pehle band</button>') +
    '<button class="btn add" style="margin-top:0" onclick="openScheme(\'' + s.ID + '\')">Edit</button></div></div>';
  if (i.next) h += dueCard({ s: s, ev: i.next, days: daysTo(i.next.date) });
  h += '<h2>Kab kab paisa aayega</h2><div class="card" style="padding-top:6px">' + i.ev.map((x, k) => {
    const st = k < i.done ? 'Aa gaya' : i.closed ? 'Band' : k === i.done ? dueText(daysTo(x.date)) : 'Aage';
    return row((x.type === 'Interest' ? 'Interest' : 'Maturity') + ' | ' + dmy(x.date), st, k < i.done ? '' : 'andaaza ' + inr(x.est));
  }).join('') + '</div>';
  const ents = i.ents.slice().sort((a, b) => String(b.Date).localeCompare(String(a.Date)));
  h += '<h2>Is scheme ki entries</h2>' + (ents.length ? ents.map(e => entRow(e, true)).join('') : '<div class="empty">Abhi koi entry nahi</div>');
  v.innerHTML = h;
}

/* ---------- + menu ---------- */
function openAddMenu() {
  modal('<h3>Naya jodo</h3>' +
    '<button class="pick" onclick="openEntry(\'\',\'Jama\')"><b>Paisa jama</b><span>Savings account me paisa aaya</span></button>' +
    '<button class="pick" onclick="openEntry(\'\',\'Nikasi\')"><b>Paisa nikala</b><span>Savings se nikala, aur kahan gaya</span></button>' +
    '<button class="pick" onclick="openScheme()"><b>Naya TD / NSC</b><span>Post office scheme kholi</span></button>' +
    '<button class="pick" onclick="openSavings()"><b>Savings account</b><span>Kisi person ka post office savings</span></button>' +
    '<button class="pick" onclick="openPerson()"><b>Person</b><span>Parivar ka naya sadasya</span></button>');
}
