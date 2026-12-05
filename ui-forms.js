/* ui-forms.js - saare forms, save/delete, settings aur app start.
   NAYA FORM jodna ho: ek open...() function (modal(html)) aur ek save...() function likho; save me put()/send() use karo. */
let FID = '', EF = {};

// purani record ke baaki fields (jaise Extra) bachakar save karta hai
function put(name, obj) {
  if (obj.ID && ALL[name][obj.ID]) obj = Object.assign({}, ALL[name][obj.ID], obj);
  return saveLocal(name, obj);
}

async function send(name, obj) {
  const b = $('sv');
  if (b) { b.disabled = true; b.textContent = 'Saving...'; }
  try { await put(name, obj); closeModal(); render(); toast('Save ho gaya'); }
  catch (e) { if (b) { b.disabled = false; b.textContent = 'Save'; } showErr(e.message || String(e)); }
}

function askDelete(name, id, msg) {
  modal('<h3>' + esc(msg) + '</h3><div id="err" class="err"></div><button class="btn" id="sv" style="background:var(--exp)" onclick="doDelete(\'' + name + '\',\'' + id + '\')">Haan, delete karo</button><button class="btn add" onclick="closeModal()">Cancel</button>');
}

async function doDelete(name, id) {
  const b = $('sv'); b.disabled = true; b.textContent = 'Deleting...';
  try {
    // scheme delete ho to uski "Scheme kholi" entry bhi hat jaati hai
    if (name === 'Accounts') for (const e of D.entries.filter(x => x.Scheme === id && x.Type === 'Open')) await deleteLocal('Entries', e.ID);
    await deleteLocal(name, id);
    if (S.acc === id) S.acc = '';
    closeModal(); render(); toast('Delete ho gaya');
  } catch (e) { b.disabled = false; b.textContent = 'Haan, delete karo'; showErr(e.message || String(e)); }
}

/* ---------- person ---------- */
function openPerson(id) {
  const p = id ? byId(D.people, id) : null; FID = p ? p.ID : '';
  modal('<h3>' + (p ? 'Person badlo' : 'Naya person') + '</h3>' +
    fld('Naam', '<input type="text" id="p_name" maxlength="40" value="' + esc(p ? p.Name : '') + '">') +
    fld('Phone (zaroori nahi)', '<input type="tel" id="p_phone" maxlength="20" value="' + esc(p ? p.Phone : '') + '">') +
    fld('Note (zaroori nahi)', '<input type="text" id="p_note" maxlength="100" value="' + esc(p ? p.Note : '') + '">') +
    '<div id="err" class="err"></div><button class="btn" id="sv" onclick="savePerson()">Save</button>' +
    (p ? '<button class="btn ghost" onclick="delPerson(\'' + p.ID + '\')">Delete</button>' : ''));
}
function savePerson() {
  const name = $('p_name').value.trim();
  if (!name) return showErr('Naam likho');
  if (D.people.some(p => p.ID !== FID && String(p.Name).toLowerCase() === name.toLowerCase())) return showErr('Ye naam pehle se hai');
  send('People', { ID: FID, Name: name, Phone: $('p_phone').value.trim(), Note: $('p_note').value.trim() });
}
function delPerson(id) {
  if (D.accounts.some(a => a.Person === id)) { closeModal(); return toast('Is person ke accounts hain, delete nahi ho sakta'); }
  askDelete('People', id, 'Is person ko delete karein?');
}

