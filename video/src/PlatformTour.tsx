import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { Collections } from "./scenes/Collections";
import { Create } from "./scenes/Create";
import { Discover } from "./scenes/Discover";
import { Intro } from "./scenes/Intro";
import { Outro } from "./scenes/Outro";
import { StarSave } from "./scenes/StarSave";
import { Background } from "./ui";

// Welcome video for new users (shown in the app's welcome modal, loops).
// 75 + 120 + 105 + 135 + 105 + 75 - 5 x 15 (transitions) = 540 frames.
export const PlatformTour: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill>
      <Background />
      <TransitionSeries>
        <TransitionSeries.Sequence name="Intro" durationInFrames={75} premountFor={fps}>
          <Intro />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 15 })} />
        <TransitionSeries.Sequence name="Discover" durationInFrames={120} premountFor={fps}>
          <Discover />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence name="Star and save" durationInFrames={105} premountFor={fps}>
          <StarSave />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence name="Collections" durationInFrames={135} premountFor={fps}>
          <Collections />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence name="Create" durationInFrames={105} premountFor={fps}>
          <Create />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 15 })} />
        <TransitionSeries.Sequence name="Outro" durationInFrames={75} premountFor={fps}>
          <Outro />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
