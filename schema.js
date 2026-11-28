/* schema.js - SABSE ZAROORI FILE: saare tables aur unke columns yahin likhe hain.
   NAYA COLUMN jodna ho: us table ki list ke END me naam likho, aur Code.gs ke SHEETS me bhi END me wahi naam.
   (Sheet me header apne aap badh jayega, purana data nahi bigdega.)
   NAYA TABLE jodna ho: yahan + Code.gs ke SHEETS me jodo, aur db.js me DB_VER ka number 1 se badhao.
   'Extra' column khali rakha hai: usme JSON text me koi bhi nayi cheez rakh sakte ho, bina column badle.

   People   : parivar ke sadasya
   Accounts : Kind = Savings / TD / NSC.  Savings: Amount = opening balance.
              TD/NSC: Amount = jama rakam, Rate = %, Years, Payout = Yearly/Maturity, Link = kis Savings se khola
   Entries  : savings account ki har jama/nikasi. Account = savings ka ID, Scheme = TD/NSC ka ID (agar jud-a ho)
   Heads    : nikasi ke "kahan gaya" options (Ghar kharch, Apne paas...) */
const SCHEMA = {
  People:   ['ID', 'Name', 'Phone', 'Note', 'Extra'],
  Accounts: ['ID', 'Person', 'Kind', 'Name', 'OpenDate', 'Amount', 'Rate', 'Years', 'Payout', 'Link', 'Extra'],
  Entries:  ['ID', 'Date', 'Account', 'Type', 'Amount', 'Scheme', 'Dest', 'Note', 'Extra'],
  Heads:    ['ID', 'Name']
};
