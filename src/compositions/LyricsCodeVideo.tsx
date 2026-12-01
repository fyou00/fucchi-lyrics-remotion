import React, { useEffect, useMemo, useState } from 'react';
import {
  Audio,
  continueRender,
  delayRender,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { EditorScene } from '../components/EditorScene';
import { computeCamera, computeCaret } from '../lib/motion';
import { buildTimeline } from '../songs/dieOnThisHill';
import '../styles.css';

export interface LyricsCodeProps {
  motionBlurSamples: number;
  shutterAngle: number;
  oledOpacity: number;
  bloomIntensity: number;
  enableSfx: boolean;
}

const SceneContent: React.FC<{
  oledOpacity: number;
  bloomIntensity: number;
}> = ({ oledOpacity, bloomIntensity }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const schedule = useMemo(() => buildTimeline(), []);

  const caret = computeCaret(frame, fps, schedule);
  const camera = computeCamera(frame, fps, schedule);
  const t = frame / fps;
  const climaxPulse = camera.climaxAmt * (0.82 + 0.18 * Math.sin(t * 4.2));

  return (
    <div className="viewport-shell">
      {/* Subtle Crimson Climax Glow */}
      <div className="climax-glow" style={{ opacity: climaxPulse }} />

      {/* Main Crisp Layer + Reference-Accurate OLED Pixel Mask INSIDE Main Layer */}
      <div className="scene-layer main">
        <EditorScene
          frame={frame}
          fps={fps}
          schedule={schedule}
          caret={caret}
          camera={camera}
        />
        {oledOpacity > 0 && (
          <div className="oled-mask" style={{ opacity: oledOpacity }} />
        )}
      </div>

      {/* Smooth Optical Deep Glow ABOVE OLED Mask (zero grid on bloom!) */}
      {bloomIntensity > 0 && (
        <div className="scene-layer bloom" style={{ opacity: bloomIntensity }}>
          <EditorScene
            frame={frame}
            fps={fps}
            schedule={schedule}
            caret={caret}
            camera={camera}
          />
        </div>
      )}

      {/* Cinematic Vignette */}
      <div className="vignette" />
    </div>
  );
};

export const LyricsCodeVideo: React.FC<LyricsCodeProps> = ({
  motionBlurSamples,
  shutterAngle,
  oledOpacity,
  bloomIntensity,
  enableSfx,
}) => {
  const [fontHandle] = useState(() => delayRender('Loading Fira Code local fonts'));

  useEffect(() => {
    let cancelled = false;
    async function loadFonts() {
      try {
        const semiBold = new FontFace(
          'CodeMono',
          `url(${staticFile('fonts/FiraCode-SemiBold.ttf')}) format('truetype')`,
          { weight: '600', style: 'normal' }
        );
        const bold = new FontFace(
          'CodeMono',
          `url(${staticFile('fonts/FiraCode-Bold.ttf')}) format('truetype')`,
          { weight: '700', style: 'normal' }
        );
        const [f1, f2] = await Promise.all([semiBold.load(), bold.load()]);
        const fonts = document.fonts as unknown as { add(font: FontFace): void };
        fonts.add(f1);
        fonts.add(f2);
        await document.fonts.ready;
      } finally {
        if (!cancelled) continueRender(fontHandle);
      }
    }
    loadFonts();
    return () => {
      cancelled = true;
    };
  }, [fontHandle]);

  return (
    <>
      {enableSfx && <Audio src={staticFile('sfx_die-on-this-hill.wav')} />}
      {motionBlurSamples > 1 ? (
        <CameraMotionBlur shutterAngle={shutterAngle} samples={motionBlurSamples}>
          <SceneContent oledOpacity={oledOpacity} bloomIntensity={bloomIntensity} />
        </CameraMotionBlur>
      ) : (
        <SceneContent oledOpacity={oledOpacity} bloomIntensity={bloomIntensity} />
      )}
    </>
  );
};
