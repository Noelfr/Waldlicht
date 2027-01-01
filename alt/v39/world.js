// Gelände, Straßen, Wege, Wald, Gebäude, Wasser, Himmel
const V3 = THREE.Vector3, HALF = 750, CELL = 5, N = 300, PI = Math.PI;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
let _s = 7;
const rnd = () => { _s = (_s + 0x6D2B79F5) | 0; let t = Math.imul(_s ^ _s >>> 15, 1 | _s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rr = (a, b) => a + rnd() * (b - a);
const hsh = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = sstep(0, 1, x - i), v = sstep(0, 1, y - j); return lerp(lerp(hsh(i, j), hsh(i + 1, j), u), lerp(hsh(i, j + 1), hsh(i + 1, j + 1), u), v) * 2 - 1; };
const fbm = (x, y, o = 4) => { let s = 0, a = .5; while (o--) { s += a * vn(x, y); x = x * 2.03 + 17; y = y * 2.03 + 31; a *= .5; } return s; };

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xffffff, .0008);
const LAKE = { x: -170, z: 130 };
const U = { uT: { value: 0 }, uOkt: { value: null }, uTun: { value: new THREE.Vector4(0, 0, 1, 0) }, uGL: { value: 0 }, uPis: { value: 0 }, uStN: { value: 0 }, uLa: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uSpT: { value: null }, uSpC: { value: new THREE.Vector4(0, 0, 96, 0) }, uGa: { value: new THREE.Vector4(0, 0, 0, 0) }, uSw: { value: new THREE.Vector4(0, 0, 0, 0) }, uSwD: { value: new V3(0, 0, 1) }, uAut: { value: new THREE.Vector4(0, 0, 0, 0) }, uFlut: { value: new THREE.Vector4(0, 0, 0, 0) }, uFeu: { value: new THREE.Vector4(0, 0, 0, 0) }, uBie: { value: new THREE.Vector4(0, 0, 0, 0) }, uSnow: { value: 0 }, uJa: { value: new THREE.Vector4(0, 0, 0, 0) }, uEis: { value: 0 }, uInn: { value: 0 }, uCam: { value: new V3() }, uSplat: { value: null }, uH: { value: null }, uN: { value: null }, uNight: { value: 0 }, uWet: { value: 0 }, uWind: { value: 1 }, uPom: { value: 8 }, uRain: { value: 0 }, uShF: { value: null }, uShM: { value: new THREE.Matrix4() } };

/* ---------- Höhenfeld ---------- */
const HG = new Float32Array((N + 1) ** 2), RD = new Float32Array((N + 1) ** 2).fill(99);
function rawH(x, z) {
  let h = 10 + 17 * fbm(x / 240 + 5, z / 240) + 5 * fbm(x / 62, z / 62 + 9);
  const g = (a, b, r, k) => k * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (r * r));
  h += g(255, 95, 72, 40) + g(-455, -130, 85, 32) + g(70, -265, 70, 20) + g(-30, 430, 110, 30);
  h = h < 4 ? 4 - 2 * (1 - Math.exp((h - 4) / 4)) : h;
  const d = Math.hypot(x - LAKE.x, z - LAKE.z) + 16 * fbm(x / 50, z / 50, 2);
  h = lerp(-9, h, sstep(56, 150, d));
  const R = Math.hypot(x, z);
  return dgHang(x, z, bpHang(x, z, winterH(x, z, kuesteH(x, z, h, sstep(545, 790, R) * 150 * (.75 + .9 * fbm(x / 130, z / 130))))));
}
function hAt(x, z) {
  const fx = clamp((x + HALF) / CELL, 0, N - .001), fz = clamp((z + HALF) / CELL, 0, N - .001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * (N + 1) + i;
  const a = HG[k], b = HG[k + 1], c = HG[k + N + 1], d = HG[k + N + 2];
  return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
const roadD = (x, z) => RD[Math.round((z + HALF) / CELL) * (N + 1) + Math.round((x + HALF) / CELL)] ?? 99;

const roads = [], paths = [];
const mk = (p, closed) => { const c = new THREE.CatmullRomCurve3(p.map(q => new V3(q[0], 0, q[1])), closed, 'centripetal'); return c; };
function road(pts, closed) {
  const c = mk(pts, closed), n = Math.round(c.getLength() / 3), P = c.getSpacedPoints(n), raw = P.map(p => hAt(p.x, p.z)), W = 14;
  P.forEach((p, i) => {
    let s = 0, m = 0;
    for (let k = -W; k <= W; k++) { let q = i + k; if (closed) q = (q + n) % n; else if (q < 0 || q > n) continue; s += raw[q]; m++; }
    p.y = Math.max(s / m, 2.2);
    if (!closed) p.y = lerp(raw[i], p.y, sstep(3, 12, Math.min(i, n - i)));
  });
  const rh = new Float32Array(HG.length), md = new Float32Array(HG.length).fill(99);
  for (const p of P) {
    const ci = Math.round((p.x + HALF) / CELL), cj = Math.round((p.z + HALF) / CELL);
    for (let j = cj - 6; j <= cj + 6; j++) for (let i = ci - 6; i <= ci + 6; i++) {
      if (i < 0 || j < 0 || i > N || j > N) continue;
      const k = j * (N + 1) + i, d = Math.hypot(i * CELL - HALF - p.x, j * CELL - HALF - p.z);
      if (d < md[k]) { md[k] = d; rh[k] = p.y; }
    }
  }
  for (let k = 0; k < HG.length; k++) if (md[k] < 30) { HG[k] = lerp(HG[k], rh[k] - .22, 1 - sstep(8, 28, md[k])); RD[k] = Math.min(RD[k], md[k]); }
  roads.push({ P, closed, len: n * 3, n });
}
const pathPts = [
  [[0, 0], [-34, 26], [-62, 48], [-84, 64]],
  Array.from({ length: 15 }, (_, i) => { const a = i / 14 * PI * 2 - .65; return [LAKE.x + Math.cos(a) * (134 + 7 * Math.sin(a * 3)), LAKE.z + Math.sin(a) * (134 + 7 * Math.sin(a * 3))]; }),
  [[60, -42], [30, -20], [0, 0], [30, 40], [88, 84], [138, 122], [150, 200], [170, 290]],
  [[138, 122], [180, 128], [214, 138], [246, 122], [262, 96]], [[262, 96], [290, 130], [325, 218]],
  [[-20, -72], [-28, -140], [4, -200], [62, -250], [58, -330], [10, -380], [0, -430]],
  [[62, -250], [150, -260], [250, -300], [390, -330]],
  [[-380, 60], [-440, 20], [-478, -50], [-456, -130], [-400, -120], [-320, -90]],
  [[-20, 310], [-40, 370], [-30, 428], [60, 440], [140, 380], [170, 290]]
];
const PLACES = [
  { n: 'Lichtung', x: 2, z: 6, l: 1 }, { b: 1, n: 'Dorf', x: 63, z: -5.4, mx: 60, mz: 18 }, { l: 1, n: 'Bootssteg', x: -80, z: 61 }, { b: 1, n: 'Windmühle', x: 146, z: 142 }, { r: 1, n: 'Aussichtsturm', x: 262, z: 106 },
  { n: 'Steinkreis', x: 60, z: -240 }, { n: 'Bikepark', x: -211, z: 339, mx: -235, mz: 352 }, { n: 'Waldhütte', x: -462, z: -112 }, { n: 'Südhügel', x: -30, z: 424 }, { n: 'Dschungel', x: 214, z: 444.5, mx: 246, mz: 462 }, { n: 'Driftfestival', x: -252, z: -307, fest: 1 }, { n: 'Küste', x: 578, z: 5 }, { r: 1, n: 'Galerie', x: 76.4, z: -10 }, { r: 1, n: 'Winterberg', x: 70, z: -486 }, { r: 1, n: 'Eulenhütte', x: 281, z: -671 }, { l: 1, n: 'Kauzpark', x: 241.7, z: -697.9 }
];
const clearings = [[0, 0, 46], [95, -20, 62], [20, 60, 48], [150, 118, 46], [262, 96, 20], [62, -262, 22], [-452, -140, 20], [-30, 430, 34], [-100, 50, 30], [70, 130, 36]];
function forest(x, z) {
  if (dgD(x, z) < DG.r) return Math.hypot(x - DG.wx, z - DG.wz) < 15 ? .6 : 1;
  let f = sstep(-.12, .16, fbm(x / 150 + 40, z / 150 + 3, 3) + .24);
  for (const [a, b, r] of clearings) f *= sstep(r * .75, r * 1.25, Math.hypot(x - a, z - b));
  return f * (1 - sstep(610, 700, Math.hypot(x, z)));
}

/* ---------- Materialien und Geometrie ---------- */
const WINDV = `{vec2 q=vec2(instanceMatrix[3][0],instanceMatrix[3][2]);float k=max(0.,position.y-.8);
      transformed.x+=uWind*(sin(uT*1.3+q.x*.13+position.y*.3)*.012*k+sin(uT*3.7+position.z*4.+q.y)*.02*min(k,1.)*min(aK,1.));
      transformed.z+=uWind*(cos(uT*1.1+q.y*.11+position.y*.2)*.01*k+cos(uT*4.3+position.x*5.)*.015*min(k,1.)*min(aK,1.));}`;
const BIEGA = `{mat3 M=mat3(instanceMatrix);float s2=dot(M[0],M[0]),sc=sqrt(s2);vec3 lp=((uBie.xyz-instanceMatrix[3].xyz)*M)/s2;float rp=length(lp.xz)*sc,R=length(transformed.xz)*sc;
      if(aK>.5&&rp<5.4&&rp>.15){float hy=(transformed.y-lp.y)*sc,h=smoothstep(-.6,.1,hy)*(1.-smoothstep(2.5,3.9,hy));
      if(h>.001){float a0=(aK-1.02)/.96*6.28319-3.14159,a=aK>1.01?a0-atan(lp.z,lp.x):atan(transformed.z,transformed.x)-atan(lp.z,lp.x);a=mod(a+3.14159,6.28319)-3.14159;
      float w=h*(1.-smoothstep(3.9,5.4,rp))*smoothstep(.1,.7,R),A=min(1.75/max(rp,.7),1.5),g=exp(-a*a/(A*A)),d=(a<0.?-1.:1.)*A*g*w,c=cos(d),n=sin(d);transformed.xz=mat2(c,n,-n,c)*transformed.xz;transformed.y-=g*w*.1*R/sc;
      vec3 q=M*transformed+instanceMatrix[3].xyz-uBie.xyz;float e=length(q.xz),u=h*(1.-smoothstep(.0,1.35,e))*smoothstep(.1,.5,R);vec2 v=q.xz/max(e,.05);transformed+=(vec3(v.x,-.12,v.y)*u*.85*M)/s2;}}}`;
const BIEGB = `{mat3 M=mat3(instanceMatrix);vec3 q=M*transformed+instanceMatrix[3].xyz-uBie.xyz;float d=length(q.xz),w=(1.-smoothstep(.15,1.45,d))*smoothstep(0.,.5,transformed.y)*(1.-smoothstep(1.6,2.4,abs(q.y)));if(w>.001){vec2 n=q.xz/max(d,.06);transformed+=(vec3(n.x,-.5,n.y)*w*1.05*M)/dot(M[0],M[0]);}}`;
const matStd = uber(), matGlass = pbr({ color: 0x0c1316, roughness: .06, metalness: .1 }, { key: 'gl' });
const matWin = new THREE.MeshStandardMaterial({ color: 0x141c20, roughness: .08, metalness: .1, emissive: 0xffa848, emissiveIntensity: 0 });
const KIND = {}; const kd = (k, ...c) => c.forEach(h => KIND[h] = k);
kd(1, 0xe9e2cf, 0xd9c7a1, 0xefeadf, 0xc9d1c4, 0xe3c9b4, 0xf0ebdd, 0xf0eadb); kd(2, 0x5b422d, 0x6b4f35, 0x7d5e40, 0x8f6d4b, 0x8c6b46, 0x4a3120, 0x4b3322, 0x8a7459, 0x7d694f, 0x94805f, 0x55432f, 0x7b684e, 0x8d7a5e, 0x7a5a3d, 0x7d552c, 0x4e3a2a, 0x7b2f22, 0x3d5a45, 0xa38660, 0x7c3b2b, 0x3a2a1e);
kd(3, 0x8b3f2c, 0x6e3527, 0x4b4744, 0x94492f, 0x7d3a29, 0x5b3a28, 0x3f4a35, 0x3f5a55); kd(4, 0x77746b, 0x8a867b, 0x7b776c, 0x9a968b, 0x8a4a38, 0x85857a, 0x8b8a80); kd(5, 0xc9a653, 0xb08e42); kd(7, 0x3b3f3a, 0x2c332f, 0xb9b6aa, 0xd8b23c);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _c = new THREE.Color();
const LFB = [1, .8, .62][SPAR0.st]; let LF = LFB; // Detailgrad beim Modellbau: 1 = nah, kleiner = Fernmodell
const sphL = new THREE.SphereGeometry(1, 9, 6);
// Braune Teile sind immer Holz, auch wenn jemand Stein dranschreibt
const holzig = c => { const r = c >> 16, g = c >> 8 & 255, b = c & 255; return r > g && g > b && (r - b) / (r || 1) > .3 && (g - b) / (r - b || 1) < .78 && r < 215; };
const part = (g, col, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], k) => ({ g: LF < .5 && g === sph ? sphL : g, col, k: k === 4 && holzig(col) ? 2 : k ?? KIND[col] ?? 0, m: new THREE.Matrix4().compose(new V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new V3(...s)) });
// Gleiche Eckpunkte nur einmal berechnen lassen
function weld(g) {
  const A = Object.values(g.attributes), n = A[0].count, S = A.map(a => a.itemSize), st = S.reduce((a, b) => a + b, 0), D = pool2('D', n * st, Float32Array), I = pool2('I', n, Uint32Array), U = pool2('U', n, Uint32Array); let o = 0, m = 0; A.forEach((a, k) => { const r = a.array, z = S[k]; for (let i = 0; i < n; i++) for (let c = 0; c < z; c++) D[i * st + o + c] = r[i * z + c]; o += z; });
  let cap = 1; while (cap < n * 2) cap *= 2; const T = pool2('T', cap, Int32Array); T.fill(-1, 0, cap); for (let i = 0; i < n; i++) { let h = 17; for (let c = 0; c < st; c++) h = Math.imul(h ^ Math.round(D[i * st + c] * 2048), 16777619); h = (h ^ h >>> 15) & cap - 1; for (; ;) { const j = T[h]; if (j < 0) { T[h] = m; I[i] = m; U[m++] = i; break; } let eq = true; const b = U[j] * st, a = i * st; for (let c = 0; c < st; c++) if (Math.abs(D[a + c] - D[b + c]) > 4e-4) { eq = false; break; } if (eq) { I[i] = j; break; } h = h + 1 & cap - 1; } }
  const R = g.isInstancedBufferGeometry ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(); Object.keys(g.attributes).forEach((k, q) => { const z = S[q], b = new Float32Array(m * z), r = A[q].array; for (let j = 0; j < m; j++) for (let c = 0; c < z; c++) b[j * z + c] = r[U[j] * z + c]; R.setAttribute(k, new THREE.BufferAttribute(b, z)); }); R.setIndex(new THREE.BufferAttribute(m < 65536 ? new Uint16Array(I.subarray(0, n)) : I.slice(0, n), 1)); return R;
}
const _mn = new THREE.Matrix3();
function merge(parts) {
  let n = 0; const e = new V3(), t = new V3(), b = new V3(), N0 = new V3(), p0 = new V3(), Y = new V3(0, 1, 0), X = new V3(1, 0, 0); for (const p of parts) n += p.g.index ? p.g.index.count : p.g.attributes.position.count;
  const P = pool2('P', n * 3, Float32Array), Q = pool2('Q', n * 3, Float32Array), C = pool2('C', n * 3, Float32Array), T = pool2('V', n * 2, Float32Array), K = pool2('K', n, Float32Array); let o = 0;
  for (let i = 0; i < parts.length; i++) {
    const pt = parts[i], g = pt.g, ix = g.index?.array, GA = g.attributes, k = ix ? g.index.count : GA.position.count, ap = GA.position.array, an = GA.normal.array, gc = GA.color, cz = gc ? gc.itemSize : 0, uv = GA.uv, kk = GA.kk?.array, M = pt.m.elements, E = _mn.getNormalMatrix(pt.m).elements; K.fill(pt.k, o, o + k); _c.set(pt.col); const cr = _c.r, cg = _c.g, cb = _c.b;
    const sx = e.setFromMatrixColumn(pt.m, 0).length(), sy = e.setFromMatrixColumn(pt.m, 1).length(), ty = g.type, par = g.parameters || {}, own = g.userData.own, cy = /Cyl|Cone/.test(ty), sp = /Sphere/.test(ty), fu = cy ? 6.28 * Math.max(par.radiusTop || 0, par.radiusBottom || par.radius || 0) * sx : 6.28 * sx, fv = cy ? par.height * sy : 3.14 * sy, rund = (cy || sp) && uv && (ix || Math.abs(g.userData.flat || 0) < 1), ho = pt.k === 2;
    for (let j = 0; j < k; j++) {
      const q = o + j, v = ix ? ix[j] : j, v3 = v * 3, q3 = q * 3, x = ap[v3], y = ap[v3 + 1], z = ap[v3 + 2], nx = an[v3], ny = an[v3 + 1], nz = an[v3 + 2], ax = E[0] * nx + E[3] * ny + E[6] * nz, ay = E[1] * nx + E[4] * ny + E[7] * nz, az = E[2] * nx + E[5] * ny + E[8] * nz, l = 1 / (Math.sqrt(ax * ax + ay * ay + az * az) || 1);
      P[q3] = M[0] * x + M[4] * y + M[8] * z + M[12]; P[q3 + 1] = M[1] * x + M[5] * y + M[9] * z + M[13]; P[q3 + 2] = M[2] * x + M[6] * y + M[10] * z + M[14]; Q[q3] = ax * l; Q[q3 + 1] = ay * l; Q[q3 + 2] = az * l; if (kk) K[q] = kk[v];
      if (gc) { const w = v * cz, f = gc.array; C[q3] = cr * f[w]; C[q3 + 1] = cg * f[w + (cz > 2 ? 1 : 0)]; C[q3 + 2] = cb * f[w + (cz > 2 ? 2 : 0)]; } else { C[q3] = cr; C[q3 + 1] = cg; C[q3 + 2] = cb; }
      if (own && uv) { T[q * 2] = uv.array[v * 2]; T[q * 2 + 1] = uv.array[v * 2 + 1]; } else if (rund) { T[q * 2] = uv.array[v * 2] * fu; T[q * 2 + 1] = uv.array[v * 2 + 1] * fv; }
      else { if (j % 3 === 0) { N0.fromArray(Q, q3); if (ho) { const sz = e.setFromMatrixColumn(pt.m, 2).length(); e.setFromMatrixColumn(pt.m, sx > sy && sx > sz ? 0 : sy > sz ? 1 : 2).normalize(); } t.crossVectors(Math.abs(N0.y) > .95 ? X : Y, N0).normalize(); if (Math.abs(N0.y) > .95) t.set(1, 0, 0); b.crossVectors(N0, t); if (ho && Math.abs(e.dot(N0)) < .5) { b.copy(e); t.crossVectors(b, N0).normalize(); } } p0.fromArray(P, q3); T[q * 2] = p0.dot(t) + (ho ? i * .377 : 0); T[q * 2 + 1] = p0.dot(b); }
    } o += k;
  }
  const R = new THREE.BufferGeometry(); for (const [k, a, z] of [['position', P, 3], ['normal', Q, 3], ['color', C, 3], ['aT', T, 2], ['aK', K, 1]]) R.setAttribute(k, new THREE.BufferAttribute(a.subarray(0, n * z), z)); return weld(R);
}
const box = new THREE.BoxGeometry(1, 1, 1), sph = new THREE.SphereGeometry(1, 26, 18), cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, Math.max(n, SPAR0.st > 1 ? 10 : 14));
const mesh = (g, m = matStd, sh = true) => { const o = new THREE.Mesh(g, m); o.castShadow = sh; o.receiveShadow = true; return o; };
// Glatter Körper entlang einer Linie: Ringe [x, y, z, Radius quer, Radius hoch]
function loft(R, seg = 20, rings = 28, col, ref = [0, 1, 0]) {
  if (LF < 1) { seg = Math.max(5, Math.round(seg * LF)); rings = Math.max(R.length - 1, Math.round(rings * LF)); }
  const c = new THREE.CatmullRomCurve3(R.map(q => new V3(q[0], q[1], q[2])), false, 'centripetal'), n = R.length - 1, P = [], UV = [], I = [], CO = [], t = new V3(), s = new V3(), u = new V3(), f0 = new V3(...ref); let len = 0, prev;
  const cr = (i, k, f) => { const a = R[Math.max(0, i - 1)][k], b = R[i][k], d = R[Math.min(n, i + 1)][k], e = R[Math.min(n, i + 2)][k]; return Math.max(.002, .5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f * f * f)); };
  for (let j = 0; j <= rings; j++) { const g = j / rings, x = Math.min(g * n, n - 1e-5), i = x | 0, f = x - i, p = c.getPoint(g); if (prev) len += p.distanceTo(prev); prev = p; t.copy(c.getTangent(g)); s.crossVectors(f0, t).normalize(); u.crossVectors(t, s); const a = cr(i, 3, f), b = cr(i, 4, f);
    for (let k = 0; k <= seg; k++) { const h = k / seg * PI * 2, C = Math.cos(h), S = Math.sin(h); P.push(p.x + s.x * C * a + u.x * S * b, p.y + s.y * C * a + u.y * S * b, p.z + s.z * C * a + u.z * S * b); UV.push(k / seg * 6.28 * Math.max(a, .03), len); if (col) CO.push(...col(S, g, C)); if (j < rings && k < seg) { const w = j * (seg + 1) + k; I.push(w, w + 1, w + seg + 1, w + 1, w + seg + 2, w + seg + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(CO, 3)); g.setIndex(I); g.computeVertexNormals();
  const N1 = g.attributes.normal; for (let j = 0; j <= rings; j++) { const a = j * (seg + 1), b = a + seg; t.fromBufferAttribute(N1, a).add(s.fromBufferAttribute(N1, b)).normalize(); N1.setXYZ(a, t.x, t.y, t.z); N1.setXYZ(b, t.x, t.y, t.z); } g.userData.own = 1; return g;
}
// Verformte Kugel mit glatten Normalen (Felsen)
function rockG(det, f) {
  if (LF < 1) det = Math.max(1, Math.round(det * LF * .8));
  const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, n = g.attributes.normal, d = new V3(), a = new V3(), b = new V3(), A = new V3(), B = new V3(), F = v => v.clone().multiplyScalar(f(v.x, v.y, v.z)), uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); if (Math.abs(d.y) > .98) a.set(1, 0, 0); else a.set(-d.z, 0, d.x).normalize(); a.addScaledVector(d, -a.dot(d)).normalize(); b.crossVectors(d, a); const o = F(d); A.copy(F(d.clone().addScaledVector(a, .06).normalize())).sub(o); B.copy(F(d.clone().addScaledVector(b, .06).normalize())).sub(o); A.cross(B).normalize(); if (A.dot(d) < 0) A.negate(); p.setXYZ(i, o.x, o.y, o.z); n.setXYZ(i, A.x, A.y, A.z); uv.setXY(i, d.x * 1.6 + d.z * 1.1, d.y * 2 + d.z * .7); }
  g.userData.own = 1; return g;
}