/* ---------- savings account ---------- */
function openSavings(id, pid) {
  if (!D.people.length) { closeModal(); return toast('Pehle person jodo'); }
  const a = id ? byId(D.accounts, id) : null; FID = a ? a.ID : '';
  modal('<h3>' + (a ? 'Savings account badlo' : 'Naya savings account') + '</h3>' +
    fld('Person', '<select id="sa_person"' + (a ? ' disabled' : '') + '>' + optsKV(D.people.map(p => [p.ID, p.Name]), a ? a.Person : (pid || S.person || D.people[0].ID)) + '</select>') +
    fld('Account number ya naam', '<input type="text" id="sa_name" maxlength="40" value="' + esc(a ? a.Name : '') + '">') +
    fld('Opening balance (₹)', '<input type="number" inputmode="decimal" step="0.01" id="sa_open" value="' + esc(a ? a.Amount : 0) + '"><div class="hint">App me entry shuru karne ke din passbook me jitna balance tha.</div>') +
    '<div id="err" class="err"></div><button class="btn" id="sv" onclick="saveSavings()">Save</button>' +
    (a ? '<button class="btn ghost" onclick="delSavings(\'' + a.ID + '\')">Delete</button>' : ''));
}
function saveSavings() {
  const person = $('sa_person').value, name = $('sa_name').value.trim(), old = FID ? byId(D.accounts, FID) : null;
  if (!name) return showErr('Account number ya naam likho');
  if (D.accounts.some(a => a.ID !== FID && a.Kind === 'Savings' && a.Person === person && String(a.Name).toLowerCase() === name.toLowerCase())) return showErr('Is person ka ye account pehle se hai');
  send('Accounts', { ID: FID, Person: person, Kind: 'Savings', Name: name, OpenDate: old ? old.OpenDate : today(), Amount: num($('sa_open').value), Rate: '', Years: '', Payout: '', Link: '' });
}
function delSavings(id) {
  if (D.entries.some(e => e.Account === id) || schemeList().some(s => s.Link === id)) { closeModal(); return toast('Is account me entries ya schemes hain, delete nahi ho sakta'); }
  askDelete('Accounts', id, 'Ye savings account delete karein?');
}

/* ---------- TD / NSC ---------- */
function openScheme(id, pid) {
  if (!D.people.length) { closeModal(); return toast('Pehle person jodo'); }
  const s = id ? byId(D.accounts, id) : null; FID = s ? s.ID : '';
  const person = s ? s.Person : (pid || S.person || D.people[0].ID);
  modal('<h3>' + (s ? 'Scheme badlo' : 'Naya TD / NSC') + '</h3>' +
    fld('Person', '<select id="sc_person" onchange="fillLink()"' + (s ? ' disabled' : '') + '>' + optsKV(D.people.map(p => [p.ID, p.Name]), person) + '</select>') +
    fld('Scheme', '<select id="sc_kind" onchange="schemeKind()">' + opts(['TD', 'NSC'], s ? s.Kind : 'TD') + '</select>') +
    fld('Account / certificate number', '<input type="text" id="sc_name" maxlength="40" value="' + esc(s ? s.Name : '') + '">') +
    fld('Khulne ki date', '<input type="date" id="sc_date" value="' + esc(s ? String(s.OpenDate).slice(0, 10) : today()) + '">') +
    fld('Jama rakam (₹)', '<input type="number" inputmode="decimal" step="0.01" id="sc_amt" value="' + esc(s ? s.Amount : '') + '">') +
    fld('Interest rate (% saal)', '<input type="number" inputmode="decimal" step="0.01" id="sc_rate" value="' + esc(s ? s.Rate : '') + '" oninput="effHint()"><div class="hint">Jis quarter me khola, us waqt ka rate daalo.</div><div class="hint" id="sc_eff"></div>') +
    fld('Kitne saal', '<select id="sc_years"></select>') +
    '<div id="sc_pw">' + fld('Interest kaise milta hai', '<select id="sc_payout">' + optsKV([['Yearly', 'Har saal savings me'], ['Maturity', 'Maturity par ek saath']], s ? s.Payout : 'Yearly') + '</select>') + '</div>' +
    fld('Kis savings account se khola (interest/maturity isi me aayega)', '<select id="sc_link"></select>') +
    (s ? '' : '<label class="chk"><input type="checkbox" id="sc_cut" checked>Savings se paisa kata (Scheme kholi ki entry banao)</label><div class="hint">Purani scheme jo app se pehle khuli thi, uske liye ise band kar do.</div>') +
    '<div id="err" class="err"></div><button class="btn" id="sv" onclick="saveScheme()">Save</button>' +
    (s ? '<button class="btn ghost" onclick="delScheme(\'' + s.ID + '\')">Delete</button>' : ''));
  schemeKind(s ? String(s.Years) : ''); fillLink();
}
function schemeKind(keep) {
  const k = $('sc_kind').value, list = k === 'NSC' ? ['5'] : TD_YEARS.map(String), cur = keep || $('sc_years').value;
  $('sc_years').innerHTML = opts(list, list.indexOf(cur) >= 0 ? cur : list[0]);
  $('sc_pw').style.display = k === 'TD' ? 'block' : 'none';
  effHint();
}
// TD me interest har quarter judta hai, isliye asli saalana return daale hue rate se thoda zyada hota hai
function effHint() {
  const k = $('sc_kind').value, r = num($('sc_rate').value);
  $('sc_eff').textContent = !r ? '' : k === 'TD' ? 'Asli saalana return: ' + round2((Math.pow(1 + r / 400, 4) - 1) * 100) + '% (har quarter interest judta hai)' : 'NSC me interest saal me ek baar judta hai, asli return: ' + r + '%';
}
function fillLink() {
  // scheme kisi ke bhi naam ho sakti hai, par paisa kisi bhi savings account se aa-ja sakta hai. Us person ka apna savings account pehle dikhta hai.
  const s = FID ? byId(D.accounts, FID) : null, pid = $('sc_person').value;
  const list = savAccounts().sort((a, b) => (b.Person === pid) - (a.Person === pid));
  $('sc_link').innerHTML = list.length ? optsKV(list.map(a => [a.ID, accLabel(a)]), s && s.Link ? s.Link : list[0].ID) : '<option value="">Pehle koi savings account jodo</option>';
}
async function saveScheme() {
  const person = $('sc_person').value, kind = $('sc_kind').value, name = $('sc_name').value.trim(), date = $('sc_date').value;
  const amt = num($('sc_amt').value), rate = num($('sc_rate').value), yrs = num($('sc_years').value), link = $('sc_link').value;
  if (!name) return showErr('Account / certificate number likho');
  if (!date) return showErr('Khulne ki date chuno');
  if (amt <= 0) return showErr('Sahi rakam daalo');
  if (rate <= 0) return showErr('Interest rate daalo');
  if (!link) return showErr('Savings account chuno. Pehle koi savings account jodo');
  if (D.accounts.some(a => a.ID !== FID && a.Kind === kind && a.Person === person && String(a.Name).toLowerCase() === name.toLowerCase())) return showErr('Ye ' + kind + ' number pehle se hai');
  const b = $('sv'); b.disabled = true; b.textContent = 'Saving...';
  try {
    const cut = $('sc_cut') && $('sc_cut').checked;
    const rec = await put('Accounts', { ID: FID, Person: person, Kind: kind, Name: name, OpenDate: date, Amount: amt, Rate: rate, Years: yrs, Payout: kind === 'TD' ? $('sc_payout').value : 'Maturity', Link: link });
    const oe = D.entries.find(e => e.Scheme === rec.ID && e.Type === 'Open');
    if (oe) await put('Entries', { ID: oe.ID, Date: date, Amount: amt, Account: link });
    else if (cut) await put('Entries', { Date: date, Account: link, Type: 'Open', Amount: amt, Scheme: rec.ID, Dest: '', Note: '' });
    closeModal(); render(); toast('Save ho gaya');
  } catch (e) { b.disabled = false; b.textContent = 'Save'; showErr(e.message || String(e)); }
}
function delScheme(id) {
  if (D.entries.some(e => e.Scheme === id && e.Type !== 'Open')) { closeModal(); return toast('Is scheme me interest/maturity ki entries hain, delete nahi ho sakta'); }
  askDelete('Accounts', id, 'Ye scheme delete karein?');
}

