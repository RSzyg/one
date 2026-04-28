import type { Sprite } from "pixi.js";

export type GRoleState = "standing" | "run" | "jump" | "idle";

export interface GRole {
  state: GRoleState;
  sprite: Sprite;

  readonly collisionWidth: number;
  readonly collisionHeight: number;

  jump(): void;
  headBump(): void;
  update(dt: number): void;
}
