"""Pack one device page into a single file that opens with a double click, with no server and no internet.

    python pack.py <device folder> <out.html>        then: node page_test.cjs <out.html> <folder for pictures>
"""
import base64, json, re, sys
from pathlib import Path

IMPORT = re.compile(r"(from\s*)(['\"])(\.{1,2}/[^'\"]+)\2")


def uri(data, kind): return f"data:{kind};base64," + base64.b64encode(data).decode()


def pack(device):
    device = Path(device).resolve(); root = device.parent; page = (device / "demo.html").read_text(encoding="utf-8"); mods = {}
    def add(path):
        """Take in a script and every script it imports, each under a plain name that the page's import map points to its text."""
        path = path.resolve(); key = "m/" + path.relative_to(root).as_posix()
        if key not in mods:
            mods[key] = ""; mods[key] = IMPORT.sub(lambda m: f"{m[1]}'{add(path.parent / m[3])}'", path.read_text(encoding="utf-8"))
        return key
    three = add(root / "three/three.module.js")
    page = IMPORT.sub(lambda m: f"{m[1]}'{add(device / m[3])}'", page)
    names = {k: uri(v.encode(), "text/javascript") for k, v in mods.items()}; names["three"] = names[three]
    page, n = re.subn(r'<script type="importmap">.*?</script>', lambda m: '<script type="importmap">' + json.dumps({"imports": names}) + "</script>", page)
    model, = device.glob("*.glb")
    page, k = re.subn(rf"loadModel\('{re.escape(model.stem)}'\)", lambda m: f"loadModel('{uri(model.read_bytes(), 'model/gltf-binary')}#')", page)      # loadModel adds .glb to the name: after the # it is ignored
    page, q = re.subn(r'src="poster\.webp"', lambda m: f'src="{uri((device / "poster.webp").read_bytes(), "image/webp")}"', page)
    if (n, k, q) != (1, 1, 1): sys.exit(f"{device.name}: expected one import map, one loadModel() and one poster, found {n}, {k} and {q}")
    if "../" in re.sub(r"base64,[A-Za-z0-9+/=]+", "", page): sys.exit(f"{device.name}: the page still points at a file outside itself")
    return page


if __name__ == "__main__":
    if len(sys.argv) != 3: sys.exit(__doc__)
    out = Path(sys.argv[2]); out.write_text(pack(sys.argv[1]), encoding="utf-8", newline="\n"); print(f"{out} {out.stat().st_size / 1e6:.1f} MB (SendUserFile takes up to 30)")
