import { useMemo } from "react";
import * as THREE from "three";

/**
 * A child's hand in a knitted sweater sleeve.
 * Built pointing along local +z (fingers forward, sleeve trailing back along -z),
 * palm facing down. `curl` 0 = open, 1 = closed fist.
 */
export const Hand: React.FC<{
  position: [number, number, number];
  dir: [number, number, number]; // direction the arm points (shoulder -> hand)
  curl: number;
  skin: string;
  sleeve: string;
  stripe: string;
}> = ({ position, dir, curl, skin, sleeve, stripe }) => {
  // Orient +z along `dir`
  const quaternion = useMemo(() => {
    const d = new THREE.Vector3(...dir).normalize();
    const o = new THREE.Object3D();
    o.lookAt(d);
    return o.quaternion.clone();
  }, [dir]);

  const knit = useKnitTexture(sleeve, stripe);
  const skinMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: skin, roughness: 0.6 }),
    [skin],
  );

  const fingers = [
    { x: -0.095, len: 0.11, splay: -0.18 },
    { x: -0.032, len: 0.13, splay: -0.05 },
    { x: 0.032, len: 0.125, splay: 0.05 },
    { x: 0.092, len: 0.1, splay: 0.17 },
  ];

  return (
    <group position={position} quaternion={quaternion}>
      {/* Palm */}
      <mesh scale={[0.15, 0.065, 0.16]} material={skinMat} castShadow>
        <sphereGeometry args={[1, 32, 32]} />
      </mesh>

      {/* Fingers: pivot at the knuckles, bend down as they curl */}
      {fingers.map((f, i) => (
        <group key={i} position={[f.x, 0, 0.12]} rotation={[curl * 1.5, f.splay * (1 - curl), 0]}>
          <mesh position={[0, 0, f.len / 2 + 0.02]} rotation={[Math.PI / 2, 0, 0]} material={skinMat} castShadow>
            <capsuleGeometry args={[0.036, f.len, 8, 16]} />
          </mesh>
        </group>
      ))}

      {/* Thumb */}
      <group position={[0.13, -0.01, 0.02]} rotation={[curl * 0.9, 0.9 - curl * 0.6, 0]}>
        <mesh position={[0, 0, 0.07]} rotation={[Math.PI / 2, 0, 0]} material={skinMat} castShadow>
          <capsuleGeometry args={[0.04, 0.08, 8, 16]} />
        </mesh>
      </group>

      {/* Wrist */}
      <mesh position={[0, 0, -0.16]} rotation={[Math.PI / 2, 0, 0]} material={skinMat}>
        <cylinderGeometry args={[0.085, 0.09, 0.12, 24]} />
      </mesh>

      {/* Ribbed cuff + sleeve */}
      <mesh position={[0, 0, -0.24]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.15, 0.12, 32]} />
        <meshStandardMaterial map={knit} roughness={1} />
      </mesh>
      <mesh position={[0, 0, -1.4]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.16, 2.2, 32]} />
        <meshStandardMaterial map={knit} roughness={1} />
      </mesh>
    </group>
  );
};

/** Chunky knit: base colour, little V stitches, and a festive stripe band. */
const useKnitTexture = (base: string, stripe: string) =>
  useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    // stripe band near one end (v ~ 0.85)
    ctx.fillStyle = stripe;
    ctx.fillRect(0, 205, 256, 14);
    ctx.fillRect(0, 228, 256, 6);
    // V stitches
    ctx.strokeStyle = "rgba(0,0,0,0.18)";
    ctx.lineWidth = 2;
    for (let y = 0; y < 256; y += 10) {
      for (let x = 0; x < 256; x += 12) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 6, y + 8);
        ctx.lineTo(x + 12, y);
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 1);
    return tex;
  }, [base, stripe]);
