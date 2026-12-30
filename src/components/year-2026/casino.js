/**
 * @purpose 年终总结 2026：缅A娱乐城赌桌与未成年退款申请（静物，可拖着看）
 * @role    scene.astro 在页面空闲时依次加载，画进 #casino
 * @deps    three、refund-note.webp
 * @gotcha  退款单的蜡笔字已烘成图片，别改回系统手写字体——只有 Mac 有
 */
/* 静物 3：缅A娱乐城。一张赌桌，桌上摆着蜡笔写的未成年退款申请。不会自己动；可拖着看，双击复原。只在拖动或改尺寸时才重画。 */
import * as THREE from "three";
import noteUrl from "@/assets/year-2026/refund-note.webp?url";
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  hash = (n) => {
    const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
    return s - Math.floor(s);
  };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  CN = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
const box = document.querySelector("#casino"),
  cv = box.querySelector("canvas");
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
R.setClearAlpha(0);
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFSoftShadowMap;
R.toneMapping = THREE.ACESFilmicToneMapping;
R.toneMappingExposure = 1.1;
const S = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(24, 1, 2, 300);
{
  const e = new THREE.Scene(),
    pan = (c, i, w, h, p) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(c).multiplyScalar(i),
          side: THREE.DoubleSide,
        }),
      );
      m.position.set(...p);
      m.lookAt(0, 0, 0);
      e.add(m);
    };
  e.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(60, 24, 16),
      new THREE.MeshBasicMaterial({ color: "#8f9490", side: THREE.BackSide }),
    ),
  );
  pan("#fff4e2", 8, 16, 10, [0, 36, 8]);
  pan("#ff2a55", 5, 30, 6, [-20, 12, -34]);
  pan("#22e08a", 4, 8, 30, [38, 8, 4]);
  pan("#ff7a2a", 3, 8, 30, [-38, 8, 8]);
  S.environment = new THREE.PMREMGenerator(R).fromScene(e, 0.03).texture;
  S.environmentIntensity = 0.55;
}
const std = (color, roughness = 0.5, metalness = 0, o = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o }),
  glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
const add = (g, m, x = 0, y = 0, z = 0, p = S) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  p.add(o);
  return o;
};
const tex = (w, h, f) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  f(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
};
const gold = std("#d9a441", 0.28, 0.95),
  wood = std("#5a2716", 0.38, 0.05),
  black = std("#141217", 0.6);
const FL = -5;

// ---------- 灯 ----------
const spot = new THREE.SpotLight("#ffe3b8", 1300, 60, 0.62, 0.7, 2);
spot.position.set(1, 25, 7);
spot.target.position.set(0, 0, 0);
spot.castShadow = true;
spot.shadow.mapSize.set(2048, 2048);
spot.shadow.camera.near = 8;
spot.shadow.camera.far = 40;
spot.shadow.bias = -0.0005;
spot.shadow.normalBias = 0.03;
spot.shadow.radius = 4;
S.add(spot, spot.target);
const pinkL = new THREE.PointLight("#ff2f5e", 260, 40, 2),
  greenL = new THREE.PointLight("#1fe08a", 120, 30, 2);
pinkL.position.set(-3, 7, -6);
greenL.position.set(13, 3, 3);
S.add(pinkL, greenL);

const sun = new THREE.DirectionalLight("#fff6ea", 1.5);
sun.position.set(-12, 30, 14);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 20, bottom: -20, near: 5, far: 70 });
sun.shadow.radius = 5;
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.04;
S.add(sun);

