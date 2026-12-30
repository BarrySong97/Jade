/**
 * @purpose 年终总结 2026：机械手建模与手指弯曲、拇指反解
 * @role    只被 line.js 使用
 * @deps    three、hand.bin、hand-meta.json
 * @gotcha  模型是 Shadow Hand（Apache-2.0），许可证在 src/assets/year-2026/LICENSE-shadow-hand.txt
 */
/* 机械手（Shadow Hand，Apache-2.0）：建模、握住圆柱时的手指弯曲、拇指反解。单位厘米。
   手的坐标：手指朝 +z，手心朝 -y，拇指在 +x 一侧；左手是镜像。 */
import * as THREE from "three";
import handMeta from "./hand-meta.json";
import handUrl from "@/assets/year-2026/hand.bin?url";
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  X = V(1, 0, 0),
  clamp = (x, a, b) => Math.max(a, Math.min(b, x));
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
  const m = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.5 });
  m.customProgramCacheKey = () => "h" + n;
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
const metal = new THREE.MeshStandardMaterial({ color: "#a2a6aa", metalness: 0.82, roughness: 0.4 }),
  pale = new THREE.MeshStandardMaterial({ color: "#d3d6d8", metalness: 0.55, roughness: 0.36 });
const geo = {};
export async function loadHand() {
  const meta = handMeta,
    bin = await fetch(handUrl).then((r) => r.arrayBuffer());
  for (const n in meta) {
    const [o, v, i] = meta[n],
      g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(bin, o, v * 3), 3));
    g.setAttribute(
      "normal",
      new THREE.BufferAttribute(new Float32Array(bin, o + v * 12, v * 3), 3),
    );
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, o + v * 24, i), 1));
    geo[n] = g;
  }
}
export const KN = { I: [3.3, 9.5], M: [1.1, 9.9], R: [-1.1, 9.5], L: [-3.3, 8.65] };
export function makeHand(side, size) {
  const root = new THREE.Group(),
    flip = new THREE.Group(),
    h = { root, flip, f: {} };
  flip.scale.set(side === "l" ? -size : size, size, size);
  root.add(flip);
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
    const s = new THREE.Shape();
    s.absellipse(0, 0, 3, 1.62, 0, Math.PI * 2);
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
      b = part("f_middle", a, 0, 0, 4.5),
      c = part("f_distal_pst", b, 0, 0, 2.5);
    h.f[n] = [a, b, c];
  }
  const t0 = part(null, palm, 3.4, -0.858, 2.9);
  t0.quaternion.copy(Q0);
  const t1 = part(null, t0),
    t2 = part("th_proximal", t1),
    t3 = part(null, t2, 0, 0, 3.8),
    t4 = part("th_middle", t3),
    t5 = part(null, t4, 0, 0, 3.2);
  t5.quaternion.copy(Q5);
  h.t = [t1, t2, t4, part("th_distal_pst", t5)];
  return h;
}
export const flex = (h, n, q) => h.f[n].forEach((o, i) => o.quaternion.setFromAxisAngle(X, q[i]));
// 四指握住轴向为 x、圆心在 (cy, cz)、半径 r 的圆柱：一节一节弯，碰到为止
export function wrap(n, r, cy, cz, thick = 0.92) {
  let y = 0,
    z = KN[n][1],
    q = 0;
  const out = [],
    L = [4.5, 2.5, 2.7],
    top = [1.45, 1.6, 1.25],
    from = [-0.25, 0, 0];
  for (let i = 0; i < 3; i++) {
    let a = from[i];
    for (; a < top[i]; a += 0.01) {
      const t = q + a,
        dy = -Math.sin(t),
        dz = Math.cos(t),
        u = clamp((cy - y) * dy + (cz - z) * dz, 0, L[i]),
        d = Math.hypot(y + dy * u - cy, z + dz * u - cz);
      if (d < r + thick && u > 0.4) break;
    }
    q += a;
    out.push(a);
    y -= Math.sin(q) * L[i];
    z += Math.cos(q) * L[i];
  }
  return out;
}
const Q0 = new THREE.Quaternion(0, 0.382683, 0, 0.92388),
  Q5 = new THREE.Quaternion(0, 0, -Math.SQRT1_2, Math.SQRT1_2),
  nZ = V(0, 0, -1),
  nY = V(0, -1, 0),
  one = V(1, 1, 1),
  m4 = new THREE.Matrix4(),
  acc = new THREE.Matrix4(),
  qt = new THREE.Quaternion(),
  P0 = V(3.4, -0.858, 2.9),
  O = V(),
  P3 = V(0, 0, 3.8),
  P5 = V(0, 0, 3.2),
  step = (p, q) => acc.multiply(m4.compose(p, q, one)),
  REST = [0.25, 0.75, 0.05, 0.45],
  LIM = [
    [-1.04, 1.04],
    [0, 1.22],
    [-0.69, 0.69],
    [-0.2, 1.5],
  ],
  AX = [nZ, X, nY, X];
function tip(q, out) {
  acc.identity();
  step(P0, Q0);
  step(O, qt.setFromAxisAngle(nZ, q[0]));
  step(O, qt.setFromAxisAngle(X, q[1]));
  step(P3, qt.setFromAxisAngle(nY, q[2]));
  step(P5, Q5);
  step(O, qt.setFromAxisAngle(X, q[3]));
  return out.set(0, -0.6, 2.6).applyMatrix4(acc);
}
export function thumb(p) {
  const q = [...REST],
    a = V(),
    b = V();
  p = p.clone().sub(P0).clampLength(0, 9).add(P0);
  for (let it = 0; it < 30; it++) {
    tip(q, a);
    const J = [],
      E = V().subVectors(p, a);
    for (let i = 0; i < 4; i++) {
      q[i] += 0.01;
      tip(q, b);
      q[i] -= 0.01;
      J.push([(b.x - a.x) * 100, (b.y - a.y) * 100, (b.z - a.z) * 100]);
    }
    const s = (i, j) => J.reduce((t, c) => t + c[i] * c[j], i === j ? 1 : 0),
      v = E.applyMatrix3(
        new THREE.Matrix3()
          .set(s(0, 0), s(0, 1), s(0, 2), s(1, 0), s(1, 1), s(1, 2), s(2, 0), s(2, 1), s(2, 2))
          .invert(),
      );
    for (let i = 0; i < 4; i++)
      q[i] = clamp(
        q[i] + J[i][0] * v.x + J[i][1] * v.y + J[i][2] * v.z + (REST[i] - q[i]) * 0.01,
        ...LIM[i],
      );
  }
  return q;
}
export const bendThumb = (h, q) =>
  h.t.forEach((o, i) => o.quaternion.setFromAxisAngle(AX[i], q[i]));
