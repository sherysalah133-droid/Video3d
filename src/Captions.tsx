import { useEffect, useMemo, useState } from "react";
import {
  AbsoluteFill,
  Sequence,
  continueRender,
  delayRender,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  spring,
} from "remotion";
import {
  createTikTokStyleCaptions,
  type Caption,
  type TikTokPage,
} from "@remotion/captions";

/**
 * Captions format (public/captions.json) — Remotion's standard Caption type:
 * [{ "text": " Hello", "startMs": 0, "endMs": 400, "timestampMs": 200, "confidence": 1 }, ...]
 * Note the leading space on each word. You can generate this automatically
 * from audio with @remotion/install-whisper-cpp or @remotion/openai-whisper.
 */
export const Captions: React.FC<{ src: string }> = ({ src }) => {
  const [captions, setCaptions] = useState<Caption[] | null>(null);
  const [handle] = useState(() => delayRender("Loading captions"));
  const { fps } = useVideoConfig();

  useEffect(() => {
    fetch(staticFile(src))
      .then((r) => r.json())
      .then((data: Caption[]) => {
        setCaptions(data);
        continueRender(handle);
      })
      .catch((e) => {
        console.error(e);
        continueRender(handle);
      });
  }, [src, handle]);

  const pages = useMemo(() => {
    if (!captions) return [];
    return createTikTokStyleCaptions({
      captions,
      combineTokensWithinMilliseconds: 1200, // higher = more words per page
    }).pages;
  }, [captions]);

  return (
    <AbsoluteFill>
      {pages.map((page, i) => {
        const next = pages[i + 1];
        const from = Math.round((page.startMs / 1000) * fps);
        const endMs = next ? next.startMs : page.startMs + page.durationMs;
        const duration = Math.max(1, Math.round(((endMs - page.startMs) / 1000) * fps));
        return (
          <Sequence key={i} from={from} durationInFrames={duration} layout="none">
            <CaptionPage page={page} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

const CaptionPage: React.FC<{ page: TikTokPage }> = ({ page }) => {
  const frame = useCurrentFrame(); // relative to Sequence start
  const { fps, height } = useVideoConfig();
  const timeMs = page.startMs + (frame / fps) * 1000;
  const enter = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 8 });

  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: height * 0.12 }}>
      <div
        style={{
          fontFamily: "Inter, Arial, sans-serif",
          fontWeight: 900,
          fontSize: height * 0.065,
          textAlign: "center",
          whiteSpace: "pre",
          color: "white",
          WebkitTextStroke: "6px black",
          paintOrder: "stroke",
          transform: `scale(${0.85 + enter * 0.15}) translateY(${(1 - enter) * 30}px)`,
          textShadow: "0 6px 20px rgba(0,0,0,0.6)",
        }}
      >
        {page.tokens.map((t) => {
          const active = t.fromMs <= timeMs && t.toMs > timeMs;
          return (
            <span key={t.fromMs} style={{ color: active ? "#ffd93d" : "white" }}>
              {t.text}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
