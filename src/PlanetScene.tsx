import { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import {
  Easing,
  interpolate,
  random,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

/**
 * A ringed gas giant in space.
 * Everything is driven by useCurrentFrame(), and all randomness uses
 * Remotion's seeded random(), so every render is identical.
 */
export const PlanetScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const t = frame / durationInFrames; // 0 → 1 over the video

  // Portrait formats are narrow: pull the camera back so the rings still fit,
  // and aim a little below the planet so it sits in the upper part of the frame
  // (leaving room for the title).
  const portrait = height > width;
  const distanceScale = portrait ? 1.7 : 1;
  const lookAtY = portrait ? -2.2 : 0;

  // Camera: sweep in from far away, then slowly orbit around the planet
  const distance = interpolate(t, [0, 0.6, 1], [28, 14, 12.5], {
    easing: Easing.out(Easing.cubic),
  });
  const orbit = interpolate(t, [0, 1], [-0.9, 0.5]);
  const camY = interpolate(t, [0, 1], [6, 2.6], { easing: Easing.inOut(Easing.sin) });
  const camPos: [number, number, number] = [
    Math.sin(orbit) * distance * distanceScale,
    camY * distanceScale,
    Math.cos(orbit) * distance * distanceScale,
  ];

  return (
    <ThreeCanvas width={width} height={height} camera={{ fov: 40, position: camPos }}>
      <CameraRig position={camPos} lookAtY={lookAtY} />
      <color attach="background" args={["#02030a"]} />

      {/* Sun light from the side gives a dramatic day/night terminator */}
      <ambientLight intensity={0.08} />
      <directionalLight position={[12, 3, 6]} intensity={2.6} color="#fff3e0" />

      <Starfield />
      <Planet rotation={frame * 0.004} />
      <Moon frame={frame} />
    </ThreeCanvas>
  );
};

const CameraRig: React.FC<{ position: [number, number, number]; lookAtY: number }> = ({
  position,
  lookAtY,
}) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(...position);
  camera.lookAt(0, lookAtY, 0);
  return null;
};

/* ---------- Planet with banded texture, atmosphere and rings ---------- */

const Planet: React.FC<{ rotation: number }> = ({ rotation }) => {
  const bands = useMemo(() => makeBandTexture(), []);
  const ring = useMemo(() => makeRingTexture(), []);

  return (
    <group rotation={[0.25, 0, 0.35]}>
      {/* Planet body */}
      <mesh rotation={[0, rotation, 0]}>
        <sphereGeometry args={[3, 128, 128]} />
        <meshStandardMaterial map={bands} roughness={0.85} metalness={0} />
      </mesh>

      {/* Atmosphere: fresnel rim glow, brighter on the sunlit side */}
      <mesh scale={1.025}>
        <sphereGeometry args={[3, 96, 96]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          uniforms={{ uSun: { value: new THREE.Vector3(12, 3, 6).normalize() } }}
          vertexShader={atmosphereVert}
          fragmentShader={atmosphereFrag}
        />
      </mesh>

      {/* Rings */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.9, 6.6, 256, 1]} />
        <meshBasicMaterial
          map={ring}
          color="#bfa88c"
          opacity={0.85}
          transparent
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

const atmosphereVert = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vWorldNormal;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const atmosphereFrag = /* glsl */ `
  uniform vec3 uSun;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vWorldNormal;
  void main() {
    float rim = pow(1.0 - max(dot(vNormal, vView), 0.0), 3.0);
    float lit = smoothstep(-0.3, 0.6, dot(vWorldNormal, uSun));
    vec3 col = vec3(1.0, 0.72, 0.45);
    gl_FragColor = vec4(col * rim * lit * 1.4, 1.0);
  }
`;

const makeBandTexture = () => {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const palette = ["#c98e5a", "#e8c39a", "#a8673f", "#f2dcc0", "#8c5132", "#d9a676"];
  let y = 0;
  let i = 0;
  while (y < c.height) {
    const h = 4 + random(`band-h-${i}`) * 22;
    ctx.fillStyle = palette[Math.floor(random(`band-c-${i}`) * palette.length)];
    ctx.globalAlpha = 0.6 + random(`band-a-${i}`) * 0.4;
    ctx.fillRect(0, y, c.width, h);
    y += h;
    i++;
  }
  // Soften the bands
  ctx.globalAlpha = 1;
  ctx.filter = "blur(4px)";
  ctx.drawImage(c, 0, 0);
  // A big storm spot
  ctx.filter = "blur(2px)";
  ctx.fillStyle = "#b5532e";
  ctx.beginPath();
  ctx.ellipse(640, 320, 60, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

/** Ring texture: ringGeometry UVs map u across the ring radius. */
const makeRingTexture = () => {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(c.width, c.height);
  // Smooth radial alpha profile: layered sine bands + a Cassini-style gap
  const N = 512;
  const profile: number[] = [];
  for (let r = 0; r < N; r++) {
    const x = r / N;
    let a =
      0.4 +
      0.12 * Math.sin(x * 31 + random("ring-p1") * 6) +
      0.09 * Math.sin(x * 89 + random("ring-p2") * 6) +
      0.06 * Math.sin(x * 211 + random("ring-p3") * 6) +
      0.2 * Math.sin(x * 7.3) +
      (x > 0.63 && x < 0.85 ? 0.15 : 0); // dense outer band
    a *= Math.min(1, x / 0.08) * Math.min(1, (1 - x) / 0.06); // soft edges
    if (x > 0.58 && x < 0.63) a *= 0.08; // the gap
    profile.push(Math.max(0, Math.min(1, a)));
  }
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      // distance from centre → 0..1 across the texture
      const d = Math.hypot(x - 512, y - 512) / 512;
      const r = Math.min(N - 1, Math.floor(((d - 0.59) / 0.41) * N));
      const a = r < 0 || d > 1 ? 0 : profile[r];
      const idx = (y * c.width + x) * 4;
      img.data[idx] = 255;
      img.data[idx + 1] = 255;
      img.data[idx + 2] = 255;
      img.data[idx + 3] = a * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
};

/* ---------- Moon ---------- */

const Moon: React.FC<{ frame: number }> = ({ frame }) => {
  const a = 2.2 + frame * 0.012;
  return (
    <mesh position={[Math.cos(a) * 9, Math.sin(a) * 1.2, Math.sin(a) * 9]}>
      <sphereGeometry args={[0.45, 64, 64]} />
      <meshStandardMaterial color="#b9b6b0" roughness={1} />
    </mesh>
  );
};

/* ---------- Starfield (seeded, deterministic) ---------- */

const Starfield: React.FC = () => {
  const geometry = useMemo(() => {
    const count = 4000;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Random point on a big sphere shell
      const u = random(`s-u-${i}`) * 2 - 1;
      const th = random(`s-t-${i}`) * Math.PI * 2;
      const r = 80 + random(`s-r-${i}`) * 40;
      const s = Math.sqrt(1 - u * u);
      positions.set([r * s * Math.cos(th), r * u, r * s * Math.sin(th)], i * 3);
      const b = 0.5 + random(`s-b-${i}`) * 0.5;
      const warm = random(`s-w-${i}`) > 0.8;
      colors.set(warm ? [b, b * 0.85, b * 0.7] : [b * 0.85, b * 0.9, b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return g;
  }, []);

  return (
    <points geometry={geometry}>
      <pointsMaterial size={0.35} vertexColors sizeAttenuation depthWrite={false} />
    </points>
  );
};
