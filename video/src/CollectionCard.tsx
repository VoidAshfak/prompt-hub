import React from "react";
import { BLUE, DeckIcon, INK, MUTED, StarIcon, fontFamily } from "./ui";

// Mock of the feed's collection stack: a front card with two layers behind it.
// `fan` 0..1 spreads the back layers like the hover state in the app.
export const CollectionCard: React.FC<{
  width: number;
  fan?: number;
  style?: React.CSSProperties;
}> = ({ width, fan = 0, style }) => {
  const layer = (i: number): React.CSSProperties => ({
    position: "absolute",
    inset: 0,
    borderRadius: 22,
    background: i === 1 ? "#e0f2fe" : "#bae6fd",
    border: "1px solid #bfdbfe",
    rotate: `${(i === 1 ? 3 : 6) * (0.4 + fan)}deg`,
    translate: `${(i === 1 ? 8 : 16) * (0.4 + fan)}px ${(i === 1 ? -6 : -12) * (0.4 + fan)}px`,
  });
  return (
    <div style={{ position: "relative", width, fontFamily, ...style }}>
      <div style={layer(2)} />
      <div style={layer(1)} />
      <div
        style={{
          position: "relative",
          padding: 24,
          borderRadius: 22,
          background: "white",
          border: "1px solid #e5e7eb",
          boxShadow: "0 18px 40px -20px rgba(17,24,39,0.3)",
          color: INK,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "6px 12px",
            borderRadius: 999,
            background: "#e0f2fe",
            color: "#0369a1",
            fontSize: 15,
            fontWeight: 700,
          }}
        >
          <DeckIcon size={18} />
          Workflow · 4 steps
        </div>
        <div style={{ marginTop: 14, fontSize: 24, fontWeight: 800, letterSpacing: "-0.02em" }}>
          Ship a feature with AI
        </div>
        <div style={{ marginTop: 8, fontSize: 18, color: MUTED, lineHeight: 1.4 }}>
          Plan, build, review and write the release notes.
        </div>
        <div
          style={{
            marginTop: 16,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span style={{ fontSize: 17, fontWeight: 600, color: BLUE }}>#code-review</span>
          <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 18, fontWeight: 600, color: MUTED }}>
            <StarIcon />
            42
          </span>
        </div>
      </div>
    </div>
  );
};
