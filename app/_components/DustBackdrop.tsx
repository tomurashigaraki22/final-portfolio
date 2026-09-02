import ParticleWord from "./ParticleWord";

/**
 * Words made of drifting dust, staggered down the page on a diagonal.
 * Each gathers as it reaches the middle of the viewport and scatters as it
 * leaves. Sits behind everything and never intercepts pointer events.
 */
const words = [
  { text: "TOMIWA", top: "12%", side: "left" as const, peak: 0.5 },
  { text: "RAPHAEL", top: "34%", side: "right" as const, peak: 0.42 },
  { text: "SHIPS", top: "56%", side: "left" as const, peak: 0.32 },
  { text: "TOMIWA", top: "78%", side: "right" as const, peak: 0.46 },
];

export default function DustBackdrop() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
    >
      {words.map((w, i) => (
        <div
          key={`${w.text}-${i}`}
          className={`absolute h-[22vh] w-[78vw] max-w-[900px] ${
            w.side === "left" ? "left-[-6vw]" : "right-[-6vw]"
          }`}
          style={{ top: w.top }}
        >
          <ParticleWord
            text={w.text}
            angle={-18}
            peak={w.peak}
            className="h-full w-full"
          />
        </div>
      ))}
    </div>
  );
}
