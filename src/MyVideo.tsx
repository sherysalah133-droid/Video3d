import { AbsoluteFill, Audio, staticFile } from "remotion";
import { Scene3D } from "./Scene3D";
import { Captions } from "./Captions";

export const MyVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b0b1a" }}>
      {/* Layer 1: Three.js scene */}
      <Scene3D />
      {/* Layer 2: captions on top */}
      <Captions src="captions.json" />
      {/* Audio: replace public/audio.mp3 with your voice-over / music */}
      <Audio src={staticFile("audio.mp3")} volume={0.8} />
    </AbsoluteFill>
  );
};