/* ---------- jama / nikasi / koi bhi entry ---------- */
function openEntry(id, type, acc) {
  const e = id ? byId(D.entries, id) : null;
  if (!e && !savAccounts().length) { closeModal(); return toast('Pehle savings account jodo'); }
  const cur = byId(D.accounts, S.acc);
  EF = e ? { ID: e.ID, Type: e.Type, Account: e.Account, Date: String(e.Date).slice(0, 10), Amount: e.Amount, Dest: e.Dest, Note: e.Note, Scheme: e.Scheme } :
    { Type: type || 'Jama', Account: acc || (cur && cur.Kind === 'Savings' ? cur.ID : savAccounts()[0].ID), Date: today(), Amount: '', Dest: '', Note: '', Scheme: '' };
  drawEntry();
}
function readEF() {
  if (!$('e_amt')) return;
  EF.Date = $('e_date').value || EF.Date; EF.Amount = $('e_amt').value; EF.Account = $('e_acc').value; EF.Note = $('e_note').value;
  if ($('e_dest')) EF.Dest = $('e_dest').value;
}
function setEType(t) { readEF(); EF.Type = t; drawEntry(); }
function destSelect(sel) {
  const l = destOptions(); if (sel && l.indexOf(sel) < 0) l.push(sel);
  return '<select id="e_dest"><option value="">Bataya nahi</option>' + opts(l, sel) + '</select>';
}
function drawEntry() {
  const t = EF.Type, free = !EF.ID && (t === 'Jama' || t === 'Nikasi');
  let h = '<h3>' + (EF.ID ? 'Entry badlo' : esc(TLABEL[t] || t)) + '</h3>';
  if (free) h += '<div class="seg seg2">' + ['Jama', 'Nikasi'].map(x => '<button class="' + (x === t ? 'on ' + (x === 'Jama' ? 'Income' : 'Expense') : '') + '" onclick="setEType(\'' + x + '\')">' + TLABEL[x] + '</button>').join('') + '</div>';
  else h += '<div class="hint">Type: ' + esc(TLABEL[t] || t) + '</div>';
  h += fld('Savings account', '<select id="e_acc">' + optsKV(savAccounts().map(a => [a.ID, accLabel(a)]), EF.Account) + '</select>');
  h += fld('Date', '<input type="date" id="e_date" value="' + esc(EF.Date) + '">');
  h += fld('Rakam (₹)' + (t === 'Adjust' ? ' (+ ya -)' : ''), '<input type="number" inputmode="decimal" step="0.01" id="e_amt" placeholder="0" value="' + esc(EF.Amount) + '">');
  if (t === 'Nikasi') h += fld('Kahan gaya / kisko diya', destSelect(EF.Dest)) + '<div class="hint">Naya option Nikasi tab me "Nikasi ke options badlo" se jodo.</div>';
  h += fld('Note', '<input type="text" id="e_note" maxlength="120" value="' + esc(EF.Note) + '">');
  h += '<div id="err" class="err"></div><button class="btn" id="sv" onclick="saveEntry()">Save</button>';
  if (EF.ID) h += '<button class="btn ghost" onclick="askDelete(\'Entries\',\'' + EF.ID + '\',\'Ye entry delete karein?\')">Delete</button>';
  modal(h);
}
function saveEntry() {
  readEF();
  const amt = num(EF.Amount);
  if (EF.Type === 'Adjust' ? amt === 0 : amt <= 0) return showErr('Sahi rakam daalo');
  if (!EF.Account) return showErr('Savings account chuno');
  send('Entries', { ID: EF.ID, Date: EF.Date, Account: EF.Account, Type: EF.Type, Amount: amt, Scheme: EF.Scheme || '', Dest: EF.Type === 'Nikasi' ? EF.Dest : '', Note: (EF.Note || '').trim() });
}

