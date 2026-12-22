import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LOOKS } from './looks.js';

const N = 48; // light groups that really illuminate the scene
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(4242);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- lit material: every surface sums the strands ---------- */
const NOISE = `
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+7.1;a*=.5;}return s;}`;
function litMaterial(u) {
  return new THREE.ShaderMaterial({
    uniforms: u, vertexColors: true, side: THREE.DoubleSide,
    vertexShader: `attribute float kind;varying vec3 vP,vN,vC;varying float vK;
      void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vC=color;vK=kind;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform vec3 lp[${N}];uniform vec3 lc[${N}];uniform float amb;uniform vec3 fogC;varying vec3 vP,vN,vC;varying float vK;${NOISE}
      void main(){
        vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 a=vC;float wrap=.25,spec=0.;
        if(vK>.5&&vK<1.5){ // logs
          float u=vP.y/.42;float f=fract(u);float row=floor(u);n.y+=(f-.5)*-1.9*-1.;n=normalize(n);
          float g=n2(vec2((vP.x+vP.z)*1.3+row*17.,vP.y*22.));a*=.62+.55*g;a*=smoothstep(0.,.13,f)*smoothstep(1.,.9,f)*.8+.2;
        } else if(vK>1.5&&vK<2.5){ // snow
          float b=fbm(vP.xz*.45);float e=.12;vec2 q=vP.xz*.9;n.x+=(n2(q)-n2(q+vec2(e,0)))*1.5;n.z+=(n2(q)-n2(q+vec2(0,e)))*1.5;n=normalize(n);
          a*=.86+.2*b;wrap=.42;spec=step(.985,h2(floor(vP.xz*26.)));
        } else if(vK>2.5&&vK<3.5){ // stone
          vec2 p=vec2(vP.x+vP.z,vP.y)*vec2(2.1,2.9);p.x+=.5*mod(floor(p.y),2.);vec2 f=fract(p);float c=h2(floor(p));
          float m=smoothstep(.0,.12,f.x)*smoothstep(1.,.88,f.x)*smoothstep(0.,.14,f.y)*smoothstep(1.,.86,f.y);
          a*=(.45+.9*c)*(.25+.75*m)*(.8+.4*n2(p*5.));
        } else if(vK>3.5&&vK<4.5){ float nd=n2(vec2(vP.x*9.+vP.z*7.,vP.y*5.));a*=.35+1.1*nd;float sn=smoothstep(.52,.72,n2(vP.xz*1.7+vP.y*1.1)+n.y*.35)*.8;a=mix(a,vec3(.42,.50,.62),sn*.75);wrap=.45; }
        else if(vK>5.5){ a*=.8+.3*fbm(vP.xy*1.3);wrap=.1; } // needles
        else if(vK>4.5){ float b=n2(vec2((vP.x+vP.z)*3.,vP.y*3.));a*=.8+.3*b; }
        vec3 moon=normalize(vec3(-.55,.62,.55));
        vec3 L=a*(vec3(.055,.085,.16)*max(dot(n,moon),0.)*1.5+vec3(.010,.016,.032)*(1.+n.y*.5))*amb;
        vec3 a2=mix(a,vec3(dot(a,vec3(.4,.45,.15)))*1.55,vK<1.5?.62:.25);for(int i=0;i<${N};i++){
          vec3 d=lp[i]-vP;float q=dot(d,d);float k=(max(dot(n,d)/sqrt(q+.001),0.)*(1.-wrap)+wrap*.55)/(q*.92+.30);
          L+=(a2+spec*.8)*lc[i]*k;
        }
        if(vK>5.5)L=mix(L,a*vec3(.055,.085,.16)*max(dot(n,moon)+.35,0.)*1.3*amb,.80);float z=length(vP-cameraPosition);L=mix(L,fogC,smoothstep(34.,120.,z)*.85);
        gl_FragColor=vec4(L,1.);
      }`,
  });
}
/* ---------- geometry helpers ---------- */
const col = h => new THREE.Color(h);
function tag(g, color, kind) {
  if (g.index) g = g.toNonIndexed();
  const n = g.attributes.position.count, c = col(color), C = new Float32Array(n * 3), K = new Float32Array(n);
  for (let i = 0; i < n; i++) { C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; K[i] = kind; }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('kind', new THREE.BufferAttribute(K, 1));
  g.deleteAttribute('uv'); if (!g.attributes.normal) g.computeVertexNormals(); return g;
}
const box = (w, h, d, x, y, z, c, k = 5, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); g.translate(x, y, z); return tag(g, c, k); };
function prism(pts, z0, z1, c, k) { // extruded polygon in xy
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }); g.translate(0, 0, z0); return tag(g, c, k);
}
const groundY = (x, z) => Math.sin(x * .16 + 1) * .28 + Math.sin(z * .21 + x * .07) * .22 - Math.max(0, z - 6) * .035;
const flat = (x, z) => { const d = Math.max(Math.abs(x) - 7.5, Math.abs(z + 4) - 8, 0); return Math.min(1, d / 5); };
const gy = (x, z) => groundY(x, z) * flat(x, z) - Math.pow(Math.max(0, -z - 17), 1.25) * .16; // drops to the beach behind the cabin
function pine(G, x, z, h) {
  const y = gy(x, z) - .1, tiers = 11, seg = 26;
  G.push(tag(new THREE.CylinderGeometry(h * .014, h * .026, h * .3, 6).translate(x, y + h * .12, z), '#3a261a', 5));
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers, r = h * .215 * Math.pow(1 - t, .82) * (1 + (rnd() - .5) * .12) + h * .012, hh = h * .21 * (1 - t * .45), cy = y + h * (.13 + t * .80) + hh * .1;
    const g = new THREE.ConeGeometry(r, hh, seg, 1, true), p = g.attributes.position;
    for (let j = 0; j < p.count; j++) if (p.getY(j) < 0) { const tip = (j % 2) ? 1.16 : .66, k = tip + (rnd() - .5) * .22; p.setX(j, p.getX(j) * k); p.setZ(j, p.getZ(j) * k); p.setY(j, p.getY(j) - (j % 2) * h * .016 - rnd() * h * .012); }
    g.rotateY(rnd() * 6); g.translate(x, cy, z); g.computeVertexNormals(); G.push(tag(g, '#1d3a29', 4));
  }
}
/* ---------- the cabin ---------- */
const RIDGE = 10.2, EX = 7.2, EY = 3.6, SL = (RIDGE - EY) / EX;
function cabin(G) {
  const wt = RIDGE - .25 - 6 * SL;
  G.push(prism([[-6, 0], [6, 0], [6, wt], [0, RIDGE - .25], [-6, wt]], -11, 0, '#8a5230', 1));
  for (const s of [-1, 1]) { // roof slabs + snow
    const p = [[0, RIDGE], [s * EX, EY], [s * EX, EY + .34], [0, RIDGE + .4]]; G.push(prism(s > 0 ? p : p.reverse(), -12, 1.05, '#2b1d15', 5));
    const q = [[0, RIDGE + .4], [s * (EX + .08), EY + .34], [s * (EX + .1), EY + .72], [s * .5, RIDGE + .62], [0, RIDGE + .8]]; G.push(prism(s > 0 ? q : q.reverse(), -12.05, 1.0, '#dfe8f4', 6));
    G.push(box(.34, 3.3, .34, s * 5.85, 1.65, 1.3, '#5b3821'));                                 // deck posts
    G.push(box(1.2, 2.2, .7, s * 6.0, 1.1, .2, '#8b8a88', 3), box(.9, 1.2, .9, s * 5.85, .6, 1.3, '#8b8a88', 3));
    // truss
    G.push(box(.24, 6.3, .3, s * 2.55, 4.6 + .9, .62, '#4a2e1c', 5, s * .52));
  }
  G.push(box(.26, 3.2, .3, 0, 8.3, .62, '#4a2e1c'), box(6.2, .28, .3, 0, 7.0, .62, '#4a2e1c'));
  G.push(box(12.3, .3, 1.7, 0, 3.25, .72, '#4f3320'), box(12.3, .1, .12, 0, 4.3, 1.5, '#4a2e1c'), box(12.3, .22, 1.2, 0, 3.47, .8, '#e2eaf5', 2));
  for (let x = -6; x <= 6.01; x += .5) G.push(box(.07, .9, .07, x, 3.9, 1.5, '#38241a'));
  // porch
  const PY = 3.15, PP = 5.25, PX = 3.05;
  for (const s of [-1, 1]) {
    const p = [[0, PP], [s * PX, PY], [s * PX, PY + .26], [0, PP + .32]]; G.push(prism(s > 0 ? p : p.reverse(), .9, 4.1, '#2b1d15', 5));
    const q = [[0, PP + .32], [s * PX, PY + .26], [s * PX, PY + .5], [0, PP + .62]]; G.push(prism(s > 0 ? q : q.reverse(), .9, 4.05, '#dfe8f4', 6));
    G.push(box(.38, 3.1, .38, s * 2.3, 1.55, 3.7, '#6a4126'), box(.95, 1.1, .95, s * 2.3, .55, 3.7, '#8b8a88', 3));
  }
  G.push(box(5.2, .3, .3, 0, 3.1, 3.7, '#6a4126'), box(.26, 1.7, .26, 0, 4.0, 3.7, '#6a4126'));
  G.push(box(5.4, .3, 4.6, 0, .1, 2.2, '#77736e', 3), box(3.4, .2, 1.1, 0, .02, 4.9, '#77736e', 3));
  G.push(box(1.5, 2.5, .14, 0, 1.45, .06, '#5a2f18'), box(1.86, .18, .2, 0, 2.78, .08, '#3a2417'), box(.18, 2.7, .2, -.86, 1.45, .08, '#3a2417'), box(.18, 2.7, .2, .86, 1.45, .08, '#3a2417'));
  for (const s of [-1, 1]) { const x = s * 4.05; G.push(box(1.9, .14, .2, x, 2.42, .08, '#3a2417'), box(1.9, .14, .24, x, 1.02, .1, '#3a2417')); for (const e of [-.92, 0, .92]) G.push(box(.1, 1.4, .18, x + e, 1.72, .08, '#3a2417')); }
  G.push(box(1.5, 4.4, 1.5, 3.7, 8.6, -5, '#8b8a88', 3), box(1.7, .25, 1.7, 3.7, 10.9, -5, '#dfe8f4', 2)); // chimney
  // wreath + boulders
  G.push(tag(new THREE.TorusGeometry(.34, .1, 6, 16).translate(0, 1.95, .2), '#23412f', 4));
  for (const [x, z, r] of [[-3.6, 4.6, .7], [-4.6, 5.2, .5], [3.7, 4.8, .62], [4.7, 4.2, .85], [-6.6, 3.4, .8], [7.2, 3.2, .7]]) {
    const g = new THREE.IcosahedronGeometry(r, 1); g.scale(1.25, .8, 1); G.push(tag(g.translate(x, r * .3 + gy(x, z), z), '#84827f', 5));
    G.push(tag(new THREE.SphereGeometry(r * .86, 10, 6, 0, 7, 0, 1.2).scale(1.2, .72, 1).translate(x, r * .42 + gy(x, z), z), '#dfe8f4', 2));
  }
}
function windowsMat(u) {
  return new THREE.ShaderMaterial({ uniforms: u, vertexShader: `varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float power;uniform vec3 tint;varying vec3 vP;${NOISE}void main(){float g=.55+.45*n2(vP.xy*vec2(1.6,.9)+3.);float low=smoothstep(9.5,1.,vP.y);
      vec3 w=mix(vec3(1.,.52,.18),tint,.22)*(.25+.9*low)*g*power*.42;vec3 r=vec3(.018,.03,.055)*(1.+.6*vP.y/9.);gl_FragColor=vec4(w+r,1.);}` });
}
export function createScene(canvas, opts = {}) {
  const reduce = !!opts.reduce, small = innerWidth < 760;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .1, 400);
  const fogC = new THREE.Color(.006, .011, .024);
  const U = { lp: { value: Array.from({ length: N }, () => V(0, -99, 0)) }, lc: { value: Array.from({ length: N }, () => V(0, 0, 0)) }, amb: { value: 1 }, fogC: { value: fogC } };
  const lit = litMaterial(U);
  /* sky */
  const skyU = { p: { value: 0 }, t: { value: 0 } };
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU,
    vertexShader: `varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 d;uniform float t;${NOISE}void main(){vec3 n=normalize(d);float h=max(n.y,0.);
      vec3 c=mix(vec3(.034,.066,.130),vec3(.0035,.007,.018),smoothstep(.08,.55,h));
      vec2 q=vec2(atan(n.x,-n.z)*60.,n.y*70.);vec2 i=floor(q),f=fract(q)-.5;float r=h2(i);vec2 o=vec2(h2(i+3.),h2(i+9.))-.5;
      float s=step(.90,r)*smoothstep(.13*(.4+r*.6),0.,length(f-o*.7))*(.6+.4*sin(t*1.5+r*90.));
      float mw=fbm(vec2(n.x*3.+n.y*4.,n.y*5.-n.x*2.));c+=vec3(.022,.026,.045)*pow(mw,3.)*2.6*smoothstep(.05,.4,h);
      c+=vec3(.8,.88,1.)*s*(.35+pow(fract(r*57.),6.)*2.6)*smoothstep(.02,.2,h);gl_FragColor=vec4(c,1.);}` })));
  /* South Shore: Lake Tahoe behind the cabin, Mt. Tallac across the water.
     The lake is tipped up a little so it shows from a camera standing in the yard. */
  const SHORE = -140, WL = 10, TX = small ? -31 : -51; // far shoreline z, its height, Tallac's x
  { const bump = (x, c, l, r) => { const d = (x - c) / (x < c ? l : r); return Math.exp(-d * d); };
    const crest = x => 11 + 34 * bump(x, TX, 27, 20) + 17 * bump(x, TX + 27, 15, 15) + 15 * bump(x, TX - 42, 24, 18) + 13 * bump(x, 34, 15, 19) + 17 * bump(x, 72, 22, 30) + 16 * bump(x, -128, 30, 26);
    const rid = (x, z) => { let s = 0, a = .5, f = .055; for (let i = 0; i < 5; i++) { s += a * (1 - Math.abs(Math.sin(x * f + i * 1.9 + Math.sin(z * f * .7 + i) * 1.2) * Math.cos(z * f * .55 + i * 2.3 + Math.sin(x * f * .6) * 1.1))); a *= .5; f *= 2.07; } return s; };
    const g = new THREE.PlaneGeometry(420, 80, small ? 220 : 360, small ? 36 : 60).rotateX(-Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), d = 40 - p.getZ(i), up = Math.min(1, d / 44), k = up * up * (3 - 2 * up) * .45 + up * .55; p.setY(i, WL - .6 + crest(x) * k * (.62 + .46 * rid(x, d)) * (d > 46 ? Math.max(0, 1 - (d - 46) / 40) : 1)); }
    g.translate(0, 0, SHORE - 40); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: `varying vec3 n;varying vec3 p;void main(){n=normal;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 n;varying vec3 p;${NOISE}void main(){vec3 m=normalize(n);float h=p.y-${WL.toFixed(1)};
        float s=max(dot(m,normalize(vec3(-.72,.42,.55))),0.);float nz=fbm(p.xy*vec2(.34,.22)),fine=n2(p.xy*1.7);
        float snow=smoothstep(7.,17.,h+nz*9.-3.);float rock=smoothstep(.50,.66,fbm(vec2(p.x*.5+p.y*.16,p.y*.13)+3.))*smoothstep(.86,.6,m.y);
        vec2 q=vec2(p.x-(${TX.toFixed(1)}+5.),h-25.);float face=exp(-dot(q*vec2(.13,.12),q*vec2(.13,.12)));rock=max(rock,face*.8);
        vec2 j=q+(vec2(n2(p.xy*.55),n2(p.xy*.55+9.))-.5)*2.2;float cr=max(smoothstep(.95,.1,abs(j.x-j.y*.12))*smoothstep(7.5,4.,abs(j.y)),smoothstep(.75,.1,abs(j.y-1.8+j.x*.30))*smoothstep(4.2,2.2,abs(j.x)));rock*=1.-cr*face*.8; // the snow cross
        vec3 wood=vec3(.007,.014,.024)*(.6+.8*fine);vec3 sn=vec3(.115,.165,.275)*(.16+s*1.25),rk=vec3(.026,.038,.068)*(.4+s*1.1);
        vec3 c=mix(wood,mix(sn,rk,clamp(rock,0.,.85)),snow);c=mix(vec3(.020,.038,.074),c,smoothstep(-2.,15.,h)*.75+.25);gl_FragColor=vec4(c,1.);}` })));
    /* the lake */
    const L0 = -30, y0 = -9, w = new THREE.PlaneGeometry(420, 1, 1, 1), wp = w.attributes.position;
    for (let i = 0; i < 4; i++) { const far = wp.getY(i) > 0; wp.setXYZ(i, wp.getX(i), far ? WL : y0, far ? SHORE : L0); }
    scene.add(new THREE.Mesh(w, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: skyU.t }, vertexShader: `varying vec3 p;varying vec2 v;void main(){p=position;v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 p;varying vec2 v;uniform float t;${NOISE}void main(){float d=v.y,near=1.-d;
        float sc=mix(1.4,.35,d);float rp=n2(vec2(p.x*sc*.35+t*.10,p.z*sc*2.2+t*.35))*.6+n2(vec2(p.x*sc*.9-t*.14,p.z*sc*4.6-t*.3))*.4;
        vec3 c=mix(vec3(.010,.030,.058),vec3(.034,.074,.128),smoothstep(.1,1.,d));
        float tw=(p.x-(${TX.toFixed(1)}))*.045+(rp-.5)*.5;c+=vec3(.050,.076,.128)*exp(-tw*tw)*smoothstep(.15,.95,d);      // Tallac's reflection
        c*=.62+.76*rp;c+=vec3(.10,.15,.23)*smoothstep(.70,.86,rp)*(.25+.75*d);
        float bx=p.x/7.,b=floor(bx),r=h2(vec2(b,4.)),o=fract(bx)-.5-(r-.5)*.6;float on=step(.42,r);                         // town lights on the water
        c+=mix(vec3(1.,.62,.26),vec3(1.,.82,.58),r)*on*smoothstep(.10,.0,abs(o+(rp-.5)*.16))*smoothstep(.55+.3*r,1.,d)*(.4+.8*rp)*.30;
        c=mix(c,vec3(.10,.135,.20),smoothstep(.988,1.,d)*.5);gl_FragColor=vec4(c,1.);}` })));
    const tp = [], tc = []; for (let i = 0; i < 60; i++) { const b = i - 30, x = V(b, 0, 0).x * 7; for (let k = 0; k < 3; k++) { tp.push(x + 3.5 + (rnd() - .5) * 5.5, WL + .35 + rnd() * rnd() * 1.6, SHORE + .5); const w = .35 + rnd() * .65; tc.push(w, w * (.58 + rnd() * .22), w * .30); } }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); tg.setAttribute('color', new THREE.Float32BufferAttribute(tc, 3));
    scene.add(new THREE.Points(tg, new THREE.PointsMaterial({ size: small ? 2 : 2.6, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: .85, depthWrite: false }))); }
  /* world */
  const G = [];
  { const g = new THREE.PlaneGeometry(130, 95, 110, 80).rotateX(-Math.PI / 2).translate(0, 0, -18), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, gy(p.getX(i), p.getZ(i)) - .02); g.computeVertexNormals(); G.push(tag(g, '#d3dfef', 2)); }
  cabin(G);
  const TREES = [[-8.0, 3.6, 3.5], [9.7, 3.3, 5.0]]; pine(G, -12.6, -1, 10.5); pine(G, 13.4, -1, 9.5);
  TREES.forEach(t => pine(G, t[0], t[1], t[2], .1));
  for (let i = 0; i < 46; i++) { const l = i % 5 < 3, z = -6 - rnd() * 30, D = 26 - z, x = l ? -D * (.42 + rnd() * .62) : D * (.40 + rnd() * .5); pine(G, x, z, 11 + rnd() * 10); } // forest frames the lake
  for (let i = 0; i < 16; i++) { const x = -26 + i * 3.6 + rnd() * 2.4, z = -23 - rnd() * 5; pine(G, x, z, 2.2 + rnd() * rnd() * 5); } // young pines along the beach
  [[-17, -2, 14], [-20, 4, 12], [18.5, -4, 15], [21, 3, 11], [-15, -9, 17], [15.5, -10, 16], [25, -2, 13], [-26, 0, 14]].forEach(t => pine(G, ...t, .5));
  const world = new THREE.Mesh(mergeGeometries(G), lit); world.frustumCulled = false; scene.add(world);
  /* glass */
  const winU = { power: { value: 0 }, tint: { value: new THREE.Color('#ffab4a') } };
  { const g = [], tri = (pts) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); g.push(new THREE.ShapeGeometry(s).translate(0, 0, .05)); };
    const top = x => RIDGE - .75 - Math.abs(x) * SL;
    for (const s of [-1, 1]) { tri([[s * .22, 4.55], [s * 1.75, 4.55], [s * 1.75, top(1.75)], [s * .22, top(.22)]]); tri([[s * 2.0, 4.55], [s * 3.5, 4.55], [s * 3.5, top(3.5)], [s * 2.0, top(2.0)]]); tri([[s * 3.75, 4.55], [s * 4.9, 4.55], [s * 4.9, top(4.9)], [s * 3.75, top(3.75)]]); tri([[s * 4.05 - .88, 1.05], [s * 4.05 + .88, 1.05], [s * 4.05 + .88, 2.36], [s * 4.05 - .88, 2.36]]); }
    tri([[-.42, 1.6], [.42, 1.6], [.42, 2.5], [-.42, 2.5]].map(([x, y]) => [x * .5, y - .1]));
    g.forEach(x => x.index && x.toNonIndexed()); const m = new THREE.Mesh(mergeGeometries(g), windowsMat(winU)); m.material.side = THREE.DoubleSide; scene.add(m); }
  /* ---------- strands ---------- */
  const B = [], groups = []; // bulb: pos, order (0..1 from the plug), u (0..1 along), g (group), kind
  function run(pts, n, ng, { order = [0, 1], kind = 'roof', ch = 0, off = V(0, -.12, .32), gain = 1, sw = null }) {
    const c = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) c.add(new THREE.LineCurve3(pts[i], pts[i + 1])); const g0 = groups.length;
    for (let i = 0; i < ng; i++) groups.push({ p: c.getPointAt((i + .5) / ng).add(off), c: [0, 0, 0], n: 0, gain });
    for (let i = 0; i < n; i++) { const u = (i + .5) / n, gi = g0 + Math.min(ng - 1, Math.floor(u * ng)); groups[gi].n++; B.push({ p: c.getPointAt(u), u, i, order: order[0] + (order[1] - order[0]) * u, g: gi, kind, ch, sw, ph: rnd() * 6.28, sp: .7 + rnd() * 1.6, v: 0 }); }
  }
  const zR = 1.12;
  for (const s of [-1, 1]) {
    run([V(s * 3.02, 3.2, 4.16), V(0, 5.22, 4.16)], 11, 4, { order: [.02, .16], ch: 2, off: V(0, -.2, .4), gain: .8 });
    run([V(s * 3.2, 3.16, 1.62), V(s * 6.1, 3.16, 1.62)], 9, 4, { order: [.12, .3], ch: 3, off: V(0, -.3, .1), gain: .85 });
    run([V(s * EX, EY + .02, zR), V(0, RIDGE + .02, zR)], 30, 9, { order: [.32, .72], ch: 0, off: V(-s * .12, -.35, -.35), gain: 1.15 });
    run([5.6, 8, 10.6, 13.4].map((z, i) => V(s * (1.9 + i * .28), gy(s * 2.2, z) + .42, z)), 9, 3, { order: [.1, .5], kind: 'path', ch: 5, off: V(0, .3, 0), gain: .55 });
  }
  TREES.forEach(([x, z, h], k) => { const pts = [], turns = 7, M = 220; for (let i = 0; i <= M; i++) { const t = i / M, r = h * .235 * (1 - t * .93) + .06, a = t * turns * 6.283 + k; pts.push(V(x + Math.cos(a) * r, gy(x, z) + h * (.12 + t * .84), z + Math.sin(a) * r)); }
    run(pts, k ? 104 : 88, 3, { order: [.45, .98], kind: 'mini', ch: 4, off: V(0, 0, 1.3), gain: .2 }); });
  groups.forEach((g, i) => { if (i < N) U.lp.value[i].copy(g.p); });
  const prof = [[0, -.34], [.035, -.30], [.085, -.2], [.112, -.09], [.105, 0], [.06, .06], [.0, .07]].map(p => new THREE.Vector2(...p));
  const nb = B.length, mk = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, nb); m.frustumCulled = false; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(nb * 3), 3); scene.add(m); return m; };
  const bulbs = mk(new THREE.LatheGeometry(prof, 8), new THREE.MeshBasicMaterial({ toneMapped: false }));
  const wires = []; // dark cord
  { const mt = new THREE.LineBasicMaterial({ color: 0x0b120e }); const byg = {}; B.forEach(b => (byg[b.ch + '_' + Math.sign(b.p.x) + b.kind] ||= []).push(b.p)); for (const k in byg) { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(byg[k]), mt); scene.add(l); wires.push(l); } }
  /* halos: saturated HDR glow around every bulb */
  const hg = new THREE.BufferGeometry(), hp = new Float32Array(nb * 3), hc = new Float32Array(nb * 3), hs = new Float32Array(nb); B.forEach((b, i) => { hp.set([b.p.x, b.p.y + (b.kind === 'path' ? .1 : -.06), b.p.z + .1], i * 3); });
  hg.setAttribute('position', new THREE.BufferAttribute(hp, 3)); hg.setAttribute('c', new THREE.BufferAttribute(hc, 3)); hg.setAttribute('s', new THREE.BufferAttribute(hs, 1));
  const hU = { px: { value: 1 } }, halo = new THREE.Points(hg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: hU,
    vertexShader: `attribute vec3 c;attribute float s;uniform float px;varying vec3 vc;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(px*s/-m.z,220.);vc=c;}`,
    fragmentShader: `varying vec3 vc;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float g=pow(1.-d,2.6);gl_FragColor=vec4(vc*g,1.);}` })); halo.frustumCulled = false; scene.add(halo);
  /* snow */
  const SN = small ? 420 : 1100, sp = new Float32Array(SN * 3), sr = new Float32Array(SN); for (let i = 0; i < SN; i++) { sp[i * 3] = (rnd() - .5) * 46; sp[i * 3 + 1] = rnd() * 20; sp[i * 3 + 2] = -10 + rnd() * 32; sr[i] = rnd(); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('r', new THREE.BufferAttribute(sr, 1));
  const snU = { t: { value: 0 }, px: { value: 1 }, glow: { value: V(0, 0, 0) } };
  const snow = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: snU,
    vertexShader: `attribute float r;uniform float t,px;varying float a;varying float w;void main(){vec3 p=position;p.y=mod(p.y-t*(.7+r*.8),20.);p.x+=sin(t*.5+r*40.)*.7;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=px*(1.2+r*2.)*22./-m.z;a=.25+r*.5;w=1.-smoothstep(3.,15.,length(p-vec3(0.,5.,1.)));}`,
    fragmentShader: `varying float a,w;uniform vec3 glow;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vec3(.16,.2,.3)+glow*w*.9,a*smoothstep(.5,.1,d));}` })); snow.frustumCulled = false; scene.add(snow);
  /* ---------- post ---------- */
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: small ? 2 : 4 });
  const comp = new EffectComposer(renderer, rt); comp.addPass(new RenderPass(scene, cam));
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .3, .55, .95); comp.addPass(bloom); comp.addPass(new OutputPass());
  let dprCap = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75), W = 1, H = 1;
  function resize() {
    const r = canvas.parentElement.getBoundingClientRect(); W = Math.max(2, r.width | 0); H = Math.max(2, r.height | 0);
    renderer.setPixelRatio(dprCap); renderer.setSize(W, H, false); comp.setPixelRatio(dprCap); comp.setSize(W, H); bloom.setSize(W * dprCap / 2, H * dprCap / 2); snU.px.value = dprCap * H / 800;
    cam.aspect = W / H; const pr = cam.aspect < .95; cam.fov = pr ? 46 : 36; const o = opts.offset ? opts.offset(W, H, pr) : [0, 0]; cam.setViewOffset(W, H, o[0], o[1], W, H); state.dist = pr ? 31 / Math.max(.62, cam.aspect * 1.12) * .93 : Math.max(27, 27 * 1.5 / cam.aspect); cam.updateProjectionMatrix(); hU.px.value = dprCap * H / (2 * Math.tan(cam.fov * Math.PI / 360));
  }
  /* ---------- controller ---------- */
  const state = { look: 'warm', pattern: 'steady', system: 'ever', on: false, t0: -99, yaw: 0, pitch: 0, ty: 0, tp: 0, dist: 27, mx: 0, my: 0, custom: null, show: null, ripples: [] };
  let pal = [], palT = 1; const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  function setPal() { pal = (state.custom ? [state.custom] : LOOKS[state.look].colors).map(lin); }
  setPal();
  const tmpM = new THREE.Matrix4(), q = new THREE.Quaternion(), qd = new THREE.Quaternion(), e = new THREE.Euler();
  function place() {
    const c9 = state.system === 'c9';
    B.forEach((b, i) => { let s, r = 0; b.off = c9 && b.kind === 'roof' && b.i % 2 === 1; if (b.kind === 'mini') s = .36; else if (b.kind === 'path') s = .62; else s = b.off ? 0 : c9 ? 1.12 : .62; hs[i] = b.off ? 0 : b.kind === 'mini' ? .62 : b.kind === 'path' ? .95 : c9 ? 1.5 : 1.15; e.set(b.kind === 'path' ? Math.PI : 0, 0, r); q.setFromEuler(e);
      const hide = !c9 && b.kind === 'roof' ? 1 : 1; tmpM.compose(b.p, q, V(s, s * (c9 || b.kind !== 'roof' ? 1 : .55), s).multiplyScalar(hide)); bulbs.setMatrixAt(i, tmpM); }); bulbs.instanceMatrix.needsUpdate = true; hg.attributes.s.needsUpdate = true;
  }
  place();
  const sweepCol = u => { const n = pal.length, x = ((u % 1) + 1) % 1 * n, i = Math.floor(x), f = x - i, a = pal[i % n], b = pal[(i + 1) % n]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
  const out = [0, 0, 0];
  function shade(b, t, shift) {
    const look = LOOKS[state.look], P = state.pattern; let c, k = 1;
    const mv = reduce ? 0 : 1;
    if (look.sweep && !state.custom) c = sweepCol(.5 + b.p.x / 17 + b.p.y * .012 + shift * .18 + (P === 'wave' || P === 'chase' ? t * .12 * mv : 0));
    else { let i = state.system === 'c9' && b.kind === 'roof' ? b.i >> 1 : b.i; if (b.kind === 'mini') i = Math.floor(b.i / (pal.length === 2 ? 11 : 1)); if (P === 'chase') i += Math.floor(t * 3 * mv); c = pal[(((i + shift) % pal.length) + pal.length) % pal.length]; }
    if (P === 'chase' && pal.length === 1) k = .25 + .95 * (((b.i - Math.floor(t * 6 * mv)) % 3 + 3) % 3 === 0);
    if (P === 'twinkle') k = .35 + .9 * Math.pow(.5 + .5 * Math.sin(t * b.sp * 2.4 * mv + b.ph), 2.2);
    if (P === 'breathe') k = mv ? .3 + .75 * (.5 + .5 * Math.sin(t * 1.25)) : 1;
    if (P === 'wave') k = .32 + .85 * (.5 + .5 * Math.sin(b.p.x * .55 + b.p.y * .4 - t * 2.6 * mv));
    out[0] = c[0] * k; out[1] = c[1] * k; out[2] = c[2] * k; return out;
  }
  let vis = true, raf = 0, last = 0, T = 0, slow = 0, frames = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; T += dt;
    if (++frames > 20 && frames < 400) { slow += dt > .030 ? 1 : -.4; slow = Math.max(0, slow); if (slow > 26 && dprCap > .8) { dprCap = Math.max(.75, dprCap * .8); slow = 0; resize(); } }
    render(dt);
  }
  function render(dt) {
    const t = T, since = t - state.t0, show = state.show && state.show.levels(), ca = bulbs.instanceColor.array, dual = state.system === 'govee', c9 = state.system === 'c9';
    for (const g of groups) g.c[0] = g.c[1] = g.c[2] = 0; state.ripples = state.ripples.filter(r => t - r.t < 2.2);
    let avg = [0, 0, 0], pw = 0;
    for (let i = 0; i < nb; i++) {
      const b = B[i]; let a = 0;
      if (state.on) { const d = since - b.order * (reduce ? .3 : 2.1); if (d > 0) a = Math.min(1, d * 9) * (1 + 2.6 * Math.exp(-d * 4.5)) * (d < .5 && !reduce ? (.75 + .25 * Math.sin(d * 90 + b.ph)) : 1); }
      else a = Math.max(0, b.v - dt * 5) * .9; b.v = a;
      if (show && b.kind) { const l = show[b.ch]; a *= .05 + (typeof l === 'function' ? l(b) : l); }
      for (const r of state.ripples) { const d = b.p.distanceTo(r.p) - (t - r.t) * 9; a *= 1 + 3 * Math.exp(-d * d * 1.2) * (1 - (t - r.t) / 2.2); }
      pw += a; let c = shade(b, t, 0); const lum = b.kind === 'mini' ? 1.9 : c9 || b.kind === 'path' ? 1.25 : 2.6, base = .008;
      const mn = (c9 ? .03 : .10) * a; ca[i * 3] = c[0] * a * lum + base + mn; ca[i * 3 + 1] = c[1] * a * lum + base + mn; ca[i * 3 + 2] = c[2] * a * lum + base * 1.3 + mn;
      const hk = b.kind === 'mini' ? .62 : c9 ? .85 : .8; hc[i * 3] = c[0] * a * hk; hc[i * 3 + 1] = c[1] * a * hk; hc[i * 3 + 2] = c[2] * a * hk; const gr = groups[b.g]; if (dual && b.kind === 'roof') c = shade(b, t, 1); const w = a / gr.n; gr.c[0] += c[0] * w; gr.c[1] += c[1] * w; gr.c[2] += c[2] * w;
    }
    bulbs.instanceColor.needsUpdate = true; hg.attributes.c.needsUpdate = true; pw = Math.min(1.6, pw / nb);
    const wash = c9 ? .8 : dual ? 1.5 : 1.3;
    groups.forEach((g, i) => { if (i >= N) return; const k = wash * g.gain; U.lc.value[i].set(g.c[0] * k, g.c[1] * k, g.c[2] * k); avg[0] += g.c[0]; avg[1] += g.c[1]; avg[2] += g.c[2]; });
    const m = groups.length; snU.glow.value.set(avg[0] / m * .8, avg[1] / m * .8, avg[2] / m * .8); winU.power.value += ((state.on ? 1 : 0) * Math.min(1, Math.max(0, since - .3)) - winU.power.value) * Math.min(1, dt * 5);
    skyU.t.value = snU.t.value = reduce ? 3 : t; U.amb.value = 1.45 - .75 * Math.min(1, pw);
    // camera
    state.yaw += (state.ty - state.yaw) * Math.min(1, dt * 5); state.pitch += (state.tp - state.pitch) * Math.min(1, dt * 5); if (!state.drag) { state.ty *= 1 - dt * .35; state.tp *= 1 - dt * .5; }
    const sway = reduce ? 0 : Math.sin(t * .16) * .05, yw = state.yaw + sway + state.mx * .05, pt = Math.max(-.06, .015 + state.pitch - state.my * .02), push = state.on && !reduce ? 1.6 * Math.exp(-since * .9) * Math.min(1, since * 4) : 0, D = state.dist - push;
    cam.position.set(Math.sin(yw) * D, 2.7 + Math.sin(pt) * D, Math.cos(yw) * D - 1); cam.lookAt(0, 4.35, -.5); bloom.strength = .30 + push * .16;
    comp.render(dt);
  }
  const ro = new ResizeObserver(resize); ro.observe(canvas.parentElement); resize();
  const start = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }, stop = () => { cancelAnimationFrame(raf); raf = 0; };
  new IntersectionObserver(([x]) => { vis = x.isIntersecting; vis && !document.hidden ? start() : stop(); }).observe(canvas); document.addEventListener('visibilitychange', () => document.hidden || !vis ? stop() : start());
  const ray = new THREE.Raycaster(), pl = new THREE.Plane(V(0, 0, 1), -1.2);
  return {
    state, power(v = true) { if (v && !state.on) state.t0 = T; state.on = v; }, reseed() { state.t0 = T - .35; },
    setLook(k) { state.look = k; state.custom = null; setPal(); winU.tint.value.set(LOOKS[k].colors[0]); if (state.on) this.pulse(V(0, 4, 2)); }, setCustom(h) { state.custom = h; setPal(); winU.tint.value.set(h); },
    setPattern(p) { state.pattern = p; }, setSystem(s) { state.system = s; place(); if (state.on) this.pulse(V(-7, 4, 1)); }, pulse(p) { if (!reduce) state.ripples.push({ p, t: T }); },
    tap(x, y) { ray.setFromCamera(new THREE.Vector2(x, y), cam); const p = V(0, 0, 0); if (ray.ray.intersectPlane(pl, p)) this.pulse(p); }, setShow(s) { state.show = s; }, resize,
    snapshot(w, h) { render(.016); return canvas.toDataURL('image/jpeg', .92); }, renderOnce: render,
  };
}
