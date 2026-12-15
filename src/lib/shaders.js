/* Semua shader GLSL ES 3.0 */
import { TREAD } from "../models/tank.js";

const HEAD = `#version 300 es
precision highp float;
precision highp sampler3D;
`;
const NOISE = `
uniform sampler3D uNoise;
float noise(vec3 p){ return texture(uNoise, p / 32.0).r; }
float fbm(vec3 p){ return noise(p)*.55 + noise(p*2.13+7.0)*.3 + noise(p*4.41+13.0)*.15; }
`;
const ROT = `
mat3 rx(float a){ float c=cos(a), s=sin(a); return mat3(1.0,0.0,0.0, 0.0,c,s, 0.0,-s,c); }
mat3 ry(float a){ float c=cos(a), s=sin(a); return mat3(c,0.0,-s, 0.0,1.0,0.0, s,0.0,c); }
mat3 rz(float a){ float c=cos(a), s=sin(a); return mat3(c,s,0.0, -s,c,0.0, 0.0,0.0,1.0); }
mat3 axisRot(vec3 a, float t){
  float c=cos(t), s=sin(t), k=1.0-c;
  return mat3(a.x*a.x*k+c, a.x*a.y*k+a.z*s, a.x*a.z*k-a.y*s,
              a.y*a.x*k-a.z*s, a.y*a.y*k+c, a.y*a.z*k+a.x*s,
              a.z*a.x*k+a.y*s, a.z*a.y*k-a.x*s, a.z*a.z*k+c);
}
float hash(float n){ return fract(sin(n*91.3458)*47453.5453); }
`;
const num = v => v.toFixed(4);

/* ---------- kendaraan ---------- */
export const MODEL_VS =
    HEAD +
    ROT +
    `
layout(location=0) in vec3 aPos;   layout(location=1) in vec3 aNorm;
layout(location=2) in vec3 aColor; layout(location=3) in vec3 aCent;
layout(location=4) in vec3 aPivot; layout(location=5) in vec3 aExp;
layout(location=6) in vec4 aMeta;  layout(location=7) in vec3 aBary;
uniform mat4 uVP, uModel;
uniform float uExplode, uShatter, uTurret, uRecoil, uWheel, uTread, uProp, uStage1, uStage2, uHatch, uStore, uDoor, uFairing;
out vec3 vW, vN, vColor, vBary, vL;
out float vMat, vGroup, vShat;

/* lintasan rantai tank berbentuk stadion */
void tread(inout vec3 p, inout vec3 n){
  const float L=${num(TREAD.L)}, R=${num(TREAD.R)}, Y=${num(TREAD.y)}, PI=3.14159265;
  float d = fract(aPivot.x + uTread) * (2.0*L + 2.0*PI*R);
  vec2 c; float phi;
  if (d < L)                { phi = -PI*0.5; c = vec2(-L*0.5 + d, Y-R); }
  else if (d < L + PI*R)    { phi = -PI*0.5 + (d-L)/R; c = vec2(L*0.5, Y) + R*vec2(cos(phi), sin(phi)); }
  else if (d < 2.0*L + PI*R){ phi = PI*0.5; c = vec2(L*0.5 - (d-L-PI*R), Y+R); }
  else                      { phi = PI*0.5 + (d-2.0*L-PI*R)/R; c = vec2(-L*0.5, Y) + R*vec2(cos(phi), sin(phi)); }
  mat3 m = rz(phi - PI*0.5);
  p = m*p + vec3(c, aPivot.y);
  n = m*n;
}
void animate(inout vec3 p, inout vec3 n){
  int a = int(aMeta.x + 0.5);
  if (a == 0) return;
  mat3 m;
  if (a == 1)      { m = rz(-uWheel); p = aPivot + m*(p-aPivot); n = m*n; }
  else if (a == 2) { m = rx(uProp);   p = aPivot + m*(p-aPivot); n = m*n; }
  else if (a == 3 || a == 4) {
    if (a == 4) p.x -= uRecoil;
    m = ry(uTurret); p = aPivot + m*(p-aPivot); n = m*n;
  }
  else if (a == 5) tread(p, n);
  else if (a == 6) { float k=uStage1; m = rz(k*1.3);  vec3 c=vec3(0.0,-2.2,0.0); p = c + m*(p-c) + vec3(k*k*3.4, -k*k*9.0 - k*1.2, 0.0); n = m*n; }
  else if (a == 7) { float k=uStage2; m = rz(-k*1.1); vec3 c=vec3(0.0,0.5,0.0);  p = c + m*(p-c) + vec3(-k*k*3.0, -k*k*8.0 - k*1.0, 0.0); n = m*n; }
  else if (a == 8) { m = rz(uHatch*1.9); p = aPivot + m*(p-aPivot); n = m*n; }
  else if (a == 9) { float t = clamp(uStore*1.5 - aPivot.x*0.28, 0.0, 1.0); p.y -= min(t*6.0, 1.0)*0.3; p.x += t*t*24.0; }
  else if (a == 10) { p.x += aPivot.x*uDoor*1.3; }
  else if (a == 11) { vec3 c=vec3(0.0,2.6,0.0); m = rz(-aPivot.x*uFairing*1.2); p = c + m*(p-c) + vec3(aPivot.x*uFairing*0.9, uFairing*0.4, 0.0); n = m*n; }
}
void main(){
  vec3 p = aPos, n = aNorm, c = aCent, cn = aNorm;
  animate(p, n); animate(c, cn);
  float ex = smoothstep(0.0, 1.0, uExplode);
  p += aExp*ex; c += aExp*ex;
  vL = p;
  float seed = aMeta.z;
  float k = clamp(uShatter*1.35 - seed*0.35, 0.0, 1.0);
  if (k > 0.0) {
    float e = 1.0 - pow(1.0-k, 3.0);
    vec3 r = normalize(vec3(hash(seed*3.1)-0.5, hash(seed*5.7)-0.4, hash(seed*9.3)-0.5) + 1e-4);
    mat3 m = axisRot(r, e*(3.0 + seed*9.0));
    p = c + m*(p-c)*(1.0 - k*k);
    n = m*n;
    p += normalize(c*vec3(0.5,1.4,1.4) + r*1.5) * e * (1.5 + seed*4.5);
  }
  vec4 w = uModel*vec4(p,1.0);
  vW = w.xyz; vN = mat3(uModel)*n; vColor = aColor; vBary = aBary;
  vMat = aMeta.y; vGroup = aMeta.w; vShat = k;
  gl_Position = uVP*w;
}`;

