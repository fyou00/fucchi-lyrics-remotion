import { Easing, interpolate, spring } from 'remotion';
import type { BuiltLine } from '../songs/dieOnThisHill';

export const LINE_HEIGHT = 186;
export const CODE_PAD_LEFT = 172; // Inside .ide-window: gutter (136px) + breathing pad (36px)
export const CHAR_WIDTH = 66.2; // Exact FiraCode SemiBold 112px monospace advance

export interface CaretSnapshot {
  activeIdx: number;
  prevActiveIdx: number;
  lineSwitchProgress: number; // 0 -> 1 spring on line switch
  typedCount: number;
  caretCharFloat: number; // continuous fractional char index for silky caret glide
  caretX: number;
  caretY: number;
  caretColor: string;
  smearWidth: number;
  blinkOpacity: number;
}

export interface CameraSnapshot {
  camX: number;
  camY: number;
  rx: number;
  ry: number;
  rz: number;
  zoom: number;
  climaxAmt: number;
}

/**
 * Pure-functional continuous character float at time t (seconds) for a given line.
 * Glides continuously across every vocal phrase segment so the caret never snaps choppily.
 */
function getContinuousCharFloat(t: number, line: BuiltLine): number {
  if (line.preTyped) return line.chars.length;
  if (line.chars.length === 0) return 0;

  let current = 0;
  for (const seg of line.builtSegments) {
    if (t <= seg.start) {
      return current;
    }
    if (t >= seg.end) {
      current = seg.endCharIdx;
      continue;
    }
    // Smooth eased continuous interpolation inside the active vocal phrase
    const p = (t - seg.start) / Math.max(0.001, seg.end - seg.start);
    const eased = Easing.inOut(Easing.sin)(p);
    // Start at indent (2 chars) smoothly if segment begins with leading spaces
    const effectiveStart = seg.startCharIdx === 0 && line.chars[0]?.ch === ' ' ? 2 : seg.startCharIdx;
    return effectiveStart + (seg.endCharIdx - effectiveStart) * eased;
  }
  return current;
}

/**
 * Exact active line index at time t (seconds).
 */
export function getActiveLineIndex(t: number, schedule: BuiltLine[]): number {
  let activeIdx = 1;
  for (let i = 1; i < schedule.length; i++) {
    if (t >= schedule[i].activateAt) {
      activeIdx = i;
    }
  }
  return activeIdx;
}

/**
 * Raw target caret X (in world px inside .ide-window) at any time t.
 * Uses spring blending across line transitions so X glides smoothly back to indent on Enter.
 */
function computeSmoothCaretXY(frame: number, fps: number, schedule: BuiltLine[]) {
  const t = frame / fps;
  const activeIdx = getActiveLineIndex(t, schedule);

  // Start at line 1's position
  let smoothY = schedule[1].id * LINE_HEIGHT;
  let lineCharFloat = getContinuousCharFloat(t, schedule[1]);
  let smoothX = CODE_PAD_LEFT + lineCharFloat * CHAR_WIDTH + 10;

  for (let i = 2; i < schedule.length; i++) {
    const activateFrame = schedule[i].activateAt * fps;
    if (frame < activateFrame) break;

    const sp = spring({
      frame: frame - activateFrame,
      fps,
      config: { mass: 0.9, stiffness: 125, damping: 18 },
    });

    const targetY = schedule[i].id * LINE_HEIGHT;
    const prevEndX = CODE_PAD_LEFT + schedule[i - 1].chars.length * CHAR_WIDTH + 10;
    const curX = CODE_PAD_LEFT + getContinuousCharFloat(t, schedule[i]) * CHAR_WIDTH + 10;

    smoothY = smoothY + (targetY - smoothY) * sp;
    // Blend horizontally from previous line end back to new line smoothly via spring
    smoothX = prevEndX + (curX - prevEndX) * sp;
  }

  const activeLine = schedule[activeIdx];
  const activeActivateFrame = activeLine.activateAt * fps;
  const lineSwitchProgress =
    activeIdx <= 1
      ? 1
      : spring({
          frame: Math.max(0, frame - activeActivateFrame),
          fps,
          config: { mass: 0.85, stiffness: 140, damping: 20 },
        });

  return {
    activeIdx,
    prevActiveIdx: Math.max(1, activeIdx - 1),
    lineSwitchProgress,
    caretX: smoothX,
    caretY: smoothY,
    caretCharFloat: getContinuousCharFloat(t, activeLine),
  };
}

