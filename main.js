import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CONFIG } from './cards.js';

const isCoarse = matchMedia('(pointer: coarse)').matches;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isSmall = Math.min(innerWidth, innerHeight) < 600;

/* ---------------- Text từ config ---------------- */
document.querySelectorAll('[data-crush]').forEach((el) => (el.textContent = CONFIG.crushName));
document.querySelectorAll('[data-from]').forEach((el) => (el.textContent = CONFIG.fromName));
document.getElementById('year').textContent = new Date().getFullYear();
if (isCoarse) {
  document.getElementById('hint').textContent = 'Dùng 2 ngón để xoay/zoom • Chạm vào ảnh để mở thiệp';
}

/* =========================================================
   1. TUYẾT 2D (nền cho phần thiệp)
   ========================================================= */
(function snow2D() {
  const c = document.getElementById('snow2d');
  const ctx = c.getContext('2d');
  let w, h, flakes;
  const count = isSmall ? 70 : 140;
  function reset() {
    const dpr = Math.min(devicePixelRatio, 2);
    w = innerWidth;
    h = innerHeight;
    c.width = w * dpr;
    c.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    flakes = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 2.6 + 0.8,
      s: Math.random() * 0.8 + 0.4,
      p: Math.random() * Math.PI * 2,
    }));
  }
  function draw() {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const f of flakes) {
      if (!reduceMotion) {
        f.y += f.s;
        f.p += 0.01;
        f.x += Math.sin(f.p) * 0.4;
        if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
      }
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!reduceMotion) requestAnimationFrame(draw);
  }
  addEventListener('resize', reset);
  reset();
  draw();
})();

/* =========================================================
   2. HELPERS: ảnh, placeholder, texture
   ========================================================= */
function makePlaceholder(i, path = '') {
  const c = document.createElement('canvas');
  c.width = c.height = 600;
  const g = c.getContext('2d');
  const hues = [[340, 15], [285, 335], [205, 260], [15, 45], [150, 195], [300, 350]];
  const [h1, h2] = hues[i % hues.length];
  const grd = g.createLinearGradient(0, 0, 600, 600);
  grd.addColorStop(0, `hsl(${h1} 85% 68%)`);
  grd.addColorStop(1, `hsl(${h2} 70% 45%)`);
  g.fillStyle = grd;
  g.fillRect(0, 0, 600, 600);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '200px serif';
  g.fillText('💖', 300, 250);
  g.fillStyle = '#fff';
  g.font = '700 38px "Be Vietnam Pro", sans-serif';
  g.fillText(`Ảnh crush #${i + 1}`, 300, 440);
  g.font = '24px "Be Vietnam Pro", sans-serif';
  g.globalAlpha = 0.85;
  g.fillText(path || 'Thêm ảnh của bạn', 300, 490);
  return c.toDataURL('image/jpeg', 0.9);
}

function loadImage(src, i) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => {
      const p = new Image();
      p.onload = () => resolve(p);
      p.src = makePlaceholder(i, src);
    };
    img.src = src;
  });
}

function drawCover(g, img, x, y, w, h) {
  const r = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / r, sh = h / r;
  const sx = (img.naturalWidth - sw) / 2, sy = (img.naturalHeight - sh) / 2;
  g.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function glowTexture(inner = 0.25) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(inner, 'rgba(255,255,255,0.8)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* =========================================================
   3. SCENE 3D
   ========================================================= */
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isSmall, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, isSmall ? 1.5 : 2));
renderer.shadowMap.enabled = !isSmall;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
const bgColor = new THREE.Color('#0a1830');
scene.background = bgColor;
scene.fog = new THREE.Fog(bgColor, 16, 48);

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 300);
camera.position.set(0, 5.5, 14);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 3.2, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.autoRotate = !reduceMotion;
controls.autoRotateSpeed = 0.7;
controls.minDistance = 7;
controls.maxDistance = 32;
controls.minPolarAngle = 0.25;
controls.maxPolarAngle = Math.PI * 0.52;
if (isCoarse) {
  // 1 ngón: cuộn trang bình thường; 2 ngón: xoay + zoom cây
  controls.touches = { ONE: null, TWO: THREE.TOUCH.DOLLY_ROTATE };
  canvas.style.touchAction = 'pan-y';
} else {
  // Giữ cuộn chuột cho việc cuộn trang
  controls.enableZoom = false;
}

