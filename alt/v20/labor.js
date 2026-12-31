// Fotolabor: Entwicklung wie am großen Rechner. Alles bleibt veränderbar, das Original wird nie überschrieben
const LK = 60, LM = 16, FARBN = ['Rot', 'Orange', 'Gelb', 'Grün', 'Aqua', 'Blau', 'Lila', 'Magenta'], FARBW = [0, 30, 58, 115, 180, 218, 272, 318];
const E0 = () => ({ profil: null, belichtung: 0, kontrast: 0, lichter: 0, tiefen: 0, weiss: 0, schwarz: 0, temp: 0, ton: 0, dynamik: 0, saett: 0, sw: 0, struktur: 0, klar: 0, dunst: 0, vig: 0, vigm: 50, vigr: 0, vigf: 50, korn: 0, korng: 25, kornr: 50, scharf: 25, radius: 1, det: 25, mask: 0, rausch: 0, farbr: 0, verz: 0, ca: 0, rand: 0, unsch: 0, fokus: 25, kr: 0, krs: 0, kg: 0, kgs: 0, kb: 0, kbs: 0, kt: 0, gerade: 0, verti: 0, hori: 0, r90: 0, fx: 0, fy: 0, asp: 'orig', crop: null,
  misch: FARBN.map(() => [0, 0, 0]), grad: { t: [0, 0, 0], m: [0, 0, 0], l: [0, 0, 0], g: [0, 0, 0] }, gueb: 50, gabg: 0, kurve: { a: [[0, 0], [1, 1]], r: [[0, 0], [1, 1]], g: [[0, 0], [1, 1]], b: [[0, 0], [1, 1]] }, masken: [] });
