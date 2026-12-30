/**
 * @purpose 年终总结 2026：流水线动画里手后面的机械臂
 * @role    只被 line.js 使用
 * @deps    three
 * @gotcha  单位厘米
 */
/* 机械臂：立在地上的底座 + 转台 + 大臂 + 小臂 + 手腕，末端接机械手。每帧给手腕位置和手的朝向，两节臂反解。 */
import * as THREE from "three";
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  ZZ = V(0, 0, 1);
const dark = new THREE.MeshStandardMaterial({ color: "#2a2e32", roughness: 0.5, metalness: 0.25 }),
  steel = new THREE.MeshStandardMaterial({ color: "#a7abaf", metalness: 0.85, roughness: 0.32 }),
  rod = new THREE.MeshStandardMaterial({ color: "#dfe2e4", metalness: 0.95, roughness: 0.16 }),
  grey = new THREE.MeshStandardMaterial({ color: "#777d82", metalness: 0.7, roughness: 0.42 }),
  orange = new THREE.MeshStandardMaterial({ color: "#f0562b", roughness: 0.45 }),
  rubber = new THREE.MeshStandardMaterial({ color: "#17191b", roughness: 0.8 });
const put = (p, g, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  p.add(o);
  return o;
};
const cylX = (r, l, s = 40) => new THREE.CylinderGeometry(r, r, l, s).rotateZ(Math.PI / 2),
  cylZ = (a, b, l, s = 32) =>
    new THREE.CylinderGeometry(b, a, l, s).rotateX(Math.PI / 2).translate(0, 0, l / 2);