export const MODEL_FS =
    HEAD +
    NOISE +
    `
in vec3 vW, vN, vColor, vBary, vL;
in float vMat, vGroup, vShat;
uniform vec3 uEye, uAccent, uSun, uSunCol, uSky, uGnd, uScanAxis;
uniform vec2 uScanRange;
uniform float uTime, uHolo, uScan, uClipY, uFocus, uFocusAmt, uGlowAmt, uHeat;
out vec4 o;
void main(){
  if (vW.y < uClipY) discard;
  vec3 N = normalize(vN), V = normalize(uEye - vW);
  if (dot(N,V) < 0.0) N = -N;
  float mat = floor(vMat + 0.5);
  vec3 base = vColor;
  if (mat < 0.5) base *= 0.78 + 0.46*noise(vL*5.0);
  if (mat < 1.5) {                              /* garis sambungan panel */
    float q = vL.x*1.7 + vL.y*0.13;
    float d = abs(fract(q) - 0.5), w = fwidth(q);
    base *= 1.0 - 0.3*(1.0 - smoothstep(0.0, w*1.4, 0.5 - d));
  }
  float ndl = max(dot(N,uSun), 0.0);
  vec3 col = base*(mix(uGnd, uSky, N.y*0.5+0.5)*1.15 + uSunCol*ndl*1.3);
  vec3 H = normalize(uSun + V);
  float shin = mat == 1.0 ? 38.0 : mat == 2.0 ? 110.0 : 20.0;
  float spk  = mat == 1.0 ? 0.65 : mat == 2.0 ? 1.4 : mat == 4.0 ? 0.04 : 0.16;
  col += uSunCol * pow(max(dot(N,H),0.0), shin) * spk;
  float fres = pow(1.0 - max(dot(N,V),0.0), 3.0);
  col += mix(uSky, uAccent, 0.5) * fres * (mat == 4.0 ? 0.15 : 0.55);
  if (mat == 2.0) col += mix(uGnd, uSky, smoothstep(-0.2, 0.6, reflect(-V,N).y)) * 0.8;
  if (mat == 3.0) col = base * (1.6 + 0.35*sin(uTime*23.0 + vL.x*9.0 + vL.z*13.0)) * uGlowAmt + base*0.25;
  col += vec3(1.0, 0.36, 0.08) * uHeat * smoothstep(1.0, 4.2, vL.y) * (0.5 + fres*2.0);

  float focus = 1.0 - step(0.5, abs(vGroup - uFocus));
  col *= mix(1.0, mix(0.4, 1.1, focus), uFocusAmt);
  col += uAccent * focus * uFocusAmt * (0.1 + fres*0.55);

  /* hologram + garis pindai */
  vec3 fw = fwidth(vBary);
  vec3 a = smoothstep(vec3(0.0), fw*1.3, vBary);
  float wire = 1.0 - min(min(a.x,a.y), a.z);
  float q01 = (dot(vL, uScanAxis) - uScanRange.x) / (uScanRange.y - uScanRange.x);
  float s = uScan*1.2 - 0.1 - q01;
  vec3 holo = uAccent*(0.05 + wire*0.8 + fres*0.45 + 0.05*step(0.5, fract(vW.y*9.0 - uTime*2.0))) + base*0.16;
  col = mix(col, holo, max(uHolo, s < 0.0 ? 1.0 : 0.0));
  col += mix(uAccent, vec3(1.0), 0.4) * exp(-abs(s)*38.0) * step(0.001,uScan) * step(uScan,0.999) * 1.2;
  col = mix(col, uAccent*1.3, vShat*0.3);
  o = vec4(col, 1.0);
}`;