/**
 * Computes full caret state (position, color, smear velocity trail, idle blink) purely from frame.
 */
export function computeCaret(frame: number, fps: number, schedule: BuiltLine[]): CaretSnapshot {
  const t = frame / fps;
  const cur = computeSmoothCaretXY(frame, fps, schedule);
  const prev = computeSmoothCaretXY(Math.max(0, frame - 1), fps, schedule);

  const activeLine = schedule[cur.activeIdx];
  let typedCount = 0;
  let lastTypedColor = '#38bdf8';
  let nextCharColor: string | null = null;

  for (let i = 0; i < activeLine.chars.length; i++) {
    if (t >= activeLine.chars[i].time) {
      typedCount = i + 1;
      if (activeLine.chars[i].ch !== ' ') {
        lastTypedColor = activeLine.chars[i].color;
      }
    } else if (!nextCharColor && activeLine.chars[i].ch !== ' ') {
      nextCharColor = activeLine.chars[i].color;
    }
  }

  const caretColor =
    typedCount === 0
      ? nextCharColor || '#38bdf8'
      : activeLine.chars[typedCount - 1].ch === ' ' && nextCharColor
      ? nextCharColor
      : lastTypedColor;

  // Instant horizontal velocity in px/sec -> silky motion smear trail behind caret
  const vx = Math.max(0, (cur.caretX - prev.caretX) * fps);
  const smearWidth = Math.min(145, vx * 0.095);

  const idleFor = Math.max(0, t - activeLine.endTime);
  const blinkOpacity =
    idleFor > 0.35 ? 0.36 + 0.64 * (0.5 + 0.5 * Math.cos((idleFor - 0.35) * 6.8)) : 1.0;

  return {
    activeIdx: cur.activeIdx,
    prevActiveIdx: cur.prevActiveIdx,
    lineSwitchProgress: cur.lineSwitchProgress,
    typedCount,
    caretCharFloat: cur.caretCharFloat,
    caretX: cur.caretX,
    caretY: cur.caretY,
    caretColor,
    smearWidth,
    blinkOpacity,
  };
}

/**
 * Pure-functional 2nd-order Spring Camera Rig with:
 * - Exponentially weighted trailing follow (smooth momentum, zero snapping)
 * - Velocity-driven gimbal banking (camera organically leans into movement!)
 * - Bezier intro reveal (fucchi.dev header -> macro dive) & climax pull-back choreography
 */
