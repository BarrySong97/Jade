/**
 * @purpose 年终总结 2026：带塑封壳的 3D 驾照
 * @role    scene.astro 在页面空闲时依次加载，画进 #license
 * @deps    three、license.webp
 * @gotcha  出场只侧一下，回滚不再动（用户要求）；卡面已处理过隐私，别换成原照片
 */
/* 驾照：一张真有厚度的卡，外面套着透明塑封壳。第一次滑到时轻轻侧一下，动完就停住，再滚也不动；按住左右（电脑上也能上下）拨着看，松手停在原处，双击回正。只在动的时候才重画。 */
import * as THREE from "three";
import cardUrl from "@/assets/year-2026/license.webp?url";
const cv = document.querySelector("#license canvas"),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
R.setClearAlpha(0);
const scene = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(17, 1, 0.1, 50);
// 反光用的小影棚：灰墙 + 两块柔光板
{
  const s = new THREE.Scene(),
    box = new THREE.BoxGeometry(1, 1, 1),
    add = (c, k, x, y, z, w, h, d, side = THREE.FrontSide) => {
      const m = new THREE.Mesh(
        box,
        new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side }),
      );
      m.position.set(x, y, z);
      m.scale.set(w, h, d);
      s.add(m);
    };
  add("#dfe6e3", 0.55, 0, 0, 0, 20, 20, 20, THREE.BackSide);
  add("#ffffff", 5, -6, 5, 5, 2.2, 7, 0.2);
  add("#eaf4ff", 3, 7, 1, 3, 0.2, 8, 2);
  const g = new THREE.PMREMGenerator(R);
  scene.environment = g.fromScene(s, 0.03).texture;
  g.dispose();
}
const W3 = 2.7,
  H3 = (W3 * 910) / 1350,
  SW = W3 + 0.2,
  SH = H3 + 0.19;
// 圆角薄片：宽、高、厚、圆角、倒边
function slab(w, h, T, r, b) {
  const sh = new THREE.Shape(),
    x = w / 2 - b,
    y = h / 2 - b,
    q = r - b;
  sh.moveTo(-x + q, -y);
  sh.lineTo(x - q, -y);
  sh.absarc(x - q, -y + q, q, -Math.PI / 2, 0);
  sh.lineTo(x, y - q);
  sh.absarc(x - q, y - q, q, 0, Math.PI / 2);
  sh.lineTo(-x + q, y);
  sh.absarc(-x + q, y - q, q, Math.PI / 2, Math.PI);
  sh.lineTo(-x, -y + q);
  sh.absarc(-x + q, -y + q, q, Math.PI, Math.PI * 1.5);
  const g = new THREE.ExtrudeGeometry(sh, {
    depth: T - b * 2,
    bevelEnabled: true,
    bevelSize: b,
    bevelThickness: b,
    bevelSegments: 5,
    curveSegments: 20,
  });
  g.translate(0, 0, -T / 2 + b);
  const p = g.attributes.position,
    u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
}
const face = new THREE.MeshPhysicalMaterial({
  roughness: 0.5,
  clearcoat: 1,
  clearcoatRoughness: 0.09,
  envMapIntensity: 0.55,
});
const edge = new THREE.MeshPhysicalMaterial({
  color: "#a9cfbd",
  roughness: 0.25,
  clearcoat: 1,
  envMapIntensity: 0.9,
});
const card = new THREE.Group();
scene.add(card);
card.add(new THREE.Mesh(slab(W3, H3, 0.03, 0.1, 0.006), [face, edge]));
// 透明塑封壳：先画背面那层，再画卡，最后画正面那层；面几乎全透，只有边上看得出是塑料
const film = (side, a, e) =>
  [a, e].map(
    (opacity, i) =>
      new THREE.MeshPhysicalMaterial({
        color: i ? "#a9c4bd" : "#d5e6e1",
        roughness: 0.08,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        envMapIntensity: i ? 1 : 0.6,
        transparent: true,
        opacity,
        side,
        depthWrite: false,
      }),
  );
