import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { PlanetScene } from "./PlanetScene";

export const PlanetVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames, height, width } = useVideoConfig();
  // Size text by the shorter side so the title fits in both 16:9 and 9:16
  const base = Math.min(width, height);
  const portrait = height > width;

  // Title fades in after the camera sweep, fades out at the end
  const titleOpacity = interpolate(
    frame,
    [90, 130, durationInFrames - 30, durationInFrames - 5],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const titleY = interpolate(frame, [90, 130], [20, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  // Fade in from black
  const fade = interpolate(frame, [0, 20], [1, 0], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      <PlanetScene />

      {/* Bottom gradient so the title stays readable over the rings */}
      <AbsoluteFill
        style={{
          background: "linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0) 35%)",
          opacity: titleOpacity,
        }}
      />
      <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: height * (portrait ? 0.16 : 0.1) }}>
        <div
          style={{
            opacity: titleOpacity,
            transform: `translateY(${titleY}px)`,
            textAlign: "center",
            color: "white",
            fontFamily: "Inter, Arial, sans-serif",
          }}
        >
          <div style={{ fontSize: base * (portrait ? 0.052 : 0.075),
              fontWeight: 200,
              letterSpacing: portrait ? "0.28em" : "0.35em",
              whiteSpace: "nowrap",
              marginRight: portrait ? "-0.28em" : "-0.35em" }}>
            BEYOND THE RINGS
          </div>
          <div style={{ fontSize: base * (portrait ? 0.02 : 0.022), letterSpacing: "0.5em", whiteSpace: "nowrap", opacity: 0.6, marginTop: 12 }}>
            A THREE.JS × REMOTION FILM
          </div>
        </div>
      </AbsoluteFill>

      <AbsoluteFill style={{ backgroundColor: "black", opacity: fade }} />
      <Audio src={staticFile("audio.mp3")} volume={0.7} />
    </AbsoluteFill>
  );
};
