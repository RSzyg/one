import type { Vector2 } from "../type";
import type { LightSource } from "../types/lighting";

export interface GPlatform {
  x: number;
  y: number;
  width: number;
  height: number;
  tint?: string;
}

export interface GLevelData {
  name: string;
  playerSpawn: Vector2;
  platforms: GPlatform[];
  /** Optional point lights for this level (world coordinates) */
  lightSources?: LightSource[];
}
