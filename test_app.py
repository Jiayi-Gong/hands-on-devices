"""The pages, the devices and what is gathered to share agree with each other."""
import base64
import json
import re
import sys
from pathlib import Path

import pytest

LIB = Path(__file__).resolve().parent


def finished_devices():
    """The 3D devices students use: every folder with a page."""
    return sorted(p.parent.name for p in (LIB / "gallery").glob("*-3d/demo.html"))


def test_device_library(tmp_path):
    page = (LIB / "gallery" / "devices.html").read_text(encoding="utf-8")       # the maker's own page: every finished 3D device has its tile
    built = finished_devices()
    assert built and sorted(re.findall(r'data-page="([a-z0-9-]+)/demo\.html"', page)) == built, "devices.html tiles and finished 3D devices differ"
    sys.path.insert(0, str(LIB / "gallery"))
    from share_devices import gather, unreadable
    sent = {f["as"]: Path(f["path"]) for f in gather(tmp_path / "share")}       # what goes to the shared page: every model as JSON, whole, and no .glb
    assert {"alone.js", "sound.js", "sound-clips.js"} <= set(sent) and not [n for n in sent if n.endswith(".glb")]       # learning.js loads both
    assert "avif" not in sent["three/addons/loaders/GLTFLoader.js"].read_text(encoding="utf-8").lower()       # the site refused to share it
    assert unreadable("x.js", "'data:image/avif;base64,AA'") == unreadable("x.json", '{"images":[{"bufferView":3,"mimeType":"image/avif"}]}') == ["image/avif"]
    for slug in built:
        own = re.findall(r"from '\./([\w-]+\.js)'", (LIB / "gallery" / slug / "demo.html").read_text(encoding="utf-8"))
        assert not [f for f in own if f"{slug}/{f}" not in sent], f"{slug}: a script the page loads is not sent"
        assert "loadModel('" in (LIB / "gallery" / slug / "demo.html").read_text(encoding="utf-8"), f"{slug}: demo.html must load its model with device-model.js"
        glb = next((LIB / "gallery" / slug).glob("*.glb")); doc = json.loads(sent[f"{slug}/{glb.stem}.json"].read_text(encoding="utf-8"))
        assert base64.b64decode(doc["buffers"][0]["uri"].split(",")[1]) in glb.read_bytes(), f"{slug}: the shared model is not the same as {glb.name}"


def test_hands_on_page(tmp_path):
    page = (LIB / "gallery" / "hands-on.html").read_text(encoding="utf-8")       # the open page for students: every finished device once, in one of six groups
    groups = {g: re.findall(r'data-page="([a-z0-9-]+)/demo\.html"', inside) for g, inside in re.findall(r'<section id="([a-z]+)"(.*?)</section>', page, re.S)}
    assert {g: len(d) for g, d in groups.items()} == {"inhalers": 7, "injections": 4, "pumps": 4, "tablets": 2, "tests": 3, "endoscopy": 3}
    listed = [s for d in groups.values() for s in d]; built = finished_devices()
    assert sorted(listed) == built == sorted(re.findall(r'data-page="([a-z0-9-]+)/demo\.html"', page)), "hands-on.html and the finished 3D devices differ, or one is outside its group"
    tiles = re.findall(r'<a href="#([a-z0-9-]+)" data-page="([a-z0-9-]+)/demo\.html"( data-alone)? data-words="([^"]+)">', page)
    assert [t[1] for t in tiles] == listed and len({t[0] for t in tiles} | set(groups)) == len(listed) + len(groups), "hands-on.html: each device needs a #name of its own and its search words"
    brands = r"turbuhaler|accuhaler|diskus|ellipta|respimat|handihaler|breezhaler|epipen|novopen|clexane|amgevita|niki|cadd|infusor|webster|caresens|omron|vitalograph|pillcam"       # students see and share the #name
    assert not [t[0] for t in tiles if re.search(f"puffer|{brands}", t[0])] and not re.findall(brands, " ".join(t[3] for t in tiles)), "hands-on.html: no brand name in a #name or a search word, and no 'puffer' in a #name"
    has_run = [s for s in listed if re.search(r"\balone:\s*\{", (LIB / "gallery" / s / "demo.html").read_text(encoding="utf-8"))]
    assert [t[1] for t in tiles if t[2]] == has_run, 'hands-on.html: put data-alone on each device whose page has "Try it without help", and on no other'
    sys.path.insert(0, str(LIB / "gallery"))
    from share_devices import gather
    sent = {f["as"]: Path(f["path"]) for f in gather(tmp_path / "share", "hands-on.html")}
    assert {"alone.js", "sound.js", "sound-clips.js"} <= set(sent) and not [n for n in sent if n.endswith(".glb")]
    assert sent["index.html"].read_text(encoding="utf-8") == page and "hands-on.html" not in sent
    assert not [f for f in re.findall(r"from '\./([\w-]+\.js)'", page) if f not in sent], "a script the landing page loads is not sent"


def test_one_finger_for_every_page():
    """A page's own tests move a finger with B.finger in learning.js, and with no copy of it."""
    pages = {s: (LIB / "gallery" / s / "demo.html").read_text(encoding="utf-8") for s in finished_devices()}
    assert not [s for s, page in pages.items() if "PointerEvent(" in page], "use B.finger (learning.js) in place of a drag helper of the page's own"
    assert not [s for s, page in pages.items() if re.search(r"\balone:\s*\{", page) and "B.finger(" not in page], "a page with a run tries its moves with a real finger, B.finger"


def test_a_script_that_is_not_gathered(tmp_path, monkeypatch):
    sys.path.insert(0, str(LIB / "gallery"))
    import share_devices
    small = tmp_path / "gallery"       # a page with no devices, and the scripts every page needs
    for f in ("device-model.js", "colour-slider.js", "learning.js", "alone.js", "sound.js", *share_devices.THREE):
        (small / f).parent.mkdir(parents=True, exist_ok=True); (small / f).write_bytes((LIB / "gallery" / f).read_bytes())
    monkeypatch.setattr(share_devices, "HERE", small); (small / "page.html").write_text("<script type=\"module\">import './learning.js';</script>", encoding="utf-8")
    share_devices.gather(tmp_path / "whole", "page.html")
    whole = (small / "learning.js").read_text(encoding="utf-8")
    for k, line in enumerate(("import { a } from './new.js';", "import './new.js';", "export * from \"./new.js\";", "const { a } = await import('./new.js');")):
        (small / "learning.js").write_text(f"{whole}\n{line}\n", encoding="utf-8")
        with pytest.raises(SystemExit, match=r"learning\.js: .*new\.js"): share_devices.gather(tmp_path / f"short{k}", "page.html")
    (small / "learning.js").write_text(whole, encoding="utf-8"); (small / "page.html").write_text("<script type=\"module\">import './new.js';</script>", encoding="utf-8")
    with pytest.raises(SystemExit, match=r"index\.html: .*new\.js"): share_devices.gather(tmp_path / "page", "page.html")


def test_without_the_recordings(tmp_path, monkeypatch):
    """The recorded sounds are not in the repository: the app is gathered whole without them."""
    sys.path.insert(0, str(LIB / "gallery"))
    import share_devices
    here = share_devices.HERE

    class Without(type(here)):
        def exists(self, **k): return self.name != "sound-clips.js" and super().exists(**k)
    monkeypatch.setattr(share_devices, "HERE", Without(here))
    sent = {f["as"]: Path(f["path"]) for f in share_devices.gather(tmp_path / "share", "hands-on.html")}
    assert sent["sound-clips.js"].read_text(encoding="utf-8") == "export const CLIPS = {};\n"
