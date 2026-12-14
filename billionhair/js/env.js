// Studio HDRI (Poly Haven "studio_small_09", CC0), embedded so it works from file://
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/RGBELoader.js';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import hdr from '../assets/studio.hdr';

export function studioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  try {
    const d = new RGBELoader().parse(hdr.buffer.slice(hdr.byteOffset, hdr.byteOffset + hdr.byteLength));
    const t = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type);
    t.flipY = true; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;
    t.mapping = THREE.EquirectangularReflectionMapping;
    t.colorSpace = THREE.LinearSRGBColorSpace;
    t.needsUpdate = true;
    const env = pmrem.fromEquirectangular(t).texture;
    t.dispose();
    return env;
  } catch (e) {
    console.warn('HDRI failed, using room environment', e);
    return pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  }
}