/* ---------- "Aa gaya": interest / maturity (principal aur interest ki alag alag entry) / samay se pehle band ---------- */
function openSchemeEntry(sid, type) {
  const s = byId(D.accounts, sid), i = schemeInfo(s), nx = i.next;
  if (!type) { if (!nx) return toast('Is scheme me ab koi paisa baaki nahi'); type = nx.type; }
  EF = { Scheme: sid, Type: type, Account: s.Link || '', Date: (type !== 'Premature' && nx && nx.date <= today()) ? nx.date : today(),
    Amount: type === 'Interest' && nx ? nx.int : '', Int: type === 'Maturity' && nx ? nx.int : '', Prin: i.P,
    Dest: '', Note: '', wd: type !== 'Premature', wdp: false };
  drawSchemeEntry();
}
function readSE() {
  EF.Date = $('e_date').value || EF.Date; EF.Account = $('e_acc').value; EF.Note = $('e_note').value; EF.wd = $('e_wd').checked;
  if ($('e_wdp')) EF.wdp = $('e_wdp').checked;
  if ($('e_amt')) EF.Amount = $('e_amt').value;
  if ($('e_int')) EF.Int = $('e_int').value;
  if ($('e_prin')) EF.Prin = $('e_prin').value;
  if ($('e_dest')) EF.Dest = $('e_dest').value;
}
function toggleWd() { $('e_destw').style.display = ($('e_wd').checked || ($('e_wdp') && $('e_wdp').checked)) ? 'block' : 'none'; }
function drawSchemeEntry() {
  const s = byId(D.accounts, EF.Scheme), t = EF.Type, two = t !== 'Interest', showD = EF.wd || EF.wdp;
  let h = '<h3>' + (t === 'Interest' ? 'Interest aaya' : t === 'Premature' ? 'Samay se pehle band' : 'Maturity: principal aur interest') + '</h3><div class="hint">' + esc(personName(s.Person)) + ' | ' + s.Kind + ' ' + esc(s.Name) + '</div>';
  h += fld('Savings account me aaya', '<select id="e_acc">' + optsKV(savAccounts().map(a => [a.ID, accLabel(a)]), EF.Account) + '</select>');
  h += fld('Date', '<input type="date" id="e_date" value="' + esc(EF.Date) + '">');
  if (!two) {
    h += fld('Interest kitna aaya (₹)', '<input type="number" inputmode="decimal" step="0.01" id="e_amt" value="' + esc(EF.Amount) + '"><div class="hint">Ye andaaza hai. Post office se jo asli aaya wo daalo.</div>');
    h += '<label class="chk"><input type="checkbox" id="e_wd" onchange="toggleWd()"' + (EF.wd ? ' checked' : '') + '>Usi din nikaal liya</label>';
  } else {
    h += fld('Interest (₹)', '<input type="number" inputmode="decimal" step="0.01" id="e_int" value="' + esc(EF.Int) + '"><div class="hint">' + (t === 'Premature' ? 'Jo interest mila wo daalo, na mila ho to khali chhodo.' : 'Ye andaaza hai. Post office se jo asli aaya wo daalo.') + '</div>');
    h += fld('Principal wapas (₹)', '<input type="number" inputmode="decimal" step="0.01" id="e_prin" value="' + esc(EF.Prin) + '"><div class="hint">Jama rakam jo wapas aayi. Principal aur interest ki alag alag entry banegi. Principal aane par scheme band ho jayegi.</div>');
    h += '<label class="chk"><input type="checkbox" id="e_wd" onchange="toggleWd()"' + (EF.wd ? ' checked' : '') + '>Interest usi din nikaal liya</label>';
    h += '<label class="chk"><input type="checkbox" id="e_wdp" onchange="toggleWd()"' + (EF.wdp ? ' checked' : '') + '>Principal bhi usi din nikaal liya</label>';
  }
  h += '<div id="e_destw" style="display:' + (showD ? 'block' : 'none') + '">' + fld('Kahan gaya / kisko diya', destSelect(EF.Dest)) + '</div>';
  h += fld('Note', '<input type="text" id="e_note" maxlength="120" value="' + esc(EF.Note) + '">');
  h += '<div id="err" class="err"></div><button class="btn" id="sv" onclick="saveSchemeEntry()">Save</button>';
  modal(h);
}
async function saveSchemeEntry() {
  readSE();
  const s = byId(D.accounts, EF.Scheme), t = EF.Type, two = t !== 'Interest';
  if (!EF.Account) return showErr('Savings account chuno');
  const note = [t === 'Premature' ? 'Samay se pehle band' : '', (EF.Note || '').trim()].filter(Boolean).join(' | ');
  const mk = (type, amt) => ({ Date: EF.Date, Account: EF.Account, Type: type, Amount: amt, Scheme: EF.Scheme, Dest: '', Note: note });
  const list = [], wd = [];
  if (!two) {
    const a = num(EF.Amount); if (a <= 0) return showErr('Sahi rakam daalo');
    list.push(mk('Interest', a)); if (EF.wd) wd.push(['Interest', a]);
  } else {
    const it = num(EF.Int), pr = num(EF.Prin);
    if (pr <= 0) return showErr('Principal wapas ki rakam daalo');
    if (it < 0) return showErr('Interest sahi daalo');
    if (it > 0) { list.push(mk('Interest', it)); if (EF.wd) wd.push(['Interest', it]); }
    list.push(mk('Principal', pr)); if (EF.wdp) wd.push(['Principal', pr]);
  }
  const b = $('sv'); b.disabled = true; b.textContent = 'Saving...';
  try {
    for (const e of list) await put('Entries', e);
    for (const w of wd) await put('Entries', { Date: EF.Date, Account: EF.Account, Type: 'Nikasi', Amount: w[1], Scheme: '', Dest: EF.Dest, Note: 'Nikala: ' + w[0] + ' (' + s.Kind + ' ' + s.Name + ')' });
    closeModal(); render(); toast('Save ho gaya');
  } catch (e) { b.disabled = false; b.textContent = 'Save'; showErr(e.message || String(e)); }
}

