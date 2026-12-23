"""Cuts the two recordings of the home page's fight into its clips and writes src/fight.json.

    python tools/art/fight.py <folder with loss.mp4, loss.json, win.mp4, win.json and the same four as *-tall>

The recordings are 1920x1080 at 30 frames a second, made in the game with a fixed seed; the JSON beside each
one is its timeline: [second, round, hunter's health, hunter's shield, Landlord's health, event]. CUTS says
which seconds go in and how fast. Every number on the page comes from here, so a new recording only needs new
CUTS. The -tall recordings are the same fights, blow by blow, with the Landlord standing nearer to the hunter,
so both fill a phone held upright. Needs ffmpeg and Pillow.
"""
import json, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

SRC, ROOT = Path(sys.argv[1]), Path(__file__).resolve().parents[2]
OUT = ROOT / "src/assets/fight"
GOLD = {"purse": 60, "tithe": 18, "bounty": 18}  # what the hunter carries when the Landlord comes
CUTS = {  # (from, to, speed)
    "loss": [(2.85, 5.6, 1.25), (32.7, 35.3, 1.25), (36.6, 40.7, 1.1)],
    "win": [(2.4, 5.7, 1.25), (36.2, 41.67, 1.12)],
}
TALL_END = {"win": 41.4}  # standing this near, the dead Landlord topples over the hunter: stop with it on its knees
STANDOFF = 1.6  # the second of loss.mp4 with both standing still, for the pages that show one picture
# The wide picture for windows that lie, and the fight's part of the nearer one for the ones that stand: 300 x 360
# of the game's 640 x 360 units, which src/site.css counts on to place the fighters' feet.
SHAPES = {"": "scale=1600:900:flags=lanczos", "-tall": "crop=900:1080:417:0"}


def ffmpeg(*args) -> None:
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-threads", "3", *map(str, args)], check=True, stdin=subprocess.DEVNULL)


def clip(name: str, shape: str) -> None:
    inputs, graph = [], ""
    for i, (a, b, speed) in enumerate(CUTS[name]):
        if shape and i == len(CUTS[name]) - 1:
            b = TALL_END.get(name, b)
        inputs += ["-ss", a, "-t", round(b - a, 3), "-i", SRC / f"{name}{shape}.mp4"]
        graph += f"[{i}:v]setpts=(PTS-STARTPTS)/{speed},fps=30,{SHAPES[shape]},setsar=1[v{i}];"
    graph += "".join(f"[v{i}]" for i in range(len(CUTS[name]))) + f"concat=n={len(CUTS[name])}:v=1[v]"
    video, last = OUT / f"{name}{shape}.mp4", OUT / f"{name}{shape}.png"
    ffmpeg(*inputs, "-filter_complex", graph, "-map", "[v]", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "26",
           "-pix_fmt", "yuv420p", "-movflags", "+faststart", video)
    ffmpeg("-sseof", "-0.05", "-i", video, "-update", "1", "-frames:v", 1, last)
    Image.open(last).convert("RGB").save(last.with_suffix(".webp"), quality=80, method=6)
    last.unlink()


def scene(name: str) -> dict:
    """The clip's beats, in the clip's own seconds, and when its outcome is clear."""
    rows, beats, start = DATA[name]["timeline"], [], 0.0
    for a, b, speed in CUTS[name]:
        before = [r for r in rows if r[0] <= a][-1:]
        for t, rnd, hunter, _shield, landlord, _event in before + [r for r in rows if a < r[0] < b]:
            beat = [round(start + max(0, t - a) / speed, 2), max(rnd, 1), hunter, landlord]
            if not beats or beats[-1][1:] != beat[1:]:
                beats.append(beat)
        start += round((b - a) / speed * 30) / 30
    return {"verdict": round(beats[-1][0] + 1.1, 2), "beats": beats}


def fighter(f: dict) -> dict:
    return {"health": f["hp"], "max": f["max_hp"], "attack": f["atk"], "items": [i["id"] for i in f["items"]]}


DATA = {n: json.loads((SRC / f"{n}.json").read_text("utf-8")) for n in CUTS}
OUT.mkdir(parents=True, exist_ok=True)
if "--data" not in sys.argv:
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(lambda job: clip(*job), [(n, s) for n in CUTS for s in SHAPES]))
    ffmpeg("-ss", STANDOFF, "-i", SRC / "loss.mp4", "-frames:v", 1, "-vf", "scale=1280:720:flags=lanczos", OUT / "standoff.png")
    Image.open(OUT / "standoff.png").convert("RGB").save(OUT / "standoff.webp", quality=80, method=6)
    (OUT / "standoff.png").unlink()
fight = {
    "gold": GOLD,
    "hunter": {n: fighter(DATA[n]["hero"]) for n in CUTS},
    "landlord": fighter(DATA["loss"]["landlord"]),
    "scenes": {n: scene(n) for n in CUTS},
}
line = lambda v: json.dumps(v, ensure_ascii=False)
block = lambda d: "{\n" + ",\n".join(f'    "{k}": {line(v)}' for k, v in d.items()) + "\n  }"
(ROOT / "src/fight.json").write_text(
    f'{{\n  "gold": {line(fight["gold"])},\n  "hunter": {block(fight["hunter"])},\n  "landlord": {line(fight["landlord"])},\n  "scenes": {block(fight["scenes"])}\n}}\n',
    "utf-8", newline="\n")
print({n: fight["scenes"][n]["beats"][-1] for n in CUTS})
