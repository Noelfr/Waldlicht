// Grafikkern: prozedurale PBR-Texturen, weiche Schatten, Materialien und Bildeffekte
/* ---------- Weiche Schatten: PCSS nah, Weltschatten fern ---------- */
{
  const C = THREE.ShaderChunk;
  C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace('float getShadow(', `
	float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
	#ifdef FARSH
	uniform sampler2D uShF;uniform mat4 uShM;
	#endif
	float getShadow(sampler2D m,vec2 sz,float b,float r,vec4 c){
	  vec3 q=c.xyz/c.w;q.z+=b;
	  #ifdef SBIAS
	  q.z-=SBIAS;
	  #endif
vec2 e=min(q.xy,1.-q.xy);float edge=q.z>1.?0.:smoothstep(0.,.07,min(e.x,e.y)),nr=1.,fr=1.,an=ign(gl_FragCoord.xy)*6.2832;vec2 dv=vec2(cos(an),sin(an));const mat2 GA=mat2(-.73739,.67546,-.67546,-.73739);
	  #ifdef LITE
	  if(edge>0.){float s=0.;float N=gl_FragCoord.w<.07?2.:4.;for(int i=0;i<4;i++){if(float(i)>=N)break;s+=texture2DCompare(m,q.xy+dv*sqrt((float(i)+.5)/N)*3.2/sz,q.z);dv=GA*dv;}nr=s/N;}
	  #else
	  #if defined(STANDARD)&&NUM_DIR_LIGHTS>0
	  float nl=dot(normalize(vNormal),directionalLights[0].direction);
	  #ifdef DOUBLE_SIDED
	  nl=gl_FrontFacing?nl:-nl;
	  #endif
	  if(nl<-.12)return 0.;
	  bool matt=dot(directionalLights[0].color,vec3(1.))<1.6;
	  #else
	  const bool matt=false;
	  #endif
	  if(edge>0.&&matt){float s=0.;for(int i=0;i<4;i++){s+=texture2DCompare(m,q.xy+dv*sqrt((float(i)+.5)*.25)*3.2/sz,q.z);dv=GA*dv;}nr=s*.25;}
	  else if(edge>0.){float bl=0.,bn=0.;vec2 d0=dv;for(int i=0;i<4;i++){float d=unpackRGBAToDepth(texture2D(m,q.xy+dv*sqrt((float(i)+.5)*.25)*9./sz));dv=GA*dv;if(d<q.z){bl+=d;bn+=1.;}}
	    if(bn>0.){float pn=clamp((q.z-bl/bn)*190.,1.1,13.),s=0.,N=bn>3.5?5.:9.;dv=d0;for(int i=0;i<9;i++){if(float(i)>=N)break;s+=texture2DCompare(m,q.xy+dv*sqrt((float(i)+.5)/N)*pn/sz,q.z);dv=GA*dv;}nr=s/N;}}
	  #endif
	  #ifdef FARSH
	  if(edge<1.){
	  #ifdef IMP
	  vec3 f=(uShM*vec4(gWP,1.)).xyz;
	  #else
	  vec3 f=(uShM*vec4(vWP,1.)).xyz;
	  #endif
	  if(all(greaterThan(f,vec3(0.)))&&all(lessThan(f,vec3(1.)))){vec2 o=vec2(cos(an),sin(an))*.0006;fr=.5*(step(f.z-.0009,texture2D(uShF,f.xy+o).r)+step(f.z-.0009,texture2D(uShF,f.xy-o).r));}}
	  #endif
	  return mix(fr,nr,edge);}
	float getShadowAlt(`);
}