/* ---------- Kollision ---------- */
const hashC = new Map(), rects = [], plats = [];
const hk = (x, z) => (Math.floor(x / 8) + 200) * 1000 + Math.floor(z / 8) + 200;
const addC = (x, z, r, v = 1) => { const k = hk(x, z); hashC.has(k) || hashC.set(k, []); hashC.get(k).push([x, z, r, v]); };
const addR = (x, z, hw, hd, a) => rects.push({ x, z, hw, hd, c: Math.cos(a), s: Math.sin(a) });
const place = (o, x, z, a = 0, dy = 0) => { o.position.set(x, hAt(x, z) + dy, z); o.rotation.y = a; scene.add(o); return o; };

/* ---------- Bäume ---------- */
const TREES = [], types = {};
// Laubkarten mit Atlas: quad 0 Buche, 1 Birke, 2 Fichte, 3 Farn
function cards(L, hue) {
  for (let i = L.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0;[L[i], L[j]] = [L[j], L[i]]; }
  const P = [], Q = [], C = [], T = [], KK = []; for (const c of L) { const kw = 1.02 + .96 * ((Math.atan2(c.o.z + c.v.z * .55, c.o.x + c.v.x * .55) + PI) / (2 * PI)); const u0 = (c.q % 2) * .5 + .004, v0 = (c.q >> 1) * .5 + .004, w = .492, S = c.seg || 1; for (let i = 0; i < S; i++) { const a = i / S, b = (i + 1) / S, at = (x, y) => { const p = c.o.clone().addScaledVector(c.u, x).addScaledVector(c.v, y); p.y -= (c.dr || 0) * y * y; return p; }, V = [at(-1, a), at(1, a), at(1, b), at(-1, b)], X = [[0, 1 - a], [1, 1 - a], [1, 1 - b], [0, 1 - b]]; for (const k of [0, 1, 2, 0, 2, 3]) { P.push(V[k].x, V[k].y, V[k].z); Q.push(c.n.x, c.n.y, c.n.z); const s = c.s * lerp(c.s0 ?? 1, 1, k > 1 && k !== 0 ? b : a); C.push(s, s, s); T.push(u0 + X[k][0] * w, v0 + X[k][1] * w); KK.push(kw); } } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); G.setAttribute('kk', new THREE.Float32BufferAttribute(KK, 1)); G.userData.own = 1; return part(G, hue, undefined, undefined, undefined, 1);
}
function crownCards(B, n, size, q) {
  let cy = 0; B.forEach(b => cy += b[1] / B.length); const L = []; for (let i = 0; i < n; i++) { const b = B[i % B.length], d = new V3(rr(-1, 1), rr(-.9, 1), rr(-1, 1)).normalize(), p = d.clone().multiplyScalar(b[3] * Math.pow(rnd(), .35)); p.y *= .85; p.add(new V3(b[0], b[1], b[2]));
    const n0 = new V3(p.x * .6, (p.y - cy) * .7 + .8, p.z * .6).normalize().lerp(d, .4).normalize(), a = new V3(rr(-1, 1), rr(-.6, .6), rr(-1, 1)).normalize(), v = new V3().crossVectors(a, d.clone().lerp(new V3(rr(-1, 1), rr(-1, 1), rr(-1, 1)), .5)).normalize(), z = size * rr(.75, 1.25), dep = clamp(p.distanceTo(new V3(b[0], b[1], b[2])) / b[3], 0, 1); L.push({ o: p.clone().addScaledVector(v, -z), u: a.multiplyScalar(z), v: v.multiplyScalar(2 * z), n: n0, q, s: lerp(.5, 1.05, dep) * lerp(.72, 1.1, clamp((p.y - cy) / 4 + .5, 0, 1)) }); } return L;
}
function spruceCards(H, R, y0, tiers, br, seg, W) {
  const L = []; for (let t = 0; t < tiers; t++) { const f = t / (tiers - 1), y = lerp(y0, H - .35, f), r = R * Math.pow(1 - f, .9) + .3, nb = Math.max(4, Math.round(br * (1 - f * .45))); for (let i = 0; i < nb; i++) { const a = (i + rr(-.3, .3)) / nb * PI * 2 + t * 1.7, l = r * rr(.82, 1.15), ca = Math.cos(a), sa = Math.sin(a), up = lerp(-.05, .75, f * f), ti = rr(-.35, .35); L.push({ o: new V3(0, y + rr(-.12, .12), 0), u: new V3(-sa * W * l, ti * W * l, ca * W * l), v: new V3(ca * l, up * l, sa * l), dr: l * .33 * (1 - f * .6), n: new V3(ca * .75, .8, sa * .75).normalize(), q: 2, s: rr(.8, 1.1) * lerp(.85, 1.08, f), s0: .4, seg }); } } return L;
}
const blob = (r, y, sy, hue, d = 1, x = 0, z = 0) => { const g = rockG(d, (a, b, c) => 1 + .2 * vn(a * 3 + r, b * 3 + c * 5)), p = g.attributes.position, c = [], u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const s = lerp(.5, 1, p.getY(i) * .5 + .5); c.push(s, s, s); u.setXY(i, .15 + .2 * Math.abs(p.getX(i) % 1), .15 + .2 * Math.abs(p.getY(i) % 1)); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return part(g, hue, [x, y, z], [0, 0, 0], [r, r * sy, r], 1); };
// Jahreszeit je Baum: uJa = Frühling, Herbst, Winter. Art: 0 Fichte, 1 Buche, 2 Birke, 3 Busch, 4 Farn. sd = Zufall je Baum
const JSD = 'fract(sin(dot(P,vec2(12.98,78.23)))*437.58)', JBAUM = `vec3 jBaum(vec3 c,float ty,float sd){if(uJa.x+uJa.y+uJa.z<.01)return c;float l=dot(c,vec3(.25,.65,.1)),s2=fract(sd*7.31);if(ty<.5)return c*mix(vec3(1.),vec3(1.2,1.16,.9),uJa.x);
  vec3 f=c*vec3(1.42,1.3,.66);float bl=ty>3.5?0.:ty>2.5?step(.5,sd):ty>1.5?step(.72,sd):step(.88,sd);f=mix(f,mix(vec3(.98,.46,.58),vec3(.98,.9,.86),step(.45,fract(sd*17.3)))*clamp(l*5.5,.1,1.),bl*.92);
  vec3 h=ty<1.5?(sd<.3?vec3(2.7,1.36,.1):sd<.6?vec3(2.9,.82,.07):sd<.82?vec3(2.35,.36,.07):vec3(1.5,.72,.25)):ty<2.5?mix(vec3(2.6,1.7,.13),vec3(2.7,1.25,.1),s2):ty<3.5?(sd<.5?vec3(2.2,.42,.1):vec3(2.,1.05,.14)):vec3(1.9,.86,.22);
  c=mix(c,f,uJa.x);c=mix(c,h*l*1.35,uJa.y*(s2>.9?.45:.95));if(ty>3.5)c=mix(c,vec3(1.5,.86,.4)*l,uJa.z);return c;}`;
const LAUBV = 'if(uJt>.5&&uJt<3.5){float jf=aK>1.01?fract(aK*977.):.93,jw=uJa.z*1.02+uJa.y*.26;if(aK>.5&&jf<jw)transformed*=0.;if(aK>.2&&aK<.4&&jw<.02)transformed*=0.;}else if(uJt>3.5)transformed.y*=1.-.5*uJa.z;';
const TREEO = { def: { LITE: '', NOSPEC: '' }, tex: ['bark', 'leafA', 'leafN'], vp: 'attribute vec2 aT;attribute float aK;varying vec2 vTX;varying float vK;flat varying float vSd;uniform float uJt;', fp: 'varying vec2 vTX;varying float vK;flat varying float vSd;uniform float uJt;' + JBAUM, soft: 1, a2c: 1,
  fc: `if(vK>.5){vec4 L=texture2D(t_leafN,vTX);float a=L.b;a=clamp((a-.42)/max(fwidth(a),.0001)+.5,0.,1.);if(a<.05)discard;if(dot(vViewPosition,vViewPosition)<.17)discard;diffuseColor.a=a;float t=texture2D(t_leafA,vTX).r;diffuseColor.rgb*=.25+t*1.15;diffuseColor.rgb=jBaum(diffuseColor.rgb,uJt,vSd);if(uJt>.5&&vK<1.01)diffuseColor.rgb*=1.+2.4*uJa.y+uJa.x*.8;if(dot(vViewPosition,vViewPosition)<260.){PT=tbf(-vViewPosition,normalize(vNormal),vTX);PN=vec3(L.rg*2.-1.,.9);}else PN=normalize(vNormal);PR=.66;SSS=.7;AOm=.75;SN*=smoothstep(.35,.7,t);}
  else{vec4 B=texture2D(t_bark,vTX*vec2(1.,.55));diffuseColor.rgb*=.3+1.2*B.a;if(dot(vViewPosition,vViewPosition)<900.){PT=tbf(-vViewPosition,normalize(vNormal),vTX);PN=vec3(B.rg*2.-1.,.75);}else PN=normalize(vNormal);PR=.94;AOm=.3+.7*B.b;}`, fn: 'normal=normalize(PT*PN);' };
