"""Gather what a page of devices needs into one folder, ready for publish_files, and print the list to send.

    python share_devices.py <empty folder>                   the private device library, devices.html
    python share_devices.py <empty folder> hands-on.html     Hands-on Devices, the open page for students

The page is sent as index.html.

The site gives .glb files to signed-in viewers only, so each model also goes as glTF in plain JSON, the same data as text,
which anyone the page is shared with can load. device-model.js tries the .glb and then the .json. The .json is made here
every time and never committed, so it cannot fall behind the .glb.

Before a page can be shared outside the organisation the site reviews every file, and one it cannot read stops the whole page.
It cannot read AVIF, and three.js's loader carries a tiny AVIF test picture, so the copy sent goes without its AVIF part.
"""
import base64, json, posixpath, re, shutil, struct, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
THREE = [f"three/{f}" for f in ("three.module.js", "addons/loaders/GLTFLoader.js", "addons/utils/BufferGeometryUtils.js",
                                                    "addons/environments/RoomEnvironment.js")]


def as_json(glb):
    """A .glb is a header, a JSON chunk and a data chunk: put the data inside the JSON."""
    magic, _, total = struct.unpack_from("<4sII", glb); n, kind = struct.unpack_from("<I4s", glb, 12)
    if magic != b"glTF" or kind != b"JSON" or total != len(glb): raise ValueError("not a whole .glb file")
    doc = json.loads(glb[20:20 + n]); size, kind = struct.unpack_from("<I4s", glb, 20 + n)
    if kind != b"BIN\0" or len(doc["buffers"]) != 1: raise ValueError("expected one data chunk")
    data = glb[28 + n:28 + n + size][:doc["buffers"][0]["byteLength"]]
    doc["buffers"][0]["uri"] = "data:application/octet-stream;base64," + base64.b64encode(data).decode()
    return json.dumps(doc, separators=(",", ":"))


def without_avif(js):
    """GLTFLoader.js without its AVIF texture extension, which no device model uses."""
    for part in (r"\t\tthis\.register\( function \( parser \) \{\s+return new GLTFTextureAVIFExtension\( parser \);\s+\} \);\n",
                 r"/\*\*\n \* AVIF Texture Extension\n.*?\n\}\n", r"\tEXT_TEXTURE_AVIF: '[^\n]*\n"):
        js, n = re.subn(part, "", js, flags=re.S)
        if n != 1: raise ValueError(f"GLTFLoader.js has changed: expected one match for {part[:40]}, found {n}")
    return js


def unreadable(name, text):
    """The formats held inside a file, a model's own pictures included, that the site's review cannot read."""
    fine = {"image/png", "image/jpeg", "image/gif", "image/webp", "video/mp4", "video/webm", "audio/mpeg", "audio/wav"} | ({"application/octet-stream"} if name.endswith(".json") else set())
    return sorted(set(re.findall(r'(?:data:|"mimeType":")([a-z]+/[a-z0-9.+-]+)', text)) - fine)


def not_gathered(name, text, files):
    """The local scripts that a page or script names, in an import or an import map, and that are not among the files."""
    named = re.findall(r"""["'`](\.\.?/[^"'`\s?#]+\.m?js)[?#"'`]""", text)
    return sorted({f for n in named if (f := posixpath.normpath(posixpath.join(posixpath.dirname(name), n))) not in files})


def gather(out, page="devices.html"):
    out = Path(out).resolve(); out.mkdir(parents=True, exist_ok=True)
    if any(out.iterdir()): sys.exit(f"{out} is not empty; use a new folder")
    files = {"index.html": HERE / page, **{f: HERE / f for f in ("device-model.js", "colour-slider.js", "learning.js", "alone.js", "sound.js", "sound-clips.js", *THREE)}}
    for slug in re.findall(r'data-page="([a-z0-9-]+)/demo\.html"', files["index.html"].read_text(encoding="utf-8")):
        for f in ("demo.html", "poster.webp", *(p.name for p in sorted((HERE / slug).glob("*.js")))): files[f"{slug}/{f}"] = HERE / slug / f
        models = list((HERE / slug).glob("*.glb"))
        if len(models) != 1: sys.exit(f"{slug}: expected one .glb, found {len(models)}")
        files[f"{slug}/{models[0].stem}.json"] = models[0]
    for name, src in files.items():
        to = out / name; to.parent.mkdir(parents=True, exist_ok=True)
        if name == "sound-clips.js" and not src.exists(): to.write_text("export const CLIPS = {};\n", encoding="utf-8", newline=""); continue       # the recordings are not in the repository (README): without them those sounds are silent
        if src.suffix == ".glb": to.write_text(as_json(src.read_bytes()), encoding="utf-8", newline="")
        elif src.name == "GLTFLoader.js": to.write_text(without_avif(src.read_text(encoding="utf-8")), encoding="utf-8", newline="")
        else: shutil.copyfile(src, to)
        if to.suffix in (".js", ".html") and (bad := not_gathered(name, to.read_text(encoding="utf-8"), files)): sys.exit(f"{name}: it loads {', '.join(bad)}, which this script does not gather, so the page would not open")
        if to.suffix != ".webp" and (bad := unreadable(name, to.read_text(encoding="utf-8"))): sys.exit(f"{name}: the site cannot review {', '.join(bad)}, so nobody outside could open the page")
    return [{"as": n, "path": (out / n).as_posix()} for n in files]


if __name__ == "__main__":
    if len(sys.argv) not in (2, 3): sys.exit(__doc__)
    print(json.dumps(gather(*sys.argv[1:])))
