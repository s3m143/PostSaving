/* calc.js - saara hisaab yahin hai (screens sirf dikhate hain).
   Koi bhi nayi ganit/rule badalna ho to yahin badlo. */
const IN_T = ['Jama', 'Interest', 'Maturity', 'Premature'], OUT_T = ['Nikasi', 'Open'];
const TLABEL = { Jama: 'Paisa jama', Nikasi: 'Paisa nikala', Open: 'Scheme kholi', Interest: 'Interest aaya', Maturity: 'Maturity ka paisa aaya', Premature: 'Samay se pehle band kiya', Adjust: 'Passbook se milaan' };
const TD_YEARS = [1, 2, 3, 5];

// savings balance par asar. Adjust me Amount +/- dono ho sakta hai
function eff(e) {
  const a = num(e.Amount);
  if (IN_T.indexOf(e.Type) >= 0) return a;
  if (OUT_T.indexOf(e.Type) >= 0) return -a;
  return e.Type === 'Adjust' ? a : 0;
}

const savAccounts = () => D.accounts.filter(a => a.Kind === 'Savings');
const schemeList = () => D.accounts.filter(a => a.Kind !== 'Savings');
const personName = id => { const p = byId(D.people, id); return p ? p.Name : '?'; };
const accLabel = a => personName(a.Person) + ' - ' + a.Name;

function savBal(id) {
  const a = byId(D.accounts, id); if (!a) return 0;
  let b = num(a.Amount);
  D.entries.forEach(e => { if (e.Account === id) b += eff(e); });
  return round2(b);
}

// savings account ki entries, nayi upar, har entry ke baad ka balance _bal me
function ledger(id) {
  const a = byId(D.accounts, id); if (!a) return [];
  let b = num(a.Amount);
  const rows = D.entries.map((e, i) => Object.assign({ _i: i }, e)).filter(e => e.Account === id)
    .sort((x, y) => String(x.Date).localeCompare(String(y.Date)) || x._i - y._i);
  rows.forEach(e => { b = round2(b + eff(e)); e._bal = b; });
  return rows.reverse();
}

/* TD/NSC ki poori sthiti (sab kuch entries se nikalta hai, alag se status save nahi hota).
   Interest ka amount ek andaaza hai (TD: quarterly compounding, NSC: saalana). Asli amount aap "Aa gaya" par badal sakte ho. */
function schemeInfo(s) {
  const P = num(s.Amount), r = num(s.Rate), Y = Math.max(1, num(s.Years) || 1), open = String(s.OpenDate).slice(0, 10);
  const yearly = s.Kind === 'TD' && s.Payout === 'Yearly';
  const yInt = round2(P * (Math.pow(1 + r / 400, 4) - 1));
  const growth = round2(s.Kind === 'NSC' ? P * Math.pow(1 + r / 100, Y) : P * Math.pow(1 + r / 400, 4 * Y));
  const ev = [];
  if (yearly) {
    for (let k = 1; k <= Y; k++) ev.push({ date: addYears(open, k), type: k < Y ? 'Interest' : 'Maturity', est: k < Y ? yInt : round2(P + yInt) });
  } else ev.push({ date: addYears(open, Y), type: 'Maturity', est: growth });
  const ents = D.entries.filter(e => e.Scheme === s.ID);
  const closed = ents.some(e => e.Type === 'Maturity' || e.Type === 'Premature');
  const done = ents.filter(e => e.Type === 'Interest' || e.Type === 'Maturity').length;
  let received = 0;
  ents.forEach(e => { if (IN_T.indexOf(e.Type) >= 0) received += num(e.Amount); });
  return {
    P: P, r: r, Y: Y, open: open, yearly: yearly, yInt: yInt, ev: ev, ents: ents, closed: closed, done: done,
    matDate: addYears(open, Y), matValue: yearly ? round2(P + yInt) : growth, received: round2(received),
    next: closed ? null : (ev[done] || null)
  };
}

// agle 'days' din me (ya late) aane wale interest / maturity
function dueItems(days) {
  const out = [];
  schemeList().forEach(s => {
    const i = schemeInfo(s);
    if (i.next) { const d = daysTo(i.next.date); if (d <= days) out.push({ s: s, ev: i.next, days: d }); }
  });
  return out.sort((a, b) => a.ev.date.localeCompare(b.ev.date));
}
const dueText = d => d < 0 ? (-d) + ' din late' : d === 0 ? 'Aaj' : d + ' din baaki';

function personTotals(pid) {
  let sav = 0, inv = 0;
  D.accounts.forEach(a => {
    if (a.Person !== pid) return;
    if (a.Kind === 'Savings') sav += savBal(a.ID);
    else if (!schemeInfo(a).closed) inv += num(a.Amount);
  });
  return { sav: round2(sav), inv: round2(inv) };
}

// "kahan gaya" ke options: Heads + parivar ke naam
function destOptions() {
  const l = D.heads.map(h => h.Name);
  D.people.forEach(p => { if (l.indexOf(p.Name) < 0) l.push(p.Name); });
  return l;
}
