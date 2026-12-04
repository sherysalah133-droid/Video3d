import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import {
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";

/**
 * IMPORTANT: In Remotion, drive ALL animation from useCurrentFrame(),
 * never from react-three-fiber's useFrame() or clocks — otherwise
 * rendered frames won't be deterministic.
 */
export const Scene3D: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();

  // Pop-in scale with a spring
  const scale = spring({ frame, fps, config: { damping: 12, mass: 0.8 } });

  // Continuous rotation
  const rotY = frame * 0.03;
  const rotX = Math.sin(frame / 40) * 0.4;

  // Slow camera dolly over the whole video
  const camZ = interpolate(frame, [0, durationInFrames], [7, 4.5], {
    easing: Easing.inOut(Easing.cubic),
  });

  // Color shift
  const hue = interpolate(frame, [0, durationInFrames], [200, 320]);

  return (
    <ThreeCanvas
      width={width}
      height={height}
      camera={{ fov: 45, position: [0, 0, camZ] }}
    >
      <CameraRig z={camZ} />
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 5, 5]} intensity={1.5} />
      <pointLight position={[-4, -2, 3]} intensity={30} color="#ff4fd8" />

      <group scale={scale} rotation={[rotX, rotY, 0]}>
        <RoundedBox args={[1.6, 1.6, 1.6]} radius={0.2} smoothness={6}>
          <meshStandardMaterial
            color={`hsl(${hue}, 80%, 55%)`}
            metalness={0.6}
            roughness={0.2}
          />
        </RoundedBox>
      </group>

      {/* Orbiting spheres */}
      {[0, 1, 2].map((i) => {
        const a = frame * 0.05 + (i * Math.PI * 2) / 3;
        return (
          <mesh key={i} position={[Math.cos(a) * 2.4, Math.sin(a * 2) * 0.5, Math.sin(a) * 2.4]} scale={scale * 0.3}>
            <sphereGeometry args={[1, 48, 48]} />
            <meshStandardMaterial color="#ffffff" metalness={0.9} roughness={0.1} />
          </mesh>
        );
      })}
    </ThreeCanvas>
  );
};

const CameraRig: React.FC<{ z: number }> = ({ z }) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(0, 0, z);
  camera.lookAt(0, 0, 0);
  return null;
};
