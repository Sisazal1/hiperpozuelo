"use client";
import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { COLORS, contactShadow, frontFace, loadImage, noise, sideFace, topFace } from "./textures";
import { PHASE, mix, outExpo, seg, spring } from "./easing";

// Medidas de la caja (unidades de escena). Pisos = tier: S 1, M 2, L 3.
export const BOX = { W: 3, D: 2, base: 0.85, tray: 0.36, t: 0.05 };
/** Posición de cada bandeja (0 = la más baja) cerrada y abierta, en espacio de la caja. */
export function trayPose(i: number, open: number) {
  const y0 = BOX.base + i * BOX.tray;
  return { y: y0 + (i + 1) * 0.34 * open, z: -(i + 1) * 0.6 * open };
}
/** Apertura (0–1) de la bandeja i: escalonada, la de arriba primero, con el rebote de --ease-spring. */
export function trayOpen(p: number, i: number, floors: number) {
  const open = seg(p, ...PHASE.trays);
  const order = floors - 1 - i;
  return spring(seg(open, order * 0.18, order * 0.18 + 0.64));
}
export const hoodHeight = (floors: number) => floors * BOX.tray + 0.14;

type Mats = { paper: THREE.Material; red: THREE.Material; pulp: THREE.Material };

/** Caja abierta por arriba (4 paredes + fondo): fuera papel off-white, dentro rojo. Orden de caras: +x −x +y −y +z −z. */
function Tub({ w, d, h, mats, faces }: { w: number; d: number; h: number; mats: Mats; faces?: Partial<Record<"front" | "right", THREE.Material>> }) {
  const { t } = BOX;
  const P = mats.paper;
  const R = mats.red;
  return (
    <group>
      <mesh position={[0, t / 2, 0]} material={[P, P, R, P, P, P]}>
        <boxGeometry args={[w, t, d]} />
      </mesh>
      <mesh position={[0, h / 2, d / 2 - t / 2]} material={[P, P, P, P, faces?.front ?? P, R]}>
        <boxGeometry args={[w, h, t]} />
      </mesh>
      <mesh position={[0, h / 2, -d / 2 + t / 2]} material={[P, P, P, P, R, P]}>
        <boxGeometry args={[w, h, t]} />
      </mesh>
      <mesh position={[-w / 2 + t / 2, h / 2, 0]} material={[R, P, P, P, P, P]}>
        <boxGeometry args={[t, h, d - 2 * t]} />
      </mesh>
      <mesh position={[w / 2 - t / 2, h / 2, 0]} material={[faces?.right ?? P, R, P, P, P, P]}>
        <boxGeometry args={[t, h, d - 2 * t]} />
      </mesh>
      {/* Inserto de pulpa moldeada */}
      <mesh position={[0, t + 0.03, 0]} material={mats.pulp}>
        <boxGeometry args={[w - 2 * t - 0.02, 0.06, d - 2 * t - 0.02]} />
      </mesh>
    </group>
  );
}

