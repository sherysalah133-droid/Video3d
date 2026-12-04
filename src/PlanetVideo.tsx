import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { PlanetScene } from "./PlanetScene";
import { Captions } from "./Captions";

// Timeline (30 fps)
export const PLANET_FPS = 30;
export const VOICE_START = 30; // voice-over starts after 1 s of fade-in
const VOICE_FRAMES = Math.ceil(11.6 * PLANET_FPS); // narration length
const TITLE_START = VOICE_START + VOICE_FRAMES + 6; // title after the last word
export const PLANET_DURATION = TITLE_START + 4 * PLANET_FPS; // hold the title ~4 s

export const PlanetVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames, height, width } = useVideoConfig();
  // Size text by the shorter side so the title fits in both 16:9 and 9:16
  const base = Math.min(width, height);
  const portrait = height > width;

  // Title fades in after the narration, fades out at the end
  const titleOpacity = interpolate(
    frame,
    [TITLE_START, TITLE_START + 40, durationInFrames - 30, durationInFrames - 5],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const titleY = interpolate(frame, [TITLE_START, TITLE_START + 40], [20, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  // Darken the bottom while captions or the title are on screen
  const gradientOpacity = interpolate(
    frame,
    [VOICE_START - 15, VOICE_START, durationInFrames - 30, durationInFrames - 5],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  // Fade in from black
  const fade = interpolate(frame, [0, 20], [1, 0], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      <PlanetScene />

      {/* Bottom gradient so captions and title stay readable over the rings */}
      <AbsoluteFill
        style={{
          background: "linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0) 35%)",
          opacity: gradientOpacity,
        }}
      />

      {/* Voice-over + word-by-word captions, both starting at VOICE_START */}
      <Sequence from={VOICE_START}>
        <Captions src="planet-captions.json" variant="cinematic" />
        <Audio src={staticFile("voiceover.mp3")} />
      </Sequence>

      <AbsoluteFill
        style={{
          justifyContent: "flex-end",
          alignItems: "center",
          paddingBottom: height * (portrait ? 0.16 : 0.1),
        }}
      >
        <div
          style={{
            opacity: titleOpacity,
            transform: `translateY(${titleY}px)`,
            textAlign: "center",
            color: "white",
            fontFamily: "Inter, Arial, sans-serif",
          }}
        >
          <div
            style={{
              fontSize: base * (portrait ? 0.052 : 0.075),
              fontWeight: 200,
              letterSpacing: portrait ? "0.28em" : "0.35em",
              whiteSpace: "nowrap",
              marginRight: portrait ? "-0.28em" : "-0.35em",
            }}
          >
            BEYOND THE RINGS
          </div>
          <div
            style={{
              fontSize: base * (portrait ? 0.02 : 0.022),
              letterSpacing: "0.5em",
              whiteSpace: "nowrap",
              opacity: 0.6,
              marginTop: 12,
            }}
          >
            A THREE.JS × REMOTION FILM
          </div>
        </div>
      </AbsoluteFill>

      <AbsoluteFill style={{ backgroundColor: "black", opacity: fade }} />

      {/* Quiet ambient music bed under the narration */}
      <Audio src={staticFile("space-ambience.mp3")} volume={0.9} />
    </AbsoluteFill>
  );
};
