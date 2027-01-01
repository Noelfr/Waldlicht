// Sichtfeld-Culling: gezeichnet wird nur, was vor der Kamera liegt und nicht von Hügeln verdeckt ist
const CU = { cells: new Map(), obj: [], rocks: [], tiles: [], jobs: [], key: null, x: 0, y: 0, z: 0, zoom: 1, q: new THREE.Quaternion(), fr: new THREE.Frustum(), cam: new THREE.PerspectiveCamera(), stat: {} };
const CSZ = 45, tinyRT = new THREE.WebGLRenderTarget(1, 1), nowhere = new THREE.PerspectiveCamera(1, 1, .1, .2); nowhere.position.set(0, -9000, 0); nowhere.lookAt(0, -9999, 1); nowhere.updateMatrixWorld();
const CS = new THREE.Sphere(new V3(), 1);
function pool(g, m, n, dm) { const o = new THREE.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; o.receiveShadow = true; o.setColorAt(0, new THREE.Color(1, 1, 1)); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.instanceColor.setUsage(THREE.DynamicDrawUsage); if (dm) o.customDepthMaterial = dm; scene.add(o); return o; }
const put = (o, i, t) => { o.instanceMatrix.array.set(t.m.elements, i * 16); if (t.c) { const c = o.instanceColor.array, k = i * 3; c[k] = t.c.r; c[k + 1] = t.c.g; c[k + 2] = t.c.b; } };
const done = (o, n) => { o.count = n; o.instanceMatrix.updateRange.count = n * 16; o.instanceColor.updateRange.count = n * 3; o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; };
function treePools() {
  const n = {}; for (const t of TREES) n[t.k] = (n[t.k] || 0) + 1;
  for (const k in types) {
    const T = types[k], c = n[k] || 1;
    T.lom = pool(T.lo, T.loM, c); T.lom.renderOrder = 1; T.hiL = new THREE.InstancedMesh(T.lo, T.loM, 1); T.hiL.instanceMatrix = T.hi.instanceMatrix; T.hiL.instanceColor = T.hi.instanceColor; T.hiL.frustumCulled = false; T.hiL.receiveShadow = true; T.hiL.visible = false; scene.add(T.hiL); T.shH = pool(T.hiG, T.hiM, 320, T.dm); T.shL = pool(T.lo, T.loM, 320, T.dm); T.shH.castShadow = T.shL.castShadow = true;
    T.all = pool(merge([k === 'fichte' ? part(new THREE.ConeGeometry(2.1, 10, 6, 1, true), 0, [0, 6.6, 0]) : part(new THREE.IcosahedronGeometry(1, 0), 0, k === 'buche' ? [0, 6.2, 0] : k === 'birke' ? [0, 6.8, 0] : [0, .5, 0], [0, 0, 0], k === 'buche' ? [3, 2.8, 3] : k === 'birke' ? [1.6, 3, 1.6] : [.7, .5, .7])]), matStd, c); T.i = 0;
  }
  for (const t of TREES) {
    put(types[t.k].all, types[t.k].i++, t); const i = Math.floor((t.x + 750) / CSZ), j = Math.floor((t.z + 750) / CSZ), k = i * 100 + j; let C = CU.cells.get(k); if (!C) { const x = (i + .5) * CSZ - 750, z = (j + .5) * CSZ - 750; let a = 1e9, b = -1e9; for (const u of [-.5, 0, .5]) for (const v of [-.5, 0, .5]) { const h = hAt(x + u * CSZ, z + v * CSZ); a = Math.min(a, h); b = Math.max(b, h); } CU.cells.set(k, C = { x, z, top: b + 16, y: (a + b) / 2 + 7, r: 34 + (b - a) / 2 + 8, L: [] }); } C.L.push(t); t.y = hAt(t.x, t.z);
  }
  for (const k in types) { done(types[k].all, types[k].i); types[k].all.visible = false; }
}
// Für Spiegelung und Kamera-Display reichen einfachere nahe Bäume
const grob = an => { for (const k in types) { const T = types[k]; T.hiL.count = T.hi.count; T.hiL.visible = an && T.hi.count > 0; T.hi.visible = !an && T.hi.count > 0; } };
// Feste Objekte einsammeln, alles andere steuert sich selbst
function cullInit() {
  const skip = new Set([IMP.o, CU.ground, CU.groundAll, water.o, MEER.o, sky.o, glow, flowers, grass, balloon, birds, flies, body.g, sun, sun.target, hemi, ...sky.parts, ...ANI.map(a => a.g), ...CARS.map(c => c.g), ...FCARS.map(c => c.g), ...FA.L.map(m => m.g), ...FEST.vk, ...DUCKS.map(d => d.o), ...CU.rocks.map(r => r.o), ...DG.B]); for (const k in types) for (const q of ['hi', 'hiL', 'lom', 'shH', 'shL', 'all']) skip.add(types[k][q]);
  const B = new THREE.Box3(); for (const o of scene.children) { if (skip.has(o)) continue; o.updateMatrixWorld(true); B.setFromObject(o); const s = B.getBoundingSphere(new THREE.Sphere()); CU.obj.push({ o, s, kl: o.children.filter(k => k.userData.nah), cast: o.castShadow || o.children.some(c => c.castShadow), v: true }); o.traverse(c => c.frustumCulled = false); }
}
function hidden(px, py, pz, C, d) { const n = Math.min(16, Math.ceil(d / 22)); for (let i = 2; i < n; i++) { const f = i / n; if (d * (1 - f) < 32) break; if (hAt(px + (C.x - px) * f, pz + (C.z - pz) * f) > py + (C.top - py) * f + 2) return true; } return false; }
function cull(c, zoom, force) {
  const p = c.position, moved = Math.hypot(p.x - CU.x, p.y - CU.y, p.z - CU.z), turned = CU.q.angleTo(c.quaternion); if (!force && CU.jobs.length) return CU.jobs.shift()();
  if (!force && moved < 1.8 && turned < (zoom < 1.5 ? .15 : .055 / Math.min(zoom, 3)) && Math.abs(zoom / CU.zoom - 1) < .03 && CU.key === c.fov.toFixed(1) + c.aspect.toFixed(2)) return;
  CU.x = p.x; CU.y = p.y; CU.z = p.z; CU.q.copy(c.quaternion); CU.zoom = zoom; CU.key = c.fov.toFixed(1) + c.aspect.toFixed(2); CU.shDirty = true; CU.jobs.length = 0;
  // etwas größeres Sichtfeld als Reserve, damit beim Drehen nichts aufploppt
  const w = CU.cam, m = zoom < 1.5 ? 13 : 5 + 2 / zoom, hf = Math.atan(Math.tan(c.fov * PI / 360) * c.aspect) * 180 / PI; w.fov = Math.min(150, c.fov + m * 2); w.aspect = Math.tan(Math.min(80, hf + m) * PI / 180) / Math.tan(w.fov * PI / 360); w.near = .1; w.far = 2700; w.quaternion.copy(c.quaternion); w.position.copy(p).add(_a.set(0, 0, 3).applyQuaternion(c.quaternion)); w.updateProjectionMatrix(); w.updateMatrixWorld(); w.matrixWorldInverse.copy(w.matrixWorld).invert(); CU.fr.setFromProjectionMatrix(_m.multiplyMatrices(w.projectionMatrix, w.matrixWorldInverse));
  CU.cos = Math.cos(Math.min(88, hf + m + 3) * PI / 180);
  const F = CU.fr, R = QU[tier].lod, n = {}; for (const k in types) n[k] = [0, 0, 0]; IMP.n = 0; let seen = 0, occ = 0; const vis = [], gi = GAL.grp && Math.abs(p.x - GAL.x) < 11.8 && Math.abs(p.z - GAL.z) < 7.6 && p.y > GAL.y && p.y < GAL.y + 4.3; { const v = _a.set(0, 0, -1).applyQuaternion(c.quaternion), a0 = Math.atan2(v.x, v.z), g = (hf + 12) * PI / 180; let zu = gi && Math.abs(v.y) < .55; for (let i = -8; zu && i <= 8; i += 2) { const e = Math.atan2(GAL.x - 12.1 - p.x, GAL.z + i - p.z) - a0; if (Math.cos(e) > Math.cos(g)) zu = false; } CU.innen = zu; }
  if (!CU.innen) for (const C of CU.cells.values()) {
    CS.center.set(C.x, C.y, C.z); CS.radius = C.r; if (!F.intersectsSphere(CS)) continue; const cd = Math.hypot(C.x - p.x, C.z - p.z); if (cd > 110 && !pl.up && hidden(p.x, p.y, p.z, C, cd)) { occ += C.L.length; continue; } C.d = cd; vis.push(C);
  }
  vis.sort((a, b) => a.d - b.d); // von nah nach fern: Verdecktes wird gar nicht erst berechnet
  for (const C of vis) {
    for (const t of C.L) {
      const small = t.k === 'busch' || t.k === 'farn', d = Math.hypot(t.x - p.x, t.z - p.z), e = d / Math.max(1, zoom); if (t.k === 'farn' && e > 74 || t.k === 'busch' && e > 260) continue; CS.center.set(t.x, t.y + (small ? .6 : 6.5), t.z); CS.radius = small ? 1.8 : 9; if (!F.intersectsSphere(CS)) continue; seen++;
      const T = types[t.k], q = n[t.k]; if (e < (t.k === 'farn' ? 26 : t.k === 'busch' ? 30 : R) && q[0] < 420) put(T.hi, q[0]++, t); else if (e < 76) put(T.lom, q[1]++, t); else impPut(t);
    }
  }
  for (const k in types) { done(types[k].hi, n[k][0]); done(types[k].lom, n[k][1]); } impDone();
  // Der Rest verteilt sich auf die nächsten Bilder, damit beim Drehen kein Ruckler entsteht
  const px = p.clone(), J = [() => { const p = px;
  for (const r of CU.rocks) { let i = 0; for (const t of r.L) { CS.center.set(t.x, t.y, t.z); CS.radius = t.s * 1.6; const d = Math.hypot(t.x - p.x, t.z - p.z) / Math.max(1, zoom); if (d < 60 + t.s * 260 && F.intersectsSphere(CS)) put(r.o, i++, t); } r.o.count = i; r.o.instanceMatrix.updateRange.count = i * 16; r.o.instanceMatrix.needsUpdate = true; }
  { const T = [], g = CU.ground.geometry, A = g.index.array; let k = 0; for (const t of CU.tiles) { CS.center.set(t.x, t.y, t.z); CS.radius = t.r; if (!F.intersectsSphere(CS)) continue; t.d = Math.hypot(t.x - p.x, t.z - p.z); if (t.d > 110 && !pl.up && hidden(p.x, p.y, p.z, t, t.d)) continue; T.push(t); } T.sort((a, b) => a.d - b.d); for (const t of T) { A.set(t.I, k); k += t.I.length; } g.setDrawRange(0, k); g.index.updateRange.count = k; g.index.needsUpdate = true; CU.nt = T.length; }
  for (const o of CU.obj) { const nz = Math.max(1, zoom), e = o.s.center.distanceTo(p) / nz; for (const k of o.kl) k.visible = e < k.userData.nah; }
  if (CU.innen) { for (const o of CU.obj) o.v = o.s.center.distanceTo(p) < 40 && Math.abs(o.s.center.x - GAL.x) < 6 && Math.abs(o.s.center.z - GAL.z) < 6; for (const r of CU.rocks) r.o.count = 0; } else for (const o of CU.obj) o.v = (!o.o.userData.nah || o.s.center.distanceTo(p) / Math.max(1, zoom) < o.o.userData.nah) && F.intersectsSphere(o.s) && (o.s.radius > 4 || o.s.center.distanceTo(p) / Math.max(1, zoom) < 90 + o.s.radius * 90);
  }, () => { if (CU.innen) return; turf(grass, px, F, 34, true); for (const f of flowers.children) turf(f, px, F, 55, false); CU.stat.grass = grass.userData.sum; }];
  water.v = !CU.innen && F.intersectsSphere(water.s); CU.stat = { trees: seen, all: TREES.length, occ, grass: grass.userData.sum }; if (force) J.forEach(f => f()); else CU.jobs = J;
}
// Gras und Blumen: nur Büschel im Sichtfeld an die Grafikkarte schicken
function turf(o, p, F, R, gras) {
  const W = o.userData, M = W.M, c = W.c, w = W.w, D = 2 * R, N0 = Math.min(M.length / 4, W.n || 1e9), fw = _b.set(0, 0, -1).applyQuaternion(CU.q), fl = Math.hypot(fw.x, fw.z), fx = fw.x / fl, fz = fw.z / fl, flat = Math.abs(fw.y) < .55, sp = CU.cos, Z = gras ? o.children : [o], RI = turf.r = turf.r || [[], [], [], []], out = turf.o = turf.o || new Float32Array(5); for (const q of RI) q.length = 0;
  for (let i = 0; i < N0; i++) {
    const k = i * 4, ax = Math.round(p.x / D - M[k]), az = Math.round(p.z / D - M[k + 1]), x = (M[k] + ax) * D, z = (M[k + 1] + az) * D, dx = x - p.x, dz = z - p.z, d = dx * dx + dz * dz; if (d > R * R || gras && d > 460 && i & 1 || flat && d > 16 && dx * fx + dz * fz < Math.sqrt(d) * sp - 3.5) continue;
    const id = (ax + 500) * 1000 + az, j = i * 5; if (w[i] !== id) { w[i] = id; halm(M, k, x, z, !gras, out); c.set(out, j); } if (c[j + 1] < .05) continue; CS.center.set(x, c[j] + .2, z); CS.radius = .75; if (F.intersectsSphere(CS)) RI[d < 30 ? 0 : d < 140 ? 1 : d < 460 ? 2 : 3].push(i);
  }
  let sum = 0; Z.forEach((m, zi) => { const g = m.geometry, a = g.attributes.aO, b = g.attributes.aR, A = a.array, B = b.array, cap = A.length / 4; let n = 0; for (let q = gras ? (zi ? 2 : 0) : 0; q < (gras ? (zi ? 4 : 2) : 4); q++) for (const i of RI[q]) { if (n >= cap) break; const k = i * 4, j = i * 5, u = n++ * 4; A[u] = (M[k] + Math.round(p.x / D - M[k])) * D; A[u + 1] = c[j]; A[u + 2] = (M[k + 1] + Math.round(p.z / D - M[k + 1])) * D; A[u + 3] = c[j + 1] * (gras && q > 2 ? 1.12 : 1); B[u] = Math.min(255, c[j + 2] * 637); B[u + 1] = Math.min(255, c[j + 3] * 637); B[u + 2] = Math.min(255, c[j + 4] * 637); B[u + 3] = M[k + 3] * 255; } g.instanceCount = n; m.visible = n > 0; a.updateRange.count = b.updateRange.count = n * 4; a.needsUpdate = b.needsUpdate = true; sum += n; }); W.sum = sum;
}
// Sichtbarkeit je Durchgang: main = Sichtfeld, shadow = Schattenwerfer rundherum, far = ganze Welt grob
function setVis(mode) { dgVis(mode);
  const F2 = CU.fr;
  const M = mode === 'main', S = mode === 'shadow', A = mode === 'far', p = cam.position; for (const o of CU.obj) o.o.visible = A && !o.o.userData.nah || (M ? o.v : o.cast && o.s.center.distanceTo(p) < (o.o.userData.nah ? 26 : 62) + o.s.radius);
  CU.ground.visible = M && !CU.innen; CU.groundAll.visible = A; IMP.o.visible = M && IMP.n > 0;
  for (const k in types) { const T = types[k]; T.hi.visible = M && T.hi.count > 0; T.hiL.visible = false; T.lom.visible = M && T.lom.count > 0; T.shH.visible = S && T.shH.count > 0; T.shL.visible = S && T.shL.count > 0; T.all.visible = A && !(JZ.kahl && k !== 'fichte'); }
  for (const r of CU.rocks) r.o.visible = !A && r.o.count > 0; grass.visible = flowers.visible = M && !CU.innen; water.o.visible = M && water.v; MEER.o.visible = M && !CU.innen && (MEER.nah < 520 || F2.intersectsSphere(water.s2)); sky.o.visible = M; for (const q of sky.parts) q.visible = M && q.userData.on; glow.visible = M && glow.userData.on; balloon.visible = M; birds.visible = M && birds.userData.on; flies.visible = M && flies.userData.on; body.g.visible = !A;
  for (const a of ANI) a.g.visible = !A && !a.weg && !(a.im > 0) && (S ? a.dd < 60 : a.on && near3(a.g.position, 1.6)); for (const c of CARS) c.g.visible = !A && (S ? c.g.position.distanceTo(p) < 60 : near3(c.g.position, 3)); for (const q of SG.sch || []) q.visible = q.userData.on && (M || S); for (const m of FA.L) m.g.visible = m.da && !A && (S ? m.g.position.distanceTo(p) < 60 : FA.an && FA.w === m || near3(m.g.position, 3.2)); for (const q of FEST.vk) q.visible = FEST.on && q.count > 0 && (M || S && q.userData.sch); for (const q of FCARS) q.g.visible = FEST.on && !A && (S ? q.g.position.distanceTo(p) < 70 : near3(q.g.position, 3)); for (const d of DUCKS) d.o.visible = M && d.on && !JZ.eis && near3(d.o.position, .7);
}
const near3 = (q, r) => { CS.center.copy(q); CS.radius = r; return CU.fr.intersectsSphere(CS); };
// Im Schattendurchgang zählt nur die Schattenkarte: der Zeichendurchgang der Szene selbst entfällt
let nurSch = false; const nurSchatten = r => { const o = r.renderBufferDirect; r.renderBufferDirect = (c, s, g, m, ob, q) => { if (!nurSch || !s) o(c, s, g, m, ob, q); }; };
// Eigener Schattendurchgang: Bäume hinter dir werfen weiter Schatten, werden aber nicht gezeichnet
function shadowPass(r) {
  if (!r.nurS) { r.nurS = 1; nurSchatten(r); }
  const p = cam.position; if (CU.shDirty || !CU.sh) { CU.sh = 1; CU.shDirty = false; const hq = tier === 'hoch', n = {}; for (const k in types) n[k] = [0, 0]; const ci = Math.floor((p.x + 750) / CSZ), cj = Math.floor((p.z + 750) / CSZ); for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) for (const t of CU.cells.get((ci + a) * 100 + cj + b)?.L || []) { const d = Math.hypot(t.x - p.x, t.z - p.z); if (d > 60 || t.k === 'farn' && d > 20) continue; const q = n[t.k], T = types[t.k]; if (d < (hq ? 15 : 10)) { if (q[0] < 320) put(T.shH, q[0]++, t); } else if (q[1] < 320) put(T.shL, q[1]++, t); } for (const k in types) { done(types[k].shH, n[k][0]); done(types[k].shL, n[k][1]); } }
  setVis('shadow'); nurSch = true; r.shadowMap.needsUpdate = true; r.setRenderTarget(tinyRT); r.render(scene, nowhere); r.setRenderTarget(null); r.shadowMap.needsUpdate = false; nurSch = false; setVis('main');
}
