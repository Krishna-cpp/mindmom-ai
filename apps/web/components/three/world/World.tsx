"use client";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { groundY, hexVec, rng, WATER_Y, smoothstep } from "@/lib/three-utils";
import { bladeGeometry, buildInstanced, flowerGeometry, lavenderGeometry, swayMaterial } from "./instancing";

const FOG = "#a995dd";
// ---- Sky: gradient dome with drifting cloud banks and a low pink glow behind the sculpture
export function Sky({ frozen }: { frozen?: boolean }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uTime: { value: 0 } },
    vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uTime; varying vec3 vP;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p*=2.02;a*=.5;}return s;}
      void main(){ vec3 d=normalize(vP); float y=d.y;
        vec3 col=mix(vec3(.84,.69,.88),vec3(.66,.58,.90),smoothstep(0.,.35,y)); col=mix(col,vec3(.40,.31,.66),smoothstep(.3,.95,y));
        vec2 uv=d.xz/(max(y,0.)+.35)*1.3+vec2(uTime*.012,0.);
        float c=smoothstep(.45,.85,fbm(uv*1.6))*smoothstep(0.,.22,y);
        col=mix(col,vec3(.93,.72,.90),c*.6);
        float g=pow(max(dot(d,normalize(vec3(0.,.12,-1.))),0.),6.); col+=vec3(.95,.62,.85)*g*.32;
        gl_FragColor=vec4(col,1.); }`,
  }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame((s) => { mat.uniforms.uTime.value = frozen ? 0 : s.clock.elapsedTime; });
  return <mesh renderOrder={-10} material={mat} frustumCulled={false}><sphereGeometry args={[220, 32, 16]} /></mesh>;
}
// ---- Terrain: displaced plane with a purple vertex-colour grade
export function Terrain() {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(150, 150, 110, 110); g.rotateX(-Math.PI / 2); g.translate(0, 0, -25);
    const p = g.getAttribute("position"), col = new Float32Array(p.count * 3), r = rng(3), a = new THREE.Color("#2a1550"), b = new THREE.Color("#6a3fae"), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const y = groundY(p.getX(i), p.getZ(i)); p.setY(i, y); c.copy(a).lerp(b, Math.min(1, Math.max(0, (y + 0.9) / 1.6 + (r() - 0.5) * 0.25))); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo}><meshStandardMaterial vertexColors roughness={0.95} /></mesh>;
}
// ---- Water: fresnel-tinted lake with ripples and a pink glint under the sculpture
export function Water({ frozen }: { frozen?: boolean }) {
  const { camera } = useThree();
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uFog: { value: hexVec(FOG) } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uCam,uFog; varying vec3 vW;
      void main(){ vec3 V=normalize(uCam-vW); float f=pow(1.-max(V.y,0.),3.);
        float rip=sin(vW.x*1.7+uTime*.8)*sin(vW.z*1.3+uTime*.6)*.5+.5;
        vec3 col=mix(vec3(.30,.20,.50),vec3(.80,.66,.93),clamp(f*.85+rip*.07,0.,1.));
        col+=vec3(.9,.5,.8)*exp(-pow(vW.x*.1,2.))*(.2+.12*rip)*f;
        float dist=length(uCam-vW); col=mix(col,uFog,smoothstep(30.,95.,dist));
        gl_FragColor=vec4(col,mix(.55,.9,f)); }`,
  }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame((s) => { mat.uniforms.uTime.value = frozen ? 0 : s.clock.elapsedTime; mat.uniforms.uCam.value.copy(camera.position); });
  return <mesh position={[0, WATER_Y, -33]} rotation={[-Math.PI / 2, 0, 0]} material={mat}><planeGeometry args={[150, 60]} /></mesh>;
}
// ---- Rocks standing in the lake, plus a faint mirrored set under the surface
export function Rocks({ mirror = true }: { mirror?: boolean }) {
  const data = useMemo(() => { const r = rng(11); return Array.from({ length: 26 }, () => ({ x: (r() < 0.5 ? -1 : 1) * (9 + r() * 38), z: -17 - r() * 18, s: [0.8 + r() * 1.7, 1 + r() * 2.4, 0.8 + r() * 1.7] as [number, number, number], rot: r() * 3 })); }, []);
  const mk = (opacity?: number) => data.map((d, i) => (
    <mesh key={i} position={[d.x, WATER_Y + d.s[1] * 0.35, d.z]} rotation={[0, d.rot, 0]} scale={d.s}>
      <dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#4a3768" flatShading roughness={1} transparent={opacity !== undefined} opacity={opacity ?? 1} />
    </mesh>));
  return (<><group>{mk()}</group>{mirror && <group position={[0, 2 * WATER_Y, 0]} scale={[1, -1, 1]}>{mk(0.32)}</group>}</>);
}
function useSway(mat: THREE.ShaderMaterial, frozen?: boolean, bloom?: MutableRefObject<number>) {
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame((s) => { mat.uniforms.uTime.value = frozen ? 0 : s.clock.elapsedTime; if (bloom) mat.uniforms.uBloom.value = bloom.current; });
}
const onLand = (r: () => number, x0: number, x1: number, z0: number, z1: number): [number, number, number] => { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); return [x, groundY(x, z), z]; };
export function Grass({ n, frozen }: { n: number; frozen?: boolean }) {
  const geo = useMemo(() => { const r = rng(21); return buildInstanced(bladeGeometry(), n, () => ({ pos: onLand(r, -48, 48, -3, 34), scale: 0.5 + r() * 0.9, rot: r() * 6.28, seed: r(), color: [0, 0, 0], delay: 0 })); }, [n]);
  const mat = useMemo(() => swayMaterial({ base: "#2a1250", tip: "#9b72e6", sway: 0.22 }), []);
  useSway(mat, frozen); useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo} material={mat} frustumCulled={false} />;
}
export function Lavender({ n, frozen }: { n: number; frozen?: boolean }) {
  const geo = useMemo(() => { const r = rng(33); return buildInstanced(lavenderGeometry(), n, () => ({ pos: onLand(r, -30, 30, -2.5, 26), scale: 0.8 + r() * 1.1, rot: r() * 6.28, seed: r(), color: [0, 0, 0], delay: 0 })); }, [n]);
  const mat = useMemo(() => swayMaterial({ base: "#4a4f8a", tip: "#8d86c8", floret: "#a98ae0", sway: 0.16 }), []);
  useSway(mat, frozen); useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo} material={mat} frustumCulled={false} />;
}
const PALETTE = ["#F2B6DA", "#D7C2F5", "#FFFFFF", "#EE9CCB", "#BFA0F5"].map(hexVec);
export function Flowers({ n, bloomRef, frozen }: { n: number; bloomRef: MutableRefObject<number>; frozen?: boolean }) {
  const geo = useMemo(() => { const r = rng(45); return buildInstanced(flowerGeometry(), n, () => { const c = PALETTE[Math.floor(r() * PALETTE.length)]; let pos = onLand(r, -11, 11, 1.5, 17); while (Math.hypot(pos[0], pos[2] - 10) < 3.2) pos = onLand(r, -11, 11, 1.5, 17); return { pos, scale: 0.9 + r() * 0.9, rot: r() * 6.28, seed: r(), color: [c.x, c.y, c.z], delay: r() * 0.7 }; }); }, [n]);
  const mat = useMemo(() => swayMaterial({ base: "#4d6a63", tip: "#7f9a8c", sway: 0.1, bloom: true, center: "#F8F4FA" }), []);
  useSway(mat, frozen, bloomRef); useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo} material={mat} frustumCulled={false} />;
}
// ---- Floating luminous motes
export function Motes({ n, frozen }: { n: number; frozen?: boolean }) {
  const { gl, camera } = useThree();
  const { geo, mat } = useMemo(() => {
    const r = rng(77), p = new Float32Array(n * 3), s = new Float32Array(n);
    for (let i = 0; i < n; i++) { p.set([(r() - 0.5) * 70, r() * 14, -35 + r() * 55], i * 3); s[i] = r(); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("aSeed", new THREE.BufferAttribute(s, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 }, uPixel: { value: 800 }, uFog: { value: hexVec(FOG) } },
      vertexShader: `attribute float aSeed; uniform float uTime,uPixel; varying float vS; void main(){ vec3 p=position; p.y=mod(p.y+uTime*(.15+aSeed*.25),14.); p.x+=sin(uTime*.3+aSeed*20.)*.7; vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=max(1.,.12*uPixel*(.4+aSeed)/(-mv.z)); vS=aSeed; }`,
      fragmentShader: `varying float vS; void main(){ float d=length(gl_PointCoord-.5); if(d>.5)discard; float a=smoothstep(.5,0.,d); gl_FragColor=vec4(mix(vec3(.95,.72,.88),vec3(.80,.72,.98),vS),a*a*.8); }` });
    return { geo: g, mat: m };
  }, [n]);
  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);
  useFrame((s) => { mat.uniforms.uTime.value = frozen ? 0 : s.clock.elapsedTime; mat.uniforms.uPixel.value = gl.domElement.height / (2 * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360)); });
  return <points geometry={geo} material={mat} frustumCulled={false} />;
}
export const Lights = () => (<><fog attach="fog" args={[FOG, 16, 90]} /><ambientLight color="#cdb8f2" intensity={1.1} /><directionalLight color="#ffd3ec" intensity={1.4} position={[-12, 18, 6]} /></>);
export { smoothstep };