/* ---------- latar lingkungan ---------- */
export const QUAD_VS =
    HEAD +
    `
out vec2 vUv;
void main(){
  vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2);
  vUv = p; gl_Position = vec4(p*2.0-1.0, 0.0, 1.0);
}`;

export const SKY_FS =
    HEAD +
    NOISE +
    `
in vec2 vUv;
uniform mat4 uInvVP;
uniform vec3 uEye;
uniform float uTime, uTravel, uEnvT, uDepth, uAlt, uGlow;
uniform int uEnvA, uEnvB;
out vec4 o;
float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
float stars(vec3 rd, float scale){
  vec3 q = rd*scale, c = floor(q);
  float h = h3(c);
  return step(0.982, h) * smoothstep(0.42, 0.0, length(fract(q)-0.5)) * (0.5 + 0.5*sin(uTime*2.0 + h*80.0));
}
float ridge(vec3 rd, float base, float amp){
  return base + fbm(vec3(rd.x*6.0, rd.z*6.0, 3.0))*amp;
}
vec3 env(int id, vec3 rd){
  float h = rd.y;
  if (id == 0) {                                   /* ruang komando */
    vec3 c = mix(vec3(0.012,0.022,0.022), vec3(0.045,0.075,0.068), smoothstep(-0.5,0.35,h));
    c = mix(c, vec3(0.006,0.01,0.014), smoothstep(0.1,0.8,h));
    return c + vec3(0.03,0.07,0.05)*exp(-abs(h)*14.0);
  }
  if (id == 1) {                                   /* langit di atas awan */
    vec3 sun = normalize(vec3(-0.55,0.16,-0.8));
    vec3 c = mix(vec3(0.82,0.55,0.45), vec3(0.17,0.34,0.58), smoothstep(-0.02,0.2,h));
    c = mix(c, vec3(0.02,0.07,0.2), smoothstep(0.15,0.65,h));
    float sd = max(dot(rd,sun), 0.0);
    c += vec3(1.0,0.75,0.45)*(pow(sd,900.0)*2.0 + pow(sd,14.0)*0.3);
    if (h < -0.015) {
      float t = (-6.0 - uEye.y)/h;
      vec3 p = uEye + rd*t; p.x += uTravel*1.4;
      float n = fbm(vec3(p.x*0.16, p.z*0.16, 1.0));
      float cov = smoothstep(0.4, 0.68, n);
      vec3 cloud = mix(vec3(0.3,0.34,0.47), vec3(0.98,0.82,0.74), smoothstep(0.45,0.72, fbm(vec3(p.x*0.4, p.z*0.4, 5.0))));
      vec3 deep = vec3(0.13,0.2,0.34);
      vec3 floorCol = mix(deep, cloud, cov);
      c = mix(c, floorCol, exp(-t*0.007) * smoothstep(-0.015,-0.07,h));
    }
    return c;
  }
  if (id == 2) {                                   /* senja gurun */
    vec3 sun = normalize(vec3(-0.6,0.1,-0.8));
    vec3 c = mix(vec3(0.86,0.45,0.17), vec3(0.34,0.17,0.19), smoothstep(0.0,0.18,h));
    c = mix(c, vec3(0.06,0.06,0.13), smoothstep(0.14,0.55,h));
    float sd = max(dot(rd,sun), 0.0);
    c += vec3(1.0,0.7,0.35)*(smoothstep(0.9985,0.9990,sd)*1.2 + pow(sd,30.0)*0.45);
    float m = ridge(rd, -0.01, 0.13);
    c = mix(c, mix(vec3(0.2,0.09,0.09), vec3(0.34,0.17,0.13), smoothstep(0.0,0.08,h)), smoothstep(m+0.004, m, h));
    return mix(c, vec3(0.13,0.08,0.055), smoothstep(0.0,-0.1,h));
  }
  if (id == 3) {                                   /* malam */
    vec3 c = mix(vec3(0.09,0.09,0.17), vec3(0.015,0.022,0.055), smoothstep(0.0,0.45,h));
    c += stars(rd, 130.0)*smoothstep(0.02,0.25,h)*0.9;
    float md = max(dot(rd, normalize(vec3(0.5,0.34,-0.8))), 0.0);
    c += vec3(0.75,0.8,0.95)*(smoothstep(0.99925,0.99955,md) + pow(md,60.0)*0.16);
    float m = ridge(rd, -0.06, 0.12);
    c = mix(c, vec3(0.022,0.025,0.045), smoothstep(m+0.004, m, h));
    return c;
  }
  if (id == 4) {                                   /* bawah laut */
    vec3 top = mix(vec3(0.03,0.34,0.42), vec3(0.004,0.045,0.09), uDepth);
    vec3 bot = mix(vec3(0.005,0.08,0.13), vec3(0.0,0.008,0.018), uDepth);
    vec3 c = mix(bot, top, smoothstep(-0.55,0.65,h));
    float a = atan(rd.x, rd.z);
    float ray = noise(vec3(a*7.0, uTime*0.3, 0.0)) * noise(vec3(a*17.0, -uTime*0.45, 3.0));
    c += vec3(0.2,0.65,0.62)*smoothstep(0.22,0.6,ray)*smoothstep(-0.35,0.75,h)*(1.0-uDepth)*0.75;
    if (h > 0.12) {
      float t = (9.0 - uEye.y)/h;
      vec3 p = uEye + rd*t;
      float w = fbm(vec3(p.x*0.35, p.z*0.35, uTime*0.45));
      c += vec3(0.45,0.85,0.85)*smoothstep(0.52,0.72,w)*exp(-t*0.035)*(1.0-uDepth);
    }
    return c;
  }
  if (id == 5) {                                   /* atmosfer -> antariksa */
    vec3 low = mix(vec3(0.2,0.12,0.2), vec3(0.025,0.03,0.085), smoothstep(-0.05,0.4,h));
    vec3 c = mix(low, vec3(0.004,0.005,0.012), smoothstep(0.05,0.65,uAlt));
    c += (stars(rd,140.0) + stars(rd,260.0)*0.6) * (0.35 + uAlt*0.8);
    float pres = smoothstep(0.18,0.55,uAlt);
    if (pres > 0.0) {                              /* planet di bawah */
      float R = 60.0;
      vec3 ctr = vec3(0.0, -R - mix(5.0, 17.0, smoothstep(0.2,1.0,uAlt)), -6.0);
      vec3 oc = uEye - ctr;
      float b = dot(oc,rd), cc = dot(oc,oc) - R*R, disc = b*b - cc;
      float closest = length(oc - rd*b);
      vec3 sun = normalize(vec3(-0.7,0.5,0.35));
      vec3 atm = vec3(0.22,0.52,1.0) * exp(-max(closest-R,0.0)*0.75) * step(b, 0.0);
      if (disc > 0.0 && b < 0.0) {
        float t = -b - sqrt(disc);
        vec3 n = normalize(oc + rd*t);
        vec3 s = n*9.0 + vec3(uTravel*0.012, 0.0, 0.0);
        float land = smoothstep(0.5,0.58, fbm(s));
        float cloud = smoothstep(0.52,0.75, fbm(s*1.9 + 11.0));
        vec3 surf = mix(vec3(0.015,0.09,0.23), mix(vec3(0.06,0.14,0.07), vec3(0.25,0.2,0.11), noise(s*5.0)), land);
        surf = mix(surf, vec3(0.72,0.76,0.82), cloud*0.8);
        float day = smoothstep(-0.15,0.45, dot(n,sun));
        float city = step(0.76, noise(s*13.0)) * land * (1.0-day) * (1.0-cloud);
        vec3 pc = surf*(0.07 + day*1.05) + vec3(1.0,0.7,0.3)*city*0.9;
        float limb = pow(1.0 - max(dot(n,-rd),0.0), 2.5);
        pc = mix(pc, vec3(0.25,0.55,1.0), limb*0.75);
        c = mix(c, pc, pres);
      } else c += atm*pres*0.9;
    }
    return c;
  }
  /* langit ledakan */
  vec3 c = mix(vec3(0.075,0.04,0.035), vec3(0.01,0.011,0.02), smoothstep(0.0,0.55,h));
  vec3 bd = normalize(vec3(0.0,3.5,0.0) - uEye);
  c += vec3(1.0,0.4,0.08)*pow(max(dot(rd,bd),0.0), 7.0)*uGlow*0.65;
  c += vec3(0.75,0.27,0.07)*exp(-abs(h)*11.0)*(0.18 + uGlow*0.75);
  float m = ridge(rd, -0.07, 0.11);
  c = mix(c, vec3(0.022,0.012,0.012), smoothstep(m+0.004, m, h));
  return c + stars(rd,150.0)*(1.0-uGlow)*smoothstep(0.1,0.4,h)*0.4;
}
void main(){
  vec4 w = uInvVP*vec4(vUv*2.0-1.0, 1.0, 1.0);
  vec3 rd = normalize(w.xyz/w.w - uEye);
  vec3 c = env(uEnvA, rd);
  if (uEnvT > 0.001) c = mix(c, env(uEnvB, rd), uEnvT);
  o = vec4(c, 1.0);
}`;

