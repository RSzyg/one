import { Container, Graphics } from "pixi.js";
import type { LightSource, Wall } from "../types/lighting";
import type { Rect } from "../type";

/**
 * 2D point-light shadow casting via raycasting.
 *
 * Rendering: two plain Graphics fills — no masks, cuts, or blend modes.
 *   Layer 1 (shadowG): viewport rect filled with shadow color.
 *   Layer 2 (lightG):  visibility polygon filled with lit color, drawn on top.
 */

// Shadow / lit colors derived from background #263238
const COLOR_SHADOW = 0x13191c; // darkened background
const COLOR_LIT = 0x263238; // background color

export class LightSystem {
  public container: Container;

  private shadowG: Graphics;
  private lightG: Graphics;

  private vpW: number;
  private vpH: number;

  constructor(viewportWidth: number, viewportHeight: number) {
    this.vpW = viewportWidth;
    this.vpH = viewportHeight;

    this.container = new Container();
    this.container.label = "LightSystem";

    this.shadowG = new Graphics();
    this.lightG = new Graphics();

    this.container.addChild(this.shadowG);
    this.container.addChild(this.lightG);
  }

  // ────────────────────────────────
  //  Public API
  // ────────────────────────────────

  public render(sources: LightSource[], casters: Rect[], worldOffset: { x: number; y: number }) {
    const walls = this.rectsToWalls(casters);

    this.shadowG.clear();
    this.lightG.clear();

    // ── Layer 1: shadow base fills the entire viewport ──
    this.shadowG
      .rect(0, 0, this.vpW, this.vpH)
      .fill({ color: COLOR_SHADOW });

    // ── Layer 2: lit areas painted on top ──
    // BB must enclose both the viewport AND all light sources
    const MARGIN = 500;
    let bbWL = -worldOffset.x - MARGIN;
    let bbWT = -worldOffset.y - MARGIN;
    let bbWR = -worldOffset.x + this.vpW + MARGIN;
    let bbWB = -worldOffset.y + this.vpH + MARGIN;
    for (const src of sources) {
      if (src.x < bbWL) bbWL = src.x - MARGIN;
      if (src.y < bbWT) bbWT = src.y - MARGIN;
      if (src.x > bbWR) bbWR = src.x + MARGIN;
      if (src.y > bbWB) bbWB = src.y + MARGIN;
    }

    for (const src of sources) {
      const polygon = this.computeVisibility(src, walls, bbWL, bbWT, bbWR, bbWB, worldOffset);
      if (polygon.length < 3) continue;

      const flat: number[] = [];
      for (const p of polygon) {
        flat.push(p.x, p.y);
      }

      this.lightG.poly(flat, true).fill({ color: COLOR_LIT });
    }
  }

  // ────────────────────────────────
  //  Raycasting
  // ────────────────────────────────

  private rectsToWalls(rects: Rect[]): Wall[] {
    const walls: Wall[] = [];
    for (const r of rects) {
      walls.push(
        { x1: r.left, y1: r.top, x2: r.right, y2: r.top },
        { x1: r.right, y1: r.top, x2: r.right, y2: r.bottom },
        { x1: r.right, y1: r.bottom, x2: r.left, y2: r.bottom },
        { x1: r.left, y1: r.bottom, x2: r.left, y2: r.top },
      );
    }
    return walls;
  }

  private intersect(
    x1: number, y1: number, x2: number, y2: number,
    x3: number, y3: number, x4: number, y4: number,
  ): { x: number; y: number; dist: number } | null {
    const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    if (Math.abs(den) < 1e-8) return null;

    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den;
    const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / den;

    if (t >= 0 && t <= 1 && u >= 0) {
      const ix = x1 + t * (x2 - x1);
      const iy = y1 + t * (y2 - y1);
      const dx = ix - x3;
      const dy = iy - y3;
      return { x: ix, y: iy, dist: dx * dx + dy * dy };
    }
    return null;
  }

  /**
   * Compute visibility polygon for one point light.
   * Returns a polygon CLIPPED to the viewport so all vertices stay in [0,vpW]×[0,vpH].
   */
  private computeVisibility(
    source: LightSource,
    walls: Wall[],
    bbL: number, bbT: number, bbR: number, bbB: number,
    worldOffset: { x: number; y: number },
  ): { x: number; y: number }[] {
    const angles: number[] = [];
    const EPS = 0.0001;

    for (const w of walls) {
      for (const p of [{ x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 }]) {
        const a = Math.atan2(p.y - source.y, p.x - source.x);
        angles.push(a - EPS, a, a + EPS);
      }
    }

    angles.sort((a, b) => a - b);
    const unique: number[] = [];
    for (let i = 0; i < angles.length; i++) {
      if (i === 0 || angles[i] - angles[i - 1] > 1e-6) {
        unique.push(angles[i]);
      }
    }

    if (unique.length === 0) return [];

    // Add BB boundary angles to fill gaps → full 360° coverage
    const fullAngles = this.fillAngularGaps(unique);

    // Phase 1: raw polygon (world-space)
    const raw: { x: number; y: number }[] = fullAngles.map((angle) => {
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);

      const bbHit = this.rayToBB(source.x, source.y, dx, dy, bbL, bbT, bbR, bbB);
      const farX = bbHit?.x ?? source.x + dx * 5000;
      const farY = bbHit?.y ?? source.y + dy * 5000;

      let closest: { x: number; y: number } | null = null;
      let minDist = Infinity;

      for (const w of walls) {
        const hit = this.intersect(w.x1, w.y1, w.x2, w.y2, source.x, source.y, farX, farY);
        if (hit && hit.dist < minDist) {
          minDist = hit.dist;
          closest = { x: hit.x, y: hit.y };
        }
      }

      return closest ?? { x: farX, y: farY };
    });

