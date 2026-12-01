import React from 'react';
import { Composition } from 'remotion';
import { LyricsCodeVideo, type LyricsCodeProps } from './compositions/LyricsCodeVideo';
import { DURATION, FPS } from './songs/dieOnThisHill';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="DieOnThisHill"
      component={LyricsCodeVideo as unknown as React.ComponentType<Record<string, unknown>>}
      durationInFrames={Math.round(DURATION * FPS)}
      fps={FPS}
      width={1080}
      height={1920}
      defaultProps={
        {
          motionBlurSamples: 6,
          shutterAngle: 160,
          oledOpacity: 0.48,
          bloomIntensity: 0.56,
          enableSfx: true,
        } satisfies LyricsCodeProps
      }
    />
  );
};
