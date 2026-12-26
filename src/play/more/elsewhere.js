// ───────── People and firms could also be somewhere else ─────────
// The region around lives with nine percent. What a town takes above that is paid by ever fewer: who earns well moves the books, or the house, across the border. So the highest tax is not the richest town
const taxedHere = t => 1-.0024*max(0,t-9)**2;
onGain("wages",() => taxedHere(S.tax.home));
// Where people are not happy homes stay empty, however much work there is: how much of all homes finds somebody. With a mood of 46 and more all of them do
const fills = () => free()?1:1-.62*(1-ramp(S.x?.well?.all??62,30,46));
onGain("fill",fills);
// Once a month those go who are too many for that, from the homes where life is worst
function elseMonth(){
  if(free()) return; let n = floor(max(0,D.sum.pop-D.sum.homes*fills())*.3); if(n<1) return; const X = its("well"), L = lived().sort((a,b) => whole(wOf(a))-whole(wOf(b))||a.id-b.id); for(const l of L){ if(n<1) break; const k = min(n,max(1,floor(l.b.r*.2)),l.b.r); leave_(l,k); X.left += k; n -= k; } D.count++;
}
system({k:"elsewhere",fresh:() => ({v:1}),month:elseMonth,mend(d){ delete d.x.elsewhere; }});
