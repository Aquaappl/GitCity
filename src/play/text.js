// ───────── Words of the game ─────────
// One row a text, in the order of LANGS: en ja zh zh-Hant ko es fr de pt. A row that is still short falls back to English
const WORDS = {
  title:["Build a town","街をつくる"],
  back:["Back to my town","元の街へ"],
  road:["Roads","道路"], doze:["Remove","撤去"], view:["Look","見る"],
  k_path:["Footpath","歩道"], k_lane:["Lane","路地"], k_street:["Street","生活道路"], k_oneway:["One-way street","一方通行"], k_avenue:["Avenue","大通り"],
  straight:["Straight","直線"], curved:["Curve","曲線"], level:["Height","高さ"], ground_:["Ground","地面"], high:["Raised {m} m","高架 {m} m"],
  tipStart:["Choose where the road starts","道の始点を選んでください"], tipBend:["Choose which way it bends","曲がる方向を選んでください"], tipEnd:["Choose where it ends","終点を選んでください"], tipDoze:["Choose what to remove","撤去するものを選んでください"],
  build:["Build","建設"], cancel:["Cancel","やめる"], undo:["Undo","元に戻す"], m:["{n} m","{n} m"], grade:["slope {n}%","勾配 {n}%"], joins:["{n} junctions","交差点 {n}"],
  e_short:["Too short","短すぎます"], e_edge:["Outside the building land","建設できる範囲の外です"], e_bend:["The bend is too tight","曲がりがきつすぎます"], e_water:["Cannot end in water. Put the end on the far bank","水の中では終われません。対岸まで延ばしてください"],
  e_steep:["Too steep ({g}%). Start further away","勾配が急すぎます({g}%)。始点をもっと離してください"], e_deep:["Too deep below the ground","地面を深く掘りすぎます"], e_close:["Too close to a junction","交差点に近すぎます"], e_clear:["Not enough height between the roads. Raise it to {h} m","道路どうしの高さが足りません。{h} m まで上げてください"],
  e_angle:["Meets the other road at too sharp an angle","交わる角度が鋭すぎます"], e_beside:["Too close beside another road","隣の道路に近すぎます"], e_arms:["Too many roads meet here","ここに集まる道路が多すぎます"], e_lock:["This road belongs to the region","この道は地域の管理です"], e_money:["Not enough money: {c} needed","資金が足りません(必要額 {c})"], e_gone:["It is no longer there","もうありません"], e_none:["Nothing to remove here","ここには撤去するものがありません"],
  pause:["Pause","停止"], speed:["Speed {n}","速さ {n}"], home:["Whole town","街全体を見る"], freeMode:["Free building","自由建設"]
};
const say = (k,v) => { const r = WORDS[k]; let s = r?r[Object.keys(LANGS).indexOf(lang)]??r[0]:k; for(const q in v) s = s.replaceAll(`{${q}}`,v[q]); return s; };
const nf = (n,d=0) => n.toLocaleString(lang,{maximumFractionDigits:d,minimumFractionDigits:d}), cash = n => (n<0?"−":"")+"$"+nf(abs(rint(n)));
const METRES = 3;                         // of one unit
