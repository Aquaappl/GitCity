// What high taxes and a bad life cost, beside the sliders that make them
BOOK_PARTS.push(() => { if(free()) return []; const a = 1-taxedHere(S.tax.home), b = 1-fills(), out = []; if(a>.004) out.push(row_(say("el_tax"),nf(a*100)+"%",a>.1?"bad":"")); if(b>.01) out.push(row_(say("el_empty"),nf(b*100)+"%","bad")); return out; });