/* ---------- Ánh sáng ---------- */
scene.add(new THREE.HemisphereLight('#9cc4ff', '#f2f6ff', 0.9));
const moonLight = new THREE.DirectionalLight('#d6e6ff', 1.6);
moonLight.position.set(6, 14, 8);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(1024, 1024);
Object.assign(moonLight.shadow.camera, { left: -8, right: 8, top: 10, bottom: -4, near: 1, far: 40 });
moonLight.shadow.bias = -0.0005;
scene.add(moonLight);
const warm = new THREE.PointLight('#ff9a4a', 10, 14, 2);
warm.position.set(0, 1.4, 3.2);
scene.add(warm);

/* ---------- Mặt đất tuyết ---------- */
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(60, 64),
  new THREE.MeshStandardMaterial({ color: '#e9f1ff', roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// gò tuyết
const moundMat = new THREE.MeshStandardMaterial({ color: '#f4f8ff', roughness: 1 });
for (let i = 0; i < 14; i++) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), moundMat);
  const a = Math.random() * Math.PI * 2, r = 5 + Math.random() * 10;
  m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
  m.scale.set(1 + Math.random() * 2, 0.25 + Math.random() * 0.35, 1 + Math.random() * 2);
  m.receiveShadow = true;
  scene.add(m);
}

/* ---------- Cây thông chính ---------- */
const tree = new THREE.Group();
scene.add(tree);

const layers = [];
for (let i = 0; i < 6; i++) {
  const R = 2.7 - i * 0.42;
  const h = 2.0 - i * 0.15;
  const cy = 1.6 + i * 0.8;
  layers.push({ R, h, bottom: cy - h / 2, top: cy + h / 2, cy });
}
const greens = ['#16502c', '#1a5c32', '#1d6838', '#20733e', '#247f44', '#288b4a'];
layers.forEach((L, i) => {
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(L.R, L.h, 28, 1),
    new THREE.MeshStandardMaterial({ color: greens[i], roughness: 0.75, flatShading: true })
  );
  cone.position.y = L.cy;
  cone.rotation.y = Math.random() * Math.PI;
  cone.castShadow = cone.receiveShadow = true;
  tree.add(cone);

  // viền tuyết dưới mỗi tầng
  const snowRing = new THREE.Mesh(
    new THREE.TorusGeometry(L.R * 0.93, 0.07, 6, 40),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 })
  );
  snowRing.rotation.x = Math.PI / 2;
  snowRing.position.y = L.bottom + 0.08;
  tree.add(snowRing);
});

// bán kính bề mặt cây tại độ cao y
function surfaceR(y) {
  let r = 0;
  for (const L of layers) {
    if (y >= L.bottom && y <= L.top) r = Math.max(r, (L.R * (L.top - y)) / L.h);
  }
  return r;
}

const trunk = new THREE.Mesh(
  new THREE.CylinderGeometry(0.3, 0.42, 0.9, 12),
  new THREE.MeshStandardMaterial({ color: '#5b3a1e', roughness: 0.9 })
);
trunk.position.y = 0.45;
trunk.castShadow = true;
tree.add(trunk);

/* ---------- Quả châu ---------- */
const ornamentGeo = new THREE.SphereGeometry(0.13, 16, 12);
const ornamentMats = ['#e63946', '#ffd166', '#c0c8d8', '#4d8dff', '#ff7ab6'].map(
  (c) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.7, roughness: 0.22, emissive: c, emissiveIntensity: 0.12 })
);
layers.forEach((L) => {
  const n = Math.round(L.R * 4.5);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + Math.random() * 0.4;
    const y = L.bottom + 0.22 + Math.random() * 0.25;
    const r = surfaceR(y) + 0.06;
    const o = new THREE.Mesh(ornamentGeo, ornamentMats[(k + Math.floor(L.cy * 3)) % ornamentMats.length]);
    o.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    o.castShadow = true;
    tree.add(o);
  }
});

