import React from "react";
import { Composition, Folder } from "remotion";
import { PlatformTour } from "./PlatformTour";
import { Collections } from "./scenes/Collections";
import { Create } from "./scenes/Create";
import { Discover } from "./scenes/Discover";
import { Intro } from "./scenes/Intro";
import { Outro } from "./scenes/Outro";
import { StarSave } from "./scenes/StarSave";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="Scenes">
        <Composition id="Intro" component={Intro} durationInFrames={75} fps={30} width={1280} height={720} />
        <Composition id="Discover" component={Discover} durationInFrames={120} fps={30} width={1280} height={720} />
        <Composition id="StarSave" component={StarSave} durationInFrames={105} fps={30} width={1280} height={720} />
        <Composition id="Collections" component={Collections} durationInFrames={135} fps={30} width={1280} height={720} />
        <Composition id="Create" component={Create} durationInFrames={105} fps={30} width={1280} height={720} />
        <Composition id="Outro" component={Outro} durationInFrames={75} fps={30} width={1280} height={720} />
      </Folder>
      <Composition
        id="PlatformTour"
        component={PlatformTour}
        durationInFrames={540}
        fps={30}
        width={1280}
        height={720}
      />
    </>
  );
};