    // Phase 2: convert to viewport + clip
    const vpPoly = raw.map(p => ({ x: p.x + worldOffset.x, y: p.y + worldOffset.y }));
    return this.clipPolyToRect(vpPoly, 0, 0, this.vpW, this.vpH);
  }

  /** Insert BB-reference angles into gaps so the polygon covers full 360° */
  private fillAngularGaps(angles: number[]): number[] {
    if (angles.length === 0) return [];
    const GAP_THRESHOLD = (Math.PI * 2) / 360; // 1° — fill any gap wider than this
    const result: number[] = [];

    for (let i = 0; i < angles.length; i++) {
      const a = angles[i];
      const b = angles[(i + 1) % angles.length];
      let gap = b - a;
      if (i === angles.length - 1) gap = b + Math.PI * 2 - a;

      result.push(a);

      if (gap > GAP_THRESHOLD) {
        const steps = Math.ceil(gap / GAP_THRESHOLD);
        for (let j = 1; j < steps; j++) {
          const midAngle = a + (gap * j) / steps;
          const wrapped = midAngle > Math.PI ? midAngle - Math.PI * 2 : midAngle;
          result.push(wrapped);
        }
      }
    }

    result.sort((a, b) => a - b);
    return result;
  }

  private clipPolyToRect(
    poly: { x: number; y: number }[],
    left: number, top: number, right: number, bottom: number,
  ): { x: number; y: number }[] {
    let result = poly;
    const clipEdge = (
      pts: { x: number; y: number }[],
      inside: (p: { x: number; y: number }) => boolean,
      intersect: (a: { x: number; y: number }, b: { x: number; y: number }) => { x: number; y: number } | null,
    ): { x: number; y: number }[] => {
      if (pts.length === 0) return [];
      const out: { x: number; y: number }[] = [];
      for (let i = 0; i < pts.length; i++) {
        const cur = pts[i], prev = pts[(i + pts.length - 1) % pts.length];
        const curIn = inside(cur), prevIn = inside(prev);
        if (prevIn && curIn) out.push(cur);
        else if (prevIn && !curIn) { const isect = intersect(prev, cur); if (isect) out.push(isect); }
        else if (!prevIn && curIn) { const isect = intersect(prev, cur); if (isect) out.push(isect); out.push(cur); }
      }
      return out;
    };
    const lx = (a: { x: number; y: number }, b: { x: number; y: number }, x: number) => {
      if (Math.abs(b.x - a.x) < 1e-8) return null;
      const t = (x - a.x) / (b.x - a.x);
      return (t < 0 || t > 1) ? null : { x, y: a.y + t * (b.y - a.y) };
    };
    const ly = (a: { x: number; y: number }, b: { x: number; y: number }, y: number) => {
      if (Math.abs(b.y - a.y) < 1e-8) return null;
      const t = (y - a.y) / (b.y - a.y);
      return (t < 0 || t > 1) ? null : { x: a.x + t * (b.x - a.x), y };
    };
    result = clipEdge(result, p => p.x >= left, (a, b) => lx(a, b, left));
    result = clipEdge(result, p => p.x <= right, (a, b) => lx(a, b, right));
    result = clipEdge(result, p => p.y >= top, (a, b) => ly(a, b, top));
    result = clipEdge(result, p => p.y <= bottom, (a, b) => ly(a, b, bottom));
    return result;
  }

  private rayToBB(
    ox: number, oy: number,
    dx: number, dy: number,
    left: number, top: number, right: number, bottom: number,
  ): { x: number; y: number } | null {
    let tMin = Infinity;

    if (dx !== 0) {
      const t = (left - ox) / dx;
      if (t > 0) { const y = oy + t * dy; if (y >= top && y <= bottom && t < tMin) tMin = t; }
      const t2 = (right - ox) / dx;
      if (t2 > 0) { const y = oy + t2 * dy; if (y >= top && y <= bottom && t2 < tMin) tMin = t2; }
    }
    if (dy !== 0) {
      const t = (top - oy) / dy;
      if (t > 0) { const x = ox + t * dx; if (x >= left && x <= right && t < tMin) tMin = t; }
      const t2 = (bottom - oy) / dy;
      if (t2 > 0) { const x = ox + t2 * dx; if (x >= left && x <= right && t2 < tMin) tMin = t2; }
    }

    if (tMin === Infinity) return null;
    return { x: ox + tMin * dx, y: oy + tMin * dy };
  }
}
