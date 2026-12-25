# GitCity

A 3D town in the browser, with a look like Cities: Skylines, that grows with the owner's GitHub commits. It runs on GitHub Pages.

## What we want

- Growth follows the number of commits, not dates. How far a town has grown is fixed by the commits; where and what gets built is random.
- Realistic buildings, trees, roads, terrain and freeways. Many different kinds of buildings. Nothing toy-like, no simple shapes such as circles as town plans.
- Many towns: original ones, famous cities with their real roads, terrain and landmarks, the past, the future, the Moon and Mars.
- Every town has a difficulty (past easy, later eras and bigger cities harder), so slow and very active people both have fun.
- Commit streaks bring trains. A few days without commits bring bad weather up to a thunderstorm. A week or a month without commits brings a realistic disaster that fits the place and sets the town back.
- Fine steps of daylight, well-made weather and seasons.
- English is the default language of the repository and the files; the page also supports other major languages.
- Updates come as pull requests.

## How it works

The README explains the rules and lists every file. This is how the parts hand over to each other:

1. `build.mjs` joins `src/` in a fixed order into one module script. All files share one scope: no imports between them, no two top-level names alike. A new file must be added to the list in `build.mjs`.
2. `load()` in `main.js` reads `data.json`, or makes up a sample history. `tally()` replays it into `progress = {g, debt, loss}`: `g` counts commits, a break moves part of `g` to `debt`, and commits count double while there is debt.
3. `target()` turns progress into a growth step: `CAP * (commits / NEED[difficulty]) ^ 0.8`. `CAP` is the number of steps the town has.
4. `makeWorldSoon()` in `world.js` lays out the whole town in advance: terrain, `network()` for the roads, lots along the roads, and `events`, the ordered list of steps. Each step is a new building or a bigger one on a lot. Every random choice uses `rnd(id, k)`, so a seed always gives the same town.
5. `rebuild(N)` in `buildings.js` draws the town at step `N`. For each lot it picks an entry of `TYPES` by size, level, place and weight, and the entry adds instanced boxes, roofs, posts and trees. It runs again for every step of the growth animation, so entries must be cheap.
6. `status()` in `main.js` sets weather, trains and disaster from the streak and the idle days. `sky.js` draws them, and `ruins()` puts rubble, fire and smoke on the lots that were lost.
7. `step()` draws one picture: camera, weather, light, traffic, then the effects in `post`. A car crosses a junction on a *way* (`junctions.js`), a short road of its own that it may only enter when no car on a crossing way is in front of it; `tools/check/traffic.mjs` counts contacts. The graphics level drops by itself on slow devices.

## The town building game

`src/play/` is a game of its own inside the page: draw roads, build a town. Opening it changes nothing in the town that grows with the commits, and nothing of it runs before it is opened. `build.mjs` puts its files into one closure, `playGame()`; `loop()` in `main.js` hands every picture to it while it is open.

