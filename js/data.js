// Loading and small astronomy helpers. Frame everywhere: Sun at 0, x to the galactic centre, y to l=90°, z to the north pole, parsecs.
export const AU = 4.84813681e-6, LY = 3.26156, KMS = 1.0227121e-6 /* pc per year per km/s */, RSUN = 0.00465047 /* au */;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

// Every address carries the file's fingerprint (files.js, written by pipeline/release.py), so a copy kept for offline use is never out of date
import V from './files.js';
const at = u => V[u] ? `${u}?v=${V[u]}` : u;

// Binary files travel as grey PNGs (filter 0). Reading them here, not through a canvas, keeps every byte exact.
export async function bytes(url) {
  const r = await fetch(at(url)); if (!r.ok) throw Error(url + ' ' + r.status);
  const b = new Uint8Array(await r.arrayBuffer()), v = new DataView(b.buffer); let p = 8, w = 0; const parts = [];
  while (p < b.length) {
    const n = v.getUint32(p), t = String.fromCharCode(...b.subarray(p + 4, p + 8));
    if (t === 'IHDR') w = v.getUint32(p + 8); else if (t === 'IDAT') parts.push(b.subarray(p + 8, p + 8 + n));
    p += 12 + n;
  }
  const raw = new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  const h = raw.length / (w + 1), o = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) o.set(raw.subarray(y * (w + 1) + 1, (y + 1) * (w + 1)), y * w);
  return o.subarray(4, 4 + new DataView(o.buffer).getUint32(0, true));
}
export const json = async u => { const r = await fetch(at(u)); if (!r.ok) throw Error(u + ' ' + r.status); return r.json(); };
function unshuffle(b, off, n, size) { const o = new Uint8Array(n * size); for (let k = 0; k < size; k++) { const s = off + k * n; for (let i = 0; i < n; i++) o[i * size + k] = b[s + i]; } return o; }

export class Stars {
  constructor(meta) { this.meta = meta; this.chunks = []; this.size = meta.chunks[0][1]; this.loaded = 0; }
  async load(k) {
    const [start, n] = this.meta.chunks[k], b = await bytes(`data/s${k}.png`); let o = 0; const c = { start, n };
    for (const [name, size, T] of [['pos', 12, Float32Array], ['M', 2, Uint16Array], ['AG', 1, Uint8Array], ['c', 1, Uint8Array], ['v', 6, Int16Array], ['fl', 1, Uint8Array], ['e', 1, Uint8Array]]) { c[name] = new T(unshuffle(b, o, n, size).buffer); o += n * size; }
    this.chunks[k] = c; this.loaded += n; return c;
  }
  at(i) { const c = this.chunks[Math.floor(i / this.size)]; return c ? [c, i - c.start] : null; }
  pos(i, t = 0) { const q = this.at(i); if (!q) return null; const [c, j] = q, k = t * KMS / 30; return [c.pos[3 * j] + c.v[3 * j] * k, c.pos[3 * j + 1] + c.v[3 * j + 1] * k, c.pos[3 * j + 2] + c.v[3 * j + 2] * k]; }
  M(i) { const q = this.at(i); return q ? q[0].M[q[1]] / 65535 * 36 - 12 : 99; }
  c(i) { const q = this.at(i); return q ? q[0].c[q[1]] / 255 * 5.6 - .6 : .8; }
  AG(i) { const q = this.at(i); return q ? q[0].AG[q[1]] / 30 : 0; }
  fl(i) { const q = this.at(i); return q ? q[0].fl[q[1]] : 0; }
  v(i) { const [c, j] = this.at(i); return [c.v[3 * j] / 30, c.v[3 * j + 1] / 30, c.v[3 * j + 2] / 30]; }
  shards = new Map();
  async detail(i) {
    const s = Math.floor(i / this.meta.shard), j = i % this.meta.shard, n = Math.min(this.meta.shard, this.meta.n - s * this.meta.shard);
    if (!this.shards.has(s)) this.shards.set(s, bytes(`data/d${s}.png`).then(b => ({ id: new BigUint64Array(unshuffle(b, 0, n, 8).buffer), d: new Float32Array(unshuffle(b, 8 * n, n, 36).buffer) })).catch(e => { this.shards.delete(s); throw e; }));
    const { id, d } = await this.shards.get(s), q = k => d[9 * j + k] === -9999 ? null : d[9 * j + k];
    return { id: id[j].toString(), g: q(0), c: q(1), plx: q(2), eplx: q(3), pmra: q(4), pmdec: q(5), rv: q(6), rve: q(7), ruwe: q(8) };
  }
}