function buildTreeTypes() {
  const cone = (r, h, y, hue, n = 7) => part(new THREE.ConeGeometry(r, h, n, 1, true), hue, [0, y, 0], undefined, undefined, 1), tr = (pts, col, seg = 12, rg = 12) => part(loft(pts, seg, rg, null, [0, 0, 1]), col, undefined, undefined, undefined, 0);
  const trunk = (H, r, col, lean = .15) => tr([[0, -.3, 0, r * 2, r * 2], [.02, .15, 0, r * 1.35, r * 1.3], [.03, 1.1, .02, r, r], [lean, H * .55, .06, r * .72, r * .74], [lean * .6, H, 0, .035, .035]], col, 11, 11);
  const limb = (col, a, y, L, r = .1) => { const c = Math.cos(a), s = Math.sin(a); return tr([[c * .02, y, s * .02, r, r], [c * L * .4, y + L * .35, s * L * .4, r * .7, r * .7], [c * L, y + L * .75, s * L, .02, .02]], col, 6, 4); };
  const bB = [[0, 6.6, 0, 2.4], [1.6, 5.3, .5, 1.8], [-1.5, 5.5, .8, 1.8], [.3, 5.2, -1.7, 1.8], [-.5, 7.9, -.3, 1.6], [.8, 7.2, 1, 1.5]], gB = [[0, 6.5, 0, 1.35], [.5, 7.9, .2, 1.15], [-.5, 5.3, .3, 1.25], [.2, 9.1, 0, .85], [.6, 4.7, -.5, 1]];
  const lims = (col, B, r) => B.slice(1).map(b => limb(col, Math.atan2(b[2], b[0]), b[1] - Math.hypot(b[0], b[2]) * .8 - .6, Math.hypot(b[0], b[2]) + .7, r)), fern = (n, L) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.28 + rr(-.2, .2), c = Math.cos(a), s = Math.sin(a), l = L * rr(.8, 1.15); return { o: new V3(0, 0, 0), u: new V3(-s * l * .3, 0, c * l * .3), v: new V3(c * l * .85, l * .95, s * l * .85), dr: l * .7, n: new V3(c * .3, 1, s * .3).normalize(), q: 3, s: rr(.8, 1.1), s0: .5, seg: 3 }; });
  const birkeS = [1, 1.4, 1.8, 2.3, 2.9, 3.2, 3.9, 4.4].map((y, i) => part(box, 0x2b2a27, [.03 * (i % 2 ? 1 : -1), y, 0], [0, i * 2, 0], [.23, .05, .24], 0));
  const def = {
    fichte: { hi: [trunk(11.8, .24, 0x6b523d, .04), cone(1.0, 7.6, 7.4, 0x12200f, 9), cards(spruceCards(12.2, 3, 2.9, 17, 10, 3, .42), 0x3a6236)], lo: [part(cyl(.14, .24, 4, 5), 0x6b523d, [0, 1.9, 0]), cone(1.5, 7.8, 7.2, 0x1d3319, 6), cards(spruceCards(12.2, 3.1, 3.1, 8, 7, 1, .62), 0x3a6236)], r: .38 },
    buche: { hi: [trunk(7.4, .27, 0x8a8172), ...lims(0x8a8172, bB, .11), ...bB.map(b => blob(b[3] * .58, b[1], .86, 0x1d3312, 1, b[0], b[2])), cards(crownCards(bB, 330, .62, 0), 0x55803a)], lo: [part(cyl(.17, .27, 4.6, 5), 0x8a8172, [0, 2.1, 0]), blob(2.3, 6.2, .84, 0x24401a, 0), cards(crownCards(bB, 34, 1.5, 0), 0x55803a)], r: .42 },
    birke: { hi: [trunk(9, .13, 0xeeeade, .2), ...birkeS, ...lims(0xcfc9ba, gB, .05), ...gB.map(b => blob(b[3] * .45, b[1], .9, 0x2c4818, 0, b[0], b[2])), cards(crownCards(gB, 230, .5, 1), 0x7c9c40)], lo: [part(cyl(.07, .13, 6, 5), 0xeeeade, [0, 2.8, 0]), blob(1.05, 6.9, 1.9, 0x3a5a20, 0), cards(crownCards(gB, 32, 1.05, 1), 0x7c9c40)], r: .28 },
    busch: { hi: [blob(.55, .5, .8, 0x1d3313, 1), cards(crownCards([[0, .6, 0, .85], [.6, .45, .2, .6], [-.5, .4, -.3, .6]], 80, .27, 1), 0x557a36)], lo: [blob(.75, .48, .75, 0x2c491e, 0), cards(crownCards([[0, .6, 0, .9]], 12, .5, 1), 0x557a36)], r: 0 },
    farn: { hi: [cards(fern(11, .95), 0x5f8f3c)], lo: [cards(fern(5, .9), 0x5f8f3c)], r: 0 }
  };
  const dm0 = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); const dmN = i => { const dm = dm0.clone(); dm.onBeforeCompile = s => { s.uniforms.t_leafN = TX.leafN; s.uniforms.uJa = U.uJa; s.uniforms.uJt = { value: i }; s.vertexShader = 'uniform vec4 uJa;uniform float uJt;attribute vec2 aT;attribute float aK;varying vec2 vTX;varying float vK;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTX=aT;vK=aK;' + LAUBV); s.fragmentShader = 'uniform sampler2D t_leafN;varying vec2 vTX;varying float vK;\n' + s.fragmentShader.replace('#include <alphatest_fragment>', 'if(vK>.5&&texture2D(t_leafN,vTX).b<.42)discard;'); }; return dm; };
  const JSV = '{vec2 P=instanceMatrix[3].xz;vSd=' + JSD + ';}', ART = { fichte: 0, buche: 1, birke: 2, busch: 3, farn: 4 };
  // Kahle Zweige: im Sommer eingeklappt, im Herbst und Winter tragen sie die Krone
  const zweig = (B, col, n, m, d) => { const P = [], Q = [], UV = [], seg = (a, b, r0, r1) => { const t = b.clone().sub(a).normalize(), u = new V3(t.z, .3, -t.x).cross(t).normalize(), v = new V3().crossVectors(t, u), at = (p, r, i) => { const w = i / 3 * 6.283, q = u.clone().multiplyScalar(Math.cos(w)).addScaledVector(v, Math.sin(w)); return [p.clone().addScaledVector(q, r), q]; }; for (let i = 0; i < 3; i++) { const A = at(a, r0, i), C = at(a, r0, i + 1), D = at(b, r1, i), E = at(b, r1, i + 1); for (const [p, k] of r1 > .002 ? [[A, 0], [C, 1], [E, 3], [A, 0], [E, 3], [D, 2]] : [[A, 0], [C, 1], [D, 2]]) { P.push(...p[0].toArray()); Q.push(...p[1].toArray()); UV.push((k & 1) * .3 + i * .3, k > 1 ? a.distanceTo(b) : 0); } } };
    for (const b of B) for (let i = 0; i < n; i++) { const c = new V3(b[0], b[1], b[2]), e = new V3(rr(-1, 1), rr(-.45, 1), rr(-1, 1)).normalize(), r = b[3], a = c.clone().addScaledVector(e, -.12 * r).add(new V3(0, -.3 * r, 0)), o = c.clone().addScaledVector(e, r * .5).add(new V3(rr(-.1, .1) * r, rr(-.12, .05) * r, rr(-.1, .1) * r)), z = c.clone().addScaledVector(e, r * rr(.9, 1.12)).add(new V3(0, .16 * r, 0)); seg(a, o, d, d * .6); seg(o, z, d * .6, d * .12); for (let j = 0; j < m; j++) { const f = rr(.15, .95), s = f < .5 ? a.clone().lerp(o, f * 2) : o.clone().lerp(z, f * 2 - 1), q = e.clone().multiplyScalar(.7).add(new V3(rr(-1, 1), rr(-.3, 1), rr(-1, 1)).multiplyScalar(.75)).normalize(); seg(s, s.clone().addScaledVector(q, r * rr(.28, .55)), d * .36, 0); } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); G.userData.own = 1; return part(G, col, undefined, undefined, undefined, .3); };
  def.buche.hi.push(zweig(bB, 0x7a7164, 13, 6, .034)); def.buche.lo.push(zweig(bB, 0x7a7164, 5, 3, .05)); def.birke.hi.push(zweig(gB, 0x6a5f55, 13, 6, .02)); def.birke.lo.push(zweig(gB, 0x6a5f55, 5, 3, .034)); { const b = [[0, .45, 0, .85], [.5, .4, .2, .6], [-.45, .35, -.3, .6]]; def.busch.hi.push(zweig(b, 0x5a4636, 12, 5, .012)); def.busch.lo.push(zweig(b.slice(0, 1), 0x5a4636, 9, 3, .02)); }
  for (const k in def) {
    const P = { vertexColors: true, side: THREE.DoubleSide, alphaToCoverage: true }, hiM = pbr(P, { ...TREEO, u: { uJt: { value: ART[k] } }, vb: 'vTX=aT;vK=aK;' + WINDV + (def[k].r ? BIEGA : BIEGB) + LAUBV + JSV, key: def[k].r ? 'trh' : 'trb' }), loM = pbr(P, { ...TREEO, u: { uJt: { value: ART[k] } }, vb: 'vTX=aT;vK=aK;' + LAUBV + JSV, key: 'trl' });
    const hiG = merge(def[k].hi), hi = pool(hiG, hiM, 420);
    types[k] = { hi, hiG, hiM, zw: ART[k] > 0 && ART[k] < 4 ? def[k].hi.at(-1).g.attributes.position.count : 0, zl: ART[k] > 0 && ART[k] < 4 ? def[k].lo.at(-1).g.attributes.position.count : 0, dm: dmN(ART[k]), lo: merge(def[k].lo), loM, r: def[k].r };
  }
}
function plantTrees() {
  const S = 6.1;
  for (let z = -690; z < 690; z += S) for (let x = -690; x < 690; x += S) {
    const px = x + rr(-2.6, 2.6), pz = z + rr(-2.6, 2.6), R = Math.hypot(px, pz); if (R > 690) continue;
    const f = forest(px, pz), h = hAt(px, pz), q = rnd();
    if (h < 1.2 || h > 120 || imDschungel(px, pz)) continue;
    const far = R > 590; if (q > .985 && !far && roadD(px, pz) > 9 && pathD(px, pz) > 3) tree('busch', px, pz, rr(.6, 1.4)); if (q > f * (far ? .34 : .66) + .006) continue;
    if (roadD(px, pz) < 8.5 || pathD(px, pz) < 2.6 || px > 430 && hugelBusch(px, pz) || !pisteFrei(px, pz)) continue;
    const s = fbm(px / 90 + 80, pz / 90, 2) + h / 160, t = far || s > .06 ? (rnd() < .9 ? 'fichte' : 'birke') : s > -.12 ? (rnd() < .55 ? 'buche' : 'fichte') : (rnd() < .6 ? 'buche' : 'birke');
    tree(t, px, pz, rr(.72, 1.35));
    if (rnd() < .12 && !far && pathD(px + 2.5, pz + 1.5) > 2.6) tree('busch', px + 2.5, pz + 1.5, rr(.5, 1.1)); if (rnd() < .3 && !far && pathD(px - 2, pz + 2) > 2) tree('farn', px - 2, pz + 2, rr(.6, 1.2));
  }
  [[-22, -12, 1.5], [36, 14, 1.35], [-44, 60, 1.2], [118, 96, 1.4], [28, 92, 1.3]].forEach(a => tree('buche', ...a)); tree('buche', STA.x - .8, STA.z - 14.6, .82, true); tree('birke', STA.x + 12.4, STA.z + 31, .7, true); tree('birke', STA.x - 14, STA.z + 31.5, .74, true);
  { const s = rnd; for (let i = 0; i < 260; i++) { const x = 474 + (sHash(i) - .5) * 110, z = -60 + (sHash(i, 5) - .5) * 100, h = hugelAn(x, z); if (h && Math.abs(h[1]) < 25 && h[0] > h[2] + 1) tree(i % 3 ? 'busch' : 'farn', x, z, .6 + sHash(i, 8) * .8); } }
  saeume(); treePools(); impBuild(rn);
}
function tree(k, x, z, s, garten) {
  if (!garten && imStadt(x, z, 1.5)) return; if (!garten && imGarten(x, z, k === 'farn' ? .4 : k === 'busch' ? 1.4 : 3)) return;
  const hg = x > 400 ? hugelAn(x, z) : null, y = hg ? hg[0] - .1 : imStadt(x, z) ? STA.y + .35 : hAt(x, z), T = types[k], m = new THREE.Matrix4().compose(new V3(x, y - .12, z), _q.setFromEuler(new THREE.Euler(rr(-.03, .03), rr(0, 6.28), rr(-.03, .03))), new V3(s * rr(.9, 1.1), s, s * rr(.9, 1.1)));
  const c = new THREE.Color().setHSL(0, 0, rr(.62, .84)); if (k !== 'fichte' && rnd() < .13) c.setRGB(1.35, .82, .5); else { c.r *= rr(.92, 1.12); c.b *= rr(.8, 1); }
  const t = { k, x, z, m, c, hi: false }; TREES.push(t);
  if (T.r) addC(x, z, T.r * s);
}
const pathS = [], pathH = new Map();
function pathD(x, z) { let m = 99; const i = Math.floor(x / 10), j = Math.floor(z / 10); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const p of pathH.get((i + a) * 1000 + j + b) || []) m = Math.min(m, Math.hypot(p.x - x, p.z - z) + (p.o || 0)); return m; }

/* ---------- Texturen ---------- */
function noiseTex() {
  const S = 256, d = new Uint8Array(S * S * 4), per = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y), u = sstep(0, 1, x - i), v = sstep(0, 1, y - j), h = (a, b) => hsh((a % p) + s, (b % p) + s * 3); return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v); };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) for (let c = 0; c < 4; c++) { let s = 0, a = .5; for (let o = 0; o < 5; o++) { const p = 4 << o; s += a * per(x / S * p, y / S * p, p, c * 57 + o * 11); a *= .55; } d[(y * S + x) * 4 + c] = clamp(s / 1.05 * 255, 0, 255); }
  NOI = d; const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
