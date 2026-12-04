import { Composition } from "remotion";
import { MyVideo } from "./MyVideo";
import { PlanetVideo, PLANET_DURATION } from "./PlanetVideo";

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
    </>
  );
};