// ---------- star physics
const TT = [[-.5, 40000], [-.41, 31400], [-.3, 20600], [-.2, 15700], [-.1, 12000], [0, 9700], [.25, 8080], [.38, 7220], [.587, 6550], [.782, 5930], [.823, 5772], [.983, 5270], [1.2, 4830], [1.43, 4440], [1.84, 3850], [2.15, 3560], [2.83, 3210], [3.35, 3060], [4, 2810], [4.7, 2570], [5, 2450]];
export function teff(c) { if (c <= TT[0][0]) return TT[0][1]; for (let i = 1; i < TT.length; i++) if (c <= TT[i][0]) { const [a, A] = TT[i - 1], [b, B] = TT[i]; return A * (B / A) ** ((c - a) / (b - a)); } return 2450; }
const BC = [[2450, -2.6], [2800, -1.95], [3000, -1.6], [3300, -1.06], [3600, -.62], [4000, -.3], [4500, -.1], [5000, .02], [5772, .06], [7000, .06], [8000, .02], [10000, -.22], [15000, -1.1], [20000, -1.8], [30000, -2.8], [40000, -3.5]];
export function lumRad(M, T) { let b = BC[BC.length - 1][1]; for (let i = 1; i < BC.length; i++) if (T <= BC[i][0]) { b = mix(BC[i - 1][1], BC[i][1], clamp((T - BC[i - 1][0]) / (BC[i][0] - BC[i - 1][0]), 0, 1)); break; } const L = 10 ** (-.4 * (M + b - 4.74)); return { L, R: Math.sqrt(L) / (T / 5772) ** 2 }; }
// Black-body colour through the CIE 1931 curves (Wyman et al. 2013 fits), linear sRGB, brightest channel = 1
export function bbRGB(T, boost = 1) {
  const g = (x, m, a, b) => Math.exp(-.5 * ((x - m) / (x < m ? a : b)) ** 2); let X = 0, Y = 0, Z = 0;
  for (let l = 380; l <= 780; l += 5) { const B = l ** -5 / (Math.exp(1.4388e7 / (l * T)) - 1) * 1e14; X += B * (1.056 * g(l, 599.8, 37.9, 31) + .362 * g(l, 442, 16, 26.7) - .065 * g(l, 501.1, 20.4, 26.2)); Y += B * (.821 * g(l, 568.8, 46.9, 40.5) + .286 * g(l, 530.9, 16.3, 31.1)); Z += B * (1.217 * g(l, 437, 11.8, 36) + .681 * g(l, 459, 26, 13.8)); }
  let c = [3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .204 * Y + 1.057 * Z]; const m = Math.max(...c); c = c.map(v => Math.max(0, v / m) ** boost); return c;
}
export const css = (c, a = 1) => `rgba(${c.map(v => Math.round(255 * clamp(v, 0, 1) ** (1 / 2.2))).join()},${a})`;
export function hz(L, T) { const t = clamp(T, 2600, 7200) - 5780, S = k => k[0] + k[1] * t + k[2] * t * t + k[3] * t ** 3 + k[4] * t ** 4; return [Math.sqrt(L / S([1.107, 1.332e-4, 1.58e-8, -8.308e-12, -1.931e-15])), Math.sqrt(L / S([.356, 6.171e-5, 1.698e-9, -3.198e-12, -5.575e-16]))]; }

