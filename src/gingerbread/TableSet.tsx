import { useMemo } from "react";
import * as THREE from "three";
import { random } from "remotion";

/** The festive table: tablecloth, cocoa mugs, cookie plates, a napkin. Static. */
export const TableSet: React.FC = () => {
  const cloth = useClothTexture();
  return (
    <group>
      {/* Tablecloth: the table top is y = 0, back edge at z = -4 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1]} receiveShadow>
        <planeGeometry args={[20, 10]} />
        <meshStandardMaterial map={cloth} roughness={0.95} />
      </mesh>

      <Mug position={[-2.3, 0, -2.7]} rotation={0.5} />
      <Mug position={[1.9, 0, -1.9]} rotation={-0.4} />

      <Plate position={[-0.9, 0, -2.6]}>
        <StarCookie position={[-0.22, 0.05, 0.05]} rotation={0.3} />
        <StarCookie position={[0.25, 0.05, -0.12]} rotation={-0.5} />
        <ChipCookie position={[0.05, 0.05, 0.3]} seed="p1-a" />
      </Plate>

      <Plate position={[3.3, 0, -0.9]}>
        <ChipCookie position={[-0.2, 0.05, 0.0]} seed="p2-a" />
        <ChipCookie position={[0.22, 0.05, 0.12]} seed="p2-b" />
        <ChipCookie position={[0.02, 0.11, 0.05]} seed="p2-c" tilt={0.15} />
      </Plate>

      {/* Green napkin, folded */}
      <mesh position={[-3.9, 0.02, -1.9]} rotation={[0, 0.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.1, 0.04, 0.6]} />
        <meshStandardMaterial color="#1f7a3a" roughness={0.9} />
      </mesh>

      {/* A few loose cookies on the cloth */}
      <ChipCookie position={[-1.9, 0.03, -1.0]} seed="loose-a" />
      <ChipCookie position={[2.6, 0.03, 1.6]} seed="loose-b" />
    </group>
  );
};

const Mug: React.FC<{ position: [number, number, number]; rotation: number }> = ({
  position,
  rotation,
}) => (
  <group position={position} rotation={[0, rotation, 0]}>
    {/* body */}
    <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.32, 0.3, 0.6, 48]} />
      <meshStandardMaterial color="#fbf6ee" roughness={0.25} />
    </mesh>
    {/* red rim */}
    <mesh position={[0, 0.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.32, 0.022, 12, 48]} />
      <meshStandardMaterial color="#c81d2b" roughness={0.3} />
    </mesh>
    {/* cocoa */}
    <mesh position={[0, 0.57, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.3, 40]} />
      <meshStandardMaterial color="#4a2513" roughness={0.4} />
    </mesh>
    {/* whipped cream */}
    {[
      [0, 0.64, 0, 0.17],
      [0.11, 0.62, 0.06, 0.12],
      [-0.1, 0.62, 0.05, 0.12],
      [0.02, 0.62, -0.11, 0.12],
      [0, 0.75, 0.01, 0.1],
    ].map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]} castShadow>
        <sphereGeometry args={[r, 24, 24]} />
        <meshStandardMaterial color="#fffdf8" roughness={0.6} />
      </mesh>
    ))}
    {/* cocoa sprinkles */}
    {Array.from({ length: 10 }).map((_, i) => (
      <mesh
        key={i}
        position={[
          (random(`spr-x-${i}`) - 0.5) * 0.18,
          0.79 + random(`spr-y-${i}`) * 0.04,
          (random(`spr-z-${i}`) - 0.5) * 0.18,
        ]}
      >
        <boxGeometry args={[0.025, 0.008, 0.008]} />
        <meshStandardMaterial color="#5b2d14" />
      </mesh>
    ))}
    {/* handle */}
    <mesh position={[0.32, 0.32, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
      <torusGeometry args={[0.13, 0.035, 12, 32, Math.PI]} />
      <meshStandardMaterial color="#fbf6ee" roughness={0.25} />
    </mesh>
    {/* holly: two leaves and berries on the front */}
    <group position={[0, 0.3, 0.315]}>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.055, 0, 0]} rotation={[0, 0, s * 0.5]} scale={[1, 0.5, 1]}>
          <circleGeometry args={[0.06, 24]} />
          <meshStandardMaterial color="#1f7a3a" side={THREE.DoubleSide} />
        </mesh>
      ))}
      {[
        [0, 0.02],
        [0.02, -0.01],
        [-0.02, -0.01],
      ].map(([x, y], i) => (
        <mesh key={i} position={[x, y, 0.01]}>
          <sphereGeometry args={[0.016, 12, 12]} />
          <meshStandardMaterial color="#d0202e" roughness={0.2} />
        </mesh>
      ))}
    </group>
  </group>
);

