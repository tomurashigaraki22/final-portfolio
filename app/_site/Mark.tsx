import { OWL_BODY, OWL_EYES, OWL_PUPILS, OWL_VIEWBOX } from "./owl";

/** My mark: a plain T on a disc. */
export default function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="24" fill="currentColor" />
      <path d="M14 14.500h20v4.200H26.200V35h-4.400V18.700H14z" className="mark-t" />
    </svg>
  );
}

/** WatchUp's owl. The lids are drawn over the eyes, so it can blink. */
export function Owl({ className = "" }: { className?: string }) {
  return (
    <svg viewBox={OWL_VIEWBOX} className={`owl ${className}`} aria-hidden="true">
      <path d={OWL_BODY} fill="currentColor" fillRule="evenodd" />
      {OWL_PUPILS.map((d) => <path key={d.slice(0, 12)} d={d} fill="currentColor" />)}
      {OWL_EYES.map((e) => <circle key={e.cx} className="owl-lid" cx={e.cx} cy={e.cy} r={e.r} fill="currentColor" />)}
    </svg>
  );
}
