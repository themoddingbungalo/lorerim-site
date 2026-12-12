// The Modding Bungalo logo in 3D: its SVG extruded layer by layer (frame, plaque, lettering), lit by
// the gate's orange glow behind it, tilting toward the pointer. Lazy-loaded by BungaloLogo.jsx.
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';

// How far each colour stands out from the back, in world units (the logo is 2 units tall).
// Shapes drawn later in the SVG also sit a hair further forward, so overlaps keep the SVG's order.
const RELIEF = {
  '#6c7376': { depth: 0.1, metal: 0.65, rough: 0.35 }, // steel frame
  '#1e2223': { depth: 0.12, metal: 0.2, rough: 0.7 },
  '#292f32': { depth: 0.14, metal: 0.3, rough: 0.6 }, // plaque and rivets
  '#f3ead6': { depth: 0.2, metal: 0.05, rough: 0.45 }, // lettering
};
const STEP = 0.0012;

const smooth = (a, b, t) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

function buildLogo(svgText) {
  const { paths } = new SVGLoader().parse(svgText);
  const group = new THREE.Group();
  const materials = new Map();
  const box = new THREE.Box3();

  paths.forEach((path, i) => {
    const fill = path.userData.style.fill;
    if (!fill || fill === 'none') return;
    const hex = `#${path.color.getHexString()}`;
    const relief = RELIEF[hex] ?? { depth: 0.14, metal: 0.3, rough: 0.6 };
    if (!materials.has(hex)) {
      materials.set(
        hex,
        new THREE.MeshStandardMaterial({ color: path.color, metalness: relief.metal, roughness: relief.rough })
      );
    }
    const depth = relief.depth + i * STEP;
    SVGLoader.createShapes(path).forEach((shape) => {
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness: 0.012, // z, world units
        bevelSize: 0.8, // in the shape's plane, SVG units
        bevelSegments: 2,
        curveSegments: 10,
      });
      const mesh = new THREE.Mesh(geo, materials.get(hex));
      group.add(mesh);
    });
  });

  // SVG units -> world: y up, centred, 2 units tall. Depths above are in world units, so the
  // geometry's z is divided back out of the SVG scale.
  box.setFromObject(group);
  const size = box.getSize(new THREE.Vector3());
  const k = 2 / size.y;
  const centre = box.getCenter(new THREE.Vector3());
  group.children.forEach((mesh) => {
    const g = mesh.geometry;
    g.translate(-centre.x, -centre.y, 0);
    g.scale(k, -k, 1); // flips y; the z depths were already in world units
    g.computeVertexNormals();
  });
  // the y flip turns the faces inside out; flip the winding back
  group.children.forEach((mesh) => {
    const idx = mesh.geometry.index;
    if (idx) {
      const a = idx.array;
      for (let j = 0; j < a.length; j += 3) [a[j + 1], a[j + 2]] = [a[j + 2], a[j + 1]];
      idx.needsUpdate = true;
    } else {
      const pos = mesh.geometry.attributes.position;
      for (let j = 0; j < pos.count; j += 3) {
        for (let c = 0; c < 3; c++) {
          const t = pos.getComponent(j + 1, c);
          pos.setComponent(j + 1, c, pos.getComponent(j + 2, c));
          pos.setComponent(j + 2, c, t);
        }
      }
      pos.needsUpdate = true;
    }
    mesh.geometry.computeVertexNormals();
  });
  return { group, aspect: size.x / size.y, materials };
}

/**
 * @param canvas  the <canvas> to draw into
 * @param svgText the logo's SVG source
 * @returns {{ setVisible(v:boolean): void, dispose(): void }}
 */
export function createBungaloScene(canvas, svgText) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 40);
  camera.position.z = 7.8;

  scene.add(new THREE.HemisphereLight(0xdfe7ec, 0x131315, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(-2, 3, 5);
  scene.add(key);
  // the gate's glow, from behind and below
  const gate = new THREE.PointLight(0xffa860, 26, 12);
  gate.position.set(0, -0.6, -1.2);
  scene.add(gate);
  const rim = new THREE.DirectionalLight(0xffcc99, 1.6);
  rim.position.set(3, -1, 1.5);
  scene.add(rim);

  const { group, materials } = buildLogo(svgText);
  const pivot = new THREE.Group();
  pivot.add(group);
  scene.add(pivot);

  function layout() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  layout();
  const ro = new ResizeObserver(layout);
  ro.observe(canvas);

  // pointer anywhere over the page, relative to the logo
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const onPointer = (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2)));
    pointer.ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2)));
  };
  window.addEventListener('pointermove', onPointer, { passive: true });

  let raf = 0;
  let visible = false;
  let t0 = 0;
  let last = 0;
  let time = 0;

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!t0) t0 = last = now;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    const intro = smooth(0, 1.4, (now - t0) / 1000);

    pointer.x += (pointer.tx - pointer.x) * 0.06;
    pointer.y += (pointer.ty - pointer.y) * 0.06;

    // swings in from the side on first sight, then sways gently and leans toward the pointer
    pivot.rotation.y = (1 - intro) * -1.1 + Math.sin(time * 0.6) * 0.08 + pointer.x * 0.35;
    pivot.rotation.x = Math.sin(time * 0.45) * 0.04 + pointer.y * 0.25;
    pivot.position.y = Math.sin(time * 0.8) * 0.03;
    gate.intensity = 22 + Math.sin(time * 1.05) * 6;

    renderer.render(scene, camera);
  }

  const start = () => {
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  };
  const onVis = () => (visible && !document.hidden ? start() : stop());
  document.addEventListener('visibilitychange', onVis);

  return {
    setVisible(v) {
      visible = v;
      if (v && t0) t0 = Math.min(t0, performance.now()); // keep the intro from replaying
      onVis();
    },
    dispose() {
      stop();
      ro.disconnect();
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', onVis);
      group.children.forEach((m) => m.geometry.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
    },
  };
}