export function computeCamera(frame: number, fps: number, schedule: BuiltLine[]): CameraSnapshot {
  const t = frame / fps;

  // 1. Smoothly lag camera behind caret using pure functional causal Gaussian-like kernel
  //    (100% deterministic at any fractional sub-frame for <CameraMotionBlur>!)
  const SAMPLE_STEPS = 14;
  const LOOKBACK_FRAMES = 24;
  let sumX = 0;
  let sumY = 0;
  let weightTotal = 0;

  for (let s = 0; s < SAMPLE_STEPS; s++) {
    const lag = (s / (SAMPLE_STEPS - 1)) * LOOKBACK_FRAMES;
    const sampleFrame = Math.max(0, frame - lag);
    const w = Math.exp(-lag * 0.14);
    const pt = computeSmoothCaretXY(sampleFrame, fps, schedule);
    sumX += pt.caretX * w;
    sumY += pt.caretY * w;
    weightTotal += w;
  }

  let camX = sumX / weightTotal;
  let camY = sumY / weightTotal;

  // Compute smooth velocity for cinematic gimbal banking
  const lookAheadPt = computeSmoothCaretXY(frame, fps, schedule);
  const lookBehindPt = computeSmoothCaretXY(Math.max(0, frame - 6), fps, schedule);
  const smoothVx = ((lookAheadPt.caretX - lookBehindPt.caretX) / 6) * fps;
  const smoothVy = ((lookAheadPt.caretY - lookBehindPt.caretY) / 6) * fps;

  const bankRy = interpolate(smoothVx, [-1400, 1400], [4.2, -4.2], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const bankRz = interpolate(smoothVx, [-1400, 1400], [1.8, -1.8], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const bankRx = interpolate(smoothVy, [-1200, 1200], [-2.5, 2.5], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // 2. 2nd-order Spring transitions between per-line 3D attitudes (rx, ry, rz, zoom)
  let rx = schedule[1].tilt.rx;
  let ry = schedule[1].tilt.ry;
  let rz = schedule[1].tilt.rz;
  let baseZoom = schedule[1].tilt.zoom;

  for (let i = 2; i < schedule.length; i++) {
    const activateFrame = schedule[i].activateAt * fps;
    if (frame < activateFrame) break;

    const sp = spring({
      frame: frame - activateFrame,
      fps,
      config: { mass: 1.25, stiffness: 62, damping: 18 },
    });

    rx += (schedule[i].tilt.rx - schedule[i - 1].tilt.rx) * sp;
    ry += (schedule[i].tilt.ry - schedule[i - 1].tilt.ry) * sp;
    rz += (schedule[i].tilt.rz - schedule[i - 1].tilt.rz) * sp;
    baseZoom += (schedule[i].tilt.zoom - schedule[i - 1].tilt.zoom) * sp;
  }

  // 3. Bezier Intro Wide-Shot -> Macro Dive (0.0s -> 1.45s)
  const introProgress = interpolate(t, [0.15, 1.45], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const introZoomMult = interpolate(introProgress, [0, 1], [0.76, 1.0]);
  const introOffsetY = interpolate(introProgress, [0, 1], [170, 0]);
  const introOffsetX = interpolate(introProgress, [0, 1], [-85, 0]);

  // 4. Cinematic Post-Climax Pull-Back Reveal -> Dive into Final Line (17.25s -> 18.55s)
  const pullbackIn = interpolate(t, [17.28, 17.78], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.25, 1, 0.5, 1),
  });
  const pullbackOut = interpolate(t, [17.95, 18.65], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.37, 0, 0.63, 1),
  });
  const pullbackAmt = Math.max(0, pullbackIn - pullbackOut);
  const pullbackZoomMult = 1 - pullbackAmt * 0.19;
  const pullbackOffsetY = pullbackAmt * 72;
  const pullbackOffsetX = -pullbackAmt * 80;

  // Organic breathing camera sway
  const breathRx = Math.sin(t * 1.05) * 1.1;
  const breathRy = Math.cos(t * 0.78) * 1.4;
  const breathRz = Math.sin(t * 0.88 + 0.5) * 0.75;
  const breathZoom = Math.sin(t * 1.4) * 0.008;

  // Crimson climax glow envelope (smoothly ramps during dieOn("thisHill"))
  const climaxIn = interpolate(t, [15.1, 16.0], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.sin),
  });
  const climaxOut = interpolate(t, [17.85, 18.65], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.sin),
  });
  const climaxAmt = Math.max(0, climaxIn - climaxOut);

  return {
    camX: camX + introOffsetX + pullbackOffsetX,
    camY: camY - introOffsetY - pullbackOffsetY,
    rx: rx + bankRx + breathRx,
    ry: ry + bankRy + breathRy,
    rz: rz + bankRz + breathRz,
    zoom: (baseZoom + breathZoom) * introZoomMult * pullbackZoomMult,
    climaxAmt,
  };
}
