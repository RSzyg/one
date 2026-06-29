/** Describes a point light source in the world */
export interface LightSource {
  /** World X position */
  x: number;
  /** World Y position */
  y: number;
  /** How far the light reaches (world units) */
  radius: number;
  /** Tint color as hex (e.g. 0xfff8e7 for warm sunlight) */
  color: number;
  /** Shadow darkness 0-1. 0 = no shadow, 1 = fully dark */
  intensity: number;
}

/** A line segment that casts shadow */
export interface Wall {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}
