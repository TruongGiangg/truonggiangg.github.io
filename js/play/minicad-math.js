// Pure geometry helpers for Mini CAD. World units are millimetres, Y points up.

export const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

export function perimeter(points, closed) {
  let sum = 0;
  for (let i = 1; i < points.length; i++) sum += dist(points[i - 1], points[i]);
  if (closed && points.length > 2) sum += dist(points[points.length - 1], points[0]);
  return sum;
}

// Shoelace formula; the absolute value makes it independent of winding order.
export function polygonArea(points) {
  let twice = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    twice += a.x * b.y - b.x * a.y;
  }
  return Math.abs(twice) / 2;
}

// Angle in degrees (0-180) at vertex b between segments b-a and b-c.
export function angleDeg(a, b, c) {
  const v1 = { x: a.x - b.x, y: a.y - b.y }, v2 = { x: c.x - b.x, y: c.y - b.y };
  const len = Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y);
  if (!len) return 0;
  const cos = Math.max(-1, Math.min(1, (v1.x * v2.x + v1.y * v2.y) / len));
  return Math.acos(cos) * 180 / Math.PI;
}

export const snapGrid = (p, step) => ({ x: Math.round(p.x / step) * step, y: Math.round(p.y / step) * step });

// Lock p to the horizontal or vertical line through anchor, whichever is closer.
export function snapOrtho(anchor, p) {
  return Math.abs(p.x - anchor.x) >= Math.abs(p.y - anchor.y) ? { x: p.x, y: anchor.y } : { x: anchor.x, y: p.y };
}

export function nearestPoint(points, p, radius) {
  let best = null, bestD = radius;
  for (const q of points) {
    const d = dist(p, q);
    if (d <= bestD) { best = q; bestD = d; }
  }
  return best ? { x: best.x, y: best.y } : null;
}

export function formatLength(mm, unit) {
  return unit === "m" ? `${(mm / 1000).toFixed(3)} m` : `${Math.round(mm * 10) / 10} mm`;
}

export const formatArea = mm2 => `${(mm2 / 1e6).toFixed(2)} m²`;

const num = n => String(Math.round(n * 1e6) / 1e6);

// ASCII DXF (R12, POLYLINE/VERTEX) so AutoCAD and BricsCAD open it directly. Units are mm by convention.
export function toDxf(shapes) {
  const out = ["0", "SECTION", "2", "HEADER", "9", "$ACADVER", "1", "AC1009", "0", "ENDSEC", "0", "SECTION", "2", "ENTITIES"];
  for (const { points, closed } of shapes) {
    if (points.length < 2) continue;
    out.push("0", "POLYLINE", "8", "0", "66", "1", "70", closed ? "1" : "0");
    for (const p of points) out.push("0", "VERTEX", "8", "0", "10", num(p.x), "20", num(p.y), "30", "0");
    out.push("0", "SEQEND", "8", "0");
  }
  out.push("0", "ENDSEC", "0", "EOF");
  return out.join("\r\n") + "\r\n";
}
