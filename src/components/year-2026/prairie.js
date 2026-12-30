/**
 * @purpose 年终总结 2026：整页最底部的 3D 草原
 * @role    scene.astro 在页面空闲时依次加载，画进 #prairie
 * @deps    butterfly.webp、原生 WebGL2（不用 three）
 * @gotcha  初始化要约 300ms，必须提前在空闲时做，别改成滑到才加载，否则滚动会卡
 */
import butterflyUrl from "@/assets/year-2026/butterfly.webp?url";
/* 结尾：一望无际的草原，铺在整页最底部。WebGL2 实时画；草、地面、花共用同一个风场，一阵风过来它们一起倒。
   滑到附近才开始画，离开就停。 */
{
  const $ = (s) => document.querySelector(s);
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
    mix = (a, b, t) => a + (b - a) * t;
  const ease = (x) => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  };
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cv = $("#prairie canvas"),
    gl = cv.getContext("webgl2", { antialias: true, alpha: false });
  if (!gl) throw new Error("这个浏览器不支持 WebGL2");

  // ---------- 共用：噪声、地形、风 ----------
  const COMMON = `#version 300 es
precision highp float; precision highp int;
uniform float T; uniform mat4 VP; uniform vec3 eye; uniform vec3 C[10]; // 0-4 草：暗 青 绿 暖 亮；5 远处的雾；6-8 天：地平线 中 顶；9 太阳
uniform vec4 puff; // puff: 点出来的那阵风 x,d,开始时间
float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*13.7); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
const vec2 WD=vec2(.94,.34);
// p=(x, 离镜头的纵深)
float land(vec2 p){
  float far=smoothstep(6.,46.,p.y);
  float y=(ns(p*.045+3.)-.5)*1.5*far + (ns(p*.13)-.5)*.22;
  y+=2.5*smoothstep(26.,96.,p.y)*.62-7.*smoothstep(92.,140.,p.y);
  return y-.55*exp(-pow((p.x-7.)/9.,2.)-pow((p.y-17.)/8.,2.)); // 右侧的浅洼
}
float gust(vec2 p){
  float side=dot(p,vec2(-WD.y,WD.x));
  float u=dot(p,WD)+(ns(p*.07)-.5)*13.+(ns(p*.021+9.)-.5)*20.;
  float ph=u/19.-T*.21, id=floor(ph), f=ph-id;
  float wave=smoothstep(.12,.72,f)*(1.-smoothstep(.87,.995,f));   // 前沿陡、尾巴长
  wave*=.4+.75*ns(vec2(id*7.3,side*.06));
  float small=ns(p*.42-WD*T*1.5)*.34+ns(p*1.3-WD*T*2.6)*.12;
  float g=wave+small*.7;
  float r=distance(p,puff.xy),a=T-puff.z;
  if(a<4.) g+=1.1*exp(-pow((r-a*5.)/1.5,2.))*exp(-a*.75);
  return clamp(g,0.,1.35);
}
vec3 haze(vec3 c,float d){ return mix(c,C[5],smoothstep(22.,110.,d)*.72); }
float shade(vec2 p){ return mix(.70,1.08,smoothstep(.34,.6,ns(p*.03-vec2(T*.035,0.))));  } // 云影
vec3 field(vec2 p,float g,float crest,float s){
  vec3 deep=C[0], teal=C[1], green=C[2], warm=C[3], sheen=C[4];
  float patchy=ns(p*.16+20.);
  vec3 c=mix(teal,mix(green,warm,patchy*.75),smoothstep(1.,.05,g));
  c=mix(deep,c,.16+.84*s);
  c=mix(c,sheen,clamp(crest*1.35,0.,.62)*s*mix(1.,.45,smoothstep(12.,60.,p.y)));
  c+=vec3(.16,.17,.02)*s*s*s*(1.-min(g,1.)*.6);            // 逆光的草尖
  return c;
}
`;
  const BLADE_V =
    COMMON +
    `
layout(location=0) in vec2 q;       // q.x 左右 -1..1，q.y 沿草叶 0..1
layout(location=1) in vec4 a;       // x, 纵深, 随机, 高度
layout(location=2) in vec4 b;       // 朝向, 宽, 相位, 种类（>0 是花茎）
out vec3 vc; 
vec3 bend(vec2 p,float L,float s,float g,float rnd,float ph){
  float flut=sin(T*(3.+rnd*2.)+ph)*.07*(1.+g);
  float th=clamp(.16+rnd*.32+g*1.38+flut,.05,1.95);
  vec2 dir=normalize(WD+vec2(rnd-.5,ph/6.28-.5)*mix(1.5,.35,min(g,1.)));
  return vec3(dir*L*(1.-cos(th*s))/th,L*sin(th*s)/th);
}
void main(){
  vec2 p=a.xy; float g=gust(p), crest=max(0.,g-gust(p+WD*(1.4+p.y*.05)));
  float L=a.w; vec3 o=bend(p,L,q.y,b.w>0.?g*.72:g,a.z,b.z);
  float w=b.y*(1.-pow(q.y,1.7)*.93);
  vec3 P=vec3(p.x+o.x+cos(b.x)*w*q.x, land(p)+o.z, -(p.y+o.y)+sin(b.x)*w*q.x*.5);
  float s=q.y;
  vec3 c=field(p,g,crest,s*(.72+.45*a.z));
  c*=.86+.3*fract(a.z*17.);
  if(fract(a.z*91.)>.965) c=mix(c,vec3(.72,.66,.36),s*.6);          // 夹几根枯黄的
  c*=mix(1.,.82+.3*q.x,.35)*shade(p);
  vc=haze(c,p.y); gl_Position=VP*vec4(P,1.);
}`;
  const FLOWER_V = BLADE_V.replace(
    "out vec3 vc;",
    "layout(location=3) in vec4 e; out vec3 vc; out vec2 uv; out float kind;",
  ).replace(
    /void main\(\)\{[\s\S]*$/,
    `void main(){
  vec2 p=a.xy; float g=gust(p); vec3 o=bend(p,a.w,1.,g*.72,a.z,b.z);
  vec3 P=vec3(p.x+o.x+e.x, land(p)+o.z+e.y, -(p.y+o.y)+e.z);
  float rot=b.x+sin(T*2.+b.z)*.12; vec2 k=mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*q;
  float tilt=.62+.3*fract(a.z*7.);
  P+=vec3(k.x,k.y*tilt+k.x*g*.2,k.y*.4)*e.w;
  uv=q; kind=b.w; 
  vec3 pink=mix(vec3(.95,.36,.68),vec3(.56,.27,.84),fract(a.z*5.+e.x*3.));
  vc=haze((b.w>1.5?vec3(.97,.96,.90):pink)*(.62+.35*fract(a.z*13.)+clamp(e.y*9.,-.2,.4))*shade(p),p.y);
  gl_Position=VP*vec4(P,1.);
}`,
  );
  // 粉色蓍草：主茎 → 顶端分叉 → 每枝托一小簇 → 几十朵小花拼成一个微拱的平顶
  const YARROW =
    BLADE_V.slice(0, BLADE_V.indexOf("void main(){"))
      .replace(
        "out vec3 vc;",
        "layout(location=3) in vec4 e; out vec3 vc; out vec2 uv; out float kind;",
      )
      .replace("in vec2 q;", "in vec4 q;") +
    `
const vec3 SUN=vec3(-.58,.70,-.42);
vec3 lean(vec3 v,float g){ v=vec3(v.x,v.y*.90-v.z*.43,v.z*.90+v.y*.43); float t=.03+g*.34; vec3 w=normalize(vec3(WD.x,0.,-WD.y)); // 花头跟着茎一起倾
  float k=dot(v,w); return v+w*(k*(cos(t)-1.)+v.y*sin(t))+vec3(0.,v.y*(cos(t)-1.)-k*sin(t),0.); }
vec3 root(vec2 p){ return vec3(p.x,land(p),-p.y); }
vec3 up(vec3 o){ return vec3(o.x,o.z,-o.y); }
`;
  const FLORET_V =
    YARROW +
    `
void main(){
  vec2 p=a.xy; float g=gust(p)*.72; vec3 tip=root(p)+up(bend(p,a.w,1.,g,a.z,b.z));
  float cr=cos(b.x),sr=sin(b.x); vec3 v=vec3(q.x*cr-q.y*sr,q.z,q.x*sr+q.y*cr);
  vec3 out3=normalize(vec3(e.x,.16,e.z)+1e-4); v+=vec3(0.,-dot(v,out3)*.32,0.);       // 越靠边的小花越往外倾
  vec3 P=tip+lean(e.xyz+v*e.w,g);
  vec3 n=normalize(lean(normalize(vec3(-q.x*cr*.35+e.x*4.,1.,-q.y*.35+e.z*4.)),g));
  float light=.66+.58*max(dot(n,SUN),0.), rr=length(q.xy), f=fract(b.w*7.13), young=fract(b.w*31.7);
  vec3 pink=mix(vec3(.96,.40,.70),vec3(.70,.36,.86),a.z*a.z); pink=mix(pink,vec3(.93,.66,.80),young*young*.6);
  vec3 c=q.w>.5?mix(vec3(1.,.90,.52),vec3(.88,.66,.30),f):pink*mix(.55,1.22,smoothstep(.2,.85,rr));
  c*=light*(.86+.24*f)*mix(.72,1.,smoothstep(.0,.05,e.y+.03))*shade(p);
  uv=vec2(0.); kind=0.; vc=haze(c,p.y); gl_Position=VP*vec4(P,1.);
}`;
  const TWIG_V =
    YARROW +
    `
void main(){ // e.w: 分叉高度；b.w: 0 细枝，1 羽状叶
  vec2 p=a.xy; float g=gust(p)*.72,t=q.y; vec3 base=root(p),A=base+up(bend(p,a.w,e.w,g,a.z,b.z));
  vec3 B=b.w>.5?A+e.xyz:base+up(bend(p,a.w,1.,g,a.z,b.z))+lean(e.xyz,g);
  vec3 P=mix(A,B,t); P.y+=b.w>.5?.035*sin(t*2.6):-.022*sin(t*3.14)*step(e.w,.96);
  vec3 side=normalize(cross(B-A,vec3(eye-P)));
  P+=side*q.x*b.y*(b.w>.5?sin(min(t*1.15+.12,1.)*3.0):1.-.35*t);
  vec3 c=mix(vec3(.07,.24,.05),vec3(.20,.44,.11),b.w>.5?.35+.4*t:.3+.5*t)*(.8+.25*q.x)*shade(p);
  uv=vec2(q.x,t); kind=b.w; vc=haze(c,p.y); gl_Position=VP*vec4(P,1.);
}`;
  const TWIG_F = `#version 300 es
precision highp float; in vec3 vc; in vec2 uv; in float kind; out vec4 o;
void main(){ if(kind>.5&&abs(uv.x)>.12&&fract(uv.y*13.+abs(uv.x)*-1.1)>.52) discard; o=vec4(pow(vc,vec3(1./1.75)),1.); }`;
  const FLAT_F = `#version 300 es
precision highp float; in vec3 vc; out vec4 o; void main(){ o=vec4(pow(vc,vec3(1./1.75)),1.); }`;
  const FLOWER_F = `#version 300 es
precision highp float; in vec3 vc; in vec2 uv; in float kind; out vec4 o;
void main(){ float r=length(uv),t=atan(uv.y,uv.x),n=kind>1.5?9.:5.;
  float e=.58+.4*abs(cos(t*n*.5)); if(r>e) discard;
  vec3 c=vc*(.68+.45*r); if(r<.2) c=kind>1.5?vec3(.95,.62,.08):vec3(.99,.83,.62)*.8;
  o=vec4(pow(c,vec3(1./1.75)),1.); }`;
  const LAND_V =
    COMMON +
    `
layout(location=0) in vec2 q; out vec2 p;
void main(){ float d=mix(.2,142.,pow(q.y,2.4)); p=vec2(q.x*(d*1.5+4.),d); gl_Position=VP*vec4(p.x,land(p)+.02+.34*smoothstep(8.,50.,d),-d,1.); }`;
  const LAND_F =
    COMMON +
    `
in vec2 p; out vec4 o;
void main(){ float g=gust(p),crest=max(0.,g-gust(p+WD*(1.4+p.y*.05)));
  vec2 w=vec2(dot(p,WD),dot(p,vec2(-WD.y,WD.x)));
  float streak=ns(w*vec2(.9,7.))*.6+ns(w*vec2(2.6,19.))*.4, far=smoothstep(5.,40.,p.y);
  vec3 c=field(p,g,crest,mix(.18,.42+.6*streak,far))*shade(p);
  o=vec4(pow(haze(c,p.y),vec3(1./1.75)),1.); }`;
  const SKY_V = `#version 300 es
in vec2 q; out vec2 n; void main(){ n=q; gl_Position=vec4(q,.99999,1.); }`;
  const SKY_F =
    COMMON +
    `
in vec2 n; uniform mat3 cam; uniform vec2 lens; out vec4 o;
float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*ns(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return s; }
void main(){
  vec3 d=normalize(cam*vec3(n*lens,-1.)); float y=max(d.y,0.);
  vec3 c=mix(C[6],C[7],smoothstep(0.,.24,y)); c=mix(c,C[8],smoothstep(.16,.62,y));
  vec3 sun=normalize(vec3(-.55,.30,-.78)); float sd=max(dot(d,sun),0.);
  c+=C[9]*(pow(sd,8.)*.22+pow(sd,180.)*.4);
  vec2 u=d.xz/(y+.16)*1.05+vec2(T*.012,4.2);
  float f=fb(u*1.25)+(fb(u*5.)-.48)*.17+(fb(u*17.)-.48)*.05, cover=smoothstep(.52,.67,f);
  float lit=clamp((f-fb((u+vec2(-.14,-.09))*1.25))*2.6+.72-.35*smoothstep(.62,.85,f),0.,1.);
  vec3 cl=mix(mix(C[7],vec3(1.),.45),vec3(1.,.985,.97),lit);
  float wisp=smoothstep(.45,.95,fb(u*vec2(.5,2.6)+7.))*.28;
  c=mix(c,vec3(.96,.98,1.),wisp*smoothstep(.08,.3,y));
  c=mix(c,cl,cover*smoothstep(.0,.10,y)*.94);
  c=mix(c,mix(C[6],vec3(1.),.35),exp(-y*20.)*.6);
  o=vec4(c+(h2(gl_FragCoord.xy)-.5)/200.,1.); }`;
  const FLY_V = `#version 300 es
in vec2 q; uniform mat4 VP,M; uniform float flap; out vec2 uv;
void main(){ uv=vec2(.532+q.x*.40,.5-q.y*.40); float a=flap; vec3 P=vec3(q.x*cos(a),q.y,abs(q.x)*sin(a)); gl_Position=VP*M*vec4(P,1.); }`;
  const FLY_F = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D tex; uniform float flap; out vec4 o;
void main(){ vec4 c=texture(tex,uv); float a=clamp((c.a-.4)/max(fwidth(c.a),.02)+.5,0.,1.); if(a<.02) discard; o=vec4(c.rgb/max(c.a,.01)*(1.06-.22*abs(sin(flap))),a); }`;

  function program(v, f) {
    const p = gl.createProgram();
    for (const [t, src] of [
      [gl.VERTEX_SHADER, v],
      [gl.FRAGMENT_SHADER, f],
    ]) {
      const s = gl.createShader(t);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, "q");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {},
      n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const { name } = gl.getActiveUniform(p, i);
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  }
  function mesh(verts, inst = [], dim = 2) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    [[verts, dim, 0], ...inst.map((d) => [d, 4, 1])].forEach(([d, size, div], i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(i, div);
    });
    return { vao, n: verts.length / dim, count: inst.length ? inst[0].length / 4 : 0 };
  }
  const strip = (k) => {
    const v = [];
    for (let i = 0; i <= k; i++) v.push(-1, i / k, 1, i / k);
    return v;
  };
  const QUAD = [-1, -1, 1, -1, -1, 1, 1, 1];

  // ---------- 种草、种花 ----------
  let seed = 11;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let v = Math.imul(seed ^ (seed >>> 15), seed | 1);
    v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  };
  const small = Math.min(innerWidth, innerHeight) < 600;
  function blades(count, near, far, spread) {
    const a = [],
      b = [];
    for (let i = 0; i < count; i++) {
      const d = near * (far / near) ** rnd(); // 越远越稀，但叶片越宽，屏幕上疏密一致
      a.push(
        (rnd() * 2 - 1) * (d * spread + 1.2),
        d,
        rnd(),
        mix(0.42, 0.86, rnd()) * (rnd() < 0.06 ? 1.3 : 1),
      );
      b.push(rnd() * 3.14 - 1.57, 0.0042 + d * 0.00125, rnd() * 6.28, 0);
    }
    return [a, b];
  }
  const nearGrass = mesh(strip(7), blades(small ? 17000 : 34000, 0.75, 11, small ? 0.75 : 1.12));
  const farGrass = mesh(strip(3), blades(small ? 26000 : 62000, 8, 104, small ? 0.75 : 1.12));
  // 小花模型：5 片圆瓣（带缺口、微微下弯）+ 鼓起的花心。顶点 = x, y, 高, 是否花心
  const floret = [];
  for (let n = 0; n < 5; n++) {
    const t = n * Math.PI * 0.4,
      at = (r, w, z) => [
        r * Math.cos(t) - w * Math.sin(t),
        r * Math.sin(t) + w * Math.cos(t),
        z,
        0,
      ];
    const rings = [
      [0.18, 0.09, 0.04],
      [0.48, 0.3, 0.13],
      [0.8, 0.43, 0.06],
      [1, 0.24, -0.06],
    ].map(([r, w, z]) => [
      at(r - w * 0.12, -w, z - 0.07),
      at(r === 1 ? 0.93 : r, 0, z),
      at(r - w * 0.12, w, z - 0.07),
    ]);
    for (let k = 0; k < 3; k++)
      for (const m of [0, 1])
        floret.push(
          ...rings[k][m],
          ...rings[k][m + 1],
          ...rings[k + 1][m],
          ...rings[k][m + 1],
          ...rings[k + 1][m + 1],
          ...rings[k + 1][m],
        );
  }
  for (let n = 0; n < 7; n++) {
    const u = (n / 7) * 6.283,
      v = ((n + 1) / 7) * 6.283;
    floret.push(
      0,
      0,
      0.3,
      1,
      Math.cos(u) * 0.27,
      Math.sin(u) * 0.27,
      0.1,
      1,
      Math.cos(v) * 0.27,
      Math.sin(v) * 0.27,
      0.1,
      1,
    );
  }
  const stemA = [],
    stemB = [],
    fa = [],
    fb = [],
    fe = [],
    ta = [],
    tb = [],
    te = [],
    da = [],
    db = [],
    de = [];
  function yarrow(x, d) {
    const r = rnd(),
      h = mix(0.84, 1.08, rnd()),
      ph = rnd() * 6.28,
      R = mix(0.082, 0.122, rnd()),
      arms = 5 + Math.floor(rnd() * 3),
      far = d > 7;
    const twig = (ex, ey, ez, s0, w, leaf) => {
      ta.push(x, d, r, h);
      tb.push(0, w, ph, leaf);
      te.push(ex, ey, ez, s0);
    };
    stemA.push(x, d, r, h * 0.95);
    stemB.push(0, 0.0021 + d * 0.0005, ph, 1);
    for (let i = 0; i <= arms; i++) {
      const t = (i / arms) * 6.283 + r * 6,
        q = i === arms ? 0 : R * mix(0.6, 0.82, rnd()),
        cx = Math.cos(t) * q,
        cz = Math.sin(t) * q,
        cy = -q * q * 4.6 + (rnd() - 0.5) * 0.012,
        sub = R * mix(0.36, 0.5, rnd());
      twig(cx, cy - 0.012, cz, i === arms ? 0.93 : mix(0.74, 0.88, rnd()), 0.0013 + d * 0.0004, 0);
      const n = far ? 6 : Math.round(((sub * sub) / 0.000128) * 0.84);
      for (let m = 0; m < n; m++) {
        // 向日葵式排布，小花互相挨着
        const a = m * 2.39996 + r * 9,
          u = sub * Math.sqrt((m + 0.4) / n);
        fa.push(x, d, r, h);
        fb.push(rnd() * 6.28, 0, ph, rnd());
        fe.push(
          cx + Math.cos(a) * u,
          cy - u * u * 9 + (rnd() - 0.5) * 0.006,
          cz + Math.sin(a) * u,
          (far ? 0.024 : mix(0.0112, 0.014, rnd())) + d * 0.0002,
        );
      }
    }
    if (!far)
      for (let i = 0; i < 6; i++) {
        const t = i * 2.4 + r * 6,
          l = mix(0.1, 0.05, i / 6);
        twig(Math.cos(t) * l, 0.02, Math.sin(t) * l, 0.36 + i * 0.085, l * 0.2, 1);
      }
  }
  // 只做点缀：近处两三株，远处几株。[x, 纵深]
  const SPOT = small
    ? [
        [-0.36, 2.6],
        [0.62, 3.6],
        [-1.6, 10.5],
      ]
    : [
        [-1.55, 2.9],
        [-1.25, 3.15],
        [1.95, 3.3],
        [-6.4, 9.2],
        [5.6, 8.6],
        [6.3, 9.4],
        [-11, 17],
      ];
  for (const [x, d] of SPOT) yarrow(x + (rnd() - 0.5) * 0.12, d + (rnd() - 0.5) * 0.16);
  // 零星小白花
  for (let i = 0; i < (small ? 5 : 8); i++) {
    const d = 2.4 * 7 ** rnd(),
      x = (rnd() * 1.7 - 0.75) * d * (small ? 0.45 : 0.85),
      r = rnd(),
      h = mix(0.72, 0.92, rnd()),
      ph = rnd() * 6.28;
    stemA.push(x, d, r, h);
    stemB.push(0, 0.0018 + d * 0.0005, ph, 2);
    da.push(x, d, r, h);
    db.push(rnd() * 6.28, 0, ph, 2);
    de.push(0, 0, 0, 0.0165 + d * 0.0005);
  }
  const stems = mesh(strip(8), [stemA, stemB]),
    daisies = mesh(QUAD, [da, db, de]);
  const florets = mesh(floret, [fa, fb, fe], 4),
    twigs = mesh(
      strip(4).flatMap((v, i, l) => (i % 2 ? [] : [v, l[i + 1], 0, 0])),
      [ta, tb, te],
      4,
    );
  const grid = [];
  {
    const X = 70,
      Y = 130;
    for (let j = 0; j < Y; j++)
      for (let i = 0; i < X; i++) {
        const a = [(i / X) * 2 - 1, j / Y],
          b = [((i + 1) / X) * 2 - 1, j / Y],
          c = [(i / X) * 2 - 1, (j + 1) / Y],
          d = [((i + 1) / X) * 2 - 1, (j + 1) / Y];
        grid.push(...a, ...b, ...c, ...b, ...d, ...c);
      }
  }
  const ground = mesh(grid),
    quad = mesh(QUAD),
    wings = mesh([-1, -1, 0, -1, -1, 1, 0, 1, 0, -1, 1, -1, 0, 1, 1, 1]);
  const P = {
    blade: program(BLADE_V, FLAT_F),
    flower: program(FLOWER_V, FLOWER_F),
    floret: program(FLORET_V, FLAT_F),
    twig: program(TWIG_V, TWIG_F),
    land: program(LAND_V, LAND_F),
    sky: program(SKY_V, SKY_F),
    fly: program(FLY_V, FLY_F),
  };

  // ---------- 镜头 ----------
  const mul = (a, b) => {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++)
        for (let i = 0; i < 4; i++) o[c * 4 + r] += a[i * 4 + r] * b[c * 4 + i];
    return o;
  };
  let W = 0,
    H = 0,
    q = small ? 1.6 : 1.5,
    lens = [1, 1],
    cam3,
    VP,
    eye;
  function size() {
    W = cv.clientWidth;
    H = cv.clientHeight;
    const r = Math.min(devicePixelRatio || 1, q);
    if (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)) {
      cv.width = Math.round(W * r);
      cv.height = Math.round(H * r);
    }
  }
  const PAL = new Float32Array([
    0.022, 0.11, 0.045, 0.06, 0.29, 0.13, 0.2, 0.47, 0.075, 0.5, 0.62, 0.12, 0.74, 0.88, 0.36, 0.66,
    0.8, 0.86, 0.8, 0.91, 0.97, 0.34, 0.65, 0.93, 0.13, 0.42, 0.81, 1, 0.93, 0.75,
  ]);
  function camera(p, t) {
    const f = Math.min(
        Math.tan(((W < H * 1.2 ? 58 : 46) * Math.PI) / 360),
        ((small ? 0.72 : 1.06) * H) / W,
      ),
      n = 0.12,
      z = 260,
      k = 1;
    lens = [(f * W) / H, f];
    eye = [
      Math.sin(t * 0.13) * 0.07 + (1 - k) * 0.5,
      mix(1.7, 2.7, k) + Math.sin(t * 0.21) * 0.03,
      mix(small ? -5.5 : -7, 0, k),
    ];
    const pitch = mix(-0.02, -0.03, k),
      roll = mix(0.05, 0, k),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch),
      cr = Math.cos(roll),
      sr = Math.sin(roll);
    // 列向量：右、上、后
    const B = [0, -sp, cp];
    const X = [cr, sr * cp, sr * sp],
      Y = [-sr, cr * cp, cr * sp];
    cam3 = new Float32Array([...X, ...Y, ...B]);
    const dot = (v) => -(v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2]);
    const V = [
      X[0],
      Y[0],
      B[0],
      0,
      X[1],
      Y[1],
      B[1],
      0,
      X[2],
      Y[2],
      B[2],
      0,
      dot(X),
      dot(Y),
      dot(B),
      1,
    ];
    VP = mul(
      [
        1 / lens[0],
        0,
        0,
        0,
        0,
        1 / lens[1],
        0,
        0,
        0,
        0,
        -(z + n) / (z - n),
        -1,
        0,
        0,
        (-2 * z * n) / (z - n),
        0,
      ],
      V,
    );
  }
  // 屏幕坐标 → 离镜头 dist 米处的世界坐标
  function ray(x, y) {
    const a = [((x / W) * 2 - 1) * lens[0], (1 - (y / H) * 2) * lens[1], -1];
    return [0, 1, 2].map((i) => cam3[i] * a[0] + cam3[3 + i] * a[1] + cam3[6 + i] * a[2]);
  }
  const at = (x, y, dist) => ray(x, y).map((v, i) => eye[i] + v * dist);

  // ---------- 蝴蝶 ----------
  const tex = gl.createTexture(),
    pic = new Image();
  let texReady = false;
  pic.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    texReady = true;
  };
  pic.src = butterflyUrl;
  let bf = null,
    vel = [0, 0, 0],
    beat = 0;
  function fly(t, dt) {
    // 在草尖上方慢慢绕
    const goal = at(
      W * (0.63 + Math.sin(t * 0.23) * 0.16 + Math.sin(t * 0.61) * 0.03),
      H * (0.5 + Math.sin(t * 0.37) * 0.07 + Math.sin(t * 1.1) * 0.02),
      3.4 + Math.sin(t * 0.19) * 0.7,
    );
    if (!bf || still) bf = goal;
    const e = 1 - Math.exp(-dt * 2.3),
      was = bf;
    bf = bf.map((v, i) => mix(v, goal[i], e));
    vel = vel.map((v, i) => mix(v, (bf[i] - was[i]) / Math.max(dt, 0.004), 0.08));
    beat += dt * (15 + Math.min(Math.hypot(...vel), 2) * 7);
    const glide = ease((Math.sin(t * 0.9) - 0.45) * 3),
      flap = still ? 0.35 : mix(0.55 + 0.78 * Math.sin(beat), 0.22, glide * 0.85);
    const roll = clamp(-vel[0] * 0.55, -0.9, 0.9) + Math.sin(t * 0.8) * 0.12,
      tilt = -0.62 + clamp(vel[1] * 0.3, -0.3, 0.3),
      S = 0.13;
    const c = Math.cos(roll),
      z = Math.sin(roll),
      ct = Math.cos(tilt),
      st = Math.sin(tilt);
    return {
      flap,
      M: new Float32Array([
        c * S,
        z * ct * S,
        z * st * S,
        0,
        -z * S,
        c * ct * S,
        c * st * S,
        0,
        0,
        -st * S,
        ct * S,
        0,
        ...bf,
        1,
      ]),
    };
  }

  // ---------- 画 ----------
  const puff = [0, 0, -99, 0];
  function use(pr, t) {
    gl.useProgram(pr.p);
    const u = pr.u;
    if (u.VP) gl.uniformMatrix4fv(u.VP, false, VP);
    if (u.eye) gl.uniform3fv(u.eye, eye);
    if (u.T) gl.uniform1f(u.T, t);
    if (u.puff) gl.uniform4fv(u.puff, puff);
    if (u["C[0]"]) gl.uniform3fv(u["C[0]"], PAL);
    return u;
  }
  function inst(m) {
    gl.bindVertexArray(m.vao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, m.n, m.count);
  }
  let on = false,
    raf = 0,
    prev = 0,
    clock = 12,
    slow = 0,
    frames = 0;
  let bfly = null;
  function wingsOut() {
    const b = bfly;
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    if (texReady) {
      const u = use(P.fly, clock);
      gl.uniformMatrix4fv(u.M, false, b.M);
      gl.uniform1f(u.flap, b.flap);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.bindVertexArray(wings.vao);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.drawArrays(gl.TRIANGLE_STRIP, 4, 4);
    }
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  }
  function draw(ms) {
    raf = on && !still ? requestAnimationFrame(draw) : 0;
    const raw = ms / 1000 - prev,
      dt = Math.min(0.05, raw);
    prev = ms / 1000;
    if (!still) clock += dt;
    if (raw < 0.2 && ++frames > 40) {
      slow = mix(slow, raw, 0.04);
      if (slow > 0.024 && q > 0.9) {
        q -= 0.15;
        frames = 0;
        slow = 0;
      }
    } // 跟不上就降一点清晰度
    const was = eye;
    size();
    if (!W || !H) return;
    camera(0, clock);
    if (bf && was) bf = bf.map((v, i) => v + eye[i] - was[i]);
    bfly = fly(clock, dt);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    use(P.blade, clock);
    inst(nearGrass);
    inst(farGrass);
    inst(stems);
    use(P.flower, clock);
    inst(daisies);
    use(P.twig, clock);
    inst(twigs);
    use(P.floret, clock);
    gl.bindVertexArray(florets.vao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, florets.n, florets.count);
    use(P.land, clock);
    gl.bindVertexArray(ground.vao);
    gl.drawArrays(gl.TRIANGLES, 0, ground.n);
    wingsOut();
    const u = use(P.sky, clock);
    gl.uniformMatrix3fv(u.cam, false, cam3);
    gl.uniform2fv(u.lens, lens);
    gl.bindVertexArray(quad.vao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  const wake = () => {
    raf ||= requestAnimationFrame(draw);
  };
  pic.addEventListener("load", wake);
  new IntersectionObserver(
    ([e]) => {
      on = e.isIntersecting;
      if (on) wake();
    },
    { rootMargin: "120px" },
  ).observe(cv);
  new ResizeObserver(wake).observe(cv);
  wake();
}
