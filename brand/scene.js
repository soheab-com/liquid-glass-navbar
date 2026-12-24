// A thick glass tab bar floating in front of a photo, its highlight swollen over one tab. Drawn with three.js, in the
// same way as the brand scenes of Flickroll and Liquid Glass Sheet.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';

const icons = {
  home: 'M3.5 10.5 12 3.5l8.5 7V20.5h-6v-6.5h-5v6.5h-6z',
  calendar: 'M4.5 5.5h15v14.5h-15zM4.5 10.5h15M8.5 3v4M15.5 3v4',
  heart: 'M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z',
  person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20.5a7 7 0 0 1 14 0',
  search: 'M10.5 17.5a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM15.8 15.8 20.5 20.5',
};
function rounded(w, h, r) {
  const shape = new THREE.Shape();
  const [x, y] = [-w / 2, -h / 2];
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  shape.lineTo(x + w, y + h - r);
  shape.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  shape.lineTo(x + r, y + h);
  shape.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  shape.lineTo(x, y + r);
  shape.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return shape;
}
/** A slab with soft edges, lying around z = 0. */
function slab(w, h, r, depth, bevel) {
  const geometry = new THREE.ExtrudeGeometry(rounded(w - bevel * 2, h - bevel * 2, r - bevel), {
    depth: depth - bevel * 2,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 16,
    curveSegments: 48,
  });
  geometry.translate(0, 0, -depth / 2 + bevel);
  return geometry;
}
const glass = (options) =>
  new THREE.MeshPhysicalMaterial({
    color: '#fff8f4',
    transmission: 1,
    roughness: 0.16,
    thickness: 0.6,
    ior: 1.45,
    dispersion: 2,
    attenuationColor: '#ffe3d6',
    attenuationDistance: 5,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.5,
    ...options,
  });
/** An icon as a solid drawing, `size` high. Drawn as see-through, so the glass behind it doesn't bend a second one. */
function drawing(name, size, color, filled) {
  const group = new THREE.Group();
  const { paths } = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${icons[name]}"/></svg>`);
  const style = SVGLoader.getStrokeStyle(2.1, '#fff', 'round', 'round');
  const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false, transparent: true });
  for (const path of paths) {
    if (filled) for (const shape of SVGLoader.createShapes(path)) group.add(new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), material));
    for (const line of path.subPaths) {
      const geometry = SVGLoader.pointsToStroke(line.getPoints(24), style);
      if (geometry) group.add(new THREE.Mesh(geometry, material));
    }
  }
  for (const part of group.children) part.renderOrder = 5;
  group.scale.set(size / 24, -size / 24, 1);
  group.position.set(-size / 2, size / 2, 0);
  const holder = new THREE.Group();
  holder.add(group);
  return holder;
}