/* ---------- passbook balance milao ---------- */
function openMatch(id) {
  FID = id; const a = byId(D.accounts, id);
  modal('<h3>Passbook balance milao</h3><div class="hint">' + esc(accLabel(a)) + '</div>' +
    '<div class="card"><div class="lbl" style="margin-top:0">App ke hisaab se balance</div><div class="big">' + inr(savBal(id)) + '</div></div>' +
    fld('Passbook ya post office app me balance (₹)', '<input type="number" inputmode="decimal" step="0.01" id="m_bal" oninput="matchDiff()">') +
    '<div id="m_diff" class="sub"></div><div id="err" class="err"></div><button class="btn" id="sv" onclick="saveMatch()">Adjustment banao</button>');
}
function matchDiff() {
  const v = $('m_bal').value; if (v === '') { $('m_diff').textContent = ''; return; }
  const d = round2(num(v) - savBal(FID));
  $('m_diff').textContent = d === 0 ? 'Balance bilkul barabar hai' : 'Fark: ' + inr(d) + (d > 0 ? ' (app me kam hai)' : ' (app me zyada hai)');
}
function saveMatch() {
  const v = $('m_bal').value; if (v === '') return showErr('Passbook balance daalo');
  const d = round2(num(v) - savBal(FID));
  if (d === 0) { closeModal(); return toast('Balance pehle se barabar hai'); }
  send('Entries', { Date: today(), Account: FID, Type: 'Adjust', Amount: d, Scheme: '', Dest: '', Note: 'Passbook balance ' + inr(num(v)) + ' se milaya' });
}

