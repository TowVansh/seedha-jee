// Pure physics, no page code. Lengths in cm, charges in nC, field in N/C, flux in N m^2/C.
{
const K = 8.9875517923e9, EPS0 = 8.8541878128e-12;
const PER_NC = 1e-9 / EPS0;            // flux from 1 nC, about 113 N m^2/C
const GAP = 1.2;                       // charges stay this far (cm) from the surface

// Field of point charges at (x, y, z). Charges: {x, y, z?, q}
function field(cs, x, y, z = 0) {
  let ex = 0, ey = 0, ez = 0;
  for (const c of cs) {
    const dx = (x - c.x) / 100, dy = (y - c.y) / 100, dz = (z - (c.z || 0)) / 100;
    const r2 = dx * dx + dy * dy + dz * dz, k = K * c.q * 1e-9 / (r2 * Math.sqrt(r2));
    ex += k * dx; ey += k * dy; ez += k * dz;
  }
  return [ex, ey, ez];
}

const inside = (c, R) => Math.hypot(c.x, c.y, c.z || 0) < R;
const enclosed = (cs, R) => cs.reduce((s, c) => s + (inside(c, R) ? c.q : 0), 0);

// Evenly spread points over a unit sphere
const N = 6000, PTS = Array.from({ length: N }, (_, i) => {
  const z = 1 - (2 * i + 1) / N, r = Math.sqrt(1 - z * z), a = i * Math.PI * (3 - Math.sqrt(5));
  return [r * Math.cos(a), r * Math.sin(a), z];
});

// Flux leaving and entering a whole 3D sphere centred at the origin, added up patch by patch
function sphereFlux(cs, R) {
  const dA = 4 * Math.PI * (R / 100) ** 2 / N;
  let out = 0, into = 0;
  for (const [a, b, c] of PTS) {
    const e = field(cs, a * R, b * R, c * R), f = (e[0] * a + e[1] * b + e[2] * c) * dA;
    if (f > 0) out += f; else into -= f;
  }
  return { out, into, net: out - into };
}

// Push a charge off the surface, keeping it on the side it is on
function keepOff(c, R) {
  const d = Math.hypot(c.x, c.y);
  if (Math.abs(d - R) >= GAP) return c;
  const t = d < R ? R - GAP : R + GAP;
  return d < 1e-9 ? c : { ...c, x: c.x * t / d, y: c.y * t / d };
}

globalThis.Physics = { K, EPS0, PER_NC, GAP, field, inside, enclosed, sphereFlux, keepOff };
}
