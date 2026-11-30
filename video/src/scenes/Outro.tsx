import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { CLAMP, EASE, INK, MUTED, ORANGE_TEXT, fontFamily } from "../ui";

export const Outro: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ fontFamily, alignItems: "center", justifyContent: "center" }}>
      <Img
        src={staticFile("logo.png")}
        style={{
          width: 260,
          opacity: interpolate(frame, [0, 10], [0, 1], CLAMP),
          scale: interpolate(frame, [0, 18], [0.8, 1], { ...CLAMP, easing: EASE }),
        }}
      />
      <div
        style={{
          marginTop: 36,
          fontSize: 76,
          fontWeight: 800,
          letterSpacing: "-0.03em",
          color: INK,
          opacity: interpolate(frame, [8, 20], [0, 1], CLAMP),
          translate: `0px ${interpolate(frame, [8, 26], [24, 0], { ...CLAMP, easing: EASE })}px`,
        }}
      >
        Ready? <span style={ORANGE_TEXT}>Let&apos;s look around.</span>
      </div>
      <div
        style={{
          marginTop: 16,
          fontSize: 30,
          fontWeight: 500,
          color: MUTED,
          opacity: interpolate(frame, [18, 30], [0, 1], CLAMP),
        }}
      >
        Close this window for a quick tour of the page
      </div>
    </AbsoluteFill>
  );
};
