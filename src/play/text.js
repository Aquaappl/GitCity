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
  zone:["Zones","区画"], u_low:["Houses","低層住宅"], u_flats:["Flats","集合住宅"], u_towers:["Towers","高層住宅"], u_mixed:["Shops with flats","店舗付き住宅"], u_shops:["Shops","商店"], u_office:["Offices","オフィス"], u_works:["Workshops","工場"], u_depot:["Warehouses","倉庫"], u_none:["Clear","解除"], wholeSide:["Whole side","片側まとめて"],
  tipZone:["Paint along the side of a road","道路沿いをなぞって塗ってください"], tipUnzone:["Paint over empty plots to clear them","空き区画をなぞって解除します"], nPlots:["{n} plots","{n} 区画"], e_noplot:["No room for a plot here. Paint beside a road","ここに区画は取れません。道路のすぐ脇を塗ってください"], e_pinned:["A protected building is in the way","保護した建物があります"],
  people:["{n} residents","住民 {n} 人"], tearDown:["Removes {n} buildings, {p} residents move out","建物 {n} 棟を取り壊し、{p} 人が転出"],
  building_:["Under construction","工事中"], residents:["Residents","住民"], working:["In work","働いている人"], workIn:["… in this town","… この街で"], workOut:["… outside","… 街の外で"], staff:["Staff","従業員"], allWell:["No problems","困りごとはありません"], removeIt:["Remove","撤去する"], close:["Close","閉じる"], length:["Length","長さ"], care:["Upkeep","維持費"], houses:["Buildings","建物"], aMonth:[" / month"," / 月"],
  b_road:["Cut off","道がつながっていません"], h_road:["No road leads from here to the rest of the region.","外の地域へ通じる車道がありません。道をつなげてください。"], b_job:["No work","仕事が見つかりません"], h_job:["Zone workshops, shops or offices within reach.","通える場所に工場・商店・オフィスの区画を作ってください。"], b_staff:["Too few staff","人手が足りません"], h_staff:["Zone more homes within reach.","通える場所に住宅の区画を増やしてください。"],
  a_home:["Homes","住宅の需要"], a_shop:["Shops","商店の需要"], a_work:["Workshops","工場の需要"], a_office:["Offices","オフィスの需要"], needed:["Needed","必要数"], nPeople:["for {n} people","{n} 人分"], nJobs:["{n} jobs","{n} 人の職場"], freePlots:["Empty plots","空き区画"], noPlots:["No empty plots. Zone some along a road.","空き区画がありません。道路沿いに区画を塗ってください。"],
  w_base:["People who want to move here","この地域に住みたい人"], w_openJobs:["Open jobs","求人"], w_idle:["Looking for work","仕事を探す人"], w_freeHomes:["Empty homes","空いている住まい"], w_building:["Being built","建設中"], w_buyers:["Shoppers in town","街の買い物客"], w_passing:["Passing trade","通りがかりの客"], w_haveShops:["Shops there are","今ある店"], w_orders:["Orders from outside and in town","街の内外からの注文"], w_haveWorks:["Workshops there are","今ある工場"], w_firms:["Firms that want to open","開業したい会社"], w_haveOffices:["Offices there are","今あるオフィス"],
  accounts:["Accounts","帳簿"], soFar:["This month","今月"], lastMonth:["Last month","先月"], expected:["A month","ひと月の見込み"], total:["Total","合計"], balance:["Balance","残高"], c_home:["Residents' tax","住民税"], c_trade:["Business tax","事業税"], c_build:["Building and clearing","建設と撤去"], c_roads:["Road upkeep","道路の維持"], c_power:["Power bought","買った電気"], c_water:["Water bought","買った水"], tax_home:["Residents' tax","住民税"], tax_trade:["Business tax","事業税"], population:["Residents","住民"],
  pause:["Pause","停止"], speed:["Speed {n}","速さ {n}"], home:["Whole town","街全体を見る"], freeMode:["Free building","自由建設"]
};
const say = (k,v) => { const r = WORDS[k]; let s = r?r[Object.keys(LANGS).indexOf(lang)]??r[0]:k; for(const q in v) s = s.replaceAll(`{${q}}`,v[q]); return s; };
const nf = (n,d=0) => n.toLocaleString(lang,{maximumFractionDigits:d,minimumFractionDigits:d}), cash = n => (n<0?"−":"")+"$"+nf(abs(rint(n)));
const METRES = 3;                         // of one unit