// ---------- 赌桌 ----------
const HW = 12,
  HD = 6.1,
  pill = (w, d) => {
    const s = new THREE.Shape(),
      r = d,
      a = w - d;
    s.moveTo(-a, -r);
    s.lineTo(a, -r);
    s.absarc(a, 0, r, -Math.PI / 2, Math.PI / 2);
    s.lineTo(-a, r);
    s.absarc(-a, 0, r, Math.PI / 2, Math.PI * 1.5);
    return s;
  };
{
  const felt = tex(2400, 1220, (g, w, h) => {
    const u = 100,
      P = (x, z) => [w / 2 + x * u, h / 2 + z * u];
    g.fillStyle = "#0b4a37";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) {
      g.fillStyle = hash(i) > 0.5 ? "rgba(255,255,255,.025)" : "rgba(0,0,0,.05)";
      g.fillRect(hash(i + 0.3) * w, hash(i + 0.7) * h, 3, 3);
    }
    g.strokeStyle = "#d8ad55";
    g.fillStyle = "#e6bd66";
    g.lineWidth = 5;
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (const [x, c, s] of [
      [-8.1, "#e0243a", "涨"],
      [8.1, "#1fc46b", "跌"],
    ]) {
      const [a, b] = P(x, 0.3);
      g.lineWidth = 7;
      g.beginPath();
      g.roundRect(a - 170, b - 170, 340, 340, 26);
      g.stroke();
      g.fillStyle = c;
      g.font = `700 210px ${CN}`;
      g.fillText(s, a, b + 8);
    }
    g.strokeStyle = "rgba(216,173,85,.55)";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(...P(-(HW - HD), 0), 565, Math.PI / 2, Math.PI * 1.5);
    g.arc(...P(HW - HD, 0), 565, -Math.PI / 2, Math.PI / 2);
    g.closePath();
    g.stroke();
  });
  const fg = new THREE.ShapeGeometry(pill(HW, HD), 48),
    p = fg.attributes.position,
    uv = fg.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 24 + 0.5, p.getY(i) / 12.2 + 0.5);
  fg.rotateX(-Math.PI / 2);
  add(fg, std("#ffffff", 0.95, 0, { map: felt })).castShadow = false;
  const ring = (a, b, d, bev, m, y) => {
    const s = pill(HW + a, HD + a);
    s.holes.push(new THREE.Path(pill(HW + b, HD + b).getPoints(40)));
    return add(
      new THREE.ExtrudeGeometry(s, {
        depth: d,
        bevelSize: bev,
        bevelThickness: bev,
        bevelSegments: 6,
        curveSegments: 40,
      }).rotateX(-Math.PI / 2),
      m,
      0,
      y,
      0,
    );
  };
  ring(0.9, 0.16, 0.16, 0.15, std("#7a1524", 0.42), -0.02);
  ring(0.06, -0.03, 0.06, 0.02, gold, 0);
  ring(1.0, 0.2, 0.9, 0.05, wood, -1.1);
  ring(1.07, 0.9, 0.06, 0.03, gold, -0.3);
  add(new THREE.CylinderGeometry(3, 1.6, 2.6, 48).scale(2, 1, 1), wood, 0, -2.4, 0);
  add(new THREE.CylinderGeometry(3.4, 3.7, 0.5, 48).scale(1.8, 1, 1), black, 0, FL + 0.25, 0);
  // 地上的影子：一大团软影 + 招牌两只脚
  const soft = tex(256, 256, (g) => {
      const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      for (let i = 0; i <= 10; i++)
        r.addColorStop(i / 10, `rgba(28,34,30,${Math.pow(1 - i / 10, 1.6).toFixed(3)})`);
      g.fillStyle = r;
      g.fillRect(0, 0, 256, 256);
    }),
    blob = (x, z, w, d, o) => {
      const m = add(
        new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({
          map: soft,
          transparent: true,
          opacity: o,
          depthWrite: false,
          toneMapped: false,
        }),
        x,
        FL,
        z,
      );
      m.castShadow = m.receiveShadow = false;
    };
  blob(1, -0.4, 33, 19, 0.42);
  for (const x of [-6, 6]) blob(x + 0.3, -9, 3.4, 2.2, 0.4);
}
const strip = [];
{
  const a = HW - HD,
    r = HD + 1.02,
    pts = pill(a + r, r).getSpacedPoints(160);
  const curve = new THREE.CatmullRomCurve3(
    pts.map((q) => V(q.x, -0.98, q.y)),
    true,
  );
  const m = glow("#ff2f5e");
  strip.push(m);
  add(new THREE.TubeGeometry(curve, 240, 0.07, 8, true), m).castShadow = false;
}

