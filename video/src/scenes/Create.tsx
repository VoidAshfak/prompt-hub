import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CLAMP, Cursor, DeckIcon, EASE, Headline, INK, MUTED, Ripple, fontFamily, pressAt } from "../ui";

const PLUS = { x: 640, y: 290 };
const CLICK_AT = 26;
const HOVER_AT = 62;

const OPTIONS = [
  {
    title: "Single prompt",
    text: "One prompt to share with everyone.",
    tile: "linear-gradient(135deg, #fbbf24, #f97316)",
    icon: (
      <svg viewBox="0 0 24 24" width={30} height={30} fill="none" stroke="white" strokeWidth={2} strokeLinecap="round">
        <rect x="5" y="3" width="14" height="18" rx="2.5" />
        <path d="M9 8h6M9 12h6M9 16h3" />
      </svg>
    ),
  },
  {
    title: "Collection",
    text: "Workflow steps or versions to compare.",
    tile: "linear-gradient(135deg, #38bdf8, #2563eb)",
    icon: <DeckIcon size={30} color="white" />,
  },
];

export const Create: React.FC = () => {
  const frame = useCurrentFrame();
  const open = interpolate(frame, [CLICK_AT + 2, CLICK_AT + 14], [0, 1], { ...CLAMP, easing: EASE });
  const hover = interpolate(frame, [HOVER_AT, HOVER_AT + 6], [0, 1], CLAMP);

  const cursorX = interpolate(frame, [0, CLICK_AT - 4, CLICK_AT + 12, HOVER_AT], [1000, PLUS.x, PLUS.x, 560], {
    ...CLAMP,
    easing: EASE,
  });
  const cursorY = interpolate(frame, [0, CLICK_AT - 4, CLICK_AT + 12, HOVER_AT], [680, PLUS.y, PLUS.y, 548], {
    ...CLAMP,
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ fontFamily }}>
      <Headline sub="Start from the + button, anywhere">Share your own</Headline>

      <div
        style={{
          position: "absolute",
          left: PLUS.x - 36,
          top: PLUS.y - 36,
          width: 72,
          height: 72,
          borderRadius: 72,
          background: open > 0.5 ? "white" : INK,
          border: `3px solid ${INK}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          scale: 1 - pressAt(frame, CLICK_AT) * 0.12,
          boxShadow: "0 14px 30px -14px rgba(17,24,39,0.5)",
        }}
      >
        <svg
          viewBox="0 0 24 24"
          width={34}
          height={34}
          fill="none"
          stroke={open > 0.5 ? INK : "white"}
          strokeWidth={2.6}
          strokeLinecap="round"
          style={{ rotate: `${open * 45}deg` }}
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
      </div>

      <div
        style={{
          position: "absolute",
          left: PLUS.x - 260,
          top: PLUS.y + 56,
          width: 520,
          padding: 14,
          borderRadius: 26,
          background: "white",
          border: "1px solid #f3f4f6",
          boxShadow: "0 30px 60px -24px rgba(17,24,39,0.35)",
          opacity: open,
          scale: 0.94 + open * 0.06,
          translate: `0px ${(1 - open) * -12}px`,
          transformOrigin: "top center",
        }}
      >
        {OPTIONS.map((option, i) => (
          <div
            key={option.title}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              padding: 16,
              borderRadius: 18,
              background: i === 1 ? `rgba(243,244,246,${hover})` : "transparent",
            }}
          >
            <div
              style={{
                width: 58,
                height: 58,
                borderRadius: 16,
                background: option.tile,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                scale: i === 1 ? 1 + hover * 0.06 : 1,
              }}
            >
              {option.icon}
            </div>
            <div>
              <div style={{ fontSize: 26, fontWeight: 700, color: INK }}>{option.title}</div>
              <div style={{ fontSize: 19, color: MUTED }}>{option.text}</div>
            </div>
          </div>
        ))}
      </div>

      <Ripple x={PLUS.x} y={PLUS.y} at={CLICK_AT} />
      <Cursor x={cursorX - 8} y={cursorY - 5} press={pressAt(frame, CLICK_AT)} />
    </AbsoluteFill>
  );
};
