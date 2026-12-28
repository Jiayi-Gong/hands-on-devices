# Hands-on Devices

Medical devices in 3D that students can handle: 23 of them, each with a guided tour, and 18 with "Try it without help".

This teaches how devices work. It does not give advice for a patient.

## What is here

- `gallery/hands-on.html`: the page students open. `gallery/devices.html`: the maker's own page, for trying devices.
- `gallery/<device>-3d/`: one device: its page, its model (`.glb`) and its picture.
- `gallery/learning.js`, `alone.js`, `sound.js`, `device-model.js`, `colour-slider.js`: what every device shares: the tour, the run without help, the sounds, the 3D view and the colour slider.
- `gallery/bench-template/`: the page a new device starts from.
- `gallery/share_devices.py`: gathers the app into one folder, ready to put online.
- `device-tools/`: the browser tests.

## Try it

Serve the `gallery` folder and open `hands-on.html`:

```
python -m http.server 8000 --directory gallery
```

## Tests

```
python -m pytest -q
python gallery/share_devices.py <new folder> hands-on.html
node device-tools/app_test.cjs <that folder> <folder for pictures>
```

The browser tests need Playwright; set `NODE_PATH` to where it is installed. Each file in `device-tools` says at its top what it checks and how to run it.

## 3D models

Every model was made for this project in [Blender](https://www.blender.org), the free 3D program, and saved as glTF (`.glb`). To look inside one or change it, open Blender and choose File, Import, glTF 2.0. The scripts that built the models are not included.

## Sounds

Fifteen recorded sounds were made with ElevenLabs. Its terms allow them inside an app but not as separate files, so `gallery/sound-clips.js` is not in this repository. Without it the app works, and those sounds are silent. The other sounds are made by `sound.js`.

## Licence

© 2026 Jay Gong. You may use, change and share this for any non-commercial purpose, teaching included, if you keep the copyright line and pass on the same terms: the [PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0), in `LICENSE`. To use it commercially, ask first. If you run a copy of your own, put your own feedback form in `FORM` (`gallery/alone.js`), or leave it empty.

The 3D library, three.js, is under the MIT License: see `gallery/three/LICENSE`.

Brand names belong to their owners. No maker of a device has approved or paid for this work.
