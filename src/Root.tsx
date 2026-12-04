import { Composition } from "remotion";
import { MyVideo } from "./MyVideo";
import { PlanetVideo, PLANET_DURATION } from "./PlanetVideo";
import { PulseVideo } from "./PulseVideo";
import { PULSE_DURATION, PULSE_FPS } from "./PulseScene";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* Landscape 1080p */}
      <Composition
        id="MyVideo"
        component={MyVideo}
        durationInFrames={300}
        fps={30}
        width={1920}
        height={1080}
      />
      {/* Vertical (Reels / Shorts / TikTok) */}
      <Composition
        id="MyVideoVertical"
        component={MyVideo}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
      />
      {/* Space scene: ringed planet */}
      <Composition
        id="Planet"
        component={PlanetVideo}
        durationInFrames={PLANET_DURATION}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="PlanetVertical"
        component={PlanetVideo}
        durationInFrames={PLANET_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      {/* Neon pillar field with shockwaves */}
      <Composition
        id="Pulse"
        component={PulseVideo}
        durationInFrames={PULSE_DURATION}
        fps={PULSE_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="PulseVertical"
        component={PulseVideo}
        durationInFrames={PULSE_DURATION}
        fps={PULSE_FPS}
        width={1080}
        height={1920}
      />
    </>
  );
};
