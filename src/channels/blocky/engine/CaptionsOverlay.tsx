/**
 * Channel-Matched Dynamic Captions Overlay (`src/channels/blocky/engine/CaptionsOverlay.tsx`).
 * Bright yellow (#FFF500) bold rounded/black-outlined 1-3 word chunks positioned in bottom/mid/top safe zones.
 */
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { CaptionWord } from "./types";

type Chunk = {
  words: CaptionWord[];
  startS: number;
  endS: number;
  text: string;
};

function buildChunks(words: CaptionWord[], maxWords = 2, maxChars = 15): Chunk[] {
  const chunks: Chunk[] = [];
  let cur: CaptionWord[] = [];

  const flush = (nextStart?: number) => {
    if (!cur.length) return;
    const endRaw = cur[cur.length - 1].e + 0.25;
    const endS = nextStart !== undefined ? Math.min(endRaw, nextStart) : endRaw;
    chunks.push({
      words: cur,
      startS: cur[0].s,
      endS: Math.max(cur[0].s + 0.05, endS),
      text: cur.map((x) => x.w.replace(/[.,!?]+$/g, "")).join(" "),
    });
    cur = [];
  };

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const clean = w.w.trim();
    if (!clean) continue;
    const cand = [...cur, w].map((x) => x.w.trim()).join(" ");
    if (cur.length > 0 && (cur.length >= maxWords || cand.length > maxChars)) {
      flush(w.s);
    }
    cur.push({ ...w, w: clean });
    if (/[.,!?]$/.test(clean)) {
      flush(words[i + 1]?.s);
    }
  }
  flush();
  return chunks;
}

export const BlockyCaptionsOverlay: React.FC<{
  words: CaptionWord[];
  zone?: "bottom" | "mid" | "top";
}> = ({ words, zone = "mid" }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const t = frame / fps;

  const chunks = useMemo(() => buildChunks(words), [words]);
  const active = chunks.find((c) => t >= c.startS && t < c.endS);
  if (!active || !active.text) return null;

  const ageMs = (t - active.startS) * 1000;
  const pop = ageMs < 65 ? 1 + 0.09 * (1 - ageMs / 65) : 1;
  const fontSize = Math.round(height * 0.048);
  const strokePx = Math.max(4, Math.round(fontSize * 0.14));

  const posStyle: React.CSSProperties =
    zone === "top"
      ? { top: "16%" }
      : zone === "bottom"
        ? { bottom: "20%" }
        : { top: "63%" };

  return (
    <AbsoluteFill style={{ pointerEvents: "none", justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          position: "absolute",
          left: "6%",
          right: "6%",
          ...posStyle,
          display: "flex",
          justifyContent: "center",
          transform: `scale(${pop.toFixed(3)})`,
        }}
      >
        <span
          style={{
            fontFamily: "'Arial Rounded MT Bold', 'Nunito', 'Fredoka', 'Arial Black', sans-serif",
            fontWeight: 900,
            fontSize,
            lineHeight: 1.08,
            color: "#FFF500",
            textAlign: "center",
            WebkitTextStroke: `${strokePx}px #121216`,
            paintOrder: "stroke fill",
            textShadow: `0 ${Math.round(fontSize * 0.07)}px ${Math.round(fontSize * 0.14)}px rgba(0,0,0,0.65)`,
            letterSpacing: "0.01em",
          }}
        >
          {active.text}
        </span>
      </div>
    </AbsoluteFill>
  );
};
