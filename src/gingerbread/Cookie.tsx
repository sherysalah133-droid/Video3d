import { useMemo } from "react";
import * as THREE from "three";
import { random } from "remotion";

/**
 * An original gingerbread cookie character, built from flattened primitives.
 * Origin = between the feet, on the table. Faces +z (towards the camera).
 * Every pose value comes in as a prop, computed from useCurrentFrame() upstream.
 */
export type CookiePose = {
  legL: number; // rotation in the cookie's plane (radians)
  legR: number;
  armL: number;
  armR: number;
  bob: number; // body bounce (units)
  lean: number; // tilt in the cookie's plane
  headTilt: number;
  mouthOpen: number; // 0..1
  lookX: number; // pupils: -1 left .. 1 right
};

const DOUGH = "#c47a3c";
const ICING = "#fffaf2";
const FLAT = 0.55; // how flat the cookie is (z scale)

export const Cookie: React.FC<{ pose: CookiePose }> = ({ pose }) => {
  const dough = useDoughMaterial();
  const icing = useMemo(
    () => new THREE.MeshStandardMaterial({ color: ICING, roughness: 0.35 }),
    [],
  );

  return (
    <group position={[0, pose.bob, 0]} rotation={[0, 0, pose.lean]}>
      {/* Legs: pivot at the hips */}
      <Limb x={-0.11} y={0.4} rot={pose.legL} length={0.26} radius={0.09} mat={dough} icing={icing} />
      <Limb x={0.11} y={0.4} rot={pose.legR} length={0.26} radius={0.09} mat={dough} icing={icing} />

      {/* Torso */}
      <mesh position={[0, 0.6, 0]} scale={[1, 1, FLAT]} material={dough} castShadow>
        <capsuleGeometry args={[0.18, 0.2, 12, 32]} />
      </mesh>
      {/* Gumdrop buttons */}
      <Gumdrop y={0.69} color="#e2232f" />
      <Gumdrop y={0.55} color="#2fa84f" />

      {/* Arms: pivot at the shoulders, pointing outwards */}
      <Limb x={-0.16} y={0.73} rot={-1.25 + pose.armL} length={0.22} radius={0.075} mat={dough} icing={icing} />
      <Limb x={0.16} y={0.73} rot={1.25 + pose.armR} length={0.22} radius={0.075} mat={dough} icing={icing} />

      {/* Head */}
      <group position={[0, 1.03, 0]} rotation={[0, 0, pose.headTilt]}>
        <mesh scale={[1, 0.95, FLAT]} material={dough} castShadow>
          <sphereGeometry args={[0.28, 48, 48]} />
        </mesh>
        <Face mouthOpen={pose.mouthOpen} lookX={pose.lookX} icing={icing} />
      </group>
    </group>
  );
};

/** One arm or leg: a flattened capsule hanging from a pivot, with an icing squiggle at the end. */
const Limb: React.FC<{
  x: number;
  y: number;
  rot: number;
  length: number;
  radius: number;
  mat: THREE.Material;
  icing: THREE.Material;
}> = ({ x, y, rot, length, radius, mat, icing }) => {
  const reach = length / 2 + radius * 0.4;
  const squiggle = useSquiggle(radius * 1.7, 0.012, 4);
  return (
    <group position={[x, y, 0]} rotation={[0, 0, rot]}>
      <mesh position={[0, -reach, 0]} scale={[1, 1, FLAT * 1.1]} material={mat} castShadow>
        <capsuleGeometry args={[radius, length, 10, 24]} />
      </mesh>
      {/* icing zig-zag near the end of the limb, on the front face */}
      <mesh
        geometry={squiggle}
        material={icing}
        position={[0, -reach - length * 0.38, radius * FLAT * 1.1 * 0.92]}
      />
    </group>
  );
};

const Gumdrop: React.FC<{ y: number; color: string }> = ({ y, color }) => (
  <mesh position={[0, y, 0.18 * FLAT + 0.01]} scale={[1, 1, 0.7]} castShadow>
    <sphereGeometry args={[0.042, 24, 24]} />
    <meshStandardMaterial color={color} roughness={0.15} />
  </mesh>
);