const shell = slab(SW, SH, 0.07, 0.17, 0.02);
for (const [side, a, e, o] of [
  [THREE.BackSide, 0.16, 0.3, -1],
  [THREE.FrontSide, 0.07, 0.5, 2],
]) {
  const m = new THREE.Mesh(shell, film(side, a, e));
  m.renderOrder = o;
  card.add(m);
}
const key = new THREE.DirectionalLight("#fffaf2", 1.5);
key.position.set(-2.5, 3, 5);
scene.add(key, new THREE.AmbientLight("#ffffff", 1.15));
// 脚下一团软影子
const sc = document.createElement("canvas");
sc.width = sc.height = 128;
{
  const c = sc.getContext("2d"),
    g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(24,52,44,${0.42 * (1 - i / 8) ** 2})`);
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
}
const shade = new THREE.Mesh(
  new THREE.PlaneGeometry(1, 1),
  new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(sc),
    transparent: true,
    depthWrite: false,
  }),
);
shade.rotation.x = -Math.PI / 2;
shade.position.y = -1.2;
scene.add(shade);

const HOME = { y: -0.46, p: 0.1 },
  want = { ...HOME },
  now = { y: -0.91, p: 0.1 };
let hold = null,
  raf = 0,
  W = 0,
  H = 0,
  D = 0,
  last = 0;
// 出场那一下：off 从 -.45 走到 0，只走一次
let off = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : -0.45,
  t0 = 0;
const goal = () => clamp(want.y + off, -1.3, 1.3);
const wake = () => {
  raf ||= requestAnimationFrame(draw);
};
cv.addEventListener("pointerdown", (e) => {
  if (e.button || hold) return;
  hold = { id: e.pointerId, x: e.clientX, y: e.clientY };
  want.y += off;
  off = 0;
  t0 = 0;
  cv.setPointerCapture(e.pointerId);
});
cv.addEventListener("pointermove", (e) => {
  if (e.pointerId !== hold?.id) return;
  want.y = clamp(want.y + (e.clientX - hold.x) * 0.0075, -1.3, 1.3);
  if (e.pointerType !== "touch") want.p = clamp(want.p + (e.clientY - hold.y) * 0.006, -0.3, 0.36);
  hold.x = e.clientX;
  hold.y = e.clientY;
  wake();
});
for (const n of ["pointerup", "pointercancel"])
  cv.addEventListener(n, (e) => {
    if (e.pointerId === hold?.id) hold = null;
  });
cv.addEventListener("dblclick", () => {
  Object.assign(want, HOME);
  wake();
});
function draw(ms) {
  raf = 0;
  const w = cv.clientWidth,
    h = cv.clientHeight,
    dt = Math.min(0.05, (ms - last) / 1000);
  last = ms;
  if (!w || !h) return;
  if (w !== W || h !== H || D !== devicePixelRatio) {
    W = w;
    H = h;
    D = devicePixelRatio;
    R.setPixelRatio(Math.min(D || 1, 2));
    R.setSize(W, H, false);
    cam.aspect = W / H;
    const t = Math.tan((cam.fov * Math.PI) / 360);
    cam.position.set(0, 0.32, Math.max(1.58 / t, 1.58 / t / cam.aspect));
    cam.lookAt(0, -0.06, 0);
    cam.updateProjectionMatrix();
  }
  const k = 1 - Math.exp(-dt * 16);
  if (t0) {
    const u = Math.min(1, (ms - t0) / 1100);
    off = -0.45 * (1 - u) ** 3;
    if (u === 1) {
      off = 0;
      t0 = 0;
    }
  }
  const g = goal();
  now.y += (g - now.y) * k;
  now.p += (want.p - now.p) * k;
  card.rotation.set(now.p, now.y, 0);
  shade.scale.set(
    W3 * Math.max(0.3, Math.cos(now.y)) * 1.15 + 0.3,
    0.75 + Math.abs(Math.sin(now.y)) * 0.7,
    1,
  );
  R.render(scene, cam);
  if (Math.abs(g - now.y) + Math.abs(want.p - now.p) > 0.0005 || t0) wake();
}
new THREE.TextureLoader().load(cardUrl, (t) => {
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = R.capabilities.getMaxAnisotropy();
  face.map = t;
  face.needsUpdate = true;
  new ResizeObserver(wake).observe(cv);
  wake();
  new IntersectionObserver(
    ([e], o) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      if (off) {
        t0 = performance.now();
        wake();
      }
    },
    { threshold: 0.7 },
  ).observe(cv);
});
