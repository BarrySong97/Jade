/**
 * @purpose 年终总结 2026：机械手在流水线上逐瓶扫码、打小票的动画
 * @role    scene.astro 在页面空闲时依次加载，画进 #line
 * @deps    three、./hand.js、./arm.js
 * @gotcha  顶层 await 取手模型与字体；瓶身文字画在 canvas 上，字体没到会用系统字体
 */
/* 动画区 2：收银台。保健品沿流水线过来 → 左手拿起来看一眼 → 右手扫码枪扫 → 小票打出成分、剂型、功能、供应商、渠道，在地上越铺越长。
   整段画面只由时间 t 决定；镜头滑进来时走一次，之后停住，可拖。 */
import * as THREE from "three";
import { loadHand, makeHand, flex, wrap, thumb, bendThumb } from "./hand.js";
import { makeArm } from "./arm.js";
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  mix = (a, b, t) => a + (b - a) * t,
  ease = (x) => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  },
  hash = (n) => {
    const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
    return s - Math.floor(s);
  };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const box = document.querySelector("#line"),
  cv = box.querySelector("canvas");
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
R.setClearAlpha(0);
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFSoftShadowMap;
R.toneMapping = THREE.ACESFilmicToneMapping;
R.toneMappingExposure = 1.02;
const S = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(24, 1, 5, 500);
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
      new THREE.MeshBasicMaterial({ color: "#9aa19e", side: THREE.BackSide }),
    ),
  );
  pan("#ffffff", 7, 34, 20, [-10, 34, 12]);
  pan("#fff3e4", 5, 14, 34, [36, 12, 6]);
  pan("#e6f0ff", 4, 14, 34, [-38, 10, -10]);
  S.environment = new THREE.PMREMGenerator(R).fromScene(e, 0.03).texture;
  S.environmentIntensity = 0.7;
}
const FLOOR = -2.2,
  sun = new THREE.DirectionalLight("#fff6ea", 2.2);
sun.position.set(-14, 30, 16);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 22, bottom: -20, near: 5, far: 80 });
sun.shadow.radius = 5;
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.04;
S.add(sun);
{
  const f = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 120),
    new THREE.ShadowMaterial({ opacity: 0.16 }),
  );
  f.rotation.x = -Math.PI / 2;
  f.position.y = FLOOR;
  f.receiveShadow = true;
  S.add(f);
}

const cream = new THREE.MeshStandardMaterial({ color: "#f0e7de", roughness: 0.5 }),
  dark = new THREE.MeshStandardMaterial({ color: "#25292d", roughness: 0.55 }),
  steel = new THREE.MeshStandardMaterial({ color: "#a2a6aa", metalness: 0.82, roughness: 0.36 });
const add = (g, m, x = 0, y = 0, z = 0, p = S) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  p.add(o);
  return o;
};
const rr = (w, d, r) => {
  const s = new THREE.Shape(),
    a = w / 2,
    b = d / 2;
  s.moveTo(-a + r, -b);
  s.lineTo(a - r, -b);
  s.absarc(a - r, -b + r, r, -Math.PI / 2, 0);
  s.lineTo(a, b - r);
  s.absarc(a - r, b - r, r, 0, Math.PI / 2);
  s.lineTo(-a + r, b);
  s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI);
  s.lineTo(-a, -b + r);
  s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5);
  return s;
};
const slab = (s, h, b, seg = 4) =>
  new THREE.ExtrudeGeometry(s, {
    depth: h - b * 2,
    bevelSize: b,
    bevelThickness: b,
    bevelSegments: seg,
    curveSegments: 10,
  })
    .rotateX(-Math.PI / 2)
    .translate(0, b, 0); // 平放的圆角板，底在 y=0