// 沿 z 的梁：侧面是两头圆、中间收腰的板，中间镂空
function beam(L, h0, h1, t, holes = true) {
  const s = new THREE.Shape();
  s.moveTo(0, -h0);
  s.quadraticCurveTo(L * 0.45, -h0 * 0.62, L, -h1);
  s.absarc(L, 0, h1, -Math.PI / 2, Math.PI / 2);
  s.quadraticCurveTo(L * 0.45, h0 * 0.62, 0, h0);
  s.absarc(0, 0, h0, Math.PI / 2, Math.PI * 1.5);
  if (holes)
    for (const [a, b] of [
      [0.2, 0.42],
      [0.5, 0.72],
    ]) {
      const p = new THREE.Path(),
        r = h1 * 0.42;
      p.moveTo(L * a, -r);
      p.lineTo(L * b, -r);
      p.absarc(L * b, 0, r, -Math.PI / 2, Math.PI / 2);
      p.lineTo(L * a, r);
      p.absarc(L * a, 0, r, Math.PI / 2, Math.PI * 1.5);
      s.holes.push(p);
    }
  return new THREE.ExtrudeGeometry(s, {
    depth: t,
    bevelSize: 0.035,
    bevelThickness: 0.035,
    bevelSegments: 3,
    curveSegments: 18,
  })
    .translate(0, 0, -t / 2)
    .rotateY(-Math.PI / 2);
} // 形状 x→z，y→y，厚度→x
function piston(S, r) {
  const g = new THREE.Group();
  S.add(g);
  const a = put(g, cylZ(r, r, 1), dark),
    c = put(g, cylZ(r * 1.18, r * 1.18, 0.14), steel),
    b = put(g, cylZ(r * 0.52, r * 0.52, 1), rod),
    e0 = put(g, new THREE.SphereGeometry(r * 1.1, 20, 14), steel),
    e1 = put(g, new THREE.SphereGeometry(r * 0.95, 20, 14), steel),
    d = V();
  return (p, q, body) => {
    d.subVectors(q, p);
    const l = d.length();
    g.position.copy(p);
    g.quaternion.setFromUnitVectors(ZZ, d.divideScalar(l));
    a.scale.z = body;
    c.position.z = body - 0.1;
    b.position.z = body * 0.5;
    b.scale.z = l - body * 0.5;
    e0.position.z = 0;
    e1.position.z = l;
  };
}
function cable(S, r) {
  const N = 18,
    m = put(
      S,
      new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(), V(0, 1), V(1, 1)), N, r, 7),
      rubber,
    );
  m.frustumCulled = false;
  return (a, b, c, d) => {
    const g = new THREE.TubeGeometry(new THREE.CubicBezierCurve3(a, b, c, d), N, r, 7);
    for (const k of ["position", "normal"]) {
      m.geometry.attributes[k].array.set(g.attributes[k].array);
      m.geometry.attributes[k].needsUpdate = true;
    }
    g.dispose();
  };
}
export function makeArm(S, base, pole, L1 = 4.7, L2 = 4.1) {
  const g = new THREE.Group();
  g.position.copy(base);
  S.add(g);
  const SH = 1.95;
  put(g, new THREE.CylinderGeometry(1.32, 1.42, 0.3, 64), dark, 0, 0.15, 0);
  put(g, new THREE.CylinderGeometry(1.2, 1.3, 0.12, 64), steel, 0, 0.36, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    put(
      g,
      new THREE.CylinderGeometry(0.075, 0.075, 0.1, 6),
      steel,
      Math.cos(a) * 1.31,
      0.32,
      Math.sin(a) * 1.31,
    );
  }
  const turn = new THREE.Group();
  g.add(turn);
  put(turn, new THREE.CylinderGeometry(0.92, 1.02, 0.5, 56), dark, 0, 0.67, 0);
  put(turn, new THREE.CylinderGeometry(0.935, 0.935, 0.07, 56), orange, 0, 0.84, 0);
  for (const x of [-0.66, 0.66]) {
    const o = put(turn, beam(SH - 0.8, 0.62, 0.5, 0.2, false), grey, x, 0.8, 0);
    o.rotation.x = -Math.PI / 2;
  }
  put(turn, cylX(0.36, 1.74), steel, 0, SH, 0);
  for (const x of [-0.9, 0.9]) put(turn, cylX(0.2, 0.06), orange, x, SH, 0);
  const a = new THREE.Group(),
    b = new THREE.Group(),
    w = new THREE.Group();
  S.add(a, b, w);
  for (const x of [-0.4, 0.4]) put(a, beam(L1, 0.46, 0.34, 0.14), dark, x);
  for (const z of [0.95, 2.2, 3.5]) put(a, cylX(0.09, 0.8, 20), steel, 0, 0, z);
  put(a, cylX(0.3, 1.24), steel, 0, 0, L1);
  for (const x of [-0.65, 0.65]) put(a, cylX(0.17, 0.06), orange, x, 0, L1);
  put(b, beam(L2 - 0.1, 0.34, 0.22, 0.34, false), grey);
  for (const x of [-0.27, 0.27]) {
    put(b, cylZ(0.055, 0.055, L2 - 0.7, 16), rod, x, -0.2, 0.4);
  }
  put(b, new THREE.BoxGeometry(0.42, 0.16, 0.5), dark, 0, 0.24, 1.0);
  put(b, new THREE.BoxGeometry(0.36, 0.3, 0.7), dark, 0, 0.05, -0.42);
  put(b, new THREE.BoxGeometry(0.44, 0.5, 0.3), dark, 0, 0, L2 * 0.62);
  put(b, cylX(0.24, 0.62), steel, 0, 0, L2);
  for (const x of [-0.33, 0.33]) put(b, cylX(0.12, 0.05), orange, x, 0, L2);
  put(w, new THREE.SphereGeometry(0.3, 28, 20), steel);
  put(w, cylZ(0.26, 0.42, 0.34), dark, 0, 0, 0.1);
  put(w, cylZ(0.44, 0.44, 0.1), steel, 0, 0, 0.42);
  put(w, cylZ(0.4, 0.58, 0.18), dark, 0, 0, 0.52);
  const p1 = piston(S, 0.17),
    p2 = piston(S, 0.13),
    c1 = cable(S, 0.055),
    c2 = cable(S, 0.045),
    sh = V(),
    d = V(),
    up = V(),
    E = V(),
    x = V(),
    y = V(),
    m = new THREE.Matrix4(),
    P = Array.from({ length: 6 }, () => V()),
    WL = 0.72;
  const aim = (o, from, to) => {
    d.subVectors(to, from).normalize();
    y.copy(up).addScaledVector(d, -up.dot(d)).normalize();
    x.crossVectors(y, d);
    o.position.copy(from);
    o.quaternion.setFromRotationMatrix(m.makeBasis(x, y, d));
    o.updateMatrixWorld(true);
  };
  return {
    a,
    b,
    w,
    turn,
    base: g,
    stretch: 0,
    set(J0, dir, quat) {
      // J0：手腕接口（手的后端面）；dir：手指朝向
      const J = P[5].copy(J0).addScaledVector(dir, -WL);
      sh.copy(base);
      sh.y += SH;
      d.subVectors(J, sh);
      const D0 = d.length(),
        D = Math.min(D0, L1 + L2 - 0.02);
      this.stretch = D0 / (L1 + L2);
      d.normalize();
      up.copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
      const k = (L1 * L1 - L2 * L2 + D * D) / (2 * D),
        q = Math.sqrt(Math.max(0, L1 * L1 - k * k));
      E.copy(sh).addScaledVector(d, k).addScaledVector(up, q);
      this.E = E;
      turn.rotation.y = Math.atan2(
        E.x - sh.x + (J.x - sh.x) * 0.4,
        E.z - sh.z + (J.z - sh.z) * 0.4,
      );
      aim(a, sh, E);
      aim(b, E, J);
      w.position.copy(J);
      w.quaternion.copy(quat);
      w.updateMatrixWorld(true);
      turn.updateWorldMatrix(true, false);
      p1(
        P[0].set(0, 0.95, 0.72).applyMatrix4(turn.matrixWorld),
        P[1].set(0, -0.05, 2.2).applyMatrix4(a.matrixWorld),
        1.35,
      );
      p2(
        P[0].set(0, 0.1, 1.6).applyMatrix4(a.matrixWorld),
        P[1].set(0, 0.1, -0.62).applyMatrix4(b.matrixWorld),
        1.45,
      );
      c1(
        P[0].set(0.5, 0.2, 3.3).applyMatrix4(a.matrixWorld),
        P[1].set(0.75, 0.9, L1 + 0.3).applyMatrix4(a.matrixWorld),
        P[2].set(0.6, 1.0, 0.1).applyMatrix4(b.matrixWorld),
        P[3].set(0.2, 0.3, 1.1).applyMatrix4(b.matrixWorld),
      );
      c2(
        P[0].set(-0.15, 0.26, 1.2).applyMatrix4(b.matrixWorld),
        P[1].set(-0.2, 0.7, L2 * 0.7).applyMatrix4(b.matrixWorld),
        P[2].set(0, 0.8, -0.35).applyMatrix4(w.matrixWorld),
        P[3].set(0, 0.4, 0.5).applyMatrix4(w.matrixWorld),
      );
    },
  };
}