// ---------- 招牌 ----------
const sign = new THREE.Group();
sign.position.set(0, 6.9, -8.6);
S.add(sign);
const NAME = [..."缅A娱乐城"],
  BW = 15.6,
  BH = 5.8,
  neon = [];
add(new THREE.BoxGeometry(BW, BH, 0.4), std("#17111d", 0.7), 0, 0, -0.3, sign);
for (const x of [-6, 6])
  add(new THREE.CylinderGeometry(0.14, 0.14, 11, 16), black, x, -6.4, -0.4, sign);
const tube = (ch, col, on) =>
  tex(512, 512, (g) => {
    g.font = `600 380px ${CN}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineJoin = g.lineCap = "round";
    if (on) {
      g.shadowColor = col;
      g.strokeStyle = col;
      for (const [b, w] of [
        [60, 14],
        [26, 13],
      ]) {
        g.shadowBlur = b;
        g.lineWidth = w;
        g.strokeText(ch, 256, 272);
      }
      g.shadowBlur = 0;
      g.lineWidth = 5;
      g.strokeStyle = "#fff3ee";
      g.strokeText(ch, 256, 272);
    } else {
      g.lineWidth = 9;
      g.strokeStyle = "#4a4250";
      g.strokeText(ch, 256, 272);
    }
  });
NAME.forEach((ch, i) => {
  const col = i === 1 ? "#ffc23a" : "#ff2450",
    x = (i - 2) * 2.85,
    g = new THREE.PlaneGeometry(3.5, 3.5),
    mk = (on) => {
      const o = add(
        g,
        new THREE.MeshBasicMaterial({
          map: tube(ch, col, on),
          transparent: true,
          depthWrite: false,
          toneMapped: false,
        }),
        x,
        0.95,
        on ? 0.06 : 0.02,
        sign,
      );
      o.castShadow = o.receiveShadow = false;
      return o;
    };
  mk(false);
  neon.push(mk(true));
});
const led = document.createElement("canvas");
led.width = 1240;
led.height = 150;
const LT = new THREE.CanvasTexture(led);
LT.colorSpace = THREE.SRGBColorSpace;
LT.anisotropy = 8;
const ledM = new THREE.MeshBasicMaterial({ map: LT, toneMapped: false });
add(new THREE.PlaneGeometry(12.4, 1.5), ledM, 0, -1.75, 0.02, sign).castShadow = false;
let ledS = null;
function ledSet(s, col) {
  if (s + col === ledS) return;
  ledS = s + col;
  const g = led.getContext("2d");
  g.fillStyle = "#0d0a10";
  g.fillRect(0, 0, 1240, 150);
  g.fillStyle = col;
  g.font = `700 112px "Space Grotesk",${CN}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(s, 620, 82);
  g.fillStyle = "#0d0a10";
  for (let x = 0; x < 1240; x += 7) g.fillRect(x, 0, 2, 150);
  for (let y = 0; y < 150; y += 7) g.fillRect(0, y, 1240, 2);
  LT.needsUpdate = true;
  ledM.color.setScalar(s ? 1 : 0.35);
}
const NB = 64,
  bulbs = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.13, 14, 10),
    new THREE.MeshBasicMaterial({ toneMapped: false }),
    NB,
  );
{
  const m = new THREE.Matrix4(),
    P = 2 * (BW + BH);
  for (let i = 0; i < NB; i++) {
    let s = (i / NB) * P,
      x,
      y;
    if (s < BW) [x, y] = [-BW / 2 + s, BH / 2];
    else if ((s -= BW) < BH) [x, y] = [BW / 2, BH / 2 - s];
    else if ((s -= BH) < BW) [x, y] = [BW / 2 - s, -BH / 2];
    else [x, y] = [-BW / 2, -BH / 2 + s - BW];
    bulbs.setMatrixAt(i, m.makeTranslation(x, y, 0.02));
    bulbs.setColorAt(i, new THREE.Color());
  }
  sign.add(bulbs);
}

// ---------- 退款单 ----------
const NW = 2.9,
  NH = 3.5,
  note = new THREE.Group();
