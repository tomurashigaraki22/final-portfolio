// Flies the whole story and reports anywhere the camera meets a building.
// Run: node scripts/check-path.mts
import { Vector3 } from "three";
import { SHOTS, cameraAt } from "../app/_city/story.ts";
import { CHAIN, OWL, growCity } from "../app/_city/world.ts";

const pos = new Vector3(), look = new Vector3();
let bad = 0;
for (const upright of [false, true]) {
  const solids = [...growCity(upright).solids, { x0: CHAIN.x - 8, x1: CHAIN.x + 8, z0: CHAIN.z - 8, z1: CHAIN.z + 8, h: 70 }, { x0: OWL.x - 7, x1: OWL.x + 7, z0: -52, z1: -43.5, h: 96 }];
  // Room between the camera and the nearest wall, negative when inside.
  const gap = () => {
    let g = pos.y;
    let hit = 0;
    for (const s of solids) {
      const d = Math.hypot(Math.max(s.x0 - pos.x, 0, pos.x - s.x1), Math.max(0, pos.y - s.h), Math.max(s.z0 - pos.z, 0, pos.z - s.z1));
      if (d < g) { g = d; hit = s.h; }
    }
    return [g, hit];
  };
  for (let i = 0; i < SHOTS.length - 1; i++) {
    const shot = SHOTS[i];
    const was = shot.lift ?? 0;
    const worst = () => {
      let m = [9e9, 0, 0];
      for (let f = 0; f <= 1; f += 0.002) {
        cameraAt(Math.min(i + f, i + 0.99999), upright, pos, look);
        const [g, h] = gap();
        if (g < m[0]) m = [g, i + f, h];
      }
      return m;
    };
    const now = worst();
    const ends = [0, 0.4, 0.999].map((f) => { cameraAt(i + f, upright, pos, look); return gap()[0].toFixed(1); });
    let spin = 0, at = 0;
    const d0 = new Vector3(), d1 = new Vector3();
    for (let f = 0; f < 1; f += 0.01) {
      cameraAt(i + f, upright, pos, look); d0.subVectors(look, pos).normalize();
      cameraAt(Math.min(i + f + 0.01, i + 0.99999), upright, pos, look); d1.subVectors(look, pos).normalize();
      const v = (d0.angleTo(d1) * 180) / Math.PI;
      if (v > spin) { spin = v; at = i + f; }
    }
    // The end of one shot must be exactly the start of the next.
    cameraAt(i + 0.999999, upright, pos, look); d0.copy(pos); cameraAt(i + 1, upright, pos, look);
    if (d0.distanceTo(pos) > 0.01) { bad++; console.log("JUMP after", shot.id, d0.distanceTo(pos)); }
    let need = -1;
    for (let l = 0; l <= 140; l += 4) { shot.lift = l; if (worst()[0] > Math.min(3, 0.95 * Math.min(...ends.map(Number)))) { need = l; break; } }
    shot.lift = was;
    if (now[0] < 0.35) bad++;
    console.log(upright ? "phone" : "wide ", shot.id.padEnd(12), "closest", now[0].toFixed(2), "at", now[1].toFixed(2), "| ends", ends.join(" "), "| lift", was, "needs", need, "| turns", spin.toFixed(1), "deg/step at", at.toFixed(2));
  }
}
process.exit(bad ? 1 : 0);
