/**
 * Sculpts the 3D ballet dancer on the website's home page and writes ../dancer.bin.
 *
 *   node packages/shared/brand/tools/dancer.mjs
 *
 * The body is a signed distance field: rounded shapes blended into each other, turned into a mesh with surface nets.
 * The tutu is a ruffled sheet made directly. Units are metres, Y is up, the dancer faces +Z and turns about the Y axis.
 * Pose: pirouette (left foot en pointe, right foot at the knee, arms overhead).
 *
 * File layout (little endian), read by apps/web/src/components/dancerScene.ts:
 *   char[4] "HSD1", uint32 vertices, uint32 body indices, uint32 tutu indices, float32 scale,
 *   int16[3 * vertices] positions (times scale), int8[3 * vertices] normals (times 1/127), padding to 2 bytes,
 *   uint16[] body indices, uint16[] tutu indices
 */
import { writeFileSync } from "node:fs";

const CELL = 0.012;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/* ---------- Shapes ---------- */

/** A limb segment: radius goes from ra at a to rb at b. */
function limb(a, b, ra, rb) {
  const ab = sub(b, a);
  const len2 = dot(ab, ab);
  return (p) => {
    const ap = sub(p, a);
    const t = Math.min(1, Math.max(0, dot(ap, ab) / len2));
    return Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t) - (ra + (rb - ra) * t);
  };
}

function ellipsoid(c, r) {
  return (p) => {
    const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2];
    const k0 = Math.hypot(x / r[0], y / r[1], z / r[2]);
    const k1 = Math.hypot(x / r[0] ** 2, y / r[1] ** 2, z / r[2] ** 2);
    return k1 === 0 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
  };
}

/** Smooth limb through [x, y, z, radius] points: both the path and the thickness follow a Catmull-Rom curve. */
function curve(points) {
  const spans = points.length - 1;
  const at = (i) => points[Math.min(spans, Math.max(0, i))];
  const sample = (u) => {
    const i = Math.min(spans - 1, Math.floor(u));
    const t = u - i;
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    return p1.map((_, k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t ** 2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3));
  };
  const distance = (p, c) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - c[3];
  const COARSE = spans * 5;
  const coarse = Array.from({ length: COARSE + 1 }, (_, i) => sample((i / COARSE) * spans));
  return (p) => {
    let best = 0, d = Infinity;
    coarse.forEach((c, i) => {
      const e = distance(p, c);
      if (e < d) [d, best] = [e, i];
    });
    if (d > 0.12) return d; // too far away to matter
    // Close in on the nearest point of the curve, so the surface has no facets.
    let lo = (Math.max(0, best - 1) / COARSE) * spans, hi = (Math.min(COARSE, best + 1) / COARSE) * spans;
    for (let i = 0; i < 16; i++) {
      const m1 = lo + (hi - lo) * 0.382, m2 = lo + (hi - lo) * 0.618;
      if (distance(p, sample(m1)) < distance(p, sample(m2))) hi = m2;
      else lo = m1;
    }
    return distance(p, sample((lo + hi) / 2));
  };
}

function blend(shapes, k) {
  return (p) => {
    let d = shapes[0](p);
    for (let i = 1; i < shapes.length; i++) {
      const e = shapes[i](p);
      const h = Math.max(k - Math.abs(d - e), 0) / k;
      d = Math.min(d, e) - h * h * h * k * (1 / 6);
    }
    return d;
  };
}

/* ---------- The dancer ---------- */

const torso = blend(
  [
    ellipsoid([0, 1.05, -0.006], [0.126, 0.1, 0.096]), // hips
    ellipsoid([0, 1.2, 0], [0.084, 0.13, 0.066]), // waist
    ellipsoid([0, 1.375, 0.002], [0.116, 0.135, 0.08]), // ribs
    ellipsoid([0, 1.4, 0.04], [0.09, 0.055, 0.046]), // chest
    limb([-0.128, 1.492, -0.01], [0.128, 1.492, -0.01], 0.039, 0.039), // shoulders
    limb([0, 1.47, -0.012], [0, 1.56, -0.01], 0.07, 0.038), // slope from shoulders to neck
  ],
  0.08,
);

const neckAndHead = blend(
  [
    limb([0, 1.52, -0.012], [0, 1.65, 0.0], 0.041, 0.038),
    ellipsoid([0, 1.752, -0.006], [0.077, 0.09, 0.09]), // skull
    ellipsoid([0, 1.706, 0.032], [0.05, 0.058, 0.048]), // jaw
  ],
  0.035,
);
const bunBand = ellipsoid([0, 1.812, -0.056], [0.052, 0.03, 0.05]);
const bun = ellipsoid([0, 1.838, -0.076], [0.046, 0.042, 0.043]);