// ---------- 流水线 ----------
const GAP = 4.6,
  LEFT = -9.4,
  RIGHT = 3.3,
  PICK = -3,
  C = 3.1,
  ORANGE = "#f0562b",
  BL = RIGHT - LEFT,
  BC = (LEFT + RIGHT) / 2;
{
  add(slab(rr(BL + 3, 3.1, 0.3), 0.5, 0.1), cream, BC, -0.62, 0);
  add(slab(rr(BL + 3, 2.5, 0.1), 0.14, 0.03), dark, BC, -0.13, 0);
  for (const x of [-7, -2, 1.8])
    for (const z of [-1.1, 1.1])
      add(new THREE.CylinderGeometry(0.16, 0.16, 1.6, 20), steel, x, -1.4, z);
}
const NS = 15,
  slats = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.07, 0.025, 2.3),
    new THREE.MeshStandardMaterial({ color: "#4a5157", roughness: 0.6 }),
    NS,
  );
slats.receiveShadow = true;
S.add(slats);
for (const [x, sx] of [
  [LEFT - 2, -1],
  [RIGHT + 2, 1],
]) {
  const o = rr(4.4, 6.3, 0.7);
  o.holes.push(new THREE.Path(rr(2.7, 3.9, 0.35).getPoints(8)));
  const g = new THREE.Group();
  g.position.set(x, 0.95, 0);
  g.rotation.y = Math.PI / 2;
  S.add(g);
  add(
    new THREE.ExtrudeGeometry(o, {
      depth: 3,
      bevelSize: 0.14,
      bevelThickness: 0.14,
      bevelSegments: 4,
      curveSegments: 10,
    }),
    cream,
    0,
    0,
    -1.5,
    g,
  );
  add(new THREE.BoxGeometry(2.9, 4.1, 0.1), dark, 0, 0, sx * 1.1, g);
}

// ---------- 瓶子 ----------
const GOODS = [
  ["VITAMIN C", "#f0562b", 0, "维生素 C", "片剂", "免疫", "原料商", "线上"],
  ["MAGNESIUM", "#46545f", 1, "甘氨酸镁", "胶囊", "睡眠", "原料商", "商超"],
  ["OMEGA-3", "#e3a52f", 2, "鱼油", "软胶囊", "心血管", "原料商", "线上"],
  ["COLLAGEN", "#d9869a", 3, "胶原蛋白", "粉剂", "皮肤", "原料商", "直营"],
  ["PROBIOTIC", "#4f9a78", 0, "益生菌", "胶囊", "肠道", "原料商", "商超"],
  ["CREATINE", "#25292d", 3, "肌酸", "粉剂", "运动", "原料商", "线上"],
  ["VITAMIN D3", "#e3a52f", 1, "维生素 D3", "滴剂", "骨骼", "原料商", "直营"],
  ["ZINC", "#4f7fc0", 2, "锌", "片剂", "免疫", "原料商", "线上"],
];
// 扫描亮线：uY 高度、uA 强度，每瓶各有一份
const lit = (m, scan) => {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, scan);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vW;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz;",
      );
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vW; uniform float uY, uA;")
      .replace(
        "#include <opaque_fragment>",
        `float on = uA; float dy = vW.y - uY; outgoingLight = mix(outgoingLight, vec3(1.5, .32, .08), on * (exp(-dy * dy * 90.) + .12 * step(0., dy) * exp(-dy * 2.)));\n#include <opaque_fragment>`,
      );
  };
  return m;
};
const SHAPE = [
  [0.86, 2.35, 0.6, 0.5, "#f6f4f0", "#f6f4f0"],
  [0.8, 2.6, 0.56, 0.55, "#2b2f33", "#2b2f33"],
  [0.78, 2.3, 0.55, 0.5, "#8a4a1c", "#f6f4f0"],
  [1.12, 2.15, 1.0, 0.5, "#f6f4f0", "#2b2f33"],
]; // 半径、高、瓶口、盖高、瓶色、盖色
const bodyG = SHAPE.map(([r, h, n]) => {
  const p = [
    [0, 0],
    [r - 0.14, 0],
  ];
  for (let i = 1; i <= 6; i++) {
    const a = ((i / 6) * Math.PI) / 2;
    p.push([r - 0.14 + Math.sin(a) * 0.14, 0.14 - Math.cos(a) * 0.14]);
  }
  const sh = h - 0.62;
  p.push([r, sh]);
  for (let i = 1; i <= 10; i++) {
    const k = i / 10;
    p.push([mix(r, n, ease(k)), sh + 0.42 * k]);
  }
  p.push([n - 0.04, h]);
  return new THREE.LatheGeometry(
    p.map((q) => new THREE.Vector2(...q)),
    56,
  );
});
const capG = SHAPE.map(([, , n, c]) => {
  const N = 120,
    r = n + 0.09;
  const g = new THREE.CylinderGeometry(r, r, c, N, 1),
    a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      z = a.getZ(i),
      l = Math.hypot(x, z);
    if (l > 0.1) {
      const k = 1 + (i % 2 ? 0.012 : -0.012);
      a.setX(i, x * k);
      a.setZ(i, z * k);
    }
  }
  g.computeVertexNormals();
  return g;
});

