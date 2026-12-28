// Load a device's 3D model by name: the .glb here, or the .json that share_devices.py makes for the shared page, because that
// site keeps .glb files from people without an account. It also blocks fetching data: links, so the data is unpacked here.
import { GLTFLoader } from './three/addons/loaders/GLTFLoader.js';

const fromJson = async url => {
  const res = await fetch(url); if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const doc = await res.json(), data = Uint8Array.from(atob(doc.buffers[0].uri.split(',')[1]), c => c.charCodeAt(0)).buffer;
  const unpack = parser => ({ name: 'unpack', loadBufferView: i => { const { byteOffset = 0, byteLength } = parser.json.bufferViews[i]; return Promise.resolve(data.slice(byteOffset, byteOffset + byteLength)); } });
  return new GLTFLoader().register(unpack).parseAsync(doc, '');
};
export const loadModel = async name => (await new GLTFLoader().loadAsync(`${name}.glb`).catch(() => fromJson(`${name}.json`))).scene;
