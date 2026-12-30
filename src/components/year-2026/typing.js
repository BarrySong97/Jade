/**
 * @purpose 年终总结 2026：两只机械手在键盘上打代码的动画
 * @role    scene.astro 在页面空闲时依次加载，画进 #typing
 * @deps    three、hand.bin（Shadow Hand，Apache-2.0）
 * @gotcha  顶层 await 取手模型；离开视野只停画不销毁，靠整页刷新离开来释放
 */
/* 动画区 1：两只机械手在打键盘。透明底，直接长在页面上。
   手：Shadow Hand，DeepMind MuJoCo Menagerie，Apache-2.0（hand/LICENSE-shadow-hand.txt）。键盘：照实物照片建的。
   单位厘米。每一下敲击都排好时间，手指用反解算到真实键位。 */
import * as THREE from "three";
import handMeta from "./hand-meta.json";
import handUrl from "@/assets/year-2026/hand.bin?url";
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  mix = (a, b, t) => a + (b - a) * t,
  ease = (x) => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const box = document.querySelector("#typing"),
  cv = box.querySelector("canvas"),
  codeEl = box.querySelector("code");
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
R.setClearAlpha(0);
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFSoftShadowMap;
R.toneMapping = THREE.ACESFilmicToneMapping;
R.toneMappingExposure = 1.02;
const S = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(24, 1, 5, 400),
  desk = new THREE.Group();
S.add(desk);

// ---------- 光：一圈柔光板做反射，一盏主灯投影 ----------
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
      new THREE.MeshBasicMaterial({ color: "#8f9693", side: THREE.BackSide }),
    ),
  );
  pan("#ffffff", 7, 34, 20, [-10, 34, 12]);
  pan("#fff3e4", 5, 14, 34, [36, 12, 6]);
  pan("#e6f0ff", 4, 14, 34, [-38, 10, -10]);
  pan("#ffffff", 3, 40, 8, [0, 12, -40]);
  const pm = new THREE.PMREMGenerator(R);
  S.environment = pm.fromScene(e, 0.03).texture;
  S.environmentIntensity = 0.62;
}
const sun = new THREE.DirectionalLight("#fff6ea", 2.3);
sun.position.set(-16, 34, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 22, bottom: -22, near: 5, far: 80 });
sun.shadow.radius = 5;
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.03;
S.add(sun);
{
  const f = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 120),
    new THREE.ShadowMaterial({ opacity: 0.17 }),
  );
  f.rotation.x = -Math.PI / 2;
  f.position.y = -2.35;
  f.receiveShadow = true;
  S.add(f);
}

// ---------- 键盘 ----------
const u = 1.905,
  CREAM = "#f1e8de",
  MIST = "#c3cad5",
  SLATE = "#46545f",
  COLS = 20.5;
// [字, 副字, x, 行, 宽, 高, 颜色]
const KEYS = [];
const row = (r, x, list) => {
  for (const k of list) {
    const [t, w = 1, c = CREAM, s = "", h = 1] = Array.isArray(k) ? k : [k];
    KEYS.push({ t, s, x, r, w, h, c });
    x += w;
  }
};
row(0, 0, [["ESC", 1, SLATE]]);
row(0, 2, [
  ["F1", 1, CREAM, "☼"],
  ["F2", 1, CREAM, "☀"],
  ["F3", 1, CREAM, "◱"],
  ["F4", 1, CREAM, "⊞"],
]);
row(0, 6.5, [
  ["F5", 1, MIST, "·"],
  ["F6", 1, MIST, "··"],
  ["F7", 1, MIST, "◁◁"],
  ["F8", 1, MIST, "▷||"],
]);
row(0, 11, [
  ["F9", 1, CREAM, "▷▷"],
  ["F10", 1, CREAM, "◁"],
  ["F11", 1, CREAM, "◁)"],
  ["F12", 1, CREAM, "◁))"],
]);
row(0, 15.25, [["DEL", 1, MIST, "◎"]]);
row(0, 16.5, [["SCRLK", 1, MIST], ["⊟"]]);
row(1, 0, [
  "` ~",
  "1 !",
  "2 @",
  "3 #",
  "4 $",
  "5 %",
  "6 ^",
  "7 &",
  "8 *",
  "9 (",
  "0 )",
  "- _",
  "= +",
  ["←", 2, MIST],
]);
row(1, 15.25, [["PGUP", 1, MIST]]);
row(1, 16.5, [
  ["NUM", 1, MIST],
  ["/", 1, MIST],
  ["*", 1, MIST],
  ["-", 1, MIST],
]);
row(2, 0, [
  ["TAB", 1.5, MIST],
  "Q",
  ["W", 1, CREAM, "win"],
  "E",
  "R",
  "T",
  "Y",
  "U",
  "I",
  "O",
  "P",
  "[ {",
  "] }",
  ["\\ |", 1.5],
]);
row(2, 15.25, [["PGDN", 1, MIST]]);
row(2, 16.5, [
  ["7", 1, CREAM, "Home"],
  ["8", 1, CREAM, "∧"],
  ["9", 1, CREAM, "PgUp"],
  ["+", 1, MIST, "", 2],
]);
row(3, 0, [
  ["CAPS", 1.75, MIST],
  "A",
  "S",
  "D",
  "F",
  "G",
  "H",
  "J",
  "K",
  "L",
  "; :",
  "' \"",
  ["ENTER", 2.25, SLATE],
]);
row(3, 16.5, [["4", 1, CREAM, "<"], ["5"], ["6", 1, CREAM, ">"]]);
row(4, 0, [
  ["SHIFT", 2.25, MIST],
  "Z",
  "X",
  "C",
  "V",
  "B",
  "N",
  ["M", 1, CREAM, "mac"],
  ", <",
  ". >",
  "/ ?",
  ["SHIFT", 1.75, MIST],
]);
row(4, 14.25, [["∧", 1, SLATE]]);
row(4, 16.5, [
  ["1", 1, CREAM, "End"],
  ["2", 1, CREAM, "∨"],
  ["3", 1, CREAM, "PgDn"],
  ["ENTER", 1, SLATE, "", 2],
]);
row(5, 0, [
  ["CTRL", 1.25, MIST],
  ["WIN", 1.25, MIST, "⌥"],
  ["ALT", 1.25, MIST, "⌘"],
  ["SPACE", 6.25, SLATE],
  ["ALT", 1, MIST, "⌘"],
  ["FN", 1, MIST],
  ["CTRL", 1, MIST],
]);
row(5, 13.25, [
  ["<", 1, SLATE],
  ["∨", 1, SLATE],
  [">", 1, SLATE],
]);
row(5, 16.5, [
  ["0", 2, CREAM, "Ins"],
  [".", 1, CREAM, "Del"],
]);
const PX = 150,
  atlas = document.createElement("canvas");