function label([name, col]) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#fbf8f3";
  g.fillRect(0, 0, 1024, 256);
  g.fillStyle = col;
  g.fillRect(0, 0, 1024, 22);
  g.fillRect(0, 206, 1024, 50);
  g.textAlign = "center";
  for (const x of [256, 768]) {
    g.fillStyle = "#1e2428";
    g.font = `700 ${name.length > 9 ? 46 : 52}px "Space Grotesk",sans-serif`;
    g.fillText(name, x, 78);
    g.fillStyle = "#6c747a";
    g.font = '500 22px "Space Grotesk",sans-serif';
    g.fillText("DIETARY SUPPLEMENT", x, 110);
    g.fillStyle = "#1e2428";
    let u = x - 84;
    for (let i = 0; u < x + 84; i++) {
      const w = 2 + Math.floor(hash(i + name.length * 31) * 3) * 2;
      if (i % 2 === 0) g.fillRect(u, 124, w, 68);
      u += w;
    }
    g.fillStyle = "#fff";
    g.font = '600 26px "Space Grotesk",sans-serif';
    g.fillText("60 COUNT", x, 240);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 12;
  return t;
}
const makeBottle = (g) => {
  const [r, h, , c, bc, cc] = SHAPE[g[2]],
    o = new THREE.Group(),
    amber = bc === "#8a4a1c";
  o.scan = { uY: { value: -9 }, uA: { value: 0 } };
  o.r = r;
  add(
    bodyG[g[2]],
    lit(
      new THREE.MeshPhysicalMaterial({
        color: bc,
        roughness: amber ? 0.12 : 0.34,
        clearcoat: 0.5,
        clearcoatRoughness: 0.3,
      }),
      o.scan,
    ),
    0,
    0,
    0,
    o,
  );
  add(
    capG[g[2]],
    lit(new THREE.MeshStandardMaterial({ color: cc, roughness: 0.45 }), o.scan),
    0,
    h + c / 2 - 0.02,
    0,
    o,
  );
  add(
    new THREE.CylinderGeometry(r + 0.012, r + 0.012, h - 0.98, 56, 1, true, -Math.PI / 2),
    lit(new THREE.MeshStandardMaterial({ map: label(g), roughness: 0.6 }), o.scan),
    0,
    0.2 + (h - 0.98) / 2,
    0,
    o,
  );
  S.add(o);
  return o;
};

// ---------- 手和扫码枪 ----------
await Promise.all([loadHand(), document.fonts.load('600 30px "Space Grotesk"').catch(() => {})]);
const bottles = GOODS.map(makeBottle);
const K = 0.25,
  left = makeHand("l", K),
  right = makeHand("r", K);
S.add(left.root, right.root);
const armL = makeArm(S, V(-8.7, FLOOR, 7.2), V(-0.8, 1, 0.3)),
  armR = makeArm(S, V(3.6, FLOOR, 11), V(0.25, 1, 0.5));
