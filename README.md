# GitCity

A 3D town in your browser that grows with every commit you make on GitHub.

[日本語](README.ja.md)

![Edo at dusk, a medieval town, Tokyo at night and Paris in the morning](docs/preview.jpg)

- **Your commits build it.** How far the town grows is fixed by your commits. Where and what gets built is random, so no two towns are alike. Pull requests, issues and reviews count as well: the page calls all of them contributions, as GitHub does.
- **37 towns.** Ten original towns, 18 real cities with their real main roads, rivers, hills and landmarks, five towns from the past, and four from the future, the Moon and Mars. About 350 kinds of buildings and more than 200 landmarks.
- **A difficulty for every pace.** Each town has a difficulty from 1 to 10. Early towns are finished after a few hundred commits, the biggest cities need 20,000. The page marks the towns that suit your pace.
- **Streaks run trains.** Commit three days in a row and the railway opens; longer streaks add trains and coaches.
- **Breaks have weather.** After a few days without commits clouds gather, then rain, then a thunderstorm.
- **Long breaks have disasters.** After a week a disaster that fits the place strikes: an earthquake in Tokyo, an eruption near Rome, a sandstorm in Dubai. It also depends on the season: no typhoon in January. Part of the town is lost, and it is rebuilt at double speed once you commit again.
- Fifteen phases of daylight, seasons that follow the local climate, and nine languages.
- **Pictures.** Settings → Take a picture hides the controls and saves the view as a large image on your device. *Compare with* puts the same view a month or a year ago beside it, as your commits had built it by then, and *Same place as last time* takes you back to where you took the last picture of this town.

## Build a town yourself

**Build** at the top of the page opens a game of its own. No account is needed, and the town that grows with your commits is not touched.

1. Choose the land and press **Begin**.
2. **Roads:** click where a road starts, then where it ends. New roads join the ones they meet.
3. **Zones:** drag along the side of a road, first for houses, then for workshops and shops. People move in by themselves if there is work and a way to it.
4. **Look:** click a building or a road to see how it is doing and what it is missing.

| | Mouse and keys | Touch |
|---|---|---|
| Move, turn, zoom | Drag, right drag, wheel. Or W A S D, Q E | One finger, two fingers |
| Take back | Ctrl + Z | The arrow at the top |
| Drop a tool | Esc or right click | **Look** |
| Pause, speed | Space, 1 2 3 | The buttons at the top |
| Build without a mouse | Arrow keys lead a cross, Enter clicks | |

The game speaks the nine languages of the page. Buildings of other times and places keep their English names outside Japanese.

**Tasks** in the start menu are towns with a problem: one bridge for everybody, a quarter that was cut off, lorries among homes, a station to build, a village in debt, a blackout, an ambulance that has to go the long way round, homes by the station that few can pay, an evening street, smoke by the harbour, a way to school in the snow. Solve them, or just go on building.

**People** are what everything comes down to. The face in the bar at the top is their mood; press it for what weighs on them most, on a map if you like: the way to work, noise, rent, a doctor too far away, dirt in the water. Unhappy people move, first within the town, then away. Choose *Follow a resident* in the panel of a home to see where life takes one of them.

**Services and supply:** schools up to a university, hospitals, police and fire brigade with their own budgets and districts, power, water and sewage that can fail where the grid is weak or the river is dirty. The river carries what you put into it past everybody downstream. When you choose a building, the places where it fits are shown in green.

**Getting about:** buses, trams, a metro, ferries, taxis, bicycles, trains, car parks. One-way streets, bus lanes, tunnels, turns that are not allowed, streets for people only. *Traffic* shows where time is lost.

**Growing:** the town begins on a few squares of land and buys more. Milestones bring points for what the town should be good at, and five buildings that exist only once. Storms, floods and snow can be switched off in the menu, together with fires and illness.

