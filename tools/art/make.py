"""Makes every picture, clip and game text of the home page's sections again, from the game itself:

    pip install -r tools/art/requirements.txt        (and ffmpeg on the PATH, a Chromium in $CHROME)
    python tools/art/make.py --game <checkout of the game> --takes <recordings> [lands landlords items risen words fight]

--game is a checkout of the game's repo at the release the site describes. --takes holds what only the running
game can give, recorded from its fight scene and its walk: loss and win, each .mp4 and .json, the same four as
*-tall (the Landlord nearer, for phones) and risen/walk_NN.png. With no step
named it does all six; then `bun run build`. The opening's painting (src/assets/scene) is not made here.

  lands      src/assets/lands/<name>.webp         the backdrops of LANDS and GATE_DAWN
  landlords  src/assets/landlords/<id>.webp       each rig's parts on one sheet, lit for its land; _m is the half
             src/assets/landlords/<id>.json       size for phones, -still the figure for a page without script;
                                                  the JSON has the rig and its animations
  items      src/assets/items/<id>.webp           the items of src/fight.json, and coin.webp
  risen      src/assets/risen.webp                the dead hunter's walk, two rows of eight frames, lit by the moon
  words      src/landlords.json                   names, regions and lines in the 14 languages, from game/i18n
  fight      src/assets/fight, src/fight.json     see tools/art/fight.py
"""
import argparse, csv, io, json, os, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from resvg_py import svg_to_bytes

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "src/assets"
LUMA = np.array([.3, .59, .11])

# file name -> the game's backdrop
LANDS = {
    "crucible": "cinder_foundry_boss", "hanging-wood": "hanging_wood_boss", "vigil": "drowned_vigil_boss",
    "ossuary": "ossuary_steps_boss", "dustfall": "ashen_reach_boss", "gate": "last_light_gate_night",
    "hanging-wood-night": "hanging_wood_night",
}

# The Landlords on the page, in order, and the light each one stands in: the air's colour and how much of it,
# the light from behind, where it comes from, its strength. `rig` when the file's name is not the id.
LANDLORDS = {
    "scalding_colossus": dict(land="crucible", weather="ember", big=True, light=((.74, .52, .70), .40, (1., .56, .24), (9, -5), .9)),
    "crowmother": dict(land="hanging-wood", weather="dust", x=40, light=((.62, .52, .90), .34, (1., .76, .46), (-9, -8), .9)),
    "lamplure": dict(land="vigil", weather="rain", big=True, light=((.58, .56, .98), .40, (1., .78, .46), (-9, -9), .75)),
    "charnel_maw": dict(land="ossuary", weather="motes", big=True, light=((.70, .58, 1.), .30, (1., .72, .40), (-8, -9), .8)),
    "soot_shroud": dict(land="dustfall", weather="dust", x=18, light=((.60, .52, .86), .40, (1., .74, .42), (-9, -7), .85)),
    "thrice_born": dict(land="gate", weather="motes", x=30, rig="thrice_born_a", light=((.80, .70, .82), .30, (1., .86, .60), (-9, -7), .8)),
}
# The one the visitor fights; not among the lands.
FOE = {"hollow_king": dict(land="dustfall", light=((.60, .52, .86), .42, (1., .74, .42), (-9, -7), .85))}


def render(svg: str, zoom: float) -> Image.Image:
    return Image.open(io.BytesIO(bytes(svg_to_bytes(svg_string=svg, zoom=zoom)))).convert("RGBA")


def backdrop(src: str) -> Image.Image:
    """A backdrop as a browser paints it: resvg gets their blend modes wrong."""
    with tempfile.TemporaryDirectory() as tmp:
        shot = Path(tmp) / "shot.png"
        subprocess.run([os.environ.get("CHROME", "chrome"), "--headless", "--mute-audio", "--hide-scrollbars", "--no-first-run", f"--user-data-dir={tmp}/profile",
                        "--force-device-scale-factor=1.5", "--window-size=1280,720", f"--screenshot={shot}", (GAME / f"art/backdrops/bd_{src}.svg").as_uri()],
                       check=True, capture_output=True, timeout=60)
        return Image.open(shot).convert("RGB").resize((1920, 1080), Image.LANCZOS)