atlas.width = COLS * PX;
atlas.height = 6 * PX;
const ag = atlas.getContext("2d"),
  tex = new THREE.CanvasTexture(atlas);
tex.colorSpace = THREE.SRGBColorSpace;
tex.anisotropy = 16;
function legends() {
  ag.textAlign = "center";
  ag.textBaseline = "middle";
  for (const k of KEYS) {
    const x = k.x * PX,
      y = k.r * PX,
      cx = x + (k.w * PX) / 2;
    ag.fillStyle = k.c;
    ag.fillRect(x, y, k.w * PX, k.h * PX);
    ag.fillStyle = k.c === SLATE ? "#f3eee6" : "#1b232b";
    if (k.t === "SPACE") {
      ag.fillRect(cx - 24, y + PX * 0.24, 48, 5);
      continue;
    }
    const long = k.t.length > 3 || /^[A-Z]{3}/.test(k.t);
    ag.font = `700 ${/^F\d/.test(k.t) ? 34 : long ? (k.w > 1 ? 33 : 29) : k.t.length > 1 ? 44 : 56}px "Space Grotesk","PingFang SC",sans-serif`;
    ag.fillText(k.t, cx, y + PX * (k.s ? 0.34 : 0.37));
    if (k.s) {
      ag.font = '600 25px "Space Grotesk","PingFang SC",sans-serif';
      ag.globalAlpha = 0.75;
      ag.fillText(k.s, cx, y + PX * 0.6);
      ag.globalAlpha = 1;
    }
  }
  tex.needsUpdate = true;
}
// 键帽：几层圆角矩形往上收，顶面微微下凹
const TOP = [0.98, 0.95, 0.88, 0.84, 0.86, 0.88];
function cap(k) {
  const W = k.w * u - 0.09,
    D = k.h * u - 0.09,
    H = TOP[k.r],
    n = 8,
    pts = [],
    uv = [],
    id = [],
    M = n * 4;
  const ring = (w, d, r, y, dz, dish) => {
    for (let c = 0; c < 4; c++)
      for (let i = 0; i < n; i++) {
        const a = ((c + i / (n - 1)) * Math.PI) / 2,
          sx = c === 0 || c === 3 ? 1 : -1,
          sz = c < 2 ? 1 : -1,
          x = sx * (w / 2 - r) + Math.cos(a) * r,
          z = sz * (d / 2 - r) + Math.sin(a) * r;
        pts.push(x, y - (dish ? dish * (1 - ((2 * x) / w) ** 2) : 0), z + dz);
        uv.push((k.x + k.w / 2 + x / u) / COLS, 1 - (k.r + k.h / 2 + (z + dz) / u) / 6);
      }
  };
  const tw = W - 0.52,
    td = D - 0.46,
    dz = -0.06;
  ring(W, D, 0.1, 0, 0);
  ring(W, D, 0.12, 0.1, 0);
  ring(mix(W, tw, 0.55), mix(D, td, 0.55), 0.2, H * 0.58, dz * 0.6);
  ring(tw + 0.06, td + 0.06, 0.28, H - 0.07, dz);
  ring(tw - 0.02, td - 0.02, 0.27, H - 0.015, dz);
  ring(tw - 0.1, td - 0.1, 0.24, H, dz);
  for (const s of [0.8, 0.55, 0.3, 0.05]) ring(tw * s, td * s, 0.24 * s, H, dz);
  const L = pts.length / 3 / M;
  for (let l = 0; l < L - 1; l++)
    for (let i = 0; i < M; i++) {
      const a = l * M + i,
        b = l * M + ((i + 1) % M);
      id.push(a, a + M, b, b, a + M, b + M);
    }
  for (let i = 1; i < M - 1; i++) id.push((L - 1) * M, (L - 1) * M + i + 1, (L - 1) * M + i);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(id);
  g.computeVertexNormals();
  return g;
}
const capM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.58 }),
  KX = (x) => (x - COLS / 2) * u,
  KZ = (r) => (r - 3) * u;