const Face: React.FC<{ mouthOpen: number; lookX: number; icing: THREE.Material }> = ({
  mouthOpen,
  lookX,
  icing,
}) => {
  const front = 0.28 * FLAT; // z of the face surface
  const brow = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.045, 0, 0),
      new THREE.Vector3(0, 0.022, 0),
      new THREE.Vector3(0.045, 0, 0),
    );
    return new THREE.TubeGeometry(curve, 16, 0.011, 8, false);
  }, []);
  const capIcing = useMemo(() => {
    // wavy icing line across the top of the head
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const a = Math.PI * (0.22 + 0.56 * (i / 40));
      const r = 0.235 + 0.018 * Math.sin(i * 1.1);
      pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r * 0.95, 0));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.016, 8, false);
  }, []);
  const mouth = useMemo(() => {
    // big open grin: a half-ellipse, deeper when mouthOpen is high
    const s = new THREE.Shape();
    s.moveTo(-0.1, 0);
    s.quadraticCurveTo(0, 0.025, 0.1, 0);
    s.absellipse(0, 0, 0.1, 0.05 + 0.04 * mouthOpen, 0, Math.PI, true);
    return new THREE.ShapeGeometry(s, 24);
  }, [mouthOpen]);

  return (
    <group>
      <mesh geometry={capIcing} material={icing} position={[0, 0, front * 0.72]} />

      {/* Eyes: white, brown iris, dark pupil, catch-light */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.085, 0.045, front * 0.9]}>
          <mesh scale={[1, 1.2, 0.5]}>
            <sphereGeometry args={[0.052, 32, 32]} />
            <meshStandardMaterial color="#ffffff" roughness={0.2} />
          </mesh>
          <mesh position={[0.014 * lookX, -0.004, 0.022]} scale={[1, 1.15, 0.4]}>
            <sphereGeometry args={[0.032, 24, 24]} />
            <meshStandardMaterial color="#5a3216" roughness={0.3} />
          </mesh>
          <mesh position={[0.014 * lookX, -0.004, 0.032]} scale={[1, 1.1, 0.4]}>
            <sphereGeometry args={[0.019, 16, 16]} />
            <meshBasicMaterial color="#1b0d05" />
          </mesh>
          <mesh position={[0.014 * lookX + 0.01, 0.012, 0.04]}>
            <sphereGeometry args={[0.007, 8, 8]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          {/* icing eyebrow */}
          <mesh geometry={brow} material={icing} position={[0, 0.085, 0.0]} rotation={[0, 0, side * -0.18]} />
        </group>
      ))}

      {/* Rosy cheeks */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.16, -0.04, front * 0.86]}>
          <circleGeometry args={[0.035, 24]} />
          <meshBasicMaterial color="#f2738a" transparent opacity={0.55} />
        </mesh>
      ))}

      {/* Mouth + tongue */}
      <group position={[0, -0.065, front * 0.93]}>
        <mesh geometry={mouth}>
          <meshBasicMaterial color="#5c1015" side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -0.04 - 0.03 * mouthOpen, 0.004]} scale={[1, 0.6, 1]}>
          <circleGeometry args={[0.045, 24]} />
          <meshBasicMaterial color="#ef5b6a" />
        </mesh>
      </group>
    </group>
  );
};

/** A zig-zag icing line, centred on the origin, running along x. */
const useSquiggle = (width: number, thickness: number, zigs: number) =>
  useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const n = zigs * 2;
    for (let i = 0; i <= n; i++) {
      pts.push(new THREE.Vector3(-width / 2 + (width * i) / n, i % 2 === 0 ? -0.018 : 0.018, 0));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, thickness, 8, false);
  }, [width, thickness, zigs]);

/** Baked-dough material: warm brown with darker speckles and a bumpy surface. */
const useDoughMaterial = () =>
  useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = DOUGH;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) {
      const x = random(`dough-x-${i}`) * 512;
      const y = random(`dough-y-${i}`) * 512;
      const r = 0.6 + random(`dough-r-${i}`) * 2.2;
      const dark = random(`dough-d-${i}`) > 0.35;
      ctx.fillStyle = dark ? "rgba(110,55,20,0.35)" : "rgba(235,170,105,0.35)";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return new THREE.MeshStandardMaterial({
      map: tex,
      bumpMap: tex,
      bumpScale: 0.6,
      roughness: 0.75,
      color: "#ffffff",
    });
  }, []);
