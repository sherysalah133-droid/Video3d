import { AbsoluteFill, Easing, Interactive, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { loadFont } from "@remotion/fonts";
import { CozyBackground } from "./CozyBackground";
import { GingerbreadScene, smoothedCookie } from "./GingerbreadScene";

// Lilita One (SIL Open Font License), bundled so rendering works offline.
const fontFamily = "Lilita One";
loadFont({ family: fontFamily, url: staticFile("fonts/LilitaOne.woff2") });

export const GingerbreadVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const unit = Math.min(width, height) / 1080;
  const portrait = height > width;
  const panX = -smoothedCookie(frame / fps).x / 4;

  return (
    <AbsoluteFill style={{ backgroundColor: "#1c0c06" }}>
      <CozyBackground panX={panX} />
      <GingerbreadScene />

      {/* Warm vignette */}
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(30,8,0,0.55) 100%)",
        }}
      />

      <AbsoluteFill
        style={{
          justifyContent: "flex-start",
          alignItems: "center",
          paddingTop: height * (portrait ? 0.1 : 0.07),
        }}
      >
        <Interactive.Div
          name="Title"
          style={{
            fontFamily,
            fontSize: 150 * unit,
            lineHeight: 1,
            textAlign: "center",
            color: "#fff6e6",
            WebkitTextStroke: `${10 * unit}px #5a2a0e`,
            paintOrder: "stroke",
            textShadow: `0 ${10 * unit}px 0 #3a1806, 0 ${18 * unit}px ${30 * unit}px rgba(0,0,0,0.45)`,
            maxWidth: width * 0.86,
            opacity: interpolate(frame, [5 * fps, 5.25 * fps], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            scale: interpolate(frame, [5 * fps, 5.7 * fps], [0.4, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.spring({ damping: 9, stiffness: 160 }),
              output: "perceptual-scale",
            }),
            rotate: interpolate(frame, [5 * fps, 5.7 * fps], ["-8deg", "-3deg"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.spring({ damping: 9, stiffness: 160 }),
            }),
          }}
        >
          Catch me if you can!
        </Interactive.Div>
      </AbsoluteFill>

      {/* Fade in / out */}
      <AbsoluteFill
        style={{
          backgroundColor: "black",
          pointerEvents: "none",
          opacity: interpolate(frame, [0, 0.35 * fps, 7.0 * fps, 7.5 * fps], [1, 0, 0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      />

      {/* Footsteps, swipes, hop boing and sleigh-bell music, generated to match the timeline */}
      <Audio src={staticFile("gingerbread-sfx.mp3")} />
    </AbsoluteFill>
  );
};