/* ---------- tanah / meja radar ---------- */
export const GROUND_VS =
    HEAD +
    NOISE +
    `
layout(location=0) in vec2 aXZ;
uniform mat4 uVP;
uniform float uY, uAmp, uScroll, uSize;
out vec3 vW; out float vH;
void main(){
  vec2 xz = aXZ*uSize;
  float open = smoothstep(2.4, 8.0, abs(xz.y)) * 0.85 + smoothstep(12.0, 20.0, length(xz))*0.15;
  float n = fbm(vec3((xz.x+uScroll)*0.34, xz.y*0.34, 2.5));
  float h = (n - 0.45)*uAmp*open + (noise(vec3((xz.x+uScroll)*1.9, xz.y*1.9, 9.0))-0.5)*uAmp*0.04;
  vH = h;
  vW = vec3(xz.x, uY + h, xz.y);
  gl_Position = uVP*vec4(vW,1.0);
}`;
export const GROUND_FS =
    HEAD +
    NOISE +
    `
in vec3 vW; in float vH;
uniform vec3 uBase, uLine, uFog;
uniform float uFill, uPolar, uAlpha, uTime, uScroll, uShockR, uShockI, uGrid, uSize, uHole, uContour;
out vec4 o;
void main(){
  vec2 p = vW.xz; float r = length(p);
  if (r < uHole) discard;
  vec2 q = vec2(p.x + uScroll, p.y)*uGrid;
  vec2 g = abs(fract(q - 0.5) - 0.5) / max(fwidth(q), vec2(1e-4));
  float line = 1.0 - min(min(g.x, g.y), 1.0);
  if (uContour > 0.0) {
    float c = vH*5.0;
    line = max(line*0.35, (1.0 - min(abs(fract(c-0.5)-0.5)/max(fwidth(c),1e-4), 1.0))*uContour*step(0.04,abs(vH)));
  }
  float extra = 0.0;
  if (uPolar > 0.5) {
    float rr = r*0.7;
    float ring = 1.0 - min(abs(fract(rr-0.5)-0.5)/max(fwidth(rr),1e-4), 1.0);
    float ang = atan(p.y, p.x);
    float sp = ang*12.0/6.28318;
    float spoke = 1.0 - min(abs(fract(sp-0.5)-0.5)/max(fwidth(sp),1e-4), 1.0);
    line = max(ring, spoke*0.6*step(0.6,r));
    float sweep = fract((ang/6.28318) + uTime*0.16);
    extra = pow(sweep, 9.0)*0.75*step(r, 6.4);
  }
  float grain = noise(vec3(q*2.7, 1.0));
  vec3 col = uBase*(0.62 + grain*0.75 + vH*0.55) + uLine*(line*0.55 + extra*0.45);
  float shock = exp(-pow(r - uShockR, 2.0)*2.2)*uShockI;
  float scorch = uShockI > 0.0 ? smoothstep(uShockR, 0.0, r)*uShockI : 0.0;
  col += vec3(1.0,0.62,0.25)*shock*1.5 + vec3(0.6,0.2,0.04)*scorch*0.45;
  float fog = smoothstep(uSize*0.3, uSize*0.92, r);
  col = mix(col, uFog, fog*0.8);
  float a = uAlpha * (1.0 - smoothstep(uSize*0.55, uSize*0.98, r)) * max(uFill, clamp(line*0.6 + extra + shock, 0.0, 1.0));
  o = vec4(col*a, a);
}`;