const gun = new THREE.Group();
right.flip.add(gun);
gun.position.set(0, -3.1, 7.5);
gun.rotation.y = -0.16;
{
  // 握把沿 x（朝上），枪口沿 z；侧面轮廓画在 z-x 平面里，往 y 方向拉厚
  const ex = (pts, h, b, m, y = 0) => {
    const s = new THREE.Shape();
    s.moveTo(...pts[0]);
    s.splineThru(pts.slice(1).map((p) => new THREE.Vector2(...p)));
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: h - 2 * b,
      bevelSize: b,
      bevelThickness: b,
      bevelSegments: 5,
      curveSegments: 40,
    });
    g.translate(0, 0, -(h - 2 * b) / 2);
    const o = add(g, m, 0, y, 0, gun);
    o.matrixAutoUpdate = false;
    o.matrix.makeBasis(V(0, 0, 1), V(1, 0, 0), V(0, 1, 0));
    return o;
  }; // 形状 x→z，形状 y→x
  ex(
    [
      [-1.1, 4.4],
      [-1.25, 1],
      [-1.35, -3],
      [-1.5, -5.6],
      [0, -6.1],
      [1.3, -5.5],
      [1.15, -2],
      [1.1, 2],
      [1.4, 4.4],
      [0, 4.9],
    ],
    2.4,
    0.5,
    dark,
  );
  ex(
    [
      [-3.2, 5.3],
      [-2.4, 4.3],
      [1, 4.3],
      [5.2, 4.6],
      [6.3, 4.5],
      [6.5, 6.4],
      [6.2, 8.3],
      [3, 8.1],
      [-1.5, 7.5],
      [-3.1, 6.6],
    ],
    4.4,
    0.7,
    cream,
  );
  add(new THREE.BoxGeometry(2.6, 3.9, 0.3), dark, 6.4, 0, 6.75, gun);
  add(
    new THREE.BoxGeometry(1.9, 0.7, 0.5),
    new THREE.MeshStandardMaterial({ color: ORANGE, roughness: 0.4 }),
    3.1,
    0,
    1.75,
    gun,
  );
  add(
    new THREE.BoxGeometry(0.18, 1.7, 0.5),
    new THREE.MeshBasicMaterial({ color: ORANGE, toneMapped: false }),
    8.0,
    0,
    1.2,
    gun,
  );
}
{
  const r = 1.35,
    cy = -3.1,
    cz = 7.5;
  for (const n of ["M", "R", "L"]) flex(right, n, wrap(n, r, cy, cz));
  flex(right, "I", wrap("I", r + 0.75, cy, cz + 0.3));
  bendThumb(right, thumb(V(2.6, cy - 1.9, cz - 0.5)));
}
// 拇指：试不同的落点，挑一个贴着瓶身又不陷进去的
function rest(r, cy, cz) {
  let best = null;
  const v = V(),
    inv = new THREE.Matrix4();
  left.root.updateMatrixWorld(true);
  inv.copy(left.flip.matrixWorld).invert();
  for (let a = 0.2; a <= 1.3; a += 0.1)
    for (let e = 0.8; e <= 3; e += 0.2) {
      const q = thumb(V(2.4, cy - (r + e) * Math.sin(a), cz - (r + e) * Math.cos(a)));
      bendThumb(left, q);
      left.root.updateMatrixWorld(true);
      let gap = 9,
        tipGap = 9;
      left.h ??= left.t.map((o) => o.children.find((c) => c.isMesh));
      left.h.forEach((o, i) => {
        if (!o) return;
        const p = o.geometry.attributes.position,
          st = Math.ceil(p.count / 150);
        for (let k = 0; k < p.count; k += st) {
          v.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld).applyMatrix4(inv);
          const d = Math.hypot(v.y - cy, v.z - cz) - r;
          gap = Math.min(gap, d);
          if (i === 3) tipGap = Math.min(tipGap, d);
        }
      });
      const cost =
        Math.max(0, 0.05 - gap) * 8 + Math.abs(tipGap - 0.08) + Math.abs(a - 0.55) * 0.25;
      if (!best || cost < best[0]) best = [cost, q];
    }
  return best[1];
}
const trig = wrap("I", 2.1, -3.1, 7.8),
  grips = bottles.map((b) => {
    const r = b.r / K,
      cy = -(2.35 + r),
      cz = 8.3 + (r - 3.3) * 0.7;
    return {
      r,
      cy,
      cz,
      f: Object.fromEntries(["I", "M", "R", "L"].map((n) => [n, wrap(n, r, cy, cz)])),
      t: rest(r, cy, cz),
    };
  });