let splatC, NOI, SPL;
const rausch = (c, u, v) => { u = u * 256 - .5; v = v * 256 - .5; const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, i0 = i & 255, i1 = i + 1 & 255, j0 = (j & 255) * 256, j1 = (j + 1 & 255) * 256; return ((NOI[(j0 + i0) * 4 + c] * (1 - a) + NOI[(j0 + i1) * 4 + c] * a) * (1 - b) + (NOI[(j1 + i0) * 4 + c] * (1 - a) + NOI[(j1 + i1) * 4 + c] * a) * b) / 255; };
const karte = (c, x, z) => { const u = (x + 750) / 1500 * 1024 - .5, v = (z + 750) / 1500 * 1024 - .5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = (Math.min(1022, Math.max(0, j)) * 1024 + Math.min(1022, Math.max(0, i))) * 4 + c; return ((SPL[k] * (1 - a) + SPL[k + 4] * a) * (1 - b) + (SPL[k + 4096] * (1 - a) + SPL[k + 4100] * a) * b) / 255; };
function splat() {
  const S = 2048, c = splatC = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), k = S / (HALF * 2), X = v => (v + HALF) * k;
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
  const line = (P, w, col, cl) => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(X(p.x), X(p.z)) : g.moveTo(X(p.x), X(p.z))); cl && g.closePath(); g.lineWidth = w * k; g.strokeStyle = col; g.stroke(); };
  g.globalCompositeOperation = 'lighten';
  for (const p of paths) { if (p.art === 'pfad') { line(p, 2.5, '#3c0000'); line(p, 1.7, '#8c0000'); line(p, 1.05, '#ac0000'); } else { const q = (p.w || 1.9) / 1.9; line(p, 3.6 * q, '#500000'); line(p, 2.7 * q, '#a00000'); line(p, 1.9 * q, '#ff0000'); } }
  { g.fillStyle = '#00a000'; g.beginPath(); g.ellipse(X(FEST.x), X(FEST.z), 65 * k, 47 * k, 0, 0, 7); g.fill(); }
  for (const r of roads) { line(r.P, 10.5, '#006000', r.closed); line(r.P, 8.6, '#00ff00', r.closed); }
  g.globalCompositeOperation = 'lighter';
  for (const t of TREES) { const r = (t.k === 'farn' ? .8 : t.k === 'busch' ? 1.6 : 4.6) * k, x = X(t.x), y = X(t.z), G = g.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, '#0000b0'); G.addColorStop(1, '#000000'); g.fillStyle = G; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  { const q = document.createElement('canvas'); q.width = q.height = 1024; const h = q.getContext('2d', { willReadFrequently: true }); h.drawImage(c, 0, 0, 1024, 1024); SPL = h.getImageData(0, 0, 1024, 1024).data; q.width = 1; }
  const t = new THREE.CanvasTexture(c); t.flipY = false; leinwandFrei(t); return t;
}
const GCOL = `uniform sampler2D uSplat,uN;vec4 gW;float gR;
vec3 gcol(vec2 p,float h,float slope,vec4 sp){
 vec4 a=texture2D(uN,p*.0061,-.7),b=texture2D(uN,p*.047,-.7),c=texture2D(uN,p*.31,-.7);
 vec3 g=mix(vec3(.062,.108,.024),vec3(.128,.158,.040),smoothstep(.3,.7,a.r));
 g=mix(g,vec3(.19,.172,.068),smoothstep(.52,.75,a.g)*.55);g*=.72+.56*b.r;g*=.8+.4*c.g;
 g=mix(g,g*vec3(.98,1.32,.72),uJa.x);g=mix(g,vec3(.215,.158,.05)*(.62+.7*b.r),uJa.y*.55);g=mix(g,vec3(.16,.135,.07)*(.6+.7*b.r),uJa.z*.7);
 float f=smoothstep(.12,.62,sp.b)*.94,ro=smoothstep(.72,.55,slope+.12*(b.a-.5)),sa=1.-smoothstep(.35,1.5,h+(b.r-.5)*1.4),pa=smoothstep(.3,.62,sp.r+(c.a-.5)*.55+(b.a-.5)*.3);
 g=mix(g,mix(vec3(.105,.072,.038),vec3(.075,.092,.032),smoothstep(.45,.62,b.b)),f);
 if(uJa.y>.01){float lb=smoothstep(.36,.6,c.b*.6+b.g*.4)*smoothstep(.03,.3,sp.b)*uJa.y;g=mix(g,mix(vec3(.36,.13,.022),vec3(.40,.25,.035),smoothstep(.42,.58,c.r)),lb*.85);}
 g=mix(g,mix(vec3(.17,.165,.15),vec3(.33,.32,.29),b.g),ro);
 g=mix(g,vec3(.30,.255,.165),sa);
 g=mix(g,mix(vec3(.19,.145,.095),vec3(.29,.235,.16),b.b),pa);
 gR=smoothstep(.2,.6,sp.g+(c.g-.5)*.4);g=mix(g,vec3(.17,.16,.14),gR);
 pa=max(max(pa,sa),gR);gW=vec4(0.,f*(1.-ro)*(1.-pa),ro*(1.-pa),pa);gW.x=1.-gW.y-gW.z-gW.w;
 return g;}`;
