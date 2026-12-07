"use client";
import { Suspense, useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import type { MotionValue } from "motion/react";
import TowerBox, { BOX, hoodHeight, trayOpen, trayPose } from "./TowerBox";
import { contactShadow } from "./textures";
import { PHASE, mix, outExpo, seg } from "./easing";

export type UnboxItem = { id: string; name: string; price: string; img: string; big: boolean };
type Props = { items: UnboxItem[]; floors: number; word: string; progress: MotionValue<number>; labels: MutableRefObject<(HTMLLIElement | null)[]> };

const FOV = 30;
const GRID = { w: 1.05, h: 1.3, size: 0.82 };
const GZ = BOX.D / 2 + 2.2; // la cuadrícula, delante de la caja
/** Columnas equilibradas: 9 → 3×3, 12 → 4×3, 5 → 3+2. En móvil, máx. 3. */
const gridCols = (k: number, narrow: boolean) => Math.ceil(k / Math.ceil(k / (narrow ? 3 : 4)));

/** Reparte los productos: piezas grandes en la base, el resto en bandejas (máx. 4) y lo que sobre a la base. */
function layout(items: UnboxItem[], floors: number) {
  const levels: number[][] = Array.from({ length: floors + 1 }, () => []); // 0 = base, 1..n = bandejas
  const rest: number[] = [];
  items.forEach((it, i) => (it.big ? levels[0].push(i) : rest.push(i)));
  const per = Math.min(4, Math.ceil(rest.length / floors));
  rest.forEach((i, k) => {
    const lv = Math.floor(k / per) + 1;
    (lv <= floors ? levels[lv] : levels[0]).push(i);
  });
  const slot: { level: number; x: number; z: number; w: number; d: number }[] = [];
  levels.forEach((ids, level) => {
    const cols = Math.min(4, ids.length) || 1;
    const rows = Math.ceil(ids.length / cols);
    const cw = (BOX.W - 0.4) / cols;
    const cd = (BOX.D - 0.5) / rows;
    ids.forEach((i, k) => {
      const c = k % cols;
      const r = Math.floor(k / cols);
      slot[i] = { level, x: -((cols - 1) * cw) / 2 + c * cw, z: -((rows - 1) * cd) / 2 + r * cd, w: cw * 0.86, d: cd * 0.86 };
    });
  });
  return slot;
}

function Items({ items, floors, prog, labels, cols }: { items: UnboxItem[]; floors: number; prog: MutableRefObject<number>; labels: Props["labels"]; cols: number }) {
  const maps = useLoader(THREE.TextureLoader, items.map((i) => i.img));
  const slots = useMemo(() => layout(items, floors), [items, floors]);
  const shadow = useMemo(() => contactShadow(), []);
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const shadows = useRef<(THREE.Mesh | null)[]>([]);
  const { camera, size } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => maps.forEach((m) => (m.colorSpace = THREE.SRGBColorSpace)), [maps]);
  const k = items.length;
  const rows = Math.ceil(k / cols);

  useFrame(() => {
    const p = prog.current;
    const [a, b] = PHASE.items;
    const step = (b - a) / (k + 1.5);
    items.forEach((_, i) => {
      const m = meshes.current[i];
      if (!m) return;
      const img = maps[i].image as HTMLImageElement;
      const ar = img ? img.width / img.height : 1;
      const s = slots[i];
      // En su hueco: tumbado sobre el inserto de su piso.
      const lift = s.level === 0 ? { y: 0, z: 0 } : trayPose(s.level - 1, trayOpen(p, s.level - 1, floors));
      const baseY = s.level === 0 ? BOX.t + 0.07 : lift.y + BOX.t + 0.07;
      const fw = Math.min(s.w, s.d * ar);
      // Destino: cuadrícula delante de la caja, de pie y mirando a cámara.
      const r = Math.floor(i / cols);
      const inRow = r === rows - 1 ? k - r * cols : cols;
      const gx = (i % cols - (inRow - 1) / 2) * GRID.w;
      const gy = (rows - 1 - r) * GRID.h + 0.05;
      const gz = GZ;
      const gw = Math.min(GRID.size, GRID.size * ar);
      const gh = gw / ar;
      // Sube uno a uno desde su hueco (35 %) y se coloca (65 %).
      const u = seg(p, a + i * step, a + i * step + step * 2.5);
      const up = outExpo(seg(u, 0, 0.35));
      const go = outExpo(seg(u, 0.3, 1));
      const hy = baseY + 0.9;
      m.position.set(mix(s.x, gx, go), mix(mix(baseY, hy, up), gy + gh / 2, go), mix(s.z + lift.z, gz, go));
      m.rotation.set(mix(-Math.PI / 2, -0.06, up), 0, 0);
      const sc = mix(fw, gw, go);
      m.scale.set(sc, sc / ar, 1);
      const sh = shadows.current[i];
      if (sh) {
        sh.position.set(gx, gy + 0.003, gz + 0.02);
        sh.scale.set(gw * 1.3, 0.5, 1);
        (sh.material as THREE.MeshBasicMaterial).opacity = go;
        sh.visible = go > 0.01;
      }
      // Etiqueta HTML (nombre y precio) proyectada bajo el producto.
      const li = labels.current[i];
      if (li && m.parent) {
        m.parent.updateWorldMatrix(true, false);
        v.set(gx, gy - 0.02, gz);
        m.parent.localToWorld(v);
        v.project(camera);
        const x = (v.x * 0.5 + 0.5) * size.width;
        const y = (-v.y * 0.5 + 0.5) * size.height;
        li.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translateX(-50%)`;
        li.style.opacity = String(seg(go, 0.75, 1));
      }
    });
  });

  return (
    <group>
      {items.map((it, i) => (
        <group key={it.id}>
          <mesh ref={(el) => void (meshes.current[i] = el)}>
            <planeGeometry />
            <meshBasicMaterial map={maps[i]} alphaTest={0.45} side={THREE.DoubleSide} />
          </mesh>
          <mesh ref={(el) => void (shadows.current[i] = el)} rotation-x={-Math.PI / 2} visible={false}>
            <planeGeometry />
            <meshBasicMaterial map={shadow} transparent depthWrite={false} opacity={0} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Cámara y progreso suavizado (damp): el scroll manda, la escena solo interpola. */
function Rig({ progress, prog, floors, rows, cols }: { progress: MotionValue<number>; prog: MutableRefObject<number>; floors: number; rows: number; cols: number }) {
  const { camera, size, invalidate } = useThree();
  const target = useMemo(() => new THREE.Vector3(), []);
  const dir = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => {
    prog.current = progress.get();
    invalidate();
    return progress.on("change", () => invalidate());
  }, [progress, prog, invalidate]);

  useFrame((_, dt) => {
    const goal = progress.get();
    prog.current = THREE.MathUtils.damp(prog.current, goal, 9, Math.min(dt, 0.05));
    if (Math.abs(prog.current - goal) > 0.0004) invalidate();
    else prog.current = goal;
    const p = prog.current;
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const aspect = size.width / size.height;
    const fit = (h: number, w: number) => Math.max(h / 2 / tan, w / 2 / (tan * aspect));
    const closedH = BOX.base + hoodHeight(floors) + 0.45;
    const top = trayPose(floors - 1, 1);
    const openH = top.y + BOX.tray + 0.9;
    const gridH = rows * GRID.h;
    const turn = outExpo(seg(p, ...PHASE.turn));
    const opened = outExpo(seg(p, PHASE.lid[0], PHASE.trays[1]));
    const toGrid = outExpo(seg(p, ...PHASE.items));
    // Encuadres: caja cerrada → caja abierta → cuadrícula (con hueco arriba para el total y el CTA).
    const d0 = fit(closedH * 1.6, BOX.W * 2.1) * mix(1.12, 0.97, turn);
    const d1 = fit(openH * 1.75, BOX.W * 2.2);
    const d2 = fit(Math.max(gridH, 2.6) * 1.72 + 0.6, Math.max(cols, 3) * GRID.w + 1.2); // mínimo: un pack pequeño no se pega a cámara
    const dist = mix(mix(d0, d1, opened), d2, toGrid);
    target.set(0, mix(mix(closedH * 0.45, openH * 0.48, opened), gridH * 0.66, toGrid), mix(mix(0, top.z * 0.35, opened), GZ, toGrid));
    dir.set(0, mix(0.5, 0.2, toGrid), 1).normalize();
    camera.position.copy(target).addScaledVector(dir, dist);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  });
  return null;
}

function Scene({ items, floors, word, progress, labels }: Props) {
  const prog = useRef(0);
  const { size } = useThree();
  const cols = gridCols(items.length, size.width / size.height < 0.85);
  const rows = Math.ceil(items.length / cols);
  return (
    <>
      <ambientLight intensity={0.9} />
      <hemisphereLight args={["#ffffff", "#e9dfd0", 0.9]} />
      <directionalLight position={[-4, 7, 5]} intensity={1.5} />
      <directionalLight position={[5, 3, 2]} intensity={0.35} />
      <Rig progress={progress} prog={prog} floors={floors} rows={rows} cols={cols} />
      <TowerBox floors={floors} word={word} prog={prog}>
        <Suspense fallback={null}>
          <Items items={items} floors={floors} prog={prog} labels={labels} cols={cols} />
        </Suspense>
      </TowerBox>
    </>
  );
}

export default function UnboxingScene(props: Props) {
  return (
    <Canvas
      className="unbox-canvas"
      aria-hidden="true"
      frameloop="demand"
      dpr={[1, 1.75]}
      flat
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      camera={{ fov: FOV, near: 0.1, far: 100, position: [0, 3, 10] }}
    >
      <Scene {...props} />
    </Canvas>
  );
}
