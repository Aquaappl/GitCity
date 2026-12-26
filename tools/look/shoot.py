"""The places of places.js as pictures, as a film and as numbers.

  python3 tools/look/shoot.py PAGE OUT [--spots homes,shops] [--how walk,floor,above] [--hours 7,12.5,17.6,21] [--sky clear] [--cost]

PAGE is a built dist/index.html, or the address where one is served. It needs Playwright for Python and a Chrome
(CHROME=path to use one that is there). The page draws with its usual loop, shadows and effects at the highest graphics level.
--cost measures the time between pictures with the clock of the town running: median and 95th percentile, then calls, triangles
and an estimate of memory. The name of the renderer is written beside it: numbers of a software renderer say nothing about a graphics card.
"""
import argparse, base64, hashlib, json, os, pathlib, statistics, tempfile, time
from playwright.sync_api import sync_playwright

A = argparse.ArgumentParser(); A.add_argument("page"); A.add_argument("out"); A.add_argument("--spots"); A.add_argument("--how", default="walk,floor,above"); A.add_argument("--hours", default="7,12.5,17.6,21")
A.add_argument("--sky", default="clear"); A.add_argument("--size", default="1280x720"); A.add_argument("--cost", action="store_true"); A.add_argument("--three", help="folder of the three package, where cdn.jsdelivr.net cannot be reached"); a = A.parse_args()
here = pathlib.Path(__file__).parent; out = pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True); w, h = map(int, a.size.split("x"))
# A town takes a minute to grow and is the same as long as the rules are: it is kept beside the other temporary files
keep = pathlib.Path(tempfile.gettempdir()) / "gitcity-look"; keep.mkdir(exist_ok=True); key = hashlib.sha1(b"".join(f.read_bytes() for f in [here / "places.js", *sorted((here / "../../src/play").rglob("*.js"))] if ".ui." not in f.name and f.name not in ("view.js", "wheels.js", "folk.js", "ui.js", "green.js", "dress.js", "life.js", "own.js", "lang.js", "text.js"))).hexdigest()[:10]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME"), args=json.loads(os.environ.get("CHROME_ARGS", "[]")))
    g = b.new_page(viewport={"width": w, "height": h}); g.set_default_timeout(120000); g.on("pageerror", lambda e: print("PAGE ERROR", e)); g.on("requestfailed", lambda r: print("not loaded:", r.url[:120]))
    def route(r):
        u = r.request.url
        if a.three and "three@" in u: return r.fulfill(path=a.three + "/" + u.split("three@")[1].partition("/")[2].split("?")[0], content_type="text/javascript", headers={"Access-Control-Allow-Origin": "*"})
        if u.startswith("http://look.test/"): return r.fulfill(status=404, body="") if "data.json" in u else r.fulfill(body=pathlib.Path(a.page).read_text(), content_type="text/html")
        return r.continue_()
    g.route("**/*", route); g.add_init_script("window.__raf=window.requestAnimationFrame.bind(window);window.__go=false;window.requestAnimationFrame=f=>window.__go?window.__raf(f):0")
    g.goto(a.page if a.page.startswith("http") else "http://look.test/"); g.wait_for_function("!!(window.town&&town.play)", polling=200)
    g.evaluate("town.play({map:'river',seed:1,mode:'free'})"); run = lambda c: g.evaluate("c=>town.game.run(c)", c); run((here / "places.js").read_text() + ";autoQ=false;setQ(2);0")
    print("renderer:", run("(()=>{const x=renderer.getContext(),e=x.getExtension('WEBGL_debug_renderer_info');return e?x.getParameter(e.UNMASKED_RENDERER_WEBGL):'?'})()"))
    g.add_style_tag(content="#play,#toast,.panel,header,footer{display:none!important}"); spots = a.spots.split(",") if a.spots else json.loads(run("JSON.stringify(Object.keys(SPOTS))")); town, cost, took = None, {}, []
    for s in sorted(spots, key=lambda s: run(f"SPOTS['{s}'][0]")):
        t = run(f"SPOTS['{s}'][0]")
        if t != town: t0 = time.time(); f = keep / f"{t}-{key}.json"; print(t, "people:", run(f"lookTown('{t}',{f.read_text() if f.exists() else 'null'})"), f"{time.time() - t0:.1f} s", flush=True); f.exists() or f.write_text(run("packed()")); town = t
        for how in a.how.split(","):
            for hr in a.hours.split(","):
                run(f"lookSpot('{s}','{how}',{hr},'{a.sky}');0"); t0 = time.time(); run("lookQuiet(9)"); (out / f"{s}-{how}-{hr}.jpg").write_bytes(base64.b64decode(run("lookPicture()").split(",")[1])); took.append(time.time() - t0)
            if a.cost and how != "floor":
                run(f"lookSpot('{s}','{how}',12.5);setSpeed(1);0"); g.evaluate("()=>{window.__go=true;window.__t=[];let l=0;const f=t=>{if(l)__t.push(t-l);l=t;if(window.__go)window.__raf(f)};window.__raf(f)}")
                g.evaluate("()=>{const d=t=>{if(!window.__go)return;town.game.frame(.033);window.__raf(d)};window.__raf(d)}"); g.wait_for_timeout(9000); g.evaluate("window.__go=false"); run("setSpeed(0);0")
                T = sorted(g.evaluate("__t")[2:]) or [0]; cost[f"{s}-{how}"] = {"median": round(statistics.median(T), 1), "p95": round(T[min(len(T) - 1, int(len(T) * .95))], 1), "pictures": len(T), **json.loads(run("JSON.stringify(lookCost())"))}
                print(s, how, cost[f"{s}-{how}"], flush=True)
    took and print(f"{len(took)} pictures, {statistics.mean(took):.2f} s each"); cost and (out / "cost.json").write_text(json.dumps(cost, indent=1))
    b.close()
