import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from "remotion";

/**
 * Out-of-focus living room behind the table, drawn in HTML/CSS like a shallow
 * depth-of-field photo: a blurred Christmas tree full of bokeh lights, a frosty
 * window and warm string lights. `panX` shifts it slightly for parallax.
 */
const TREE_LIGHTS = 70;
const STRING_LIGHTS = 26;
const COLORS = ["#ffd36b", "#ffb347", "#4fe3c1", "#7dff8a", "#ff5a5a", "#ffe9a8"];

export const CozyBackground: React.FC<{ panX: number }> = ({ panX }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const unit = Math.min(width, height) / 1080;
  const portrait = height > width;

  // Tree sits on the left (landscape) or upper left (portrait)
  const treeX = width * (portrait ? 0.22 : 0.16);
  const treeTop = height * (portrait ? 0.1 : 0.04);
  const treeBottom = height * (portrait ? 0.5 : 0.62);
  const treeHalfWidth = (treeBottom - treeTop) * 0.42;

  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(ellipse at 60% 35%, #5a2c17 0%, #3a1a0d 45%, #1c0c06 100%)",
        overflow: "hidden",
      }}
    >
      <AbsoluteFill style={{ translate: `${panX * 60 * unit}px 0px` }}>
        {/* Frosty night window, top right */}
        <div
          style={{
            position: "absolute",
            left: width * (portrait ? 0.55 : 0.6),
            top: height * 0.02,
            width: width * (portrait ? 0.38 : 0.26),
            height: height * (portrait ? 0.26 : 0.42),
            background: "linear-gradient(180deg, #1c3a6b 0%, #2c5c8f 70%, #b9d4f0 100%)",
            borderRadius: 12 * unit,
            filter: `blur(${18 * unit}px)`,
            opacity: 0.6,
          }}
        />

        {/* Tree silhouette: a soft dark-green cone */}
        <div
          style={{
            position: "absolute",
            left: treeX - treeHalfWidth,
            top: treeTop,
            width: treeHalfWidth * 2,
            height: treeBottom - treeTop,
            background: "linear-gradient(180deg, #1d4d2a 0%, #0f3019 100%)",
            clipPath: "polygon(50% 0%, 100% 100%, 0% 100%)",
            filter: `blur(${22 * unit}px)`,
            opacity: 0.95,
          }}
        />
        {/* Warm glow around the tree */}
        <div
          style={{
            position: "absolute",
            left: treeX - treeHalfWidth * 1.4,
            top: treeTop,
            width: treeHalfWidth * 2.8,
            height: treeBottom - treeTop,
            background: "radial-gradient(ellipse at 50% 60%, rgba(255,170,80,0.28), rgba(0,0,0,0) 65%)",
          }}
        />

        {/* Bokeh lights on the tree, twinkling with the frame */}
        {Array.from({ length: TREE_LIGHTS }).map((_, i) => {
          const v = random(`tree-v-${i}`); // 0 top .. 1 bottom
          const u = random(`tree-u-${i}`) * 2 - 1; // left .. right
          const y = treeTop + (treeBottom - treeTop) * (0.08 + v * 0.9);
          const x = treeX + u * treeHalfWidth * (0.08 + v * 0.92) * 0.9;
          const size = (22 + random(`tree-s-${i}`) * 30) * unit;
          const color = COLORS[Math.floor(random(`tree-c-${i}`) * COLORS.length)];
          const twinkle = 0.65 + 0.35 * Math.sin(frame * 0.12 + random(`tree-p-${i}`) * 6.28);
          return <Bokeh key={i} x={x} y={y} size={size} color={color} opacity={twinkle} unit={unit} />;
        })}

        {/* Garland of warm string lights across the back wall */}
        {Array.from({ length: STRING_LIGHTS }).map((_, i) => {
          const k = i / (STRING_LIGHTS - 1);
          const x = width * (0.3 + k * 0.75);
          const y = height * (portrait ? 0.3 : 0.48) + Math.sin(k * Math.PI * 2.5) * height * 0.035;
          const twinkle = 0.55 + 0.45 * Math.sin(frame * 0.09 + i * 1.7);
          return (
            <Bokeh
              key={i}
              x={x}
              y={y}
              size={(26 + random(`str-s-${i}`) * 16) * unit}
              color={i % 3 === 0 ? "#ffcf7a" : "#ffe4b0"}
              opacity={twinkle * 0.8}
              unit={unit}
            />
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Bokeh: React.FC<{
  x: number;
  y: number;
  size: number;
  color: string;
  opacity: number;
  unit: number;
}> = ({ x, y, size, color, opacity, unit }) => (
  <div
    style={{
      position: "absolute",
      left: x - size / 2,
      top: y - size / 2,
      width: size,
      height: size,
      borderRadius: "50%",
      background: `radial-gradient(circle, ${color} 0%, ${color} 55%, rgba(0,0,0,0) 72%)`,
      boxShadow: `0 0 ${size * 0.8}px ${color}`,
      filter: `blur(${3 * unit}px)`,
      opacity,
      mixBlendMode: "screen",
    }}
  />
);
