// Spieler, Kamera, Album, Oberfläche
const $ = i => document.getElementById(i), pad = $('pad'), touch = matchMedia('(pointer:coarse)').matches;
const LS = { get(k, d) { try { return JSON.parse(localStorage.getItem('waldlicht.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('waldlicht.' + k, JSON.stringify(v)); } catch { } } };
const state = { t: 16, w: { fog: .1, cloud: .25, rain: 0, snow: 0, wind: .3 }, frz: false, mb: true, q: 'auto', spd: 100, vol: 60, snd: true, x: 4, z: 7, yaw: .95, pitch: -.02, got: [], auf: [], s3: 0, obj: 'reise', mus: true, musG: false, n: 0, ...LS.get('s', {}) };
if (!QU[state.q]) state.q = 'auto'; delete state.wx;
const pl = { x: state.x, z: state.z, y: 0, vy: 0, v: 0, yaw: state.yaw, pitch: state.pitch, duck: false, eye: 1.68, ground: true, bob: 0, up: false };
const ph = { on: false, f: 35, N: 0, ev: 0, film: 0, asp: 0, fx: .5, fy: .5, tab: 'zoom' };
{ const o = ob(); state.obj = o.id; ph.f = clamp(35, o.a, o.b); if (!o.N.includes(0)) ph.N = o.N[0]; }
const ASP = [['3:2', 3 / 2], ['2:3', 2 / 3], ['1:1', 1], ['16:9', 16 / 9], ['9:16', 9 / 16]], NS = [0, 8, 5.6, 4, 2.8, 2, 1.4];
const FILM = [ // Name, Sättigung, Kontrast, Schatten, Lichter, Anheben
  ['Natur', .96, 1.0, [0, 0, 0], [1, 1, 1], 0], ['Goldwarm', 1.08, 1.06, [.012, 0, -.008], [1.07, 1.0, .87], .01], ['Kühl', .92, 1.08, [-.01, .004, .02], [.93, 1, 1.08], 0], ['Kräftig', 1.42, 1.16, [0, 0, 0], [1.02, 1, .99], 0],
  ['Verblasst', .72, .86, [.018, .012, .03], [1.03, 1, .93], .06], ['Dia 70er', .95, 1.02, [.035, .0, -.012], [1.05, .99, .8], .035], ['Schwarzweiß', 0, 1.2, [0, 0, 0], [1, 1, 1], 0], ['Sepia', 0, 1.02, [.022, .006, -.012], [1.07, .97, .79], .02]];

/* ---------- Renderer mit Nachbearbeitung ---------- */
const cv = $('c'), rn = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
rn.shadowMap.enabled = true; rn.shadowMap.type = THREE.PCFSoftShadowMap; rn.shadowMap.autoUpdate = false; rn.info.autoReset = true;
const cam = new THREE.PerspectiveCamera(68, 1, .12, 2600), pcam = new THREE.PerspectiveCamera(50, 1, .12, 2600); cam.rotation.order = pcam.rotation.order = 'YXZ';
const post = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tC: { value: null }, tD: { value: null }, uA: { value: 1 }, uK: { value: 0 }, uF: { value: new THREE.Vector2(.5, .5) }, uE: { value: 1 }, uSat: { value: 1 }, uCon: { value: 1 }, uSh: { value: new V3() }, uHi: { value: new V3(1, 1, 1) }, uLift: { value: 0 }, uVig: { value: .2 }, uG: { value: 0 }, uTap: { value: 36 }, uT: U.uT, tB: { value: null }, tB2: { value: null }, uMB: { value: 0 }, uSharp: { value: .2 }, uFi: { value: 0 }, uAlt: { value: 0 }, uIVP: { value: new THREE.Matrix4() }, uPVP: { value: new THREE.Matrix4() } },
  vertexShader: `varying vec2 vV;varying float fd;uniform sampler2D tD;uniform vec2 uF;float L(vec2 p){float z=texture2D(tD,p).r*2.-1.;return 2.*.12*2600./(2600.12-z*2599.88);}
  void main(){vV=uv;fd=min(L(uF),min(L(uF+vec2(.012,0.)),min(L(uF-vec2(.012,0.)),min(L(uF+vec2(0.,.012)),L(uF-vec2(0.,.012))))));gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: `varying vec2 vV;vec2 v;varying float fd;uniform float uFi,uAlt;uniform sampler2D tC,tD,tB,tB2;uniform mat4 uIVP,uPVP;uniform float uSharp,uMB,uA,uK,uE,uSat,uCon,uLift,uVig,uG,uT;uniform int uTap;uniform vec3 uSh,uHi;
  float L(vec2 p){float z=texture2D(tD,p).r*2.-1.;return 2.*.12*2600./(2600.12-z*2599.88);}
  float coc(float d){return clamp(uK*(d-fd)/(d*max(fd-.05,.2)),-.034,.034);}
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){v=vV;if(uFi>0.){vec2 q=v-.5;float C=length(vec2(uA,1.))*.5,r=length(q*vec2(uA,1.))/C;v=.5+q*tan(r*1.187)/(2.475*max(r,1e-4));}
  vec3 c=min(texture2D(tC,v).rgb,vec3(30.));if(uAlt>0.){vec2 q=v-.5;float r=dot(q,q);vec2 e=q*r*.028;c.r=min(texture2D(tC,v-e).r,30.);c.b=min(texture2D(tC,v+e).b,30.);if(r>.05){vec2 t=vec2(-q.y,q.x)*smoothstep(.05,.42,r)*.05;vec3 s=c;for(int i=-3;i<=3;i++)if(i!=0)s+=min(texture2D(tC,v+t*float(i)*.4).rgb,vec3(12.));c=mix(c,s/7.,smoothstep(.05,.3,r)*.8);}}
  if(uK>0.){float d0=L(v),c0=abs(coc(d0));vec3 s=c;float w=1.;float r=.034;
   for(int i=1;i<200;i++){if(i>=uTap)break;float f=sqrt(float(i)/float(uTap))*r,a=float(i)*2.39996;vec2 o=vec2(cos(a)/uA,sin(a))*f,p=v+o;float d=L(p),k=abs(coc(d));if(d>d0)k=min(k,c0*1.6);float m=smoothstep(f*.85-.0012,f*1.05+.0006,k);vec3 q=min(texture2D(tC,p).rgb,vec3(9.));s+=q*m;w+=m;}
   c=mix(c,s/w,smoothstep(.0006,.002,max(c0,(w-1.)/float(uTap)*.05)));}
  else if(uMB>0.){float z=texture2D(tD,v).r,l=L(v);if(l>.9){vec4 w=uIVP*vec4(vec3(v,z)*2.-1.,1.);w/=w.w;vec4 o=uPVP*w;vec2 d=clamp((v-(o.xy/o.w*.5+.5))*uMB,vec2(-.035),vec2(.035));if(length(d)>.0008){float n=1.,j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5);for(int i=1;i<9;i++){vec2 p=v-d*((float(i)+j-.5)/8.-.5);if(L(p)<.9)continue;c+=min(texture2D(tC,p).rgb,vec3(20.));n+=1.;}c/=n;}}}
  if(uK<=0.){vec2 e=1./vec2(textureSize(tC,0));vec3 a=min(texture2D(tC,v+vec2(e.x,0.)).rgb,vec3(30.)),b=min(texture2D(tC,v-vec2(e.x,0.)).rgb,vec3(30.)),g=min(texture2D(tC,v+vec2(0.,e.y)).rgb,vec3(30.)),h=min(texture2D(tC,v-vec2(0.,e.y)).rgb,vec3(30.));vec3 lo=min(min(a,b),min(g,h)),hi=max(max(a,b),max(g,h));c=clamp(c+(c-(a+b+g+h)*.25)*uSharp*3.,min(lo,c)*.85,max(hi,c)*1.12);}
  c+=texture2D(tB,v).rgb*(.07+uAlt*.12)+texture2D(tB2,v).rgb*(.09+uAlt*.2);
  c*=uE;vec2 q=(v-.5)*vec2(min(uA,1.6),1.);c*=1.-uVig*smoothstep(.25,.95,length(q)*1.25);
  c=aces(c*.82);c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
  float g=dot(c,vec3(.27,.63,.1));c=mix(vec3(g),c,uSat);c=(c-.5)*uCon+.5;c=c*uHi+uSh*(1.-g);c=mix(c,vec3(.5),uLift*2.*(1.-g));
  if(uAlt>0.){vec2 q=vV;float l=smoothstep(.75,0.,length((q-vec2(1.02,.12))*vec2(1.,1.5)))*.42+smoothstep(.5,0.,length((q-vec2(-.04,.9))*vec2(1.6,1.)))*.26;c=1.-(1.-c)*(1.-l*vec3(1.,.42,.12));vec2 o=vV-.5;c*=1.-.6*smoothstep(.12,.6,dot(o,o)*1.6);c=c*vec3(1.05,1.,.88)+vec3(.02,.008,0.);}
  float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+uT)*43758.5453)-.5;c+=n*(.008+uG);gl_FragColor=vec4(c,1.);}` });
const pScene = new THREE.Scene(), pCam = new THREE.Camera(); { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post); m.frustumCulled = false; pScene.add(m); }
let LODt = 0, main = null, VW = 1, VH = 1, tier = state.q === 'auto' ? (touch ? 'mittel' : 'hoch') : state.q; const fr = { x: 0, y: 0, w: 1, h: 1 }; G.sc = state.q !== 'auto' && [1, .91, .83, .75, .68].includes(state.sc?.[tier]) ? state.sc[tier] : 1; G.pr = 1;
function resize() { VW = IW(); VH = IH(); layout(); build(); }
let sucher = null; const bau = { k: '', s: '' };
// Zeichenfläche und Hauptbild ändern sich nur bei neuer Bildschirmgröße oder Qualität. Der Sucher zeichnet in einen Ausschnitt derselben Fläche, so bleibt nach dem Fotomodus alles wie vorher
function build() {
  const Q = QU[tier], on = ph.on, pr = Math.min(devicePixelRatio || 1, Q.pr), ps = pr * G.sc, kl = Q.kl || 1, z = [VW, VH, pr].join(), k = [z, G.sc, tier].join(); G.pr = ps; G.vh = on ? fr.h : VH;
  if (bau.z !== z) { bau.z = z; rn.setPixelRatio(pr); rn.setSize(VW, VH, false); Object.assign(cv.style, { left: 0, top: 0, width: '100%', height: '100%' }); }
  if (bau.k !== k) { bau.k = k; bau.s = ''; main?.dispose(); main = pipe(Math.round(VW * ps * kl), Math.round(VH * ps * kl), Q);
    if (sun.shadow.mapSize.x !== Q.sh) { sun.shadow.mapSize.set(Q.sh, Q.sh); sun.shadow.map?.dispose(); sun.shadow.map = null; } if (water.rt.width !== Q.ref) water.rt.setSize(Q.ref, Q.ref); U.uPom.value = Q.pom; grass.userData.n = Math.round(36000 * Q.grass); }
  const s = on ? fr.w + 'x' + fr.h : ''; if (bau.s !== s || on && !sucher) { bau.s = s; sucher?.dispose(); sucher = on ? pipe(Math.round(fr.w * ps), Math.round(fr.h * ps), Q) : null; }
  post.uniforms.uSharp.value = !on && kl < 1 ? .34 : .16; pvpOk = false; G.refl = true; LODt = 0;
}
const wide = () => VW > VH && VH <= 560;
function layout() {
  if (!ph.on) return; if (!ph.own) { ph.asp = VW > VH ? 0 : 1; $('asp').textContent = ASP[ph.asp][0]; } const a = ASP[ph.asp][1], cs = getComputedStyle(document.documentElement), L = wide(); let x0, x1, y0, y1;
  if (L) { const m = Math.max(RB($('vtop')).right, VW - RB($('tabs')).left) + 4; x0 = m; x1 = VW - m; y0 = 34; y1 = VH - 20; } else { x0 = 0; x1 = VW; y0 = RB($('vtop')).bottom + 8; y1 = RB($('pan')).top; }
  let w = x1 - x0, h = y1 - y0; w / h > a ? w = h * a : h = w / a; w = Math.round(w); h = Math.round(h); Object.assign(fr, { w, h, x: Math.round((x0 + x1 - w) / 2), y: Math.round((y0 + y1 - h) / 2) }); Object.assign($('fr').style, { left: fr.x + 'px', top: fr.y + 'px', width: w + 'px', height: h + 'px' }); { const a = fr.x, b = fr.y, c = a + fr.w, d = b + fr.h; $('geh').style.clipPath = `polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,${a}px ${b}px,${c}px ${b}px,${c}px ${d}px,${a}px ${d}px,${a}px ${b}px)`; }
  $('af').style.left = ph.fx * 100 + '%'; $('af').style.top = ph.fy * 100 + '%';
}
const frameFov = () => { if (ob().fi) { const a = ASP[ph.asp][1]; return 2 * Math.atan(2.475 / Math.sqrt(1 + a * a)); } const a = ASP[ph.asp][1], h = a >= 1 ? 36 / a : 36; return 2 * Math.atan(h / 2 / ph.f); };
const kOf = () => ph.N ? (ph.f / 1000) ** 2 / ph.N / .024 * ob().k * (ph.f < 60 ? 2.6 : 1.5) * .5 * (1 / 1) : 0;
function camSet() {
  const bob = Math.sin(pl.bob * 2) * .02 * Math.min(1, pl.v / 1.6) * (ph.on ? .35 : 1); cam.position.set(pl.x, pl.y + pl.eye + bob, pl.z); cam.rotation.set(pl.pitch, pl.yaw, 0); cam.clearViewOffset();
  if (ph.on) { cam.fov = frameFov() * 180 / PI; cam.aspect = fr.w / fr.h; } else { cam.fov = VW > VH ? 62 : 74; cam.aspect = VW / VH; } cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
}
function look(film) { const F = FILM[film], u = post.uniforms; u.uSat.value = F[1]; u.uCon.value = F[2]; u.uSh.value.set(...F[3]); u.uHi.value.set(...F[4]); u.uLift.value = F[5]; }
const autoE = () => lerp(2.5, 1.05, sstep(-.2, .15, sunDir.y));
const pvp = new THREE.Matrix4(); let pvpOk = false;
function draw(c, p, aspect, photo) {
  const u = post.uniforms, k = photo || ph.on; if (photo || G.refl) { reflect(rn, c); G.refl = false; } body.ghost(true); rn.setRenderTarget(p.rt); rn.render(scene, c); runPasses(rn, p, c, sky.L); rn.setRenderTarget(G.ziel || null);
  u.tC.value = p.hdr.texture; u.tD.value = p.rt.depthTexture; u.tB.value = p.b.texture; u.tB2.value = p.c.texture; u.uA.value = aspect; u.uE.value = autoE() * (k ? 2 ** ph.ev : 1); u.uVig.value = photo ? .18 : ph.on ? 0 : .22; u.uG.value = k && ph.film > 3 ? .035 : 0; u.uTap.value = photo ? 150 : p.q.tap;
  _m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); if (!photo) { u.uMB.value = state.mb && !ph.on && pvpOk && playing ? clamp(.016 / Math.max(rawDt, .008), .3, 1) * .7 : 0; u.uIVP.value.copy(_m).invert(); u.uPVP.value.copy(pvp); pvp.copy(_m); pvpOk = true; } else u.uMB.value = 0;
  u.uFi.value = k && ob().fi ? 1 : 0; u.uAlt.value = k && ob().alt ? 1 : 0; u.uK.value = k ? kOf() : 0; u.uF.value.set(k ? ph.fx : .5, k ? 1 - ph.fy : .5); look(k ? ph.film : 0); if (ph.on && !photo) { rn.setClearColor(RAND, 1); rn.setViewport(fr.x, VH - fr.y - fr.h, fr.w, fr.h); rn.render(pScene, pCam); rn.setViewport(0, 0, VW, VH); rn.setClearColor(0, 1); } else rn.render(pScene, pCam);
}
const RAND = new THREE.Color('#1d2a1c');
let rawDt = .016;
// Kamera-Display: eigenes Bild durch das Objektiv
const lens = new THREE.PerspectiveCamera(40, 1.56, .05, 2600), lensRT = new THREE.WebGLRenderTarget(288, 184, { type: THREE.HalfFloatType });
function lensDraw() {
  body.g.updateMatrixWorld(true); lens.position.set(-.008, 0, -.1).applyMatrix4(body.v.matrixWorld); body.v.getWorldQuaternion(lens.quaternion); lens.fov = 2 * Math.atan(12 / ph.f) * 180 / PI; lens.updateProjectionMatrix(); lens.updateMatrixWorld(); lens.matrixWorldInverse.copy(lens.matrixWorld).invert();
  const sn = rn.shadowMap.needsUpdate; rn.shadowMap.needsUpdate = false; body.hide(); const sm = U.uPom.value; U.uPom.value = 0; flowers.visible = false; grob(true); const nl = grass.children.map(m => m.geometry.instanceCount); grass.children.forEach((m, i) => m.geometry.instanceCount = i ? nl[i] >> 2 : nl[i] >> 1); rn.setRenderTarget(lensRT); rn.render(scene, lens); rn.setRenderTarget(null); U.uPom.value = sm; flowers.visible = true; grob(false); grass.children.forEach((m, i) => m.geometry.instanceCount = nl[i]); body.ghost(true); rn.shadowMap.needsUpdate = sn;
}

/* ---------- Bewegung ---------- */
const keys = {}, stick = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, lk = { id: null }; let open = null, playing = false;
function platY(x, z) { for (const p of plats) { const dx = x - p.x, dz = z - p.z; if (Math.abs(dx * p.c - dz * p.s) < p.hw && Math.abs(dx * p.s + dz * p.c) < p.hd) return p.y; } return -99; }
const floorY = (x, z) => Math.max(hAt(x, z) + (roadD(x, z) < 4 ? .2 : 0), platY(x, z));
function move(dt) {
  let mx = stick.dx, my = stick.dy; if (keys.KeyA || keys.ArrowLeft) mx = -1; if (keys.KeyD || keys.ArrowRight) mx = 1; if (keys.KeyW || keys.ArrowUp) my = -1; if (keys.KeyS || keys.ArrowDown) my = 1;
  let m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; m = 1; } if (open || !playing) m = mx = my = 0;
  const key = !stick.id && m, run = (pl.run || keys.ShiftLeft || keys.ShiftRight) && !pl.duck && !ph.on, sp = m * (pl.duck ? .8 : ph.on ? .9 : run ? 3.9 : 1.75) * state.spd / 100; pl.v = lerp(pl.v, sp, 1 - Math.exp(-dt * 6)); if (m > .05) { pl.mx = mx / m; pl.my = my / m; }
  if (pl.v > .03) {
    const s = Math.sin(pl.yaw), c = Math.cos(pl.yaw), X = pl.mx || 0, Y = pl.my || 0, dx = (X * c + Y * s) * pl.v * dt, dz = (-X * s + Y * c) * pl.v * dt;
    if (pl.up) { pl.x = clamp(pl.x + dx, TOWER.x - 2.05, TOWER.x + 2.05); pl.z = clamp(pl.z + dz, TOWER.z - 2.05, TOWER.z + 2.05); }
    else {
      const can = (x, z) => { const h = floorY(x, z); return h > -.55 && h - pl.y < 1.15 && Math.hypot(x, z) < 592 && (h - pl.y) < .25 + Math.hypot(x - pl.x, z - pl.z) * 2.2 + (platY(x, z) > -9 ? 1 : 0); };
      if (can(pl.x + dx, pl.z)) pl.x += dx; if (can(pl.x, pl.z + dz)) pl.z += dz; push();
    }
    if (pl.ground) { const b = Math.floor(pl.bob / PI); pl.bob += pl.v * dt * (pl.v > 2.6 ? 2.6 : 3.9); if (Math.floor(pl.bob / PI) !== b) step(); }
  }
  const g = pl.up ? TOWER.y : floorY(pl.x, pl.z); pl.vy -= 16 * dt; pl.y += pl.vy * dt; pl.ground = false; if (pl.y <= g) { pl.y = pl.y < g - .02 ? Math.min(g, pl.y + Math.max((g - pl.y) * Math.min(1, dt * 18), 0)) : g; if (pl.y < g - .5) pl.y = g - .5; pl.vy = 0; pl.ground = true; } else if (pl.vy < 0 && pl.y - g < .3) { pl.y = lerp(pl.y, g, Math.min(1, dt * 18)); pl.ground = true; if (pl.y - g < .02) pl.vy = 0; else pl.vy = Math.max(pl.vy, -1); }
  pl.eye = lerp(pl.eye, pl.duck ? .9 : 1.68, 1 - Math.exp(-dt * 9));
}
function push() {
  const R = .35, i = Math.floor(pl.x / 8), j = Math.floor(pl.z / 8); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const c of hashC.get((i + a + 200) * 1000 + j + b + 200) || []) { const dx = pl.x - c[0], dz = pl.z - c[1], d = Math.hypot(dx, dz), m = c[2] + R; if (d < m && d > .001 && !(c[3] === 0 && pl.y > hAt(c[0], c[1]) + .8)) { pl.x = c[0] + dx / d * m; pl.z = c[1] + dz / d * m; } }
  for (const q of rects) { const dx = pl.x - q.x, dz = pl.z - q.z, u = dx * q.c - dz * q.s, v = dx * q.s + dz * q.c, a = q.hw + R - Math.abs(u), b = q.hd + R - Math.abs(v); if (a > 0 && b > 0) { let U2 = u, V2 = v; a < b ? U2 = Math.sign(u) * (q.hw + R) : V2 = Math.sign(v) * (q.hd + R); pl.x = q.x + U2 * q.c + V2 * q.s; pl.z = q.z - U2 * q.s + V2 * q.c; } }
}
const runT = () => { pl.run = !pl.run; if (pl.run && pl.duck) duck(); const b = $('bRun'); b.setAttribute('aria-pressed', pl.run); b.style.background = pl.run ? 'var(--w)' : ''; b.style.color = pl.run ? 'var(--k)' : ''; };
const jump = () => { if (pl.duck) return duck(); if (pl.ground && !pl.up) { SFX.sprung(); pl.vy = 4.3; pl.y += .31; pl.ground = false; } };
const duck = () => { SFX.hocke(); pl.duck = !pl.duck; if (pl.duck && pl.run) runT(); for (const b of [$('bDuck'), $('vduck')]) { b.setAttribute('aria-pressed', pl.duck); b.style.background = pl.duck ? 'var(--w)' : ''; b.style.color = pl.duck ? 'var(--k)' : ''; } };
pad.addEventListener('pointerdown', e => {
  if (!playing || open) return; try { pad.setPointerCapture(e.pointerId); } catch { } audio();
  if (e.pointerType !== 'mouse' && PX(e) < VW * .42 && stick.id === null && (!ph.on || PY(e) > fr.y + fr.h * .3)) { stick.id = e.pointerId; stick.x = PX(e); stick.y = PY(e); const s = $('stick'); s.hidden = false; s.style.left = PX(e) + 'px'; s.style.top = PY(e) + 'px'; s.firstChild.style.transform = ''; }
  else if (lk.id === null) { lk.id = e.pointerId; lk.x = PX(e); lk.y = PY(e); }
  if (e.pointerId === stick.id || e.pointerId === lk.id) { const o = e.pointerId === stick.id ? stick : lk; o.t0 = performance.now(); o.sx = PX(e); o.sy = PY(e); }
});
pad.addEventListener('pointermove', e => {
  if (e.pointerId === stick.id) { let dx = (PX(e) - stick.x) / 52, dy = (PY(e) - stick.y) / 52, m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } if (m < .12) dx = dy = 0; stick.dx = dx; stick.dy = dy; $('stick').firstChild.style.transform = `translate(${dx * 44}px,${dy * 44}px)`; if (m > .5) $('hint').hidden = true; }
  else if (e.pointerId === lk.id) { const k = ph.on ? cam.fov * PI / 180 / fr.h * 1.15 : .0052; pl.yaw -= (PX(e) - lk.x) * k; pl.pitch = clamp(pl.pitch - (PY(e) - lk.y) * k, -1.5, 1.5); lk.x = PX(e); lk.y = PY(e); }
});
const up = e => {
  const o = e.pointerId === stick.id ? stick : e.pointerId === lk.id ? lk : null; if (!o) return;
  if (ph.on && performance.now() - o.t0 < 280 && Math.hypot(PX(e) - o.sx, PY(e) - o.sy) < 9) { const x = (PX(e) - fr.x) / fr.w, y = (PY(e) - fr.y) / fr.h; if (x > 0 && x < 1 && y > 0 && y < 1) { ph.fx = clamp(x, .03, .97); ph.fy = clamp(y, .03, .97); layout(); SFX.fokus(); if (!ph.N) { ph.tab === 'blende' || toast('Schärfepunkt gesetzt. Öffne die Blende für Unschärfe.'); } } }
  o.id = null; if (o === stick) { stick.dx = stick.dy = 0; $('stick').hidden = true; }
};
const los = () => { stick.id = lk.id = null; stick.dx = stick.dy = 0; $('stick').hidden = true; };
pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
pad.addEventListener('wheel', e => { if (ph.on) { ph.f = clamp(ph.f * Math.exp(-e.deltaY * .0012), ob().a, ob().b); ph.tab = 'zoom'; tabs(); } }, { passive: true });
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('contextmenu', e => { if (e.target.id !== 'big') e.preventDefault(); });
addEventListener('keydown', e => { if (e.repeat && e.code !== 'Space') { keys[e.code] = 1; return; } if (e.metaKey || e.ctrlKey) return; keys[e.code] = 1; if (e.code === 'Escape') { if (open) return closeSheet(); if (ph.on) return photo(false); if (playing) return menue(); } if (!playing || open || /INPUT/.test(document.activeElement.tagName) && /Arrow/.test(e.code)) return; if (/Arrow|Space/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (e.code === 'Space') ph.on ? shoot() : jump(); if (e.code === 'KeyC') duck(); if (e.code === 'KeyE' || e.code === 'KeyF') photo(!ph.on); if (e.code === 'KeyR' && !$('use').hidden) $('use').click(); if (e.code === 'KeyM') sheet('map'); });
addEventListener('keyup', e => keys[e.code] = 0); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });

/* ---------- Motive ---------- */
const P3 = (x, y, z) => new V3(x, y, z), aniP = id => () => ANI.filter(a => a.id === id && a.on).map(a => a.g.position.clone().add(P3(0, a.S.h * a.sc * 1.2, 0)));
const MOT = [
  ['reh', 'Reh', aniP('reh'), 1.4, .07], ['fuchs', 'Fuchs', aniP('fuchs'), .6, .05], ['hase', 'Hase', aniP('hase'), .45, .045], ['schaf', 'Schafe', aniP('schaf'), 1.1, .07], ['ente', 'Ente', () => DUCKS.filter(d => d.on).map(d => d.o.position), .5, .035], ['falter', 'Schmetterling', () => flies.userData.on ? flies.pos : [], .13, .025], ['vogel', 'Vogelschwarm', () => birds.userData.on ? [birds.p0, birds.p1] : [], 9, .05],
  ['auto', 'Auto in Fahrt', () => CARS.map(c => c.g.position.clone().add(P3(0, 1, 0))), 2, .06], ['ballon', 'Heißluftballon', () => [balloon.position.clone().add(P3(0, 9, 0))], 22, .07], ['muehle', 'Windmühle', () => [P3(152, hAt(152, 120) + 9, 120)], 16, .16], ['kirche', 'Kirche', () => [P3(110, hAt(118, -14) + 13, -21)], 22, .16], ['turm', 'Aussichtsturm', () => pl.up ? [] : [P3(TOWER.x, TOWER.y + 1, TOWER.z)], 18, .13], ['kreis', 'Steinkreis', () => [P3(62, hAt(62, -262) + 1.6, -262)], 9, .12], ['steg', 'Bootssteg', () => [PIER], 10, .1]];
const SPEC = [['abend', 'Sonne am Horizont', c => sunDir.y > -.05 && sunDir.y < .17 && wx.fog < .5 && wx.cloud < .8 && inF(c, c.position.clone().addScaledVector(sunDir, 900))], ['sterne', 'Sternenhimmel', () => U.uNight.value > .6 && pl.pitch > .12], ['nebel', 'Wald im Nebel', () => wx.fog > .45 && splatForest()], ['schnee', 'Wald im Schnee', () => wx.sn > .4 && splatForest()]];
SPEC.push(['regenbogen', 'Regenbogen', c => HI.bo > .3 && bogenP().some(d => inF(c, c.position.clone().addScaledVector(d, 900)))], ['polar', 'Polarlicht', c => HI.au > .3 && [-.5, 0, .5].some(a => inF(c, c.position.clone().add(new V3(Math.sin(a), .3, -Math.cos(a)).multiplyScalar(900))))], ['schnuppe', 'Sternschnuppe', c => HI.m.t < 1.3 && [.2, .5, .8].some(f => inF(c, c.position.clone().addScaledVector(HI.m.a.clone().lerp(HI.m.b, f).normalize(), 900)))], ['feuer', 'Lagerfeuer', c => FEU.k > .5 && FEU.o.position.distanceTo(c.position) < 16 && inF(c, FEU.o.position.clone().add(new V3(0, .5, 0)))]);
const ALLM = [...MOT, ...SPEC], splatForest = () => TREES.some(t => { const dx = t.x - pl.x, dz = t.z - pl.z, d = Math.hypot(dx, dz); return d < 45 && (-dx * Math.sin(pl.yaw) - dz * Math.cos(pl.yaw)) / d > .8; });
const inF = (c, p) => { const q = p.clone().project(c); return q.z < 1 && q.z > -1 && Math.abs(q.x) < .95 && Math.abs(q.y) < .95; };
function clear(a, b) { const inR = (q, x, z) => { const u = (x - q.x) * q.c - (z - q.z) * q.s, v = (x - q.x) * q.s + (z - q.z) * q.c; return Math.abs(u) < q.hw && Math.abs(v) < q.hd; }, RB2 = rects.filter(q => q.hw > 2 && !inR({ ...q, hw: q.hw + 3, hd: q.hd + 3 }, b.x, b.z) && Math.hypot(q.x - a.x, q.z - a.z) < 90); const d = b.clone().sub(a), L = d.length(), n = Math.min(260, Math.ceil(L / 1.5)); for (let i = 1; i < n; i++) { const f = i / n; if (f * L > L - 2.5) break; const x = a.x + d.x * f, y = a.y + d.y * f, z = a.z + d.z * f, g = hAt(x, z); if (y < g || y < g + 6.5 && RB2.some(q => inR(q, x, z))) return false; if (y < g + 9 && f * L > 1.5) for (const c of hashC.get(hk(x, z)) || []) if (c[3] && Math.hypot(c[0] - x, c[1] - z) < c[2] + .1) return false; } return true; }
function motifs(c) { const r = [], tan = 2 * Math.tan(c.fov * PI / 360); for (const [id, n, get, size, min] of MOT) for (const p of get()) { if (!p || !inF(c, p)) continue; const d = p.distanceTo(c.position); if (size / d / tan < min || d > 700) continue; if (!clear(c.position, p)) continue; r.push(id); break; } for (const [id, n, f] of SPEC) if (f(c)) r.push(id); return r; }

/* ---------- Fotografieren und Album ---------- */
let DB = null, shots = [], cur = null, busy = false; const urls = new Map();
const dbOpen = () => new Promise(r => { try { const q = indexedDB.open('waldlicht', 1); q.onupgradeneeded = () => q.result.createObjectStore('p', { keyPath: 'id' }); q.onsuccess = () => r(q.result); q.onerror = () => r(null); } catch { r(null); } });
const dbDo = (m, v) => new Promise(r => { if (!DB) return r(null); try { const t = DB.transaction('p', m === 'getAll' ? 'readonly' : 'readwrite'), q = t.objectStore('p')[m](v); if (m === 'getAll') q.onsuccess = () => r(q.result); else t.oncomplete = () => r(true); q.onerror = () => r(null); t.onabort = () => r(null); } catch { r(null); } });
const url = s => { if (!urls.has(s.id)) urls.set(s.id, URL.createObjectURL(new Blob([s.buf], { type: 'image/jpeg' }))); return urls.get(s.id); };
const klein = async q => { const k = 420 / Math.max(q.width, q.height), c = document.createElement('canvas'); c.width = Math.round(q.width * k); c.height = Math.round(q.height * k); const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(q, 0, 0, c.width, c.height); const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .8)); c.width = c.height = 0; return b ? await b.arrayBuffer() : null; };
const urlK = s => { if (!s.k) return url(s); const i = 'k' + s.id; if (!urls.has(i)) urls.set(i, URL.createObjectURL(new Blob([s.k], { type: 'image/jpeg' }))); return urls.get(i); };
const hhmm = t => { const m = Math.round(t * 60) % 1440; return String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
async function shoot() {
  if (busy || !ph.on) return; busy = true; body.raise = 1; audio(); SFX.klick(); const bl = $('blk'); bl.classList.remove('f'); void bl.offsetWidth; bl.classList.add('f');
  const a = ASP[ph.asp][1], LG = touch ? 1920 : 2160, w = Math.round(a >= 1 ? LG : LG * a), h = Math.round(a >= 1 ? LG / a : LG), c2 = document.createElement('canvas'); c2.width = w; c2.height = h; let id, wert;
  try {
    pcam.position.copy(cam.position); pcam.rotation.copy(cam.rotation); pcam.fov = frameFov() * 180 / PI; pcam.aspect = a; pcam.updateProjectionMatrix(); pcam.updateMatrixWorld(); pcam.matrixWorldInverse.copy(pcam.matrixWorld).invert();
    // Das Foto entsteht in einem eigenen Puffer. Die Zeichenfläche bleibt unangetastet und der Speicher des Suchers wird vorher frei, sonst bremst iOS danach dauerhaft
    sucher?.dispose(); post.uniforms.uSharp.value = .16; const Q = QU[tier], sf = ob().fi ? 1.35 : 1, r = pipe(Math.round(w * sf), Math.round(h * sf), { ...Q, ms: ob().fi ? 2 : 4, ao: Math.max(Q.ao, 10), vol: Math.max(Q.vol, 22), half: .5 }), z = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }), px = new Uint8Array(w * h * 4);
    try { if (tier === 'sparsam') U.uPom.value = 8; cull(cam, Math.max(1, ph.f / 30) * 2.3, true); setVis('main'); G.ziel = z; draw(pcam, r, a, true); rn.readRenderTargetPixels(z, 0, 0, w, h, px); } finally { G.ziel = null; rn.setRenderTarget(null); r.dispose(); z.dispose(); U.uPom.value = Q.pom; post.uniforms.uSharp.value = .16; LODt = 0; G.refl = true; pvpOk = false; camSet(); }
    const I = new ImageData(w, h), l = w * 4; for (let y = 0; y < h; y++) I.data.set(px.subarray((h - 1 - y) * l, (h - y) * l), y * l); for (let q = 3; q < I.data.length; q += 4) I.data[q] = 255; c2.getContext('2d', { willReadFrequently: true }).putImageData(I, 0, 0); id = motifs(pcam); wert = bewerte(pcam, id);
  } catch (e) { console.error(e); busy = false; return toast('Das Foto hat nicht geklappt. Versuch es noch einmal.'); }
  const b = await new Promise(r => c2.toBlob(r, 'image/jpeg', .92)), k = b && await klein(c2); c2.width = c2.height = 0; if (!b) { busy = false; return toast('Das Foto hat nicht geklappt. Versuch es noch einmal.'); }
  state.n++; const s = { id: Date.now(), n: state.n, k, a, buf: await b.arrayBuffer(), t: state.t, f: Math.round(ph.f), N: ph.N, film: FILM[ph.film][0], m: id, st: wert[0], ob: ob().n }; shots.unshift(s); dbDo('put', s).then(ok => { if (!ok && !shoot.w) { shoot.w = 1; toast('Fotos bleiben hier nur bis zum Schließen erhalten. Speichere sie im Album.'); } });
  const af = auftraege(id, wert[0]), neu = id.filter(i => !state.got.includes(i)); if (af.length) { SFX.motiv(); state.got.push(...neu); toast('Auftrag erledigt: ' + af.map(a => a[1]).join(', ')); } else if (!neu.length) toast('★'.repeat(wert[0]) + '☆'.repeat(3 - wert[0]) + (wert[1].length ? '  ' + wert[1].join(', ').replace(/^./, q => q.toUpperCase()) : '')); else { SFX.motiv(); state.got.push(...neu); toast('Neues Motiv: ' + neu.map(i => ALLM.find(m => m[0] === i)[1]).join(', ')); } saveS(); thumb(); info(); busy = false;
}
const thumb = () => $('thumb').style.backgroundImage = shots[0] ? `url(${urlK(shots[0])})` : '';
const datei = s => new File([s.buf], `waldlicht-${String(s.n).padStart(4, '0')}.jpg`, { type: 'image/jpeg' });
$('alle').onclick = async () => {
  const F = shots.map(datei); try { if (touch && navigator.canShare?.({ files: F })) { await navigator.share({ files: F }); toast(F.length + ' Fotos gesichert'); } else if (dl) { for (const f of F) await dl.save({ filename: f.name, data: f }); SFX.sichern(); toast(F.length + ' Fotos gesichert'); } else { for (const s of shots) { const a = document.createElement('a'); a.href = url(s); a.download = datei(s).name; a.click(); await new Promise(r => setTimeout(r, 250)); } SFX.sichern(); } }
  catch (e) { if (e?.name !== 'AbortError') toast('Das hat nicht geklappt. Sichere die Fotos einzeln.'); } };
$('rein').onclick = () => $('datei').click();
$('datei').onchange = async e => { const F = [...e.target.files]; e.target.value = ''; let n = 0; for (const f of F) try { const bm = await createImageBitmap(f), k = Math.min(1, 2160 / Math.max(bm.width, bm.height)), c = document.createElement('canvas'); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)), kl = await klein(c); state.n++; const s = { id: Date.now() + n, n: state.n, buf: await b.arrayBuffer(), t: null, f: 0, N: 0, film: 'Zurückgeholt', m: [], k: kl, a: c.width / c.height }; shots.unshift(s); await dbDo('put', s); n++; } catch { } saveS(); album(); thumb(); if (n) { SFX.sichern(); toast(n === 1 ? '1 Foto zurückgeholt' : n + ' Fotos zurückgeholt'); } };
// ---- Album: ein echtes Buch auf dem Tisch, ein Foto pro Seite ----
let ai = 0, dreht = false; const BL = document.querySelectorAll('#buch .blatt'), mot = i => ALLM.find(m => m[0] === i)?.[1];
function seite(el, s) {
  const im = el.querySelector('img'), F = el.querySelector('figure'), st = el.querySelector('.stempel'); el.classList.toggle('leer', !s); el.querySelector('.nr').textContent = s ? `${shots.indexOf(s) + 1} von ${shots.length}` : ''; if (!s) { im.removeAttribute('src'); st.hidden = true; return; }
  const W = $('buch').clientWidth, H = $('buch').clientHeight, set = a => { const hoch = a < 1.1, u = hoch ? 46 : 34, breit = W > H * 1.3, mw = breit ? W - 2 * 128 : W - 64, mh = breit ? H - 38 : H - 190, h = Math.min(mh - u - 9, (mw - 18) / a); F.style.setProperty('--iw', Math.round(h * a) + 'px'); F.style.setProperty('--ih', Math.round(h) + 'px'); F.style.setProperty('--u', u + 'px'); };
  set(s.a || 1.5); im.onload = () => { const a = im.naturalWidth / im.naturalHeight; if (Math.abs(a - (s.a || 1.5)) > .01) { s.a = a; set(a); } }; im.src = url(s); im.alt = 'Foto ' + s.n;
  F.style.setProperty('--r', ((s.id * .618 % 1) * 2.4 - 1.2).toFixed(2) + 'deg'); F.classList.toggle('band', s.n % 2 === 0); const wo = mot(s.m[0]);
  el.querySelector('figcaption').textContent = [wo || (s.t == null ? 'Zurückgeholt' : 'Foto Nr. ' + s.n), s.t == null ? '' : hhmm(s.t) + ' Uhr', s.f ? s.f + ' mm' : '', s.t == null ? '' : s.film].filter(Boolean).join(', ') + (s.st ? '  ' + '★'.repeat(s.st) : ''); st.hidden = !wo; st.firstElementChild.textContent = wo || '';
}
function album(neu) {
  if (neu) { ai = 0; ueb(false); } ai = clamp(ai, 0, Math.max(0, shots.length - 1)); BL[1].hidden = true; seite(BL[0], shots[ai]); knoepfe(); $('links').hidden = ai < 1; vorladen(); $('alle').hidden = !shots.length; if (!$('ueb').hidden) ueb(true);
  $('fi').textContent = !DB ? 'Dein Browser speichert hier nichts dauerhaft. Sichere deine Fotos, bevor du schließt.' : 'Updates lassen dein Album in Ruhe. Nur wenn du die App vom Home-Bildschirm löschst, ist es weg. Sichere die Fotos vorher.';
  $('mh').textContent = `Motive: ${state.got.length} von ${ALLM.length} gefunden`; $('mot').innerHTML = ALLM.map(m => `<li class="${state.got.includes(m[0]) ? 'ok' : ''}">${m[1]}</li>`).join('');
}
function knoepfe() { const n = shots.length; cur = shots[ai] || null; $('zur').disabled = ai <= 0; $('vor').disabled = ai >= n - 1; $('zur').hidden = $('vor').hidden = n < 2; $('tun').hidden = !n; $('del').textContent = 'Löschen'; }
// Die Seite besteht aus schmalen Streifen, die sich nacheinander drehen: So biegt sie sich wie echtes Papier und legt sich links ab
const FL = { t: 0, d: 1, n: 16, S: null, von: 0 };
function legen(t) {
  FL.t = t; const n = FL.n; let vor = 0, w0 = 0; for (let i = 0; i < n; i++) { const u = i / (n - 1), q = clamp(t * 1.42 - .42 * (1 - u) * (1 - .35 * t), 0, 1), e = q * q * (3 - 2 * q), a = -180 * e, s = FL.S[i], w = Math.abs(Math.sin(a * PI / 180)); s.e.style.transform = `rotateY(${(a - vor).toFixed(2)}deg)`; if (!i) w0 = w; s.v.style.background = `linear-gradient(90deg,rgba(29,18,6,${(w0 * .4).toFixed(3)}),rgba(29,18,6,${(w * .4).toFixed(3)}))`; s.h.style.background = `linear-gradient(90deg,rgba(29,18,6,${(.07 + w0 * .4).toFixed(3)}),rgba(29,18,6,${(.07 + w * .4).toFixed(3)}))`; vor = a; w0 = w; }
  const k = Math.sin(clamp(t, 0, 1) * PI); $('schat').style.opacity = (k * .6).toFixed(3); $('schat').style.transform = `scaleX(${Math.max(.02, Math.abs(Math.cos(t * PI)) * .6 + .4).toFixed(3)})`;
}
function bauStreifen(s) {
  const V = BL[1]; V.hidden = false; seite(V, s); const F = $('flip'), w = V.clientWidth, n = FL.n, b = w / n; F.replaceChildren(); FL.S = []; let P = F;
  for (let i = 0; i < n; i++) { const e = document.createElement('div'), v = document.createElement('div'), c = V.cloneNode(true), r = document.createElement('div'), sv = document.createElement('i'), sh = document.createElement('i'); e.className = 'st'; e.style.cssText = `left:${i ? b : 0}px;width:${b + .7}px`; v.className = 'sv'; r.className = 'sr'; c.hidden = false; c.style.cssText = `inset:0 auto 0 ${-i * b}px;width:${w}px`; c.querySelectorAll('img').forEach(m => m.decoding = 'sync'); r.style.backgroundPosition = `${-i * b}px 0`; r.style.backgroundSize = `${w}px 100%`; v.append(c, sv); r.append(sh); e.append(v, r); P.append(e); P = e; FL.S.push({ e, v: sv, h: sh }); }
  V.hidden = true; F.hidden = false;
}
const warteBild = el => { const m = el.querySelector('img'); return m?.src ? Promise.race([m.decode().catch(() => { }), new Promise(r => setTimeout(r, 350))]) : 0; };
// Vorwärts wird die aktuelle Seite nach links gelegt, rückwärts kommt die linke zurück
function anheben(d) { const j = ai + d; if (dreht || j < 0 || j >= shots.length) return false; dreht = true; FL.d = d; FL.von = ai; $('buch').classList.add('dreht'); bauStreifen(shots[d > 0 ? ai : j]); legen(d > 0 ? 0 : 1); if (d > 0) seite(BL[0], shots[j]); else if (j === 0) $('links').hidden = true; if (d > 0 && ai === 0) $('links').hidden = true; return true; }
function fallen(fertig, dauer = 620) {
  const a = FL.t, z = (FL.d > 0) === fertig ? 1 : 0, t0 = performance.now(), T = Math.max(140, dauer * Math.abs(z - a)); if (fertig) SFX.blatt();
  return new Promise(r => { const f = n => { if (!FL.S) return r(); const q = clamp((n - t0) / T, 0, 1), e = a > 0 && a < 1 ? 1 - (1 - q) ** 2.2 : q < .5 ? 2 * q * q : 1 - (-2 * q + 2) ** 2 / 2; legen(lerp(a, z, e)); if (q < 1) return requestAnimationFrame(f); ablegen(fertig).then(r); }; requestAnimationFrame(f); });
}
async function ablegen(fertig) { ai = fertig ? FL.von + FL.d : FL.von; if (FL.d < 0 || !fertig) { seite(BL[0], shots[ai]); await warteBild(BL[0]); } $('links').hidden = ai < 1; $('flip').hidden = true; $('flip').replaceChildren(); FL.S = null; $('schat').style.opacity = 0; BL[1].querySelector('img').removeAttribute('src'); knoepfe(); $('buch').classList.remove('dreht'); dreht = false; vorladen(); }
async function blatt(d) { if (!anheben(d)) return; await warteBild($('flip')); if (matchMedia('(prefers-reduced-motion: reduce)').matches) { legen(d > 0 ? 1 : 0); return ablegen(true); } await fallen(true, 760); }
// Nachbarfotos schon entpacken, damit beim Blättern nichts nachlädt
const VL = []; function vorladen() { VL.length = 0; for (const d of [1, -1]) { const s = shots[ai + d]; if (s) { const m = new Image(); m.src = url(s); m.decode?.().catch(() => { }); VL.push(m); } } }
$('vor').onclick = () => blatt(1); $('zur').onclick = () => blatt(-1);
{ let w = null, tipp = false; const S = $('buch'), B = () => BL[0].clientWidth * .92;
  S.addEventListener('pointerdown', e => { tipp = false; if (w && !w.z && !e.isPrimary && !w.p) { w.p = { id: e.pointerId, x: PX(e), y: PY(e) }; w.p.d = Math.hypot(w.p.x - w.lx, w.p.y - (w.ly ?? w.y)); return; } if (e.target.closest('button,#ueb') || w) return; w = { id: e.pointerId, x: PX(e), y: PY(e), t: performance.now(), f: e.target.closest('figure'), z: 0, lx: PX(e), v: 0 }; });
  addEventListener('pointermove', e => { if (w?.p) { if (e.pointerId === w.p.id) { w.p.x = PX(e); w.p.y = PY(e); } else if (e.pointerId === w.id) { w.lx = PX(e); w.ly = PY(e); } if (Math.hypot(w.p.x - w.lx, w.p.y - (w.ly ?? w.y)) < w.p.d * .72) { w = null; zumTisch(); } return; } if (!w || e.pointerId !== w.id) return; const x = PX(e), dx = x - w.x, dy = PY(e) - w.y; w.v = lerp(w.v, x - w.lx, .5); w.lx = x; if (!w.z && Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(dy)) { if (!anheben(dx < 0 ? 1 : -1)) { w = null; return; } w.z = 1; w.x = x; try { S.setPointerCapture(w.id); } catch { } } if (w?.z && FL.S) legen(clamp(FL.d > 0 ? -(x - w.x) / B() : 1 - (x - w.x) / B(), 0, 1)); });
  const ende = e => { if (!w || e.pointerId !== w.id) return; const o = w; w = null; if (o.z) { const p = FL.d > 0 ? FL.t : 1 - FL.t, s = o.v * -FL.d; fallen(e.type !== 'pointercancel' && (p > .38 || s > 3) && s > -4, 560); return; } tipp = e.type === 'pointerup' && o.f && performance.now() - o.t < 350; };
  addEventListener('pointerup', ende); addEventListener('pointercancel', ende); S.addEventListener('click', e => { if (tipp && e.target.closest('figure') && cur && !dreht) one(cur); tipp = false; }); }
addEventListener('keydown', e => { if (open === 'alb' && $('one').hidden && $('ueb').hidden) { if (e.code === 'ArrowRight') blatt(1); if (e.code === 'ArrowLeft') blatt(-1); } }); addEventListener('resize', () => open === 'alb' && seite(BL[0], shots[ai]));
// Übersicht: kleine Abzüge statt großer Bilder, das spart viel Speicher
async function ueb(an) {
  $('ueb').hidden = !an; $('buch').classList.toggle('ue', an); if (!an) return $('grid').replaceChildren();
  $('none').hidden = !!shots.length; const Z = shots.map((s, i) => { const b = document.createElement('button'), m = document.createElement('img'); m.alt = ''; m.style.aspectRatio = s.a || 1.5; b.style.setProperty('--r', ((s.id * .618 % 1) * 5 - 2.5).toFixed(1) + 'deg'); b.append(m); b.setAttribute('aria-label', 'Foto ' + s.n + ' aufschlagen'); b.onclick = () => { ai = i; ueb(false); SFX.blatt(); seite(BL[0], s); knoepfe(); $('links').hidden = ai < 1; vorladen(); }; return b; }); $('grid').replaceChildren(...Z);
  for (let i = 0; i < Z.length; i++) { const s = shots[i], m = Z[i].firstChild; if (!m.isConnected) return; if (!s.k) try { const bm = await createImageBitmap(new Blob([s.buf], { type: 'image/jpeg' })); s.a = bm.width / bm.height; s.k = await klein(bm); bm.close(); dbDo('put', s); } catch { } m.style.aspectRatio = s.a || 1.5; m.src = urlK(s); }
}
$('bUeb').onclick = () => { SFX.blatt(); ueb(true); }; $('bZu').onclick = () => { SFX.blatt(); ueb(false); };
function one(s) { $('gross').src = url(s); clearTimeout($('one').raus); $('one').classList.remove('weg'); $('one').hidden = false; } $('gross').onclick = () => closeSheet();
let dl = null; $('save').hidden = true; const HOW = touch ? 'Tipp: Halte das Foto gedrückt, um es direkt in deiner Fotos-App zu sichern.' : 'Tipp: Mit Rechtsklick auf das Foto kannst du es auch direkt speichern.'; $('how').textContent = HOW;
(async () => { try { dl = await window.claude?.use?.('downloads'); } catch { } $('save').hidden = !dl && !!window.claude; })();
$('save').onclick = async () => { const s = cur, name = `waldlicht-${String(s.n).padStart(4, '0')}.jpg`; try { if (!dl) { const f = new File([s.buf], name, { type: 'image/jpeg' }); if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] }); else { const a = document.createElement('a'); a.href = url(s); a.download = name; a.click(); } return; } await dl.save({ filename: name, data: new Blob([s.buf], { type: 'image/jpeg' }) }); SFX.sichern(); toast('Foto gesichert: ' + name); } catch (e) { if (e?.name !== 'AbortError') toast('Nicht gespeichert. Halte das Foto gedrückt, um es zu sichern.'); } };
$('del').onclick = async () => { if ($('del').textContent === 'Löschen') return $('del').textContent = 'Wirklich löschen?'; SFX.weg(); const w = cur; await dbDo('delete', w.id); shots = shots.filter(s => s !== w); for (const i of [w.id, 'k' + w.id]) { URL.revokeObjectURL(urls.get(i)); urls.delete(i); } album(); thumb(); };

/* ---------- Oberfläche ---------- */
let tt; function toast(s) { const o = $('toast'); o.textContent = s; o.hidden = false; clearTimeout(tt); tt = setTimeout(() => o.hidden = true, 3200); }
function photo(on) { if (on !== ph.on) SFX[on ? 'heben' : 'senken'](); ph.on = on; if (!on) ruhe = performance.now() + 1500; $('vf').hidden = !on; $('hud').hidden = on; $('hint').hidden = true; if (on) { ph.fx = ph.fy = .5; tabs(); info(); $('dial').classList.toggle('off', wide()); } resize(); LODt = 0; }
const TAB = { zoom: ['Zoom', 0, 100, 1, () => ob().a === ob().b ? 50 : Math.log(ph.f / ob().a) / Math.log(ob().b / ob().a) * 100, v => { if (ob().a !== ob().b) ph.f = ob().a * Math.pow(ob().b / ob().a, v / 100); }, () => Math.round(ph.f) + ' mm'], blende: ['Blende', 0, 6, 1, () => Math.max(0, ob().N.indexOf(ph.N)), v => ph.N = ob().N[v], () => ph.N ? 'f/' + ph.N : 'scharf'], licht: ['Licht', -2, 2, .1, () => ph.ev, v => ph.ev = +v, () => (ph.ev > 0 ? '+' : '') + ph.ev.toFixed(1)], film: ['Film'] };
function tabs() {
  $('tabs').innerHTML = Object.keys(TAB).map(k => `<button data-k="${k}" aria-pressed="${k === ph.tab}">${TAB[k][0]}</button>`).join(''); const T = TAB[ph.tab], f = ph.tab === 'film', r = $('rng'); r.hidden = $('val').hidden = f; $('films').hidden = !f;
  if (f) $('films').innerHTML = FILM.map((q, i) => `<button data-i="${i}" aria-pressed="${i === ph.film}">${q[0]}</button>`).join(''); else { r.min = T[1]; r.max = ph.tab === 'blende' ? ob().N.length - 1 : T[2]; r.disabled = ph.tab === 'zoom' && ob().a === ob().b; r.step = ph.tab === 'zoom' ? .5 : T[3]; r.value = T[4](); r.setAttribute('aria-label', T[0]); $('val').textContent = r.disabled ? 'fest' : T[6](); } $('objn').textContent = ob().s || ob().n; info();
}
const info = () => { $('info').innerHTML = `<b>${Math.round(ph.f)} mm</b><b>${ph.N ? 'f/' + ph.N : 'f/16'}</b><b>${(ph.ev >= 0 ? '+' : '') + ph.ev.toFixed(1)}</b><b>${FILM[ph.film][0]}</b>`; $('oz').textContent = hhmm(state.t) + ' Uhr'; $('ou').textContent = shots.length + (shots.length === 1 ? ' Foto' : ' Fotos'); };
$('tabs').onclick = e => { const k = e.target.dataset.k; if (k) { const D = $('dial'); D.classList.toggle('off', wide() && ph.tab === k && !D.classList.contains('off')); ph.tab = k; tabs(); dialT(); } };
let dT; const dialT = () => { clearTimeout(dT); dT = setTimeout(() => wide() && $('dial').classList.add('off'), 4500); }; $('dial').addEventListener('input', dialT); $('dial').addEventListener('pointerdown', dialT); $('films').addEventListener('scroll', dialT); $('films').onclick = e => { const i = e.target.dataset.i; if (i) { ph.film = +i; for (const b of $('films').children) b.setAttribute('aria-pressed', b === e.target); info(); } };
$('rng').oninput = e => { const T = TAB[ph.tab]; if (ph.tab !== 'zoom') SFX.rast(); T[5](+e.target.value); $('val').textContent = T[6](); $('dial').style.setProperty('--dr', -e.target.value / (T[2] - T[1]) * 260 + 'px'); info(); };
$('asp').onclick = () => { ph.own = true; ph.asp = (ph.asp + 1) % ASP.length; $('asp').textContent = ASP[ph.asp][0]; resize(); };
$('cam').onclick = () => photo(true); $('vx').onclick = () => photo(false);
// iOS meldet für den zweiten Finger keinen Klick: Diese Knöpfe reagieren deshalb schon beim Aufsetzen, auch während der Daumen den Laufstick hält
function sofort(id, f) { let t = -1e9; const b = $(id); b.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; e.preventDefault(); t = performance.now(); f(); }); b.onclick = () => { if (performance.now() - t > 800) f(); }; }
sofort('shot', () => shoot()); sofort('bDuck', duck); sofort('vduck', duck); sofort('bJump', jump); sofort('bRun', runT);
{ const down = new Map(); document.addEventListener('pointerdown', e => { const b = e.target.closest?.('button'); if (!e.isPrimary && b && !/^(shot|bDuck|vduck|bJump|bRun)$/.test(b.id)) down.set(e.pointerId, b); }, true); document.addEventListener('pointerup', e => { const b = down.get(e.pointerId); down.delete(e.pointerId); if (b && e.target.closest?.('button') === b) { b.dataset.t = performance.now(); b.click(); } }, true); document.addEventListener('pointercancel', e => down.delete(e.pointerId), true); }
function sheet(id, still) { if (!still) SFX.auf(id); open = id; { const e = $(id); clearTimeout(e.raus); e.classList.remove('weg'); e.hidden = false; [...e.children].forEach((k, i) => k.style.setProperty('--i', i)); } if (id === 'alb') album(true); if (id === 'map') mapOpen(); if (id === 'fuehrer') fuehrerUI(); if (id === 'auftrag') auftragUI(); if (id === 'sky') skyUI(); if (id === 'set') setUI(); }
function raus(id, f) { const e = $(id); e.classList.add('weg'); clearTimeout(e.raus); e.raus = setTimeout(() => { e.hidden = true; e.classList.remove('weg'); f && f(); }, 360); }
function closeSheet() { if (open === 'tisch') { if (TI.wahl || TI.wx) return; SFX.zu('alb'); tischZu(); raus('tisch'); open = null; musik(); return; } SFX.zu(open); if (!playing && open === 'alb' && $('one').hidden) { startBau(); eigene(); } if (!$('one').hidden && !$('one').classList.contains('weg')) return raus('one', () => $('gross').removeAttribute('src')); if (open) raus(open, open === 'alb' ? () => { $('grid').replaceChildren(); BL.forEach(b => b.querySelector('img').removeAttribute('src')); } : 0); if (open && TI.heim && $('one').hidden) { const z = TI.heim; TI.heim = null; open = null; saveS(); return setTimeout(() => tischAuf(z), 120); } open = null; saveS(); }
$('bMap').onclick = () => sheet('map'); $('bSky').onclick = () => sheet('sky'); $('bAlb').onclick = $('thumb').onclick = () => sheet('alb'); const zumTisch = () => { if (open !== 'alb' || dreht) return; TI.heim = null; raus('alb'); open = null; SFX.zu('alb'); tischAuf('album'); }; $('bTi').onclick = zumTisch; $('objb').onclick = () => { SFX.tap(); tischAuf(null, 'kamera'); }; $('tzu').onclick = () => { if (TI.wx || TI.wahl) return; SFX.tap(); if (TI.heb) heben(null); fahrt('tisch'); zettel(null); };
for (const d of $('schilder').children) d.onclick = () => tischWahl(d.dataset.o);
{ const T = $('tisch'); let q = null; T.addEventListener('pointerdown', e => { if (e.target.closest('button,#zettel')) return; q = { x: PX(e), y: PY(e), t: e.timeStamp }; }); T.addEventListener('pointermove', e => { if (!q) return; TI.px = clamp((q.x - PX(e)) / VW * 6, -2.4, 2.4); TI.pz = clamp((q.y - PY(e)) / VH * 3.4, -1.3, 1.3); }); const z = e => { if (!q) return; const o = q; q = null; TI.px = TI.pz = 0; if (e.type === 'pointerup' && Math.hypot(PX(e) - o.x, PY(e) - o.y) < 12 && e.timeStamp - o.t < 600) tischTipp(PX(e), PY(e)); }; T.addEventListener('pointerup', z); T.addEventListener('pointercancel', z); } document.querySelectorAll('.sheet .x').forEach(b => b.onclick = closeSheet);
const PRE = [['Sonnig', 12.5, [.05, .2, 0, 0, .3]], ['Goldene Stunde', 17, [.2, .35, 0, 0, .2]], ['Nebelmorgen', 7.3, [.7, .3, 0, 0, .08]], ['Regen', 14, [.25, .9, .7, 0, .5]], ['Winter', 10, [.2, .55, 0, .5, .2]], ['Sternennacht', 23, [.05, .05, 0, 0, .15]]];
const WS = [['fog', 'Nebel', ['keiner', 'leicht', 'mittel', 'dicht', 'sehr dicht']], ['cloud', 'Wolken', ['klar', 'wenige', 'einige', 'viele', 'bedeckt']], ['rain', 'Regen', ['keiner', 'Niesel', 'Regen', 'stark', 'Wolkenbruch']], ['snow', 'Schnee', ['keiner', 'Flocken', 'Schneefall', 'stark', 'Schneesturm']], ['wind', 'Wind', ['still', 'leicht', 'mäßig', 'stark', 'Sturm']]];
const wl = (v, L) => L[v < .03 ? 0 : Math.min(4, 1 + Math.floor((v - .03) / .97 * 3.999))], near = (a, b) => Math.abs(a - b) < .015;
$('wrows').innerHTML = WS.map(([k, n]) => `<label for="w_${k}">${n}</label><input id="w_${k}" data-k="${k}" type="range" min="0" max="1" step="0.01"><output id="o_${k}"></output>`).join(''); const WI = {"Sonnig": "<circle cx=\"12\" cy=\"12\" r=\"4.4\"/><path d=\"M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3 7 7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7\"/>", "Goldene Stunde": "<path d=\"M2.5 17h19M6 17a6 6 0 0 1 12 0M12 5v3M4.5 9.5l2 1.6M19.5 9.5l-2 1.6M6 20.5h12\"/>", "Nebelmorgen": "<path d=\"M4 7h12M7 11h14M3 15h13M8 19h12\"/>", "Regen": "<path d=\"M7 14a4 4 0 0 1 .4-8 5.4 5.4 0 0 1 10.2 1.5A3.3 3.3 0 0 1 17.500 14zM8 17l-1 3M12.500 17l-1 3M17 17l-1 3\"/>", "Winter": "<path d=\"M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500 12 7l2.500-2.500M9.500 19.500 12 17l2.500 2.500\"/>", "Sternennacht": "<path d=\"M19 14.500A7.500 7.500 0 1 1 10 4.800a6 6 0 0 0 9 9.700zM17.500 4v3.400M15.800 5.700h3.400\"/>"}; $('pre').innerHTML = PRE.map((p, i) => `<button data-i="${i}"><svg class="i" viewBox="0 0 24 24">${WI[p[0]]}</svg>${p[0]}</button>`).join('');
function skyUI() { $('tv').textContent = hhmm(state.t); $('tr').value = state.t; for (const [k, n, L] of WS) { $('w_' + k).value = state.w[k]; $('o_' + k).textContent = wl(state.w[k], L); } [...$('pre').children].forEach((b, i) => b.setAttribute('aria-pressed', WS.every(([k], j) => near(state.w[k], PRE[i][2][j])))); $('frz').setAttribute('aria-pressed', state.frz); }
$('tr').oninput = e => { state.t = +e.target.value; $('tv').textContent = hhmm(state.t); }; $('wrows').oninput = e => { const k = e.target.dataset.k; state.w[k] = +e.target.value; if (k === 'rain' && state.w.rain > .03) state.w.snow = 0; if (k === 'snow' && state.w.snow > .03) state.w.rain = 0; skyUI(); };
$('pre').onclick = e => { const p = PRE[e.target.closest('button')?.dataset.i]; if (p) { if (p[0] === 'Sternennacht') { HI.war = true; HI.wird = true; HI.ziel = 0; HI.next = time + rnd2(9, 22); } state.t = p[1]; WS.forEach(([k], j) => state.w[k] = p[2][j]); skyUI(); } }; $('frz').onclick = () => { state.frz = !state.frz; skyUI(); };
const QN = { auto: 'Automatisch', sparsam: 'Flüssig', mittel: 'Mittel', hoch: 'Hoch' };
function setUI() {
  $('qs').innerHTML = Object.keys(QN).map(k => `<button data-q="${k}" aria-pressed="${k === state.q}">${k === 'auto' ? 'Auto' : QN[k]}</button>`).join(''); for (const [i, v] of [['mb', state.mb], ['fpb', !!state.fps], ['snd', state.snd], ['mus', state.mus !== false], ['musg', !!state.musG], ['stu', state.stumm !== false]]) $(i).setAttribute('aria-checked', v); $('fps').hidden = !state.fps; $('stu').disabled = $('musg').disabled = $('mus').disabled = !state.snd;
  $('sp').value = state.spd; $('vo').value = state.vol; $('voo').textContent = state.vol + ' %'; $('spo').textContent = state.spd + ' %'; $('qi').textContent = state.q === 'auto' ? `Gerade läuft: ${QN[tier]}` : tier === 'hoch' ? 'Volle Effekte' : tier === 'sparsam' ? 'Weniger Gras, dafür flüssiger' : 'Alle Effekte, etwas gröber';
}
$('qs').onclick = e => { const q = e.target.dataset.q; if (!q) return; state.q = q; tier = q === 'auto' ? (touch ? 'mittel' : 'hoch') : q; G.sc = 1; frames = 0; lock = false; before = null; resize(); setUI(); }; $('fpb').onclick = () => { state.fps = !state.fps; setUI(); }; $('mb').onclick = () => { state.mb = !state.mb; setUI(); }; $('vo').oninput = e => { state.vol = +e.target.value; $('voo').textContent = state.vol + ' %'; if (mg) mg.gain.value = vol(); musik(); SFX.rast(); }; $('sp').oninput = e => { state.spd = +e.target.value; $('spo').textContent = state.spd + ' %'; };
$('stu').onclick = () => { state.stumm = state.stumm === false; audio(); tonArt(); setUI(); };
$('snd').onclick = () => { state.snd = !state.snd; audio(); tonArt(); if (mg) mg.gain.value = vol(); musik(); setUI(); }; $('musg').onclick = () => { state.musG = !state.musG; audio(); musik(); setUI(); saveS(); }; $('mus').onclick = () => { state.mus = state.mus === false; audio(); musik(); setUI(); }; $('bSet').onclick = () => sheet('set');
let mapBg; const MS = 2048, MX = v => (v + 620) / 1240 * MS, mv = { x: 0, z: 0, s: 1 }, mp = new Map(); let mTap = null, mD = 0;
function mapBase() {
  mapBg = document.createElement('canvas'); mapBg.width = mapBg.height = MS; const c = mapBg.getContext('2d'), n = 400, I = c.createImageData(n, n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + .5) / n * 1240 - 620, z = (j + .5) / n * 1240 - 620, h = hAt(x, z), s = clamp(1 + (hAt(x - 5, z - 5) - hAt(x + 5, z + 5)) * -.045, .6, 1.3), f = forest(x, z), k = (j * n + i) * 4, col = h < 0 ? [96, 152, 168] : [lerp(214, 122, f), lerp(212, 158, f), lerp(158, 98, f)]; I.data.set([...col.map(v => v * (h < 0 ? 1 : s)), 255], k); } const t = document.createElement('canvas'); t.width = t.height = n; t.getContext('2d').putImageData(I, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(t, 0, 0, MS, MS); { const q = 1024, J = c.createImageData(q, q), Z = new Int8Array(q * q); for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) { const h = hAt((i + .5) / q * 1240 - 620, (j + .5) / q * 1240 - 620); Z[j * q + i] = h < 0 ? -1 : Math.min(120, h / 7 | 0); } for (let j = 0; j < q - 1; j++) for (let i = 0; i < q - 1; i++) { const a = Z[j * q + i], b = Z[j * q + i + 1], e = Z[j * q + q + i]; if (a !== b || a !== e) J.data.set(a < 0 || b < 0 || e < 0 ? [52, 96, 122, 255] : [122, 82, 40, Math.max(a, b, e) % 5 ? 70 : 150], (j * q + i) * 4); } t.width = t.height = q; t.getContext('2d').putImageData(J, 0, 0); c.drawImage(t, 0, 0, MS, MS); } c.lineJoin = c.lineCap = 'round';
  c.fillStyle = '#8a4a34'; for (const q of rects) { c.save(); c.translate(MX(q.x), MX(q.z)); c.rotate(-Math.atan2(q.s, q.c)); c.fillRect(-q.hw * 1.65, -q.hd * 1.65, q.hw * 3.3, q.hd * 3.3); c.restore(); }
  const L = (P, w, s, d = []) => { c.beginPath(); P.forEach((p, i) => i ? c.lineTo(MX(p.x), MX(p.z)) : c.moveTo(MX(p.x), MX(p.z))); c.lineWidth = w; c.strokeStyle = s; c.setLineDash(d); c.stroke(); }; paths.forEach(p => p.art === 'garten' ? 0 : p.art === 'pfad' ? L(p, 3.4, '#8a6a48', [4, 8]) : L(p, 6, '#7c5233', [15, 12])); roads.forEach(r => L(r.P, 19, '#4c4a42')); roads.forEach(r => L(r.P, 13, '#fffbe9'));
}
const mFit = () => Math.max(Math.min(IW(), IH()) / 1100, Math.max(IW(), IH()) / 1240);
function mapOpen() { if (!mapBg) mapBase(); mv.s = Math.max(mFit(), Math.min(IW() / 640, IH() / 420)); mv.x = pl.x * .7; mv.z = pl.z * .7; drawMap(); }
const mXY = (x, z) => [IW() / 2 + (x - mv.x) * mv.s, IH() / 2 + (z - mv.z) * mv.s];
function drawMap() {
  const W = IW(), H = IH(), d = Math.min(devicePixelRatio || 1, 3), C = $('mapc'); if (C.width !== Math.round(W * d) || C.height !== Math.round(H * d)) { C.width = Math.round(W * d); C.height = Math.round(H * d); } const g = C.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
  mv.s = clamp(mv.s, mFit(), 4); const lx = Math.max(0, 620 - W / 2 / mv.s), lz = Math.max(0, 620 - H / 2 / mv.s); mv.x = clamp(mv.x, -lx, lx); mv.z = clamp(mv.z, -lz, lz); g.fillStyle = '#8fae6c'; g.fillRect(0, 0, W, H); const o = mXY(-620, -620); g.imageSmoothingQuality = 'high'; g.drawImage(mapBg, o[0], o[1], 1240 * mv.s, 1240 * mv.s);
  g.font = "22px 'Patrick Hand',cursive"; g.lineJoin = 'round'; for (const p of PLACES) { const [x, y] = mXY(p.x, p.z); g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 1, y + 1); g.lineTo(x + 17, y - 5); g.lineWidth = 3; g.strokeStyle = '#0004'; g.stroke(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5, y - 15); g.lineWidth = 2; g.strokeStyle = '#8d8f8c'; g.stroke(); { const G = g.createRadialGradient(x + 3, y - 23, 1, x + 6, y - 19, 9); G.addColorStop(0, '#fff6bd'); G.addColorStop(.35, '#ffd21f'); G.addColorStop(1, '#a87a06'); g.beginPath(); g.arc(x + 6, y - 19, 8.5, 0, 7); g.fillStyle = G; g.fill(); } g.textAlign = p.r ? 'left' : p.l ? 'right' : 'center'; const a = x + (p.r ? 16 : p.l ? -16 : 0), b = y + (p.r || p.l ? 6 : p.b ? 24 : -34); g.lineWidth = 4.5; g.strokeStyle = '#f6ecd0'; g.strokeText(p.n, a, b); g.fillStyle = '#3a2412'; g.fillText(p.n, a, b); }
  const [px, py] = mXY(pl.x, pl.z); g.save(); g.translate(px, py); g.rotate(-pl.yaw); g.beginPath(); g.moveTo(0, -17); g.lineTo(11, 12); g.lineTo(0, 6); g.lineTo(-11, 12); g.closePath(); g.fillStyle = '#c8261b'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); g.restore();
  // Kompassrose
  { const r = 34, sl = parseFloat(getComputedStyle($('mt')).left) || 22; g.save(); g.translate(sl + r + 8, H - r - 30); g.globalAlpha = .85; g.strokeStyle = '#5a3a1c'; g.lineWidth = 1.3; for (const q of [r * .62, r * .7]) { g.beginPath(); g.arc(0, 0, q, 0, 7); g.stroke(); } for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * PI / 4); const l = i % 2 ? r * .56 : r; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(0, -l); g.lineTo(k * r * .15, -r * .15); g.lineTo(0, 0); g.closePath(); g.fillStyle = k > 0 ? '#5a3a1c' : i === 0 ? '#c8261b' : '#e9d9b0'; g.fill(); g.stroke(); } g.restore(); } g.fillStyle = '#5a3a1c'; g.textAlign = 'center'; g.font = "20px 'Patrick Hand',cursive"; g.fillText('N', 0, -r - 4); g.restore(); }
}
document.addEventListener('click', e => { const b = e.target.closest?.('button'); if (b && !/^(shot|cam|vx|bJump|bDuck|vduck|bMap|bSky|bSet|bAlb|thumb|save|go)$/.test(b.id) && !b.classList.contains('x')) SFX.tap(); }, true);
function mZoom(f, x = IW() / 2, y = IH() / 2) { const wx0 = mv.x + (x - IW() / 2) / mv.s, wz = mv.z + (y - IH() / 2) / mv.s; mv.s = clamp(mv.s * f, mFit(), 4); mv.x = wx0 - (x - IW() / 2) / mv.s; mv.z = wz - (y - IH() / 2) / mv.s; drawMap(); }
$('mi').onclick = () => mZoom(1.5); $('mo').onclick = () => mZoom(1 / 1.5);
{ const C = $('mapc'), dist = () => { const [a, b] = [...mp.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  C.onpointerdown = e => { try { C.setPointerCapture(e.pointerId); } catch { } mp.set(e.pointerId, { x: PX(e), y: PY(e) }); mTap = mp.size === 1 ? { x: PX(e), y: PY(e) } : null; if (mp.size === 2) mD = dist(); };
  C.onpointermove = e => { const p = mp.get(e.pointerId); if (!p) return; if (mTap && Math.hypot(PX(e) - mTap.x, PY(e) - mTap.y) > 9) mTap = null; const dx = PX(e) - p.x, dy = PY(e) - p.y; p.x = PX(e); p.y = PY(e); if (mp.size === 2) { mv.x -= dx / 2 / mv.s; mv.z -= dy / 2 / mv.s; const [a, b] = [...mp.values()], n = dist(); mZoom(n / Math.max(mD, 1), (a.x + b.x) / 2, (a.y + b.y) / 2); mD = n; } else if (!mTap) { mv.x -= dx / mv.s; mv.z -= dy / mv.s; drawMap(); } };
  C.onpointerup = C.onpointercancel = e => { mp.delete(e.pointerId); if (!mTap || e.type !== 'pointerup') return; let b = null, bd = 44; for (const p of PLACES) { const [x, y] = mXY(p.x, p.z), d = Math.min(Math.hypot(x - PX(e), y - PY(e)), Math.hypot(x + (p.r ? 50 : p.l ? -50 : 0) - PX(e), y + (p.r || p.l ? 0 : p.b ? 24 : -22) - PY(e))); if (d < bd) { bd = d; b = p; } } mTap = null; if (b) { go(b); closeSheet(); SFX.reise(); toast(b.n); } };
  C.addEventListener('wheel', e => { e.preventDefault(); mZoom(Math.exp(-e.deltaY * .0015), PX(e), PY(e)); }, { passive: false }); addEventListener('resize', () => open === 'map' && drawMap()); }
function go(p) { pl.up = false; pl.x = p.x; pl.z = p.z; push(); pl.y = floorY(pl.x, pl.z); pl.vy = 0; const T = { Dorf: [180, -122], Bootssteg: [-130, 100], Windmühle: [152, 120], Steinkreis: [62, -262], Waldhütte: [-452, -142], Aussichtsturm: [262, 96], Südhügel: [-20, 200], Lichtung: [-60, 48] }[p.n]; if (T) pl.yaw = Math.atan2(-(T[0] - pl.x), -(T[1] - pl.z)); pl.pitch = .02; LODt = 0; }
$('use').onclick = () => { const nf = nahFeuer(); if (nf >= 0 && !pl.up) return feuer(nf); if (pl.up) { pl.up = false; pl.x = TOWER.x; pl.z = TOWER.z + 4; pl.y = floorY(pl.x, pl.z); } else { pl.up = true; pl.x = TOWER.x - 1.4; pl.z = TOWER.z + .6; pl.y = TOWER.y; pl.vy = 0; pl.yaw = 1.75; pl.pitch = -.1; } LODt = 0; };
const saveS = () => { Object.assign(state, { x: pl.up ? TOWER.x : pl.x, z: pl.up ? TOWER.z + 4 : pl.z, yaw: pl.yaw, pitch: pl.pitch }); LS.set('s', state); };

/* ---------- Schleife ---------- */
let last = 0, time = 0, fc = 0, slow = 0, frames = 0, ema = 16, tS = 0; const fwd = new V3(), lastL = new V3(9, 9, 9);
// Pflanzen weichen dem Körper aus und federn danach nach
const BI = { x: 0, z: 0, u: 0, v: 0 };
function biegen(dt) { if (Math.hypot(pl.x - BI.x, pl.z - BI.z) > 5) { BI.x = pl.x; BI.z = pl.z; BI.u = BI.v = 0; } for (let i = 0; i < 2; i++) { const h = dt / 2; BI.u += ((pl.x - BI.x) * 150 - BI.u * 13) * h; BI.v += ((pl.z - BI.z) * 150 - BI.v * 13) * h; BI.x += BI.u * h; BI.z += BI.v * h; } U.uBie.value.set(BI.x, pl.up ? -99 : pl.y, BI.z, pl.v); }
function tick(now) {
  requestAnimationFrame(tick); if (document.hidden) return; if (open === 'tisch' && TI.rt) { const d = Math.min(.05, (now - last) / 1000); last = now; time += d; return tischBild(d, time); } if (!playing && fc > 8) { last = now; return; } const tA = performance.now(), raw = now - last; last = now; const dt = Math.min(.05, raw / 1000 || .016); time += dt; U.uT.value = time;
  if (playing && !state.frz && open !== 'sky') state.t = (state.t + dt / 120) % 24;
  if (!playing) pl.yaw = state.yaw + Math.sin(time * .08) * .12; move(dt); camSet(); U.uCam.value.copy(cam.position); biegen(dt); skyUpdate(state.t, cam.position, fc ? dt : 9); if (!fc) cullInit(); lifeUpdate(dt, time, pl); mehrBild(dt, time); bodyUpdate(dt, time); rawDt = raw / 1000; if (!fc) cull(cam, 1, true); worldLight(rn, time, sky.L); if (!fc) worldLight(rn, time, sky.L);
  if (open && open !== 'sky' && open !== 'set') { if (raw < 100) takt0 = lerp(takt0 || raw, raw, .06); return; } // ohne Zeichnen zeigt sich der Takt, den das iPhone freigibt
  cull(cam, ph.on ? Math.max(1, ph.f / 30) : 1, LODt <= 0); LODt = 1; setVis('main'); const takt = fc++ % 8; if (takt % 4 === 0) shadowPass(rn); else if (takt % 4 === 2) G.refl = true; else if (takt === 3 && !ph.on && playing && body.raise < .5) lensDraw(); // Zusatzbilder abwechselnd, nie zwei im selben Bild
  draw(cam, ph.on ? sucher : main, cam.aspect);
  if (playing) { const near = Math.hypot(pl.x - TOWER.x, pl.z - TOWER.z) < 5, nf = nahFeuer(); const b = $('use'), h = !(near || pl.up || nf >= 0); if (b.hidden !== h) b.hidden = h; const s = nf >= 0 ? (FEU.i === nf ? 'Feuer löschen' : 'Feuer anzünden') : pl.up ? 'Vom Turm steigen' : 'Auf den Turm steigen'; if (b.textContent !== s) b.textContent = s; sound(time); if ((tS += dt) > 4) { tS = 0; saveS(); } }
  if (state.fps && playing) bildrate(now, performance.now() - tA);
  if (raw < 250 && !busy && playing && !open && !lock && !ph.on && now > ruhe) auto(raw);
}
// Automatik: nur herunterschalten, wenn es wirklich hilft (30 Bilder/s im Stromsparmodus sind in Ordnung)
let lock = false, before = null; const LADA = [['hoch', 1], ['hoch', .8], ['mittel', 1], ['mittel', .8], ['sparsam', 1], ['sparsam', .8]];
// Bildrate-Anzeige: Bilder pro Sekunde, Rechenzeit im Code, aktuelle Auflösung
let ruhe = 0, takt0 = 0, fpN = 0, fpT = 0, fpJ = 0; function bildrate(now, js) { fpN++; fpJ += js; if (now - fpT < 500) return; if (fpT) $('fps').textContent = `${Math.round(fpN * 1000 / (now - fpT))} FPS, ${(fpJ / fpN).toFixed(1)} ms, ${QN[tier]} ${Math.round(G.sc * 100)} %${takt0 ? ', Takt ' + Math.round(1000 / takt0) : ''}`; fpT = now; fpN = fpJ = 0; }
// Ziel sind 60 Bilder/s: Die innere Auflösung geht in kleinen Schritten herunter, wenn es hilft, und später wieder hoch, sobald Luft ist
const AU = { t: 0, zu: 0, w: 45000, hoch: 0 };
function auto(raw) {
  const now = last; ema = lerp(ema, raw, .05); if (++frames < 70) return; const LAD = state.q === 'auto' ? LADA : [1, .91, .83, .75, .68].map(s => [tier, s]), i = LAD.findIndex(l => l[0] === tier && l[1] === G.sc), to = j => { [tier, G.sc] = LAD[j]; frames = 0; AU.t = now; if (state.q !== 'auto') (state.sc = state.sc || {})[tier] = G.sc; resize(); };
  if (i < 0) return to(0); if (before) { const b = before; before = null; if (ema > b.e * .97) { AU.zu = now + AU.w; AU.w = Math.min(AU.w * 2, 240000); return to(b.i); } }
  if (ema > 18.4 && i < LAD.length - 1 && now > AU.zu) { if (AU.hoch && now - AU.hoch < 6000) AU.w = Math.min(AU.w * 2, 240000); before = { e: ema, i }; return to(i + 1); }
  if (ema < 17.2 && i > 0 && now - AU.t > AU.w) { AU.hoch = now; return to(i - 1); } frames = 35;
}
$('keys').textContent = touch ? (DREH && ALSAPP ? 'Drehsperre aus und Handy quer halten: Dann verschwindet auch die Uhrzeit.' : '') : 'WASD laufen, Umschalt halten zum Rennen, Leertaste springen, C hocken, E Kamera, ziehen zum Umsehen';
// Zurück zum Startbildschirm, das Spiel wartet solange
const leise = k => mg && mg.gain.setTargetAtTime(vol() * k, ac.currentTime, .3);
function menue() { los(); saveS(); SFX.auf(); leise(.35); playing = false; $('hud').hidden = true; startBau(); eigene(); $('go').textContent = 'Weiterspielen'; menue.war = 1; musik(); clearTimeout($('start').raus); $('start').classList.remove('weg'); $('start').hidden = false; }
// Eigene Fotos aus dem Album mischen sich unter die Ladebilder
function eigene() { const F = [...$('pic').children]; shots.slice(0, 3).forEach((s, i) => { const f = F[i * 2]; f.querySelector('img').src = urlK(s); f.querySelector('figcaption').textContent = 'Dein Foto Nr. ' + s.n; }); }
(async () => {
  const go = $('go'), all = STEPS.length + 3; DB = await dbOpen(); const L = await dbDo('getAll'); if (L) shots = L.sort((a, b) => b.id - a.id); eigene(); if (state.mus !== false && state.snd) musikVor(); for (let i = 0; i < STEPS.length; i++) { ladeStand(i / all); await new Promise(r => setTimeout(r, 40)); STEPS[i](); }
  ladeStand(STEPS.length / all); await new Promise(r => setTimeout(r, 40)); lifeInit(); bodyInit(); thumb();
  pl.y = floorY(pl.x, pl.z); resize(); addEventListener('resize', resize); if (touch) addEventListener('resize', () => { if (!DREH) $('keys').textContent = ''; }); ladeStand((all - 1) / all); await new Promise(r => setTimeout(r, 40)); requestAnimationFrame(tick); await new Promise(r => { const t0 = Date.now(), w = () => fc > 2 || Date.now() - t0 > 15000 ? r() : setTimeout(w, 60); w(); }); $('start').classList.remove('load'); go.disabled = false; go.textContent = 'Losgehen';
  $('bHome').onclick = menue; $('mAlb').onclick = () => sheet('alb'); $('mSet').onclick = () => sheet('set'); $('mTi').onclick = () => { SFX.auf('alb'); tischAuf(); }; $('start').addEventListener('pointerdown', () => { audio(); musik(); }); $('start').addEventListener('click', () => { audio(); musik(); });
  go.onclick = () => { audio(); setTimeout(musik, 60); leise(1); raus('start', () => { $('pic').replaceChildren(); $('tip').replaceChildren(); }); fc = Math.max(fc, 9); $('hud').hidden = false; $('fps').hidden = !state.fps; playing = true; pl.yaw = state.yaw; if (!touch || menue.war) $('hint').hidden = true; else setTimeout(() => $('hint').hidden = true, 9000); };
})().catch(e => { console.error(e); $('go').textContent = 'Dieses Gerät kann die 3D-Welt nicht laden'; });