/* ---------- Dây đèn xoắn ốc (lấp lánh) ---------- */
const glowTex = glowTexture();
const garlandN = isSmall ? 240 : 360;
const gPos = new Float32Array(garlandN * 3);
const gCol = new Float32Array(garlandN * 3);
const gBase = [];
const gPhase = [];
const lightColors = ['#ffdf7a', '#ff5a6e', '#7ad8ff', '#a8ff8a', '#ffffff'].map((c) => new THREE.Color(c));
for (let i = 0; i < garlandN; i++) {
  const strand = i % 2;
  const t = Math.floor(i / 2) / (garlandN / 2);
  const y = 0.75 + t * 5.4;
  const a = t * Math.PI * 2 * 6 + strand * Math.PI;
  const r = surfaceR(y) + 0.08;
  gPos.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3);
  const c = lightColors[i % lightColors.length];
  gBase.push(c);
  gPhase.push(Math.random() * Math.PI * 2);
  gCol.set([c.r, c.g, c.b], i * 3);
}
const garlandGeo = new THREE.BufferGeometry();
garlandGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
garlandGeo.setAttribute('color', new THREE.BufferAttribute(gCol, 3));
const garland = new THREE.Points(
  garlandGeo,
  new THREE.PointsMaterial({
    size: 0.32, map: glowTex, vertexColors: true, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending,
  })
);
tree.add(garland);

/* ---------- Ngôi sao ---------- */
function starShape(outer = 0.5, inner = 0.21) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return s;
}
const starGeo = new THREE.ExtrudeGeometry(starShape(), {
  depth: 0.12, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2,
});
starGeo.center();
const star = new THREE.Mesh(
  starGeo,
  new THREE.MeshStandardMaterial({ color: '#ffd54a', emissive: '#ffb300', emissiveIntensity: 1.3, metalness: 0.4, roughness: 0.3 })
);
star.position.y = 6.62;
tree.add(star);
const starGlow = new THREE.Sprite(
  new THREE.SpriteMaterial({ map: glowTex, color: '#ffdd88', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
);
starGlow.scale.setScalar(2.4);
starGlow.position.y = 6.62;
tree.add(starGlow);
const starLight = new THREE.PointLight('#ffcf70', 12, 9, 2);
starLight.position.y = 6.4;
tree.add(starLight);

/* ---------- Hộp quà ---------- */
const giftColors = [['#d62839', '#ffd166'], ['#1b6ec2', '#ffffff'], ['#7b2cbf', '#ffd166'], ['#2a9d8f', '#e63946'], ['#f4a261', '#2b2d42']];
const ribbonMatCache = {};
giftColors.forEach(([box, rib], i) => {
  const s = 0.45 + Math.random() * 0.3;
  const g = new THREE.Group();
  const boxMesh = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), new THREE.MeshStandardMaterial({ color: box, roughness: 0.5 }));
  boxMesh.castShadow = boxMesh.receiveShadow = true;
  const rm = (ribbonMatCache[rib] ??= new THREE.MeshStandardMaterial({ color: rib, roughness: 0.3, metalness: 0.3 }));
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(s * 1.02, s * 1.02, s * 0.16), rm);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(s * 0.16, s * 1.02, s * 1.02), rm);
  const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(s * 0.12, s * 0.04, 40, 6, 2, 3), rm);
  bow.position.y = s / 2 + s * 0.08;
  g.add(boxMesh, r1, r2, bow);
  const a = (i / giftColors.length) * Math.PI * 2 + 0.4;
  const rad = 1.5 + Math.random() * 0.7;
  g.position.set(Math.cos(a) * rad, s / 2, Math.sin(a) * rad);
  g.rotation.y = Math.random() * Math.PI;
  scene.add(g);
});

/* ---------- Rừng thông phía xa ---------- */
const farTreeMat = new THREE.MeshStandardMaterial({ color: '#123d26', roughness: 0.9, flatShading: true });
const farSnowMat = new THREE.MeshStandardMaterial({ color: '#f2f7ff', roughness: 1, flatShading: true });
const farCount = isSmall ? 18 : 30;
for (let i = 0; i < farCount; i++) {
  const g = new THREE.Group();
  const sc = 0.8 + Math.random() * 1.4;
  for (let k = 0; k < 3; k++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(1.6 - k * 0.4, 1.8, 7), farTreeMat);
    c.position.y = 1.2 + k * 1.0;
    const cap = new THREE.Mesh(new THREE.ConeGeometry((1.6 - k * 0.4) * 0.45, 0.8, 7), farSnowMat);
    cap.position.y = c.position.y + 0.5;
    g.add(c, cap);
  }
  const a = Math.random() * Math.PI * 2;
  const r = 16 + Math.random() * 18;
  g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
  g.scale.setScalar(sc);
  scene.add(g);
}

