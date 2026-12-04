import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { Easing, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";

// ---- Shared timing (also used by PulseVideo for the soundtrack) ----
export const PULSE_FPS = 30;
// Narration (public/pulse-voiceover.mp3) starts at VOICE_START and the title
// lands on the word "PULSE"; the video holds ~2.6 s after the last word.
export const PULSE_VOICE_START_S = 0.6;
export const PULSE_VOICE_END_S = 9.92; // end of the last word, relative to the voice file
export const PULSE_TITLE_WORD_S = 9.08; // "PULSE" is spoken here, relative to the voice file
export const PULSE_DURATION = Math.ceil((PULSE_VOICE_START_S + PULSE_VOICE_END_S + 2.6) * PULSE_FPS);
export const FIRST_PULSE_S = 0.5; // first shockwave
export const PULSE_INTERVAL_S = 1; // one shockwave per second
/** Last shockwave fires 1.5 s before the end, then the field settles. */
export const lastPulseS = (durationS: number) => durationS - 1.5;

// ---- Field layout ----
const GRID = 56; // pillars per side
const SPACING = 0.5;
const COUNT = GRID * GRID;
const WAVE_SPEED = 6.5; // units per second
const WAVE_WIDTH = 0.9;

const LOW = new THREE.Color("#140c3a");
const MID = new THREE.Color("#00d9ff");
const HIGH = new THREE.Color("#ff3cac");

/**
 * Height of a pillar at distance `d` from the centre at time `t` (seconds).
 * Sum of expanding gaussian rings, one per pulse, fading as they travel.
 */
const heightAt = (d: number, t: number, idle: number, lastPulse: number) => {
  let h = 0.12 + idle * 0.18;
  for (let p = FIRST_PULSE_S; p <= lastPulse + 1e-6; p += PULSE_INTERVAL_S) {
    const age = t - p;
    if (age < 0) break;
    const front = age * WAVE_SPEED;
    const ring = Math.exp(-((d - front) ** 2) / (2 * WAVE_WIDTH ** 2));
    h += 3.2 * ring * Math.exp(-age * 0.55);
  }
  return h;
};

export const PulseScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const lastPulse = lastPulseS(durationInFrames / fps);

  // Camera: start low between the pillars, crane up into a high orbit.
  const portrait = height > width;
  const far = portrait ? 1.6 : 1;
  const craneProgress = interpolate(frame, [0, durationInFrames], [0, 1], {
    easing: Easing.bezier(0.45, 0, 0.2, 1),
  });
  const angle = interpolate(frame, [0, durationInFrames], [0.15, 1.1]);
  const radius = interpolate(craneProgress, [0, 1], [13, 15]) * far;
  const camY = interpolate(craneProgress, [0, 1], [1.4, 12]) * far;
  const camPos: [number, number, number] = [
    Math.sin(angle) * radius,
    camY,
    Math.cos(angle) * radius,
  ];
  const lookY = interpolate(craneProgress, [0, 1], [1.2, -1]);

  // The core light flashes on every pulse
  const sincePulse = t < FIRST_PULSE_S || t > lastPulse + 0.9
    ? 99
    : (t - FIRST_PULSE_S) % PULSE_INTERVAL_S;
  const flash = Math.exp(-sincePulse * 6);

  return (
    <ThreeCanvas width={width} height={height} camera={{ fov: 45, position: camPos }}>
      <CameraRig position={camPos} lookY={lookY} />
      <color attach="background" args={["#05030f"]} />
      <fog attach="fog" args={["#05030f", 12 * far, 30 * far]} />

      <ambientLight intensity={0.25} />
      <directionalLight position={[4, 10, 6]} intensity={1.2} color="#b7c6ff" />
      <pointLight position={[0, 3, 0]} intensity={40 + flash * 260} distance={30} color="#ff7ad9" />

      <PillarField t={t} lastPulse={lastPulse} />

      {/* Glowing core at the centre */}
      <mesh position={[0, 0.6, 0]} scale={0.35 + flash * 0.25}>
        <sphereGeometry args={[1, 48, 48]} />
        <meshBasicMaterial color={new THREE.Color("#ffd1f0").multiplyScalar(1 + flash * 2)} toneMapped={false} />
      </mesh>
    </ThreeCanvas>
  );
};

const CameraRig: React.FC<{ position: [number, number, number]; lookY: number }> = ({
  position,
  lookY,
}) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(...position);
  camera.lookAt(0, lookY, 0);
  return null;
};

/** 3,136 pillars drawn as one InstancedMesh, updated every frame from `t`. */
const PillarField: React.FC<{ t: number; lastPulse: number }> = ({ t, lastPulse }) => {
  const ref = useRef<THREE.InstancedMesh>(null);

  // Static per-pillar data: position, distance from centre, seeded idle variation
  const pillars = useMemo(() => {
    const list: { x: number; z: number; d: number; idle: number }[] = [];
    const half = ((GRID - 1) * SPACING) / 2;
    for (let i = 0; i < GRID; i++) {
      for (let j = 0; j < GRID; j++) {
        const x = i * SPACING - half;
        const z = j * SPACING - half;
        list.push({ x, z, d: Math.hypot(x, z), idle: random(`pillar-${i}-${j}`) });
      }
    }
    return list;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    pillars.forEach((p, i) => {
      // Gentle idle breathing so the field is never fully still
      const idle = p.idle * (0.6 + 0.4 * Math.sin(t * 1.3 + p.idle * 6.28));
      const h = heightAt(p.d, t, idle, lastPulse);
      dummy.position.set(p.x, h / 2, p.z);
      dummy.scale.set(1, h, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      const k = Math.min(1, (h - 0.12) / 2.4); // 0 = resting, 1 = wave crest
      if (k < 0.5) color.copy(LOW).lerp(MID, k * 2);
      else color.copy(MID).lerp(HIGH, (k - 0.5) * 2);
      color.multiplyScalar(0.6 + k * 1.6); // crests glow brighter
      mesh.setColorAt(i, color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [t, lastPulse, pillars, dummy, color]);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, COUNT]}>
      <boxGeometry args={[SPACING * 0.78, 1, SPACING * 0.78]} />
      <meshStandardMaterial roughness={0.35} metalness={0.3} toneMapped={false} />
    </instancedMesh>
  );
};