for (const k of KEYS) {
  k.pos = V(
    KX(k.x + k.w / 2),
    0,
    KZ(k.r + k.h / 2) + (k.c === SLATE && /[<>∧∨]/.test(k.t) ? 0.22 : 0),
  );
  k.mesh = new THREE.Mesh(cap(k), capM);
  k.mesh.position.copy(k.pos);
  k.mesh.castShadow = k.mesh.receiveShadow = true;
  desk.add(k.mesh);
}
{
  const shell = new THREE.MeshStandardMaterial({ color: "#f0e7de", roughness: 0.5 }),
    put = (g, m, x, y, z) => {
      const o = new THREE.Mesh(g, m);
      o.position.set(x, y, z);
      o.castShadow = o.receiveShadow = true;
      desk.add(o);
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
  const IW = COLS * u + 0.12,
    ID = 6 * u + 0.34,
    OW = IW + 1.5,
    OD = ID + 1.7,
    ex = (s, h, b) =>
      new THREE.ExtrudeGeometry(s, {
        depth: h - b * 2,
        bevelSize: b,
        bevelThickness: b,
        bevelSegments: 5,
        curveSegments: 12,
      })
        .rotateX(-Math.PI / 2)
        .translate(0, b, 0);
  const ringS = rr(OW - 0.3, OD - 0.3, 0.75);
  ringS.holes.push(rr(IW + 0.3, ID + 0.3, 0.2));
  put(ex(ringS, 2.5, 0.15), shell, 0, -2.12, 0.06);
  put(new THREE.BoxGeometry(IW + 0.5, 0.4, ID + 0.5), shell, 0, -1.8, 0.06);
  put(
    new THREE.BoxGeometry(IW, 0.06, ID),
    new THREE.MeshStandardMaterial({ color: "#39414a", roughness: 0.9 }),
    0,
    -0.5,
    0.06,
  );
  const fill = (x0, r0, x1, r1) =>
    put(
      new THREE.BoxGeometry((x1 - x0) * u - 0.02, 0.9, (r1 - r0) * u),
      shell,
      KX((x0 + x1) / 2),
      -0.07,
      KZ((r0 + r1) / 2),
    );
  for (const f of [
    [1, 0, 2, 1],
    [6, 0, 6.5, 1],
    [10.5, 0, 11, 1],
    [15, 0, 15.25, 3],
    [16.25, 0, 16.5, 3],
    [18.5, 0, 20.5, 1],
    [15, 3, 16.5, 4],
    [14, 4, 14.25, 5],
    [15.25, 4, 16.5, 5],
    [13, 5, 13.25, 6],
    [16.25, 5, 16.5, 6],
  ])
    fill(...f);
  for (let i = 0; i < 3; i++)
    put(
      new THREE.BoxGeometry(0.34, 0.03, 0.17),
      new THREE.MeshStandardMaterial({ color: "#2b3036", roughness: 0.3 }),
      KX(15.95),
      0.385,
      KZ(3.55 + i * 0.48),
    );
  const met = new THREE.MeshStandardMaterial({ color: "#b9bcc0", metalness: 1, roughness: 0.28 }),
    kn = new THREE.CylinderGeometry(0.98, 1.02, 0.95, 96, 1),
    p = kn.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)),
      r = Math.hypot(p.getX(i), p.getZ(i));
    if (r > 0.5) {
      const q = r + (i % 2 ? 0.025 : -0.02);
      p.setX(i, Math.cos(a) * q);
      p.setZ(i, Math.sin(a) * q);
    }
  }
  kn.computeVertexNormals();
  put(kn, met, KX(19.55), 0.86, KZ(0.5));
  put(new THREE.CylinderGeometry(0.74, 0.78, 0.06, 64), shell, KX(19.55), 1.36, KZ(0.5));
}

// ---------- 手 ----------
const metal = new THREE.MeshStandardMaterial({ color: "#a2a6aa", metalness: 0.82, roughness: 0.4 }),
  pale = new THREE.MeshStandardMaterial({ color: "#d3d6d8", metalness: 0.55, roughness: 0.36 });