/* ---------- Bầu trời: sao + trăng ---------- */
{
  const n = 700;
  const p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const th = Math.random() * Math.PI * 2;
    const ph = Math.random() * Math.PI * 0.45;
    const r = 120;
    p.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) + 5, r * Math.sin(ph) * Math.sin(th)], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({
    size: 0.9, map: glowTex, color: '#dfe9ff', transparent: true, depthWrite: false, fog: false,
  })));

  const mc = document.createElement('canvas');
  mc.width = mc.height = 256;
  const mg = mc.getContext('2d');
  const grd = mg.createRadialGradient(128, 128, 30, 128, 128, 128);
  grd.addColorStop(0, 'rgba(255,250,230,1)');
  grd.addColorStop(0.36, 'rgba(255,248,220,1)');
  grd.addColorStop(0.42, 'rgba(255,240,200,0.35)');
  grd.addColorStop(1, 'rgba(255,240,200,0)');
  mg.fillStyle = grd;
  mg.fillRect(0, 0, 256, 256);
  const mt = new THREE.CanvasTexture(mc);
  mt.colorSpace = THREE.SRGBColorSpace;
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, fog: false, transparent: true, depthWrite: false }));
  moon.position.set(-40, 45, -80);
  moon.scale.setScalar(26);
  scene.add(moon);
}

/* ---------- Tuyết rơi 3D ---------- */
const snowN = isSmall ? 1000 : 2200;
const snowPos = new Float32Array(snowN * 3);
const snowVel = new Float32Array(snowN);
const snowPhase = new Float32Array(snowN);
for (let i = 0; i < snowN; i++) {
  snowPos.set([(Math.random() - 0.5) * 44, Math.random() * 26, (Math.random() - 0.5) * 44], i * 3);
  snowVel[i] = 0.6 + Math.random() * 1.1;
  snowPhase[i] = Math.random() * Math.PI * 2;
}
const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
const snow = new THREE.Points(
  snowGeo,
  new THREE.PointsMaterial({ size: 0.16, map: glowTexture(0.45), color: '#ffffff', transparent: true, depthWrite: false, opacity: 0.95 })
);
scene.add(snow);

/* =========================================================
   4. ẢNH POLAROID BAY QUANH CÂY
   ========================================================= */
const polaroidGroup = new THREE.Group();
scene.add(polaroidGroup);
let ringR = 4.3;

function makePolaroidTexture(img, title) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 630;
  const g = c.getContext('2d');
  g.fillStyle = '#fffaf2';
  g.fillRect(0, 0, c.width, c.height);
  drawCover(g, img, 26, 26, 460, 460);
  g.fillStyle = '#c8143c';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '700 54px "Dancing Script", cursive';
  let text = title || '';
  while (g.measureText(text).width > 460 && text.length > 3) text = text.slice(0, -2) + '…';
  g.fillText(text, 256, 560);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

const polaroidGeo = new THREE.PlaneGeometry(1.2, 1.48);
function buildPolaroids(cards) {
  polaroidGroup.children.forEach((m) => { m.material.map.dispose(); m.material.dispose(); });
  polaroidGroup.clear();
  const n = cards.length;
  cards.forEach((card, i) => {
    const mesh = new THREE.Mesh(
      polaroidGeo,
      new THREE.MeshBasicMaterial({ map: makePolaroidTexture(card.img, card.title), side: THREE.DoubleSide, toneMapped: false })
    );
    const a = (i / n) * Math.PI * 2;
    mesh.userData = { index: i, angle: a, baseY: 2.1 + (i % 3) * 1.05, phase: Math.random() * Math.PI * 2 };
    polaroidGroup.add(mesh);
  });
  layoutPolaroids();
}
function layoutPolaroids() {
  polaroidGroup.children.forEach((m) => {
    m.position.set(Math.cos(m.userData.angle) * ringR, m.userData.baseY, Math.sin(m.userData.angle) * ringR);
  });
}

/* ---------- Click / hover ảnh ---------- */
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let hovered = null;
function pick(e) {
  const rect = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  return raycaster.intersectObjects(polaroidGroup.children, false)[0]?.object ?? null;
}
let down = null;
canvas.addEventListener('pointerdown', (e) => (down = { x: e.clientX, y: e.clientY }));
canvas.addEventListener('pointerup', (e) => {
  if (!down) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
  down = null;
  if (moved > 8) return;
  const hit = pick(e);
  if (hit) openCard(hit.userData.index);
});
canvas.addEventListener('pointercancel', () => (down = null));
if (!isCoarse) {
  canvas.addEventListener('pointermove', (e) => {
    hovered = pick(e);
    canvas.classList.toggle('hovering', !!hovered);
  });
  canvas.addEventListener('pointerleave', () => { hovered = null; canvas.classList.remove('hovering'); });
}

