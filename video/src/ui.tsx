import { loadFont } from "@remotion/google-fonts/Geist";
import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

export const { fontFamily } = loadFont("normal", {
  weights: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
});

export const INK = "#111827";
export const MUTED = "#6b7280";
export const ORANGE = "#ea580c";
export const AMBER = "#f59e0b";
export const BLUE = "#2563eb";

// Smooth "push" ease used for every entrance.
export const EASE = Easing.bezier(0.16, 1, 0.3, 1);
export const CLAMP = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

export const ORANGE_TEXT: React.CSSProperties = {
  backgroundImage: `linear-gradient(90deg, ${AMBER}, ${ORANGE}, #eab308)`,
  backgroundClip: "text",
  WebkitBackgroundClip: "text",
  color: "transparent",
};

// The app's page background: off-white, faint grid, warm and cool glows.
// Rendered once under all scenes so it doesn't restart on every cut.
export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: "#fafafa" }}>
      <AbsoluteFill
        style={{
          backgroundImage:
            "linear-gradient(#e5e7eb 1px, transparent 1px), linear-gradient(90deg, #e5e7eb 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          backgroundPosition: `0px ${frame * 0.4}px`,
          opacity: 0.55,
          maskImage:
            "radial-gradient(ellipse at center, black 25%, transparent 75%)",
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at ${18 + Math.sin(frame / 60) * 4}% 22%, rgba(251,191,36,0.28), transparent 42%), radial-gradient(circle at ${82 - Math.sin(frame / 70) * 4}% 80%, rgba(59,130,246,0.18), transparent 45%)`,
        }}
      />
    </AbsoluteFill>
  );
};

// Scene headline: rises in at the top of the frame.
export const Headline: React.FC<{
  children: React.ReactNode;
  sub?: string;
}> = ({ children, sub }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div
      style={{
        position: "absolute",
        top: 64,
        left: 80,
        right: 80,
        textAlign: "center",
        fontFamily,
      }}
    >
      <div
        style={{
          fontSize: 66,
          fontWeight: 800,
          letterSpacing: "-0.03em",
          color: INK,
          lineHeight: 1.05,
          opacity: interpolate(frame, [0, 0.4 * fps], [0, 1], CLAMP),
          translate: `0px ${interpolate(frame, [0, 0.5 * fps], [24, 0], { ...CLAMP, easing: EASE })}px`,
        }}
      >
        {children}
      </div>
      {sub ? (
        <div
          style={{
            marginTop: 14,
            fontSize: 30,
            fontWeight: 500,
            color: MUTED,
            opacity: interpolate(frame, [0.2 * fps, 0.6 * fps], [0, 1], CLAMP),
            translate: `0px ${interpolate(frame, [0.2 * fps, 0.7 * fps], [16, 0], { ...CLAMP, easing: EASE })}px`,
          }}
        >
          {sub}
        </div>
      ) : null}
    </div>
  );
};

export const StarIcon: React.FC<{ filled?: boolean; size?: number }> = ({
  filled,
  size = 22,
}) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill={filled ? AMBER : "none"}
    stroke={filled ? AMBER : "#9ca3af"}
    strokeWidth={2}
    strokeLinejoin="round"
  >
    <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" />
  </svg>
);

export const BookmarkIcon: React.FC<{ filled?: boolean; size?: number }> = ({
  filled,
  size = 22,
}) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill={filled ? ORANGE : "none"}
    stroke={filled ? ORANGE : "#9ca3af"}
    strokeWidth={2}
    strokeLinejoin="round"
  >
    <path d="M6 3.5h12v17l-6-4-6 4z" />
  </svg>
);

export const SearchIcon: React.FC<{ size?: number }> = ({ size = 26 }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    stroke={MUTED}
    strokeWidth={2.2}
    strokeLinecap="round"
  >
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.5 4.5" />
  </svg>
);

export const DeckIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 22,
  color = "currentColor",
}) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    stroke={color}
    strokeWidth={2}
    strokeLinejoin="round"
  >
    <rect x="7" y="7" width="13" height="13" rx="2.5" />
    <path d="M4 16V6.5A2.5 2.5 0 0 1 6.5 4H16" />
  </svg>
);

export const Avatar: React.FC<{ color: string; letter: string; size?: number }> = ({
  color,
  letter,
  size = 44,
}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size,
      background: color,
      color: "white",
      fontWeight: 700,
      fontSize: size * 0.45,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    }}
  >
    {letter}
  </div>
);

export type CardData = {
  name: string;
  handle: string;
  color: string;
  text: string;
  tag: string;
  stars: number;
};

// Mock of the feed's prompt card.
export const PromptCard: React.FC<{
  card: CardData;
  width: number;
  starred?: boolean;
  saved?: boolean;
  starScale?: number;
  saveScale?: number;
  stars?: number;
  style?: React.CSSProperties;
}> = ({ card, width, starred, saved, starScale = 1, saveScale = 1, stars, style }) => (
  <div
    style={{
      width,
      padding: 24,
      borderRadius: 22,
      background: "rgba(255,255,255,0.92)",
      border: "1px solid #e5e7eb",
      boxShadow: "0 18px 40px -20px rgba(17,24,39,0.25)",
      display: "flex",
      flexDirection: "column",
      fontFamily,
      color: INK,
      ...style,
    }}
  >
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <Avatar color={card.color} letter={card.name[0]} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 20, fontWeight: 700 }}>{card.name}</div>
        <div style={{ fontSize: 16, color: MUTED }}>{card.handle}</div>
      </div>
      <div style={{ scale: saveScale }}>
        <BookmarkIcon filled={saved} size={26} />
      </div>
    </div>
    <div style={{ marginTop: 18, fontSize: 19, lineHeight: 1.45, color: "#374151" }}>
      {card.text}
    </div>
    <div
      style={{
        marginTop: "auto",
        paddingTop: 16,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <span style={{ fontSize: 17, fontWeight: 600, color: BLUE }}>{card.tag}</span>
      <span
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          fontSize: 18,
          fontWeight: 600,
          color: starred ? "#b45309" : MUTED,
        }}
      >
        <span style={{ scale: starScale, display: "flex" }}>
          <StarIcon filled={starred} />
        </span>
        {stars ?? card.stars}
      </span>
    </div>
  </div>
);

// Mouse pointer; `press` 0..1 squashes it like a click.
export const Cursor: React.FC<{ x: number; y: number; press?: number }> = ({
  x,
  y,
  press = 0,
}) => (
  <svg
    viewBox="0 0 24 24"
    width={40}
    height={40}
    style={{
      position: "absolute",
      left: x,
      top: y,
      scale: 1 - press * 0.18,
      filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.25))",
      transformOrigin: "top left",
    }}
  >
    <path
      d="M5 3l14 8.5-6.2 1.4L9.6 19z"
      fill={INK}
      stroke="white"
      strokeWidth={1.6}
      strokeLinejoin="round"
    />
  </svg>
);

// A click ripple at (x, y) that starts at `at` frames.
export const Ripple: React.FC<{ x: number; y: number; at: number }> = ({ x, y, at }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [at, at + 14], [0, 1], CLAMP);
  if (frame < at) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x - 30,
        top: y - 30,
        width: 60,
        height: 60,
        borderRadius: 60,
        border: `3px solid ${AMBER}`,
        scale: 0.3 + t,
        opacity: 1 - t,
      }}
    />
  );
};

// Frame -> click press amount for a click at `at`.
export const pressAt = (frame: number, at: number) =>
  interpolate(frame, [at - 3, at, at + 5], [0, 1, 0], CLAMP);

export const CARDS: CardData[] = [
  {
    name: "Maya Chen",
    handle: "@mayachen",
    color: "#f97316",
    text: "Review this pull request like a senior engineer. Flag bugs first, then risky design choices.",
    tag: "#code-review",
    stars: 12,
  },
  {
    name: "Leo Park",
    handle: "@leopark",
    color: "#3b82f6",
    text: "Turn these meeting notes into a one-page brief with decisions and owners.",
    tag: "#writing",
    stars: 31,
  },
  {
    name: "Ana Ruiz",
    handle: "@anaruiz",
    color: "#10b981",
    text: "Explain this error to a junior dev, then show the smallest fix.",
    tag: "#debugging",
    stars: 24,
  },
  {
    name: "Sam Okafor",
    handle: "@samokafor",
    color: "#8b5cf6",
    text: "Write 5 subject lines for this launch email. Keep each under 40 characters.",
    tag: "#marketing",
    stars: 18,
  },
  {
    name: "Ivy Novak",
    handle: "@ivynovak",
    color: "#ec4899",
    text: "Act as an interviewer for a product designer role. Ask one question at a time.",
    tag: "#career",
    stars: 9,
  },
  {
    name: "Raj Mehta",
    handle: "@rajmehta",
    color: "#14b8a6",
    text: "Summarize this paper in plain English: problem, method, result, limits.",
    tag: "#research",
    stars: 27,
  },
];