/* ---------- Texturen auf der GPU erzeugen: RG Normale, B Höhe, A Tönung ---------- */
const TX = {}, fsCam = new THREE.Camera(), fsScene = new THREE.Scene(), fsMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); fsMesh.frustumCulled = false; fsScene.add(fsMesh);
const VSQ = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
function fs(r, m, t) { fsMesh.material = m; r.setRenderTarget(t); r.render(fsScene, fsCam); }
function makeTextures(r) {
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { k: { value: 0 }, st: { value: 1 }, px: { value: 1 / 1024 } }, vertexShader: VSQ, fragmentShader: `precision highp float;varying vec2 v;uniform int k;uniform float st,px;
  vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
  float vn(vec2 p,vec2 e){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(mod(i,e)).x,h2(mod(i+vec2(1,0),e)).x,f.x),mix(h2(mod(i+vec2(0,1),e)).x,h2(mod(i+1.,e)).x,f.x),f.y);}
  float fb(vec2 u,vec2 e){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*vn(u*e,e);e*=2.;a*=.52;}return s;}
  vec4 vo(vec2 u,float e){vec2 p=u*e,i=floor(p),f=fract(p);float a=9.,b=9.;vec2 id=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=h2(mod(i+g,e));float d=length(g+o*.86+.07-f);if(d<a){b=a;a=d;id=mod(i+g,e);}else if(d<b)b=d;}return vec4(a,b,id);}
  vec2 leaf(vec2 u,float e,float s){vec2 p=u*e,i=floor(p),f=fract(p);vec2 r=vec2(-1.,.5);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=h2(mod(i+g,e)+s),d=f-g-o;float a=o.x*39.+o.y*17.,c=cos(a),n=sin(a);d=mat2(c,n,-n,c)*d;float w=.27*(1.-pow(abs(d.x)/.62,2.));float in_=smoothstep(0.,.05,w-abs(d.y));float z=fract(o.x*7.3+o.y*3.1);if(in_>.3&&z>r.x)r=vec2(z+.18*smoothstep(.0,.05,abs(d.y))-.1*abs(d.x),fract(o.y*13.7));}return r;}
  vec2 H(vec2 u){vec2 e8=vec2(8.);
   if(k==0){float a=fb(u,e8),b=fb(u+.37,vec2(40.));return vec2(a*.6+b*.5,b);}
   if(k==1){vec2 a=leaf(u,11.,0.),b=leaf(u+.43,17.,5.);float n=fb(u,vec2(20.));vec2 r=a.x>-.5?vec2(.45+a.x*.45,.25+a.y*.7):b.x>-.5?vec2(.2+b.x*.3,.15+b.y*.5):vec2(n*.25,n*.4);return r;}
   if(k==2){vec4 a=vo(u,13.),b=vo(u+.31,31.);float r=h2(a.zw).x,s=fb(u,vec2(24.)),q=smoothstep(.02,.32,a.y-a.x)*(.45+.55*r)*step(.3,r),t=smoothstep(.03,.4,b.y-b.x)*(.3+.3*h2(b.zw).y);float h=max(max(q,t*.8),s*.42);return vec2(h,q>t*.8&&q>s*.42?.45+.5*h2(a.zw).y:.35+s*.45);}
   if(k==3){float n=fb(u,vec2(5.)),r=1.-abs(fb(u+.2,vec2(7.))*2.-1.);vec4 c=vo(u+.05*vec2(fb(u,vec2(9.)),n),6.);float cr=smoothstep(.0,.09,c.y-c.x);return vec2((n*.55+r*.35)*mix(.6,1.,cr)+fb(u,vec2(48.))*.14,n*.75+.2*cr);}
   if(k==4){vec4 a=vo(u,72.);float r=h2(a.zw).x;return vec2(smoothstep(.0,.5,a.y-a.x)*(.5+.5*r)*.8+fb(u,vec2(6.))*.2,.35+r*.55);}
   if(k==5){float w=fb(u,vec2(6.,4.)),n=vn(vec2(u.x*14.+w*2.4,u.y*4.),vec2(14.,4.)),q=1.-abs(n*2.-1.);float n2=1.-abs(vn(vec2(u.x*28.+w*3.,u.y*11.),vec2(28.,11.))*2.-1.);float h=pow(1.-q*.8,1.3)*.75+(1.-n2)*.25+fb(u,vec2(40.,24.))*.16;return vec2(h*.85,h*.7+.15);}
   if(k==6){float a=fb(u,vec2(30.)),b=fb(u,vec2(4.));return vec2(a*.7+b*.2,.72+b*.3-.1*smoothstep(.55,.8,b));}
   if(k==7){float x=u.x*5.,i=floor(x),f=fract(x),r=h2(vec2(i,3.)).x,g=smoothstep(.0,.03,min(f,1.-f)),l=vn(vec2(u.x*90.,u.y*5.+r*9.),vec2(90.,5.)),q=fb(vec2(u.x,u.y+r),vec2(20.,3.));return vec2(g*(.6+.2*l+.2*q),(.45+.35*r+.25*l*q)*mix(.4,1.,g));}
   if(k==8){float y=u.y*8.,j=floor(y),x=u.x*8.+mod(j,2.)*.5,i=floor(x),f=fract(y),g=fract(x)-.5;float ed=.18*(1.-cos(g*3.1))*1.6;float in_=step(ed*.9,f);float r=h2(mod(vec2(i,j+(1.-in_)*-1.),8.)).x;float z=in_>.5?1.-f*.7:.28;float gp=smoothstep(.5,.455,abs(g));return vec2(z*mix(.35,1.,gp)+.06*fb(u,vec2(50.))+r*.05,(.5+.45*r)*mix(.55,1.,gp)*(in_>.5?1.:.6));}
   float w=fb(u,vec2(5.));float n=vn(vec2(u.x*64.+w*6.,u.y*14.),vec2(64.,14.)),q=vn(vec2(u.x*120.+w*8.,u.y*26.),vec2(120.,26.));return vec2(n*.6+q*.4,.62+.38*n*q+.12*w);}
  void main(){vec2 c=H(v);float a=H(v+vec2(px,0.)).x-H(v-vec2(px,0.)).x,b=H(v+vec2(0.,px)).x-H(v-vec2(0.,px)).x;vec3 n=normalize(vec3(-a*st,-b*st,1.));gl_FragColor=vec4(n.xy*.5+.5,clamp(c.x,0.,1.),clamp(c.y,0.,1.));}` });
  [['ground', 9, 512], ['litter', 7, 1024], ['path', 8, 1024], ['rock', 14, 1024], ['asphalt', 3, 512], ['bark', 7, 512], ['plaster', 5, 512], ['wood', 5, 512], ['roof', 9, 1024], ['fur', 3, 512]].forEach(([n, st, S], i) => {
    const t = new THREE.WebGLRenderTarget(S, S, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 4 });
    m.uniforms.k.value = i; m.uniforms.st.value = st; m.uniforms.px.value = 1 / S; fs(r, m, t); TX[n] = { value: t.texture };
  });
  r.setRenderTarget(null); leafAtlas();
}
/* Blattatlas: 0 Buche, 1 Birke, 2 Fichtenzweig, 3 Farn */
function leafAtlas() {
  const S = 1024, Q = 512, mk = f => { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.fillStyle = f; g.fillRect(0, 0, S, S); return [c, g]; }, [ca, A] = mk('#b4b4b4'), [cn, B] = mk('rgb(128,128,0)');
  const nc = (x, y) => `rgb(${128 + x * 127 | 0},${128 + y * 127 | 0},255)`;
  const lf = (x, y, L, W, a, t, saw) => {
    const c = Math.cos(a), s = Math.sin(a), T = (g, f) => { g.save(); g.translate(x, y); g.rotate(a); f(g); g.restore(); };
    const half = (g, k) => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * .25, k * W * 1.25, L * .7, k * W, L, 0); g.closePath(); };
    for (const k of [-1, 1]) {
      T(A, g => { half(g, k); const v = clamp(t + k * .05, 0, 1) * 255 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fill(); g.strokeStyle = `rgba(255,255,255,.16)`; g.lineWidth = 1.2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(L * i * .15, 0); g.lineTo(L * (i * .15 + .16), k * W * .66); g.stroke(); } });
      T(B, g => { half(g, k); g.fillStyle = nc((-s * k * .55 + c * .12), -(c * k * .55 + s * .12)); g.fill(); });
    }
    T(A, g => { g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-L * .15, 0); g.lineTo(L * .92, 0); g.stroke(); });
  };
  const ln = (x, y, X, Y, w, t) => { for (const [g, f] of [[A, `rgb(${t},${t},${t})`], [B, nc(rr(-.35, .35), rr(-.1, .5))]]) { g.strokeStyle = f; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); } };
  const clip = (i, f) => { for (const g of [A, B]) { g.save(); g.beginPath(); g.rect((i % 2) * Q, (i >> 1) * Q, Q, Q); g.clip(); g.translate((i % 2) * Q, (i >> 1) * Q); } f(); A.restore(); B.restore(); };
  const crown = (n, L, W) => { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + rr(-.3, .3); ln(256, 256, 256 + Math.cos(a) * 190, 256 + Math.sin(a) * 190, 4, 90); } for (let i = 0; i < n; i++) { const f = i / n, r = lerp(205, 8, Math.pow(f, .8)), a = i * 2.4 + rr(-.3, .3), l = L * rr(.75, 1.15); lf(256 + Math.cos(a) * r - Math.cos(a) * l * .5, 256 + Math.sin(a) * r - Math.sin(a) * l * .5, l, W * rr(.8, 1.1), a + rr(-.9, .9), rr(.48, .95) * lerp(.85, 1, f)); } };
  clip(0, () => crown(64, 96, 30)); clip(1, () => crown(95, 58, 23));
  clip(2, () => { for (let t = 0; t < 30; t++) { const f = t / 29, y = 500 - f * 470, w = 215 * Math.pow(1 - f, .6) * Math.min(1, .45 + f * 2.2) + 16; for (const k of [-1, 1]) { const X = 256 + k * w, Y = y - w * .62; for (let i = 0; i < 26; i++) { const q = i / 25, x = lerp(256, X, q), z = lerp(y, Y, q), l = 26 * (1 - q * .45); ln(x, z, x + k * l * .35, z - l, 3.4, 110 + rnd() * 130 | 0); ln(x, z, x + k * l * .95, z + l * .18, 3.4, 90 + rnd() * 120 | 0); } ln(256, y, X, Y, 3, 95); } } ln(256, 511, 256, 26, 8, 80); });
  clip(3, () => { for (let i = 0; i < 34; i++) { const f = i / 33, y = 500 - f * 480, w = 205 * Math.sin(Math.PI * Math.pow(f * .93 + .07, .62)) + 8; for (const k of [-1, 1]) lf(256, y, w, 11 + 5 * (1 - f), k > 0 ? -.35 : Math.PI + .35, rr(.6, .95)); } ln(256, 511, 256, 22, 5, 120); });
  const tex = c => { const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; leinwandFrei(t); return t; }; TX.leafA = { value: tex(ca) }; TX.leafN = { value: tex(cn) };
}

