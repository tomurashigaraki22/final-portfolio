import type { CSSProperties } from "react";
import { GLYPHS, LINES } from "./glyphs";
import { VIEW } from "./view";

/**
 * One line of the big lettering. It holds the place on the page and is what you
 * see when 3D is not available; otherwise the engine draws over it.
 */
export default function Word({ text }: { text: string }) {
  const { w, g } = LINES[text];
  const v = VIEW(w);
  return (
    <svg className="word" data-word={text} aria-hidden="true" viewBox={`${v.x} ${v.y} ${v.w} ${v.h}`} style={{ "--w": v.w / 1000, "--h": v.h / 1000 } as CSSProperties}>
      {g.map(([name, at], i) => <path key={i} d={GLYPHS[name]} transform={`translate(${at} 0)`} fill="currentColor" />)}
    </svg>
  );
}