export default function TowerBox({ floors, word, prog, children }: { floors: number; word: string; prog: MutableRefObject<number>; children?: React.ReactNode }) {
  const { W, D, base, tray, t } = BOX;
  const Hh = hoodHeight(floors);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const [fontReady, setFontReady] = useState(false);
  useEffect(() => {
    loadImage("/brand/hiper-pozuelo-logo-transparent.png").then(setLogo);
    document.fonts?.ready.then(() => setFontReady(true));
  }, []);

  const mats = useMemo<Mats>(
    () => ({
      paper: new THREE.MeshStandardMaterial({ color: "#ffffff", map: noise(COLORS.OFF, 6), roughness: 0.86 }),
      red: new THREE.MeshStandardMaterial({ color: COLORS.RED, roughness: 0.8 }),
      pulp: new THREE.MeshStandardMaterial({ color: "#ffffff", map: noise("#EDE6DA", 22), roughness: 1 }),
    }),
    [],
  );
  const brand = useMemo(() => {
    const m = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, roughness: 0.85 });
    return {
      front: m(frontFace(W, Hh, word, floors, logo)),
      side: m(sideFace(D, Hh)),
      top: m(topFace(W, D)),
      baseSide: m(sideFace(D, base)),
    };
    // fontReady: rehace la textura cuando carga Bricolage Grotesque.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [W, D, Hh, base, word, floors, logo, fontReady]);
  const shadow = useMemo(() => contactShadow(), []);

  const root = useRef<THREE.Group>(null);
  const hood = useRef<THREE.Group>(null);
  const tab = useRef<THREE.Mesh>(null);
  const trays = useRef<(THREE.Group | null)[]>([]);
  const arms = useRef<(THREE.Mesh | null)[]>([]);
  const a = useMemo(() => new THREE.Vector3(), []);
  const b = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const p = prog.current;
    const turn = outExpo(seg(p, ...PHASE.turn));
    const pull = outExpo(seg(p, 0.15, 0.21));
    const lift = outExpo(seg(p, 0.19, PHASE.lid[1]));
    const front = outExpo(seg(p, ...PHASE.items));
    // Fase 1: giro de unos 20° (y vuelta al frente para la cuadrícula de la fase 4).
    if (root.current) root.current.rotation.y = mix(mix(-0.62, -0.27, turn), 0, front);
    if (tab.current) {
      tab.current.position.y = Hh - 0.05 + 0.12 * pull;
      tab.current.rotation.x = -0.5 * pull;
    }
    // Fase 2–3: la tapa sube por el asa y se aparta hacia atrás.
    const back = outExpo(seg(p, PHASE.trays[0], PHASE.trays[1] - 0.04));
    const top = trayPose(floors - 1, 1);
    if (hood.current) {
      // En la fase 4 la tapa baja detrás de la caja para no tapar el total ni el CTA.
      hood.current.position.y = mix(mix(lift * (floors * tray + 0.28), top.y - base + tray + 0.35, back), top.y - base - Hh * 0.55, front);
      hood.current.position.z = mix(0, top.z - 0.7, back) - 0.6 * front;
      hood.current.rotation.x = -0.22 * back;
    }
    // Fase 3: bandejas en escalera, escalonadas (la de arriba primero).
    for (let i = 0; i < floors; i++) {
      const s = trayOpen(p, i, floors);
      const pose = trayPose(i, s);
      const g = trays.current[i];
      if (g) g.position.set(0, pose.y, pose.z);
      for (const side of [-1, 1]) {
        const arm = arms.current[i * 2 + (side > 0 ? 1 : 0)];
        if (!arm) continue;
        a.set(side * (W / 2 + 0.035), base * 0.55 + i * 0.12, -0.15);
        b.set(side * (W / 2 + 0.035), pose.y + tray * 0.5, pose.z + 0.1);
        arm.position.copy(a).add(b).multiplyScalar(0.5);
        arm.scale.z = Math.max(0.001, a.distanceTo(b));
        arm.rotation.x = -Math.atan2(b.y - a.y, b.z - a.z);
        arm.visible = s > 0.01;
      }
    }
  });

  return (
    <group ref={root}>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.002, 0]}>
        <planeGeometry args={[W * 1.9, D * 2.6]} />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} />
      </mesh>
      {/* Base: aquí van las piezas grandes */}
      <Tub w={W} d={D} h={base} mats={mats} faces={{ right: brand.baseSide }} />
      {Array.from({ length: floors }, (_, i) => (
        <group key={i} ref={(el) => void (trays.current[i] = el)} position={[0, base + i * tray, 0]}>
          <Tub w={W - 0.08} d={D - 0.08} h={tray - 0.01} mats={mats} />
        </group>
      ))}
      {Array.from({ length: floors * 2 }, (_, k) => (
        <mesh key={k} ref={(el) => void (arms.current[k] = el)} material={mats.paper} visible={false}>
          <boxGeometry args={[0.03, 0.09, 1]} />
        </mesh>
      ))}
      {/* Tapa (capuchón): techo + 4 paredes, rojo por dentro, con la banda, la estancia y la curva naranja */}
      <group ref={hood}>
        <group position={[0, base, 0]}>
          <mesh position={[0, Hh - t / 2, 0]} material={[mats.paper, mats.paper, brand.top, mats.red, mats.paper, mats.paper]}>
            <boxGeometry args={[W + 0.03, t, D + 0.03]} />
          </mesh>
          <mesh position={[0, Hh / 2, D / 2 + 0.005]} material={[mats.paper, mats.paper, mats.paper, mats.paper, brand.front, mats.red]}>
            <boxGeometry args={[W + 0.03, Hh, t]} />
          </mesh>
          <mesh position={[0, Hh / 2, -D / 2 - 0.005]} material={[mats.paper, mats.paper, mats.paper, mats.paper, mats.red, mats.paper]}>
            <boxGeometry args={[W + 0.03, Hh, t]} />
          </mesh>
          <mesh position={[-W / 2 - 0.005, Hh / 2, 0]} material={[mats.red, mats.paper, mats.paper, mats.paper, mats.paper, mats.paper]}>
            <boxGeometry args={[t, Hh, D]} />
          </mesh>
          <mesh position={[W / 2 + 0.005, Hh / 2, 0]} material={[brand.side, mats.red, mats.paper, mats.paper, mats.paper, mats.paper]}>
            <boxGeometry args={[t, Hh, D]} />
          </mesh>
          {/* Asa plegable */}
          <RoundedBox args={[1.25, 0.11, 0.06]} radius={0.03} position={[0, Hh + 0.4, 0]} material={mats.paper} />
          <RoundedBox args={[0.12, 0.42, 0.06]} radius={0.03} position={[-0.57, Hh + 0.2, 0]} material={mats.paper} />
          <RoundedBox args={[0.12, 0.42, 0.06]} radius={0.03} position={[0.57, Hh + 0.2, 0]} material={mats.paper} />
          {/* Lengüeta roja en la junta de la tapa */}
          <mesh ref={tab} position={[W * -0.26, Hh - 0.05, D / 2 + 0.04]} material={mats.red}>
            <boxGeometry args={[0.16, 0.22, 0.02]} />
          </mesh>
        </group>
      </group>
      {children}
    </group>
  );
}