const OPEN = {
    I: [-0.12, 0.32, 0.22],
    M: [-0.08, 0.34, 0.24],
    R: [-0.05, 0.36, 0.25],
    L: [-0.02, 0.38, 0.26],
  },
  TOPEN = [-0.75, 0.15, 0.2, -0.1];
const beam = new THREE.Mesh(
  new THREE.BufferGeometry().setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array(9), 3),
  ),
  new THREE.MeshBasicMaterial({
    color: "#ff4a1c",
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  }),
);
beam.frustumCulled = false;
S.add(beam);

// ---------- 小票：从机器里往上走，翻到后面落地，在地上越铺越长 ----------
const PW = 3.3,
  LB = 3.5,
  PRX = 9.6,
  PRZ = 3.2,
  SLOT = 0.1;
{
  add(slab(rr(4.6, 3.8, 0.55), 2.3, 0.16), cream, PRX, FLOOR, PRZ);
  add(new THREE.BoxGeometry(3.7, 0.06, 0.5), dark, PRX, SLOT + 0.01, PRZ);
  add(
    new THREE.CylinderGeometry(0.13, 0.13, 0.05, 24),
    new THREE.MeshBasicMaterial({ color: "#4f9a78" }),
    PRX + 1.8,
    SLOT + 0.02,
    PRZ + 1.4,
  );
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 24), dark, PRX + 1.3, SLOT + 0.02, PRZ + 1.4);
}
const PATH = [];
{
  // 每一点：位置、宽度方向、累计长度
  const ds = 0.1;
  let p = V(PRX, SLOT - 0.1, PRZ),
    pitch = Math.PI / 2,
    yaw = 0;
  const go = (len, dp, dy) => {
    for (let s = 0; s < len; s += ds) {
      pitch += dp * ds;
      yaw += dy * ds;
      const c = Math.cos(pitch);
      PATH.push([p.clone(), V(Math.cos(yaw), 0, -Math.sin(yaw))]);
      p = p
        .clone()
        .add(V(-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c).multiplyScalar(ds));
    }
  };
  go(5.0, -0.012, 0);
  const R1 = 1.7;
  go(Math.PI * R1 * 0.93, -1 / R1, 0);
  while (p.y > FLOOR + 1.25) go(ds * 0.9, 0.004, 0);
  const R2 = 1.2,
    left = -pitch;
  go(left * R2, 1 / R2, 0);
  pitch = 0;
  for (const q of PATH) q[0].y = Math.max(q[0].y, FLOOR + 0.06);
  p.y = FLOOR + 0.06;
  const base = PATH.length;
  const T = 2.7;
  go(1.6, 0, 0);
  go((T * Math.PI) / 2, 0, 1 / T);
  go(12.5, 0, 0);
  go(T * Math.PI, 0, -1 / T);
  go(14, 0, 0);
  go(T * Math.PI, 0, 1 / T);
  go(15.5, 0, 0);
  go(T * Math.PI, 0, -1 / T);
  go(17, 0, 0);
  for (let i = base; i < PATH.length; i++) {
    const s = (i - base) * ds;
    PATH[i][0].y =
      FLOOR +
      0.06 +
      Math.min(1, s / 3) * (0.16 + 0.15 * Math.sin(s * 0.9) + 0.08 * Math.sin(s * 2.3 + 1));
  }
}
const PN = PATH.length,
  PDS = 0.1,
  paperG = new THREE.BufferGeometry();
{
  const a = [],
    uv = [],
    id = [];
  PATH.forEach(([p, w], i) => {
    for (const k of [-0.5, 0.5]) {
      a.push(p.x + w.x * PW * k, p.y, p.z + w.z * PW * k);
      uv.push(k + 0.5, (i * PDS) / (LB * 8));
    }
    if (i) {
      const j = i * 2;
      id.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
  });
  paperG.setAttribute("position", new THREE.Float32BufferAttribute(a, 3));
  paperG.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  paperG.setIndex(id);
  paperG.computeVertexNormals();
}
const RC = document.createElement("canvas");
RC.width = 512;
RC.height = 4344;
const RT = new THREE.CanvasTexture(RC);
RT.colorSpace = THREE.SRGBColorSpace;
RT.anisotropy = 16;
RT.wrapT = THREE.RepeatWrapping;
{
  const g = RC.getContext("2d"),
    CN = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
  g.fillStyle = "#fffdf9";
  g.fillRect(0, 0, 512, 4344);
  GOODS.forEach((G, i) => {
    const y = i * 543;
    g.fillStyle = "#1d2226";
    g.textAlign = "left";
    g.font = `700 50px "Space Grotesk",${CN}`;
    g.fillText(G[0], 34, y + 74);
    g.fillRect(34, y + 98, 444, 4);
    [
      ["成分", G[3]],
      ["剂型", G[4]],
      ["功能", G[5]],
      ["供应商", G[6]],
      ["渠道", G[7]],
    ].forEach(([a, b], j) => {
      const Y = y + 158 + j * 62;
      g.font = `500 38px ${CN}`;
      g.fillStyle = "#6d757b";
      g.textAlign = "left";
      g.fillText(a, 34, Y);
      g.fillStyle = j ? "#1d2226" : "#e2481d";
      g.font = `600 40px ${CN}`;
      g.textAlign = "right";
      g.fillText(b, 478, Y);
    });
    g.fillStyle = "#1d2226";
    let u = 34;
    for (let k = 0; u < 474; k++) {
      const w = 3 + Math.floor(hash(k + i * 77) * 3) * 3;
      if (k % 2 === 0) g.fillRect(u, y + 444, Math.min(w, 478 - u), 52);
      u += w;
    }
    g.fillStyle = "#b9b4ab";
    for (let x = 20; x < 500; x += 24) g.fillRect(x, y + 526, 13, 3);
  });
  RT.needsUpdate = true;
}
const paperM = new THREE.MeshStandardMaterial({ map: RT, roughness: 0.75, side: THREE.DoubleSide });
paperM.onBeforeCompile = (s) => {
  s.fragmentShader = s.fragmentShader.replace(
    "#include <map_fragment>",
    "#include <map_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(.93, .92, .89);",
  );
};
const paper = new THREE.Mesh(paperG, paperM);
paper.castShadow = paper.receiveShadow = true;
paper.frustumCulled = false;
S.add(paper);

// ---------- 一轮：传送带走一格 → 左手拿起来看 → 扫 → 出票 → 放回去 ----------
const M = new THREE.Matrix4(),
  HOLD = V(-2.7, 3.5, 3.0),
  seg = (t, a, b) => ease((t - a) / (b - a)),
  qb = new THREE.Quaternion(),
  qg = new THREE.Quaternion(),
  eu = new THREE.Euler(),
  F = V(0.52, 0, -0.85).normalize(),
  v1 = V(),
  v2 = V(),
  v3 = V(),
  bp = V(),
  START = 7;
qg.setFromRotationMatrix(
  new THREE.Matrix4().makeBasis(V(0, -1, 0), V().crossVectors(F, V(0, -1, 0)), F),
);
const UP = V(0, 1, 0);
function frame(t) {
  const n = Math.floor(t / C),
    p = t - n * C,
    s = seg(p, 0, 0.5),
    id = (k) => ((k % 8) + 8) % 8,
    cur = id(n);
  bottles.forEach((b, i) => {
    let j = id(i - n);
    if (j > 5) j -= 8;
    const x = PICK - GAP * (j + 1 - s) + 0;
    b.position.set(x, 0, 0);
    b.quaternion.identity();
    b.visible = x > LEFT - 2.6 && x < RIGHT + 2.6;
    b.scan.uA.value = 0;
  }); // 第 n 轮拿的是第 n 种
  for (let i = 0; i < NS; i++)
    slats.setMatrixAt(
      i,
      M.makeTranslation(
        LEFT - 1.4 + (((i / NS) * (BL + 2.8) + (n + s) * GAP) % (BL + 2.8)),
        0.015,
        0,
      ),
    );
  slats.instanceMatrix.needsUpdate = true;
  // 左手
  const b = bottles[cur],
    G = grips[cur],
    near = seg(p, 0.4, 0.72) * (1 - seg(p, 2.72, 3.06)),
    grab = seg(p, 0.72, 0.92) * (1 - seg(p, 2.54, 2.74)),
    up = seg(p, 0.9, 1.38) * (1 - seg(p, 2.06, 2.54)),
    turn = seg(p, 1.15, 1.6) * (1 - seg(p, 1.98, 2.35)),
    mid = 1.12;
  bp.set(mix(PICK, HOLD.x, up), mid + (HOLD.y - mid) * up, HOLD.z * up);
  eu.set(-0.3 * turn, 0.34 * turn + 0.02 * Math.sin(t * 2), -0.1 * turn, "YXZ");
  qb.setFromEuler(eu);
  if (p > 0.9 && p < 2.54) {
    b.quaternion.copy(qb);
    b.position.copy(bp).sub(v1.set(0, mid, 0).applyQuaternion(qb));
  }
  left.root.quaternion.copy(qb).multiply(qg);
  v1.set(0, G.cy, G.cz).multiplyScalar(K).applyQuaternion(left.root.quaternion);
  left.root.position
    .copy(bp)
    .sub(v1)
    .add(v2.set(-0.35, 3.9, 0.5).multiplyScalar(1 - near));
  left.root.position.y += 0.05 * Math.sin(t * 1.4);
  for (const f of ["I", "M", "R", "L"])
    flex(
      left,
      f,
      OPEN[f].map((a, i) => mix(a, G.f[f][i], grab)),
    );
  bendThumb(
    left,
    TOPEN.map((a, i) => mix(a, G.t[i], i === 3 ? grab * grab : grab)),
  );
  // 右手：平时端着，瓶子举好就凑过去扣一下
  const poke = seg(p, 1.1, 1.5) * (1 - seg(p, 2.0, 2.5)),
    pull = seg(p, 1.46, 1.54) * (1 - seg(p, 1.86, 1.98));
  v1.set(mix(4.3, 2.9, poke), mix(2.5, 3.5, poke) + 0.06 * Math.sin(t * 1.7), mix(6.6, 6.1, poke));
  v2.copy(HOLD)
    .add(v3.set(mix(1.2, 0.1, poke), mix(-1.2, -0.95, poke), 0.5))
    .sub(v1)
    .normalize(); // 枪口在手上方，准星压低一点
  v3.copy(UP).addScaledVector(v2, -UP.dot(v2)).normalize();
  right.root.quaternion.setFromRotationMatrix(M.makeBasis(v3, V().crossVectors(v2, v3), v2));
  right.root.position.copy(v1);
  flex(
    right,
    "I",
    trig.map((a, i) => a + (i ? 0.1 : 0.05) * pull),
  );
  const on = seg(p, 1.5, 1.54) * (1 - seg(p, 1.86, 1.9)),
    sw = (p - 1.5) / 0.4,
    y = HOLD.y + mix(0.75, -0.75, ease(sw));
  b.scan.uY.value = y;
  b.scan.uA.value = on;
  beam.material.opacity = 0.26 * on;
  if (on > 0) {
    right.root.updateMatrixWorld(true);
    v1.set(6.4, 0, 6.95);
    gun.localToWorld(v1);
    const a = beam.geometry.attributes.position;
    a.setXYZ(0, v1.x, v1.y, v1.z);
    a.setXYZ(1, HOLD.x - b.r * 0.6, y, HOLD.z + b.r * 0.8);
    a.setXYZ(2, HOLD.x + b.r * 0.98, y, HOLD.z + b.r * 0.2);
    a.needsUpdate = true;
  }
  for (const [h, arm] of [
    [left, armL],
    [right, armR],
  ]) {
    v2.set(0, 0, 1).applyQuaternion(h.root.quaternion);
    arm.set(
      v1
        .set(0, -0.15 * K, -2.63 * K)
        .applyQuaternion(h.root.quaternion)
        .add(h.root.position),
      v2,
      h.root.quaternion,
    );
  }
  // 小票：每扫一瓶吐一段
  let out = 0;
  {
    const k = clamp((p - 1.7) / 1.25) * 7,
      i = Math.floor(k);
    out = (i + ease((k - i) * 1.5)) / 7;
    if (p < 1.7) out = 0;
  }
  const P = (n + START + out) * LB,
    len = Math.min(PN - 1, Math.floor(P / PDS));
  paperG.setDrawRange(0, len * 6);
  RT.offset.y = 1 - (((P - START * LB) / (LB * 8)) % 1);
}

// ---------- 镜头：贴着流水线 → 正面 → 升高拉远，只走一次；之后可拖，双击复原 ----------
const KEY = [
    { y: 0.16, p: 0.12, d: 0.5, x: -1.0, h: 2.7, z: 3 },
    { y: -0.16, p: 0.3, d: 0.68, x: 0.1, h: 1.7, z: 2.5 },
    { y: -0.22, p: 0.78, d: 1.0, x: 0.2, h: -0.6, z: -1.6 },
  ],
  now = { ...KEY[still ? 2 : 0] },
  want = { ...now },
  view = { at: still ? 0 : 9, ty: 0, tp: 0, now };
let hold = null,
  lag = 9;
cv.addEventListener("pointerdown", (e) => {
  if (e.button || hold) return;
  hold = { id: e.pointerId, x: e.clientX, y: e.clientY };
  cv.setPointerCapture(e.pointerId);
});
cv.addEventListener("pointermove", (e) => {
  if (!hold || e.pointerId !== hold.id) return;
  view.ty -= (e.clientX - hold.x) * 0.0075;
  if (e.pointerType !== "touch")
    view.tp = clamp(want.p + view.tp + (e.clientY - hold.y) * 0.006, 0.06, 1.5) - want.p;
  hold.x = e.clientX;
  hold.y = e.clientY;
});
for (const n of ["pointerup", "pointercancel", "lostpointercapture"])
  cv.addEventListener(n, (e) => {
    if (hold && e.pointerId === hold.id) hold = null;
  });
cv.addEventListener("dblclick", () => {
  view.ty = Math.round(view.ty / (Math.PI * 2)) * Math.PI * 2;
  view.tp = 0;
});
function look() {
  if (view.at > 0.4) {
    const b = cv.getBoundingClientRect();
    view.at = Math.min(view.at, (b.top + b.height / 2) / innerHeight);
    const a = ease(1 - (view.at - 0.68) / 0.32),
      u = ease((0.66 - view.at) / 0.22);
    for (const k in want) want[k] = mix(mix(KEY[0][k], KEY[1][k], a), KEY[2][k], u);
  }
  const k = 1 - Math.exp(-lag * (hold ? 14 : 4.5));
  for (const n in now)
    now[n] += (want[n] + (n === "y" ? view.ty : n === "p" ? view.tp : 0) - now[n]) * k;
  const turn = ease((1 - Math.cos(view.ty)) * 0.9),
    far = 72 * Math.max(1, 1.93 / cam.aspect) * now.d * (1 + 0.1 * turn),
    c = Math.cos(now.p);
  cam.position.set(
    now.x + Math.sin(now.y) * c * far,
    now.h + Math.sin(now.p) * far,
    now.z + Math.cos(now.y) * c * far,
  );
  cam.lookAt(now.x, now.h, now.z);
}
let W = 0,
  H = 0,
  D = 0,
  clock = 0,
  prev = 0,
  seen = true;
function draw(t) {
  const w = cv.clientWidth,
    h = cv.clientHeight;
  if (w !== W || h !== H || D !== devicePixelRatio) {
    W = w;
    H = h;
    D = devicePixelRatio;
    R.setPixelRatio(Math.min(D || 1, 2));
    R.setSize(W, H, false);
    cam.aspect = W / H;
    cam.updateProjectionMatrix();
  }
  look();
  lag = 0;
  frame(t);
  R.render(S, cam);
}
new IntersectionObserver(([e]) => {
  if (e.isIntersecting && !seen) lag = 9;
  seen = e.isIntersecting;
  if (!seen && !hold) view.ty = view.tp = 0;
}).observe(box);
clock = 0;
function loop(ms) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, ms / 1000 - prev);
  prev = ms / 1000;
  if (!seen) return;
  if (lag !== 9) lag = dt;
  if (!still) clock += dt;
  draw(still ? C * 6 + 1.7 : clock);
}
requestAnimationFrame(loop);
