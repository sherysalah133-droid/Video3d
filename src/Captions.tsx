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
type Variant = "tiktok" | "cinematic";

export const Captions: React.FC<{ src: string; variant?: Variant; fontFamily?: string }> = ({
  src,
  variant = "tiktok",
  fontFamily = "Inter, Arial, sans-serif",
}) => {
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
    if (variant === "cinematic") return phrasePages(captions);
    return createTikTokStyleCaptions({
      captions,
      combineTokensWithinMilliseconds: 1200, // higher = more words per page
    }).pages;
  }, [captions, variant]);

  return (
    <AbsoluteFill>
      {pages.map((page, i) => {
        const next = pages[i + 1];
        const from = Math.round((page.startMs / 1000) * fps);
        const endMs = next ? next.startMs : page.startMs + page.durationMs;
        const duration = Math.max(1, Math.round(((endMs - page.startMs) / 1000) * fps));
        return (
          <Sequence key={i} from={from} durationInFrames={duration} layout="none">
            <CaptionPage page={page} variant={variant} fontFamily={fontFamily} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * Group words into readable phrases: a new page after ".", "!", "?" or "...",
 * and sentences longer than maxWords are split into even chunks.
 */
const phrasePages = (captions: Caption[], maxWords = 7): TikTokPage[] => {
  const sentences: Caption[][] = [[]];
  for (const c of captions) {
    sentences[sentences.length - 1].push(c);
    if (/[.!?…]$/.test(c.text.trim())) sentences.push([]);
  }
  const pages: TikTokPage[] = [];
  for (const sentence of sentences.filter((x) => x.length > 0)) {
    const chunks = Math.ceil(sentence.length / maxWords);
    const size = Math.ceil(sentence.length / chunks);
    for (let i = 0; i < sentence.length; i += size) {
      const words = sentence.slice(i, i + size);
      // trim leading space of the first word on each page
      const tokens = words.map((w, j) => ({
        text: j === 0 ? w.text.trimStart() : w.text,
        fromMs: w.startMs,
        toMs: w.endMs,
      }));
      pages.push({
        text: tokens.map((t) => t.text).join(""),
        startMs: words[0].startMs,
        durationMs: words[words.length - 1].endMs - words[0].startMs,
        tokens,
      });
    }
  }
  return pages;
};

const CaptionPage: React.FC<{ page: TikTokPage; variant: Variant; fontFamily: string }> = ({
  page,
  variant,
  fontFamily,
}) => {
  const frame = useCurrentFrame(); // relative to Sequence start
  const { fps, height, width } = useVideoConfig();
  const timeMs = page.startMs + (frame / fps) * 1000;
  const enter = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 8 });
  // Size by the shorter side so captions fit in both 16:9 and 9:16
  const base = Math.min(width, height);

  const textStyle: React.CSSProperties =
    variant === "cinematic"
      ? {
          fontWeight: 300,
          fontSize: base * 0.05,
          letterSpacing: "0.04em",
          textShadow: "0 2px 16px rgba(0,0,0,0.9), 0 0 4px rgba(0,0,0,0.8)",
          opacity: enter,
          transform: `translateY(${(1 - enter) * 12}px)`,
        }
      : {
          fontWeight: 900,
          fontSize: base * 0.065,
          WebkitTextStroke: "6px black",
          paintOrder: "stroke",
          textShadow: "0 6px 20px rgba(0,0,0,0.6)",
          transform: `scale(${0.85 + enter * 0.15}) translateY(${(1 - enter) * 30}px)`,
        };

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: height * (height > width ? 0.2 : 0.12),
      }}
    >
      <div
        style={{
          fontFamily,
          textAlign: "center",
          color: "white",
          maxWidth: width * 0.85,
          ...textStyle,
        }}
      >
        {page.tokens.map((t) => {
          const active = t.fromMs <= timeMs && t.toMs > timeMs;
          const spoken = t.fromMs <= timeMs;
          const color =
            variant === "cinematic"
              ? active
                ? "#ffd9a8"
                : spoken
                  ? "white"
                  : "rgba(255,255,255,0.45)"
              : active
                ? "#ffd93d"
                : "white";
          return (
            <span key={t.fromMs} style={{ color, whiteSpace: "pre" }}>
              {t.text}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