/* ---------- PBR-Material mit Bausteinen ---------- */
const TBN = `mat3 tbf(vec3 p,vec3 n,vec2 u){vec3 a=dFdx(p),b=dFdy(p);vec2 c=dFdx(u),d=dFdy(u);vec3 q=cross(b,n),r=cross(n,a),T=q*c.x+r*d.x,B=q*c.y+r*d.y;float m=max(dot(T,T),dot(B,B));float s=m==0.?0.:inversesqrt(m);return mat3(T*s,B*s,n);}`;
const POMF = `vec2 pom(sampler2D t,vec2 u,vec2 o,vec2 dx,vec2 dy,float n){vec2 z=vec2(textureSize(t,0)),p=dx*z,q=dy*z;float L=max(0.,.25*log2(max(dot(p,p)*dot(q,q),1e-8))-.4),l=1.,s=1./n;vec2 d=o*s;float h=textureLod(t,u,L).b,ph=h;for(int i=0;i<24;i++){if(float(i)>=n||h>=l)break;ph=h;l-=s;u-=d;h=textureLod(t,u,L).b;}float a=h-l,b=l+s-ph;return u+d*clamp(a/max(a+b,.0001),0.,1.);}`;
const OKTA = `uniform sampler2D uOkt;
  vec2 okt(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 u=n.y>=0.?n.xz:(1.-abs(n.zx))*vec2(n.x<0.?-1.:1.,n.z<0.?-1.:1.);return clamp(u*.5+.5,.5/32.,31.5/32.);}
  #ifdef USE_ENVMAP
  vec3 getIBLIrradiance(const in vec3 normal){vec2 u=okt(inverseTransformDirection(normal,viewMatrix));return PI*texture2D(uOkt,vec2(u.x*.5,u.y)).rgb*envMapIntensity;}
  vec3 getIBLRadiance(const in vec3 viewDir,const in vec3 normal,const in float roughness){vec3 r=inverseTransformDirection(normalize(mix(reflect(-viewDir,normal),normal,roughness*roughness)),viewMatrix);
    if(roughness<.6)return textureCubeUV(envMap,r,roughness).rgb*envMapIntensity;vec2 u=okt(r);return mix(texture2D(uOkt,vec2(u.x*.5+.5,u.y)).rgb,texture2D(uOkt,vec2(u.x*.5,u.y)).rgb,clamp((roughness-.65)/.35,0.,1.))*envMapIntensity;}
  #endif`;