/* ---------- garis: cincin sonar, kunci sasaran, lintasan balistik ---------- */
export const LINE_VS =
    HEAD +
    `
layout(location=0) in float aT;
uniform mat4 uVP;
uniform vec3 uFrom, uTo;
uniform float uRadius, uMode, uProg, uHeight;
out float vT;
void main(){
  float a = aT*6.2831853;
  vec3 p;
  if (uMode < 0.5)      p = uFrom + vec3(cos(a), 0.0, sin(a))*uRadius;
  else if (uMode < 1.5) p = uFrom + vec3(0.0, sin(a), cos(a))*uRadius;
  else { float t = min(aT, uProg); p = mix(uFrom, uTo, t) + vec3(0.0, sin(t*3.14159265)*uHeight, 0.0); }
  vT = aT;
  gl_Position = uVP*vec4(p,1.0);
}`;
export const LINE_FS =
    HEAD +
    `
in float vT; uniform vec4 uColor; uniform float uDash, uTime; out vec4 o;
void main(){
  float d = uDash > 0.0 ? step(0.45, fract(vT*uDash - uTime*1.5)) : 1.0;
  o = vec4(uColor.rgb*uColor.a*d, 0.0);
}`;

/* ---------- pemancar partikel: api, asap, debu, gelembung ---------- */
export const EMIT_VS =
    HEAD +
    `
layout(location=0) in vec4 aSeed;
uniform mat4 uVP;
uniform vec3 uOrigin, uDir, uGrav, uBox, uC0, uC1, uC2;
uniform float uTime, uSpeed, uSpread, uLife, uS0, uS1, uOne, uPx, uAmt, uSmoke;
out vec4 vCol;
void main(){
  bool one = uOne >= 0.0;
  float age = one ? clamp(uOne*(1.0 + aSeed.w*0.5), 0.0, 1.0) : fract(uTime/uLife + aSeed.x);
  vec3 r = normalize(aSeed.yzw*2.0 - 1.0 + 1e-4) * sqrt(fract(aSeed.x*7.13));
  vec3 p = uOrigin + (fract(aSeed.yzw*vec3(3.7,5.1,9.3)) - 0.5)*uBox;
  float t = one ? (1.0 - exp(-4.0*age))*uLife : age*uLife;
  p += (uDir*uSpeed*(0.6 + fract(aSeed.y*13.7)*0.8) + r*uSpread)*t + uGrav*age*age*uLife*uLife;
  gl_Position = uVP*vec4(p,1.0);
  float size = mix(uS0, uS1, age) * (0.6 + fract(aSeed.z*17.0)*0.8);
  gl_PointSize = clamp(size*uPx/max(gl_Position.w, 0.4), 1.0, 220.0);
  vec3 c = age < 0.3 ? mix(uC0, uC1, age/0.3) : mix(uC1, uC2, (age-0.3)/0.7);
  float a = uAmt * smoothstep(0.0, 0.05, age) * (1.0 - age);
  if (one && uOne <= 0.001) a = 0.0;
  vCol = vec4(c*a, a*uSmoke);
}`;
export const EMIT_FS =
    HEAD +
    `
in vec4 vCol; out vec4 o;
void main(){
  vec2 q = gl_PointCoord*2.0 - 1.0;
  float d = dot(q,q);
  if (d > 1.0) discard;
  float f = 1.0 - d;
  o = vCol * f*f;
}`;