// ---------- galaxy model, seen from above: old disc, young arms, bar, dust (Reid et al. 2019 arms, Bland-Hawthorn & Gerhard 2016 scale lengths, Wegg et al. 2015 bar)
export const R0 = 8277, HALF = 20000;
export function armR(a, b) { const [, bk, Rk, p1, p2] = a; return 1000 * Rk * Math.exp(-(b - bk) * Math.PI / 180 * Math.tan((b < bk ? p1 : p2) * Math.PI / 180)); }
export const armExt = { 'Norma arm': [-100, 200], 'Scutum–Centaurus arm': [-200, 200], 'Sagittarius–Carina arm': [-180, 97], 'Perseus arm': [-120, 250], 'Outer arm': [-60, 182], 'Local arm': [-8, 34], '3 kpc arm': [-60, 120] };
// The reconstruction from Gaia DR4 (pipeline/build_shape.py): planes are old disc, young light, dust, share measured by Gaia, young light for the picture
export async function loadShape() { const [m, b] = await Promise.all([json('data/shape.json'), bytes('data/shape.png')]), n = m.N * m.N, a = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { a[4 * i] = b[i]; a[4 * i + 1] = b[n + i]; a[4 * i + 2] = b[3 * n + i]; a[4 * i + 3] = b[2 * n + i]; } m.map = a; m.pic = a.slice(); for (let i = 0; i < n; i++) m.pic[4 * i + 1] = b[4 * n + i]; return m; }
// height of the bent disc above the Sun's plane, parsecs
export function warpZ(w, x, y) { const X = R0 - x, r = Math.min(Math.hypot(X, y) / 1000, 18), u = Math.max(r - w[1], 0) ** w[2], q = Math.atan2(y, X), d = Math.PI / 180; return 1000 * (w[7] + w[0] * u * Math.sin(q - d * (w[3] + w[4] * (r - 13))) + w[5] * u * Math.sin(2 * (q - d * w[6]))) - 20.8; }

// ---------- the Solar System, approximate elements for 1800-2050 (Standish, JPL)
const PL = [['Mercury', .38709927, .20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 149472.67411175, .383, .055, 87.969], ['Venus', .72333566, .00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 58517.81538729, .949, .815, 224.701], ['Earth', 1.00000261, .01671123, -.00001531, 100.46457166, 102.93768193, 0, 35999.37244981, 1, 1, 365.256], ['Mars', 1.52371034, .0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 19140.30268499, .532, .107, 686.98], ['Jupiter', 5.202887, .04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, 3034.74612775, 11.21, 317.8, 4332.59], ['Saturn', 9.53667594, .05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, 1222.49362201, 9.45, 95.16, 10759.2], ['Uranus', 19.18916464, .04725744, .77263783, 313.23810451, 170.9542763, 74.01692503, 428.48202785, 4.01, 14.54, 30688.5], ['Neptune', 30.06992276, .00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 218.45945325, 3.88, 17.15, 60182]];
const AG = [[-.0548755604, -.8734370902, -.4838350155], [.4941094279, -.4448296300, .7469822445], [-.8676661490, -.1980763734, .4559837762]], ob = 23.43928 * Math.PI / 180;
export const eclGal = ([x, y, z]) => { const q = [x, y * Math.cos(ob) - z * Math.sin(ob), y * Math.sin(ob) + z * Math.cos(ob)]; return AG.map(r => r[0] * q[0] + r[1] * q[1] + r[2] * q[2]); };
export function kepler(M, e) { M = ((M + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; let E = e > .8 ? Math.sign(M || 1) * Math.PI : M; for (let i = 0; i < 30; i++) { const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); E -= d; if (Math.abs(d) < 1e-9) break; } return E; }
export const SOLAR = {
  n: 'Solar System', sun: 1, j: -1, p: [0, 0, 0], st: [5772, 1, 1, 0, 0, 4.57, 'G2 V'], sn: 1, d: 0,
  pl: PL.map(p => [p[0], p[10], p[1], p[2], null, null, p[8], p[9], 'Mass', null, 1 / p[1] ** 2, null, null, null, 0]),
  basis(k) { const p = PL[k], r = Math.PI / 180, O = p[6] * r, w = (p[5] - p[6]) * r, i = p[3] * r, f = (a, b) => eclGal([Math.cos(O) * a - Math.sin(O) * b * Math.cos(i), Math.sin(O) * a + Math.cos(O) * b * Math.cos(i), b * Math.sin(i)]); return { A: f(Math.cos(w), Math.sin(w)), B: f(-Math.sin(w), Math.cos(w)) }; },
  M0(k) { const p = PL[k], T = (Date.now() / 864e5 + 2440587.5 - 2451545) / 36525; return (p[4] + p[7] * T - p[5]) * Math.PI / 180; }
};