/* ---------- nikasi ke options (Heads) ---------- */
function openHeads() {
  modal('<h3>Nikasi ke options</h3><div class="hint">Nikasi me "kahan gaya" chunne ke options. Parivar ke naam apne aap judte hain.</div>' +
    D.heads.map(h => '<div class="row hrow"><span>' + esc(h.Name) + '</span><button class="tag" style="border:0;color:var(--exp)" onclick="delHead(\'' + h.ID + '\')">Remove</button></div>').join('') +
    fld('Naya option', '<input type="text" id="h_name" maxlength="30">') +
    '<div id="err" class="err"></div><button class="btn" onclick="saveHead()">Jodo</button><button class="btn add" onclick="closeModal()">Band karo</button>');
}
async function saveHead() {
  const name = $('h_name').value.trim();
  if (!name) return showErr('Naam likho');
  if (D.heads.some(h => String(h.Name).toLowerCase() === name.toLowerCase())) return showErr('Ye option pehle se hai');
  await saveLocal('Heads', { Name: name }); openHeads(); render();
}
async function delHead(id) { await deleteLocal('Heads', id); openHeads(); render(); }

/* ---------- settings ---------- */
function openSettings() {
  const c = cfg(), last = Number(localStorage.getItem(LS_LAST)) || 0;
  modal('<h3>Settings</h3><div class="hint">App version: ' + APP_VER + ' | Status: ' + esc(statusText()) + (lastErr ? ' (' + esc(lastErr) + ')' : '') + '</div>' +
    fld('Sync URL (Apps Script Web app URL)', '<input type="url" id="s_url" value="' + esc(c.url) + '" autocapitalize="off" autocomplete="off">') +
    fld('Secret key', '<input type="password" id="s_key" value="' + esc(c.key) + '" autocomplete="off">') +
    '<div class="hint">Aakhri sync: ' + (last ? new Date(last).toLocaleString('en-IN') : 'kabhi nahi') + ' | Pending: ' + pendingCount() + '</div>' +
    '<div id="err" class="err"></div><button class="btn" id="sv" onclick="saveSettings()">Save aur abhi sync karo</button>' +
    lockSettingsHtml() + '<button class="btn add" onclick="openPinMenu()">App lock (PIN): ' + (pinSet() ? 'chalu' : 'band') + '</button>' +
    '<button class="btn add" onclick="exportBackup()">Backup file download karo</button>');
}
async function saveSettings() {
  const url = $('s_url').value.trim(), key = $('s_key').value.trim();
  if (url.indexOf('https://script.google.com/') !== 0) return showErr('Poora Web app URL daalo (https://script.google.com/ se shuru)');
  if (key.length < 20) return showErr('Secret key daalo');
  localStorage.setItem(LS_URL, url); localStorage.setItem(LS_KEY, key);
  const b = $('sv'); b.disabled = true; b.textContent = 'Syncing...';
  await syncNow(true);
  if (lastErr) { b.disabled = false; b.textContent = 'Save aur abhi sync karo'; return showErr(lastErr); }
  closeModal(); render(); toast('Sync ho gaya');
}

/* ---------- start ---------- */
(async function boot() {
  buildNav();
  history.replaceState({ tab: 'home', person: '', acc: '', d: 0 }, '');
  try { DB = await openDB(); await loadAll(); }
  catch (e) { $('view').innerHTML = '<div class="empty">Storage error: ' + esc(e.message || e) + '</div>'; return; }
  render(); updateStatus();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  syncNow(false);
})();
