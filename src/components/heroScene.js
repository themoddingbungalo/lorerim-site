// The hero's WebGL layer: the extruded diamond mark, the wordmark's "LR" inside it, and drifting snow.
// Lazy-loaded by Hero.jsx so three.js stays out of the first paint.
import * as THREE from 'three';
import { STROKES, outline } from './emblemShape.js';
import { LR_GLYPHS } from './lrShape.js';

const SNOW = 1100;
const BOX = { x: 14, y: 8, z: 12 }; // half extents of the snow volume

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function buildEmblem() {
  const group = new THREE.Group();
  const strokes = STROKES.map((s, i) => {
    const pts = outline(s);
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], pts[0][1]);
    pts.slice(1).forEach(([x, y]) => shape.lineTo(x, y));
    shape.closePath();
    const depth = i === 4 ? 0.05 : 0.14;
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.018,
      bevelSegments: 2,
    });
    geo.translate(0, 0, -depth / 2 + i * 0.006); // overlapping strokes must not share a face
    const mat = new THREE.MeshStandardMaterial({
      color: 0xdfe3e6,
      metalness: 0.6,
      roughness: 0.3,
      transparent: true,
      opacity: 0,
    });
    const mesh = new THREE.Mesh(geo, mat);
    // Each stroke is drawn in along its own direction.
    const dx = s.to[0] - s.from[0];
    const dy = s.to[1] - s.from[1];
    const len = Math.hypot(dx, dy);
    mesh.userData.dir = [dx / len, dy / len];
    group.add(mesh);
    return mesh;
  });

  // The "LR" monogram, extruded and set slightly in front of the strokes (like the old favicon).
  const LR_H = 0.98;
  const toVecs = (pts) => pts.map(([x, y]) => new THREE.Vector2(x * LR_H, y * LR_H));
  const lrShapes = LR_GLYPHS.map(({ outer, holes }) => {
    const shape = new THREE.Shape(toVecs(outer));
    holes.forEach((h) => shape.holes.push(new THREE.Path(toVecs(h))));
    return shape;
  });
  const LR_DEPTH = 0.12;
  const coreGeo = new THREE.ExtrudeGeometry(lrShapes, {
    depth: LR_DEPTH,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  coreGeo.translate(0, 0, 0.1);
  // Silver faces with near-black sides and bevels: the wordmark's own look, which also keeps the
  // letters readable against the silver strokes. ExtrudeGeometry groups: 0 = faces, 1 = sides.
  const core = new THREE.Mesh(coreGeo, [
    new THREE.MeshStandardMaterial({
      color: 0xf4f6f8,
      emissive: 0x6a7176,
      emissiveIntensity: 0.55,
      metalness: 0.4,
      roughness: 0.24,
      transparent: true,
      opacity: 0,
    }),
    new THREE.MeshStandardMaterial({
      color: 0x1a1d20,
      metalness: 0.4,
      roughness: 0.5,
      transparent: true,
      opacity: 0,
    }),
  ]);
  // A dark drop edge behind, like the wordmark's shadow.
  const edge = new THREE.Mesh(
    coreGeo,
    new THREE.MeshBasicMaterial({ color: 0x0b0c0e, transparent: true, opacity: 0 })
  );
  edge.position.set(0.03, -0.035, -0.04);
  core.add(edge);
  group.add(core);
  return { group, strokes, core, edge };
}

function buildSnow(pixelRatio) {
  const pos = new Float32Array(SNOW * 3);
  const seed = new Float32Array(SNOW);
  for (let i = 0; i < SNOW; i++) {
    pos[i * 3] = (Math.random() * 2 - 1) * BOX.x;
    pos[i * 3 + 1] = (Math.random() * 2 - 1) * BOX.y;
    pos[i * 3 + 2] = (Math.random() * 2 - 1) * BOX.z - 2;
    seed[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uPx: { value: pixelRatio }, uFade: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uTime;
      uniform float uPx;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        float fall = 0.35 + aSeed * 0.55;
        p.y = mod(p.y - uTime * fall + ${BOX.y.toFixed(1)}, ${(BOX.y * 2).toFixed(1)}) - ${BOX.y.toFixed(1)};
        p.x = mod(p.x + uTime * (0.12 + aSeed * 0.2) + sin(uTime * 0.6 + aSeed * 40.0) * 0.25 + ${BOX.x.toFixed(1)}, ${(BOX.x * 2).toFixed(1)}) - ${BOX.x.toFixed(1)};
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float size = 1.5 + fract(aSeed * 7.31) * 3.5;
        gl_PointSize = size * uPx * (9.0 / -mv.z);
        vAlpha = 0.25 + fract(aSeed * 3.7) * 0.6;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uFade;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.05, d) * vAlpha * uFade;
        gl_FragColor = vec4(0.86, 0.9, 0.93, a);
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, mat };
}

/**
 * @param canvas  the <canvas> to draw into (sized by CSS to cover the hero)
 * @param slot    the DOM element the mark should sit in while the hero is at rest
 * @returns {{ setProgress(p:number): void, setVisible(v:boolean): void, dispose(): void }}
 */
export function createHeroScene(canvas, slot) {
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  const CAM_Z = 9;
  camera.position.z = CAM_Z;

  scene.add(new THREE.HemisphereLight(0xdfe7ec, 0x131315, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.6);
  key.position.set(2.5, 3.5, 5);
  scene.add(key);
  const ember = new THREE.DirectionalLight(0xffcc99, 2.2); // Norden's one warm accent
  ember.position.set(-5, -1.5, 2);
  scene.add(ember);
  const cold = new THREE.PointLight(0x76858d, 30, 20);
  cold.position.set(3, -2, 3);
  scene.add(cold);

  const { group, strokes, core, edge } = buildEmblem();
  scene.add(group);
  const snow = buildSnow(pixelRatio);
  scene.add(snow.points);

  // Where the mark rests, in world units, taken from the DOM slot.
  const rest = { x: 0, y: 1, scale: 0.5 };
  let viewH = 1;

  function layout() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    viewH = 2 * CAM_Z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const unit = viewH / h; // world units per CSS pixel at z = 0
    const c = canvas.getBoundingClientRect();
    const s = slot.getBoundingClientRect();
    rest.x = (s.left + s.width / 2 - (c.left + w / 2)) * unit;
    rest.y = -(s.top + s.height / 2 - (c.top + h / 2)) * unit;
    rest.scale = (s.height * unit) / 2.8; // the mark is 2.8 units tall
  }
  layout();
  const ro = new ResizeObserver(layout);
  ro.observe(canvas);
  ro.observe(slot);

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const onPointer = (e) => {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener('pointermove', onPointer, { passive: true });

  let progress = 0;
  let visible = true;
  let raf = 0;
  let t0 = 0;
  let last = 0;
  let time = 0;

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!t0) {
      t0 = now;
      last = now;
    }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    const intro = (now - t0) / 1000;

    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;

    // Strokes draw in one after another.
    strokes.forEach((mesh, i) => {
      const k = smooth(0.15 + i * 0.16, 0.95 + i * 0.16, intro);
      const [dx, dy] = mesh.userData.dir;
      mesh.position.set(-dx * (1 - k) * 1.1, -dy * (1 - k) * 1.1, 0);
      mesh.material.opacity = k;
    });
    const coreIn = smooth(1.1, 1.9, intro);

    // Scrolling flies the camera through the open diamond.
    const p = progress;
    const fly = p * p;
    const calm = 1 - smooth(0, 0.6, p);
    group.position.set(rest.x * (1 - fly), rest.y * (1 - smooth(0, 0.7, p)), fly * (CAM_Z + 1.5));
    group.scale.setScalar(rest.scale * (1 + p * 1.2));
    group.rotation.y = (Math.sin(time * 0.45) * 0.22 + pointer.x * 0.4) * calm;
    group.rotation.x = (Math.sin(time * 0.31) * 0.06 + pointer.y * 0.18) * calm;

    core.rotation.y = Math.sin(time * 0.6) * 0.18;
    core.position.y = Math.sin(time * 0.9) * 0.02;
    const coreK = coreIn * (1 - smooth(0.05, 0.45, p));
    core.scale.setScalar(Math.max(0.0001, coreK));
    core.material.forEach((m) => (m.opacity = coreK));
    edge.material.opacity = coreK;

    snow.mat.uniforms.uTime.value = time;
    snow.mat.uniforms.uFade.value = 1 - smooth(0.55, 1, p);
    snow.points.position.x = -pointer.x * 0.3;

    renderer.render(scene, camera);
  }

  function start() {
    if (!raf) {
      last = 0;
      t0 = t0 || 0;
      raf = requestAnimationFrame((now) => {
        last = now;
        if (!t0) t0 = now;
        frame(now);
      });
    }
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }
  const onVis = () => (document.hidden || !visible ? stop() : start());
  document.addEventListener('visibilitychange', onVis);
  start();

  return {
    setProgress(p) {
      progress = p;
    },
    setVisible(v) {
      visible = v;
      onVis();
    },
    dispose() {
      stop();
      ro.disconnect();
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', onVis);
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) [].concat(o.material).forEach((m) => m.dispose());
      });
      renderer.dispose();
    },
  };
}
