"""A packed device page holds everything it needs: the page, its scripts, the picture and the whole model."""
import base64
import json
import re
from pathlib import Path

from pack import pack

GALLERY = Path(__file__).resolve().parents[1] / "gallery"


def test_packed_page_needs_nothing_else():
    device = GALLERY / "camera-pill-3d"; page = pack(device)
    names = json.loads(re.search(r'<script type="importmap">(.*?)</script>', page)[1])["imports"]
    text = {k: base64.b64decode(v.split(",")[1]).decode() for k, v in names.items()}
    asked = {m for code in [page, *text.values()] for m in re.findall(r"^\s*(?:import|\})[^;'\"]*from\s*'([^']+)'", code, re.M)}
    assert "three" in asked and asked <= set(names)
    model = re.search(r"loadModel\('data:model/gltf-binary;base64,([^'#]+)#'\)", page)[1]
    assert base64.b64decode(model) == next(device.glob("*.glb")).read_bytes()