const Plate: React.FC<{ position: [number, number, number]; children?: React.ReactNode }> = ({
  position,
  children,
}) => (
  <group position={position}>
    <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.72, 0.6, 0.04, 64]} />
      <meshStandardMaterial color="#fbf6ee" roughness={0.25} />
    </mesh>
    <mesh position={[0, 0.042, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.66, 0.014, 8, 64]} />
      <meshStandardMaterial color="#c81d2b" />
    </mesh>
    {children}
  </group>
);

const StarCookie: React.FC<{ position: [number, number, number]; rotation: number }> = ({
  position,
  rotation,
}) => {
  const [dough, icing] = useMemo(() => {
    const star = (r: number) => {
      const s = new THREE.Shape();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
        const rr = i % 2 === 0 ? r : r * 0.48;
        if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      return s;
    };
    return [
      new THREE.ExtrudeGeometry(star(0.22), { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 3 }),
      new THREE.ExtrudeGeometry(star(0.18), { depth: 0.012, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.008, bevelSegments: 3 }),
    ];
  }, []);
  return (
    <group position={position} rotation={[-Math.PI / 2, 0, rotation]}>
      <mesh geometry={dough} castShadow receiveShadow>
        <meshStandardMaterial color="#c47a3c" roughness={0.8} />
      </mesh>
      <mesh geometry={icing} position={[0, 0, 0.06]}>
        <meshStandardMaterial color="#fffaf2" roughness={0.35} />
      </mesh>
      {/* red sprinkle dots */}
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.085]}>
            <sphereGeometry args={[0.014, 8, 8]} />
            <meshStandardMaterial color={i % 2 ? "#2fa84f" : "#e2232f"} />
          </mesh>
        );
      })}
    </group>
  );
};

const ChipCookie: React.FC<{
  position: [number, number, number];
  seed: string;
  tilt?: number;
}> = ({ position, seed, tilt = 0 }) => (
  <group position={position} rotation={[tilt, random(`${seed}-rot`) * 6, 0]}>
    <mesh castShadow receiveShadow scale={[1, 0.28, 1]}>
      <sphereGeometry args={[0.2, 32, 16]} />
      <meshStandardMaterial color="#d49045" roughness={0.85} />
    </mesh>
    {Array.from({ length: 7 }).map((_, i) => {
      const a = random(`${seed}-a-${i}`) * Math.PI * 2;
      const r = random(`${seed}-r-${i}`) * 0.14;
      return (
        <mesh key={i} position={[Math.cos(a) * r, 0.045, Math.sin(a) * r]}>
          <sphereGeometry args={[0.022, 8, 8]} />
          <meshStandardMaterial color="#3b1d0e" roughness={0.5} />
        </mesh>
      );
    })}
  </group>
);

/** Knitted red tablecloth with a fine weave and soft colour variation. */
const useClothTexture = () =>
  useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#b3141f";
    ctx.fillRect(0, 0, 1024, 1024);
    // soft blotches of lighter/darker red
    for (let i = 0; i < 60; i++) {
      const g = ctx.createRadialGradient(
        random(`cl-x-${i}`) * 1024, random(`cl-y-${i}`) * 1024, 0,
        random(`cl-x-${i}`) * 1024, random(`cl-y-${i}`) * 1024, 80 + random(`cl-r-${i}`) * 160,
      );
      const dark = random(`cl-d-${i}`) > 0.5;
      g.addColorStop(0, dark ? "rgba(90,0,8,0.18)" : "rgba(230,60,60,0.14)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1024, 1024);
    }
    // weave lines
    ctx.strokeStyle = "rgba(0,0,0,0.13)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 1024; i += 4) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 1024);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i + 2);
      ctx.lineTo(1024, i + 2);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 3.6);
    tex.anisotropy = 8;
    return tex;
  }, []);