const PUD = `float pudd(vec2 p){return uWet*smoothstep(.5,.62,texture2D(uN,p*.031).g*.6+texture2D(uN,p*.11).r*.4);}
vec2 ripl(vec2 p,float t){vec2 r=vec2(0.);for(int i=0;i<2;i++){vec2 q=p*(2.2+float(i)*1.3)+float(i)*7.,c=floor(q),f=fract(q)-.5;float h=fract(sin(dot(c,vec2(12.98,78.2)))*43758.5),k=fract(t*1.3+h),d=length(f);r+=f/max(d,.01)*sin((d-k*.5)*42.)*smoothstep(.09,0.,abs(d-k*.5))*(1.-k);}return r;}`;
function terrain() {
  const nrm = (i, j) => { const h = (a, b) => HG[clamp(b, 0, N) * (N + 1) + clamp(a, 0, N)]; return new V3(h(i - 1, j) - h(i + 1, j), 2 * CELL, h(i, j - 1) - h(i, j + 1)).normalize(); };
  const mT = ex => pbr({}, { spur: 1, key: 'ter' + (ex ? 2 : ''), tex: ['ground', 'litter', 'path', 'rock'], fp: 'uniform float uRain;' + GCOL + PUD, wet: '(gW.w*.9+gW.y*.8+gW.x*.35+gW.z)', sn: '(.95*(1.-.4*gW.w))', fn: 'normal=normalize((viewMatrix*vec4(WNN,0.)).xyz);', fc: `
    vec4 sp=texture2D(uSplat,(vWP.xz+750.)/1500.,-.7);${ex || ''}vec3 WN=normalize(vWN);diffuseColor.rgb=gcol(vWP.xz,vWP.y,WN.y,sp);
    float ds=length(vViewPosition);vec2 u=vWP.xz*.58,ux=dFdx(u),uy=dFdy(u);vec3 V=normalize(cameraPosition-vWP);
    if(uPom>0.&&ds<13.&&(gW.w*smoothstep(.72,.9,sp.r+gR)+gW.y)>.25){vec2 o=V.xz/max(V.y,.3)*.035*(1.-smoothstep(8.,13.,ds));float pn=max(4.,floor(uPom*(1.15-ds/13.)));pn=min(pn,uPom);u=gW.w>gW.y?pom(t_path,u,o,ux,uy,pn):pom(t_litter,u,o,ux,uy,pn);}
    vec2 gx=dFdx(vWP.xz)*.5,gy=dFdy(vWP.xz)*.5;vec4 fl=vec4(.5,.5,.5,.62),tg=fl,tl=fl,tp=fl,tr=fl;if(gW.x>.07&&ds<110.)tg=textureGrad(t_ground,vWP.xz*.5,gx,gy);if(gW.y>.07&&ds<110.)tl=textureGrad(t_litter,u,ux,uy);if(gW.w>.07&&ds<150.)tp=textureGrad(t_path,u,ux,uy);vec3 aw=abs(WN);vec2 ru=aw.y>.75?vWP.xz:aw.x>aw.z?vWP.zy:vWP.xy;vec2 rx=dFdx(ru),ry=dFdy(ru);if(gW.z>.06){tr=textureGrad(t_rock,ru*.11,rx*.11,ry*.11);if(ds<60.)tr=tr*.6+textureGrad(t_rock,ru*.43,rx*.43,ry*.43)*.4;}
    {float er=smoothstep(.94,.72,sp.r)*step(.02,gW.w)*(1.-gR);tp=mix(tp,vec4(.5,.5,.5,.36+.12*tl.a),er*.88);}
    vec4 T=tg*gW.x+tl*gW.y+tr*gW.z+tp*gW.w;float fd=1.-smoothstep(60.,240.,ds)*.6;vec2 nx=(T.rg*2.-1.)*fd*(gW.z>.5?1.3:1.);
    diffuseColor.rgb*=mix(vec3(1.),gW.x*vec3(.72+.55*tg.b)+gW.y*mix(vec3(.55,.5,.5),vec3(1.75,1.2,.8),tl.a)*(.45+.8*tl.b)+gW.z*vec3(.35+1.3*tr.a)+gW.w*vec3(.45+1.05*tp.a)*(.6+.55*tp.b),1.);
    if(uJa.y>.01&&ds<45.){float lk=texture2D(uN,vWP.xz*1.9).r,lj=texture2D(uN,vWP.xz*.83+.4).g;float lb=smoothstep(.60,.66,lk)*smoothstep(.02,.22,sp.b+.06)*uJa.y*(1.-smoothstep(25.,45.,ds));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.42,.11,.02),vec3(.5,.3,.03),smoothstep(.4,.6,lj)),lb*.9);}AOm=(1.-.42*smoothstep(.1,.7,sp.b))*mix(1.,.4+.6*smoothstep(0.,.5,T.b),fd);PR=dot(gW,vec4(.96,.88,.8,.9));
    float hs=vWP.y<55.?0.:smoothstep(78.,112.,vWP.y+30.*(textureGrad(uN,vWP.xz*.02,gx*.04,gy*.04).r-.5));SN=max(uSnow*smoothstep(.45,.75,WN.y),hs*smoothstep(.5,.78,WN.y))*step(.2,vWP.y);SN*=smoothstep(-.1,.35,SN*1.3-T.b*.35);float wm=winM(vWP.xz);if(wm>0.){vec2 sd=texture2D(uN,vWP.xz*.027+vec2(vWP.x*.012,0.)).rg*1.4+texture2D(uN,vWP.xz*.11).gb*.6-1.;nx+=sd*wm*1.5;AOm*=1.-wm*.16;float gz=texture2D(uN,vWP.xz*2.7+V.xz*.6).r;if(ds<26.&&gz>.79)PR=.18;SN=max(SN,wm*smoothstep(.42,.62,WN.y));if(ds<90.){vec2 wq=wSQ(vWP.xz);float pc=abs(wq.y-pisM(wq.x)),pm=(1.-smoothstep(12.,14.5,pc))*step(6.,wq.x)*step(wq.x,300.)*(1.-smoothstep(20.,90.,ds));float ri=sin(wq.y*84.),tr=texture2D(uN,vec2(wq.x*.009,wq.y*.16)).r;nx+=vec2(.6207,.78406)*ri*.22*pm*(1.-smoothstep(3.,11.,ds))*step(.35,tr)*4.;AOm*=1.-pm*(.1+.12*smoothstep(.45,.7,tr));}}
    float pu=uWet<.01?0.:pudd(vWP.xz)*smoothstep(.93,.985,WN.y)*max(gW.w,gW.y*.5)*smoothstep(.62,.25,T.b)*(1.-SN);if(pu>0.){nx=mix(nx,ds<18.?ripl(vWP.xz,uT)*.12*uRain:vec2(0.),pu);PR=mix(PR,.05,pu);diffuseColor.rgb*=1.-.5*pu;}
    nx*=1.-SN*.75;vec3 WNN=normalize(WN+vec3(nx.x,0.,nx.y)*(1.-pu*.5));if(pu>.5)WNN=normalize(vec3(nx.x,1.,nx.y));` }), m = mT(); terrain.m2 = mT('sp.rg=vec2(0.);sp.b*=.3;');
  // Ein Netz für alles, aber nur die Kacheln (25 m) im Sichtfeld kommen in die Zeichenliste
  const W = N + 1, P = new Float32Array(W * W * 3), Q = new Float32Array(W * W * 3), full = [], S = 5; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const k = (j * W + i) * 3, n = nrm(i, j); P[k] = i * CELL - HALF; P[k + 1] = HG[j * W + i]; P[k + 2] = j * CELL - HALF; Q[k] = n.x; Q[k + 1] = n.y; Q[k + 2] = n.z; }
  for (let cj = 0; cj < N; cj += S) for (let ci = 0; ci < N; ci += S) { const I = []; let a = 1e9, b = -1e9; for (let j = 0; j <= S; j++) for (let i = 0; i <= S; i++) { const k = (cj + j) * W + ci + i, h = HG[k]; a = Math.min(a, h); b = Math.max(b, h); if (i < S && j < S) I.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); } full.push(...I); CU.tiles.push({ x: (ci + S / 2) * CELL - HALF, z: (cj + S / 2) * CELL - HALF, y: (a + b) / 2, top: b + 1, r: Math.hypot(18, (b - a) / 2), I: new Uint32Array(I) }); }
  const pa = new THREE.BufferAttribute(P, 3), qa = new THREE.BufferAttribute(Q, 3), mk = ix => { const g = new THREE.BufferGeometry(); g.setAttribute('position', pa); g.setAttribute('normal', qa); g.setIndex(ix); const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.frustumCulled = false; o.renderOrder = 3; scene.add(o); return o; };
  CU.ground = mk(new THREE.BufferAttribute(new Uint32Array(full.length), 1).setUsage(THREE.DynamicDrawUsage)); CU.groundAll = mk(new THREE.BufferAttribute(new Uint32Array(full), 1)); CU.groundAll.visible = false;
  // ferne Bergkette
  { const P = [], I = [], K = 180; for (let i = 0; i <= K; i++) { const a = i / K * PI * 2, x = Math.cos(a), z = Math.sin(a), h = (210 + 300 * Math.abs(fbm(x * 4 + 9, z * 4 + 9, 5)) + 90 * vn(x * 14, z * 14)) * (1 - 1.12 * KW(Math.atan2(z, x))) ; P.push(x * 1050, -20, z * 1050, x * 1500, h, z * 1500); if (i < K) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const bm = pbr({ color: 0x51604f, roughness: .95, side: THREE.DoubleSide }, { key: 'fernb', def: { LITE: '', NOSPEC: '' }, sn: '0.', fp: 'uniform sampler2D uN;', fc: 'vec4 a=texture2D(uN,vWP.xz*.0023+vWP.y*.0011),b=texture2D(uN,vec2(atan(vWP.z,vWP.x)*14.,vWP.y*.006));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.7,.95,.5),uJa.y*.6);float sh=smoothstep(105.,235.,vWP.y+uJa.z*125.+(a.r-.5)*190.+(b.g-.5)*130.);diffuseColor.rgb=mix(diffuseColor.rgb*(.7+.6*b.b),vec3(.82,.87,.94)*(.82+.3*a.b),sh*.92);' }); { const P2 = [], I2 = [], E = []; for (let i = -750; i < 750; i += 25) E.push([i, -749.9]); for (let i = -750; i < 750; i += 25) E.push([749.9, i]); for (let i = 750; i > -750; i -= 25) E.push([i, 749.9]); for (let i = 750; i > -750; i -= 25) E.push([-749.9, i]); E.push(E[0]); E.forEach(([x, z], i) => { const h = hAt(x, z), k = 1180 / Math.hypot(x, z), m = KW(Math.atan2(z, x)) > .05 && x > 0; P2.push(x, m ? -30 : h - .4, z, x * k, m ? -40 : Math.max(20, h * .55), z * k); if (i < E.length - 1) { const q = i * 2; I2.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }); const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); g2.setIndex(I2); g2.computeVertexNormals(); { const n = g2.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); } for (let q = 0; q < 240; q += 20) scene.add(new THREE.Mesh(sub(g2, I2.slice(q * 6, (q + 20) * 6)), bm)); }
  for (let q = 0; q < K; q += 15) scene.add(new THREE.Mesh(sub(g, I.slice(q * 6, (q + 15) * 6)), bm)).children.at(-1).renderOrder = 4; }
}
// Teilstück einer Geometrie als eigenes Objekt, damit es einzeln wegfallen kann
function sub(g, I) { const u = new Map(), J = I.map(i => { if (!u.has(i)) u.set(i, u.size); return u.get(i); }), o = new THREE.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], z = a.itemSize, b = new Float32Array(u.size * z); for (const [i, j] of u) for (let c = 0; c < z; c++) b[j * z + c] = a.array[i * z + c]; o.setAttribute(k, new THREE.BufferAttribute(b, z)); } o.setIndex(J); return o; }
function roadMesh() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#4b4b4a'; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 9000; i++) { const v = 50 + rnd() * 60 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(rnd() * 256, rnd() * 512, 2, 2); }
  g.fillStyle = '#0002'; g.fillRect(52, 0, 32, 512); g.fillRect(172, 0, 32, 512); g.fillStyle = '#d9d6c9'; g.fillRect(124, 0, 7, 250); g.fillRect(12, 0, 6, 512); g.fillRect(238, 0, 6, 512);
  g.strokeStyle = '#2e2e2e99'; for (let i = 0; i < 5; i++) { g.beginPath(); let x = rnd() * 256, y = rnd() * 400; g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo(x += rr(-14, 14), y += 18); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  const m = pbr({ map: t, side: THREE.DoubleSide }, { spur: 1, key: 'road', tex: ['asphalt'], wet: '1.', sn: '(.55+.35*texture2D(uN,vWP.xz*.05).r)', fp: 'uniform sampler2D uN;uniform float uRain;uniform vec4 uTun;' + PUD, fn: 'normal=normalize((viewMatrix*vec4(normalize(vec3(WX.x,1.,WX.y)),0.)).xyz);', fc: `vec4 A=texture2D(t_asphalt,vWP.xz*1.3);vec2 WX=(A.rg*2.-1.)*.8+normalize(vWN).xz;diffuseColor.rgb*=.55+.75*A.a;PR=.86-.1*A.b;AOm=.6+.4*A.b;float pu=uWet<.01?0.:pudd(vWP.xz)*(1.-SN);WX=mix(WX,ripl(vWP.xz,uT)*.12*uRain*step(length(vViewPosition),18.),pu);PR=mix(PR,.05,pu);diffuseColor.rgb*=1.-.45*pu;{vec2 q=uTun.zw-uTun.xy;float l=dot(q,q),s=dot(vWP.xz-uTun.xy,q)/l,e=length(vWP.xz-uTun.xy-q*s);float in1=smoothstep(-.02,.06,s)*smoothstep(1.02,.94,s)*step(e,16.);AOm*=1.-.86*in1;totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.72,.42)*.3*in1;}` });
  roads.forEach((r, ri) => {
    const P = [], uv = [], I = [], L = r.P.length; for (let i = 0; i < L; i++) {
      const p = r.P[i], a = r.P[i ? i - 1 : (r.closed ? L - 2 : 0)], b = r.P[i < L - 1 ? i + 1 : (r.closed ? 1 : L - 1)], tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1; p.t = [tx / l, tz / l];
      for (const s of [-1, 1]) { P.push(p.x - tz / l * 3.5 * s, p.y + (ri ? .03 : .05), p.z + tx / l * 3.5 * s); uv.push(s > 0 ? 1 : 0, i * 3 / 9); }
      if (i < L - 1) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { for (let k = 0; k < I.length; k += 3)[I[k], I[k + 1]] = [I[k + 1], I[k]]; g.setIndex(I); g.computeVertexNormals(); }
    for (let q = 0; q < I.length; q += 150) { const o = new THREE.Mesh(sub(g, I.slice(q, q + 150)), m); o.receiveShadow = true; o.renderOrder = 2; scene.add(o); }
  });
}

/* ---------- Gras und Blumen ---------- */
let grass, flowers;
// Farbe und Größe je Büschel, einmal auf der CPU berechnet statt mehrfach pro Eckpunkt auf der Grafikkarte
function halm(M, i, x, z, fl, out) {
  const h = hAt(x, z), sr = karte(0, x, z), sg = karte(1, x, z), sb = karte(2, x, z), nn = fl ? rausch(2, x * .013, z * .013) : rausch(1, x * .013, z * .013);
  let k = (1 - sstep(.12, .4, sr)) * (1 - sstep(.1, .3, sg)) * (1 - .8 * sstep(.15, .55, sb)) * sstep(.9, 1.8, h) * (1 - sstep(.05, .5, winterM(x, z))) * (Math.abs(x - GAL.x) < 13.2 && Math.abs(z - GAL.z) < 9.2 ? 0 : 1); k *= fl ? (nn + M[i + 3] * .06 >= .53 && sb <= .3 ? 1 : 0) : .45 + nn; out[0] = h; out[1] = k * M[i + 2]; if (k < .05) return;
  const a0 = rausch(0, x * .0061, z * .0061), a1 = rausch(1, x * .0061, z * .0061), b0 = rausch(0, x * .047, z * .047), b1 = rausch(1, x * .047, z * .047), b2 = rausch(2, x * .047, z * .047), b3 = rausch(3, x * .047, z * .047), c1 = rausch(1, x * .31, z * .31), c3 = rausch(3, x * .31, z * .31);
  const t = sstep(.3, .7, a0), d = sstep(.52, .75, a1) * .55, L = (.72 + .56 * b0) * (.8 + .4 * c1), f = sstep(.12, .62, sb) * .94, q = sstep(.45, .62, b2), sa = 1 - sstep(.35, 1.5, h + (b0 - .5) * 1.4), pa = sstep(.3, .62, sr + (c3 - .5) * .55 + (b3 - .5) * .3), V = .8 + .4 * M[i];
  const G0 = [.062, .108, .024], G1 = [.128, .158, .04], G2 = [.19, .172, .068], F0 = [.105, .072, .038], F1 = [.075, .092, .032], S = [.3, .255, .165], P0 = [.19, .145, .095], P1 = [.29, .235, .16]; for (let c = 0; c < 3; c++) { let g = lerp(G0[c], G1[c], t); g = lerp(g, G2[c], d) * L; g = lerp(g, lerp(F0[c], F1[c], q), f); g = lerp(g, S[c], sa); g = lerp(g, lerp(P0[c], P1[c], b2), pa); out[2 + c] = g * V; }
}
function plants(nG) {
  const mkM = fl => pbr({ side: THREE.DoubleSide }, { def: { LITE: '', NOSPEC: '' }, key: 'gr' + fl, soft: 1, sn: '0.', wet: '.5', vnor: 'vec3 objectNormal=normalize(vec3((fract(aR.a*7.3)-.5)*.5,1.,(fract(aR.a*13.7)-.5)*.5));',
    vp: `attribute vec4 aO,aR;${fl ? 'attribute vec3 aC;' : ''}varying vec4 vC;`, vbeg: `
      vec2 w=aO.xz,aw=w-uCam.xz,bw=w-uBie.xz;float l=length(aw),k=aO.w*${fl ? '(1.+.3*uJa.x)*(1.-uJa.y*step(.22,fract(aR.a*31.)))*(1.-uJa.z)*' : ''}(1.-smoothstep(${fl ? '38.5,55.' : '23.8,34.'},l)),ro=aR.a*6.28;
      vec3 transformed=position*k*(1.-.45*uSnow);float cs=cos(ro),sn=sin(ro);transformed.xz=mat2(cs,sn,-sn,cs)*transformed.xz;
      float bend=position.y*position.y*k*(.4+.6*uWind);transformed.x+=bend*(.55*sin(uT*1.7+w.x*.22+w.y*.13)+.25*sin(uT*4.1+aR.a*20.));transformed.z+=bend*.3*sin(uT*1.3+w.y*.2);
      float bl=length(bw),tr=(1.-smoothstep(.2,.95,bl))*(1.-smoothstep(.5,1.4,abs(aO.y-uBie.y)));transformed.xz+=bw/(bl+.03)*position.y*tr*.95;transformed.y*=1.-.62*tr;transformed+=vec3(w.x,aO.y-.03,w.y);
      vC.a=clamp(position.y*2.4,0.,1.);vec3 gc=aR.rgb*.4;gc=mix(gc,gc*vec3(.98,1.32,.72),uJa.x);{float gl=dot(gc,vec3(.3,.6,.1));gc=mix(gc,gl*vec3(1.9,1.25,.4),uJa.y*.6);gc=mix(gc,gl*vec3(1.6,1.25,.65),uJa.z*.75);}vC.rgb=mix(gc*.5,gc*1.7+vec3(.012,.022,.002),vC.a);
      ${fl ? 'vC.rgb=mix(vec3(.06,.11,.03),aC,step(.01,aC.r+aC.b));' : ''}vC.rgb=mix(vC.rgb,vec3(.8,.85,.9),uSnow*.75*clamp(position.y*3.,0.,1.));`,
    fp: 'varying vec4 vC;', fc: 'diffuseColor.rgb=vC.rgb;SSS=.42*vC.a;PR=.82;AOm=.35+.65*vC.a;' });
  const inst = (P, C, n, m, par) => { let g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (C) g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g = weld(g); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    g.setAttribute('aO', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(new Uint8Array(n * 4), 4, true).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; par.add(o); return o; };
  const saat = (n, sc) => { const O = new Float32Array(n * 4); for (let i = 0; i < n; i++) O.set([rnd(), rnd(), rr(...sc), rnd()], i * 4); return { M: O, c: new Float32Array(n * 5), w: new Int32Array(n).fill(1e9) }; };
  const P = [], bl = (x, z, b, w, h, lx, lz) => { const c = Math.cos(b) * w, s = Math.sin(b) * w, p = (f, k) => [x + lx * f * f + c * k * (1 - f * .85), h * f * (1 - .12 * f), z + lz * f * f + s * k * (1 - f * .85)], a = p(0, -1), d = p(0, 1), e = p(.5, -1), f = p(.5, 1), t = p(1, 0); P.push(...a, ...d, ...f, ...a, ...f, ...e, ...e, ...f, ...t); };
  for (let i = 0; i < 9; i++) { const a = rr(0, 6.28), d = rr(0, .3), h = rr(.2, .5), q = rr(0, 6.28), l = h * rr(.2, .55); bl(Math.cos(a) * d, Math.sin(a) * d, rr(0, 6.28), rr(.009, .016), h, Math.cos(q) * l, Math.sin(q) * l); }
  const nah = P.slice(); P.length = 0; for (let i = 0; i < 7; i++) { const a = rr(0, 6.28), d = rr(0, .34), h = rr(.24, .5), q = rr(0, 6.28), l = h * rr(.2, .5), b = rr(0, 6.28), w = rr(.018, .026), x = Math.cos(a) * d, z = Math.sin(a) * d; P.push(x - Math.cos(b) * w, 0, z - Math.sin(b) * w, x + Math.cos(b) * w, 0, z + Math.sin(b) * w, x + Math.cos(q) * l, h * .9, z + Math.sin(q) * l); }
  grass = new THREE.Group(); scene.add(grass); { const m = mkM(0); inst(nah, null, 4000, m, grass); inst(P, null, 16000, m, grass); } grass.userData = { ...saat(nG, [.7, 1.5]), v: true };
  flowers = new THREE.Group(); scene.add(flowers);
  for (const col of [[.9, .88, .8], [.75, .12, .08], [.28, .2, .72], [.95, .68, .04]]) {
    const Q = [], C = []; for (let f = 0; f < 3; f++) { const x = rr(-.25, .25), z = rr(-.25, .25), h = rr(.3, .5); Q.push(x - .01, 0, z, x + .01, 0, z, x, h, z); C.push(0, 0, 0, 0, 0, 0, 0, 0, 0); for (let p = 0; p < 6; p++) { const a = p / 6 * 6.28, b = a + .9; Q.push(x, h, z, x + Math.cos(a) * .055, h + .025, z + Math.sin(a) * .055, x + Math.cos(b) * .055, h + .025, z + Math.sin(b) * .055); C.push(...(p % 1 ? col : [.8, .55, .05]), ...col, ...col); } }
    const o = inst(Q, C, 700, mkM(1), flowers); o.userData = saat(700, [.8, 1.3]);
  }
}

/* ---------- Gebäude und Dinge ---------- */
const gable = (() => { const g = new THREE.BufferGeometry(), v = [[-.5, 0, .5], [.5, 0, .5], [0, 1, .5], [-.5, 0, -.5], [.5, 0, -.5], [0, 1, -.5]], f = [0, 1, 2, 4, 3, 5, 1, 4, 5, 1, 5, 2, 3, 0, 2, 3, 2, 5], P = []; f.forEach(i => P.push(...v[i])); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; })();
const wins = [];
function house(w, d, h, wall, roof, timber, gr = -.45) {
  const G = new THREE.Group(), rh = w * .55, p = [part(box, 0x77746b, [0, -.8, 0], [0, 0, 0], [w + .3, 2.4, d + .3]), part(box, wall, [0, h / 2, 0], [0, 0, 0], [w, h, d]), part(gable, wall, [0, h, 0], [0, 0, 0], [w, rh, d])], W = [], KL = [];
  const a = Math.atan2(rh, w / 2), L = Math.hypot(rh, w / 2) + .7;
  for (const s of [-1, 1]) p.push(part(box, roof, [s * (w / 4 + .16), h + rh / 2 - .1, 0], [0, 0, -s * a], [L, .2, d + 1]));
  p.push(part(box, 0x8a4a38, [w * .22, h + rh * .85, -d * .2], [0, 0, 0], [.7, 1.9, .7]), part(box, 0xefece0, [0, 1.5, d / 2 + .02], [0, 0, 0], [1.3, 2.24, .1]), part(box, [0x7b2f22, 0x3d5a45, 0x4a3120][Math.round(w * 10) % 3], [0, 1.45, d / 2 + .05], [0, 0, 0], [1.06, 2.1, .12]), part(box, 0x141c20, [0, 2.05, d / 2 + .1], [0, 0, 0], [.6, .5, .05], 6), part(box, 0x4b3322, [0, 1.15, d / 2 + .115], [0, 0, 0], [.7, .06, .03]), part(sph, 0xd8b23c, [.4, 1.4, d / 2 + .16], [0, 0, 0], [.045, .045, .045]),
    part(box, roof, [0, 2.82, d / 2 + .55], [.42, 0, 0], [2.1, .09, 1.3]), ...[-.85, .85].map(q => part(box, 0x4b3322, [q, 2.5, d / 2 + .45], [-.75, 0, 0], [.09, .09, 1.05])), part(box, 0x2c332f, [.95, 2.15, d / 2 + .12], [0, 0, 0], [.14, .26, .16]));
  const T = treppe(p, d / 2 + .15, .4, gr);
  const win = (x, y, z, r) => { if (y < 2) { y = 1.95; if (r === 0) { p.push(part(box, 0x5b422d, [x, y - .72, z + .16], [0, 0, 0], [1.15, .2, .24])); for (let q = 0; q < 6; q++) KL.push(part(ico, [0xd8432e, 0x3f6b2c, 0xf2efe4, 0x3f6b2c, 0xe9b52a, 0x3f6b2c][q], [x - .46 + q * .185, y - .56, z + .17], [0, q, 0], [.1, .1, .1], 0)); } } W.push(part(box, 0xffffff, [x, y, z], [0, r, 0], [.85, 1.05, .1])); p.push(part(box, 0xefece0, [x, y, z], [0, r, 0], [1.05, 1.25, .06])); const c = Math.cos(r), s = Math.sin(r); for (const k of [-.78, .78]) p.push(part(box, timber ? 0x7b2f22 : 0x3d5a45, [x + c * k, y, z - s * k], [0, r, 0], [.45, 1.2, .1])); };
  for (const s of [-1, 1]) win(s * w * .31, 1.55, d / 2 + .03, 0), win(s * w * .27, 1.55, -d / 2 - .03, PI);
  win(0, h + rh * .3, d / 2 + .03, 0); for (const s of [-1, 1]) for (const k of [-.25, .25]) win(s * (w / 2 + .03), 1.55, d * k, s * PI / 2);
  if (h > 4) for (const s of [-1, 1]) for (const k of [-.3, .3]) win(s * (w / 2 + .03), 3.9, d * k, s * PI / 2);
  if (timber) for (let i = -2; i <= 2; i++) { p.push(part(box, 0x4b3322, [i * w / 4.1, h / 2, d / 2 + .02], [0, 0, 0], [.17, h, .08])); if (i < 2) p.push(part(box, 0x4b3322, [(i + .5) * w / 4.1, h - .7, d / 2 + .02], [0, 0, .7], [.13, 1.6, .07])); }
  if (timber) p.push(part(box, 0x4b3322, [0, h, d / 2 + .02], [0, 0, 0], [w, .2, .1]));
  G.add(mesh(merge(p)), mesh(merge(W), matWin, false)); if (KL.length) G.add(mesh(merge(KL), matStd, false)), G.children.at(-1).userData.nah = 65; G.userData.T = T; return G;
}
let mill, balloon, glow;
const benches = [], lamps = [];
function buildings() {
  const R = roads[0], walls = [0xe9e2cf, 0xd9c7a1, 0xefeadf, 0xc9d1c4, 0xe3c9b4], roofs = [0x8b3f2c, 0x6e3527, 0x4b4744, 0x94492f]; let last = -99, side = 1, k = 0;
  R.P.forEach((p, i) => {
    if (i >= R.P.length - 1) return; const d = Math.hypot(p.x - 70, p.z + 62); if (d > 135 || (i - last) * 3 < 13) return; last = i; side *= -1;
    const nx = -p.t[1] * side, nz = p.t[0] * side, x = p.x + nx * 15.5, z = p.z + nz * 15.5; if (imStadt(x, z, 13) || Math.hypot(x - 63, z + 34) < 13 || roadD(x, z) < 12 || pathD(x, z) < 6 || Math.hypot(x - 118, z + 14) < 24) return;
    const w = rr(7, 9), D = rr(8.5, 11.5), h = k % 3 == 1 ? 5.4 : 3.1, a = Math.atan2(-nx, -nz); anwesen(x, z, a, w, D, h, walls[k % 5], roofs[k % 4], k % 2 == 0, k); clearings.push([x, z, 11]); k++;
    if (k % 2) { const lx = p.x - nx * 5.2, lz = p.z - nz * 5.2; lamps.push([lx, lz]); place(mesh(merge([part(cyl(.05, .09, 4.6, 6), 0x2c332f, [0, 2.3, 0]), part(cyl(.3, .12, .35, 6), 0x2c332f, [0, 4.75, 0])])), lx, lz); const b = place(mesh(new THREE.SphereGeometry(.17, 8, 6), matWin, false), lx, lz); b.position.y += 4.5; addC(lx, lz, .25); }
  });
  // Kirche
  { const p = [part(box, 0x8a867b, [0, -1, 0], [0, 0, 0], [9, 3, 17]), part(box, 0xf0ebdd, [0, 3.2, 0], [0, 0, 0], [8.4, 6.4, 16]), part(gable, 0xf0ebdd, [0, 6.4, 0], [0, 0, 0], [8.4, 5, 16]), part(box, 0xf0ebdd, [0, 6.5, 10], [0, 0, 0], [5, 14, 5]), part(new THREE.ConeGeometry(3.7, 10, 4), 0x3f5a55, [0, 18.4, 10], [0, PI / 4, 0]), part(box, 0x4a3120, [0, 1.3, 12.52], [0, 0, 0], [1.7, 2.8, .1]), part(cyl(1.15, 1.15, .1, 20), 0x23282a, [0, 11.4, 12.52], [PI / 2, 0, 0]), part(cyl(1, 1, .1, 20), 0xf4f1e6, [0, 11.4, 12.56], [PI / 2, 0, 0]), part(box, 0x222222, [.02, 11.7, 12.63], [0, 0, 0], [.09, .75, .04]), part(box, 0x222222, [.25, 11.4, 12.63], [0, 0, 0], [.55, .09, .04]), part(box, 0xd8b23c, [0, 24, 10], [0, 0, 0], [.12, 1.7, .12]), part(box, 0xd8b23c, [0, 24.2, 10], [0, 0, 0], [.9, .12, .12])], W = [];
    for (const s of [-1, 1]) { p.push(part(box, 0x7d3a29, [s * 2.45, 8.85, -.2], [0, 0, -s * .872], [7.2, .2, 17])); for (const z of [-5.5, -1.8, 1.9, 5.4]) W.push(part(box, 0xffffff, [s * 4.22, 3.6, z], [0, 0, 0], [.1, 3, 1])); W.push(part(box, 0xffffff, [s * .55, 9, 12.52], [0, 0, 0], [.5, 1.5, .08])); }
    eben(118, -14, 15, 26, hAt(118, -14)); const T = treppe(p, 12.5, .1, -.6, 2.8); const o = new THREE.Group(); o.add(mesh(merge(p)), mesh(merge(W), matWin, false)); place(o, 118, -14, -2.3, .6); stufen(T, 118, -14, -2.3, o.position.y); { const A = lok(118, -14, -2.3, 0, T.e); let b = null, m = 1e9; for (const r of roads[0].P) { const q = Math.hypot(r.x - A[0], r.z - A[1]); if (q < m) { m = q; b = r; } } const f = Math.max(0, 1 - 5.4 / m); wegDazu([A, lok(118, -14, -2.3, 1, T.e + 5), [lerp(A[0], b.x, f), lerp(A[1], b.z, f)]], 1.9, 0, 'weg'); } addR(118, -14, 4.6, 8.4, -2.3); addR(118 + Math.sin(-2.3) * 10, -14 + Math.cos(-2.3) * 10, 2.9, 2.9, -2.3); clearings.push([118, -14, 20]); }
  // Windmühle
  { let mT; const o = new THREE.Group(); o.add(mesh(merge([part(cyl(2.3, 3.7, 10.5, 12), 0xf0eadb, [0, 4.6, 0]), part(cyl(3.75, 3.9, 1.6, 12), 0x7b776c, [0, 0, 0]), part(new THREE.ConeGeometry(2.9, 2.9, 12), 0x5b3a28, [0, 11.2, 0]), part(box, 0x4a3120, [0, 1.7, 3.35], [-.13, 0, 0], [1.2, 2.3, .3]), ...(() => { const q = []; mT = treppe(q, 3.45, .5, -.5); return q; })(), part(cyl(.17, .17, 1.6, 6), 0x3a2a1e, [0, 9.6, 2.9], [PI / 2, 0, 0])])));
    const W = []; for (const [y, z] of [[5, 2.97], [7.6, 2.66]]) W.push(part(box, 0xffffff, [0, y, z], [-.13, 0, 0], [.8, 1, .12])); o.add(mesh(merge(W), matWin, false));
    const b = []; for (let i = 0; i < 4; i++) { const a = i * PI / 2, c = Math.cos(a), s = Math.sin(a), at = (x, y) => [c * x - s * y, s * x + c * y, 0]; b.push(part(box, 0x5b422d, at(0, 3.6), [0, 0, a], [.18, 7.2, .14]), part(box, 0xf3eedf, at(.72, 4.3), [0, .12, a], [1.15, 5.2, .04])); for (let k = 0; k < 7; k++) b.push(part(box, 0x5b422d, at(.65, 1.7 + k * .87), [0, 0, a], [1.35, .06, .09])); }
    mill = mesh(merge(b)); mill.position.set(0, 9.6, 3.75); o.add(mill); place(o, 152, 120, .35, .5); addC(152, 120, 3.5); stufen(mT, 152, 120, .35, o.position.y); wegDazu([lok(152, 120, .35, 0, mT.e), lok(152, 120, .35, -2, mT.e + 5), [146.5, 139]], 1.7, 0, 'weg'); }
  // Aussichtsturm
  { const p = [], H = 17, w = 0x6b4f35; for (const x of [-1, 1]) for (const z of [-1, 1]) p.push(part(cyl(.17, .2, H + 2, 6), w, [x * 1.9, H / 2 - 1, z * 1.9]));
    for (let y = 1; y < H - 2; y += 4) for (let s = 0; s < 4; s++) { const a = s * PI / 2; p.push(part(box, 0x7d5e40, [Math.sin(a) * 1.9, y + 2, Math.cos(a) * 1.9], [0, a, .81], [5.4, .13, .1]), part(box, w, [Math.sin(a) * 1.9, y + 4, Math.cos(a) * 1.9], [0, a, 0], [3.9, .16, .12]), part(box, 0x8f6d4b, [Math.sin(a) * 1.2, y + 2, Math.cos(a) * 1.2], [0, a, s % 2 ? .4 : -.4], [2.6, .1, .7])); }
    p.push(part(box, 0x8f6d4b, [0, H - .12, 0], [0, 0, 0], [5, .24, 5])); for (let s = 0; s < 4; s++) { const a = s * PI / 2; for (const y of [.5, 1.05]) p.push(part(box, w, [Math.sin(a) * 2.4, H + y, Math.cos(a) * 2.4], [0, a, 0], [4.9, .1, .09])); for (const k of [-2.4, 0, 2.4]) p.push(part(box, w, [Math.sin(a) * 2.4 + Math.cos(a) * k, H + .5, Math.cos(a) * 2.4 - Math.sin(a) * k], [0, 0, 0], [.1, 1.1, .1])); }
    for (const x of [-1, 1]) for (const z of [-1, 1]) p.push(part(box, w, [x * 2.3, H + 1.5, z * 2.3], [0, 0, 0], [.15, 3, .15])); p.push(part(new THREE.ConeGeometry(4.3, 1.7, 4), 0x4e3a2a, [0, H + 3.8, 0], [0, PI / 4, 0]));
    const o = place(mesh(merge(p)), 262, 96); for (const x of [-1.9, 1.9]) for (const z of [-1.9, 1.9]) addC(262 + x, 96 + z, .3); o.userData.top = o.position.y + H; TOWER.y = o.position.y + H; }
  // Steg
  { const a = Math.atan2(-LAKE.x, -LAKE.z), dx = Math.sin(a), dz = Math.cos(a); let s = 128; while (hAt(LAKE.x + dx * s, LAKE.z + dz * s) > .9 && s > 60) s -= .5; s += 1; const e = s - 27, p = [], cx = LAKE.x + dx * (s + e) / 2, cz = LAKE.z + dz * (s + e) / 2;
    for (let i = 0; i < 90; i++) p.push(part(box, [0x8a7459, 0x7d694f, 0x94805f][i % 3], [0, 0, -13.35 + i * .3], [0, 0, 0], [2.2, .09, .27])); for (let i = 0; i < 9; i++) for (const x of [-1.05, 1.05]) p.push(part(cyl(.1, .1, i % 2 ? 4 : 5, 6), 0x55432f, [x, i % 2 ? -1.95 : -1.5, -13.2 + i * 3.3]));
    const o = mesh(merge(p)); o.position.set(cx, .95, cz); o.rotation.y = a; scene.add(o); plats.push({ x: cx, z: cz, hw: 1.2, hd: 13.7, c: Math.cos(a), s: Math.sin(a), y: 1.0 }); PIER.set(cx, 1, cz);
    const b = mesh(merge([part(new THREE.SphereGeometry(1, 14, 8, 0, 6.3, PI / 2, PI / 2), 0x7c3b2b, [0, .45, 0], [0, 0, 0], [.75, .62, 2.1]), part(box, 0xa38660, [0, .32, .4], [0, 0, 0], [1.3, .06, .32]), part(box, 0xa38660, [0, .32, -.8], [0, 0, 0], [1.1, .06, .32])]), uber({ side: THREE.DoubleSide }, 'ubd')); b.position.set(cx + Math.cos(a) * 2.5 - dx * 7, 0, cz - Math.sin(a) * 2.5 - dz * 7); b.rotation.y = a + .12; scene.add(b); boat = b; }
  // Steinkreis
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, x = 62 + Math.cos(a) * 8, z = -262 + Math.sin(a) * 8, h = rr(2.2, 3.6), g = rockG(14, (x, y, z) => 1 + .22 * vn(x * 2 + i * 9, y * 2 + z) + .07 * vn(x * 6 + i, y * 6 + z * 5)); const o = place(mesh(merge([part(g, 0x85857a, [0, h * .4, 0], [rr(-.1, .1), 0, rr(-.1, .1)], [.85, h * .72, .5])])), x, z, -a + PI / 2); addC(x, z, .9); }
  // Waldhütte
  { eben(-452, -142, 7, 14, hAt(-452, -142)); const o = house(6.5, 7.5, 3, 0x7a5a3d, 0x3f4a35, false); place(o, -452, -142, .5, .15); addR(-452, -142, 3.6, 4.1, .5); stufen(o.userData.T, -452, -142, .5, o.position.y); wegDazu([lok(-452, -142, .5, 0, o.userData.T.e), lok(-452, -142, .5, .8, 9), [-455, -129]], 1.5, .4, 'weg'); }
  rast(-232, -186); rast(352, -76); rast(-66, 214);
  // Bänke, Wegweiser, Zaun
  const bg = merge([...[-.17, 0, .17].map(z => part(box, 0x8c6b46, [0, .46, z], [0, 0, 0], [1.8, .05, .14])), ...[.68, .88].map(y => part(box, 0x8c6b46, [0, y, -.29], [-.15, 0, 0], [1.8, .15, .05])), ...[-.7, .7].flatMap(x => [part(box, 0x3b3f3a, [x, .22, 0], [0, 0, 0], [.08, .46, .45]), part(box, 0x3b3f3a, [x, .65, -.26], [-.15, 0, 0], [.08, .6, .06])])]);
  for (const [x, z, a] of [[-10, 14, 2.6], [-73, 44, -.95], [150, 146, 0], [-24, 440, .3], [259, 109, .2], [-34, 90, -1.8], [-300, 130, 1.5]]) { place(mesh(bg), x, z, a); addC(x, z, .8, 0); }
  const sg = merge([part(cyl(.06, .06, 2.7, 6), 0xb9b6aa, [0, 1.3, 0]), ...[[2.45, .3], [2.17, 2.2], [1.89, -1.1]].flatMap(([y, a]) => [part(box, 0xffcf1a, [Math.cos(a) * .5, y, -Math.sin(a) * .5], [0, a, 0], [.9, .22, .035]), part(cyl(.156, .156, .035, 3), 0xffcf1a, [Math.cos(a) * 1.0, y, -Math.sin(a) * 1.0], [PI / 2, 0, a ? 0 : 0], [.01, .01, .01]), part(box, 0x22241c, [Math.cos(a) * .47, y + .02, -Math.sin(a) * .47], [0, a, 0], [.6, .055, .042])])]);
  for (const [x, z] of [[3, -4], [141, 126], [-24, -76], [59, -246], [-84, 59], [-378, 56], [166, 285]]) { place(mesh(sg), x, z, rr(0, 6)); addC(x, z, .15); }
  { const p = [], C = [], n = 40; for (let i = 0; i < n; i++) { const a = i / n * 6.283; C.push([70 + Math.cos(a) * 27, 136 + Math.sin(a) * 20]); } const put = []; C.forEach(([x, z], i) => { const y = hAt(x, z), [x2, z2] = C[(i + 1) % n], y2 = hAt(x2, z2), L = Math.hypot(x2 - x, z2 - z); put.push(part(cyl(.07, .08, 1.5, 5), 0x7b684e, [x, y + .5, z])); for (const h of [.45, .95]) { const m = new THREE.Matrix4().lookAt(new V3(x, y, z), new V3(x2, y2, z2), new V3(0, 1, 0)).setPosition((x + x2) / 2, (y + y2) / 2 + h, (z + z2) / 2).scale(new V3(.05, .1, Math.hypot(L, y2 - y))); put.push({ g: box, col: 0x8d7a5e, m }); } addC(x, z, .35, 0); addC((x + x2) / 2, (z + z2) / 2, .35, 0); addC(lerp(x, x2, .25), lerp(z, z2, .25), .3, 0); addC(lerp(x, x2, .75), lerp(z, z2, .75), .3, 0); }); scene.add(mesh(merge(put))); }
  // Heuballen
  for (let i = 0; i < 7; i++) { const x = 10 + rr(-14, 26), z = 66 + rr(-14, 14); const o = place(mesh(merge([part(cyl(.75, .75, 1.3, 16), 0xc9a653, [0, .7, 0], [PI / 2, 0, 0]), part(cyl(.55, .55, 1.32, 16), 0xb08e42, [0, .7, 0], [PI / 2, 0, 0])])), x, z, rr(0, 3)); addC(x, z, .9, 0); }
  // Felsen
  const rf = o => (x, y, z) => (1 + .34 * vn(x * 1.7 + o, y * 1.6 + z * 2.1) + .13 * vn(x * 4.4, y * 4 + z * 5 + o)) * (1 - .22 * Math.abs(y)), rs = [mk2(6, 3, 60), mk2(2, 8, 420)];
  function mk2(d, o, n) { const m = new THREE.InstancedMesh(merge([part(rockG(d, rf(o)), 0x8b8a80)]), matStd, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); const R = { o: m, L: [] }; CU.rocks.push(R); return R; }
  const cn = [0, 0]; for (let t = 0; t < 6000 && (cn[0] < 60 || cn[1] < 420); t++) { const x = rr(-600, 600), z = rr(-600, 600); if (roadD(x, z) < 9 || strNahD(x, z) < 8 || imDek(x, z, 1.5) || x > 400 && hugelAn(x, z) || imStadt(x, z, 2) || Math.abs(x - GAL.x) < 14 && Math.abs(z - GAL.z) < 11 || pathD(x, z) < 2.5 || Math.hypot(x, z) < 12 || imGarten(x, z, 1.5)) continue; const h = hAt(x, z); if (h < -.5) continue; const w = cn[0] < 60 ? 0 : 1, s = w ? rr(.2, .75) : rr(.8, 2.5); if (cn[1] >= 420 && w) break; cn[w]++; rs[w].L.push({ x, y: h, z, s, m: new THREE.Matrix4().compose(new V3(x, h + s * .1, z), _q.setFromEuler(new THREE.Euler(rr(0, .4), rr(0, 6), 0)), new V3(s * rr(.8, 1.4), s, s)) }); if (s > .5) addC(x, z, s * .85); }
  // Heißluftballon
  { const pts = []; for (let i = 0; i <= 18; i++) { const t = i / 18; pts.push(new THREE.Vector2(Math.max(.02, Math.sin(Math.pow(t, .72) * PI) * 8.5 + (1 - t) * 1.3), t * 19)); } const g = new THREE.LatheGeometry(pts, 24).toNonIndexed(), c = [], P = g.attributes.position, col = [0xd9412b, 0xf6efdc, 0xffc21f, 0xf6efdc].map(v => new THREE.Color(v)); for (let i = 0; i < P.count; i += 3) { const a = Math.atan2((P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)), (P.getX(i) + P.getX(i + 1) + P.getX(i + 2))), k = col[Math.floor((a / 6.2832 + 1) * 12 + .001) % 4]; for (let j = 0; j < 3; j++) c.push(k.r, k.g, k.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    balloon = new THREE.Group(); balloon.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .55, emissive: 0x1a0803 })), mesh(merge([part(box, 0x7d552c, [0, -4, 0], [0, 0, 0], [1.9, 1.5, 1.9]), ...[-1, 1].flatMap(x => [-1, 1].map(z => part(cyl(.03, .03, 4, 4), 0x222222, [x * .95, -1.5, z * .95])))]))); scene.add(balloon); }
  // Lampenschein
  { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), G = g.createRadialGradient(32, 32, 0, 32, 32, 32); G.addColorStop(0, '#ffcf80'); G.addColorStop(.12, '#ff9a3c50'); G.addColorStop(.4, '#ff903012'); G.addColorStop(1, '#ff902000'); g.fillStyle = G; g.fillRect(0, 0, 64, 64); const P = lamps.map(([x, z]) => new V3(x, hAt(x, z) + 4.5, z)); glow = new THREE.Points(new THREE.BufferGeometry().setFromPoints(P), new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 5, opacity: .55, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); scene.add(glow); }
}
const TOWER = { x: 262, z: 96, y: 0 }, PIER = new V3(); let boat;

