import { AbsoluteFill, Easing, Interactive, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { loadFont } from "@remotion/fonts";
import { PULSE_TITLE_WORD_S, PULSE_VOICE_START_S, PulseScene } from "./PulseScene";
import { Captions } from "./Captions";

// The title appears exactly when the narrator says "PULSE".
const TITLE_S = PULSE_VOICE_START_S + PULSE_TITLE_WORD_S;

// Unbounded (SIL Open Font License), bundled in public/fonts so rendering
// works offline. It is a variable font: one file covers weights 200–900.
const fontFamily = "Unbounded";
loadFont({ family: fontFamily, url: staticFile("fonts/Unbounded.woff2"), weight: "200 900" });

export const PulseVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const portrait = height > width;
  // Scale type with the composition width (guide: 84px headline at 1080px wide)
  const unit = Math.min(width, height) / 1080;

  return (
    <AbsoluteFill style={{ backgroundColor: "#05030f" }}>
      <PulseScene />

      {/* Soft vignette keeps the eye on the centre */}
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,0.65) 100%)",
        }}
      />

      <AbsoluteFill
        style={{
          // Title sits in the upper part of the frame, clear of the glowing core
          justifyContent: "flex-start",
          alignItems: "center",
          paddingTop: height * (portrait ? 0.12 : 0.09),
        }}
      >
        <Interactive.Div
          name="Title"
          style={{
            fontFamily,
            fontWeight: 800,
            fontSize: 190 * unit,
            letterSpacing: "0.18em",
            marginRight: "-0.18em",
            color: "white",
            textShadow: "0 0 30px rgba(255,60,172,0.85), 0 0 80px rgba(0,217,255,0.5)",
            opacity: interpolate(frame, [TITLE_S * fps, (TITLE_S + 0.35) * fps], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
            scale: interpolate(frame, [TITLE_S * fps, (TITLE_S + 0.8) * fps], [1.6, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
              output: "perceptual-scale",
            }),
          }}
        >
          PULSE
        </Interactive.Div>
        <Interactive.Div
          name="Subtitle"
          style={{
            fontFamily,
            fontWeight: 300,
            fontSize: 44 * unit,
            letterSpacing: "0.5em",
            marginRight: "-0.5em",
            color: "rgba(255,255,255,0.8)",
            marginTop: 10 * unit,
            opacity: interpolate(frame, [(TITLE_S + 0.7) * fps, (TITLE_S + 1.4) * fps], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
            translate: interpolate(frame, [(TITLE_S + 0.7) * fps, (TITLE_S + 1.4) * fps], ["0px 24px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
          }}
        >
          FEEL THE WAVE
        </Interactive.Div>
      </AbsoluteFill>

      {/* Fade in from black, fade out at the end */}
      <AbsoluteFill
        style={{
          backgroundColor: "black",
          pointerEvents: "none",
          opacity: interpolate(frame, [0, 0.4 * fps, durationInFrames - 0.6 * fps, durationInFrames], [1, 0, 0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      />

      {/* Narration (ElevenLabs, voice "Revenant") + word-by-word captions */}
      <Sequence from={Math.round(PULSE_VOICE_START_S * fps)} name="Voice-over">
        <Captions src="pulse-captions.json" variant="cinematic" fontFamily={fontFamily} />
        <Audio src={staticFile("pulse-voiceover.mp3")} />
      </Sequence>

      {/* Bass thump on every shockwave, kept under the voice */}
      <Audio src={staticFile("pulse-bass.mp3")} volume={0.7} />
    </AbsoluteFill>
  );
};
