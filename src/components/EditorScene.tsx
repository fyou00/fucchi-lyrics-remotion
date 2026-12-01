import React from 'react';
import { Easing, interpolate, spring } from 'remotion';
import {
  CHAR_WIDTH,
  LINE_HEIGHT,
  type CameraSnapshot,
  type CaretSnapshot,
} from '../lib/motion';
import { EDITOR_META, type BuiltLine } from '../songs/dieOnThisHill';

const FOCUS_X = 620;
const FOCUS_Y = 980;
const HEADER_HEIGHT_OFFSET = 285; // Vertical height of .ide-header + .ide-body top padding

interface EditorSceneProps {
  frame: number;
  fps: number;
  schedule: BuiltLine[];
  caret: CaretSnapshot;
  camera: CameraSnapshot;
}

const DevIcon: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="7 8 3 12 7 16" />
    <polyline points="17 8 21 12 17 16" />
    <line x1="14" y1="4" x2="10" y2="20" />
  </svg>
);

const FmIcon: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 18V5l12-2v13" />
    <circle cx="6" cy="18" r="3" />
    <circle cx="18" cy="16" r="3" />
  </svg>
);

const BanIcon: React.FC = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
  </svg>
);

const WarnIcon: React.FC = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

const LineContent: React.FC<{
  line: BuiltLine;
  frame: number;
  fps: number;
  isActive: boolean;
}> = ({ line, frame, fps, isActive }) => {
  const t = frame / fps;

  let visibleCount = 0;
  let firstSqIdx = -1;
  let lastSqIdx = -1;
  for (let i = 0; i < line.chars.length; i++) {
    if (line.preTyped || t >= line.chars[i].time) {
      visibleCount = i + 1;
    }
    if (line.chars[i].squiggly) {
      if (firstSqIdx === -1) firstSqIdx = i;
      lastSqIdx = i;
    }
  }

  const aheadChars =
    firstSqIdx !== -1 && visibleCount > firstSqIdx && visibleCount <= lastSqIdx + 1
      ? Math.min(lastSqIdx + 1 - visibleCount, 4.5)
      : 0;

  const openGhosts =
    isActive && line.autoPairs
      ? line.autoPairs
          .filter((p) => visibleCount > p.openIdx && visibleCount <= p.closeIdx)
          .sort((a, b) => a.closeIdx - b.closeIdx)
      : [];

  // Spring pop-in for inline diagnostic icon badge
  let badgeOpacity = 0;
  let badgeScale = 0.82;
  let badgeX = -16;
  if (line.badge) {
    const appearFrame = line.badge.appearAt * fps;
    if (frame >= appearFrame) {
      const sp = spring({
        frame: frame - appearFrame,
        fps,
        config: { mass: 0.75, stiffness: 180, damping: 14 },
      });
      badgeOpacity = Math.min(1, (frame - appearFrame) / 8);
      badgeScale = 0.82 + 0.18 * sp;
      badgeX = (1 - sp) * -16;
    }
  }

  return (
    <>
      <span className="code-text">
        {line.chars.map((c) => {
          if (!line.preTyped && t < c.time) return null;

          // Smooth 5.5-frame micro-entrance per character (zero choppy hard pop!)
          const charFrameAge = line.preTyped ? 10 : Math.max(0, frame - c.time * fps);
          const p = interpolate(charFrameAge, [0, 5.5], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });

          const scale = 0.88 + 0.12 * p;
          const ty = (1 - p) * 5;

          return (
            <span
              key={c.index}
              className={c.squiggly ? 'ch sq' : 'ch'}
              style={{
                color: c.color,
                textShadow: `0 0 14px ${c.color}66`,
                opacity: p,
                transform: p < 0.999 ? `translateY(${ty.toFixed(2)}px) scale(${scale.toFixed(3)})` : undefined,
              }}
            >
              {c.ch}
            </span>
          );
        })}

        {aheadChars > 0.1 && (
          <span
            className="sq-ahead"
            style={{
              left: `${visibleCount * CHAR_WIDTH}px`,
              width: `${aheadChars * CHAR_WIDTH}px`,
            }}
          />
        )}

        {openGhosts.length > 0 && (
          <span className="auto-close-wrap">
            {openGhosts.map((p, idx) => (
              <span
                key={`${p.openIdx}-${idx}`}
                className="auto-close-ch"
                style={{ color: p.color, textShadow: `0 0 12px ${p.color}55` }}
              >
                {p.text}
              </span>
            ))}
          </span>
        )}
      </span>

      {line.badge && badgeOpacity > 0.005 && (
        <span
          className={`warn-badge ${line.badge.variant === 'error' ? 'error' : ''}`}
          style={{
            opacity: badgeOpacity,
            transform: `translateX(${badgeX.toFixed(2)}px) scale(${badgeScale.toFixed(3)})`,
          }}
        >
          <span className="badge-icon">
            {line.badge.icon === 'ban' ? <BanIcon /> : <WarnIcon />}
          </span>
          <span>{line.badge.text}</span>
        </span>
      )}
    </>
  );
};

