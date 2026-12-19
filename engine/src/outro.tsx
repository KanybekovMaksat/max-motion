// ── OUTRO: the brand logo on a dark card after the last word. The picture dips into the dark,
//    a light comes up behind the logo, the logo lands out of a blur, a glint runs across it and an
//    accent line draws under it. `edit.outro = { logo, dur?, bg?, glow?, width? }`; the music bed keeps
//    playing under it and fades at the very end.
import React from "react";
import { AbsoluteFill, continueRender, delayRender, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

export const OUTRO_LEAD = 8; // frames the dark card starts before the clip ends (the fade overlaps the picture)
export const OUTRO_DUR = 2.8; // seconds, default

const BG = "radial-gradient(ellipse 85% 55% at 50% 45%, #1B1290 0%, #110A5C 42%, #06031F 100%)";

export const Outro: React.FC<{ svg: string; accent: string; bg?: string; glow?: string; width?: number }> = ({ svg, accent, bg, glow, width = 600 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const uri = React.useMemo(() => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`, [svg]);
  // the logo is drawn through a CSS mask: hold the frame until the image is decoded
  const [handle] = React.useState(() => delayRender("outro logo"));
  const [box, setBox] = React.useState<{ w: number; h: number } | null>(null);
  React.useEffect(() => {
    const img = new Image();
    img.onload = () => {
      setBox({ w: img.naturalWidth || 92, h: img.naturalHeight || 18 });
      continueRender(handle);
    };
    img.onerror = () => continueRender(handle);
    img.src = uri;
  }, [uri, handle]);
  const h = box ? (width * box.h) / box.w : width / 5;
  const t = f - OUTRO_LEAD; // 0 = the clip has ended
  const card = interpolate(f, [0, OUTRO_LEAD + 2], [0, 1], { extrapolateRight: "clamp" });
  const land = spring({ frame: t - 2, fps, config: { damping: 16, stiffness: 120, mass: 0.9 } });
  const light = interpolate(t, [0, 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const glint = interpolate(t, [22, 50], [-0.6, 1.6], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const flash = Math.max(0, 1 - Math.abs(glint - 0.5) / 0.7);
  const line = spring({ frame: t - 18, fps, config: { damping: 18, stiffness: 140 } });
  const mask: React.CSSProperties = { WebkitMaskImage: `url("${uri}")`, maskImage: `url("${uri}")`, WebkitMaskSize: "100% 100%", maskSize: "100% 100%", WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat" };
  return (
    <AbsoluteFill style={{ background: bg ?? BG, opacity: card }}>
      {/* the light behind the logo */}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 46% 16% at 50% 45%, ${glow ?? "rgba(120,110,255,.55)"} 0%, transparent 100%)`, opacity: light * (0.75 + 0.25 * flash), filter: "blur(30px)" }} />
      <div style={{ position: "absolute", left: (1080 - width) / 2, top: 1920 * 0.45 - h / 2, width, height: h, opacity: Math.min(1, Math.max(0, land * 1.4)), transform: `scale(${0.86 + 0.14 * land})`, filter: `blur(${Math.max(0, 1 - land) * 18}px) drop-shadow(0 0 ${18 + flash * 30}px rgba(255,255,255,${0.18 + flash * 0.32}))` }}>
        <div style={{ position: "absolute", inset: 0, background: "#fff", ...mask }} />
        {/* the glint: a soft band of the accent running across the letters */}
        <div style={{ position: "absolute", inset: 0, ...mask, background: `linear-gradient(105deg, transparent ${(glint - 0.22) * 100}%, ${accent} ${glint * 100}%, transparent ${(glint + 0.22) * 100}%)`, opacity: 0.9 }} />
      </div>
      <div style={{ position: "absolute", left: "50%", top: 1920 * 0.45 + h / 2 + 46, width: 150 * Math.max(0, line), height: 7, borderRadius: 4, background: accent, transform: "translateX(-50%)", opacity: Math.min(1, Math.max(0, line)) }} />
    </AbsoluteFill>
  );
};