def lands() -> None:
    (OUT / "lands").mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(3) as pool:
        pics = dict(zip([*LANDS, "gate-dawn"], pool.map(backdrop, [*LANDS.values(), "last_light_gate_day"])))
    pics["gate-dawn"] = dawn(pics["gate-dawn"])
    for name, im in pics.items():
        im.save(OUT / f"lands/{name}.webp", quality=84, method=6)


DAY_SUN = 582, 186, 53  # where the gate's day backdrop has its sun: x, y, radius


def dawn(day: Image.Image) -> Image.Image:
    """The gate by day under the sky of the rest of the page: violet above, embers at the horizon."""
    a = np.asarray(day).astype(np.float32) / 255
    y = np.linspace(0, 1, a.shape[0])[:, None]
    lum = a @ LUMA
    sky = np.clip((lum - .42) / .25, 0, 1) * np.clip((.62 - y) / .06, 0, 1)
    sky = (sky * (1 - np.clip((a[..., 0] - a[..., 2] - .30) / .12, 0, 1)))[..., None]  # the lit windows stay
    stops = [(0, (.10, .05, .16)), (.18, (.24, .11, .31)), (.33, (.50, .21, .36)), (.45, (.86, .45, .27)), (.55, (1., .68, .36))]
    hue = np.stack([np.interp(y[:, 0], [s[0] for s in stops], [s[1][c] for s in stops]) for c in range(3)], -1)[:, None, :]
    lit = np.clip((a[..., 0] - a[..., 2] - .22) / .14, 0, 1)  # windows and coins keep their light, the stone is against it
    stone = 1 - (1 - lit) * np.interp(y, [0, .3, .5, 1], [.62, .5, .3, .2])
    a = a * stone[..., None] * (1 - sky) + hue * (.78 + .5 * lum[..., None]) * sky
    # The eclipse of the other lands over the day's sun.
    X, Y = np.meshgrid(np.arange(a.shape[1]), np.arange(a.shape[0])); r = np.hypot(X - DAY_SUN[0], Y - DAY_SUN[1]) / DAY_SUN[2]
    a += (np.exp(-np.clip(r - 1, 0, None) * 2.6) * (r > 1) * .55)[..., None] * np.array([1, .62, .28]) * sky
    a = np.where((r <= 1.04)[..., None], np.array([.045, .025, .065]) + np.exp(-((r - 1) / .035) ** 2)[..., None] * np.array([1, .72, .36]), a)
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))


def tint(rgb: np.ndarray, y: np.ndarray, air, amount: float) -> np.ndarray:
    """The air's colour over a body, more of it near the ground, and the feet in shadow. y: 0 head, 1 feet."""
    k = (amount * (.45 + .75 * y))[..., None]
    return (rgb * (1 - k) + rgb * np.array(air) * k * .92) * (1 - .62 * np.clip((y - .62) / .38, 0, 1) ** 1.5)[..., None]


def rim(alpha: np.ndarray, d, strength: float, blur: float) -> np.ndarray:
    """Where the light from behind touches the outline: the alpha minus itself, blurred and moved away from the light."""
    soft = np.asarray(Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur))).astype(np.float32) / 255
    return np.clip(alpha - np.roll(soft, (-round(d[1]), -round(d[0])), (0, 1)), 0, 1) ** 1.15 * strength