export async function draw({ width, height, photo, colors, glow = 0.24, turn, view, look, fov, card, bar, passes = 32 }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.transmissionResolutionScale = 1;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.55;
  const group = new THREE.Group();
  group.rotation.set(...turn);
  scene.add(group);

  // The photo, printed on a card.
  const map = await new THREE.TextureLoader().loadAsync(photo);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const { w, h, r, x = 0, y = 0, bite } = card;
  const face = new THREE.ShapeGeometry(rounded(w, h, r), 48);
  const { position, uv } = face.attributes;
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, bite[0] + (position.getX(i) / w + 0.5) * bite[2], bite[1] + (position.getY(i) / h + 0.5) * bite[3]);
  const print = new THREE.Mesh(face, new THREE.MeshStandardMaterial({ map, roughness: 0.6, envMapIntensity: 0.3 }));
  print.position.set(x, y, 0.051);
  print.receiveShadow = true;
  const back = new THREE.Mesh(slab(w, h, r, 0.1, 0.03), new THREE.MeshStandardMaterial({ color: '#fff1ea', roughness: 0.6 }));
  back.position.set(x, y, 0);
  back.castShadow = true;
  group.add(back, print);

  // The bar: a pill of tabs, and a round one for the action if there's room.
  const { tabs, action, size, step, at, on, depth: out = 0.62 } = bar;
  const long = step * tabs.length + size * 0.24;
  const middle = at[0];
  const pill = new THREE.Mesh(slab(long, size, size / 2, 0.34, 0.15), glass({}));
  pill.position.set(middle, at[1], out);
  group.add(pill);
  const place = (index) => middle + (index - (tabs.length - 1) / 2) * step;
  const front = out + 0.2;
  // The highlight swells past the bar, as it does under a finger.
  const lens = new THREE.Mesh(
    slab(step * 1.34, size * 1.34, size * 0.67, 0.5, 0.24),
    glass({ roughness: 0.02, thickness: 0.9, ior: 1.5, dispersion: 5, attenuationDistance: 12, envMapIntensity: 1.9 }),
  );
  lens.position.set(place(on), at[1], out + 0.26);
  group.add(lens);
  tabs.forEach((name, index) => {
    const icon = drawing(name, size * (index === on ? 0.6 : 0.44), '#ffffff', index === on);
    icon.position.set(place(index), at[1], index === on ? out + 0.53 : front);
    group.add(icon);
  });
  if (action) {
    const round = new THREE.Mesh(slab(size, size, size / 2, 0.34, 0.15), glass({}));
    round.position.set(middle + long / 2 + size * 0.68, at[1], out);
    const icon = drawing(action, size * 0.44, '#ffffff');
    icon.position.set(round.position.x, at[1], front);
    group.add(round, icon);
  }
  // Glass itself would throw a black shadow, so a soft one is painted under it.
  const dark = document.createElement('canvas');
  Object.assign(dark, { width: 512, height: 256 });
  const pen = dark.getContext('2d');
  pen.filter = 'blur(26px)';
  pen.fillStyle = 'rgba(48,8,4,.5)';
  pen.beginPath();
  pen.roundRect(62, 78, 388, 100, 50);
  pen.fill();
  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(long * 1.32, size * 2.56),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(dark), transparent: true, depthWrite: false }),
  );
  shade.position.set(middle, at[1] - size * 0.3, 0.08);
  group.add(shade);

  // The ground is part of the scene, so the glass bends it too.
  const paint = document.createElement('canvas');
  Object.assign(paint, { width: 1024, height: Math.round((1024 * height) / width) });
  const brush = paint.getContext('2d');
  const light = brush.createRadialGradient(paint.width * glow, 0, 0, paint.width * glow, 0, Math.hypot(paint.width, paint.height));
  for (const [stop, color] of colors.ground) light.addColorStop(stop, color);
  brush.fillStyle = light;
  brush.fillRect(0, 0, paint.width, paint.height);
  const evening = new THREE.CanvasTexture(paint);
  evening.colorSpace = THREE.SRGBColorSpace;
  const depth = view[2] + 1.6;
  const tall = 2 * depth * Math.tan((fov * Math.PI) / 360) * 1.06;
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry((tall * width) / height, tall),
    new THREE.MeshBasicMaterial({ map: evening, toneMapped: false }),
  );
  sky.position.set(view[0], view[1], -1.6);
  scene.add(sky);

  const lamp = new THREE.DirectionalLight('#fff3e6', 1.35);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  Object.assign(lamp.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 0.1, far: 30 });
  scene.add(lamp);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color: '#2c0503', opacity: 0.42 }));
  wall.position.z = -1.1;
  wall.receiveShadow = true;
  scene.add(wall);
  const rim = new THREE.DirectionalLight('#ffd9c4', 1.1);
  rim.position.set(4, 5, 3);
  scene.add(rim);

  // Many passes with a moving lamp and a shifted grid: soft shadows and smooth edges.
  const camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 60);
  camera.position.set(...view);
  camera.lookAt(...look);
  const sum = new Float32Array(width * height * 3);
  const bytes = new Uint8Array(width * height * 4);
  const gl = renderer.getContext();
  for (let i = 0; i < passes; i++) {
    const angle = i * 2.39996;
    const far = Math.sqrt((i + 0.5) / passes) * 1.6;
    lamp.position.set(-3 + Math.cos(angle) * far, 6 + Math.sin(angle) * far, 7);
    camera.setViewOffset(width, height, ((i * 0.7549) % 1) - 0.5, ((i * 0.5698) % 1) - 0.5, width, height);
    renderer.render(scene, camera);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    for (let p = 0, s = 0; p < bytes.length; p += 4) for (let c = 0; c < 3; c++) sum[s++] += bytes[p + c];
  }
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const page = canvas.getContext('2d');
  const image = page.createImageData(width, height);
  for (let row = 0; row < height; row++)
    for (let col = 0; col < width; col++) {
      const from = ((height - 1 - row) * width + col) * 3;
      const to = (row * width + col) * 4;
      for (let c = 0; c < 3; c++) image.data[to + c] = sum[from + c] / passes;
      image.data[to + 3] = 255;
    }
  page.putImageData(image, 0, 0);
  return canvas;
}
window.draw = draw;
