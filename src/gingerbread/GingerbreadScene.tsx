import { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { random, useCurrentFrame, useVideoConfig } from "remotion";
import { Cookie, type CookiePose } from "./Cookie";
import { Hand } from "./Hand";
import { TableSet } from "./TableSet";
import {
  GRAB_A,
  GRAB_B,
  cookiePath,
  footSteps,
  handState,
  isHopping,
  keys,
  runAmount,
  runPhase,
  tauntAmount,
} from "./timeline";

/** Where the camera looks, smoothed over ±0.5 s so it glides instead of jerking. */
export const smoothedCookie = (t: number) => {
  let x = 0;
  let z = 0;
  const n = 11;
  for (let i = 0; i < n; i++) {
    const p = cookiePath(t + (i / (n - 1) - 0.5));
    x += p.x / n;
    z += p.z / n;
  }
  return { x, z };
};

export const GingerbreadScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const portrait = height > width;

  // ---- camera: low, at cookie height, trailing the chase ----
  const c = smoothedCookie(t);
  const taunt = tauntAmount(t);
  const dist = (3.5 - 0.9 * taunt) * (portrait ? 1.45 : 1);
  const camPos: [number, number, number] = [
    c.x * 0.8 - 0.35,
    (portrait ? 1.0 : 0.72) - 0.08 * taunt,
    c.z + dist,
  ];
  // Aim above the cookie in portrait (so it sits lower in the tall frame) and
  // tilt up at the end so the title has room above the cookie.
  const lookY = (portrait ? 0.95 : 0.55) + keys(t, [4.8, 5.4], [0, 0.22]);
  const look: [number, number, number] = [c.x + 0.25 * (1 - taunt), lookY, c.z - 0.2];

  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows
      camera={{ fov: portrait ? 50 : 38, position: camPos, near: 0.05, far: 60 }}
    >
      <CameraRig position={camPos} look={look} />

      {/* Warm, cosy lighting */}
      <hemisphereLight args={["#ffe5c4", "#7a1010", 0.5]} />
      <ambientLight intensity={0.35} color="#ffd2a8" />
      <directionalLight
        position={[-3, 6, 4]}
        intensity={2.6}
        color="#ffe0b8"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0004}
      />
      {/* Rim light from the tree behind */}
      <pointLight position={[-3.5, 2.2, -4]} intensity={30} distance={12} color="#ffae5c" />
      <pointLight position={[3, 1.5, 3]} intensity={6} distance={8} color="#ffd9b0" />

      <TableSet />
      <RunningCookie t={t} />
      <Crumbs t={t} />

      <KidHand t={t} grab={GRAB_A} skin="#f3c09b" sleeve="#c8202c" stripe="#f4ede1" />
      <KidHand t={t} grab={GRAB_B} skin="#a8683f" sleeve="#1f7a3a" stripe="#c8202c" />
    </ThreeCanvas>
  );
};

const CameraRig: React.FC<{
  position: [number, number, number];
  look: [number, number, number];
}> = ({ position, look }) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(...position);
  camera.lookAt(...look);
  return null;
};

/** Poses the cookie for time `t` and places it on its route. */
const RunningCookie: React.FC<{ t: number }> = ({ t }) => {
  const p = cookiePath(t);
  const phase = runPhase(t);
  const run = runAmount(t);
  const taunt = tauntAmount(t);
  const hop = isHopping(t) ? 1 : 0;
  const swing = Math.sin(phase);

  // Wave both arms above the head while taunting
  const wave = Math.sin(t * 16) * 0.35;
  const pose: CookiePose = {
    legL: hop ? -0.45 : swing * 0.75 * run,
    legR: hop ? 0.45 : -swing * 0.75 * run,
    armL: hop ? -1.0 : swing * 0.65 * run + taunt * (-1.2 + wave),
    armR: hop ? 1.0 : swing * 0.65 * run + taunt * (1.2 - wave),
    bob: Math.abs(swing) * 0.05 * run,
    lean: -0.12 * run,
    headTilt: 0.05 * swing * run + taunt * 0.16 * Math.sin(t * 9),
    mouthOpen: Math.min(1, 0.45 + 0.55 * taunt + 0.5 * hop),
    // glance at each hand as it comes in, then at the camera
    lookX: keys(t, [0.9, 1.15, 1.9, 2.1, 2.8, 3.0, 3.6, 3.8], [0.6, -1, -1, 0.6, 0.6, 1, 1, 0]),
  };

  const yaw = 0.45 * (1 - taunt);
  return (
    <group position={[p.x, p.y, p.z]} rotation={[0, yaw, 0]}>
      <Cookie pose={pose} />
    </group>
  );
};

/** Crumbs kicked up by each footstep: thrown, fall under gravity, then rest on the cloth. */
const Crumbs: React.FC<{ t: number }> = ({ t }) => {
  const crumbs = useMemo(() => {
    const list: {
      t0: number;
      p0: [number, number, number];
      v: [number, number, number];
      size: number;
      color: string;
      spin: number;
    }[] = [];
    footSteps().forEach((step, i) => {
      const p = cookiePath(step.t);
      const n = 3;
      for (let k = 0; k < n; k++) {
        const r = (s: string) => random(`crumb-${i}-${k}-${s}`);
        list.push({
          t0: step.t,
          p0: [p.x + step.side * 0.1, 0.03, p.z + 0.02],
          v: [-0.2 - r("vx") * 0.8, 0.7 + r("vy") * 0.8, (r("vz") - 0.5) * 0.9],
          size: 0.014 + r("s") * 0.022,
          color: r("c") > 0.5 ? "#d99a55" : "#b8702f",
          spin: r("spin") * 20,
        });
      }
    });
    return list;
  }, []);

  const g = -7;
  return (
    <group>
      {crumbs.map((c, i) => {
        const age = t - c.t0;
        if (age < 0) return null;
        // time when it lands back on the table (y = 0.012)
        const land = (c.v[1] + Math.sqrt(c.v[1] ** 2 + 2 * -g * (c.p0[1] - 0.012))) / -g;
        const a = Math.min(age, land);
        const x = c.p0[0] + c.v[0] * a;
        const y = Math.max(0.012, c.p0[1] + c.v[1] * a + 0.5 * g * a * a);
        const z = c.p0[2] + c.v[2] * a;
        return (
          <mesh key={i} position={[x, y, z]} rotation={[a * c.spin, a * c.spin * 0.7, 0]} castShadow>
            <dodecahedronGeometry args={[c.size, 0]} />
            <meshStandardMaterial color={c.color} roughness={0.9} />
          </mesh>
        );
      })}
    </group>
  );
};

const KidHand: React.FC<{
  t: number;
  grab: typeof GRAB_A;
  skin: string;
  sleeve: string;
  stripe: string;
}> = ({ t, grab, skin, sleeve, stripe }) => {
  if (t < grab.reach - 0.05 || t > grab.leave + 0.05) return null;
  const h = handState(t, grab);
  return <Hand position={[h.x, h.y, h.z]} dir={h.dir} curl={h.curl} skin={skin} sleeve={sleeve} stripe={stripe} />;
};