/* ---------- Resize (responsive) ---------- */
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  const aspect = w / h;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  // màn dọc (điện thoại) -> lùi camera xa hơn + thu vòng ảnh lại
  ringR = aspect < 0.8 ? 3.5 : 4.3;
  const dist = aspect < 1 ? 13.5 / Math.pow(aspect, 0.7) : 13.5;
  const offset = camera.position.clone().sub(controls.target).setLength(Math.min(dist, controls.maxDistance));
  camera.position.copy(controls.target).add(offset);
  layoutPolaroids();
}
new ResizeObserver(resize).observe(canvas);

/* ---------- Chỉ render khi hero hiển thị ---------- */
let running = true;
new IntersectionObserver(([entry]) => (running = entry.isIntersecting)).observe(canvas);

/* ---------- Animation loop ---------- */
const clock = new THREE.Clock();
const tmpCol = new THREE.Color();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (!running) return;
  const t = clock.elapsedTime;
  const motion = reduceMotion ? 0.2 : 1;

  // đèn nhấp nháy
  for (let i = 0; i < garlandN; i++) {
    const k = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 3 + gPhase[i]));
    tmpCol.copy(gBase[i]).multiplyScalar(k);
    gCol[i * 3] = tmpCol.r; gCol[i * 3 + 1] = tmpCol.g; gCol[i * 3 + 2] = tmpCol.b;
  }
  garlandGeo.attributes.color.needsUpdate = true;

  // sao
  star.rotation.y += dt * 1.2 * motion;
  const pulse = 1 + Math.sin(t * 2.5) * 0.12;
  starGlow.scale.setScalar(2.4 * pulse);
  starLight.intensity = 12 * pulse;

  // tuyết
  for (let i = 0; i < snowN; i++) {
    const ix = i * 3;
    snowPos[ix + 1] -= snowVel[i] * dt * motion;
    snowPos[ix] += Math.sin(t * 0.8 + snowPhase[i]) * 0.25 * dt * motion;
    if (snowPos[ix + 1] < 0) {
      snowPos[ix + 1] = 26;
      snowPos[ix] = (Math.random() - 0.5) * 44;
      snowPos[ix + 2] = (Math.random() - 0.5) * 44;
    }
  }
  snowGeo.attributes.position.needsUpdate = true;

  // ảnh bay
  polaroidGroup.rotation.y -= dt * 0.12 * motion;
  for (const m of polaroidGroup.children) {
    const u = m.userData;
    m.position.y = u.baseY + Math.sin(t * 1.2 + u.phase) * 0.15;
    m.lookAt(camera.position);
    m.rotateZ(Math.sin(t * 0.9 + u.phase) * 0.08);
    const target = m === hovered ? 1.18 : 1;
    m.scale.setScalar(THREE.MathUtils.lerp(m.scale.x, target, 0.15));
  }

  controls.update(dt);
  renderer.render(scene, camera);
}

/* =========================================================
   5. THIỆP (grid + dialog)
   ========================================================= */
const grid = document.getElementById('grid');
const dialog = document.getElementById('cardDialog');
const dlgImg = document.getElementById('dlgImg');
const dlgTitle = document.getElementById('dlgTitle');
const dlgMsg = document.getElementById('dlgMsg');
let cards = [];
let current = 0;

function buildGrid(list) {
  grid.replaceChildren(
    ...list.map((c, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'card';
      btn.style.setProperty('--tilt', `${(i % 2 ? 1 : -1) * (1.5 + (i % 3))}deg`);
      btn.style.setProperty('--i', i);
      const inner = document.createElement('span');
      inner.className = 'card-inner';
      const img = document.createElement('img');
      img.src = c.url;
      img.alt = c.title || `Ảnh ${i + 1}`;
      img.loading = 'lazy';
      img.decoding = 'async';
      const title = document.createElement('span');
      title.className = 'card-title';
      title.textContent = c.title;
      inner.append(img, title);
      btn.append(inner);
      btn.addEventListener('click', () => openCard(i));
      return btn;
    })
  );
}