export const EditorScene: React.FC<EditorSceneProps> = ({
  frame,
  fps,
  schedule,
  caret,
  camera,
}) => {
  const rigTransform = `scale(${camera.zoom.toFixed(4)}) rotateX(${camera.rx.toFixed(3)}deg) rotateY(${camera.ry.toFixed(3)}deg) rotateZ(${camera.rz.toFixed(3)}deg)`;

  // Offset world so active caret maps cleanly to (FOCUS_X, FOCUS_Y) accounting for .ide-header height
  const worldX = FOCUS_X - camera.camX;
  const worldY = FOCUS_Y - (camera.camY + HEADER_HEIGHT_OFFSET);
  const worldTransform = `translate3d(${worldX.toFixed(2)}px, ${worldY.toFixed(2)}px, 0px)`;

  // Shallow DOF on header as we travel down the lyrics
  const headerDist = Math.max(0, caret.activeIdx - 1);
  const headerBlur = headerDist * 2.2;
  const headerOp = Math.max(0.22, 1 - headerDist * 0.20);

  const activeLine = schedule[caret.activeIdx];
  const prevLine = schedule[caret.prevActiveIdx];
  const showPrevReflection = caret.activeIdx !== caret.prevActiveIdx && caret.lineSwitchProgress < 0.98;

  return (
    <div className="camera-rig" style={{ transform: rigTransform }}>
      <div className="editor-world" style={{ transform: worldTransform }}>
        {/* Properly Clipped IDE Window: fixes all active-bar / glow bleed outside left edge! */}
        <div className="ide-window">
          {/* Custom Floating-Glass Pill Header (fucchi.dev | die_on_this_hill.fm) */}
          <div
            className="ide-header"
            style={{
              opacity: headerOp,
              filter: headerBlur > 0.1 ? `blur(${headerBlur.toFixed(1)}px)` : undefined,
            }}
          >
            <div className="ide-top-row">
              <div className="win-dots">
                <span className="win-dot d1" />
                <span className="win-dot d2" />
                <span className="win-dot d3" />
              </div>
              <div className="pill-tabs">
                {EDITOR_META.tabs.map((tb) => (
                  <div key={tb.name} className={`pill-tab ${tb.active ? 'active' : ''}`}>
                    <span className={`tab-icon ${tb.icon}`}>
                      {tb.icon === 'dev' ? <DevIcon /> : <FmIcon />}
                    </span>
                    <span>{tb.name}</span>
                    {tb.dirty && <span className="dirty-dot" />}
                  </div>
                ))}
              </div>
            </div>
            <div className="ide-sub-row">
              <span className="ide-path">{EDITOR_META.pathLabel}</span>
              <span className="ide-bpm-pill">
                <span className="bpm-dot" />
                {EDITOR_META.bpmLabel}
              </span>
            </div>
          </div>

          {/* Clipped Editor Body */}
          <div className="ide-body">
            <div className="ide-lines-origin">
              {/* Active Line Dark Glass Highlight Bar (left: 0 -> right: 0 strictly inside window!) */}
              <div className="active-bar" style={{ top: `${caret.caretY - 3}px` }} />

              {/* Smooth Cross-Fading Mirror Reflection beneath Active Line */}
              <div className="reflection-wrap" style={{ top: `${caret.caretY + 170}px` }}>
                {showPrevReflection && (
                  <div
                    className="reflection-inner"
                    style={{ opacity: 0.48 * (1 - caret.lineSwitchProgress) }}
                  >
                    <LineContent line={prevLine} frame={frame} fps={fps} isActive={false} />
                  </div>
                )}
                <div
                  className="reflection-inner"
                  style={{ opacity: 0.48 * caret.lineSwitchProgress }}
                >
                  <LineContent line={activeLine} frame={frame} fps={fps} isActive />
                </div>
              </div>

              {/* Left Line-Number Gutter */}
              {schedule.map((line) => {
                const dist = caret.activeIdx - line.id;
                const isFuture = line.id > caret.activeIdx;
                const opacity = isFuture
                  ? line.id === caret.activeIdx + 1
                    ? 0.22
                    : 0
                  : dist === 0
                  ? 1
                  : Math.max(0.14, Math.pow(0.68, dist));
                const blurPx = dist > 0 ? Math.min(10, dist * 2.2) : 0;

                return (
                  <div
                    key={`g-${line.id}`}
                    className={`gutter-num ${line.gitAdded ? 'git-added' : ''} ${dist === 0 ? 'active' : ''}`}
                    style={{
                      top: `${line.id * LINE_HEIGHT}px`,
                      opacity,
                      filter: blurPx > 0.1 ? `blur(${blurPx.toFixed(1)}px)` : undefined,
                    }}
                  >
                    {line.lineNum}
                  </div>
                );
              })}

              {/* Code Lines with Shallow Depth of Field */}
              {schedule.map((line) => {
                if (line.id > caret.activeIdx) return null;
                const dist = caret.activeIdx - line.id;
                const opacity = dist === 0 ? 1 : Math.max(0.11, Math.pow(0.70, dist));
                const blurPx = dist === 0 ? 0 : Math.min(13, dist * 2.45 + (dist > 1 ? 1.3 : 0));

                return (
                  <div
                    key={`l-${line.id}`}
                    className="code-line"
                    style={{
                      top: `${line.id * LINE_HEIGHT}px`,
                      opacity,
                      filter: blurPx > 0.1 ? `blur(${blurPx.toFixed(2)}px)` : undefined,
                      zIndex: dist === 0 ? 5 : 2,
                    }}
                  >
                    <LineContent line={line} frame={frame} fps={fps} isActive={dist === 0} />
                  </div>
                );
              })}

              {/* Glowing Dynamic Caret + Velocity Smear Trail (clipped cleanly inside .ide-body!) */}
              <div
                className="caret-group"
                style={{
                  transform: `translate3d(${caret.caretX.toFixed(2)}px, ${caret.caretY.toFixed(2)}px, 0px)`,
                  opacity: caret.blinkOpacity,
                }}
              >
                <div className="caret-ambient" style={{ background: caret.caretColor }} />
                <div
                  className="caret-smear"
                  style={{
                    width: `${caret.smearWidth.toFixed(1)}px`,
                    background: `linear-gradient(to left, ${caret.caretColor}cc 0%, ${caret.caretColor}55 45%, transparent 100%)`,
                  }}
                />
                <div
                  className="caret-bar"
                  style={{
                    boxShadow: `0 0 10px #ffffff, 0 0 22px ${caret.caretColor}, 0 0 48px ${caret.caretColor}, 0 0 88px ${caret.caretColor}aa`,
                  }}
                />
                <div
                  className="caret-reflect"
                  style={{
                    background: `linear-gradient(to bottom, ${caret.caretColor}bb 0%, ${caret.caretColor}33 55%, transparent 100%)`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
