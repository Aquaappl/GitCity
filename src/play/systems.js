// ───────── Systems of their own ─────────
// src/play/more/ holds one system a group of files, so that each can be read, tested and left out by itself: NAME.js has the rules (no THREE, no page), NAME.words.js the texts in all languages, NAME.ui.js what is seen. build.mjs finds them; nothing has to be listed.
// A system calls system({k,own,fresh,mend,six,hour,day,month,sum}):
// k: its name and the place of what it saves, S.x[k]; fresh(): that state in a new town or in one from before the system existed; mend(d): sets right what a file says, d is the whole saved town
// count: after every order and every hour, beat: every five ticks
// own: the names in S.x[k] that the player sets, or that an order pays with ("+points" for a sum, see MINE in core.js). Without it such an order can only be taken back in its own moment
// hour, six (every six hours), day (three in the morning), month (midnight, before the books are closed): called with nothing; sum(o): adds its figures to outcome() in whatif.js
const SYS = [], system = o => { SYS.push(o); for(const n of o.own||[]) MINE.push(n[0]==="+"?`+x.${o.k}.${n.slice(1)}`:`x.${o.k}.${n}`); SYS.sort((a,b) => a.k<b.k?-1:1); };
const its = k => { const s = S.x ||= {}; return s[k] ??= SYS.find(q => q.k===k).fresh(); };
// What a system would say of itself that nobody has asked yet
blank = k => SYS.find(q => q.k===k)?.fresh();
const every_ = what => { for(const s of SYS) s[what]?.(); };
// Numbers of the rules that systems may change: GAINS[name] is a list of functions that answer a factor. gain("pay",l) is 1 as long as nobody has something to say
const GAINS = {}, onGain = (name,f) => (GAINS[name] ||= []).push(f), gain = (name,...a) => { let v = 1; for(const f of GAINS[name]||[]) v *= f(...a); return v; };
// The same for sums of money a month: BILLS add lines to monthly(), in cents
const BILLS = [];
// What people feel, see more/wellbeing.js: (l,add,E) => add("m" for the mind or "h" for health,key,points,what was measured,unit). MOVES: (l,q,n) n people go from home l to home q, asked before they are counted there
const FEELS = [], MOVES = [];
// Something about the whole town that many ask for in the same moment: found once for each step of the clock and each change of roads or buildings
const once = (k,f) => { const O = D.once, at = S.tick; if(!O||O.at!==at||O.n!==D.count||O.v!==D.ver||O.l!==S.lots.size||O.env!==D.env) D.once = {at,n:D.count,v:D.ver,l:S.lots.size,env:D.env,m:new Map()}; const M = D.once.m; let v = M.get(k); if(v===undefined) M.set(k,v = f()); return v; };
// The buildings of the town by the name of their kind
const byKind = () => once("kinds",() => { const M = new Map(); for(const l of S.lots.values()) if(l.b) M.has(l.b.k)?M.get(l.b.k).push(l):M.set(l.b.k,[l]); return M; });
// What happens to people of a home, told just before it is counted: (what,home,{n: how many,of: out of how many,…}). Whoever follows somebody asks here whether it was them. Nobody who listens may use rand() or change the town
const FATES = [], fate = (k,l,o) => { for(const f of FATES) f(k,l,o); };
// What makes a town ask for more or less of homes, shops, works, offices: (kind,T) => [[key of the text w_key,people or jobs],…]
const WANTS = [];
// Prices of buildings that systems add, by name, and the service each belongs to
const PRICE_ = {}, CARE_OF = {};
