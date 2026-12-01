/* GLSL for the Breathing Orb. Simplex noise: Ashima Arts / Stefan Gustavson (MIT). */

const noise = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+10.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 105.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
`;

export const vertexShader = /* glsl */ `
uniform float uTime;
uniform float uAmp;      // 0..1 live level (mic)
uniform float uCalm;     // base displacement for mood
uniform float uSpeed;
uniform float uFreq;
varying vec3 vNormal;
varying vec3 vView;
varying float vNoise;
varying vec3 vPos;
${noise}

float field(vec3 p){
  float t = uTime * uSpeed;
  float n = snoise(p * uFreq + vec3(0.0, t, t * 0.6));
  n += 0.22 * snoise(p * uFreq * 2.0 - vec3(t * 0.8, 0.0, t * 0.3));
  return n;
}

void main(){
  vec3 p = position;
  float disp = uCalm + uAmp * 0.32;
  float n = field(normalize(p));
  vec3 displaced = p + normal * n * disp;

  // approximate displaced normal via neighbours (keeps fresnel lively without derivatives)
  float e = 0.01;
  vec3 tangent = normalize(cross(normal, vec3(0.0, 1.0, 0.001)));
  vec3 bitangent = normalize(cross(normal, tangent));
  vec3 pA = p + tangent * e;  pA = normalize(pA) * length(p);
  vec3 pB = p + bitangent * e; pB = normalize(pB) * length(p);
  vec3 dA = pA + normalize(pA) * field(normalize(pA)) * disp;
  vec3 dB = pB + normalize(pB) * field(normalize(pB)) * disp;
  vec3 n2 = normalize(cross(dA - displaced, dB - displaced));
  if (dot(n2, normal) < 0.0) n2 = -n2;

  vec4 mv = modelViewMatrix * vec4(displaced, 1.0);
  vNormal = normalize(normalMatrix * n2);
  vView = normalize(-mv.xyz);
  vNoise = n;
  vPos = displaced;
  gl_Position = projectionMatrix * mv;
}
`;

export const fragmentShader = /* glsl */ `
uniform vec3 uC1; // peach
uniform vec3 uC2; // terracotta
uniform vec3 uC3; // lilac
uniform vec3 uC4; // sage
uniform vec3 uGlow;
uniform float uTime;
uniform float uSuccess; // 0..1 shifts toward sage
varying vec3 vNormal;
varying vec3 vView;
varying float vNoise;
varying vec3 vPos;

void main(){
  float fres = pow(1.0 - clamp(dot(vNormal, vView), 0.0, 1.0), 2.2);
  float y = vPos.y * 0.5 + 0.5;
  float swirl = sin(vPos.x * 1.7 + uTime * 0.25) * 0.5 + 0.5;

  vec3 base = mix(uC2, uC1, smoothstep(0.05, 0.95, y + vNoise * 0.18));
  base = mix(base, uC3, smoothstep(0.35, 1.0, swirl * (1.0 - y) + vNoise * 0.25) * 0.75);
  base = mix(base, uC4, uSuccess * smoothstep(0.2, 0.9, 1.0 - y + vNoise * 0.2));

  // soft light from top-left
  float light = clamp(dot(vNormal, normalize(vec3(-0.4, 0.7, 0.6))), 0.0, 1.0);
  vec3 col = base * (0.9 + 0.22 * light);
  col = mix(col, uGlow, fres * 0.72);
  col += uGlow * pow(light, 10.0) * 0.22;

  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;