- `core`, `map`, `nature` (wild trees, weather), `roads`, `streets` (changing roads that are there), `lots` (plots, uses, the buildings of a use), `place` (buildings set by hand), `things` (plants, furniture, grounds), `land` (shaping the ground), `plans` (pieces of town to build again), `supply` (power, water, sewage), `sim` (people, work, money), `move` (cars), `walk` (people on foot), `crossings` (junctions set by the player, roundabouts), `transit` (buses), `care` (refuse, fire, ambulances, schools, parks), `environ` (noise, air, land value, districts, rebuilding, loans, the chronicle) and `check` (is a saved town sound?) are the rules. They use no picture and no page, so Node can play (`tools/check/play.mjs`, `play.test.mjs`). `S` is the saved state, `D` what is worked out from it.
- Every order has a plan (`planRoad`) that the preview shows and that building runs through again. An order that fails changes nothing.
- Time runs in fixed ticks. Chance in the rules comes from `rand()`, whose state is saved; `hash()` is for looks only.
- Undo puts back what an order changed, also after the clock has moved on: see `order()` and `undo()`. A new kind of saved thing that orders change belongs into `KEEP` there. What the player sets beside that belongs into `MINE` (a system names it with `own:[…]`) or, for a building, `MINE_B`; an order that cannot be put back later answers `final:true`. Every command needs its line in `tools/check/undo.test.mjs`, where a missing one fails.
- Every change to `S` from the page goes through `order()` or says `changed()`, or a town may be left unsaved.
- Traffic must never lock up. `crowd()` says how many people one car stands for; run `play.test.mjs` after any change to `move.js`, it contains towns that did lock up once. Whoever has waited longest at a junction (`eldest()`) gives way to nobody; there may be only one such car, or two wait for each other.
- `GEAR` in `supply.js` says what a building of the catalogue does. Buildings only the game has are drawn in `own.js` with the landmark kit. `maps.js` colours the town by a map and lists what is wrong.
- `traffic.js` holds what is seen of it: following somebody, the panel of a junction, traffic maps, the tool for bus lines. Give a text of the game a name no other text has; a test looks for doubles.
- `adopt.js` makes a town for the game out of the one on the page. It only reads that one. Its land is saved with the town (`S.own`), because the generator of GitCity may change. `whatif.js` runs a packed town beside the open one; the result must be exactly what playing it would give. `album.js` keeps pictures in the browser, never in an exported file.
- `rail.js` has the rules of the railway, `trains.js` what is seen of it. Track is a kind of road with nodes of its own: `railNode()` and road nodes never mix. A station is a stop of `S.stops`, so riders use the rules of buses. A train keeps platforms and points for itself in `hold`; run the railway tests after any change there.
- `scenes.js` builds the towns of the tasks by orders, from fixed seeds. A change of the rules changes them too: play each task again after touching money, traffic or supply. `tasks.js` is their page.
- `labels` holds the tool for plans, the names on the map and the light and weather chosen by the player (`S.opts`, looks only).
- A new piece of furniture is one line in `THINGS` (`things.js`), its shape in `PROP` (`green.js`) and its name `t_…` in `text.js`.
- A new system of the game (health, crime, a market) goes into `src/play/more/` as `NAME.js` (rules), `NAME.words.js` (texts in nine languages) and `NAME.ui.js` (what is seen). `build.mjs` finds the files. `systems.js` says how a system joins the clock, the accounts, the save and the panels. What it saves lies in `S.x[NAME]`.
- `more/wellbeing` keeps body and mind of the people in every home. `feel(l)` lists the causes with what was measured; another system adds its own with `FEELS.push((l,add) => add("m",key,points,seen,unit))` and texts `wl_key`, `vo_key`, `vg_key`. Weights are tried out on several seeds: run `wellbeing.test.mjs` after any change, no town may sit at 0 or 100.
- `more/firms` knows what every firm has in store, buys, sells and owes. Goods exist once: on a shelf, in a lorry (`c.n` is amount × 10 + kind) or in an order that has not set out; `firms.test.mjs` counts them every hour. `standOf(l)` names what holds a firm back. A new product needs a kind, a price and somebody who makes and somebody who wants it.
- `more/services` has the money of public services, extensions and districts of stations. What a station can do is always asked with `capOf(l,"vans")`, never read from `CARE`; a system adds to it with `CAPS`. An extension is a building of the use `annex` with `l.of` = its station: no road, no staff, no supply of its own.
- `more/lines` adds timetables, depots, the fare and trams to `transit`. A tram is a bus with `tram` set: it asks `route(a,b,salt,"tram")`, which knows only roads with `tram` in `ROADS`. How many vehicles are out now is `carsNow(l)`, never `l.n`. `PAVE`, `FURNISH`, `LIVELY` and `MOVES_OF` let a system draw on roads, beside them and among the traffic.
- `more/under` runs metro and ferries by the clock (`beat`, every five ticks). Their stops have `of` and belong to a building; walking, waiting, changing and fares are those of `transit`. `waterWay(a,b)` finds the way of a boat. `SITE[name]` says what a building needs around it.
- `more/wheels`: a cyclist is a walker with `bike`, on the same ways and three times as fast; `ROADS` with `cycle` attract more of them. A taxi is a van of its office with `fare` = [from, to, people, errand, tick]. `WHEELS` takes further ways to get about: each is asked with (from, to, people, errand, time by car) and answers whether it took them; `arrived()` is the one place where a journey ends.
- `more/watch` has crime and the police. `riskOf(l)` is how often something happens at a plot in a month, `fearAt(l)` how much people there notice. A new kind of call goes into `CALLS`; `ON_THE_WAY[kind]` may give it to a car that is out already.
- `more/studies` gives the young a place at an upper or trade school and at the university. A kind of station that is paid from the money of another service stands in `PAID`. Journeys of a system are added with `TRIPS`.
- Buildings of the game (`own.js`): greenery is planted with `bush_` and `tree_`, never as a round shape.
- `more/parking` gives the cars that stand in town a place every two hours: own ground, bays at the kerb, car parks. A car may end its way at a car park (`c.goal` is where its people go, `c.src` where they came from), so listeners of the event `trip` never look at the car itself.
- `more/freight`: goods yards at the track, harbours at deep water, further roads out. What a yard holds is in `l.b.fr` and belongs to nobody in town yet; `GATE` is how `firms` asks it for goods and gives it what leaves. A yard makes its own line (`freight`), its trains carry `cargo`. Ships run by the clock along `seaWay(l)`. `TRAINS_OF` and `YARDS_OF` let a system draw its own trains and stations.
- `more/wear`: `e.wr` is how worn a road is. `D.slowed` has the factors of speed on single roads (worn, a site, an accident); set it to null after a change, `SLOW.now()` works it out. `dangerOf(e)` says how likely accidents are and why. `ROAD_ROWS` adds rows to the panel of a road. Lists kept in `D` must follow from the town alone, never from the moment somebody asked first: a saved town has to go on exactly as an open one.
- `catalog` offers everything in `TYPES` and every landmark with a site. A new building appears there by itself; its names go into `names.js`: Japanese for all, the other languages for those of today. The name is the key in saved towns: do not rename.
- `view` draws the land in blocks and makes only the changed ones again; `life` draws what moves from the places the rules give; `wheels` holds the shapes of cars, lorries and buses, built from cross sections (`Hull`), `folk` the people; `ui` has the tools and the panels, `text` the words in English and Japanese, `lang` in the other languages. A new text needs all nine; a test compares keys and `{places}`. Words that change with one of a thing stand in `SINGLE`.
- `save` keeps towns in IndexedDB `gitcity-play`, three copies each. Everything read from there or from a file passes `verify()` first. What is written is settled when `save_()` is called, and it passes `verify()` as well before it may replace a good copy. An order is all or nothing: if it fails, `order()` puts the town back as it was. `ROOM` in `check` is what orders may fill, `LIMIT` and three times `ROOM` what is still opened. Nothing gives up the open town except through `instead()` or `parting()` in `exit`: if it cannot be saved, the player decides. If the saved form changes, raise the version and add a step to `STEPS`, so that older towns still open.
- It opens with the button at the top, `?play` in the address, or `town.play({map:"river",seed:1})` in the console.