**Business:** shops live from the people near by, works from what comes in. Fields around a farm and trees around a forestry yard feed the town's own works; what is missing comes from far away, in lorries, and costs more. *Business and goods* in the menu shows where the goods go, what troubles the firms, and the tax for each kind. A firm at a loss for months gives up.

**The town that is on the page can come along.** *Look what comes along* in the start menu makes a copy of it: land, roads, houses and most landmarks. It says beforehand what is left out, such as freeways and the railway. The copy knows nothing of your GitHub name or history, and the original stays as it is. For its first year the region supplies power and water.

**Railway:** lay track, put stations beside straight pieces near a road, choose the stations of a line in order. Track crosses roads on level crossings with gates, or above them. Lead the track to the edge of the land and *Link to the region*: commuters and visitors then come and go by train.

**What if there were a bridge here?** *Menu → What if…* stops the clock and lets you change the town. Then the town with and without the change is run for 3 or 12 months and compared. Going on with the change makes a new saved town.

**Menu → Camera** hides the controls and offers views, time of day, weather and slow camera paths, for pictures and short films.

**Menu → Chronicle** keeps pictures from one fixed place, by hand or every few months, and puts two of them side by side.

Towns are kept in this browser only, with two older copies of each in case one is damaged. Clearing the site data removes them, so use **Menu → Save as a file** for the ones you care about. The file can be opened on another computer.

## Put your own town online

1. Fork or copy this repository to your account. The repository has to be public unless your plan allows GitHub Pages for private ones.
2. Open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Open **Actions → Update the town → Run workflow**.

The town then updates every six hours. To show someone else's town, add a repository variable `CITY_USER` with their user name (**Settings → Secrets and variables → Actions → Variables**).

GitHub pauses scheduled workflows in a public repository after 60 days without activity in it. If that happens, enable the workflow again on the Actions page.

The number behind the town is GitHub's contribution count, the same as in your profile's green calendar. It includes pull requests, issues and reviews. Private contributions count only if you show them on your profile.

## How it works

```
your commits ──> GitHub Actions, every six hours ──> data.json ─┐
src/ ──────────> node build.mjs ─────────────────> index.html ──┴──> GitHub Pages ──> your browser builds the town
```

1. **Collect.** `tools/history.sh` asks GitHub how many contributions you made on each day and writes them to `data.json`: `{"user": "you", "days": [["2026-12-01", 5], ...]}`.
2. **Build the page.** `build.mjs` joins the files in `src/` into one `index.html`. There is no framework. Only three.js is loaded from a CDN.
3. **Count.** The browser goes through your history from the first day. Every commit adds progress, and every break of a week or more takes some away. The result is the share of the town that is built.
4. **Lay out the town.** Terrain and main roads come from the plan of the town. A random seed made from your user name decides the side streets, which lot is built on when, and what stands there. The same seed always gives the same town, and **Grow it differently** picks a new one.
5. **Build.** Every step puts up a building on a new lot or replaces one with a bigger one. Roads open with the first building beside them, and landmarks at fixed points on the way. On your next visit only the new part is built before your eyes.
6. **Bring it to life.** Daylight follows your clock, seasons follow the date and the climate of the place, and traffic follows your commits of the last 30 days.

### Difficulty

| Level | Contributions to finish | Towns |
| --- | --- | --- |
| 1 | 150 | Ancient Egypt, Medieval Town, Wild West |
| 2 | 300 | Alpine Town, Fjord Town, Roman Port, Edo Castle Town |
| 3 | 600 | Valley Town, Tropical Island, Moon Base |
| 4 | 1,000 | Plains City, Mars Colony |
| 5 | 1,700 | Inland City, Harbor City, Desert City, Old River Town |
| 6 | 2,800 | Delta City, Floating City |
| 7 | 4,500 | Sydney, Cairo, Rome, Barcelona, Rio de Janeiro |
| 8 | 7,500 | Osaka, Singapore, Paris, Los Angeles, San Francisco |
| 9 | 12,000 | Seoul, Hong Kong, Dubai, London, Chicago, Future City |
| 10 | 20,000 | Tokyo, Shanghai, New York |