/* ---------- kawanan partikel untuk transisi bentuk ---------- */
export const SWARM_VS =
    HEAD +
    ROT +
    `
layout(location=0) in vec3 p0; layout(location=1) in vec3 p1;
layout(location=2) in vec3 p2; layout(location=3) in vec3 p3;
layout(location=4) in vec3 p4; layout(location=5) in vec3 p5;
layout(location=6) in vec3 p6; layout(location=7) in vec3 p7;
layout(location=8) in vec4 aSeed;
uniform mat4 uVP, uMA, uMB;
uniform int uFrom, uTo;
uniform float uT, uTime, uAlpha, uPx, uAspect, uPointerAmt;
uniform vec2 uPointer;
uniform vec3 uColor;
out vec4 vCol;
vec3 shape(int i){
  if (i==0) return p0; if (i==1) return p1; if (i==2) return p2; if (i==3) return p3; if (i==4) return p4;
  if (i==5) return ry(uTime*0.08)*p5;
  if (i==6) return ry(uTime*0.12)*p6;
  return p7;
}
void main(){
  float t = clamp((uT - aSeed.x*0.3)/0.7, 0.0, 1.0);
  t = t < 0.5 ? 4.0*t*t*t : 1.0 - pow(-2.0*t+2.0, 3.0)/2.0;
  vec3 A = (uMA*vec4(shape(uFrom),1.0)).xyz, B = (uMB*vec4(shape(uTo),1.0)).xyz;
  vec3 p = mix(A, B, t);
  float mid = sin(t*3.14159265);
  if (uFrom != uTo) {
    vec3 n = normalize(aSeed.yzw - 0.5 + 1e-4);
    p += n*mid*(0.5 + aSeed.w*2.2);
    p = ry(mid*(0.3 + aSeed.y*0.7))*p;
  }
  p += 0.03*vec3(sin(uTime*1.4+aSeed.y*30.0), cos(uTime*1.1+aSeed.z*30.0), sin(uTime*0.9+aSeed.w*30.0));
  vec4 c = uVP*vec4(p,1.0);
  vec2 d = (c.xy/c.w - uPointer)*vec2(uAspect,1.0);
  float push = exp(-dot(d,d)*28.0)*uPointerAmt;
  c.xy += normalize(d+1e-4)*push*0.1*c.w/vec2(uAspect,1.0);
  gl_Position = c;
  float big = step(0.985, aSeed.y);
  gl_PointSize = clamp((0.022 + aSeed.z*0.022 + big*0.07)*uPx/max(c.w,0.4), 1.0, 30.0);
  vec3 col = mix(uColor, vec3(1.0), big*0.65 + mid*0.25 + push);
  vCol = vec4(col*uAlpha*(0.55 + aSeed.w*0.5), 0.0);
}`;

