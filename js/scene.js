import * as THREE from 'three';
import { BALL_COLORS, BALL_COUNT } from './config.js';

export function initScene(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { console.warn('WebGL unavailable', e); return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8877aa, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(4, 6, 8); scene.add(key);
  const rim = new THREE.PointLight(0x5b3dff, 60, 40); rim.position.set(-8, -3, 4); scene.add(rim);
  const warm = new THREE.PointLight(0xff7a3c, 40, 40); warm.position.set(8, 4, 2); scene.add(warm);

  const geo = new THREE.SphereGeometry(1, 48, 32);
  const mat = new THREE.MeshPhysicalMaterial({ roughness: 0.22, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12 });
  const mesh = new THREE.InstancedMesh(geo, mat, BALL_COUNT);
  scene.add(mesh);

  const balls = [];
  const col = new THREE.Color();
  for (let i = 0; i < BALL_COUNT; i++) {
    const r = 0.45 + Math.random() * 0.75;
    balls.push({ p: new THREE.Vector3((Math.random() - .5) * 14, (Math.random() - .5) * 10, (Math.random() - .5) * 4), v: new THREE.Vector3(), r });
    mesh.setColorAt(i, col.set(BALL_COLORS[i % BALL_COLORS.length]));
  }
  mesh.instanceColor.needsUpdate = true;

  const ptr = { x: 0, y: 0, wx: 99, wy: 99, active: false };
  const target = new THREE.Vector3();
  let scale = 1, aspect = 1, scrollV = 0, lastY = scrollY, tNow = 0;
  const dummy = new THREE.Object3D();

  function resize() {
    const w = innerWidth, h = innerHeight; aspect = w / h;
    renderer.setSize(w, h, false);
    camera.aspect = aspect; camera.updateProjectionMatrix();
    scale = Math.min(1, Math.max(0.42, aspect / 1.5));
  }
  addEventListener('resize', resize); resize();

  function onMove(e) {
    const t = e.touches ? e.touches[0] : e;
    ptr.x = t.clientX / innerWidth * 2 - 1; ptr.y = -(t.clientY / innerHeight * 2 - 1); ptr.active = true;
  }
  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('pointerdown', onMove, { passive: true });
  addEventListener('pointerleave', () => { ptr.active = false; });

  function step(dt) {
    const half = Math.tan(THREE.MathUtils.degToRad(20)) * 14;
    ptr.wx = ptr.x * half * aspect; ptr.wy = ptr.y * half;
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const prog = scrollY / max;
    target.set(Math.sin(prog * Math.PI * 5) * 3.6 * Math.min(1, aspect), Math.cos(prog * Math.PI * 3) * 1.6, 0);
    if (prog < 0.08) target.x = (aspect > 1 ? 2.8 : 0) * (1 - prog / 0.08) + target.x * (prog / 0.08);
    const pull = 0.9 / scale;
    for (const b of balls) {
      const rr = b.r * scale;
      b.v.x += (target.x - b.p.x) * pull * dt; b.v.y += (target.y - b.p.y) * pull * dt; b.v.z += (-b.p.z) * 1.2 * dt;
      b.v.y += scrollV * 0.012 * (b.r - 0.8);
      if (ptr.active) {
        const dx = b.p.x - ptr.wx, dy = b.p.y - ptr.wy, d = Math.hypot(dx, dy) || 1, R = 2.6 * scale + rr;
        if (d < R) { const f = (1 - d / R) * 46 * dt; b.v.x += dx / d * f; b.v.y += dy / d * f; }
      }
      b.v.multiplyScalar(1 - 1.6 * dt);
    }
    for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i], c = balls[j];
      const dx = c.p.x - a.p.x, dy = c.p.y - a.p.y, dz = c.p.z - a.p.z;
      const min = (a.r + c.r) * scale, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < min * min && d2 > 1e-6) {
        const d = Math.sqrt(d2), ov = (min - d) * 0.5, nx = dx / d, ny = dy / d, nz = dz / d;
        a.p.x -= nx * ov; a.p.y -= ny * ov; a.p.z -= nz * ov * .3; c.p.x += nx * ov; c.p.y += ny * ov; c.p.z += nz * ov * .3;
        const rel = (c.v.x - a.v.x) * nx + (c.v.y - a.v.y) * ny;
        if (rel < 0) { const k = rel * 0.9; a.v.x += nx * k; a.v.y += ny * k; c.v.x -= nx * k; c.v.y -= ny * k; }
      }
    }
    for (const b of balls) b.p.addScaledVector(b.v, dt);
  }

  function frame(ms) {
    const dt = Math.min(0.033, (ms - tNow) / 1000 || 0.016); tNow = ms;
    scrollV += ((scrollY - lastY) - scrollV) * 0.2; lastY = scrollY;
    step(dt);
    balls.forEach((b, i) => {
      dummy.position.copy(b.p); dummy.scale.setScalar(b.r * scale); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    rim.position.x = -8 + Math.sin(ms / 2200) * 3; warm.position.y = 4 + Math.cos(ms / 1900) * 3;
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return { renderer };
}