## How to change it

- **Building:** add to the list of an era in `src/eras/`: `{n: name, s: lot sizes "S", "N", "L", v: [from level, to level], p: weight or (lot, town) => weight, f: h => {...}}`. `h` has the lot size, stable random numbers `h.r(i)` and the drawing functions defined in `buildLot()`. The street is at +z. `park: true` marks open spaces such as squares and gardens. Every size and level a town can reach needs several choices.
- **Wall:** `FACADE.push({id, cw, fh, glsl})` adds a facade style, drawn per pixel by the wall material in `render.js`. Ids must be unique across all files. `dp` says how deep its windows lie in the wall. `facade()` in `render.js` is asked twice from near, so its code must depend on the place it is given, not on the pixel. Ids 140 to 145 are parts: railing, glass railing, fruit crate, container, hedge, wooden case.
- **Gardens and small things:** `src/play/dress.js` looks for free ground on a plot after its building stands and puts fences, shrubs, bins, benches, boards there. They belong to the near picture only (`V.near`), change no rule and are chosen by `look`.
- **Lights:** `aS.x` of a wall is its seed plus a hundred times what `lightsOf()` in `view.js` says: 0 nothing special, 1 no power, 2 to 10 the share of the house that is lived in, in eighths. The shader gives every flat its own evening from `uHour`.
- **Looking at buildings:** `tools/look/lineup.js` puts every building of the game in rows, the same way each time, for pictures from the front, the back, above and the pavement.
- **Freeway of a real city:** its line may stop anywhere in the town. `freeway-ends.js` builds the end after the town is laid out, so lots and streets stay the same. `tools/check/freeways.mjs` checks every end.
- **Town:** add an entry to `CITY` with roads, side streets, water, hills, centres, landmarks, climate and disasters. Give it a difficulty in `cityMeta` and a place in `GROUPS` (`main.js`), and a name in all languages in `i18n.js`.
- **Real city:** make its data with `tools/geo/` first. Keep the OpenStreetMap credit.
- **Landmark:** add a function to `M` that draws with the `Kit` from `landmarks-1.js`, and list it in the `marks` of its town as `[order, "English|日本語", x, z, clear radius, function, rotation]`. The higher the order (0 to about 1,600), the later it is built. `world.js` makes room for it afterwards without changing the layout: houses on its ground go when it opens, side streets end before it, and it may step aside a little for a main road. Radius 0 is for bridges and walls that meet the streets; `towns.js` lists the options for special cases.
- **Rules:** the numbers are at the top of `settings.js`. Keep the tables in both READMEs in step with them.

## How to check it

- Run `node tools/check/check.mjs` (build, syntax of the joined module, translations, facade ids) and `node --test tools/check/rules.test.mjs tools/check/load.test.mjs tools/check/visit.test.mjs` (growth rules on fixed histories, good and broken data files, what a visit leaves behind). Every pull request runs both. `tools/check/towns.mjs` lays out and draws all towns without a browser; it takes minutes and is started by hand from the Actions page.
- Run `node build.mjs` and open `dist/index.html`. The settings panel previews weather, seasons, streaks, long breaks and extra commits.
- In the browser console, `town.openCity("edo", 7, 0)` opens a town with a seed, `town.at(0.5)` shows it at a stage from 0 to 1, and `town.setHour(18)` changes the time of day.
- Look at the result at street level and from above, early and fully grown, by day and by night, with more than one seed.
- `tools/check/layout.mjs` also runs on every pull request: the layout of every town (lots, order of building, landmarks' steps, streets) has to stay as it is in `layouts.json`, because people have grown towns on it. `tools/check/landmarks.mjs` runs beside it: a landmark takes the houses on its ground (`l.until`), and nothing may count, outline or ruin a house that does not stand (`stands`).
