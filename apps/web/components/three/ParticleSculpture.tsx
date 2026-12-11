"use client";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildShapes } from "@/lib/shapes";
import { hexVec } from "@/lib/three-utils";
import { ORB_TARGETS, type OrbParams, type OrbState } from "@/lib/orbParams";

const VERT = /* glsl */ `
attribute vec3 aB; attribute vec3 aC; attribute float aSeed;
uniform float uTime,uMorph,uRadius,uNoise,uSwirl,uPulse,uPulseF,uRing,uSize,uPixel;
varying float vSeed; varying float vCore;
vec3 rotY(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
void main(){
  float m1=smoothstep(0.,1.,clamp(uMorph,0.,1.));
  float m2=smoothstep(0.,1.,clamp(uMorph-1.,0.,1.));
  vec3 p=mix(mix(position,aB,m1),aC,m2);
  float mid=sin(3.14159*fract(uMorph));
  p=rotY(p,mid*(2.5+aSeed*2.)*(0.5+0.5*p.y));
  p*=1.+mid*0.25*aSeed;
  float band=floor(p.y*5.+.5)/5.; p.y=mix(p.y,band,uRing);
  p=rotY(p,uSwirl*(0.5+0.5*p.y));
  float n=sin(uTime*1.3+aSeed*40.+p.y*3.)*.5+.5;
  float pulse=1.+uPulse*sin(uTime*uPulseF+p.y*2.)*sin(uTime*uPulseF*.37+1.);
  p*=uRadius*pulse; p+=normalize(p+vec3(1e-4))*n*uNoise;
  vec4 mv=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mv;
  float tw=.65+.35*sin(uTime*2.+aSeed*100.);
  gl_PointSize=max(1.,uSize*uPixel*(.55+aSeed*.9)*tw/(-mv.z));
  vSeed=aSeed; vCore=1.-smoothstep(0.,1.3,length(p));
}`;
const FRAG = /* glsl */ `
uniform vec3 uC1,uC2,uC3; uniform float uAlpha,uBright,uSharp;
varying float vSeed; varying float vCore;
void main(){
  float d=length(gl_PointCoord-.5); if(d>.5) discard;
  float a=pow(smoothstep(.5,.0,d),uSharp);
  vec3 col=mix(mix(uC1,uC2,vSeed),uC3,clamp(vCore*.9+(vSeed>.93?.6:0.),0.,1.));
  gl_FragColor=vec4(col*uBright,a*uAlpha);
}`;

export function useSculptureGeometry(count: number) {
  const geo = useMemo(() => {
    const s = buildShapes(count), g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(s.a, 3)); g.setAttribute("aB", new THREE.BufferAttribute(s.b, 3));
    g.setAttribute("aC", new THREE.BufferAttribute(s.c, 3)); g.setAttribute("aSeed", new THREE.BufferAttribute(s.seed, 1));
    return g;
  }, [count]);
  useEffect(() => () => geo.dispose(), [geo]);
  return geo;
}

const PARAM_KEYS = Object.keys(ORB_TARGETS.idle) as (keyof OrbParams)[];
const DEFAULT_COLORS: [string, string, string] = ["#8F5CD6", "#C3A8F0", "#F3BEE0"];
interface Props { additive?: boolean; colors?: [string, string, string]; geometry: THREE.BufferGeometry; stateRef: MutableRefObject<OrbState>; morphRef?: MutableRefObject<number>; alpha?: number; size?: number; frozen?: boolean; level?: { current: number } }
// Thousands of real 3D points morphing between shapes, reshaped by interaction state.
export function ParticleSculpture({ geometry, stateRef, morphRef, alpha = 1, size = 0.045, frozen = false, additive = true, colors = DEFAULT_COLORS, level }: Props) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uTime: { value: 0 }, uMorph: { value: 1 }, uRadius: { value: 1 }, uNoise: { value: 0 }, uSwirl: { value: 0 }, uPulse: { value: 0 }, uPulseF: { value: 1 }, uRing: { value: 0 },
      uSize: { value: size }, uPixel: { value: 800 }, uAlpha: { value: 1 }, uBright: { value: 1 }, uC1: { value: hexVec(colors[0]) }, uC2: { value: hexVec(colors[1]) }, uC3: { value: hexVec(colors[2]) }, uSharp: { value: additive ? 2 : 0.5 } },
  }), [size, additive, colors]);
  useEffect(() => () => mat.dispose(), [mat]);
  const cur = useRef<OrbParams>({ ...ORB_TARGETS.idle }); const angle = useRef(0);
  const { gl, camera } = useThree();
  useFrame((st, dt) => {
    const d = Math.min(dt, 0.05), tgt = ORB_TARGETS[stateRef.current], k = frozen ? 1 : 1 - Math.exp(-d * 3.5), c = cur.current;
    for (const key of PARAM_KEYS) c[key] += (tgt[key] - c[key]) * k;
    angle.current += frozen ? 0 : c.swirl * d;
    const u = mat.uniforms;
    u.uTime.value = frozen ? 0 : st.clock.elapsedTime; u.uMorph.value = morphRef ? morphRef.current : 1;
    u.uRadius.value = c.radius * (1 + (stateRef.current === "listening" ? (level?.current ?? 0) * 0.15 : 0)); u.uNoise.value = c.noise; u.uSwirl.value = angle.current; u.uPulse.value = frozen ? 0 : c.pulse; u.uPulseF.value = c.pulseF; u.uRing.value = c.ring;
    u.uSize.value = size * c.size; u.uAlpha.value = c.dim * alpha; u.uBright.value = c.bright;
    u.uPixel.value = gl.domElement.height / (2 * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360));
  });
  return <points geometry={geometry} material={mat} frustumCulled={false} />;
}