/** Both arms curve up into an oval over the head (fifth position), ending in softly held hands. */
const arm = (s) =>
  blend(
    [
      curve([
        [s * 0.125, 1.49, -0.01, 0.041],
        [s * 0.198, 1.575, -0.006, 0.0375],
        [s * 0.262, 1.69, 0.012, 0.0325],
        [s * 0.286, 1.8, 0.034, 0.0285],
        [s * 0.27, 1.9, 0.056, 0.027],
        [s * 0.22, 1.988, 0.076, 0.0205],
        [s * 0.165, 2.042, 0.088, 0.0165],
        [s * 0.115, 2.072, 0.096, 0.0185],
        [s * 0.07, 2.086, 0.1, 0.0135],
        [s * 0.028, 2.086, 0.102, 0.0085],
      ]),
      curve([
        [s * 0.15, 2.048, 0.094, 0.0125],
        [s * 0.11, 2.05, 0.11, 0.0105],
        [s * 0.078, 2.045, 0.114, 0.008],
      ]), // thumb
    ],
    0.012,
  );

const standingLeg = curve([
  [-0.062, 1.03, 0, 0.087],
  [-0.058, 0.9, 0.008, 0.078],
  [-0.048, 0.74, 0.014, 0.0605],
  [-0.04, 0.61, 0.014, 0.0465],
  [-0.034, 0.49, -0.006, 0.0485],
  [-0.029, 0.37, -0.006, 0.0385],
  [-0.022, 0.2, 0.0, 0.0255],
  [-0.018, 0.135, 0.008, 0.029],
  [-0.013, 0.07, 0.01, 0.0265],
  [-0.01, 0.01, 0.004, 0.0165],
]);

const raisedLeg = curve([
  [0.064, 1.03, 0.004, 0.087],
  [0.17, 0.99, 0.04, 0.078],
  [0.3, 0.938, 0.084, 0.0615],
  [0.408, 0.886, 0.12, 0.049],
  [0.418, 0.846, 0.126, 0.0455],
  [0.35, 0.807, 0.11, 0.0475],
  [0.25, 0.752, 0.095, 0.039],
  [0.125, 0.685, 0.082, 0.0255],
  [0.08, 0.655, 0.08, 0.0285],
  [0.035, 0.612, 0.076, 0.025],
  [-0.002, 0.568, 0.068, 0.015],
]);

const trunk = blend([torso, standingLeg, raisedLeg], 0.05);
const withArms = blend([trunk, arm(1), arm(-1)], 0.045);
const body = blend([blend([withArms, neckAndHead], 0.04), bunBand, bun], 0.014);

/* ---------- Surface nets ---------- */

function mesh(sdf, min, max, cell) {
  const n = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / cell) + 1);
  const at = (x, y, z) => x + n[0] * (y + n[1] * z);
  const field = new Float32Array(n[0] * n[1] * n[2]);
  for (let z = 0; z < n[2]; z++)
    for (let y = 0; y < n[1]; y++)
      for (let x = 0; x < n[0]; x++) field[at(x, y, z)] = sdf([min[0] + x * cell, min[1] + y * cell, min[2] + z * cell]);

  const gradient = (p) => {
    const e = 0.0012;
    const g = [0, 1, 2].map((i) => {
      const a = [...p], b = [...p];
      a[i] += e;
      b[i] -= e;
      return sdf(a) - sdf(b);
    });
    const l = Math.hypot(...g) || 1;
    return g.map((v) => v / l);
  };

  const ids = new Int32Array(field.length).fill(-1);
  const positions = [], normals = [], indices = [];
  for (let z = 0; z < n[2] - 1; z++)
    for (let y = 0; y < n[1] - 1; y++)
      for (let x = 0; x < n[0] - 1; x++) {
        const c = [];
        for (let i = 0; i < 8; i++) c.push(field[at(x + (i & 1), y + ((i >> 1) & 1), z + (i >> 2))]);
        let count = 0;
        const sum = [0, 0, 0];
        for (let i = 0; i < 8; i++)
          for (const bit of [1, 2, 4]) {
            const j = i | bit;
            if (j === i || c[i] < 0 === c[j] < 0) continue;
            const t = c[i] / (c[i] - c[j]);
            [1, 2, 4].forEach((b, axis) => (sum[axis] += (i & b ? 1 : 0) + (b === bit ? t : 0)));
            count++;
          }
        if (!count) continue;
        let p = [min[0] + (x + sum[0] / count) * cell, min[1] + (y + sum[1] / count) * cell, min[2] + (z + sum[2] / count) * cell];
        // Pull the vertex onto the true surface; the normal comes from the field, so shading is smoother than the mesh.
        for (let i = 0; i < 3; i++) {
          const g = gradient(p);
          const d = Math.max(-cell / 2, Math.min(cell / 2, sdf(p)));
          p = p.map((v, k) => v - g[k] * d);
        }
        ids[at(x, y, z)] = positions.length;
        positions.push(p);
        normals.push(gradient(p));
      }

  const step = [1, n[0], n[0] * n[1]];
  for (let z = 1; z < n[2] - 1; z++)
    for (let y = 1; y < n[1] - 1; y++)
      for (let x = 1; x < n[0] - 1; x++) {
        const o = at(x, y, z);
        for (let axis = 0; axis < 3; axis++) {
          const inside = field[o] < 0;
          if (inside === field[o + step[axis]] < 0) continue;
          const u = step[(axis + 1) % 3], v = step[(axis + 2) % 3];
          const q = [ids[o], ids[o - u], ids[o - u - v], ids[o - v]];
          if (!inside) q.reverse();
          indices.push(q[0], q[1], q[2], q[0], q[2], q[3]);
        }
      }
  return { positions, normals, indices };
}

