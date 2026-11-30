import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { BLUE, CLAMP, EASE, INK, MUTED, ORANGE_TEXT, StarIcon, fontFamily } from "../ui";

const CHIPS = [
  { label: "#writing", x: 170, y: 150, delay: 10 },
  { label: "#code-review", x: 930, y: 130, delay: 16 },
  { label: "#research", x: 120, y: 540, delay: 22 },
  { label: "#marketing", x: 960, y: 560, delay: 28 },
];

export const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ fontFamily, alignItems: "center", justifyContent: "center" }}>
      {CHIPS.map((chip) => (
        <div
          key={chip.label}
          style={{
            position: "absolute",
            left: chip.x,
            top: chip.y,
            padding: "10px 18px",
            borderRadius: 999,
            background: "white",
            border: "1px solid #e5e7eb",
            boxShadow: "0 10px 30px -14px rgba(17,24,39,0.3)",
            fontSize: 22,
            fontWeight: 600,
            color: BLUE,
            display: "flex",
            alignItems: "center",
            gap: 8,
            opacity: interpolate(frame, [chip.delay, chip.delay + 12], [0, 1], CLAMP),
            scale: interpolate(frame, [chip.delay, chip.delay + 16], [0.6, 1], { ...CLAMP, easing: EASE }),
            translate: `0px ${Math.sin((frame + chip.delay * 7) / 18) * 6}px`,
          }}
        >
          {chip.label}
          <StarIcon filled size={18} />
        </div>
      ))}

      <Img
        src={staticFile("logo.png")}
        style={{
          width: 360,
          opacity: interpolate(frame, [0, 0.3 * fps], [0, 1], CLAMP),
          scale: interpolate(frame, [0, 0.6 * fps], [0.7, 1], { ...CLAMP, easing: EASE }),
        }}
      />
      <div
        style={{
          marginTop: 40,
          fontSize: 72,
          fontWeight: 800,
          letterSpacing: "-0.03em",
          color: INK,
          textAlign: "center",
          lineHeight: 1.05,
          opacity: interpolate(frame, [0.35 * fps, 0.7 * fps], [0, 1], CLAMP),
          translate: `0px ${interpolate(frame, [0.35 * fps, 0.9 * fps], [24, 0], { ...CLAMP, easing: EASE })}px`,
        }}
      >
        Find the prompt <span style={ORANGE_TEXT}>that gets it right</span>
      </div>
      <div
        style={{
          marginTop: 18,
          fontSize: 30,
          fontWeight: 500,
          color: MUTED,
          opacity: interpolate(frame, [0.6 * fps, 1 * fps], [0, 1], CLAMP),
        }}
      >
        A quick look at what you can do here
      </div>
    </AbsoluteFill>
  );
};
