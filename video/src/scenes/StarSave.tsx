import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import {
  BookmarkIcon,
  CARDS,
  CLAMP,
  Cursor,
  EASE,
  Headline,
  INK,
  MUTED,
  PromptCard,
  Ripple,
  fontFamily,
  pressAt,
} from "../ui";

const CARD_LEFT = 370;
const CARD_TOP = 270;
const CARD_W = 540;
const CARD_H = 236;

// click targets (cursor tip), relative to the frame
const STAR = { x: CARD_LEFT + CARD_W - 62, y: CARD_TOP + CARD_H - 36 };
const SAVE = { x: CARD_LEFT + CARD_W - 37, y: CARD_TOP + 46 };
const STAR_AT = 34;
const SAVE_AT = 66;

// pop: 1 -> 1.45 -> 1 just after a click
const pop = (frame: number, at: number) =>
  interpolate(frame, [at, at + 5, at + 14], [1, 1.45, 1], CLAMP);

export const StarSave: React.FC = () => {
  const frame = useCurrentFrame();

  // cursor path: in from bottom right, to the star, then to the bookmark
  const x = interpolate(frame, [0, STAR_AT - 4, STAR_AT + 10, SAVE_AT - 4], [1150, STAR.x, STAR.x, SAVE.x], {
    ...CLAMP,
    easing: EASE,
  });
  const y = interpolate(frame, [0, STAR_AT - 4, STAR_AT + 10, SAVE_AT - 4], [700, STAR.y, STAR.y, SAVE.y], {
    ...CLAMP,
    easing: EASE,
  });
  const press = Math.max(pressAt(frame, STAR_AT), pressAt(frame, SAVE_AT));
  const starred = frame >= STAR_AT;
  const saved = frame >= SAVE_AT;
  const toastIn = interpolate(frame, [SAVE_AT + 4, SAVE_AT + 18], [0, 1], { ...CLAMP, easing: EASE });

  return (
    <AbsoluteFill style={{ fontFamily }}>
      <Headline sub="Stars rank the feed. Saves are just for you.">Star it. Save it.</Headline>

      <PromptCard
        card={CARDS[0]}
        width={CARD_W}
        starred={starred}
        saved={saved}
        stars={starred ? CARDS[0].stars + 1 : CARDS[0].stars}
        starScale={pop(frame, STAR_AT)}
        saveScale={pop(frame, SAVE_AT)}
        style={{
          position: "absolute",
          left: CARD_LEFT,
          top: CARD_TOP,
          height: CARD_H,
          opacity: interpolate(frame, [0, 10], [0, 1], CLAMP),
          scale: interpolate(frame, [0, 18], [0.94, 1], { ...CLAMP, easing: EASE }),
        }}
      />

      <Ripple x={STAR.x} y={STAR.y} at={STAR_AT} />
      <Ripple x={SAVE.x} y={SAVE.y} at={SAVE_AT} />
      <Cursor x={x - 8} y={y - 5} press={press} />

      <div
        style={{
          position: "absolute",
          right: 60,
          bottom: 50,
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "16px 22px",
          borderRadius: 18,
          background: "white",
          border: "1px solid #e5e7eb",
          boxShadow: "0 20px 40px -20px rgba(17,24,39,0.4)",
          opacity: toastIn,
          translate: `0px ${(1 - toastIn) * 40}px`,
        }}
      >
        <BookmarkIcon filled size={24} />
        <div>
          <div style={{ fontSize: 20, fontWeight: 700, color: INK }}>Saved</div>
          <div style={{ fontSize: 16, color: MUTED }}>Find it any time under Saved</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