/* ---------- Tutu ---------- */

/** Flat ruffled layers standing out from the hips. */
function tutu() {
  const AROUND = 308, OUT = 6;
  const positions = [], normals = [], indices = [];
  const layers = [
    { y: 1.1, radius: 0.42, lift: 0.026, waves: 44, depth: 0.0085, phase: 0 },
    { y: 1.088, radius: 0.408, lift: -0.002, waves: 44, depth: 0.0085, phase: 2.1 },
    { y: 1.074, radius: 0.385, lift: -0.03, waves: 44, depth: 0.0085, phase: 4.2 },
  ];
  for (const l of layers) {
    const point = (a, t) => {
      const ruffle = Math.sin(a * l.waves + l.phase) * l.depth * t ** 1.5;
      const slow = Math.sin(a * 3 + l.phase) * 0.007 * t;
      const edge = 1 + 0.012 * Math.cos(a * l.waves) * t ** 4;
      const r = (0.07 + (l.radius - 0.07) * t) * edge;
      return [Math.sin(a) * r, l.y + l.lift * t + 0.03 * Math.sin(Math.PI * Math.min(1, t * 1.15)) * 0.6 + ruffle + slow, Math.cos(a) * r * 0.97];
    };
    const start = positions.length;
    for (let i = 0; i < AROUND; i++)
      for (let j = 0; j <= OUT; j++) {
        const a = (i / AROUND) * Math.PI * 2, t = j / OUT, e = 1e-4;
        const da = sub(point(a + e, t), point(a - e, t)), dt = sub(point(a, t + e), point(a, t - e));
        const m = [dt[1] * da[2] - dt[2] * da[1], dt[2] * da[0] - dt[0] * da[2], dt[0] * da[1] - dt[1] * da[0]];
        const s = (m[1] < 0 ? -1 : 1) / (Math.hypot(...m) || 1);
        positions.push(point(a, t));
        normals.push(m.map((v) => v * s));
      }
    const id = (i, j) => start + (i % AROUND) * (OUT + 1) + j;
    for (let i = 0; i < AROUND; i++)
      for (let j = 0; j < OUT; j++) indices.push(id(i, j), id(i, j + 1), id(i + 1, j + 1), id(i, j), id(i + 1, j + 1), id(i + 1, j));
  }
  return { positions, normals, indices };
}

/* ---------- Write ---------- */

const b = mesh(body, [-0.36, -0.03, -0.17], [0.54, 2.13, 0.22], CELL);
const t = tutu();
const positions = [...b.positions, ...t.positions].flat();
const normals = [...b.normals, ...t.normals].flat();
const vertices = positions.length / 3;
if (vertices > 65535) throw new Error(`${vertices} vertices do not fit 16-bit indices; raise CELL.`);
const tutuIndices = t.indices.map((i) => i + b.positions.length);

const scale = Math.max(...positions.map(Math.abs)) / 32767;
const header = Buffer.alloc(20);
header.write("HSD1", 0, "latin1");
header.writeUInt32LE(vertices, 4);
header.writeUInt32LE(b.indices.length, 8);
header.writeUInt32LE(tutuIndices.length, 12);
header.writeFloatLE(scale, 16);
const file = Buffer.concat([
  header,
  Buffer.from(Int16Array.from(positions, (v) => Math.round(v / scale)).buffer),
  Buffer.from(Int8Array.from(normals, (v) => Math.round(v * 127)).buffer),
  Buffer.alloc((vertices * 3) % 2),
  Buffer.from(Uint16Array.from([...b.indices, ...tutuIndices]).buffer),
]);
writeFileSync(new URL("../dancer.bin", import.meta.url), file);
console.log(`dancer.bin: ${vertices} vertices, ${(b.indices.length + tutuIndices.length) / 3} triangles, ${Math.round(file.length / 1024)} KB`);