The first commits build a little more than later ones: half the commits make about 57% of the town. All your commits count in every town, so you can switch at any time. On your first visit the page picks an original town that suits your pace.

### Streaks and breaks

| Days in a row | Railway | In towns without a railway |
| --- | --- | --- |
| 3 | 1 train with 2 cars | parade of 16 |
| 7 | 2 trains with 4 cars | parade of 34 |
| 14 | 4 trains with 6 cars | parade of 64 |

| Days without activity | What happens |
| --- | --- |
| 2 | clouds |
| 3 | rain, or snow where it is cold |
| 4 | thunderstorm or snowstorm |
| 7 | disaster, 6% of the progress is lost |
| 14 | 16% lost |
| 30 | 35% lost |
| 60 | 50% lost |
| 120 | 65% lost, the most a single break can take |

Between these days the loss rises evenly. On the Moon and Mars, dust takes the place of clouds and rain.

After a break every commit counts double until the loss is made good.

## Try it on your computer

You need [Node.js](https://nodejs.org).

```sh
node build.mjs
```

Open `dist/index.html`. Without `data.json` the page shows a sample town. To see your own, with the [GitHub CLI](https://cli.github.com) and `jq` installed:

```sh
tools/history.sh YOUR_NAME > dist/data.json
npx serve dist
```

## What each file does

| File | Job |
| --- | --- |
| `.github/workflows/deploy.yml` | Runs every six hours and after every change on `main`: builds the page, fetches the history, publishes both |
| `tools/history.sh` | Fetches the contributions of one user from GitHub |
| `tools/check/` | Checks for pull requests: build, translations, growth rules, all towns without a browser |
| `build.mjs` | Joins `src/` into `dist/index.html` |
| `src/page.html` | The page around the town: panels, buttons, styles |
| `src/settings.js` | Difficulty, weather, trains, damage after breaks, default town, small helpers |
| `src/i18n.js` | All texts in nine languages |
| `src/main.js` | Counts commits, turns them into growth, runs the picture loop, the camera and the buttons |
| `src/towns.js` | Plans of the original towns and the real cities |
| `src/geodata.js` | Real roads, water and hills of the 18 real cities |
| `src/eras/` | Building types by era: `modern`, `edo`, `europe` (Rome, Middle Ages), `desert` (Egypt, Wild West), `future`, `space`. Also the plans of the past, future and space towns and of two original towns |
| `src/landmarks-*.js` | Landmarks: 1 to 3 hold the building kit and shared ones, the others are sorted by region |
| `src/network.js` | Joins main roads and side streets into one road network |
| `src/freeway-ends.js` | How the freeways of real cities end: junctions, ways down to a street, lanes |
| `src/world.js` | Lays out a town: terrain, roads, lots, order of growth, freeways, railway, trees |
| `src/buildings.js` | Picks and draws the building for every lot, moves cars, people and trains |
| `src/junctions.js` | How cars cross a junction: lanes, curves, who goes first |
| `src/render.js`, `src/shapes.js` | Materials for walls, windows, roofs and roads, trees, basic shapes |
| `src/sky.js` | Daylight, seasons, weather, disasters |
| `src/play/` | The game: rules (`core`, `map`, `roads`, `lots`, `sim`, `move`, `walk`, `check`) and what you see of it |
| `tools/geo/` | Scripts that turned OpenStreetMap roads into `src/geodata.js` |

To add a building, a town or a landmark, read [agent.md](agent.md). Add `?city=paris&seed=7` to the address to open a certain town. Please send changes as pull requests.

## Credits

Roads of the real cities: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/), taken from [anvaka/index-large-cities](https://github.com/anvaka/index-large-cities). Water, hills and some freeways were added by hand and are approximate. 3D by [three.js](https://threejs.org) (MIT).