/* ---------- Wasser ---------- */
const water = {};
function lake() {
  water.rt = new THREE.WebGLRenderTarget(640, 640, { type: THREE.HalfFloatType });
  const m = water.m = new THREE.ShaderMaterial({ transparent: true, uniforms: { ...U, uR: { value: water.rt.texture }, uM: { value: new THREE.Matrix4() }, uSun: { value: new V3() }, uSC: { value: new THREE.Color() }, uDeep: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uFD: { value: 0 }, uHas: { value: 1 }, uMeer: { value: 0 } },
    vertexShader: 'varying vec3 vW;varying vec4 vR;uniform mat4 uM;uniform float uMeer,uT,uWind;void main(){vec4 w=modelMatrix*vec4(position,1.);if(uMeer>0.){float r=length(w.xz-cameraPosition.xz);w.y+=(sin(dot(w.xz,vec2(.11,.05))-uT*.9)*.5+sin(dot(w.xz,vec2(.05,-.13))-uT*1.15)*.35)*(.22+.3*uWind)*(1.-smoothstep(200.,500.,r))-.12;}vW=w.xyz;vR=uM*w;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vW;varying vec4 vR;uniform float uMeer,uRain,uWind,uEis;uniform sampler2D uR,uN,uH;uniform float uT,uFD,uHas;uniform vec3 uSun,uSC,uDeep,uFog;
    void main(){float h=texture2D(uH,((vW.xz+750.)/5.+.5)/301.).r;if(h>.15)discard;vec3 V=cameraPosition-vW;float d=length(V);V/=d;
    vec2 a=texture2D(uN,vW.xz*.035+uT*vec2(.008,.005)).rg-.5,b=texture2D(uN,vW.xz*.11-uT*vec2(.011,-.014)).ba-.5,c=texture2D(uN,vW.zx*.45+uT*.03).rg-.5;
    vec2 n=(a*.5+b*.35+c*.25)*(.35+.65*uWind)/(1.+d*.006);float schaum=0.;if(uMeer>0.){vec2 e=texture2D(uN,vW.xz*.009+uT*vec2(-.0035,.002)).rg-.5;n=n*1.5+e*(.8+uWind*.8)/(1.+d*.0016);float g=texture2D(uN,vW.xz*.06+uT*.012).r,q=sin(h*2.1+uT*.85+g*5.)*.5+.5;schaum=smoothstep(-3.4,-.1,h)*smoothstep(.62,.98,q)*.75+smoothstep(-.75,.05,h)*.8;schaum*=.35+.85*smoothstep(.35,.7,texture2D(uN,vW.xz*.31-uT*.02).g);vec2 w2=mat2(.8,.6,-.6,.8)*vW.xz;float g2=texture2D(uN,w2*.0171+uT*.006).g,g3=texture2D(uN,w2*.0031).r;schaum+=smoothstep(.60,.78,g*.42+g2*.42+g3*.3-.12+uWind*.07)*.5*smoothstep(-6.,-9.,h)*(1.-smoothstep(160.,520.,d));}if(uRain>.01&&d<30.){vec2 q=vW.xz*2.6,ce=floor(q),fq=fract(q)-.5;float hh=fract(sin(dot(ce,vec2(12.98,78.2)))*43758.5),kk=fract(uT*1.4+hh),dd=length(fq);n+=fq/max(dd,.01)*sin((dd-kk*.5)*42.)*smoothstep(.09,0.,abs(dd-kk*.5))*(1.-kk)*uRain*.7;}vec3 nn=normalize(vec3(n.x*.32,1.,n.y*.32));
    float f=.03+.97*pow(1.-max(dot(V,nn),0.),4.2);vec2 uv=vR.xy/vR.w+n*vec2(.05,.09);
    vec3 r=mix(uFog,min(texture2D(uR,clamp(uv,.002,.998)).rgb,vec3(4.)),uHas);
    float s=pow(max(dot(reflect(-V,nn),uSun),0.),420.);vec3 col=mix(uDeep*mix(vec3(1.),uMeer>0.?vec3(1.6,5.,4.4):vec3(2.2),smoothstep(uMeer>0.?-11.:-4.,0.,h))*(uMeer>0.?vec3(.9,1.7,2.7):vec3(1.)),r,clamp(f,0.,1.)*(uMeer>0.?mix(.85,.5,smoothstep(20.,260.,d)):1.))+uSC*s*(uMeer>0.?1.2:2.);col=mix(col,uFog*.85+uSC*.2,clamp(schaum,0.,1.)*.9);
    float fo=1.-exp(-uFD*uFD*d*d);float al=mix(smoothstep(.12,-1.3,h)*.75+.2,1.,f);al=max(al,schaum);if(uMeer>0.)al=mix(al,1.,smoothstep(-1.2,-4.,h));if(uEis>.01&&uMeer<.5){vec2 p=vW.xz;vec4 e1=texture2D(uN,p*.017),e2=texture2D(uN,p*.11),e3=texture2D(uN,p*.52);float ra=abs(texture2D(uN,p*.021+e2.rg*.02).b-.5),rb=abs(texture2D(uN,p.yx*.067+e3.rg*.008).a-.5);float ri=smoothstep(.007,.0,ra)*.75+smoothstep(.006,0.,rb)*.45*smoothstep(90.,20.,d);float sf=smoothstep(.40,.60,e1.r*.55+e2.g*.33+e3.r*.12);
      vec3 li=uFog*.62+uSC*.21*max(uSun.y+.12,.04),ei=mix(vec3(.07,.15,.19),vec3(.27,.41,.48),e2.r*.55+e3.g*.3)+ri*vec3(.5,.56,.6);vec3 rr=min(texture2D(uR,clamp(vR.xy/vR.w+(e3.rg-.5)*.035,.002,.998)).rgb,vec3(4.));float ff=.05+.8*pow(1.-max(V.y,0.),4.);vec3 ic=mix(ei*li,rr,clamp(ff,0.,.72)*(1.-ri*.5))+uSC*pow(max(dot(reflect(-V,normalize(vec3((e3.r-.5)*.06,1.,(e3.g-.5)*.06))),uSun),0.),160.)*.35;ic=mix(ic,vec3(.84,.89,.96)*li*(.93+.14*e3.b),sf*.96);col=mix(col,ic,uEis);al=mix(al,1.,uEis*smoothstep(.1,-.12,h));}
    gl_FragColor=vec4(mix(col,uFog,fo),mix(al,1.,fo));}` });
  const o = water.o = new THREE.Mesh(new THREE.PlaneGeometry(290, 290).rotateX(-PI / 2), m); o.position.set(LAKE.x, 0, LAKE.z); scene.add(o); water.cam = new THREE.PerspectiveCamera(); water.s = new THREE.Sphere(new V3(LAKE.x, 0, LAKE.z), 118);
}
const _fr = new THREE.Frustum(), _p = new THREE.Plane(), _v4 = new THREE.Vector4(), _a = new V3(), _b = new V3();
function reflect(rn, cam) {
  _fr.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); if (!_fr.intersectsSphere(water.s) && !(MEER.nah < 700 && _fr.intersectsSphere(water.s2))) return;
  const c = water.cam, e = cam.matrixWorld.elements; c.position.set(cam.position.x, -cam.position.y, cam.position.z);
  _a.set(-e[8], e[9], -e[10]).add(c.position); c.up.set(-e[4], e[5], -e[6]).multiplyScalar(1); c.up.set(e[4], -e[5], e[6]).negate(); c.lookAt(_a); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.projectionMatrix.copy(cam.projectionMatrix);
  water.m.uniforms.uM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  _p.set(new V3(0, 1, 0), .05).applyMatrix4(c.matrixWorldInverse); _v4.set(_p.normal.x, _p.normal.y, _p.normal.z, _p.constant); const P = c.projectionMatrix, q = new THREE.Vector4((Math.sign(_v4.x) + P.elements[8]) / P.elements[0], (Math.sign(_v4.y) + P.elements[9]) / P.elements[5], -1, (1 + P.elements[10]) / P.elements[14]);
  _v4.multiplyScalar(2 / _v4.dot(q)); P.elements[2] = _v4.x; P.elements[6] = _v4.y; P.elements[10] = _v4.z + 1; P.elements[14] = _v4.w; c.projectionMatrixInverse.copy(P).invert();
  const hid = [water.o, MEER.o, grass, flowers, ...sky.parts].filter(o => o.visible); hid.forEach(o => o.visible = false); grob(true); body.ghost(false); const su = rn.shadowMap.needsUpdate; rn.shadowMap.needsUpdate = false; rn.setRenderTarget(water.rt); rn.render(scene, c); rn.setRenderTarget(null); hid.forEach(o => o.visible = true); grob(false); body.ghost(true); rn.shadowMap.needsUpdate = su;
}

/* ---------- Himmel und Licht ---------- */
const sky = {}, sun = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xffffff, 0x445533, 1);
const KEY = [ // Sonnenhöhe: Zenit, Horizont, Sonne, Stärke, Himmelslicht, Bodenlicht, Stärke
  [-.3, 0x060c20, 0x14213c, 0x9db4e2, 1.1, 0x33456e, 0x0c1018, .7], [-.12, 0x0d1a3d, 0x3b4569, 0x9db4e2, .6, 0x4c5f92, 0x1a1c26, 1.0], [-.03, 0x213562, 0xd98264, 0xff7a3c, .5, 0x7683b5, 0x35292a, 1.3],
  [.07, 0x3a5f98, 0xf5a867, 0xff9447, 2.9, 0x93a3c8, 0x4b3c2c, 1.45], [.24, 0x3570b4, 0xdccdb0, 0xffd29a, 3.7, 0xa3bedd, 0x4d5230, 1.6], [.5, 0x2764b2, 0xb4d0e4, 0xfff0d6, 4.1, 0xb0cdf0, 0x56603a, 1.7], [1, 0x2160b0, 0xb0d0e6, 0xfff4e2, 4.2, 0xb0cdf0, 0x56603a, 1.7]];
function skyInit(rn) {
  sky.m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...U, uZ: { value: new THREE.Color() }, uHo: { value: new THREE.Color() }, uSun: { value: new V3() }, uSC: { value: new THREE.Color() }, uSI: { value: 1 }, uCl: { value: .4 }, uFg: { value: 0 }, uEnv: { value: 0 }, uFog: { value: new THREE.Color() }, uAur: { value: 0 }, uBow: { value: 0 }, uMA: { value: new V3() }, uMB: { value: new V3() }, uMT: { value: -1 }, uStA: { value: 0 }, uStW: { value: 0 }, uStN: { value: 1 }, uStK: { value: 1 }, uCz: { value: 0 }, uBz: { value: new THREE.Vector4(0, 1, 0, 0) } },
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*viewMatrix*vec4(position*900.+cameraPosition,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform vec3 uZ,uHo,uSun,uSC,uFog;uniform float uT,uCl,uSI,uFg,uNight,uEnv,uSnow,uAur,uBow,uMT,uStA,uStW,uStK,uCz;uniform vec4 uBz;uniform int uStN;uniform vec3 uMA,uMB;uniform sampler2D uN;
    float h3(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);}
    vec3 dreh(vec3 v,float a){vec3 k=vec3(0.,.6603,-.751);return v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.-cos(a));}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,uSun),0.);
    vec3 c=mix(uHo,uZ,pow(smoothstep(0.,.75,y),.55));c+=uSC*(pow(s,7.)*.22*(1.-y)+pow(s,90.)*.35)*uSI;
    c+=uSC*smoothstep(.99955,.9998,s)*22.*uSI*(1.-uEnv);
    vec3 md=normalize(vec3(-uSun.x,-uSun.y+.25,uSun.z*-1.));float mo=dot(v,md);vec3 mc=vec3(.9,.93,1.)*(.75+.5*texture2D(uN,v.xy*7.).r);c=mix(c,mc,smoothstep(.99965,.9997,mo)*uNight);c+=vec3(.15,.2,.32)*pow(max(mo,0.),160.)*uNight*.6;
    if(uNight>.02){vec3 w0=dreh(v,uStA);float st=0.,mw=exp(-pow(dot(w0,normalize(vec3(.6,.25,-.7)))*3.2,2.))*smoothstep(.2,.8,texture2D(uN,w0.xz*1.3+w0.y).r);
    for(int i=0;i<9;i++){if(i>=uStN)break;vec3 w=uStN>1?dreh(v,uStA+uStW*float(i)/float(uStN)):w0;vec3 g=w*230.,q=floor(g);float r=h3(q);st+=smoothstep(.45,.0,length(fract(g)-.5))*step(.9925,r)*(.5+3.*fract(r*917.));vec3 g2=w*420.,i2=floor(g2);float r2=h3(i2);st+=smoothstep(.5,0.,length(fract(g2)-.5))*step(.985-mw*.03,r2)*.55;}
    st*=uStK/float(uStN);c+=(vec3(.9,.95,1.1)*st+vec3(.035,.04,.07)*mw)*uNight*smoothstep(0.,.2,y);}
    if(uAur>.01&&v.y>.03){float fa=smoothstep(.45,-.35,v.z)*uAur;if(fa>.005){vec3 a=vec3(0.);float j=h3(vec3(gl_FragCoord.xy,1.))*.6;for(int i=0;i<14;i++){float q=(float(i)+j)/14.,ht=1.+q*1.5;vec2 p=v.xz/(v.y+.06)*ht*.09;float wv=texture2D(uN,vec2(p.x*.55+uT*.0011,.21)).r*.5+texture2D(uN,vec2(p.x*1.7-uT*.0016,.63)).g*.16,dd=abs(p.y+.2+wv*.62-.16);float ray=.45+.9*texture2D(uN,vec2(p.x*4.3+uT*.004,.4)).b;a+=exp(-dd*46.)*ray*mix(vec3(.12,1.,.42),vec3(.62,.18,.85),smoothstep(.1,.95,q))*exp(-q*1.7);}c+=a*.115*fa*smoothstep(.03,.2,v.y)*(1.-uEnv*.5);}}
    if(uMT>=0.){vec3 h=normalize(mix(uMA,uMB,uMT));vec3 e=normalize(mix(uMA,uMB,max(0.,uMT-.6)));vec3 o=v-h,k=e-h;float q=clamp(dot(o,k)/max(dot(k,k),1e-6),0.,1.),r=length(o-k*q);c+=vec3(1.1,1.25,1.5)*(smoothstep(.0032*(1.-q)+.0006,0.,r)*(1.-q)*3.+exp(-length(o)*300.)*2.2)*sin(min(uMT,1.)*3.1416)*(1.-uEnv);}
    if(uBow>.01&&v.y>-.02){float a=acos(clamp(dot(v,-uSun),-1.,1.))*57.296,q=(a-40.4)/2.2,q2=(53.6-a)/3.;vec3 b=vec3(0.);if(q>-.3&&q<1.3)b+=clamp(vec3(1.-abs(q-.92)*2.6,1.-abs(q-.55)*2.8,1.-abs(q-.18)*2.8),0.,1.);if(q2>-.3&&q2<1.3)b+=clamp(vec3(1.-abs(q2-.92)*2.6,1.-abs(q2-.55)*2.8,1.-abs(q2-.18)*2.8),0.,1.)*.3;c+=(b*.55+step(a,40.4)*.05)*uBow*(uHo*.6+uSC*.35)*(1.-uEnv);}
    if(v.y>.01){vec2 p=v.xz/(v.y+.16)*.11+uCz;float n=texture2D(uN,p).r*.62+texture2D(uN,p*3.1+.3).g*.27+texture2D(uN,p*8.7).b*.13;float q=texture2D(uN,p+uSun.xz*.012).r*.62+texture2D(uN,p*3.1+.3+uSun.xz*.03).g*.27+.06;
    float k=smoothstep(.72-uCl*.5,.95-uCl*.42,n)*smoothstep(.01,.16,v.y);vec3 lit=uHo*.75+uZ*.35+uSC*uSI*(.13+.3*pow(s,5.)+.75*clamp(n-q+.06,0.,.4));vec3 dk=mix(uZ,uHo,.55)*.72;c=mix(c,mix(dk,lit,clamp(.45+(n-q)*3.2,0.,1.)),k*.93);if(uBz.w>.005){float bd=max(dot(v,uBz.xyz),0.);c+=vec3(.5,.56,.95)*uBz.w*(.09+1.5*pow(bd,14.)+.35*pow(bd,4.))*(.12+1.1*k*(.3+n));}}
    c=mix(c,uFog,max(uFg*exp(-y*3.),smoothstep(.09,-.01,v.y)*.75));if(uEnv>.5){if(v.y<0.)c=mix(c,(uZ*.35+uHo*.65)*mix(vec3(.17,.2,.1),vec3(.8),uSnow)*(.6+.8*uSI),smoothstep(0.,-.12,v.y));c=min(c,vec3(6.));}gl_FragColor=vec4(c,1.);}` });
  sky.o = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), sky.m); sky.o.frustumCulled = false; sky.o.renderOrder = 6; scene.add(sky.o);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = c.bottom = -52; c.right = c.top = 52; c.near = 10; c.far = 420; sun.shadow.bias = -.0006; sun.shadow.normalBias = .09; scene.add(sun, sun.target, hemi);
  // Partikel: Schnee, Regen, Staub, fallende Blätter, Glühwürmchen
  sky.parts = []; const pt = (n, box, vs, fg, o = {}) => { const g = new THREE.BufferGeometry(), P = new Float32Array(n * 3).map(() => rnd()); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); const u = { ...U, uPx: { value: 900 }, uB: { value: 1 }, uK: { value: 0 }, uC: { value: new THREE.Color(1, 1, 1) } }, q = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, ...o, vertexShader: `uniform float uT,uPx,uWind;uniform vec3 uCam;varying float a,r;varying vec3 W;vec3 wr(vec3 q){vec3 b=vec3(${box});return mod(q*2.*b-uCam+b,b*2.)-b+uCam;}void main(){r=position.x;vec3 w;float z0;${vs} vec4 v=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*v;a=smoothstep(${o.far || 18}.,${((o.far || 18) * .35).toFixed(2)},-v.z)*smoothstep(.3,1.2,-v.z);W=w;gl_PointSize=min(uPx*z0/max(-v.z,.1),60.);}`, fragmentShader: `varying float a,r;varying vec3 W;uniform float uB,uK,uT;uniform vec4 uJa;uniform vec3 uC;void main(){vec2 c=gl_PointCoord-.5;${fg}}` })); q.frustumCulled = false; scene.add(q); sky.parts.push(q); return q; };
  sky.snow = pt(4200, '18.,11.,18.', 'vec3 q=position;q.y-=uT*(.05+position.x*.03);q.x+=uT*uWind*.02+sin(uT*.8+position.z*30.)*.02;w=wr(q);z0=.022+.03*position.z;', 'gl_FragColor=vec4(vec3(uB),a*uK*.9*smoothstep(.5,.12,length(c)));');
  sky.dust = pt(1100, '12.,6.,12.', 'vec3 q=position;q.x+=uT*.004*uWind+sin(uT*.2+position.y*40.)*.02;q.y+=sin(uT*.3+position.x*50.)*.03;w=wr(q);z0=.008+.012*position.z;', 'gl_FragColor=vec4(uC,a*uK*smoothstep(.5,.0,length(c))*(.35+.65*sin(uT*.7+r*60.)*sin(uT*.7+r*60.)));', { blending: THREE.AdditiveBlending, far: 12 });
  sky.leaf = pt(420, '22.,9.,22.', 'vec3 q=position;q.y-=uT*(.03+position.z*.02);q.x+=sin(uT*.9+position.z*40.)*.03+uT*.02*uWind;w=wr(q);z0=.09;', 'float n=uT*2.5+r*40.;c=mat2(cos(n),sin(n),-sin(n),cos(n))*c;c.y/=.25+.75*abs(sin(uT*3.+r*20.));if(abs(c.y)>.2*(1.-pow(abs(c.x)*2.,2.)))discard;gl_FragColor=vec4(mix(mix(mix(vec3(.5,.25,.05),vec3(.45,.4,.08),r),mix(vec3(.62,.13,.03),vec3(.72,.42,.04),fract(r*37.)),uJa.y),mix(vec3(.98,.62,.7),vec3(1.,.95,.92),fract(r*37.)),uJa.x)*uB,min(a*2.,1.)*uK);', { far: 30 });
  sky.fly = pt(160, '26.,2.2,26.', 'vec3 q=position;q.x+=sin(uT*.35+position.y*50.)*.03;q.z+=cos(uT*.3+position.x*50.)*.03;w=wr(q);z0=.16;', 'float b=pow(max(sin(uT*1.6+r*90.),0.),3.);gl_FragColor=vec4(vec3(1.4,2.2,.3)*2.2,b*uK*pow(max(1.-length(c)*2.,0.),3.)*min(a*2.,1.));', { blending: THREE.AdditiveBlending, far: 40 });
  { const n2 = 2600, P = [], E2 = []; for (let i = 0; i < n2; i++) { const p = [rnd(), rnd(), rnd()]; P.push(...p, ...p); E2.push(0, 1); } const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g2.setAttribute('e', new THREE.Float32BufferAttribute(E2, 1));
    sky.rain = new THREE.LineSegments(g2, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uK: { value: 0 }, uC: { value: new THREE.Color() } }, vertexShader: 'attribute float e;uniform float uT,uWind;uniform vec3 uCam;varying float a;void main(){vec3 b=vec3(11.,8.,11.),q=position*2.*b;q.y-=uT*(15.+position.x*5.);q.x+=uT*uWind*1.5;vec3 w=mod(q-uCam+b,b*2.)-b+uCam;w.y+=e*.42;w.x-=e*.04*uWind;vec4 v=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*v;a=(1.-e*.8)*smoothstep(11.,3.,-v.z)*smoothstep(.3,1.,-v.z);}', fragmentShader: 'uniform float uK;uniform vec3 uC;varying float a;void main(){gl_FragColor=vec4(uC,a*uK*.42);}' })); sky.rain.frustumCulled = false; scene.add(sky.rain); sky.parts.push(sky.rain); }
}
const wx = { fog: .1, cloud: .25, rain: 0, snow: 0, wind: .3, cl: .3, f: .0006, d: 1, sn: 0, wet: 0, cov: 0 }, sunDir = new V3(), C1 = new THREE.Color(), C2 = new THREE.Color();
function skyUpdate(t, pos, dt) {
  const k = 1 - Math.exp(-dt * 2.2); for (const q of ['fog', 'cloud', 'rain', 'snow', 'wind']) { const fr2 = JZ.v[2] > .5; wx[q] = lerp(wx[q], q === 'rain' && fr2 ? 0 : q === 'snow' && fr2 ? Math.max(state.w.snow, state.w.rain) : state.w[q], k); }
  wx.wet = lerp(wx.wet, wx.rain > .03 ? Math.min(1, .55 + wx.rain) : 0, 1 - Math.exp(-dt * (wx.rain > .03 ? .9 : .12))); wx.sn = lerp(wx.sn, Math.max(JZ.v[2] * .9, wx.snow > .03 ? Math.min(1, .45 + wx.snow) : 0), 1 - Math.exp(-dt * 1.1));
  const cl = Math.max(wx.cloud, wx.rain * .92, wx.snow * .8); wx.cl = .12 + cl * .84; wx.f = .0006 + Math.pow(wx.fog, 1.9) * .009 + wx.rain * .0016 + wx.snow * .003; wx.d = lerp(1, .16, sstep(.45, 1, cl)) * (1 - .45 * wx.fog);
  U.uWind.value = .15 + wx.wind * 2.2; U.uWet.value = wx.wet; U.uRain.value = wx.rain;
  const a = (t - 6) / 12 * PI; sunDir.set(Math.cos(a), Math.sin(a) * .88 + jzSonne(), .42).normalize(); const y = sunDir.y;
  let i = 0; while (i < KEY.length - 2 && y > KEY[i + 1][0]) i++; const A = KEY[i], B = KEY[i + 1], f = clamp((y - A[0]) / (B[0] - A[0]), 0, 1), mix = (o, n) => o.copy(C1.set(A[n]).lerp(C2.set(B[n]), f));
  const u = sky.m.uniforms, gr = clamp((wx.cl - .4) * 1.5, 0, 1) * .8; mix(u.uZ.value, 1); mix(u.uHo.value, 2); mix(u.uSC.value, 3); const day = clamp(y * 3 + .35, .03, 1);
  C1.setRGB(.5 * day, .54 * day, .6 * day); u.uZ.value.lerp(C1, gr * .75); C1.setRGB(.68 * day, .71 * day, .75 * day); u.uHo.value.lerp(C1, gr * .6);
  u.uSun.value.copy(sunDir); u.uCl.value = wx.cl; u.uSI.value = sstep(-.12, .02, y) * lerp(1, .12, gr); u.uFg.value = sstep(.0012, .009, wx.f) * .97; U.uNight.value = sstep(-.05, -.24, y) * (1 - gr * .8); if (y < -.05) U.uNight.value = clamp((-y - .05) / .19, 0, 1) * (1 - gr * .8); else U.uNight.value = 0;
  scene.fog.color.copy(u.uHo.value).multiplyScalar(.9); u.uFog.value.copy(scene.fog.color); scene.fog.density = wx.f;
  const moon = y < -.06; sun.intensity = lerp(A[4], B[4], f) * wx.d * (moon ? sstep(-.06, -.16, y) || clamp((-y - .06) / .1, 0, 1) : clamp((y + .06) / .08, 0, 1)); mix(sun.color, 3);
  mix(hemi.color, 5); mix(hemi.groundColor, 6); hemi.intensity = lerp(.6, .28, sstep(-.2, .1, y));
  const D = _a; if (moon) D.set(-sunDir.x, -sunDir.y + .25, -sunDir.z).normalize(); else D.copy(sunDir); if (D.y < .05) { D.y = .05; D.normalize(); } sky.L = sky.L || new V3(); sky.L.copy(D);
  const sx = Math.round(pos.x / 2) * 2, sz = Math.round(pos.z / 2) * 2; sun.target.position.set(sx, pos.y, sz); sun.position.copy(sun.target.position).addScaledVector(D, 200);
  U.uSnow.value = wx.sn; matWin.emissiveIntensity = clamp(.12 - y, 0, .2) * 11; glow.material.opacity = clamp(.05 - y, 0, .16) * 2.2; glow.userData.on = glow.material.opacity > .01; const px = (G.vh || IH()) * G.pr * 1.1, set = (o, k) => { o.userData.on = k > .01; const u = o.material.uniforms; u.uK.value = k; if (u.uPx) u.uPx.value = px; };
  set(sky.snow, wx.snow > .02 ? .35 + wx.snow * .65 : 0); set(sky.rain, wx.rain > .02 ? .3 + wx.rain * .7 : 0); set(sky.dust, clamp(y * 6, 0, 1) * (1 - wx.rain) * (1 - wx.snow) * wx.d * .8); set(sky.leaf, y > -.1 && wx.snow < .1 ? clamp(.25 + wx.wind + JZ.v[1] * .7, 0, 1) * (1 - JZ.v[2]) : 0); sky.leaf.geometry.setDrawRange(0, 90 + 330 * JZ.v[1] + 60 * JZ.v[0]); set(sky.fly, clamp((-y - .02) * 9, 0, 1) * (1 - wx.rain) * (1 - wx.sn) * (1 - .85 * (JZ.v[0] + JZ.v[1])));
  sky.snow.geometry.setDrawRange(0, 900 + 3300 * wx.snow); sky.rain.geometry.setDrawRange(0, 2 * Math.round(400 + 2200 * wx.rain)); const lum = clamp(day * 1.1, .1, 1); sky.snow.material.uniforms.uB.value = lum; sky.leaf.material.uniforms.uB.value = lum; sky.rain.material.uniforms.uC.value.setRGB(.62, .68, .75).multiplyScalar(lum); sky.dust.material.uniforms.uC.value.copy(sun.color).multiplyScalar(.9);
  const w = water.m.uniforms; w.uSun.value.copy(D); w.uSC.value.copy(sun.color).multiplyScalar(sun.intensity * (1 - gr * .8)); w.uDeep.value.setRGB(.012, .036, .038).multiplyScalar(day * 1.3); w.uFog.value.copy(scene.fog.color); w.uFD.value = wx.f;
}

