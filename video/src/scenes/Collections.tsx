import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CollectionCard } from "../CollectionCard";
import { CLAMP, Cursor, DeckIcon, EASE, Headline, Ripple, fontFamily, pressAt } from "../ui";

const STEPS = [
  { title: "Step 1 · Plan", prompt: "Break this feature into small tasks. List open questions before any code." },
  { title: "Step 2 · Build", prompt: "Write the first task. Keep functions small and explain each choice." },
  { title: "Step 3 · Review", prompt: "Review the diff like a senior engineer. Bugs first, then style." },
  { title: "Step 4 · Ship", prompt: "Write short release notes a customer would actually read." },
];

const OPEN_AT = 32;
const PANEL = { left: 170, top: 228, width: 940, height: 430 };

export const Collections: React.FC = () => {
  const frame = useCurrentFrame();

  const open = interpolate(frame, [OPEN_AT + 2, OPEN_AT + 20], [0, 1], { ...CLAMP, easing: EASE });
  // continuous deck position: 0 = step 1, 1 = step 2, ...
  const pos = interpolate(frame, [70, 84, 94, 108, 116, 130], [0, 1, 1, 2, 2, 3], { ...CLAMP, easing: EASE });

  const cursorX = interpolate(frame, [0, OPEN_AT - 4], [1100, 640], { ...CLAMP, easing: EASE });
  const cursorY = interpolate(frame, [0, OPEN_AT - 4], [700, 420], { ...CLAMP, easing: EASE });

  return (
    <AbsoluteFill style={{ fontFamily }}>
      <Headline sub="Workflows step by step, or versions side by side">Collections</Headline>

      {/* the stack in the feed */}
      <CollectionCard
        width={440}
        fan={interpolate(frame, [10, 26], [0, 1], { ...CLAMP, easing: EASE })}
        style={{
          position: "absolute",
          left: 420,
          top: 300,
          opacity: interpolate(open, [0, 0.4], [1, 0], CLAMP),
          scale: 1 + open * 0.5,
        }}
      />

      {/* the deck viewer it opens into */}
      <div
        style={{
          position: "absolute",
          ...PANEL,
          borderRadius: 30,
          background: "linear-gradient(160deg, #1f2937, #0b1120)",
          boxShadow: "0 40px 80px -30px rgba(15,23,42,0.6)",
          opacity: interpolate(open, [0.2, 0.6], [0, 1], CLAMP),
          scale: 0.6 + open * 0.4,
          overflow: "hidden",
          color: "white",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "26px 32px 0" }}>
          <span
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "6px 12px",
              borderRadius: 999,
              background: "rgba(56,189,248,0.18)",
              color: "#7dd3fc",
              fontSize: 16,
              fontWeight: 700,
            }}
          >
            <DeckIcon size={18} />
            Workflow
          </span>
          <span style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.02em" }}>Ship a feature with AI</span>
        </div>

        <div style={{ position: "absolute", left: 0, right: 0, top: 96, height: 250 }}>
          {STEPS.map((step, i) => {
            const d = i - pos;
            return (
              <div
                key={step.title}
                style={{
                  position: "absolute",
                  left: 150,
                  top: 0,
                  width: 640,
                  height: 240,
                  padding: 30,
                  borderRadius: 24,
                  background: "white",
                  color: "#111827",
                  translate: `${d * 680}px 0px`,
                  scale: 1 - Math.min(Math.abs(d), 1) * 0.1,
                  rotate: `${d * 4}deg`,
                  filter: `brightness(${1 - Math.min(Math.abs(d), 1) * 0.45})`,
                  boxShadow: "0 24px 50px -24px rgba(0,0,0,0.6)",
                }}
              >
                <div style={{ fontSize: 18, fontWeight: 700, color: "#0284c7" }}>{step.title}</div>
                <div style={{ marginTop: 16, fontSize: 28, fontWeight: 600, lineHeight: 1.35 }}>{step.prompt}</div>
              </div>
            );
          })}
        </div>

        <div style={{ position: "absolute", bottom: 30, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 10 }}>
          {STEPS.map((step, i) => {
            const active = 1 - Math.min(Math.abs(i - pos), 1);
            return (
              <div
                key={step.title}
                style={{
                  width: 10 + active * 22,
                  height: 10,
                  borderRadius: 10,
                  background: `rgba(255,255,255,${0.3 + active * 0.7})`,
                }}
              />
            );
          })}
        </div>
      </div>

      <Ripple x={640} y={420} at={OPEN_AT} />
      <div style={{ opacity: interpolate(frame, [OPEN_AT + 8, OPEN_AT + 18], [1, 0], CLAMP) }}>
        <Cursor x={cursorX - 8} y={cursorY - 5} press={pressAt(frame, OPEN_AT)} />
      </div>
    </AbsoluteFill>
  );
};