const M0 = art => ({ art, an: true, inv: false, st: 100, name: '', p: [], belichtung: 0, kontrast: 0, lichter: 0, tiefen: 0, temp: 0, ton: 0, saett: 0, klar: 0, dunst: 0, schaerfe: 0 });
const kopie = o => JSON.parse(JSON.stringify(o)), LMAX = 6;
/* ---------- Shader ---------- */
const LGLSL = `varying vec2 v;const vec3 LW=vec3(.2126,.7152,.0722);
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 iaces(vec3 y){y=clamp(y,0.,.985);vec3 a=2.43*y-2.51,b=.59*y-.03,c=.14*y;return (-b-sqrt(max(b*b-4.*a*c,0.)))/(2.*a);}
vec3 s2l(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 l2s(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));}
vec3 hsv(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.),p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g)),q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);return vec3(abs(q.z+(q.w-q.y)/(6.*d+1e-6)),d/(q.x+1e-6),q.x);}
vec3 rgb(vec3 c){vec3 p=abs(fract(c.xxx+vec3(1.,2./3.,1./3.))*6.-3.);return c.z*mix(vec3(1.),clamp(p-1.,0.,1.),c.y);}
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}`;
const lm = (u, f) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: VSQ, fragmentShader: LGLSL + f }), uu = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));
const LSH = {
  // Ausschnitt, Drehung, Perspektive und Objektivkorrektur, dazu zurück ins lineare Licht
  geo: lm(uu({ t: null, td: null, uRoh: 0, uD: 0, uA: 1.5, uC: new THREE.Vector4(0, 0, 1, 1), uW: new THREE.Vector4(0, 0, 1, 1), uR: new THREE.Vector2(1, 0), uP: new THREE.Vector2(), uV: 0, uCA: 0, uF: new THREE.Vector2(1, 1), u9: 0, uX: 0, uN: new THREE.Vector2(), uPx: new THREE.Vector2(1, 1) }), `uniform sampler2D t,td;uniform float uRoh,uD,uA,uV,uCA,uX;uniform vec4 uC,uW;uniform vec2 uR,uP,uF,uN,uPx;uniform int u9;
   vec3 dec(vec3 c){return uRoh>.5?(exp2(c*${Math.log2(1 + LM * LK).toFixed(6)})-1.)/${LK}.:iaces(s2l(c))/.82;}
   vec3 le(vec2 p){return dec(texture2D(t,p).rgb);}
   vec2 wo(vec2 o){vec2 p=uC.xy+(o-.5)*uC.zw;p=vec2(p.x*uR.x-p.y*uR.y,p.x*uR.y+p.y*uR.x);p/=max(1.+dot(p,uP),.2);float r=dot(p,p)/(uA*uA+1.)*4.;p*=(1.+uV*r)/(1.+max(uV,0.));vec2 q=vec2(p.x/uA,p.y);q*=uF;if(u9==1)q=vec2(-q.y,q.x);else if(u9==2)q=-q;else if(u9==3)q=vec2(q.y,-q.x);return q+.5;}
   void main(){vec2 o=uW.xy+v*uW.zw,p=wo(o);if(p.x<0.||p.y<0.||p.x>1.||p.y>1.||o.x<0.||o.y<0.||o.x>1.||o.y>1.){gl_FragColor=vec4(uX>.5?vec3(-1.):vec3(0.),1.);return;}
   vec2 e=(p-.5)*dot(p-.5,p-.5)*uCA*.03;vec3 c=le(p);if(uCA!=0.){c.r=le(p-e).r;c.b=le(p+e).b;}
   if(uN.x+uN.y>0.){vec3 L0=log2(c+.003),s=vec3(0.),sc=vec3(0.);float w=0.,wc=0.,y0=dot(L0,LW);for(int i=-3;i<=3;i++)for(int j=-3;j<=3;j++){vec2 k=vec2(float(i),float(j));vec3 q=log2(le(p+k*uPx*1.15)+.003);float d=dot(q,LW)-y0,g=exp(-dot(k,k)*.14),a=g*exp(-d*d*(26.-20.*uN.x)),b=g*exp(-d*d*5.);s+=q*a;w+=a;sc+=(q-dot(q,LW))*b;wc+=b;}float y=mix(y0,dot(s/w,LW),uN.x);vec3 h=mix(L0-y0,sc/wc,uN.y);c=max(exp2(y+h)-.003,0.);}
   gl_FragColor=vec4(c,uD>.5?texture2D(td,p).r:1.);}`),
  // Kleine Übersicht für örtliche Helligkeit, mit Verkleinerungsstufen
  mit: lm(uu({ t: null }), 'uniform sampler2D t;void main(){vec4 c=texture2D(t,v);c.rgb=max(c.rgb,0.);float y=dot(c.rgb,LW);gl_FragColor=vec4(log2(y+.002),min(c.r,min(c.g,c.b)),y,c.a);}'),
  // Nachträgliche Unschärfe aus der gespeicherten Entfernung
  bok: lm(uu({ t: null, uB: 0, uFo: .3, uAs: 1.5 }), 'uniform sampler2D t;uniform float uB,uFo,uAs;float co(float d){return clamp((abs(d-uFo)-.035)*3.2,0.,1.)*uB*.022;}void main(){vec4 c=texture2D(t,v);float c0=co(c.a),w=1.;vec3 s=c.rgb;if(uB>0.)for(int i=1;i<90;i++){float f=sqrt(float(i)/90.)*uB*.022,a=float(i)*2.39996;vec4 q=texture2D(t,v+vec2(cos(a)/uAs,sin(a))*f);float k=co(q.a);if(q.a>c.a)k=min(k,c0*1.5);float m=smoothstep(f*.8-.0012,f*1.05+.0006,k);s+=max(q.rgb,0.)*m;w+=m;}gl_FragColor=vec4(s/w,c.a);}'),
  haupt: lm(uu({ t: null, tm: null, tk: null, tp: null, uW: new THREE.Vector4(0, 0, 1, 1), uC: new THREE.Vector4(), uR: new THREE.Vector2(1, 0), uA: 1.5, uB: [0, 0, 0, 0, 0, 0], uE: [0, 0, 0, 0, 0, 0], uWb: new THREE.Vector2(), uS: new THREE.Vector4(), uSw: 0, uPr: [1, 1, 0], uPs: new THREE.Vector3(), uPh: new THREE.Vector3(1, 1, 1), uMi: Array.from({ length: 8 }, () => new THREE.Vector3()), uGr: Array.from({ length: 4 }, () => new THREE.Vector3()), uGb: new THREE.Vector2(.5, 0), uKa: Array.from({ length: 7 }, () => 0), uVi: new THREE.Vector4(), uAs: 1.5, uRa: 0, uN: 0, uZ: -1, uMt: Array(LMAX).fill(0), uMa: Array.from({ length: LMAX }, () => new THREE.Vector4()), uMb: Array.from({ length: LMAX }, () => new THREE.Vector4()), uM1: Array.from({ length: LMAX }, () => new THREE.Vector4()), uM2: Array.from({ length: LMAX }, () => new THREE.Vector4()), uM3: Array.from({ length: LMAX }, () => new THREE.Vector4()), uDt: 0 }), `
   uniform sampler2D t,tm,tk,tp;uniform vec4 uW,uC,uS,uVi;uniform vec2 uR,uWb,uGb;uniform float uA,uB[6],uE[6],uSw,uPr[3],uKa[7],uAs,uRa,uDt;uniform vec3 uPs,uPh,uMi[8],uGr[4];uniform int uN,uZ,uMt[${LMAX}];uniform vec4 uMa[${LMAX}],uMb[${LMAX}],uM1[${LMAX}],uM2[${LMAX}],uM3[${LMAX}];
   vec4 bl(vec2 p,float l){vec2 s=vec2(textureSize(tm,0))/exp2(l),q=p*s-.5,f=fract(q);q=floor(q)+.5;vec2 w0=f*f*(3.-2.*f);return textureLod(tm,(q+w0)/s,l);}
   float himm(vec3 lin,float d0){vec2 e=1.6/vec2(textureSize(t,0));vec3 a=log2(lin+.01);float s=0.,w=0.;for(int i=0;i<24;i++){float f=float(i)+.5,r=sqrt(f)*1.15,g=f*2.39996;vec4 q=texture2D(t,v+vec2(cos(g),sin(g))*r*e);vec3 d=log2(max(q.rgb,0.)+.01)-a;float k=exp(-dot(d,d)*9.)+1e-4;s+=k*smoothstep(.985,.998,q.a);w+=k;}return s/w;}
   float maske(int i,vec2 o,vec3 lin,float tief,float y){vec4 a=uMa[i],b=uMb[i];int k=uMt[i];vec2 p=uC.xy+(o-.5)*uC.zw;p=vec2(p.x*uR.x-p.y*uR.y,p.x*uR.y+p.y*uR.x);float m=0.;
    if(k==1){vec2 d=a.zw-a.xy;m=clamp(1.-dot(p-a.xy,d)/max(dot(d,d),1e-5),0.,1.);m=m*m*(3.-2.*m);}
    else if(k==2){vec2 d=p-a.xy;float c=cos(b.x),s=sin(b.x);d=vec2(d.x*c+d.y*s,-d.x*s+d.y*c)/max(a.zw,vec2(1e-3));m=1.-smoothstep(1.-b.y,1.+b.y*.25,length(d));}
    else if(k==3){vec4 q=texture2D(tp,vec2(p.x/uA,p.y)+.5);m=b.x<.5?q.r:b.x<1.5?q.g:q.b;}
    else if(k==4)m=smoothstep(.25,.75,himm(lin,tief));
    else if(k==5)m=smoothstep(a.x-a.z,a.x,tief)*(1.-smoothstep(a.y,a.y+a.z,tief));
    else if(k==6){float q=l2s(vec3(y*.82)).r;m=smoothstep(a.x-a.z,a.x,q)*(1.-smoothstep(a.y,a.y+a.z,q));}
    else if(k==7){vec3 h=hsv(l2s(aces(lin*.82)));float d=abs(fract(h.x-a.x+.5)-.5);m=(1.-smoothstep(a.z*.5,a.z,d))*smoothstep(.04,.16,h.y);}
    return (b.w>.5?1.-m:m)*b.z;}
   void main(){vec4 S=texture2D(t,v);vec2 o=uW.xy+v*uW.zw;if(S.r<0.){gl_FragColor=vec4(.075,.078,.082,0.);return;}vec3 c=max(S.rgb,0.);float tief=S.a;
    float ex=uB[0],ko=uB[1],li=uB[2],ti=uB[3],kl=uE[1],du=uE[2],te=uWb.x,tn=uWb.y,sa=uS.y,sh=0.,zeig=0.;
    if(uN>0){float y0=dot(c,LW);for(int i=0;i<${LMAX};i++){if(i>=uN)break;float m=maske(i,o,c,tief,y0);if(i==uZ)zeig=m;ex+=uM1[i].x*m;ko+=uM1[i].y*m;li+=uM1[i].z*m;ti+=uM1[i].w*m;te+=uM2[i].x*m;tn+=uM2[i].y*m;sa+=uM2[i].z*m;kl+=uM2[i].w*m;du+=uM3[i].x*m;sh+=uM3[i].y*m;}}
    float rr=dot((o-.5)*vec2(uAs,1.),(o-.5)*vec2(uAs,1.))/(uAs*uAs+1.)*4.;c*=1.+uRa*rr*1.1;
    vec3 wb=exp2(vec3(te*.62,-tn*.42+te*.04,-te*.78));wb/=dot(wb,LW);c*=wb;
    if(du!=0.){vec3 A=vec3(max(textureLod(tm,vec2(.5),8.).b*1.9,.25))*vec3(.96,1.,1.06);if(du>0.){float d=min(bl(o,3.).g,dot(c,LW)*1.4)/A.r,q=1.-.92*du*clamp(d,0.,1.);if(uDt>.5)q=mix(q,q*mix(1.,.75,du),smoothstep(.45,.9,tief));c=max((c-A*(1.-q)*.9)/max(q,.16),0.);}else{float f=uDt>.5?smoothstep(.3,.98,tief):smoothstep(1.,.2,o.y)*.6+.3;c=mix(c,A*.95,-du*.85*f);}}
    float y=dot(c,LW),L=log2(y+.002),B5=bl(o,4.).r,B3=bl(o,1.6).r;float base=mix(L,B5+log2(dot(wb,LW)),.62)+ex;
    if(kl!=0.){float d=L-B5,w=1.-smoothstep(1.6,4.2,abs(B5+2.4));L+=clamp(d,-1.5,1.5)*kl*.62*w;}if(uE[0]!=0.){float d=L-B3;L+=clamp(d,-.8,.8)*uE[0]*.95;}
    L+=ex;float wl=smoothstep(-2.6,1.4,base),wt=1.-smoothstep(-6.2,-1.6,base);L+=li*(li<0.?1.9:1.15)*wl+ti*(ti>0.?2.1:1.7)*wt;
    c*=exp2(L)/(y+.002);{float k=exp2(ko*.72),pv=.19;c=pv*pow(c/pv+1e-5,vec3(k));}
    c=l2s(aces(c*.82));float g=dot(c,vec3(.27,.63,.1));c=mix(vec3(g),c,uPr[0]);c=(c-.5)*uPr[1]+.5;c=c*uPh+uPs*(1.-g);c=mix(c,vec3(.5),uPr[2]*2.*(1.-g));
    float we=1.-uB[4]*.22,sw=-uB[5]*.16;c=(c-sw)/max(we-sw,.2);c=mix(c,vec3(1.)-exp(-(c-.86)*7.14)*.14,step(.86,c));c=clamp(c,0.,1.);
    c=vec3(texture2D(tk,vec2(c.r*.99609+.00195,.5)).r,texture2D(tk,vec2(c.g*.99609+.00195,.5)).g,texture2D(tk,vec2(c.b*.99609+.00195,.5)).b);
    // Kalibrierung: Grundfarben drehen
    {vec3 h=hsv(c);float wr=max(0.,1.-abs(fract(h.x+.5)-.5)*4.5),wg=max(0.,1.-abs(h.x-.333)*4.5),wb2=max(0.,1.-abs(h.x-.64)*4.);h.x=fract(h.x+(uKa[0]*wr+uKa[2]*wg+uKa[4]*wb2)*.1+1.);h.y=clamp(h.y*(1.+uKa[1]*wr+uKa[3]*wg+uKa[5]*wb2),0.,1.);c=rgb(h);c.g*=1.-uKa[6]*.12*(1.-dot(c,LW));}
    // Farbmischer mit weichen Übergängen
    {vec3 h=hsv(c);float H=h.x*360.;vec3 m=vec3(0.);float Wn[9];Wn[0]=0.;Wn[1]=30.;Wn[2]=58.;Wn[3]=115.;Wn[4]=180.;Wn[5]=218.;Wn[6]=272.;Wn[7]=318.;Wn[8]=360.;for(int i=0;i<8;i++){if(H>=Wn[i]&&H<Wn[i+1]){float f=(H-Wn[i])/(Wn[i+1]-Wn[i]);f=f*f*(3.-2.*f);m=mix(uMi[i],i==7?uMi[0]:uMi[i+1],f);}}
     if(uSw>.5){float w=smoothstep(.02,.35,h.y);c=vec3(clamp(dot(c,vec3(.3,.59,.11))*(1.+m.z*w*1.1),0.,1.));}else if(dot(abs(m),vec3(1.))>0.){float w=smoothstep(.02,.22,h.y),y1=dot(c,LW);h.x=fract(h.x+m.x*.1*w+1.);h.y=clamp(h.y*(m.y>0.?1.+m.y*1.1*(1.-h.y*.5):1.+m.y),0.,1.);c=rgb(h);float y2=dot(c,LW);c*=y1/max(y2,1e-3);c*=exp2(m.z*1.15*w);float mx=max(c.r,max(c.g,c.b));if(mx>1.)c=mix(c/mx,vec3(1.),.35*(1.-1./mx));}}
    {vec3 h=hsv(c);float y1=dot(c,LW),sk=1.-.55*smoothstep(.12,.02,abs(h.x-.07)),f=1.+sa+(sa>0.?sa*.35:0.);f*=1.+uS.x*(uS.x>0.?(1.-h.y)*(1.-h.y)*1.7*sk:h.y<.5?1.:.6);c=max(mix(vec3(y1),c,max(f,0.)),0.);}
    // Color Grading
    {float y1=dot(c,LW),b=mix(.12,.6,uGb.x),z=.5-uGb.y*.3,wt2=1.-smoothstep(z-b,z+b*.25,y1),wl2=smoothstep(z-b*.25,z+b,y1),wm=clamp(1.-wt2-wl2,0.,1.);float W4[4];W4[0]=wt2;W4[1]=wm;W4[2]=wl2;W4[3]=1.;for(int i=0;i<4;i++){vec3 k=uGr[i];if(k.y==0.&&k.z==0.)continue;vec3 f=rgb(vec3(k.x,1.,1.));f-=dot(f,LW);c+=f*k.y*.34*W4[i]*(.35+.65*sqrt(max(y1*(1.-y1)*4.,0.)));c+=k.z*.28*W4[i]*(i==0?(1.-y1):i==2?y1:1.-abs(y1-.5));}}
    if(uVi.x!=0.){vec2 q=(o-.5)*2.;float as=mix(uAs,1.,clamp(uVi.z*.5+.5,0.,1.));q.x*=uVi.z>0.?mix(1.,uAs,uVi.z):1.;float n=uVi.z<0.?2.-uVi.z*4.:2.,r=pow(pow(abs(q.x),n)+pow(abs(q.y),n),1./n)/(uVi.z>0.?mix(1.414,sqrt(1.+uAs*uAs),uVi.z):1.414),m=mix(.15,1.,uVi.y),fw=mix(.02,.7,uVi.w),k=smoothstep(m-fw,m+fw*.6,r);c=uVi.x<0.?c*exp2(uVi.x*2.3*k):mix(c,vec3(1.),uVi.x*k*.92);}
    if(uZ>=0)c=mix(c,vec3(.95,.12,.1),zeig*.55);
    gl_FragColor=vec4(clamp(c,0.,1.),.5+clamp(sh,-1.,1.)*.45);}`),
  // Schärfen, Korn und die Ausgabe
  aus: lm(uu({ t: null, tv: null, uW: new THREE.Vector4(0, 0, 1, 1), uP: new THREE.Vector2(1, 1), uS: new THREE.Vector4(), uK: new THREE.Vector3(), uG: new THREE.Vector2(1920, 1280), uCl: 0, uT: -1 }), `uniform sampler2D t,tv;uniform vec4 uW,uS;uniform vec2 uP,uG;uniform vec3 uK;uniform float uCl,uT;
   float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+1.),f.x),f.y);}
   void main(){vec4 q=texture2D(t,v);if(q.a<=0.){gl_FragColor=vec4(q.rgb,1.);return;}vec3 c=q.rgb;float am=uS.x+(q.a-.5)/.45*1.1;
    if(am!=0.){vec2 e=uP*uS.y;float y=dot(c,LW),s=0.,w=0.,gr=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec2 k=vec2(float(i),float(j))*.8;float g=exp(-dot(k,k)*.55),n=dot(texture2D(t,v+k*e).rgb,LW);s+=n*g;w+=g;gr=max(gr,abs(n-y));}float d=y-s/w,li=mix(.035,.16,uS.z);d=clamp(d,-li,li);float m=uS.w>0.?smoothstep(uS.w*.02,uS.w*.12+.01,gr):1.;c+=d*am*1.9*m;}
    vec2 o=uW.xy+v*uW.zw;if(uK.x>0.){vec2 p=o*uG/mix(1.1,4.2,uK.y);float n=mix(vn(p)-.5+(vn(p*2.1+7.)-.5)*.6,(hs(floor(p*1.7))-.5),uK.z*.6),y=dot(c,LW);c+=n*uK.x*.34*(.35+.65*sqrt(max(4.*y*(1.-y),0.)));}
    if(uT>=0.&&o.x>uT){vec4 r=texture2D(tv,v);c=r.a<=0.?c:r.rgb;}c=clamp(c,0.,1.);
    if(uCl>.5){float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b));if(lo>.992)c=vec3(1.,.1,.1);else if(hi<.008)c=vec3(.15,.35,1.);}
    gl_FragColor=vec4(c+(hs(gl_FragCoord.xy)-.5)/255.,1.);}`)
};
/* ---------- Rechnen ---------- */
const LB = { an: false, dirty: 0, z: 1, px: 0, py: 0, S: { x: 0, y: 0, w: 100, h: 100 }, H: [], hi: -1, werk: null, rt: {} };
const lin2 = (P, x) => { const k = kurve(P); return clamp(k(x), 0, 1); };
function kurvenTex(K) { const d = LB.kd = LB.kd || new Uint8Array(1024), m = kurve(K.a), r = kurve(K.r), g = kurve(K.g), b = kurve(K.b); for (let i = 0; i < 256; i++) { const x = i / 255; d[i * 4] = 255 * clamp(m(clamp(r(x), 0, 1)), 0, 1); d[i * 4 + 1] = 255 * clamp(m(clamp(g(x), 0, 1)), 0, 1); d[i * 4 + 2] = 255 * clamp(m(clamp(b(x), 0, 1)), 0, 1); d[i * 4 + 3] = 255; } if (!LB.kt) { LB.kt = new THREE.DataTexture(d, 256, 1); LB.kt.magFilter = LB.kt.minFilter = THREE.LinearFilter; } LB.kt.needsUpdate = true; return LB.kt; }
const lrt = (k, w, h, o) => { let r = LB.rt[k]; if (r && r.width === w && r.height === h) return r; r?.dispose(); return LB.rt[k] = new THREE.WebGLRenderTarget(w, h, { type: HF, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o }); };
const seiteA = E => { const a = LB.bw / LB.bh; return E.r90 % 2 ? 1 / a : a; }, voll = E => ({ x: 0, y: 0, w: seiteA(E), h: 1 });
// Passt der Ausschnitt in das gedrehte Bild? Sonst wird er kleiner
function drin(E, c) { const A = seiteA(E), t = E.gerade * PI / 180, co = Math.cos(t), si = Math.sin(t), px = E.hori / 100 * .45, py = -E.verti / 100 * .45, V = E.verz / 100 * .22; for (const [a, b] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5], [0, .5], [0, -.5], [.5, 0], [-.5, 0]]) { const X = c.x + a * c.w, Y = c.y + b * c.h; let x = X * co - Y * si, y = X * si + Y * co; const n = Math.max(1 + x * px + y * py, .2); x /= n; y /= n; const r = (x * x + y * y) / (A * A + 1) * 4, k = (1 + V * r) / (1 + Math.max(V, 0)); if (Math.abs(x * k) > A / 2 + 1e-4 || Math.abs(y * k) > .5 + 1e-4) return false; } return true; }
function passend(E, c) { if (drin(E, c)) return c; let a = 0, b = 1; const f = k => ({ x: c.x * k, y: c.y * k, w: c.w * k, h: c.h * k }); for (let i = 0; i < 24; i++) { const m = (a + b) / 2; drin(E, f(m)) ? a = m : b = m; } return f(a); }
const ausschnitt = E => E.crop ? passend(E, E.crop) : passend(E, voll(E));
const FARBE = h => h / 360;
function laborRechnen(E, w, h, W, ziel, o = {}) {
  const g = LSH.geo.uniforms, m = LSH.haupt.uniforms, a = LSH.aus.uniforms, frei = o.frei, C = frei ? { ...voll(E), w: seiteA(E) * 1.0 } : ausschnitt(E), t = E.gerade * PI / 180, set = (ww, hh, win, rt) => { g.uW.value.set(...win); g.uX.value = 1; fs(rn, LSH.geo, rt); };
  if (frei) { const s = Math.abs(Math.cos(t)) + Math.abs(Math.sin(t)) * Math.max(seiteA(E), 1 / seiteA(E)); C.w *= frei; C.h *= frei; }
  g.t.value = LB.tex; g.td.value = LB.td; g.uD.value = LB.td ? 1 : 0; g.uRoh.value = LB.roh ? 1 : 0; g.uA.value = seiteA(E); g.uC.value.set(C.x, C.y, C.w, C.h); g.uR.value.set(Math.cos(t), Math.sin(t)); g.uP.value.set(E.hori / 100 * .45, -E.verti / 100 * .45); g.uV.value = E.verz / 100 * .22; g.uCA.value = E.ca / 100; g.uF.value.set(E.fx ? -1 : 1, E.fy ? -1 : 1); g.u9.value = E.r90 % 4; g.uPx.value.set(1 / LB.bw, 1 / LB.bh);
  // Übersicht über das ganze Bild, bleibt beim Hineinzoomen gleich
  const As = C.w / C.h, mw = As >= 1 ? 512 : Math.round(512 * As), mh = As >= 1 ? Math.round(512 / As) : 512; g.uN.value.set(0, 0); set(mw, mh, [0, 0, 1, 1], lrt('k', mw, mh)); LSH.mit.uniforms.t.value = LB.rt.k.texture; fs(rn, LSH.mit, lrt('m', mw, mh, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }));
  g.uN.value.set(E.rausch / 100, E.farbr / 100); set(w, h, W, lrt('g', w, h)); let q = LB.rt.g; if (E.unsch > 0 && LB.td) { const b = LSH.bok.uniforms; b.t.value = q.texture; b.uB.value = E.unsch / 100 / W[3]; b.uFo.value = E.fokus / 100; b.uAs.value = w / h; fs(rn, LSH.bok, lrt('b', w, h)); q = LB.rt.b; }
  m.t.value = q.texture; m.tm.value = LB.rt.m.texture; m.tk.value = kurvenTex(E.kurve); m.tp.value = pinselTex(); m.uW.value.set(...W); m.uC.value.copy(g.uC.value); m.uR.value.copy(g.uR.value); m.uA.value = seiteA(E); m.uAs.value = As; m.uDt.value = LB.td ? 1 : 0; const n = k => E[k] / 100;
  m.uB.value = [E.belichtung, n('kontrast'), n('lichter'), n('tiefen'), n('weiss'), n('schwarz')]; m.uE.value = [n('struktur'), n('klar'), n('dunst'), 0, 0, 0]; m.uWb.value.set(n('temp'), n('ton')); m.uS.value.set(n('dynamik'), n('saett'), 0, 0); m.uSw.value = E.sw ? 1 : 0; m.uRa.value = n('rand');
  const F = LB.roh || E.profil != null ? FILM[E.profil ?? LB.film] : FILM[0], P = LB.roh || E.profil != null && !LB.alt ? F : null; if (P) { m.uPr.value = [P[1], P[2], P[5]]; m.uPs.value.set(...P[3]); m.uPh.value.set(...P[4]); } else { m.uPr.value = [1, 1, 0]; m.uPs.value.set(0, 0, 0); m.uPh.value.set(1, 1, 1); }
  E.misch.forEach((v, i) => m.uMi.value[i].set(v[0] / 100, v[1] / 100, v[2] / 100)); ['t', 'm', 'l', 'g'].forEach((k, i) => m.uGr.value[i].set(E.grad[k][0] / 360, E.grad[k][1] / 100, E.grad[k][2] / 100)); m.uGb.value.set(E.gueb / 100, E.gabg / 100); m.uKa.value = ['kr', 'krs', 'kg', 'kgs', 'kb', 'kbs', 'kt'].map(n); m.uVi.value.set(n('vig'), n('vigm'), n('vigr'), n('vigf'));
  const MS = E.masken.filter(x => x.an); m.uN.value = MS.length; m.uZ.value = o.maske != null ? MS.indexOf(E.masken[o.maske]) : -1; MS.forEach((x, i) => { m.uMt.value[i] = { linear: 1, radial: 2, pinsel: 3, himmel: 4, tiefe: 5, licht: 6, farbe: 7 }[x.art]; const p = x.p; m.uMa.value[i].set(p[0] || 0, p[1] || 0, p[2] || 0, p[3] || 0); m.uMb.value[i].set(p[4] || 0, p[5] || 0, x.st / 100, x.inv ? 1 : 0); m.uM1.value[i].set(x.belichtung, x.kontrast / 100, x.lichter / 100, x.tiefen / 100); m.uM2.value[i].set(x.temp / 100, x.ton / 100, x.saett / 100, x.klar / 100); m.uM3.value[i].set(x.dunst / 100, x.schaerfe / 100, 0, 0); });
  fs(rn, LSH.haupt, lrt('h', w, h, { type: THREE.HalfFloatType }));
  // Bildpunkte des Originals je Ausgabepunkt, damit Schärfe und Korn überall gleich aussehen
  const bpx = C.h * (E.r90 % 2 ? LB.bw : LB.bh) * W[3] / h; a.t.value = LB.rt.h.texture; a.uW.value.set(...W); a.uP.value.set(1 / w, 1 / h).divideScalar(Math.max(bpx, .5)); a.uS.value.set(n('scharf'), Math.max(E.radius, bpx * .9), n('det'), n('mask')); a.uK.value.set(n('korn'), n('korng'), n('kornr')); a.uG.value.set(C.w, C.h).multiplyScalar(E.r90 % 2 ? LB.bw : LB.bh); a.uCl.value = o.clip ? 1 : 0; a.uT.value = o.teil ?? -1; a.tv.value = o.vor || null; if (ziel !== undefined) fs(rn, LSH.aus, ziel); return C;
}
/* ---------- Pinselmasken ---------- */
function pinselTex() { if (!LB.pc) { const c = LB.pc = document.createElement('canvas'); c.width = c.height = 512; LB.pg = c.getContext('2d', { willReadFrequently: true }); LB.pt = new THREE.CanvasTexture(c); LB.pt.generateMipmaps = false; LB.pt.minFilter = THREE.LinearFilter; LB.pt.colorSpace = THREE.NoColorSpace; } return LB.pt; }
const pinselK = E => E.masken.filter(m => m.art === 'pinsel');
function pinselMalen(E) { pinselTex(); const g = LB.pg, K = pinselK(E); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); K.slice(0, 3).forEach((m, k) => { m.p[4] = k; const t = document.createElement('canvas'); t.width = t.height = 512; const h = t.getContext('2d'); for (const s of m.zug || []) tupfen(h, s); h.globalCompositeOperation = 'source-in'; h.fillStyle = ['#f00', '#0f0', '#00f'][k]; h.fillRect(0, 0, 512, 512); g.globalCompositeOperation = 'lighter'; g.drawImage(t, 0, 0); }); LB.pt.needsUpdate = true; LB.dirty = 1; }
function tupfen(g, s) { const [r, hart, fl, weg] = s.w, A = seiteA(LB.E); g.globalCompositeOperation = weg ? 'destination-out' : 'source-over'; for (let i = 0; i < s.p.length; i += 2) { const x = (s.p[i] / A + .5) * 512, y = (.5 - s.p[i + 1]) * 512, ry = r * 512, rx = ry / A; g.save(); g.translate(x, y); g.scale(rx / ry, 1); const q = g.createRadialGradient(0, 0, ry * hart * .95, 0, 0, ry); q.addColorStop(0, `rgba(255,255,255,${fl})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, ry, 0, 7); g.fill(); g.restore(); } }
/* ---------- Laden und Speichern ---------- */
const bildAus = async b => { const u = URL.createObjectURL(new Blob([b], { type: 'image/jpeg' })), i = new Image(); i.src = u; try { await i.decode(); } finally { setTimeout(() => URL.revokeObjectURL(u), 4000); } return i; };
async function laborLaden(s) {
  LB.lade = s.id; const roh = !!s.r, im = await bildAus(roh ? s.r : s.o0 || s.buf), td = s.d ? await bildAus(s.d) : null; if (LB.lade !== s.id) return; LB.tex?.dispose(); LB.td?.dispose(); const mk = i => { const t = new THREE.Texture(i); t.colorSpace = THREE.NoColorSpace; t.flipY = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };
  LB.tex = mk(im); LB.td = td ? mk(td) : null; if (LB.td) { LB.td.generateMipmaps = false; LB.td.minFilter = THREE.LinearFilter; } LB.bw = im.naturalWidth; LB.bh = im.naturalHeight; LB.roh = roh; LB.film = Math.max(0, FILM.findIndex(f => f[0] === s.film)); LB.s = s; LB.E = Object.assign(E0(), s.e ? kopie(s.e) : {}); LB.H = [{ n: 'Geöffnet', e: kopie(LB.E) }]; LB.hi = 0; LB.z = 1; LB.px = LB.py = 0; LB.mi = -1; pinselMalen(LB.E); LB.dirty = 1; LB.neu = false;
}
const unveraendert = E => { const a = E0(); return JSON.stringify({ ...E, profil: null }) === JSON.stringify(a) && E.profil == null; };
// In voller Größe entwickeln
async function laborBlob(E, lang = 0, typ = 'image/jpeg', q = .93) {
  const C = ausschnitt(E), f = E.r90 % 2 ? LB.bw : LB.bh; let w = Math.round(C.w * f), h = Math.round(C.h * f); const k = lang ? lang / Math.max(w, h) : 1; w = Math.max(16, Math.round(w * k)); h = Math.max(16, Math.round(h * k)); const z = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }), p = new Uint8Array(w * h * 4); laborRechnen(E, w, h, [0, 0, 1, 1], z); rn.readRenderTargetPixels(z, 0, 0, w, h, p); rn.setRenderTarget(null); z.dispose(); LB.dirty = 1;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const I = new ImageData(w, h), l = w * 4; for (let y = 0; y < h; y++) I.data.set(p.subarray((h - 1 - y) * l, (h - y) * l), y * l); for (let i = 3; i < I.data.length; i += 4) I.data[i] = 255; c.getContext('2d').putImageData(I, 0, 0); return typ ? { c, w, h, b: await new Promise(r => c.toBlob(r, typ, q)) } : { c, w, h };
}
async function laborSichern() {
  if (!LB.s || !LB.neu || LB.sich) return; LB.sich = true; const s = LB.s, E = LB.E; try { if (!s.o0) s.o0 = s.buf; if (unveraendert(E)) { s.buf = s.o0; delete s.e; const im = await bildAus(s.buf); s.k = await klein2(im); s.a = im.naturalWidth / im.naturalHeight; } else { const r = await laborBlob(E); s.buf = await r.b.arrayBuffer(); s.k = await klein(r.c); s.a = r.w / r.h; s.e = kopie(E); r.c.width = r.c.height = 0; } for (const i of [s.id, 'k' + s.id]) { const u = urls.get(i); if (u) URL.revokeObjectURL(u); urls.delete(i); } await dbDo('put', s); LB.neu = false; thumb(); } finally { LB.sich = false; }
}
const klein2 = async i => { const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); const k = await klein(c); c.width = c.height = 0; return k; };