const STEPS = [
  () => { makeTextures(rn); initFar(); initPasses(); }, () => { U.uN.value = noiseTex(); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) HG[j * (N + 1) + i] = rawH(i * CELL - HALF, j * CELL - HALF); },
  () => { road([[60, -45], [180, -122], [330, -90], [405, 60], [335, 222], [170, 295], [-20, 315], [-200, 312], [-350, 225], [-385, 60], [-320, -92], [-190, -132], [-60, -92]], true); road([[330, -90], [420, -230], [390, -370], [222, -468], [152, -452], [92, -435], [40, -428], [0, -432], [-120, -300], [-190, -132]], false);
    for (const p of pathPts) { const c = mk(p), P = c.getSpacedPoints(Math.round(c.getLength() / 1.5)); paths.push(P); for (const q of P) { q.x += fbm(q.x / 14, q.z / 14, 2) * 2.4; const k = Math.floor(q.x / 10) * 1000 + Math.floor(q.z / 10); pathH.has(k) || pathH.set(k, []); pathH.get(k).push(q); } } dgWege(); trampel(); bpBau0(); festPlatz(); kuesteWeg(); winterWeg(); galWeg(); strGlatt(); },
  () => { roadMesh(); }, () => { buildings(); }, () => { bpBauten(); }, () => { buildTreeTypes(); }, () => { plantTrees(); }, () => { dgPflanzen(); }, () => { dgBauten(); },
  () => { U.uSplat.value = splat(); const d = new Uint16Array(HG.length); HG.forEach((h, i) => d[i] = THREE.DataUtils.toHalfFloat(h)); const t = U.uH.value = new THREE.DataTexture(d, N + 1, N + 1, THREE.RedFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; },
  () => { terrain(); }, () => { plants(36000); lake(); skyInit(); feuerBau(); }, () => { festBau(); }, () => { kuesteBau(); }, () => { wagenBau(); }, () => { winterBau(); }, () => { skiBau(); }, () => { galBau(); }, () => { stadtBau(); }, () => { strasseBau(); }, () => { pisteBau(); }, () => { tiefBau(); }
];