/* ---------- awan jamur volumetrik ---------- */
export const CLOUD_FS =
    HEAD +
    NOISE +
    `
in vec2 vUv;
uniform mat4 uInvVP;
uniform vec3 uEye;
uniform float uAge, uTime, uFloor;
uniform int uSteps;
out vec4 o;
float smin(float a, float b, float k){ float h = clamp(0.5 + 0.5*(b-a)/k, 0.0, 1.0); return mix(b,a,h) - k*h*(1.0-h); }
float H, capR, tube, E;
float shape(vec3 p){
  float r = length(p.xz);
  float cap = length(vec2(r - capR*0.6, (p.y - H)*1.08)) - tube;
  float dome = (length((p - vec3(0.0, H + tube*0.3, 0.0)) / vec3(capR*0.92, tube, capR*0.92)) - 1.0)*tube;
  cap = smin(cap, dome, 0.4);
  float sr = mix(0.28, 0.72, E) * (1.0 + 0.95*exp(-p.y*1.4) + 0.6*exp(-max(H-p.y,0.0)*1.6));
  float stem = max(r - sr, max(p.y - H, -p.y));
  float surge = length(vec2(r - mix(0.6, 5.4, E), (p.y-0.1)*1.7)) - mix(0.18, 0.55, E);
  float collar = length(vec2(r - sr*1.55, (p.y - H*0.56)*2.6)) - 0.3*E;
  return smin(smin(smin(cap, stem, 0.55), surge, 0.45), collar, 0.3);
}
vec3 fire(float t){
  vec3 c = mix(vec3(0.0), vec3(0.55,0.05,0.01), smoothstep(0.02,0.3,t));
  c = mix(c, vec3(1.35,0.38,0.03), smoothstep(0.3,0.55,t));
  c = mix(c, vec3(1.7,0.95,0.2), smoothstep(0.55,0.8,t));
  return mix(c, vec3(2.0,1.75,1.25), smoothstep(0.82,1.1,t));
}
void main(){
  E = 1.0 - pow(1.0 - uAge, 2.4);
  H = uFloor*0.0 + mix(0.35, 6.3, E);
  capR = mix(0.55, 3.1, E);
  tube = mix(0.5, 1.3, E);
  vec4 w = uInvVP*vec4(vUv*2.0-1.0, 1.0, 1.0);
  vec3 rd = normalize(w.xyz/w.w - uEye);
  vec3 ro = uEye - vec3(0.0, uFloor, 0.0);
  vec3 bmin = vec3(-7.5, 0.0, -7.5), bmax = vec3(7.5, 9.5, 7.5);
  vec3 t0 = (bmin - ro)/rd, t1 = (bmax - ro)/rd;
  vec3 lo = min(t0,t1), hi = max(t0,t1);
  float near = max(max(max(lo.x,lo.y),lo.z), 0.0), far = min(min(hi.x,hi.y),hi.z);
  o = vec4(0.0);
  if (far <= near) return;
  float stp = max((far-near)/float(uSteps), 0.09);
  float t = near + stp*fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233)))*43758.5453);
  vec3 acc = vec3(0.0); float alpha = 0.0;
  for (int i = 0; i < 80; i++) {
    if (i >= uSteps + 16 || t > far || alpha > 0.97) break;
    vec3 p = ro + rd*t;
    float sd = shape(p);
    if (sd > 0.95) { t += max(stp, sd*0.6); continue; }
    vec3 flow = vec3(0.0, uTime*0.55 + uAge*7.0, 0.0);
    float n = fbm(p*2.1 - flow);
    float d = smoothstep(0.16, -0.34, sd + (n - 0.5)*2.1);
    if (d > 0.01) {
      float fine = noise(p*6.5 - flow*2.0);
      float temp = 1.2 - uAge*1.35 + (-sd)*0.35 + (n - 0.55)*2.2 + (fine-0.5)*0.55;
      float top = clamp((p.y - H)/tube*0.5 + 0.55, 0.0, 1.0);
      vec3 smoke = mix(vec3(0.045,0.035,0.035), vec3(0.34,0.27,0.23), top) * (0.55 + fine*0.9);
      smoke += vec3(0.55,0.17,0.03)*exp(-p.y*0.6)*(1.0 - uAge*0.8);
      vec3 col = mix(smoke, fire(temp), smoothstep(0.08,0.5,temp));
      float a = 1.0 - exp(-d*stp*4.2);
      acc += (1.0-alpha)*a*col;
      alpha += (1.0-alpha)*a;
    }
    t += stp;
  }
  o = vec4(acc, alpha);
}`;

