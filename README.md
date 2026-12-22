# GitCity

A 3D town in your browser that grows with every commit you make on GitHub.

[日本語](README.ja.md)

![Edo at dusk, a medieval town, Tokyo at night and Paris in the morning](docs/preview.jpg)

- **Your commits build it.** How far the town grows is fixed by your commits. Where and what gets built is random, so no two towns are alike.
- **37 towns.** Ten original towns, 18 real cities with their real main roads, rivers, hills and landmarks, five towns from the past, and four from the future, the Moon and Mars. About 350 kinds of buildings and more than 200 landmarks.
- **A difficulty for every pace.** Each town has a difficulty from 1 to 10. Early towns are finished after a few hundred commits, the biggest cities need 20,000. The page marks the towns that suit your pace.
- **Streaks run trains.** Commit three days in a row and the railway opens; longer streaks add trains and coaches.
- **Breaks have weather.** After a few days without commits clouds gather, then rain, then a thunderstorm.
- **Long breaks have disasters.** After a week a disaster that fits the place strikes: an earthquake in Tokyo, an eruption near Rome, a sandstorm in Dubai. It also depends on the season: no typhoon in January. Part of the town is lost, and it is rebuilt at double speed once you commit again.
- Fifteen phases of daylight, seasons that follow the local climate, and nine languages.

## Put your own town online

1. Fork or copy this repository to your account. The repository has to be public unless your plan allows GitHub Pages for private ones.
2. Open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Open **Actions → Update the town → Run workflow**.

The town then updates every six hours. To show someone else's town, add a repository variable `CITY_USER` with their user name (**Settings → Secrets and variables → Actions → Variables**).

GitHub pauses scheduled workflows in a public repository after 60 days without activity in it. If that happens, enable the workflow again on the Actions page.

The number behind the town is GitHub's contribution count, the same as in your profile's green calendar. It includes pull requests, issues and reviews. Private contributions count only if you show them on your profile.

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

## Change it

| Where | What |
| --- | --- |
| `src/settings.js` | Difficulty, weather, trains, damage after breaks, default town |
| `src/towns.js`, `src/eras/` | Towns, buildings and landmarks by era |
| `src/landmarks-*.js` | Landmarks of the original towns and the real cities |
| `src/network.js`, `src/world.js` | Roads, terrain, lots, freeways, railway |
| `src/render.js`, `src/shapes.js`, `src/sky.js` | Materials, trees, light, weather, disasters |
| `src/i18n.js` | Languages |
| `tools/geo/` | Scripts that turned OpenStreetMap roads into `src/geodata.js` |

Add `?city=paris&seed=7` to the address to open a certain town. Please send changes as pull requests.

## Credits

Roads of the real cities: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/), taken from [anvaka/index-large-cities](https://github.com/anvaka/index-large-cities). Water, hills and some freeways were added by hand and are approximate. 3D by [three.js](https://threejs.org) (MIT).