function fillDialog(i) {
  const c = cards[i];
  current = i;
  dlgImg.src = c.url;
  dlgImg.alt = c.title || '';
  dlgTitle.textContent = c.title;
  dlgMsg.textContent = c.message;
}
function openCard(i) {
  if (!cards[i]) return;
  fillDialog(i);
  if (!dialog.open) dialog.showModal();
}
document.getElementById('prevBtn').addEventListener('click', () => fillDialog((current - 1 + cards.length) % cards.length));
document.getElementById('nextBtn').addEventListener('click', () => fillDialog((current + 1) % cards.length));
dialog.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') document.getElementById('prevBtn').click();
  if (e.key === 'ArrowRight') document.getElementById('nextBtn').click();
});

// Fallback light-dismiss cho trình duyệt chưa hỗ trợ closedby (Safari)
if (!('closedBy' in HTMLDialogElement.prototype)) {
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    const inside = r.top <= e.clientY && e.clientY <= r.bottom && r.left <= e.clientX && e.clientX <= r.right;
    if (!inside) dialog.close();
  });
}

async function renderCards() {
  cards = await Promise.all(
    CONFIG.cards.map((c, i) => loadImage(c.src, i).then((img) => ({ ...c, img, url: img.src })))
  );
  buildPolaroids(cards);
  buildGrid(cards);
}

/* =========================================================
   6. NHẠC NỀN (bắt đầu từ giây 35)
   ========================================================= */
const MUSIC_SRC = 'music/bg.mp3';
const MUSIC_START = 35; // giây bắt đầu phát (và khi lặp lại)
const bgm = new Audio();
bgm.volume = 0.6;
bgm.preload = 'auto';
const musicBtn = document.getElementById('musicBtn');

// Tải nguyên file thành blob để tua tới giây 35 hoạt động trên mọi server
const musicReady = fetch(MUSIC_SRC)
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); })
  .then((b) => { bgm.src = URL.createObjectURL(b); })
  .catch(() => { bgm.src = MUSIC_SRC; })
  .then(() => new Promise((res) => {
    if (bgm.readyState >= 1) return res();
    bgm.addEventListener('loadedmetadata', res, { once: true });
    bgm.addEventListener('error', res, { once: true });
  }));

function setMusicUI(on) { musicBtn.setAttribute('aria-pressed', String(on)); }
function playMusic(fromStart = false) {
  if (fromStart || bgm.currentTime < MUSIC_START) bgm.currentTime = MUSIC_START;
  bgm.play().then(() => setMusicUI(true)).catch(() => setMusicUI(false));
}
bgm.addEventListener('ended', () => playMusic(true)); // lặp lại từ giây 35
bgm.addEventListener('pause', () => setMusicUI(false));
bgm.addEventListener('play', () => setMusicUI(true));

let userPaused = false;
musicBtn.addEventListener('click', () => {
  if (bgm.paused) { userPaused = false; playMusic(); }
  else { userPaused = true; bgm.pause(); }
});
// tạm dừng khi chuyển tab, quay lại thì phát tiếp
document.addEventListener('visibilitychange', () => {
  if (musicBtn.hidden) return;
  if (document.hidden) bgm.pause();
  else if (!userPaused) playMusic();
});

/* =========================================================
   7. KHỞI ĐỘNG
   ========================================================= */
(async function init() {
  try {
    await Promise.all([
      document.fonts.load('700 54px "Dancing Script"'),
      document.fonts.load('700 38px "Be Vietnam Pro"'),
    ]);
  } catch { /* bỏ qua nếu font lỗi */ }
  await renderCards();
  resize();
  animate();
  // chờ nhạc tải xong (tối đa 10s) rồi hiện nút "Mở quà"
  await Promise.race([musicReady, new Promise((r) => setTimeout(r, 10000))]);
  const loader = document.getElementById('loader');
  const openBtn = document.getElementById('openBtn');
  document.getElementById('loaderText').textContent = 'Có một món quà nhỏ dành cho ông nè...';
  openBtn.hidden = false;
  openBtn.focus();
  openBtn.addEventListener('click', () => {
    playMusic(true); // trình duyệt chỉ cho phát nhạc sau khi người dùng bấm
    musicBtn.hidden = false;
    loader.classList.add('done');
  }, { once: true });
})();