export const BLIT_FS =
    HEAD +
    `
in vec2 vUv; uniform sampler2D uTex; uniform float uAlpha; out vec4 o;
void main(){ o = texture(uTex, vUv)*uAlpha; }`;

/* ---------- pasca-proses ---------- */
export const BRIGHT_FS =
    HEAD +
    `
in vec2 vUv; uniform sampler2D uTex; out vec4 o;
void main(){
  vec3 c = texture(uTex, vUv).rgb;
  float l = max(c.r, max(c.g, c.b));
  o = vec4(c * smoothstep(0.6, 1.05, l), 1.0);
}`;
export const BLUR_FS =
    HEAD +
    `
in vec2 vUv; uniform sampler2D uTex; uniform vec2 uDir; out vec4 o;
void main(){
  vec3 c = texture(uTex, vUv).rgb * 0.227;
  c += (texture(uTex, vUv+uDir*1.385).rgb + texture(uTex, vUv-uDir*1.385).rgb) * 0.316;
  c += (texture(uTex, vUv+uDir*3.231).rgb + texture(uTex, vUv-uDir*3.231).rgb) * 0.070;
  o = vec4(c, 1.0);
}`;
export const COMP_FS =
    HEAD +
    `
in vec2 vUv;
uniform sampler2D uScene, uBloom;
uniform float uTime, uAb, uFlash, uShock, uGlitch, uAspect, uWater, uWaterA;
uniform int uVision;
uniform vec2 uCenter;
uniform vec3 uAccent;
out vec4 o;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec2 uv = vUv;
  vec2 d = (uv - uCenter)*vec2(uAspect,1.0);
  float r = length(d), ring = 0.0;
  if (uShock > 0.001 && uShock < 0.999) {
    float w = r - uShock*1.6;
    ring = exp(-w*w*230.0)*(1.0-uShock);
    uv -= normalize(d+1e-5)*ring*0.065/vec2(uAspect,1.0);
  }
  if (uGlitch > 0.001) {
    float row = floor(uv.y*28.0);
    uv.x += (h(vec2(row, floor(uTime*18.0)))-0.5)*0.17*uGlitch*step(0.6, h(vec2(row*1.7, floor(uTime*12.0))));
  }
  float level = uWater*1.3 - 0.15 + sin(vUv.x*13.0 + uTime*3.0)*0.014 + sin(vUv.x*31.0 - uTime*4.3)*0.007;
  float under = step(vUv.y, level)*uWaterA;
  uv.x += under*sin(uv.y*38.0 + uTime*5.0)*0.006;
  vec2 ab = (uv-0.5)*(uAb*0.017 + ring*0.03);
  vec3 c = vec3(texture(uScene, uv+ab).r, texture(uScene, uv).g, texture(uScene, uv-ab).b);
  c += vec3(texture(uBloom, uv+ab*2.0).r, texture(uBloom, uv).g, texture(uBloom, uv-ab*2.0).b)*0.85;
  c += mix(uAccent, vec3(1.0), 0.6)*ring*0.65;
  if (under > 0.0) {
    c = mix(c, c*vec3(0.3,0.75,0.85) + vec3(0.0,0.12,0.17), under*0.9);
  }
  c += vec3(0.7,0.95,1.0)*exp(-abs(vUv.y-level)*110.0)*uWaterA*step(0.01,uWater)*step(uWater,0.99);
  if (uVision == 1) {
    float l = pow(clamp(dot(c, vec3(0.3,0.59,0.11))*2.2, 0.0, 1.4), 0.75);
    c = vec3(0.08,1.0,0.32)*l + (h(vUv*vec2(900.0,700.0)+fract(uTime*7.0))-0.5)*0.14;
    c *= 0.8 + 0.2*sin(vUv.y*900.0);
    c *= smoothstep(1.15, 0.3, length((vUv-uCenter)*vec2(min(uAspect,1.4),1.0)));
  } else if (uVision == 2) {
    float l = clamp(dot(c, vec3(0.3,0.59,0.11))*1.9, 0.0, 1.0);
    vec3 t = mix(vec3(0.01,0.0,0.08), vec3(0.35,0.0,0.55), smoothstep(0.0,0.25,l));
    t = mix(t, vec3(0.95,0.12,0.15), smoothstep(0.25,0.5,l));
    t = mix(t, vec3(1.0,0.72,0.05), smoothstep(0.5,0.75,l));
    c = mix(t, vec3(1.0), smoothstep(0.8,1.0,l));
  }
  c = mix(c, vec3(1.0,0.97,0.9), clamp(uFlash*(1.15 - r*0.25), 0.0, 1.0));
  c *= 0.78 + 0.22*smoothstep(1.3,0.35,length(vUv-0.5));
  c += (h(vUv*vec2(1231.0,871.0)+fract(uTime))-0.5)*0.03;
  o = vec4(c,1.0);
}`;
