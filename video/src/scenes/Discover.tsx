import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CollectionCard } from "../CollectionCard";
import { CARDS, CLAMP, EASE, Headline, INK, ORANGE, PromptCard, SearchIcon, fontFamily } from "../ui";

const QUERY = "code review";
const TYPE_START = 14;
const CHARS_PER_FRAME = 0.4;

export const Discover: React.FC = () => {
  const frame = useCurrentFrame();
  const typed = QUERY.slice(0, Math.max(0, Math.floor((frame - TYPE_START) * CHARS_PER_FRAME)));
  const caretOn = Math.floor(frame / 8) % 2 === 0;

  const rise = (delay: number): React.CSSProperties => ({
    opacity: interpolate(frame, [delay, delay + 10], [0, 1], CLAMP),
    translate: `0px ${interpolate(frame, [delay, delay + 20], [60, 0], { ...CLAMP, easing: EASE })}px`,
  });

  return (
    <AbsoluteFill style={{ fontFamily }}>
      <Headline sub="Prompts and collections, ranked by the community">Search everything</Headline>

      <div
        style={{
          position: "absolute",
          top: 236,
          left: 280,
          width: 720,
          height: 68,
          borderRadius: 18,
          background: "white",
          border: `2px solid ${frame > TYPE_START ? ORANGE : "#e5e7eb"}`,
          boxShadow: "0 14px 30px -18px rgba(17,24,39,0.35)",
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "0 22px",
          fontSize: 26,
          color: INK,
        }}
      >
        <SearchIcon />
        <span>
          {typed}
          <span style={{ opacity: caretOn ? 1 : 0, color: ORANGE }}>|</span>
        </span>
      </div>

      <div
        style={{
          position: "absolute",
          top: 340,
          left: 80,
          right: 80,
          display: "flex",
          gap: 28,
          alignItems: "flex-start",
        }}
      >
        <CollectionCard width={354} style={rise(46)} />
        <PromptCard card={CARDS[0]} width={354} style={rise(54)} />
        <PromptCard card={CARDS[2]} width={354} style={rise(62)} />
      </div>
    </AbsoluteFill>
  );
};