const OK = { rt: null, m: null };
function oktaeder(r, t) {
  if (!OK.rt) { OK.rt = new THREE.WebGLRenderTarget(64, 32, { type: THREE.HalfFloatType, depthBuffer: false }); const h = t.height, mm = Math.log2(h) - 2;
    OK.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { envMap: { value: null } }, vertexShader: VSQ, defines: { ENVMAP_TYPE_CUBE_UV: '', CUBEUV_TEXEL_WIDTH: (1 / (3 * Math.max(2 ** mm, 112))).toFixed(9), CUBEUV_TEXEL_HEIGHT: (1 / h).toFixed(9), CUBEUV_MAX_MIP: mm.toFixed(1) },
      fragmentShader: `varying vec2 v;uniform sampler2D envMap;\n#include <common>\n#include <cube_uv_reflection_fragment>\nvoid main(){vec2 u=vec2(fract(v.x*2.),v.y)*2.-1.;vec3 n=vec3(u.x,1.-abs(u.x)-abs(u.y),u.y);if(n.y<0.)n.xz=(1.-abs(n.zx))*vec2(n.x<0.?-1.:1.,n.z<0.?-1.:1.);gl_FragColor=vec4(textureCubeUV(envMap,normalize(n),v.x<.5?1.:.65).rgb,1.);}` }); U.uOkt.value = OK.rt.texture; }
  OK.m.uniforms.envMap.value = t.texture; fs(r, OK.m, OK.rt);
}
function pbr(p, o) {
  const m = new THREE.MeshStandardMaterial({ roughness: .85, metalness: 0, envMapIntensity: 1.45, ...p }); m.defines = { ...m.defines, STANDARD: '', FARSH: '', ...(o.def || {}) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.u || {}, o.tex ? Object.fromEntries(o.tex.map(k => ['t_' + k, TX[k]])) : {});
    const smp = (o.tex || []).map(k => `uniform sampler2D t_${k};`).join('');
    s.vertexShader = `varying vec3 vWN,vWP;uniform float uT,uWind,uSnow;uniform vec3 uCam;uniform vec4 uBie,uJa;${o.vp || ''}\n` + s.vertexShader
      .replace('#include <beginnormal_vertex>', (o.vnor || '#include <beginnormal_vertex>') + `
      #ifdef USE_INSTANCING
      vWN=mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal;
      #else
      vWN=mat3(modelMatrix)*objectNormal;
      #endif`)
      .replace('#include <begin_vertex>', o.vbeg || ('#include <begin_vertex>\n' + (o.vb || '')))
      .replace('#include <project_vertex>', `#include <project_vertex>
      {vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      q=instanceMatrix*q;
      #endif
      vWP=(modelMatrix*q).xyz;}`);
    Object.assign(s.uniforms, { uSnow_: U.uSnow }); s.fragmentShader = `varying vec3 vWN,vWP;${WGLSL}uniform float uSnow_;
float gSnw=-1.;float snwF(){if(gSnw<0.)gSnw=max(uSnow_,winM(vWP.xz));return gSnw;}\n#define uSnow snwF()
uniform float uNight,uWet,uPom,uT,uInn;uniform vec4 uFeu,uFlut,uSw,uJa;uniform vec3 uSwD;uniform vec4 uGa;uniform float uPis,uStN;uniform vec4 uLa[8];${o.spur ? 'uniform sampler2D uSpT;uniform vec4 uSpC;' : ''}${smp}${TBN}${POMF}${o.fp || ''}\n` + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat PR=roughness,PM=metalness,AOm=1.,SSS=0.,SN=uSnow*smoothstep(.2,.62,normalize(vWN).y);if(uInn>.5)SN*=smoothstep(1.4,1.75,length(vViewPosition));float SNW=1.;vec2 SPN=vec2(0.);vec3 PN=vec3(0.,0.,1.);bool FLIP=true;mat3 PT=mat3(1.);
      ${o.fc || ''}
      ${o.spur ? SPURG : ''}
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.88,.94)*mix(vec3(.72,.82,1.),vec3(1.),SNW),SN*${o.sn ?? '.93'});PR=mix(PR,.62,SN);
      {float w=uWet*(1.-SN)*${o.wet ?? 'smoothstep(-.3,.7,vWN.y)'};diffuseColor.rgb*=1.-.38*w;PR=mix(PR,PR*.38,w);}`)
      .replace('#include <envmap_physical_pars_fragment>', OKTA)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=PM;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(PR,.04,1.);')
      .replace('#include <normal_fragment_begin>', (o.soft ? 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;' : '#include <normal_fragment_begin>') + '\n' + (o.fn || '') + (o.spur ? 'normal=normalize(normal+(viewMatrix*vec4(SPN.x,0.,SPN.y,0.)).xyz);' : ''))
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
      if(SSS>0.){float bk=pow(clamp(dot(-geometryViewDir,normalize(directLight.direction+normal*.35)),0.,1.),2.5)*1.5+.35*clamp(dot(-normal,directLight.direction)+.35,0.,1.);reflectedLight.directDiffuse+=directLight.color*BRDF_Lambert(diffuseColor.rgb*vec3(1.25,1.2,.45))*bk*SSS;}`)
      .replace('#include <lights_fragment_maps>', `#ifdef NOSPEC
      #if defined(USE_ENVMAP)&&defined(RE_IndirectDiffuse)
      iblIrradiance+=getIBLIrradiance(geometryNormal);radiance+=iblIrradiance*.3183;
      #endif
      #else
      #include <lights_fragment_maps>
      #endif`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=AOm;reflectedLight.indirectSpecular*=AOm*AOm;')
      .replace('#include <opaque_fragment>', `if(uFlut.w>0.){float d=length(vWP.xz-uFlut.xz);if(d<130.)outgoingLight+=diffuseColor.rgb*vec3(1.,.95,.84)*uFlut.w*(1.-smoothstep(48.,125.,d))*(.3+.7*max(0.,dot(normal,(viewMatrix*vec4(normalize(vec3((uFlut.x-vWP.x)*.4,24.,(uFlut.z-vWP.z)*.4)),0.)).xyz)));}
if(uFeu.w>0.){vec3 fl=uFeu.xyz-vWP;float fd=dot(fl,fl);if(fd<900.)outgoingLight+=diffuseColor.rgb*vec3(1.,.4,.1)*uFeu.w*1.9/(1.+fd*.24)*(.3+.7*max(0.,dot(normal,(viewMatrix*vec4(normalize(fl),0.)).xyz)));}
if(uGa.w>0.&&abs(vWP.x-uGa.x)<12.25&&abs(vWP.z-uGa.z)<8.05&&vWP.y>uGa.y-.12&&vWP.y<uGa.y+4.7)outgoingLight+=diffuseColor.rgb*vec3(1.,.94,.82)*uGa.w*(.34+.2*max(0.,vWN.y));
if(uStN>.01&&abs(vWP.x-70.)<42.&&abs(vWP.z-7.)<38.){float la=0.;for(int i=0;i<8;i++){vec3 d=uLa[i].xyz-vWP;float r=dot(d,d);la+=uLa[i].w*(.3+.7*max(0.,dot(vWN,d)/sqrt(r+.01)))/(1.+r*.3);}outgoingLight+=diffuseColor.rgb*vec3(1.,.63,.3)*la*uStN;}
if(uPis>.01&&vWP.z<-430.){float wm=winM(vWP.xz);if(wm>0.)outgoingLight+=diffuseColor.rgb*vec3(.93,.96,1.)*uPis*wm*(.16+.5*max(0.,dot(normal,(viewMatrix*vec4(.35,.9,-.25,0.)).xyz)));}
if(uSw.w>.01){vec3 sl=vWP-uSw.xyz;float sd=length(sl);if(sd<75.&&sd>.05){vec3 sn=sl/sd;float sv=dot(sn,uSwD),sh=dot(sn,vec3(uSwD.z,0.,-uSwD.x));float sk=smoothstep(.72,.97,sv)*(1.-smoothstep(.02,.16,sn.y-uSwD.y))*(.45+.55*smoothstep(.42,.12,abs(abs(sh)-.05)));outgoingLight+=diffuseColor.rgb*vec3(1.,.93,.76)*uSw.w*sk*30./(9.+sd*sd*.22)*(1.-smoothstep(45.,75.,sd))*(.3+.7*max(0.,dot(normal,(viewMatrix*vec4(-sn,0.)).xyz)));}}
#include <opaque_fragment>`)
      .replace('#include <opaque_fragment>', o.a2c ? 'gl_FragColor=vec4(outgoingLight,diffuseColor.a);' : '#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => o.key; return m;
}
// Universalmaterial: 0 glatt, 1 Putz, 2 Holz, 3 Ziegel, 4 Stein, 5 Fell/Heu, 6 Lack, 7 Metall, 8 Gummi, 9 Stoff
const uber = (p = {}, key = 'ub', ex = {}) => pbr({ vertexColors: true, ...p }, {
  ...ex, key, tex: ['plaster', 'wood', 'roof', 'rock', 'fur'], vp: 'attribute vec2 aT;attribute float aK;varying vec2 vTX;flat varying float vK;', vb: 'vTX=aT;vK=aK;' + (ex.vb || ''), fp: `varying vec2 vTX;flat varying float vK;
  vec4 tx(int k,vec2 u,vec2 x,vec2 y){if(k==1)return textureGrad(t_plaster,u,x,y);if(k==2)return textureGrad(t_wood,u,x,y);if(k==3)return textureGrad(t_roof,u,x,y);if(k==4)return textureGrad(t_rock,u,x,y);return textureGrad(t_fur,u,x,y);}`,
  fc: `int K=int(vK+.5);vec2 tu=vTX*(K==1?.4:K==2?.7:K==3?.42:K==4?.45:K==9?5.:1.6);
  if((K>0&&K<6)||K==9){vec2 dx=dFdx(tu),dy=dFdy(tu);PT=tbf(-vViewPosition,normalize(vNormal),tu);float ds=length(vViewPosition);
  if(uPom>0.&&ds<16.&&K>=2&&K<=4){vec3 V=normalize(vViewPosition);vec2 o=vec2(dot(V,PT[0]),dot(V,PT[1]))/max(dot(V,PT[2]),.28)*(K==3?.045:K==4?.03:.012)*(1.-smoothstep(10.,16.,ds));tu=K==3?pom(t_roof,tu,o,dx,dy,uPom):K==4?pom(t_rock,tu,o,dx,dy,uPom):pom(t_wood,tu,o,dx,dy,uPom);}
  vec4 T=tx(K,tu,dx,dy);PN=vec3(T.rg*2.-1.,0.);PN.z=sqrt(max(1.-dot(PN.xy,PN.xy),.05));PN.xy*=K==9?.22:K==1?.42:1.;FLIP=false;diffuseColor.rgb*=K==1?(.84+.24*T.a)*vec3(1.1,1.,.82):vec3(K==5?.45+.85*T.a:K==9?.93+.1*T.a:.38+1.1*T.a);AOm=.45+.55*smoothstep(0.,.55,T.b);PR=K==1?.93:K==2?.74-.15*T.b:K==3?.72:K==4?.86-.2*T.b:.95;if(K==5)SSS=.12;}
  else if(K==6){PR=.24;PM=.25;}else if(K==7){PR=.42;PM=.85;}else if(K==8){PR=.68;}`,
  fn: 'if(!FLIP)normal=normalize(PT*PN*(gl_FrontFacing?1.:1.));'
});

/* ---------- Bildkette ---------- */
const HF = THREE.HalfFloatType, G = { q: 'mittel', mb: true, farDirty: true };
const touch0 = matchMedia('(pointer:coarse)').matches;
const QU = { sparsam: { kl: .8, lod: 24, pr: 1.35, ms: 2, ao: 4, vol: 8, pom: 0, grass: .22, sh: 1024, ref: 320, tap: 24, half: .4 }, mittel: { kl: .84, lod: 36, pr: 1.7, ms: 2, ao: 7, vol: 14, pom: 8, grass: .5, sh: 2048, ref: 512, tap: 32, half: .5 }, hoch: { kl: .8, lod: 33, pr: 2, ms: touch0 ? 2 : 4, ao: 7, vol: 11, pom: 12, grass: 1, sh: 2048, ref: 640, tap: 48, half: .5 } };
const DEPTHF = `uniform sampler2D tD;uniform mat4 uIP,uIV;vec3 vp(vec2 u){float z=texture2D(tD,u).r*2.-1.;return vec3((u*2.-1.)*vec2(uIP[0][0],uIP[1][1]),-1.)/(z*uIP[2][3]+uIP[3][3]);}float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
const PU = { tD: { value: null }, tC: { value: null }, uIP: { value: new THREE.Matrix4() }, uIV: { value: new THREE.Matrix4() }, uPM: { value: new THREE.Matrix4() } };
const fm = (u, f) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...PU, ...u }, vertexShader: VSQ, fragmentShader: 'varying vec2 v;' + f });
const PS = {};
function initPasses() {
  // Umgebungsverdeckung, indirektes Licht und Kontaktschatten per Strahlen im Bildraum
  PS.ao = fm({ uL: { value: new THREE.Vector3() }, uN2: { value: 8 }, uAs: { value: 1 } }, DEPTHF + `uniform sampler2D tC;uniform mat4 uPM;uniform vec3 uL;uniform int uN2;uniform float uAs;
  void main(){vec3 P=vp(v);if(-P.z>320.){gl_FragColor=vec4(0.,0.,0.,1.);return;}vec2 e=1./vec2(textureSize(tD,0));vec3 a=vp(v+vec2(e.x,0.))-P,b=P-vp(v-vec2(e.x,0.)),c=vp(v+vec2(0.,e.y))-P,d=P-vp(v-vec2(0.,e.y));vec3 N=normalize(vec3(0.,0.,1e-7)+cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
  float R=.9+min(-P.z*.03,3.),r=clamp(R*uPM[1][1]*.5/-P.z,.004,.16),o=0.,j=ign(gl_FragCoord.xy);vec3 g=vec3(0.);vec2 dv=vec2(cos(j*6.2832),sin(j*6.2832));const mat2 GA=mat2(-.73739,.67546,-.67546,-.73739);
  for(int i=0;i<16;i++){if(i>=uN2)break;float f=(float(i)+j)/float(uN2),t=f*r;vec2 q=v+dv*vec2(1./uAs,1.)*t;dv=GA*dv;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)continue;vec3 D=vp(q)-P;float l=dot(D,D),k=max(dot(N,D)-.03-.0015*-P.z,0.);float w=smoothstep(R*R*3.,0.,l);o+=k/(l+.06)*w*R;g+=min(texture2D(tC,q).rgb,vec3(2.))*k/sqrt(l+.02)*w;}
  float A=pow(clamp(1.-o*1.15/float(uN2),0.,1.),1.35);
  float cs=1.;if(-P.z<45.){vec2 PK=vec2(uPM[0][0],uPM[1][1]);float L=.25+-P.z*.035,sj=L/8.;vec3 p=P+N*(.012-P.z*.0012)+uL*sj*j;for(int i=0;i<8;i++){p+=uL*sj;vec2 s=p.xy*PK/-p.z*.5+.5;if(s.x<0.||s.y<0.||s.x>1.||s.y>1.)break;float z=vp(s).z-p.z;if(z>.012-P.z*.001&&z<.22-P.z*.01){cs=.45+.4*float(i)/8.;break;}}cs=mix(cs,1.,smoothstep(30.,45.,-P.z));if(dot(N,uL)<.02)cs=1.;}
  gl_FragColor=vec4(g/float(uN2),A*cs);}`);
  // Volumetrisches Licht und Nebel
  PS.vol = fm({ uSh: { value: null }, uShN: { value: new THREE.Matrix4() }, uHasN: { value: 0 }, uShF: U.uShF, uShM: U.uShM, uN: U.uN, uT: U.uT, uL: { value: new THREE.Vector3() }, uSC: { value: new THREE.Color() }, uAm: { value: new THREE.Color() }, uFo: { value: 0 }, uSt: { value: 12 } }, '\n#include <packing>\n' + DEPTHF + `uniform sampler2D uSh,uShF,uN;uniform mat4 uShN,uShM;uniform float uHasN,uT,uFo;uniform vec3 uL,uSC,uAm;uniform int uSt;
  float sh(vec3 p){vec3 a=(uShN*vec4(p,1.)).xyz;if(uHasN>.5&&min(a.x,a.y)>.01&&max(max(a.x,a.y),a.z)<.99)return step(a.z-.002,unpackRGBAToDepth(texture2D(uSh,a.xy)));a=(uShM*vec4(p,1.)).xyz;return step(a.z-.0012,texture2D(uShF,a.xy).r);}
  void main(){vec3 P=(uIV*vec4(vp(v),1.)).xyz,O=uIV[3].xyz,D=P-O;float L=length(D);D/=L;L=min(L,260.);float j=ign(gl_FragCoord.xy),T=1.,pd=0.;vec3 S=vec3(0.);float c=dot(D,uL),ph=mix(.5,(1.-.62)/pow(1.+.62-2.*.787*c,1.5)*1.1,.7);
  for(int i=0;i<32;i++){if(i>=uSt)break;float x=(float(i)+j)/float(uSt),d=L*x*x,dt=L*(2.*x)/float(uSt);vec3 p=O+D*d;float n=texture2D(uN,p.xz*.006+vec2(uT*.004,p.y*.01)).r*.6+texture2D(uN,p.xz*.021+vec2(p.y*.03,-uT*.007)).g*.4;
   float de=.00055+uFo*(.004+.05*exp(-max(p.y-3.,0.)*.07)*smoothstep(.28,.68,n))+.0012*exp(-max(p.y-1.,0.)*.11);float a=exp(-de*dt);S+=T*(1.-a)*(uSC*ph*sh(p)+uAm);T*=a;}
  gl_FragColor=vec4(S,T);}`);
  PS.blur = fm({ tI: { value: null }, uD: { value: new THREE.Vector2() } }, `uniform sampler2D tI,tD;uniform vec2 uD;float L(vec2 p){float z=texture2D(tD,p).r*2.-1.;return 624./(2600.12-z*2599.88);}
  void main(){float d=L(v),w=.26;vec4 s=texture2D(tI,v)*w;for(int i=1;i<4;i++){float g=i==1?.21:i==2?.12:.06;for(int k=-1;k<2;k+=2){vec2 q=v+uD*float(i*k);float a=g*exp(-abs(L(q)-d)/(d*.06+.02));s+=texture2D(tI,q)*a;w+=a;}}gl_FragColor=s/w;}`);
  PS.comp = fm({ tA: { value: null }, tV: { value: null } }, `uniform sampler2D tC,tA,tV,tD;void main(){vec3 c=min(texture2D(tC,v).rgb,vec3(40.));float z=texture2D(tD,v).r;if(z<1.){vec4 a=texture2D(tA,v);float l=dot(c,vec3(.3,.6,.1));c*=mix(a.a,1.,smoothstep(1.4,4.,l)*.8);c+=a.rgb*c/(l+.25)*.55;}vec4 f=texture2D(tV,v);gl_FragColor=vec4(c*f.a+f.rgb,1.);}`);
  PS.down = fm({ tI: { value: null }, uTh: { value: 0 }, uD: { value: new THREE.Vector2() } }, `uniform sampler2D tI;uniform float uTh;uniform vec2 uD;void main(){vec3 s=vec3(0.);for(int y=-1;y<2;y+=2)for(int x=-1;x<2;x+=2){vec3 c=min(texture2D(tI,v+uD*vec2(x,y)).rgb,vec3(14.));float l=max(c.r,max(c.g,c.b));s+=c*(uTh>0.?max(l-uTh,0.)/max(l,.001):1.);}gl_FragColor=vec4(s*.25,1.);}`);
  PS.gau = fm({ tI: { value: null }, uD: { value: new THREE.Vector2() } }, `uniform sampler2D tI;uniform vec2 uD;void main(){vec3 s=texture2D(tI,v).rgb*.2;for(int i=1;i<6;i++){float w=i==1?.165:i==2?.115:i==3?.067:i==4?.035:.018;s+=(texture2D(tI,v+uD*float(i)).rgb+texture2D(tI,v-uD*float(i)).rgb)*w;}gl_FragColor=vec4(s,1.);}`);
}
function pipe(w, h, q) {
  const t = (s, o = {}) => new THREE.WebGLRenderTarget(Math.max(2, Math.round(w * s)), Math.max(2, Math.round(h * s)), { type: HF, depthBuffer: false, ...o }), p = { w, h, q };
  p.rt = t(1, { samples: q.ms, depthBuffer: true }); p.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
  p.hdr = t(1); p.a = t(q.half); p.a2 = t(q.half); p.v = t(q.half * .7); p.v2 = t(q.half * .7); p.b = t(.25); p.b2 = t(.25); p.c = t(.0625); p.c2 = t(.0625);
  p.dispose = () => { p.rt.depthTexture.dispose(); for (const k in p) p[k]?.isWebGLRenderTarget && p[k].dispose(); }; return p;
}
const _l3 = new THREE.Vector3(), SAM = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, uniforms: { t: { value: null }, k: { value: 1 }, d: { value: new THREE.Vector2() }, b: { value: new THREE.Vector4() }, mx: { value: 60 } }, vertexShader: VSQ, fragmentShader: 'varying vec2 v;uniform sampler2D t;uniform float k,mx;uniform vec2 d;uniform vec4 b;void main(){vec3 c=vec3(0.);vec2 e=d;if(b.z>0.)e*=smoothstep(.85,1.25,length((v-b.xy)/b.zw));for(int i=0;i<6;i++)c+=min(texture2D(t,v+e*((float(i)+.5)/6.-.5)).rgb,vec3(mx));gl_FragColor=vec4(c/6.*k,1.);}' }), KOP = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: SAM.uniforms, vertexShader: VSQ, fragmentShader: SAM.fragmentShader });
let VK = false;
function runPasses(r, p, c, L) {
  const u = PU, b = (s, t, d, k) => { PS.blur.uniforms.tI.value = s.texture; PS.blur.uniforms.uD.value.set(k ? 0 : 1 / s.width, k ? 1 / s.height : 0); fs(r, PS.blur, d); };
  u.tC.value = p.rt.texture; u.tD.value = p.rt.depthTexture; u.uIP.value.copy(c.projectionMatrix).invert(); u.uIV.value.copy(c.matrixWorld); u.uPM.value.copy(c.projectionMatrix);
  const a = PS.ao.uniforms; a.uL.value.copy(L).transformDirection(c.matrixWorldInverse); a.uN2.value = p.q.ao; a.uAs.value = p.w / p.h; fs(r, PS.ao, p.a); b(p.a, 0, p.a2, 0); b(p.a2, 0, p.a, 1);
  if (p !== main || ph.on || !playing || busy || (VK = !VK)) { const v = PS.vol.uniforms; v.uSh.value = sun.shadow.map?.texture || null; v.uHasN.value = sun.shadow.map ? 1 : 0; v.uShN.value.copy(sun.shadow.matrix); v.uL.value.copy(L); v.uSC.value.copy(sun.color).multiplyScalar(sun.intensity * .12); v.uAm.value.copy(scene.fog.color).multiplyScalar(.75); v.uFo.value = Math.pow(wx.fog, 1.7); v.uSt.value = p.q.vol; fs(r, PS.vol, p.v); b(p.v, 0, p.v2, 0); b(p.v2, 0, p.v, 1); } // Dunst ist weich: jedes zweite Bild genügt
  PS.comp.uniforms.tA.value = p.a.texture; PS.comp.uniforms.tV.value = p.v.texture; fs(r, PS.comp, p.hdr); bluehen(r, p);
}
function bluehen(r, p) {
  const d = PS.down.uniforms, g = PS.gau.uniforms, dn = (s, t, th) => { d.tI.value = s.texture; d.uTh.value = th; d.uD.value.set(1 / s.width, 1 / s.height); fs(r, PS.down, t); }, ga = (s, t) => { g.tI.value = s.texture; g.uD.value.set(1.4 / s.width, 0); fs(r, PS.gau, t); g.tI.value = t.texture; g.uD.value.set(0, 1.4 / s.height); fs(r, PS.gau, s); };
  dn(p.hdr, p.b, 1.05); ga(p.b, p.b2); dn(p.b, p.c, 0); ga(p.c, p.c2);
}

/* ---------- HDR-Himmel als Umgebungslicht, Weltschatten ---------- */
let pm, envRT; const envScene = new THREE.Scene(), envL = new THREE.Vector3(9, 9, 9), farL = new THREE.Vector3(9, 9, 9), farCam = new THREE.OrthographicCamera(-760, 760, 760, -760, 10, 3200); let envT = -99, envSig = '';
function worldLight(r, now, L) {
  const sig = [wx.cl, wx.fog, wx.snow, sunDir.y * 2].map(v => v.toFixed(1)).join();
  if ((envL.distanceTo(sunDir) > .03 || sig !== envSig) && now - envT > .45) {
    envT = now; envSig = sig; envL.copy(sunDir); pm = pm || new THREE.PMREMGenerator(r); if (!envScene.children.length) { const o = new THREE.Mesh(sky.o.geometry, sky.m); o.frustumCulled = false; envScene.add(o); }
    sky.m.uniforms.uEnv.value = 1; const t = pm.fromScene(envScene, .02, .1, 2000); sky.m.uniforms.uEnv.value = 0; scene.environment = t.texture; oktaeder(r, t); envRT?.dispose(); envRT = t; r.setRenderTarget(null); return;
  }
  if (farL.distanceTo(L) > .03) {
    farL.copy(L); const c = farCam; c.position.copy(L).multiplyScalar(1500); c.up.set(0, 1, 0); if (L.y > .98) c.up.set(1, 0, 0); c.lookAt(0, 0, 0); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    U.uShM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    setVis('far'); const su = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false; scene.overrideMaterial = G.fm = G.fm || new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false, fog: false }); r.setRenderTarget(G.far); r.clear(); r.render(scene, c); r.setRenderTarget(null); scene.overrideMaterial = null; r.shadowMap.needsUpdate = su; setVis('main');
  }
}
function initFar() { const S = typeof sparTex === 'function' ? sparTex() : 2048; G.far = new THREE.WebGLRenderTarget(S, S, { format: THREE.RedFormat }); G.far.depthTexture = new THREE.DepthTexture(S, S, THREE.UnsignedIntType); U.uShF.value = G.far.depthTexture; }