def landlord(job: tuple[str, dict]) -> str:
    name, look = job
    src, E, size = GAME / f"game/assets/svg/chars/boss_the_{look.get('rig', name)}", 2, 1280
    rig, moves = (json.loads((src / f).read_text("utf-8")) for f in ("rig.json", "anims.json"))
    parts = [p for p in rig["parts"] if p["id"] != "shadow"]
    drawn = [p for p in parts if p.get("file")]
    pics = {}
    for p in drawn:
        svg, (_, _, w, h) = (src / p["file"]).read_text("utf-8"), p["box"]
        pics[p["id"]] = Image.open(io.BytesIO(bytes(svg_to_bytes(svg_string=svg, width=round(w * E), height=round(h * E))))).convert("RGBA")
    body = np.zeros((size, size), np.float32)  # the whole figure, so only its outline catches the light
    for p in drawn:
        layer = Image.new("L", (size, size))
        layer.paste(pics[p["id"]].getchannel("A"), (round(p["box"][0] * E), round(p["box"][1] * E)))
        body = np.maximum(body, np.asarray(layer) / 255)
    rows = np.where(body.max(1) > .1)[0]
    air, amount, back, d, strength = look["light"]
    k = size / 1383
    edge = rim(body, (d[0] * k, d[1] * k), strength, 4)
    lit = []
    for p in sorted(drawn, key=lambda p: -p["box"][3]):
        a = np.asarray(pics[p["id"]]).astype(np.float32) / 255
        h, w = a.shape[:2]
        x0, y0 = round(p["box"][0] * E), round(p["box"][1] * E)
        y = np.clip((np.arange(y0, y0 + h) - rows[0]) / (rows[-1] - rows[0]), 0, 1)[:, None]
        rgb = tint(a[..., :3], y, air, amount)
        m = edge[np.ix_(np.clip(np.arange(y0, y0 + h), 0, size - 1), np.clip(np.arange(x0, x0 + w), 0, size - 1))] * (1 - .8 * y)
        rgb = np.clip(rgb + m[..., None] * np.array(back) * (.35 + 1.1 * (rgb @ LUMA)[..., None]), 0, 1)
        lit.append((p["id"], Image.fromarray((np.dstack([rgb, a[..., 3]]) * 255).astype(np.uint8))))
    at, x, y, tall = {}, 0, 0, 0
    for i, im in lit:
        if x + im.width + 4 > 2048:
            x, y, tall = 0, y + tall + 4, 0
        at[i] = (x, y, im.width, im.height)
        x, tall = x + im.width + 4, max(tall, im.height)
    sheet = Image.new("RGBA", (max(a + w for a, _, w, _ in at.values()), y + tall))
    for i, im in lit:
        sheet.paste(im, at[i][:2])
    sheet.save(OUT / f"landlords/{name}.webp", quality=82, alpha_quality=85, method=6)
    sheet.resize((sheet.width // 2, sheet.height // 2), Image.LANCZOS).save(OUT / f"landlords/{name}_m.webp", quality=78, alpha_quality=80, method=6)
    still = Image.new("RGBA", (760 * E, 760 * E))  # the square src/puppet.js draws, for a page without script
    for i, im in sorted(lit, key=lambda x: next(p["z"] for p in parts if p["id"] == x[0])):
        box = next(p["box"] for p in parts if p["id"] == i)
        still.alpha_composite(im, (max(0, round((box[0] + 380 - rig["feet"][0]) * E)), max(0, round((box[1] + 700 - rig["feet"][1]) * E))))
    still.resize((900, 900), Image.LANCZOS).save(OUT / f"landlords/{name}-still.webp", quality=78, method=6)
    data = {
        "feet": rig["feet"], "e": E, "anims": {m: moves["anims"][m] for m in ("idle", "entrance", "attack")},
        "parts": [{"id": p["id"], "parent": p["parent"], "pivot": p["pivot"], "box": p["box"] if p.get("file") else None, "z": p["z"], "src": at.get(p["id"])} for p in parts],
    }
    (OUT / f"landlords/{name}.json").write_text(json.dumps(data, separators=(",", ":")), "utf-8")
    return f"{name} {sheet.size}"


def landlords() -> None:
    (OUT / "landlords").mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(4) as pool:
        print(*pool.map(landlord, [*FOE.items(), *LANDLORDS.items()]), sep="\n")


def bare(svg: str) -> str:
    """An item's drawing without the hand that wears it: the figure's skin, and the male cut when there are two."""
    if re.search(r'<g id="f"', svg) and re.search(r'<g id="m"', svg):
        svg = svg.replace('<g id="m"', '<g id="m" display="none"')
    return re.sub(r'(<\w+)(?=[^>]*data-tint="skin")', r'\1 display="none"', svg)


def coin() -> Image.Image:
    """One coin seen from the front, from the game's pile."""
    svg = (GAME / "game/assets/svg/chars/mimic_a/t2_coins.svg").read_text("utf-8")
    fill = re.search(r'<linearGradient id="coinW".*?</linearGradient>', svg, re.S).group(0)
    return render(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><defs>{fill}</defs><circle cx="12" cy="12" r="10.6" fill="url(#coinW)" stroke="#0B0710" stroke-width="1.6"/><circle cx="12" cy="12" r="6.8" fill="none" stroke="#A6845F" stroke-width="1.3"/><path d="M4.4 10.5A8 8 0 0 1 11 4.2" fill="none" stroke="#F2E3C6" stroke-width="1.4" stroke-linecap="round"/></svg>', 2)


def items() -> None:
    (OUT / "items").mkdir(parents=True, exist_ok=True)
    fight = json.loads((ROOT / "src/fight.json").read_text("utf-8"))
    ids = {i for side in (*fight["hunter"].values(), fight["landlord"]) for i in side["items"]}
    for i in sorted(ids):
        im = render(bare((GAME / f"art/svg/items/{i}.svg").read_text("utf-8")), 3)
        im = im.crop(im.getbbox())
        im.thumbnail((180, 180), Image.LANCZOS)
        box = Image.new("RGBA", (192, 192))
        box.paste(im, ((192 - im.width) // 2, (192 - im.height) // 2))
        box.save(OUT / f"items/{i}.webp", quality=84, method=6)
    coin().save(OUT / "items/coin.webp", quality=90, method=6)


FRAMES = 16  # one full walk in the capture


def risen() -> None:
    """The walk on one sheet, turned to face the words, with a torn purse on the belt that follows the hips.
    src/home.js draws the coins falling from the purse, at PURSE of the frame's width and height."""
    frames = [Image.open(f).convert("RGBA") for f in sorted((TAKES / "risen").glob("walk_*.png"))[:FRAMES]]
    if len(frames) < FRAMES:
        sys.exit(f"{TAKES / 'risen'}: {len(frames)} frames of walk, {FRAMES} needed")
    boxes = np.array([f.getbbox() for f in frames])
    x0, y0, x1, y1 = *boxes[:, :2].min(0), *boxes[:, 2:].max(0)
    H = 860
    k = H / (y1 - y0)
    purse = render((GAME / "game/assets/svg/chars/boss_the_cinderglass_a/purse.svg").read_text("utf-8"), 6)
    purse = purse.crop(purse.getbbox())
    purse = purse.resize((round(purse.width * H * .125 / purse.height), round(H * .125)), Image.LANCZOS)
    done, hip0 = [], None
    for n, f in enumerate(frames):
        im = f.crop((x0, y0, x1, y1)).resize((round((x1 - x0) * k), H), Image.LANCZOS).transpose(Image.FLIP_LEFT_RIGHT)
        alpha = np.asarray(im.getchannel("A")).astype(np.float32) / 255
        belt = alpha[round(H * .50):round(H * .53)]
        hip = float((np.arange(im.width) * (belt > .5)).sum() / max(1, (belt > .5).sum()))
        hip0 = hip if hip0 is None else hip0
        swing = purse.rotate(7 * np.sin(2 * np.pi * n / FRAMES), Image.BICUBIC, expand=False, center=(purse.width / 2, 0))
        im.alpha_composite(swing, (round(im.width * PURSE[0] + (hip - hip0) * .5 - purse.width / 2), round(H * (PURSE[1] - .125))))
        a = np.asarray(im).astype(np.float32) / 255
        y = np.linspace(0, 1, H)[:, None] * np.ones((1, im.width), np.float32)
        solid = np.where(a[..., 3] > .8, a[..., 3], 0).astype(np.float32)  # the shadow under the feet catches no light
        rgb = np.clip(a[..., :3] * np.array([1.18, 1.30, 1.26]), 0, 1)
        rgb = tint(rgb, y * .8, (.62, .86, .90), .26)
        edge = (rim(solid, (6, -5), 1., 3) * .95 + rim(solid, (-5, -4), .8, 3) * .45) * (1 - .55 * y)
        rgb = np.clip(rgb + edge[..., None] * np.array([.66, .98, .94]) * (.30 + 1.0 * (rgb @ LUMA)[..., None]), 0, 1)
        done.append(Image.fromarray((np.dstack([rgb, a[..., 3]]) * 255).astype(np.uint8)))
    w = done[0].width
    sheet = Image.new("RGBA", (w * 8, H * 2))
    for n, im in enumerate(done):
        sheet.paste(im, (n % 8 * w, n // 8 * H))
    sheet.save(OUT / "risen.webp", quality=74, alpha_quality=70, method=6)
    sheet.resize((sheet.width // 2, sheet.height // 2), Image.LANCZOS).save(OUT / "risen_m.webp", quality=76, alpha_quality=70, method=6)
    done[0].save(OUT / "risen-still.webp", quality=80, method=6)
    print("risen", done[0].size)


PURSE = (.60, .62)  # the bottom of the purse, in parts of a frame; the same numbers are in src/home.js


def words() -> None:
    langs = [f.stem for f in sorted((ROOT / "src/locales").glob("*.json"))]
    langs.sort(key=lambda c: c != "en")
    with open(GAME / "game/i18n/content.csv", encoding="utf-8", newline="") as f:
        rows = {r["en"]: r for r in csv.DictReader(f)}
    load = lambda n: json.loads((GAME / f"game/content/{n}.json").read_text("utf-8"))
    entries = lambda d: {e["id"]: e for e in (next(v for v in d.values() if isinstance(v, list)) if isinstance(d, dict) else d)}
    bosses, regions, lore = entries(load("bosses")), entries(load("biomes")), entries(load("lore"))

    def said(en: str) -> dict[str, str]:
        # "a‖b" is the line for a man and for a woman; the page has no hunter to look at, so it takes the first.
        return {c: rows[en][c.replace("-", "_")].split("‖")[0].strip() for c in langs}

    out = []
    for name, look in LANDLORDS.items():
        boss = bosses[f"the_{name}"]
        # A Landlord with variants goes by the name of the one whose rig is on the page.
        shown = next((v for v in boss.get("variants", []) if v["key"] == f"the_{look.get('rig', name)}"), boss)
        out.append({
            "id": name, "land": look["land"], "weather": look["weather"], "big": look.get("big", False), "x": look.get("x", 50),
            "name": said(shown["name"]), "region": said(regions[boss["biome"]]["name"]), "line": said(lore[f"the_{name}_approach"]["text"]),
        })
    (ROOT / "src/landlords.json").write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", "utf-8", newline="\n")


def fight() -> None:
    subprocess.run([sys.executable, Path(__file__).with_name("fight.py"), TAKES], check=True)


STEPS = {f.__name__: f for f in (fight, lands, landlords, items, risen, words)}
if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    args.add_argument("--game", type=Path, required=True)
    args.add_argument("--takes", type=Path, required=True)
    args.add_argument("steps", nargs="*", metavar="step")
    a = args.parse_args()
    if wrong := set(a.steps) - set(STEPS):
        args.error("no such step: " + ", ".join(wrong))
    GAME, TAKES = a.game.resolve(), a.takes.resolve()
    for s in a.steps or STEPS:
        STEPS[s]()
        print("done:", s)