// 一块零件里哪里是黑胶、金属、浅色，按像素算，分界才干净。返回 vec2(金属, 浅色)
const CUT = {
  palm: "vec2(1. - B(2.3 + .55 * cos(p.x / 1.6), p.z), 0.)",
  f_knuckle: "vec2(1., 0.)",
  f_proximal: "vec2(max(1. - B(.75, p.z), B(3.95, p.z)), 0.)",
  f_middle: "vec2(max(1. - B(.62, p.z), B(1.85, p.z)), 0.)",
  f_distal_pst: "vec2(1. - B(.62, p.z), B(2.92 - p.y * .5, p.z))",
  lf_metacarpal: "vec2(1. - B(1.7, p.z), 0.)",
  th_proximal: "vec2(1. - B(.9, p.z), 1.)",
  th_middle: "vec2(0., 1.)",
  th_distal_pst: "vec2(0., 1.)",
};
const skin = {};
for (const n in CUT) {
  const m = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.5, metalness: 0 });
  m.customProgramCacheKey = () => n;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vP;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vP; float B(float e, float x){ float w = fwidth(x) + .012; return smoothstep(e - w, e + w, x); } vec2 cut(vec3 p){ return ${CUT[n]}; }`,
      )
      .replace(
        "#include <color_fragment>",
        "vec2 kk = cut(vP); diffuseColor.rgb = mix(mix(vec3(.022,.024,.027), vec3(.36,.375,.39), kk.x), vec3(.60,.615,.63), kk.y);",
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "float roughnessFactor = mix(mix(.50, .40, kk.x), .40, kk.y);",
      )
      .replace(
        "#include <metalnessmap_fragment>",
        "float metalnessFactor = mix(mix(0., .82, kk.x), .45, kk.y);",
      );
  };
  skin[n] = m;
}
const X = V(1, 0, 0),
  Y = V(0, 1, 0),
  meta = handMeta,
  bin = await fetch(handUrl).then((r) => r.arrayBuffer()),
  geo = {};
for (const n in meta) {
  const [o, v, i] = meta[n],
    g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(bin, o, v * 3), 3));
  g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(bin, o + v * 12, v * 3), 3));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, o + v * 24, i), 1));
  geo[n] = g;
}
const HOME = {
    l: { I: "R", M: "E", R: "W", L: "Q", T: "SPACE" },
    r: { I: "U", M: "I", R: "O", L: "P", T: "SPACE" },
  },
  key = (t) => KEYS.find((k) => k.t === t);
const KN = { I: [3.3, 9.5], M: [1.1, 9.9], R: [-1.1, 9.5], L: [-3.3, 8.65] },
  A1 = 4.5,
  A2 = 2.5,
  A3 = 2.75,
  PAD = 0.35,
  CUP = 0.62,
  SIZE = 0.9;
function makeHand(side) {
  const root = new THREE.Group(),
    flip = new THREE.Group(),
    h = { side, root, flip, f: {} };
  flip.scale.set(side === "l" ? -SIZE : SIZE, SIZE, SIZE);
  flip.rotation.y = 0;
  root.add(flip);
  desk.add(root);
  const part = (n, p, x = 0, y = 0, z = 0) => {
    const b = new THREE.Group();
    b.position.set(x, y, z);
    if (n) {
      const m = new THREE.Mesh(geo[n], skin[n]);
      m.castShadow = m.receiveShadow = true;
      b.add(m);
    }
    p.add(b);
    return b;
  };
  const palm = part("palm", flip);
  part("lf_metacarpal", palm, -3.3, 0, 2.071);
  {
    // 手腕收口：一块圆角金属板，四颗螺丝
    const s = new THREE.Shape();
    s.absellipse(0, 0, 3.0, 1.62, 0, Math.PI * 2);
    const c = new THREE.Mesh(
      new THREE.ExtrudeGeometry(s, {
        depth: 2.1,
        bevelSize: 0.28,
        bevelThickness: 0.28,
        bevelSegments: 6,
        curveSegments: 48,
      }),
      metal,
    );
    c.position.set(0, -0.15, -2.35);
    c.castShadow = c.receiveShadow = true;
    palm.add(c);
    for (const [x, y] of [
      [-1.7, 0.55],
      [1.7, 0.55],
      [-1.7, -0.85],
      [1.7, -0.85],
    ]) {
      const b = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.3, 6).rotateX(Math.PI / 2),
        pale,
      );
      b.position.set(x, y, -2.72);
      palm.add(b);
    }
  }
  for (const n in KN) {
    const k = part("f_knuckle", palm, KN[n][0], 0, KN[n][1]),
      a = part("f_proximal", k),
      b = part("f_middle", a, 0, 0, A1),
      c = part("f_distal_pst", b, 0, 0, A2);
    h.f[n] = { k, a, b, c };
  }
  const t0 = part(null, palm, 3.4, -0.858, 2.9);
  t0.quaternion.set(0, 0.382683, 0, 0.92388);
  const t1 = part(null, t0),
    t2 = part("th_proximal", t1),
    t3 = part(null, t2, 0, 0, 3.8),
    t4 = part("th_middle", t3),
    t5 = part(null, t4, 0, 0, 3.2);
  t5.quaternion.set(0, 0, -Math.SQRT1_2, Math.SQRT1_2);
  const t6 = part("th_distal_pst", t5);
  h.t = { t1, t2, t4, t6, q: [0.2, 0.7, 0.1, 0.5] };
  return h;
}
const hands = { l: makeHand("l"), r: makeHand("r") };
// 四指：先算左右摆，再在弯曲平面里解两节（末节跟着中节一起弯）
function bend(h, n, p) {
  const [x0, z0] = KN[n],
    F = h.f[n],
    dx = p.x - x0,
    dz = p.z - z0,
    a = clamp(Math.atan2(dx, dz), -0.58, 0.58),
    Lz = Math.hypot(dx, dz) * Math.sign(dz || 1),
    Ly = -p.y,
    D = Math.hypot(Lz, Ly);
  const tip = (q) => {
    const e = q * (1 + CUP);
    return [
      A1 + A2 * Math.cos(q) + A3 * Math.cos(e) - PAD * Math.sin(e),
      A2 * Math.sin(q) + A3 * Math.sin(e) + PAD * Math.cos(e),
    ];
  };
  let lo = 0.05,
    hi = 1.55;
  for (let i = 0; i < 22; i++) {
    const m = (lo + hi) / 2,
      [z, y] = tip(m);
    if (Math.hypot(z, y) > D) lo = m;
    else hi = m;
  }
  const q = (lo + hi) / 2,
    [z, y] = tip(q),
    b = Math.atan2(Ly, Lz) - Math.atan2(y, z);
  F.k.quaternion.setFromAxisAngle(Y, a);
  F.a.quaternion.setFromAxisAngle(X, clamp(b, -0.5, 1.57));
  F.b.quaternion.setFromAxisAngle(X, q);
  F.c.quaternion.setFromAxisAngle(X, q * CUP);
}
// 拇指：四个关节，数值反解
const m4 = new THREE.Matrix4(),
  acc = new THREE.Matrix4(),
  qt = new THREE.Quaternion(),
  one = V(1, 1, 1),
  REST = [0.25, 0.75, 0.05, 0.45],
  LIM = [
    [-1.04, 1.04],
    [0, 1.22],
    [-0.69, 0.69],
    [-0.2, 1.3],
  ];
const Q0 = new THREE.Quaternion(0, 0.382683, 0, 0.92388),
  Q5 = new THREE.Quaternion(0, 0, -Math.SQRT1_2, Math.SQRT1_2),
  nZ = V(0, 0, -1),
  nY = V(0, -1, 0),
  step = (p, q) => acc.multiply(m4.compose(p, q, one)),
  P0 = V(3.4, -0.858, 2.9),
  O = V(),
  P3 = V(0, 0, 3.8),
  P5 = V(0, 0, 3.2);
function thumbTip(q, out) {
  acc.identity();
  step(P0, Q0);
  step(O, qt.setFromAxisAngle(nZ, q[0]));
  step(O, qt.setFromAxisAngle(X, q[1]));
  step(P3, qt.setFromAxisAngle(nY, q[2]));
  step(P5, Q5);
  step(O, qt.setFromAxisAngle(X, q[3]));
  return out.set(0, -0.3, 3.0).applyMatrix4(acc);
}
const e0 = V(),
  e1 = V();
function thumb(h, p) {
  const q = (h.t.q = [...REST]);
  p = p.clone().sub(P0).clampLength(0, 8.9).add(P0); // 每帧都从自然姿势算起，不会来回跳
  for (let it = 0; it < 14; it++) {
    thumbTip(q, e0);
    const J = [],
      E = [p.x - e0.x, p.y - e0.y, p.z - e0.z];
    for (let i = 0; i < 4; i++) {
      q[i] += 0.01;
      thumbTip(q, e1);
      q[i] -= 0.01;
      J.push([(e1.x - e0.x) * 100, (e1.y - e0.y) * 100, (e1.z - e0.z) * 100]);
    }
    const A = new THREE.Matrix3(),
      s = (a, b) => J.reduce((t, j) => t + j[a] * j[b], 0);
    A.set(
      s(0, 0) + 1.2,
      s(0, 1),
      s(0, 2),
      s(1, 0),
      s(1, 1) + 1.2,
      s(1, 2),
      s(2, 0),
      s(2, 1),
      s(2, 2) + 1.2,
    );
    const v = V(...E).applyMatrix3(A.invert());
    for (let i = 0; i < 4; i++)
      q[i] = clamp(
        q[i] + J[i][0] * v.x + J[i][1] * v.y + J[i][2] * v.z + (REST[i] - q[i]) * 0.02,
        ...LIM[i],
      );
  }
  h.t.t1.quaternion.setFromAxisAngle(nZ, q[0]);
  h.t.t2.quaternion.setFromAxisAngle(X, q[1]);
  h.t.t4.quaternion.setFromAxisAngle(nY, q[2]);
  h.t.t6.quaternion.setFromAxisAngle(X, q[3]);
}

// ---------- 谱子：每个字由哪根手指、什么时候敲 ----------
const RATE = 1.75,
  TEXT = [
    "import { agent } from 'now';",
    "const goal = await ask('me');",
    "const plan = agent.plan(goal);",
    "for (const step of plan) {",
    "  const code = await agent.write(step);",
    "  const ok = await agent.test(code);",
    "  if (!ok) await agent.fix(code);",
    "}",
    "await agent.ship(goal);",
  ],
  BY = {};
const lay = (s, who) => {
  for (const c of s) BY[c] = who;
};
lay("qa1", "lL");
lay("wsz2", "lR");
lay("edx3", "lM");
lay("crfvtgb45", "lI");
lay("yhnujm67", "rI");
lay("ik,8", "rM");
lay("ol.9", "rR");
lay("p;/'-=0[]", "rL");
BY[" "] = "rT";
BY["\n"] = "rL";
const find = (c) =>
  c === " "
    ? key("SPACE")
    : c === "\n"
      ? key("ENTER")
      : KEYS.find(
          (k) =>
            k.x < 15 &&
            (k.t.length === 1 || k.t[1] === " ") &&
            (k.t[0] === c.toUpperCase() || k.t[2] === c),
        );
const NOTES = [],
  shown = [];
let T = 0.9;
{
  let s = 9;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647,
    last = {};
  TEXT.forEach((line, li) => {
    const body = line.trimStart();
    line
      .slice(0, line.length - body.length)
      .split("")
      .forEach((c) => shown.push([T + 0.1, c, li]));
    for (const c of body + "\n") {
      const k = find(c),
        who = BY[c] || BY[k.t[0].toLowerCase()];
      T += 0.135 + rnd() * 0.06 + (c === " " ? 0.02 : 0) + (c === "\n" ? 0.1 : 0);
      T = Math.max(T, (last[who] || -9) + 0.27);
      last[who] = T;
      NOTES.push({ t: T, side: who[0], f: who[1], k });
      shown.push([T, c, li]);
    }
    T += 0.16;
  });
  T += 2.6;
}
const homeOf = {};
for (const s of ["l", "r"])
  for (const n in HOME[s])
    homeOf[s + n] = key(HOME[s][n])
      .pos.clone()
      .add(V(0, 0, n === "L" ? 0.35 : 0.15));
homeOf.lT.x = KX(5.45);
homeOf.rT.x = KX(8.3);
homeOf.lT.z = homeOf.rT.z = key("SPACE").pos.z - 0.1;
const topY = (k) => TOP[k.r],
  DOWN = 0.3,
  push = (d) => ease((d + 0.045) / 0.045) * (1 - ease((d - 0.05) / 0.09)); // d：离敲下去那一刻的秒数

// 键盘在 (x, z) 处的高度：键帽带斜边、会跟着按下去；边框、桌面都算
const nowPress = new Map(),
  ROWS = [0, 1, 2, 3, 4, 5].map((r) => KEYS.filter((k) => k.r === r || (k.h > 1 && k.r === r - 1)));
function ground(x, z) {
  if (Math.abs(x) > (COLS * u) / 2 + 0.81 || Math.abs(z - 0.06) > 3 * u + 1.02) return -2.35;
  let h = -0.47;
  if (Math.abs(x) > (COLS * u) / 2 + 0.2 || Math.abs(z - 0.06) > 3 * u + 0.3) h = 0.38;
  for (const q of [-0.12, 0.12]) {
    const row = ROWS[clamp(Math.floor((z + q * 2) / u + 3), 0, 5)];
    for (const k of row) {
      const e = Math.min(
        (k.w * u - 0.09) / 2 - Math.abs(x - k.pos.x),
        (k.h * u - 0.09) / 2 - Math.abs(z - k.pos.z),
      );
      if (e > 0)
        h = Math.max(h, TOP[k.r] * Math.min(1, 0.1 + e / 0.27) - DOWN * (nowPress.get(k) || 0));
    }
  }
  return h;
}
const probe = {};
for (const n in geo) {
  const a = geo[n].attributes.position,
    st = Math.max(1, Math.floor(a.count / 90));
  probe[n] = [];
  for (let i = 0; i < a.count; i += st) probe[n].push(V().fromBufferAttribute(a, i));
}
const pv = V();
function sink(node, n) {
  node.updateWorldMatrix(true, false);
  let m = -9;
  for (const p of probe[n]) {
    pv.copy(p).applyMatrix4(node.matrixWorld);
    m = Math.max(m, ground(pv.x, pv.z) - pv.y);
  }
  return m;
}

const tmp = V(),
  off = V(),
  goal = V(),
  LEAN = 0.47,
  GAP = 2.02,
  BACK = 5.7,
  HIGH = 5.3;
function pose(h, t) {
  // 手掌提前往下一个键的方向挪，平滑、连续
  let w = 0.1,
    ox = 0,
    oz = 0,
    dip = 0,
    tilt = 0;
  const mine = NOTES.filter((n) => n.side === h.side && Math.abs(n.t - t) < 0.8);
  for (const n of mine) {
    const g = Math.exp(-(((n.t - t - 0.03) / 0.2) ** 2)),
      H0 = homeOf[h.side + n.f];
    w += g;
    if (n.f !== "T") {
      ox += g * clamp(n.k.pos.x - H0.x, -5, 5) * 0.85;
      oz += g * (n.k.pos.z - H0.z) * 0.95;
    }
    dip += push(t - n.t) * 0.08;
    tilt += g * { I: 1, M: 0.3, R: -0.4, L: -1, T: 0.8 }[n.f] * 0.03;
  }
  ox /= w;
  oz /= w;
  const sg = h.side === "l" ? 1 : -1,
    br = still ? 0 : Math.sin(t * 1.3 + sg) * 0.05,
    yaw = -sg * LEAN,
    mid = homeOf[h.side + "M"];
  h.root.rotation.set(0.17 + br * 0.12, yaw - ox * 0.012, sg * ((tilt / w) * 1.4 + 0.04), "YXZ");
  tmp
    .set(sg * 1.1, 0, -9.9)
    .multiplyScalar(SIZE)
    .applyEuler(h.root.rotation);
  h.root.position
    .set(
      mid.x + ox - sg * Math.sin(LEAN) * BACK,
      HIGH + br - dip,
      mid.z + oz + Math.cos(LEAN) * BACK,
    )
    .sub(tmp);
  h.root.updateMatrixWorld(true);
  off.set(ox, 0, oz);
  const G = {},
    hot = {};
  for (const n of ["I", "M", "R", "L", "T"]) {
    const H0 = homeOf[h.side + n],
      th = n === "T";
    goal.set(
      H0.x + off.x * (th ? 0.85 : 0.9),
      (th ? 0.88 : TOP[2]) + 0.42 + (still ? 0 : Math.sin(t * 1.9 + n.charCodeAt(0)) * 0.08),
      H0.z + off.z * (th ? 0.35 : 0.9),
    );
    let sum = 0,
      gx = 0,
      gy = 0,
      gz = 0;
    for (const m of mine)
      if (m.f === n) {
        const d = t - m.t,
          g = d < 0 ? ease((d + 0.21) / 0.17) : 1 - ease((d - 0.07) / 0.17);
        if (g <= 0) continue;
        const half = (Math.max(0, m.k.w - 1) * u) / 2,
          kx = clamp(H0.x + off.x, m.k.pos.x - half, m.k.pos.x + half),
          y =
            topY(m.k) +
            mix(
              d < 0 ? mix(0.85, 0, ease((d + 0.11) / 0.066)) : mix(0, 0.5, ease((d - 0.1) / 0.1)),
              -DOWN,
              push(d),
            );
        sum += g;
        gx += g * kx;
        gy += g * y;
        gz += g * (m.k.pos.z + 0.05);
      }
    if (sum) {
      const g = Math.min(1, sum);
      goal.set(mix(goal.x, gx / sum, g), mix(goal.y, gy / sum, g), mix(goal.z, gz / sum, g));
    }
    goal.y += 0.05;
    hot[n] = Math.min(1, sum);
    G[n] = goal.clone();
    h.flip.worldToLocal(G[n]);
  }
  // 相邻手指至少隔一指宽；正在敲键的不动，让旁边的让开
  for (let i = 0; i < 12; i++)
    for (const [a, b] of [
      ["L", "R"],
      ["R", "M"],
      ["M", "I"],
    ]) {
      const lack = GAP + (a === "L" ? 0.3 : 0) - (G[b].x - G[a].x);
      if (lack > 0) {
        const wa = 1.04 - hot[a],
          wb = 1.04 - hot[b];
        G[a].x -= (lack * wa) / (wa + wb);
        G[b].x += (lack * wb) / (wa + wb);
      }
    }
  for (const n of ["I", "M", "R", "L", "T"]) {
    const th = n === "T";
    goal.copy(G[n]);
    h.flip.localToWorld(goal); // 解一次，看指头有没有陷进键盘，陷多少抬多少
    for (let i = 0; i < 5; i++) {
      tmp.copy(goal);
      h.flip.worldToLocal(tmp);
      if (th) thumb(h, tmp);
      else bend(h, n, tmp);
      const s = th
        ? Math.max(sink(h.t.t6, "th_distal_pst"), sink(h.t.t4, "th_middle"))
        : Math.max(sink(h.f[n].c, "f_distal_pst"), sink(h.f[n].b, "f_middle"));
      if (s < -0.015) break;
      goal.y += s + 0.03;
    }
  }
}
for (const s in hands) {
  hands[s].flip.rotation.y = Math.PI;
}

// ---------- 视角：第一次滑进来时，镜头从侧面低处转到正面，再升到上方俯视、拉远，只走一次；之后停住，按住可以自己拖，双击复原 ----------
// 触屏只接管左右拖，上下留给页面滚动（CSS touch-action: pan-y）
const YAW = -0.15,
  PITCH = 0.84,
  view = { y: YAW, p: PITCH, ty: 0, tp: 0, at: still ? 0 : 9, by: YAW, bp: PITCH, up: 0 },
  SWING = 2.6,
  RISE = 1.1,
  OVER = 1.42; // ty/tp：用户拖出来的偏移；at：画面中心到过的最高处（占屏高几成），只减不增
let hold = null;
cv.addEventListener("pointerdown", (e) => {
  if (e.button || hold) return;
  hold = { id: e.pointerId, x: e.clientX, y: e.clientY };
  cv.setPointerCapture(e.pointerId);
});
cv.addEventListener("pointermove", (e) => {
  if (!hold || e.pointerId !== hold.id) return;
  view.ty -= (e.clientX - hold.x) * 0.0075;
  if (e.pointerType !== "touch") {
    const base = view.bp;
    view.tp = clamp(base + view.tp + (e.clientY - hold.y) * 0.006, 0.16, 1.5) - base;
  }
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
    const side = clamp(((view.at - 0.66) * 2 * innerHeight) / (innerHeight + b.height)),
      up = ease((0.66 - view.at) / 0.22);
    view.by = mix(YAW - SWING * side, -0.07, up);
    view.bp = Math.max(0.2, mix(PITCH - RISE * side, OVER, up));
    view.goUp = up;
  }
  const k = 1 - Math.exp(-lag * (hold ? 14 : 4.5));
  view.y += (view.by + view.ty - view.y) * k;
  view.p += (clamp(view.bp + view.tp, 0.16, 1.5) - view.p) * k;
  view.up += (view.goUp - view.up) * k;
  const turn = ease((1 - Math.cos(view.y - YAW)) * 1.2),
    low = ease((PITCH - view.p) / 0.6),
    high = ease((view.p - PITCH) / 0.5),
    far =
      71 *
      Math.max(1, 1.93 / cam.aspect) *
      (1 + 0.22 * turn + 0.1 * low + 0.34 * high + 0.12 * view.up),
    c = Math.cos(view.p);
  const tx = mix(-0.3, 0, turn),
    ty = mix(0, 1.5, low),
    tz = mix(mix(4.6, 5.4, high), mix(2.4, 5, high), turn);
  cam.position.set(
    tx + Math.sin(view.y) * c * far,
    ty + Math.sin(view.p) * far,
    tz + Math.cos(view.y) * c * far,
  );
  cam.lookAt(tx, ty, tz);
}

let lag = 9,
  W = 0,
  H = 0,
  D = 0,
  clock = 0,
  prev = 0,
  seen = true,
  line = -1;
function frame(t) {
  nowPress.clear();
  for (const n of NOTES) {
    const p = push(t - n.t);
    if (p > (nowPress.get(n.k) || 0)) nowPress.set(n.k, p);
  }
  pose(hands.l, t);
  pose(hands.r, t);
}
function draw(t) {
  frame(t);
  for (const k of KEYS) k.mesh.position.y = -DOWN * (nowPress.get(k) || 0);
  let at = 0;
  while (at < shown.length && t >= shown[at][0] - 0.01) at++;
  if (at !== line) {
    line = at;
    const rows = [""];
    for (let i = 0; i < at; i++) {
      const [, c, l] = shown[i];
      while (rows.length <= l) rows.push("");
      if (c === "\n") {
        if (l < TEXT.length - 1 && rows.length === l + 1) rows.push("");
      } else rows[l] += c;
    }
    codeEl.replaceChildren(
      ...rows.slice(-5).map((x) => {
        const d = document.createElement("span");
        d.textContent = x || "\u200b";
        return d;
      }),
    );
  }
  const w = cv.clientWidth,
    h = cv.clientHeight;
  if (w !== W || h !== H || D !== devicePixelRatio) {
    W = w;
    H = h;
    D = devicePixelRatio;
    R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    R.setSize(W, H, false);
    cam.aspect = W / H;
    cam.updateProjectionMatrix();
  }
  look();
  lag = 0;
  R.render(S, cam);
}
new IntersectionObserver(([e]) => {
  seen = e.isIntersecting;
}).observe(box);
document.fonts
  .load('600 30px "Space Grotesk"')
  .catch(() => {})
  .then(legends);
legends();
function loop(ms) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, ms / 1000 - prev);
  prev = ms / 1000;
  if (!seen) return;
  if (lag !== 9) lag = dt;
  if (!still) clock = (clock + dt * RATE) % T;
  draw(still ? T * 0.55 : clock);
}
requestAnimationFrame(loop);
