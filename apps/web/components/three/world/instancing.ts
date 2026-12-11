import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { hexVec } from "@/lib/three-utils";

export interface Inst { pos: [number, number, number]; scale: number; rot: number; seed: number; color: [number, number, number]; delay: number }
// Builds one instanced draw call from a base shape. Per-instance data lives in attributes, not matrices.
export function buildInstanced(base: THREE.BufferGeometry, n: number, fill: (i: number) => Inst) {
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index;
  (["position", "aH", "aT", "aKind"] as const).forEach((k) => g.setAttribute(k, base.getAttribute(k)));
  const pos = new Float32Array(n * 3), sc = new Float32Array(n), rot = new Float32Array(n), seed = new Float32Array(n), col = new Float32Array(n * 3), del = new Float32Array(n);
  for (let i = 0; i < n; i++) { const o = fill(i); pos.set(o.pos, i * 3); sc[i] = o.scale; rot[i] = o.rot; seed[i] = o.seed; col.set(o.color, i * 3); del[i] = o.delay; }
  g.setAttribute("aPos", new THREE.InstancedBufferAttribute(pos, 3)); g.setAttribute("aScale", new THREE.InstancedBufferAttribute(sc, 1));
  g.setAttribute("aRot", new THREE.InstancedBufferAttribute(rot, 1)); g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seed, 1));
  g.setAttribute("aColor", new THREE.InstancedBufferAttribute(col, 3)); g.setAttribute("aDelay", new THREE.InstancedBufferAttribute(del, 1));
  g.instanceCount = n;
  return g;
}
function tag(g: THREE.BufferGeometry, kind: number, h: (x: number, y: number, z: number) => number, t: (x: number, y: number, z: number) => number) {
  const p = g.getAttribute("position"), n = p.count, aH = new Float32Array(n), aT = new Float32Array(n), aK = new Float32Array(n).fill(kind);
  for (let i = 0; i < n; i++) { aH[i] = h(p.getX(i), p.getY(i), p.getZ(i)); aT[i] = t(p.getX(i), p.getY(i), p.getZ(i)); }
  g.setAttribute("aH", new THREE.BufferAttribute(aH, 1)); g.setAttribute("aT", new THREE.BufferAttribute(aT, 1)); g.setAttribute("aKind", new THREE.BufferAttribute(aK, 1));
  return g;
}
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export function bladeGeometry() {
  const g = new THREE.PlaneGeometry(0.1, 1, 1, 3); g.translate(0, 0.5, 0);
  const p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - p.getY(i) * 0.9));
  return tag(g, 0, (_x, y) => clamp01(y), (_x, y) => clamp01(y));
}
export function lavenderGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const stem = new THREE.CylinderGeometry(0.012, 0.016, 1, 4, 1); stem.translate(0, 0.5, 0);
  parts.push(tag(stem, 0, (_x, y) => clamp01(y / 1.1), (_x, y) => clamp01(y)));
  for (let i = 0; i < 14; i++) {
    const f = new THREE.SphereGeometry(0.05, 5, 4); f.scale(1, 1.6, 1);
    const a = i * 2.4, y = 0.52 + i * 0.034; f.translate(Math.cos(a) * 0.045, y, Math.sin(a) * 0.045);
    parts.push(tag(f, 1, (_x, yy) => clamp01(yy / 1.1), () => i / 13));
  }
  return mergeGeometries(parts)!;
}
export function flowerGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const stem = new THREE.CylinderGeometry(0.01, 0.014, 1, 4, 1); stem.translate(0, 0.5, 0);
  parts.push(tag(stem, 0, (_x, y) => clamp01(y * 0.7), (_x, y) => clamp01(y)));
  for (let i = 0; i < 8; i++) {
    const p = new THREE.SphereGeometry(1, 6, 4); p.scale(0.07, 0.012, 0.2); p.translate(0, 0, 0.21); p.rotateX(-0.4); p.rotateY((i * Math.PI * 2) / 8); p.translate(0, 1, 0);
    parts.push(tag(p, 1, () => 0.7, (x, _y, z) => clamp01(Math.hypot(x, z) / 0.42)));
  }
  const c = new THREE.SphereGeometry(0.05, 6, 4); c.translate(0, 1.01, 0); parts.push(tag(c, 2, () => 0.7, () => 0));
  return mergeGeometries(parts)!;
}

const VERT = /* glsl */ `
attribute vec3 aPos; attribute float aScale,aRot,aSeed,aDelay,aH,aT,aKind; attribute vec3 aColor;
uniform float uTime,uSway,uBloom,uFogNear,uFogFar,uBloomOn;
uniform vec3 uBase,uTip,uFloret,uCenter;
varying vec3 vCol; varying float vFog;
void main(){
  vec3 p=position; float grow=1.;
  if(uBloomOn>.5){ float b=smoothstep(0.,1.,clamp(uBloom*1.7-aDelay,0.,1.)); grow=b<.001?0.:mix(.15,1.,b);
    if(aKind>.5){ vec3 c=vec3(0.,1.,0.); p=c+(p-c)*b; } }
  p*=aScale*grow;
  float c=cos(aRot),s=sin(aRot); p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
  float sw=(sin(uTime*1.2+aPos.x*.4+aPos.z*.3+aSeed*6.)+.4*sin(uTime*2.3+aSeed*10.))*uSway*aH*aH;
  p.x+=sw*aScale; p.z+=sw*.5*aScale;
  vec4 mv=modelViewMatrix*vec4(p+aPos,1.);
  gl_Position=projectionMatrix*mv;
  vec3 col=mix(uBase,uTip,aT);
  if(aKind>.5&&aKind<1.5){ col=uBloomOn>.5?mix(aColor,vec3(1.),aT*.45):mix(uFloret,uFloret*1.3,aSeed)*(.75+.5*aT); }
  if(aKind>1.5) col=uCenter;
  vCol=col*(.88+.24*aSeed);
  vFog=smoothstep(uFogNear,uFogFar,-mv.z);
}`;
const FRAG = /* glsl */ `uniform vec3 uFogColor; varying vec3 vCol; varying float vFog; void main(){ gl_FragColor=vec4(mix(vCol,uFogColor,vFog),1.); }`;
export function swayMaterial(o: { base: string; tip: string; floret?: string; center?: string; sway: number; bloom?: boolean }) {
  return new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uSway: { value: o.sway }, uBloom: { value: 0 }, uBloomOn: { value: o.bloom ? 1 : 0 }, uFogNear: { value: 16 }, uFogFar: { value: 90 }, uFogColor: { value: hexVec("#a995dd") },
      uBase: { value: hexVec(o.base) }, uTip: { value: hexVec(o.tip) }, uFloret: { value: hexVec(o.floret ?? "#a98ae0") }, uCenter: { value: hexVec(o.center ?? "#F8F4FA") } },
  });
}