S.add(note);
{
  const ink = new Image();
  const paper = (c) => {
      c.fillStyle = "#fffaf0";
      c.fillRect(0, 0, 870, 1050);
      c.strokeStyle = "#bcd3ea";
      c.lineWidth = 3;
      for (let y = 230; y < 1050; y += 88) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(870, y);
        c.stroke();
      }
      if (ink.naturalWidth) c.drawImage(ink, 0, 0, 870, 1050);
    },
    t = tex(870, 1050, paper);
  ink.onload = () => {
    paper(t.image.getContext("2d"));
    t.needsUpdate = true;
    wake();
  };
  ink.src = noteUrl;
  const pg = new THREE.PlaneGeometry(NW, NH, 12, 14).rotateX(-Math.PI / 2),
    p = pg.attributes.position;
  for (let i = 0; i < p.count; i++)
    p.setY(
      i,
      0.03 + 0.05 * Math.pow(Math.abs((p.getX(i) / NW) * 2), 3) * (1 + Math.sin(p.getZ(i) * 2)),
    );
  pg.computeVertexNormals();
  add(pg, std("#fff", 0.85, 0, { map: t, side: THREE.DoubleSide }), 0, 0, 0, note);
}

// ---------- 摆好 ----------
note.scale.setScalar(2.15);
note.position.set(0, 0, 0.3);
note.rotation.y = 0.06;
ledSet("概 不 退 款", "#ffc23a");
{
  const c = new THREE.Color();
  for (let i = 0; i < NB; i++)
    bulbs.setColorAt(i, c.set("#ffcf6a").multiplyScalar(i % 2 ? 0.45 : 1.06));
}

// ---------- 镜头：固定，可拖，双击复原 ----------
const HOME = { y: 0.1, p: 0.52 },
  now = { ...HOME },
  want = { ...HOME };
let hold = null,
  W = 0,
  H = 0,
  D = 0,
  raf = 0,
  prev = 0;
cv.addEventListener("pointerdown", (e) => {
  if (e.button || hold) return;
  hold = { id: e.pointerId, x: e.clientX, y: e.clientY };
  cv.setPointerCapture(e.pointerId);
});
cv.addEventListener("pointermove", (e) => {
  if (!hold || e.pointerId !== hold.id) return;
  want.y -= (e.clientX - hold.x) * 0.0065;
  if (e.pointerType !== "touch") want.p = clamp(want.p + (e.clientY - hold.y) * 0.006, 0.05, 1.5);
  hold.x = e.clientX;
  hold.y = e.clientY;
  wake();
});
for (const n of ["pointerup", "pointercancel", "lostpointercapture"])
  cv.addEventListener(n, (e) => {
    if (hold && e.pointerId === hold.id) hold = null;
  });
cv.addEventListener("dblclick", () => {
  now.y -= Math.round(now.y / (Math.PI * 2)) * Math.PI * 2;
  Object.assign(want, HOME);
  wake();
});
function draw(ms) {
  raf = 0;
  const w = cv.clientWidth,
    h = cv.clientHeight;
  if (!w || !h) return;
  if (w !== W || h !== H || D !== devicePixelRatio) {
    W = w;
    H = h;
    D = devicePixelRatio;
    R.setPixelRatio(Math.min(D || 1, 2));
    R.setSize(W, H, false);
    cam.aspect = W / H;
    cam.updateProjectionMatrix();
  }
  const k = 1 - Math.exp(-14 * Math.min(0.05, prev ? (ms - prev) / 1000 : 0.016));
  prev = ms;
  let left = 0;
  for (const n in now) {
    now[n] += (want[n] - now[n]) * k;
    left += Math.abs(want[n] - now[n]);
  }
  const far = 45 * Math.max(1, 1.52 / cam.aspect),
    c = Math.cos(now.p);
  cam.position.set(
    Math.sin(now.y) * c * far,
    3.1 + Math.sin(now.p) * far,
    -1.6 + Math.cos(now.y) * c * far,
  );
  cam.lookAt(0, 3.1, -1.6);
  R.render(S, cam);
  if (left > 0.0005) wake();
  else prev = 0;
}
function wake() {
  raf ||= requestAnimationFrame(draw);
}
new ResizeObserver(wake).observe(cv);
wake();
